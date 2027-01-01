"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AI_TAXONOMY_VERSION,
  CATEGORY_IDS,
  resolveAllCategories,
} from "@/lib/categories";
import { buildFileKey } from "@/lib/file-validation";
import {
  createCustomCategory,
  createUploadSessionDraft,
  deleteCustomCategory,
  deleteScreenshot,
  deleteScreenshotsBulk,
  getTabSessionId,
  listCustomCategories,
  listScreenshots,
  resetStuckProcessingScreenshots,
  saveScreenshot,
  saveUploadSession,
  setManualScreenshotCategory,
  setManualScreenshotCategoryBulk,
} from "@/lib/storage/screenshot-repository";
import { generateThumbnail } from "@/lib/storage/thumbnails";
import { deriveUploadSessions } from "@/lib/gallery-filter";
import {
  LEGACY_SESSION_FILTER_ID,
  StorageError,
  type CustomCategoryRecord,
  type SaveBatchFailure,
  type SaveBatchProgress,
  type SaveBatchSummary,
  type ScreenshotRecord,
} from "@/types/screenshot";
import type { SelectedUploadFile } from "@/types/upload";

export { deriveUploadSessions, LEGACY_SESSION_FILTER_ID };

function yieldToMainThread(): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, 0);
  });
}

export interface SaveBatchOutcome {
  summary: SaveBatchSummary;
  remainingFailedFiles: SelectedUploadFile[];
  newlySavedRecords: ScreenshotRecord[];
}

/**
 * Eligible for initial / pending AI organization: never touches manually
 * reviewed screenshots.
 */
export function isEligibleForAIClassification(
  record: ScreenshotRecord
): boolean {
  if (record.manuallyReviewed) {
    return false;
  }
  if (
    record.classificationStatus === "pending" ||
    record.classificationStatus === "failed"
  ) {
    return true;
  }
  return record.categoryId === null && record.classificationSource === null;
}

/**
 * Eligible for explicit bulk AI reclassification (e.g., after upgrading to the
 * expanded 13-category taxonomy): targets AI-classified, pending, or failed
 * screenshots while strictly excluding all manually reviewed records.
 */
export function isEligibleForBulkReclassification(
  record: ScreenshotRecord
): boolean {
  if (record.manuallyReviewed) {
    return false;
  }
  if (record.classificationSource === "manual") {
    return false;
  }
  return (
    record.classificationSource === "ai" ||
    record.classificationStatus === "pending" ||
    record.classificationStatus === "failed" ||
    (record.categoryId === null && record.classificationSource === null)
  );
}

/**
 * Returns true if the screenshot was previously classified by AI under an older
 * taxonomy version (such as the original 2-category Chat/Gaming classifier).
 */
export function isOutdatedAIClassification(record: ScreenshotRecord): boolean {
  if (record.manuallyReviewed || record.classificationSource !== "ai") {
    return false;
  }
  return record.classificationTaxonomyVersion !== AI_TAXONOMY_VERSION;
}

