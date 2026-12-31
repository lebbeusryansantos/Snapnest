"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { buildFileKey } from "@/lib/file-validation";
import {
  deleteScreenshot,
  listScreenshots,
  saveScreenshot,
} from "@/lib/storage/screenshot-repository";
import { generateThumbnail } from "@/lib/storage/thumbnails";
import {
  StorageError,
  type SaveBatchFailure,
  type SaveBatchProgress,
  type SaveBatchSummary,
  type ScreenshotRecord,
} from "@/types/screenshot";
import type { SelectedUploadFile } from "@/types/upload";

function yieldToMainThread(): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, 0);
  });
}

export interface SaveBatchOutcome {
  summary: SaveBatchSummary;
  remainingFailedFiles: SelectedUploadFile[];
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
          },
          remainingFailedFiles: [],
        };
      }

      setIsSaving(true);
      setStorageError(null);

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

      const baseTimestamp = Date.now();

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

          // Preserve stable ordering across files imported in the same batch.
          const savedRecord = await saveScreenshot({
            file: item.file,
            thumbnailResult,
            dateAdded: baseTimestamp + index,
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

      setSaveProgress({
        total,
        processed,
        saved,
        failed,
        skippedDuplicates,
        currentFileName: null,
      });

      if (newlySavedRecords.length > 0) {
        setScreenshots((prev) =>
          [...newlySavedRecords, ...prev].sort(
            (a, b) => b.dateAdded - a.dateAdded
          )
        );
      }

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
        },
        remainingFailedFiles,
      };
    },
    [savedFileKeys]
  );

  const deleteScreenshotById = useCallback(
    async (screenshotId: string): Promise<void> => {
      await deleteScreenshot(screenshotId);
      setScreenshots((prev) => prev.filter((item) => item.id !== screenshotId));
    },
    []
  );

  const uncategorizedCount = useMemo(
    () => screenshots.filter((item) => item.categoryId === null).length,
    [screenshots]
  );

  return {
    screenshots,
    totalCount: screenshots.length,
    uncategorizedCount,
    savedFileKeys,
    isLoading,
    storageError,
    isSaving,
    saveProgress,
    reloadLibrary: loadLibrary,
    saveSelectedFiles,
    deleteScreenshotById,
  };
}
