"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  isEligibleForAIClassification,
  isEligibleForBulkReclassification,
  isOutdatedAIClassification,
} from "@/hooks/useScreenshotLibrary";
import {
  screenshotClassifierClient,
  type ModelStatusSnapshot,
} from "@/lib/ai/classifier-client";
import {
  getOriginalImageBlob,
  getTabSessionId,
  getThumbnailBlob,
  PROCESSING_LEASE_RENEW_INTERVAL_MS,
  PROCESSING_LEASE_TTL_MS,
  renewProcessingLease,
  updateScreenshotClassification,
} from "@/lib/storage/screenshot-repository";
import {
  StorageError,
  type ClassificationBatchProgress,
  type ClassificationBatchSummary,
  type ScreenshotRecord,
} from "@/types/screenshot";

interface UseAIClassificationOptions {
  onRecordUpdated: (record: ScreenshotRecord) => void;
}

export function useAIClassification({
  onRecordUpdated,
}: UseAIClassificationOptions) {
  const [modelStatus, setModelStatus] = useState<ModelStatusSnapshot>(() =>
    screenshotClassifierClient.getSnapshot()
  );
  const [isClassifying, setIsClassifying] = useState(false);
  const [batchProgress, setBatchProgress] =
    useState<ClassificationBatchProgress | null>(null);
  const [batchSummary, setBatchSummary] =
    useState<ClassificationBatchSummary | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);
  const [autoClassifyOnUpload, setAutoClassifyOnUpload] = useState(false);

  const cancelRequestedRef = useRef(false);
  const runningRef = useRef(false);

  useEffect(() => {
    const unsubscribe = screenshotClassifierClient.subscribe((snapshot) => {
      setModelStatus(snapshot);
    });
    return unsubscribe;
  }, []);

  const loadInferenceBlob = useCallback(
    async (record: ScreenshotRecord): Promise<Blob> => {
      // Prefer compact stored thumbnail to avoid loading large full-res blobs.
      if (record.thumbnailId) {
        const thumb = await getThumbnailBlob(record.id);
        if (thumb?.blob && thumb.blob.size > 0) {
          return thumb.blob;
        }
      }

      const original = await getOriginalImageBlob(record.id);
      if (original?.blob && original.blob.size > 0) {
        return original.blob;
      }

      throw new Error("Image data is unavailable in local browser storage.");
    },
    []
  );

  const runBatch = useCallback(
    async (
      targets: ScreenshotRecord[],
      options?: { allowManualOverride?: boolean }
    ): Promise<ClassificationBatchSummary | null> => {
      if (runningRef.current || targets.length === 0) {
        return null;
      }

      runningRef.current = true;
      cancelRequestedRef.current = false;
      setIsClassifying(true);
      setAiError(null);
      setBatchSummary(null);

      const total = targets.length;
      let processed = 0;
      let classified = 0;
      let uncertain = 0;
      let failed = 0;
      let totalInferenceMs = 0;
      let inferenceSamples = 0;
      let cancelled = false;

      setBatchProgress({
        total,
        processed: 0,
        classified: 0,
        uncertain: 0,
        failed: 0,
        remaining: total,
        currentFileName: targets[0]?.name ?? null,
        cancelling: false,
      });

      try {
        await screenshotClassifierClient.ensureModelReady();
      } catch (error) {
        const message =
          error instanceof Error
            ? error.message
            : "Could not initialize the local AI model.";
        setAiError(message);
        setIsClassifying(false);
        setBatchProgress(null);
        runningRef.current = false;
        return null;
      }

      const ownerId = getTabSessionId();

      for (let index = 0; index < targets.length; index += 1) {
        if (cancelRequestedRef.current) {
          cancelled = true;
          break;
        }

        const record = targets[index];

        // Double-check manual protection before spending inference time.
        if (record.manuallyReviewed && !options?.allowManualOverride) {
          processed += 1;
          continue;
        }

        setBatchProgress({
          total,
          processed,
          classified,
          uncertain,
          failed,
          remaining: total - processed,
          currentFileName: record.name,
          cancelling: cancelRequestedRef.current,
        });

        let renewalTimer: ReturnType<typeof setInterval> | null = null;

        try {
          const processingRecord = await updateScreenshotClassification(
            record.id,
            {
              classificationStatus: "processing",
              classificationError: null,
              processingOwnerId: ownerId,
              processingLeaseExpiresAt: Date.now() + PROCESSING_LEASE_TTL_MS,
            },
            { allowManualOverride: options?.allowManualOverride }
          );
          onRecordUpdated(processingRecord);

          // Renew lease periodically if inference takes longer than expected.
          renewalTimer = setInterval(() => {
            void renewProcessingLease(record.id, ownerId, {
              allowManualOverride: options?.allowManualOverride,
            }).catch(() => {
              // Lease loss or manual override will be handled atomically on commit.
            });
          }, PROCESSING_LEASE_RENEW_INTERVAL_MS);

          const blob = await loadInferenceBlob(record);
          const result = await screenshotClassifierClient.classifyBlob(
            record.id,
            blob
          );

          totalInferenceMs += result.inferenceMs;
          inferenceSamples += 1;

          const updatedRecord = await updateScreenshotClassification(
            record.id,
            {
              categoryId: result.decision.categoryId,
              classificationStatus: "completed",
              classificationSource: "ai",
              classificationScore: result.decision.matchScore,
              classificationModel: result.modelId,
              classificationTaxonomyVersion: result.decision.taxonomyVersion,
              classificationReason: result.decision.reason,
              classificationSuggestedCategoryId:
                result.decision.suggestedCategoryId,
              classifiedAt: Date.now(),
              manuallyReviewed: false,
              classificationError: null,
              processingOwnerId: null,
              processingLeaseExpiresAt: null,
            },
            {
              expectedOwnerId: ownerId,
              allowManualOverride: options?.allowManualOverride,
            }
          );

          onRecordUpdated(updatedRecord);

          if (result.decision.categoryId !== null) {
            classified += 1;
          } else {
            uncertain += 1;
          }
        } catch (error) {
          if (
            error instanceof StorageError &&
            (error.code === "MANUAL_PROTECTED" ||
              error.code === "LOCKED_BY_OTHER_TAB" ||
              error.code === "LEASE_LOST")
          ) {
            // Respect user's manual decision or another active tab's ownership without failing.
            processed += 1;
            setBatchProgress({
              total,
              processed,
              classified,
              uncertain,
              failed,
              remaining: total - processed,
              currentFileName: targets[index + 1]?.name ?? null,
              cancelling: cancelRequestedRef.current,
            });
            continue;
          }

          const message =
            error instanceof Error
              ? error.message
              : "Classification failed for this screenshot.";
          failed += 1;

          try {
            const failedRecord = await updateScreenshotClassification(
              record.id,
              {
                classificationStatus: "failed",
                classificationError: message,
                processingOwnerId: null,
                processingLeaseExpiresAt: null,
              },
              {
                expectedOwnerId: ownerId,
                allowManualOverride: options?.allowManualOverride,
              }
            );
            onRecordUpdated(failedRecord);
          } catch {
            // Ignore secondary storage errors (e.g. deleted, lease lost, or manually reviewed mid-flight).
          }
        } finally {
          if (renewalTimer !== null) {
            clearInterval(renewalTimer);
            renewalTimer = null;
          }
        }

        processed += 1;
        setBatchProgress({
          total,
          processed,
          classified,
          uncertain,
          failed,
          remaining: total - processed,
          currentFileName: targets[index + 1]?.name ?? null,
          cancelling: cancelRequestedRef.current,
        });
      }

      const summary: ClassificationBatchSummary = {
        total,
        processed,
        classified,
        uncertain,
        failed,
        cancelled,
        averageInferenceMs:
          inferenceSamples > 0
            ? Math.round(totalInferenceMs / inferenceSamples)
            : null,
      };

      setBatchSummary(summary);
      setBatchProgress(null);
      setIsClassifying(false);
      runningRef.current = false;
      cancelRequestedRef.current = false;

      return summary;
    },
    [loadInferenceBlob, onRecordUpdated]
  );

  const organizeEligible = useCallback(
    async (screenshots: ScreenshotRecord[]) => {
      const eligible = screenshots.filter(isEligibleForAIClassification);
      if (eligible.length === 0) return null;
      return runBatch(eligible);
    },
    [runBatch]
  );

  /**
   * Explicitly reclassifies AI-sorted / pending / failed screenshots using the
   * expanded 13-category taxonomy while strictly skipping all manually reviewed
   * screenshots and honoring multi-tab processing leases.
   */
  const reclassifyEligibleAI = useCallback(
    async (
      screenshots: ScreenshotRecord[],
      options?: { onlyOutdated?: boolean }
    ) => {
      const eligible = options?.onlyOutdated
        ? screenshots.filter(isOutdatedAIClassification)
        : screenshots.filter(isEligibleForBulkReclassification);
      if (eligible.length === 0) return null;
      return runBatch(eligible, { allowManualOverride: false });
    },
    [runBatch]
  );

  const retryFailed = useCallback(
    async (screenshots: ScreenshotRecord[]) => {
      const failedItems = screenshots.filter(
        (item) =>
          item.classificationStatus === "failed" && !item.manuallyReviewed
      );
      if (failedItems.length === 0) return null;
      return runBatch(failedItems);
    },
    [runBatch]
  );

  const classifyNewlySaved = useCallback(
    async (records: ScreenshotRecord[]) => {
      if (!autoClassifyOnUpload || modelStatus.status !== "ready") {
        return null;
      }
      const eligible = records.filter(isEligibleForAIClassification);
      if (eligible.length === 0) return null;
      return runBatch(eligible);
    },
    [autoClassifyOnUpload, modelStatus.status, runBatch]
  );

  const reclassifySingle = useCallback(
    async (
      record: ScreenshotRecord,
      options?: { allowManualOverride?: boolean }
    ) => {
      return runBatch([record], options);
    },
    [runBatch]
  );

  const cancelClassification = useCallback(() => {
    if (!runningRef.current) return;
    cancelRequestedRef.current = true;
    setBatchProgress((prev) => (prev ? { ...prev, cancelling: true } : prev));
  }, []);

  const dismissSummary = useCallback(() => {
    setBatchSummary(null);
  }, []);

  const dismissError = useCallback(() => {
    setAiError(null);
  }, []);

  return {
    modelStatus,
    isClassifying,
    batchProgress,
    batchSummary,
    aiError,
    autoClassifyOnUpload,
    setAutoClassifyOnUpload,
    organizeEligible,
    reclassifyEligibleAI,
    retryFailed,
    classifyNewlySaved,
    reclassifySingle,
    cancelClassification,
    dismissSummary,
    dismissError,
  };
}