export function useScreenshotLibrary() {
  const [screenshots, setScreenshots] = useState<ScreenshotRecord[]>([]);
  const [customCategories, setCustomCategories] = useState<
    CustomCategoryRecord[]
  >([]);
  const [isLoading, setIsLoading] = useState(true);
  const [storageError, setStorageError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [saveProgress, setSaveProgress] = useState<SaveBatchProgress | null>(
    null
  );

  const loadLibrary = useCallback(async () => {
    setIsLoading(true);
    setStorageError(null);

    try {
      await resetStuckProcessingScreenshots({
        ownerId: getTabSessionId(),
      }).catch(() => 0);
      const [records, loadedCustomCategories] = await Promise.all([
        listScreenshots(),
        listCustomCategories(),
      ]);
      setScreenshots(records);
      setCustomCategories(loadedCustomCategories);
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Could not access local browser storage.";
      setStorageError(message);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let isCancelled = false;

    async function initializeLibrary() {
      try {
        await resetStuckProcessingScreenshots({
          ownerId: getTabSessionId(),
        }).catch(() => 0);
        const [records, loadedCustomCategories] = await Promise.all([
          listScreenshots(),
          listCustomCategories(),
        ]);
        if (!isCancelled) {
          setScreenshots(records);
          setCustomCategories(loadedCustomCategories);
        }
      } catch (error) {
        if (!isCancelled) {
          const message =
            error instanceof Error
              ? error.message
              : "Could not access local browser storage.";
          setStorageError(message);
        }
      } finally {
        if (!isCancelled) {
          setIsLoading(false);
        }
      }
    }

    void initializeLibrary();

    return () => {
      isCancelled = true;
    };
  }, []);

  const allCategories = useMemo(
    () => resolveAllCategories(customCategories),
    [customCategories]
  );

  const savedFileKeys = useMemo(() => {
    const keys = new Set<string>();
    for (const item of screenshots) {
      keys.add(
        item.fileKey ||
          buildFileKey({
            name: item.name,
            size: item.fileSize,
            lastModified: item.lastModified,
          })
      );
    }
    return keys;
  }, [screenshots]);

  const applyRecordUpdate = useCallback((updated: ScreenshotRecord) => {
    setScreenshots((prev) =>
      prev.map((item) => (item.id === updated.id ? updated : item))
    );
  }, []);

  const saveSelectedFiles = useCallback(
    async (files: SelectedUploadFile[]): Promise<SaveBatchOutcome> => {
      if (files.length === 0) {
        return {
          summary: {
            total: 0,
            saved: 0,
            failed: 0,
            skippedDuplicates: 0,
            thumbnailFallbacks: 0,
            failures: [],
            quotaExceeded: false,
            uploadSessionId: null,
          },
          remainingFailedFiles: [],
          newlySavedRecords: [],
        };
      }

      setIsSaving(true);
      setStorageError(null);

      // Each explicit import operation receives its own unique upload session ID & timestamp.
      const sessionDraft = createUploadSessionDraft(Date.now());
      const baseTimestamp = sessionDraft.createdAt;

      const total = files.length;
      let processed = 0;
      let saved = 0;
      let failed = 0;
      let skippedDuplicates = 0;
      let thumbnailFallbacks = 0;
      let quotaExceeded = false;
      const failures: SaveBatchFailure[] = [];
      const remainingFailedFiles: SelectedUploadFile[] = [];
      const newlySavedRecords: ScreenshotRecord[] = [];
      const seenKeys = new Set(savedFileKeys);

      setSaveProgress({
        total,
        processed: 0,
        saved: 0,
        failed: 0,
        skippedDuplicates: 0,
        currentFileName: files[0]?.name ?? null,
      });

      for (let index = 0; index < files.length; index += 1) {
        const item = files[index];

        setSaveProgress({
          total,
          processed,
          saved,
          failed,
          skippedDuplicates,
          currentFileName: item.name,
        });

        // Yield between items so large batches keep the UI responsive.
        if (index > 0) {
          await yieldToMainThread();
        }

        const key = buildFileKey(item.file);
        if (seenKeys.has(key)) {
          skippedDuplicates += 1;
          processed += 1;
          continue;
        }

        if (quotaExceeded) {
          failed += 1;
          processed += 1;
          failures.push({
            fileName: item.name,
            message: "Skipped because browser storage is full.",
          });
          remainingFailedFiles.push(item);
          continue;
        }

        try {
          const thumbnailResult = await generateThumbnail(item.file);
          if (!thumbnailResult.thumbnail) {
            thumbnailFallbacks += 1;
          }

          // Preserve stable ordering across files imported in the same session.
          const savedRecord = await saveScreenshot({
            file: item.file,
            thumbnailResult,
            dateAdded: baseTimestamp + index,
            uploadSessionId: sessionDraft.id,
            uploadSessionCreatedAt: sessionDraft.createdAt,
          });

          seenKeys.add(key);
          newlySavedRecords.push(savedRecord);
          saved += 1;
        } catch (error) {
          if (error instanceof StorageError && error.code === "DUPLICATE") {
            skippedDuplicates += 1;
          } else {
            const message =
              error instanceof Error
                ? error.message
                : "Could not save this screenshot.";
            if (
              error instanceof StorageError &&
              error.code === "QUOTA_EXCEEDED"
            ) {
              quotaExceeded = true;
              setStorageError(message);
            }
            failed += 1;
            failures.push({ fileName: item.name, message });
            remainingFailedFiles.push(item);
          }
        }

        processed += 1;
      }

      if (newlySavedRecords.length > 0) {
        await saveUploadSession({
          id: sessionDraft.id,
          createdAt: sessionDraft.createdAt,
          initialCount: newlySavedRecords.length,
        }).catch(() => undefined);

        setScreenshots((prev) =>
          [...newlySavedRecords, ...prev].sort(
            (a, b) => b.dateAdded - a.dateAdded
          )
        );
      }

      setSaveProgress({
        total,
        processed,
        saved,
        failed,
        skippedDuplicates,
        currentFileName: null,
      });

      setIsSaving(false);
      setSaveProgress(null);

      return {
        summary: {
          total,
          saved,
          failed,
          skippedDuplicates,
          thumbnailFallbacks,
          failures,
          quotaExceeded,
          uploadSessionId:
            newlySavedRecords.length > 0 ? sessionDraft.id : null,
        },
        remainingFailedFiles,
        newlySavedRecords,
      };
    },
    [savedFileKeys]
  );

  const setManualCategory = useCallback(
    async (
      screenshotId: string,
      categoryId: string | null
    ): Promise<ScreenshotRecord> => {
      const updated = await setManualScreenshotCategory(
        screenshotId,
        categoryId
      );
      applyRecordUpdate(updated);
      return updated;
    },
    [applyRecordUpdate]
  );

  const setManualCategoryBulk = useCallback(
    async (
      screenshotIds: readonly string[],
      categoryId: string | null
    ): Promise<ScreenshotRecord[]> => {
      const updatedRecords = await setManualScreenshotCategoryBulk(
        screenshotIds,
        categoryId
      );
      if (updatedRecords.length > 0) {
        const updateMap = new Map(updatedRecords.map((r) => [r.id, r]));
        setScreenshots((prev) =>
          prev.map((item) => updateMap.get(item.id) ?? item)
        );
      }
      return updatedRecords;
    },
    []
  );

  const deleteScreenshotById = useCallback(
    async (screenshotId: string): Promise<void> => {
      await deleteScreenshot(screenshotId);
      setScreenshots((prev) => prev.filter((item) => item.id !== screenshotId));
    },
    []
  );

  const deleteScreenshotsByIds = useCallback(
    async (screenshotIds: readonly string[]): Promise<void> => {
      if (screenshotIds.length === 0) return;
      await deleteScreenshotsBulk(screenshotIds);
      const removedSet = new Set(screenshotIds);
      setScreenshots((prev) => prev.filter((item) => !removedSet.has(item.id)));
    },
    []
  );

  const addCustomCategory = useCallback(
    async (rawName: string): Promise<CustomCategoryRecord> => {
      const created = await createCustomCategory(rawName);
      setCustomCategories((prev) =>
        [...prev, created].sort((a, b) =>
          a.name.localeCompare(b.name, undefined, { sensitivity: "base" })
        )
      );
      return created;
    },
    []
  );

  const removeCustomCategory = useCallback(
    async (
      categoryId: string,
      options?: { reassignToCategoryId?: string | null }
    ): Promise<void> => {
      const result = await deleteCustomCategory(categoryId, options);
      setCustomCategories((prev) =>
        prev.filter((category) => category.id !== result.deletedCategoryId)
      );
      if (result.reassignedScreenshots.length > 0) {
        const updateMap = new Map(
          result.reassignedScreenshots.map((r) => [r.id, r])
        );
        setScreenshots((prev) =>
          prev.map((item) => updateMap.get(item.id) ?? item)
        );
      }
    },
    []
  );

  const statsSummary = useMemo(() => {
    const validIds = new Set(allCategories.map((c) => c.id));
    const countsByCategory: Record<string, number> = {};
    for (const category of allCategories) {
      countsByCategory[category.id] = 0;
    }

    let uncategorized = 0;
    let eligibleForAi = 0;
    let reclassifiableAi = 0;
    let outdatedAi = 0;
    let failedAi = 0;
    let manuallyReviewedCount = 0;

    for (const item of screenshots) {
      if (item.categoryId && validIds.has(item.categoryId)) {
        countsByCategory[item.categoryId] =
          (countsByCategory[item.categoryId] ?? 0) + 1;
      } else {
        uncategorized += 1;
      }

      if (item.manuallyReviewed) {
        manuallyReviewedCount += 1;
      }
      if (isEligibleForAIClassification(item)) {
        eligibleForAi += 1;
      }
      if (isEligibleForBulkReclassification(item)) {
        reclassifiableAi += 1;
      }
      if (isOutdatedAIClassification(item)) {
        outdatedAi += 1;
      }
      if (item.classificationStatus === "failed") {
        failedAi += 1;
      }
    }

    let populatedCategories = 0;
    for (const count of Object.values(countsByCategory)) {
      if (count > 0) populatedCategories += 1;
    }

    return {
      countsByCategory,
      chat: countsByCategory[CATEGORY_IDS.chat] ?? 0,
      gaming: countsByCategory[CATEGORY_IDS.gaming] ?? 0,
      uncategorized,
      populatedCategories,
      eligibleForAi,
      reclassifiableAi,
      outdatedAi,
      failedAi,
      manuallyReviewedCount,
    };
  }, [screenshots, allCategories]);

  const uploadSessions = useMemo(
    () => deriveUploadSessions(screenshots),
    [screenshots]
  );

  return {
    screenshots,
    customCategories,
    allCategories,
    uploadSessions,
    countsByCategory: statsSummary.countsByCategory,
    totalCount: screenshots.length,
    chatCount: statsSummary.chat,
    gamingCount: statsSummary.gaming,
    uncategorizedCount: statsSummary.uncategorized,
    populatedCategoryCount: statsSummary.populatedCategories,
    eligibleForAiCount: statsSummary.eligibleForAi,
    reclassifiableAiCount: statsSummary.reclassifiableAi,
    outdatedAiCount: statsSummary.outdatedAi,
    failedAiCount: statsSummary.failedAi,
    manuallyReviewedCount: statsSummary.manuallyReviewedCount,
    savedFileKeys,
    isLoading,
    storageError,
    isSaving,
    saveProgress,
    reloadLibrary: loadLibrary,
    applyRecordUpdate,
    saveSelectedFiles,
    setManualCategory,
    setManualCategoryBulk,
    deleteScreenshotById,
    deleteScreenshotsByIds,
    addCustomCategory,
    removeCustomCategory,
  };
}
