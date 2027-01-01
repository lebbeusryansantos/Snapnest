"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { CATEGORY_IDS } from "@/lib/categories";
import { buildFileKey } from "@/lib/file-validation";
import {
  createUploadSessionDraft,
  deleteScreenshot,
  deleteScreenshotsBulk,
  getTabSessionId,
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

export function useScreenshotLibrary() {
  const [screenshots, setScreenshots] = useState<ScreenshotRecord[]>([]);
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
      const records = await listScreenshots();
      setScreenshots(records);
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
        const records = await listScreenshots();
        if (!isCancelled) {
          setScreenshots(records);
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

  const categoryCounts = useMemo(() => {
    let chat = 0;
    let gaming = 0;
    let uncategorized = 0;
    let eligibleForAi = 0;
    let failedAi = 0;

    for (const item of screenshots) {
      if (item.categoryId === CATEGORY_IDS.chat) {
        chat += 1;
      } else if (item.categoryId === CATEGORY_IDS.gaming) {
        gaming += 1;
      } else {
        uncategorized += 1;
      }

      if (isEligibleForAIClassification(item)) {
        eligibleForAi += 1;
      }
      if (item.classificationStatus === "failed") {
        failedAi += 1;
      }
    }

    const populatedCategories = (chat > 0 ? 1 : 0) + (gaming > 0 ? 1 : 0);

    return {
      chat,
      gaming,
      uncategorized,
      populatedCategories,
      eligibleForAi,
      failedAi,
    };
  }, [screenshots]);

  const uploadSessions = useMemo(
    () => deriveUploadSessions(screenshots),
    [screenshots]
  );

  return {
    screenshots,
    uploadSessions,
    totalCount: screenshots.length,
    chatCount: categoryCounts.chat,
    gamingCount: categoryCounts.gaming,
    uncategorizedCount: categoryCounts.uncategorized,
    populatedCategoryCount: categoryCounts.populatedCategories,
    eligibleForAiCount: categoryCounts.eligibleForAi,
    failedAiCount: categoryCounts.failedAi,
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
  };
}
