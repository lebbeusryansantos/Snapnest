"use client";

import React, { useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Cpu,
  Info,
  Loader2,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Square,
  X,
} from "lucide-react";
import type { ModelStatusSnapshot } from "@/lib/ai/classifier-client";
import { AI_MODEL_CONFIG, SCREENSHOT_CATEGORIES } from "@/lib/categories";
import type {
  ClassificationBatchProgress,
  ClassificationBatchSummary,
} from "@/types/screenshot";

interface AIOrganizerBarProps {
  modelStatus: ModelStatusSnapshot;
  isClassifying: boolean;
  batchProgress: ClassificationBatchProgress | null;
  batchSummary: ClassificationBatchSummary | null;
  aiError: string | null;
  eligibleCount: number;
  reclassifiableAiCount: number;
  outdatedAiCount: number;
  manuallyReviewedCount: number;
  failedCount: number;
  totalCount: number;
  autoClassifyOnUpload: boolean;
  onToggleAutoClassify: (enabled: boolean) => void;
  onOrganizeClick: () => void;
  onReclassifyAiClick: (onlyOutdated: boolean) => void;
  onRetryFailedClick: () => void;
  onCancelClick: () => void;
  onDismissSummary: () => void;
  onDismissError: () => void;
}

export function AIOrganizerBar({
  modelStatus,
  isClassifying,
  batchProgress,
  batchSummary,
  aiError,
  eligibleCount,
  reclassifiableAiCount,
  outdatedAiCount,
  manuallyReviewedCount,
  failedCount,
  totalCount,
  autoClassifyOnUpload,
  onToggleAutoClassify,
  onOrganizeClick,
  onReclassifyAiClick,
  onRetryFailedClick,
  onCancelClick,
  onDismissSummary,
  onDismissError,
}: AIOrganizerBarProps) {
  const [confirmReclassifyMode, setConfirmReclassifyMode] = useState<
    "outdated" | "all-ai" | null
  >(null);
  const [detailsOpen, setDetailsOpen] = useState(false);

  const isModelLoading =
    modelStatus.status === "preparing" ||
    modelStatus.status === "downloading" ||
    modelStatus.status === "loading";

  const batchPercent =
    batchProgress && batchProgress.total > 0
      ? Math.round((batchProgress.processed / batchProgress.total) * 100)
      : 0;

  const builtInCount = SCREENSHOT_CATEGORIES.length;

  function renderStatusBadge() {
    if (isClassifying) {
      return (
        <span
          id="ai-status-badge"
          className="inline-flex items-center gap-1.5 rounded-full border border-brand-border bg-brand-soft px-2 py-0.5 text-[11px] font-medium text-brand"
        >
          <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
          <span>Analyzing</span>
        </span>
      );
    }

    if (isModelLoading) {
      return (
        <span
          id="ai-status-badge"
          className="inline-flex items-center gap-1.5 rounded-full border border-brand-border bg-brand-soft px-2 py-0.5 text-[11px] font-medium text-brand"
        >
          <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
          <span>{modelStatus.message}</span>
        </span>
      );
    }

    if (modelStatus.status === "error") {
      return (
        <span
          id="ai-status-badge"
          className="inline-flex items-center gap-1.5 rounded-full border border-warn-border bg-warn-soft px-2 py-0.5 text-[11px] font-medium text-warn-ink"
        >
          <AlertCircle className="h-3 w-3" aria-hidden="true" />
          <span>Unavailable</span>
        </span>
      );
    }

    if (batchSummary && !batchSummary.cancelled && batchSummary.failed === 0) {
      return (
        <span
          id="ai-status-badge"
          className="inline-flex items-center gap-1.5 rounded-full border border-cat-sage-border bg-sage-soft px-2 py-0.5 text-[11px] font-medium text-sage"
        >
          <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
          <span>Completed</span>
        </span>
      );
    }

    if (modelStatus.status === "ready") {
      return (
        <span
          id="ai-status-badge"
          className="inline-flex items-center gap-1.5 rounded-full border border-cat-sage-border bg-sage-soft px-2 py-0.5 text-[11px] font-medium text-sage"
        >
          <span
            aria-hidden="true"
            className="h-1.5 w-1.5 rounded-full bg-sage"
          />
          <span>AI ready</span>
        </span>
      );
    }

    return (
      <span
        id="ai-status-badge"
        className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-2 py-0.5 text-[11px] font-medium text-ink-secondary"
      >
        <span
          aria-hidden="true"
          className="h-1.5 w-1.5 rounded-full bg-ink-muted"
        />
        <span>AI idle</span>
      </span>
    );
  }

  const conciseSummaryText =
    totalCount === 0
      ? `${builtInCount} built-in categories · local CLIP`
      : eligibleCount > 0
        ? `${eligibleCount} ready for AI (${manuallyReviewedCount} manual protected)`
        : outdatedAiCount > 0
          ? `${outdatedAiCount} sorted with earlier 2-category model`
          : `All eligible screenshots sorted · ${builtInCount} built-in categories`;

  return (
    <section
      id="ai-organizer-panel"
      aria-labelledby="ai-organizer-heading"
      className="rounded-xl border border-line bg-subtle/75 px-3.5 py-2.5 space-y-2.5"
    >
      {/* Compact primary utility bar */}
      <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 min-w-0">
          <h2
            id="ai-organizer-heading"
            className="text-xs font-semibold text-ink shrink-0"
          >
            Local AI
          </h2>
          {renderStatusBadge()}
          {modelStatus.backend && (
            <span
              title={
                modelStatus.fallbackReason ??
                `Running locally via ${modelStatus.backend.toUpperCase()}`
              }
              className="inline-flex items-center gap-1 rounded-full border border-line bg-surface px-2 py-0.5 text-[11px] font-medium text-ink-secondary"
            >
              <Cpu className="h-3 w-3 text-ink-muted" aria-hidden="true" />
              <span>
                {modelStatus.backend === "webgpu" ? "WebGPU" : "WASM"}
              </span>
            </span>
          )}
          <span className="text-xs text-ink-secondary truncate">
            {conciseSummaryText}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
          {isClassifying ? (
            <button
              type="button"
              id="cancel-ai-button"
              disabled={batchProgress?.cancelling}
              onClick={onCancelClick}
              className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-warn-border bg-warn-soft px-3 py-1 text-xs font-medium text-warn-ink hover:opacity-90 disabled:opacity-60 transition-opacity cursor-pointer"
            >
              <Square className="h-3 w-3" aria-hidden="true" />
              <span>
                {batchProgress?.cancelling ? "Stopping…" : "Cancel"}
              </span>
            </button>
          ) : (
            <>
              {failedCount > 0 && (
                <button
                  type="button"
                  id="retry-failed-ai-button"
                  onClick={onRetryFailedClick}
                  className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-control bg-surface px-2.5 py-1 text-xs font-medium text-ink hover:bg-subtle hover:border-control-hover transition-colors cursor-pointer"
                >
                  <RotateCcw className="h-3 w-3" aria-hidden="true" />
                  <span>Retry ({failedCount})</span>
                </button>
              )}

              {reclassifiableAiCount > 0 && (
                <button
                  type="button"
                  id="reclassify-ai-button"
                  onClick={() =>
                    setConfirmReclassifyMode(
                      outdatedAiCount > 0 ? "outdated" : "all-ai"
                    )
                  }
                  className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-control bg-surface px-2.5 py-1 text-xs font-medium text-ink hover:bg-subtle hover:border-control-hover transition-colors cursor-pointer"
                >
                  <RefreshCw
                    className="h-3 w-3 text-brand"
                    aria-hidden="true"
                  />
                  <span>
                    Reclassify AI (
                    {outdatedAiCount > 0
                      ? outdatedAiCount
                      : reclassifiableAiCount}
                    )
                  </span>
                </button>
              )}

              <button
                type="button"
                id="organize-with-ai-button"
                disabled={eligibleCount === 0}
                onClick={() => {
                  setConfirmReclassifyMode(null);
                  onOrganizeClick();
                }}
                className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg bg-brand px-3 py-1 text-xs font-medium text-white shadow-[0_1px_2px_rgba(28,32,38,0.06)] hover:bg-brand-hover disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer"
              >
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                <span>
                  Organize with AI
                  {eligibleCount > 0 ? ` (${eligibleCount})` : ""}
                </span>
              </button>
            </>
          )}

          <button
            type="button"
            id="ai-details-toggle"
            aria-expanded={detailsOpen}
            aria-controls="ai-secondary-details"
            onClick={() => setDetailsOpen((prev) => !prev)}
            className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-control bg-surface px-2.5 py-1 text-xs font-medium text-ink-secondary hover:bg-subtle hover:text-ink hover:border-control-hover transition-colors cursor-pointer"
          >
            <span>Options</span>
            {detailsOpen ? (
              <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Explicit confirmation before bulk reclassification of existing AI records */}
      {!isClassifying && confirmReclassifyMode && (
        <div
          id="reclassify-confirm-panel"
          role="region"
          aria-label="Confirm bulk AI reclassification"
          className="rounded-lg border border-brand-border bg-surface px-3.5 py-3 text-xs text-ink space-y-2"
        >
          <div className="flex items-start gap-2">
            <ShieldCheck
              className="h-4 w-4 text-brand shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <div className="space-y-0.5">
              <p className="font-medium text-ink">
                {confirmReclassifyMode === "outdated"
                  ? `Reclassify ${outdatedAiCount} screenshots previously sorted with the older 2-category model?`
                  : `Reclassify ${reclassifiableAiCount} eligible AI/pending screenshots with the expanded ${builtInCount}-category taxonomy?`}
              </p>
              <p className="text-ink-secondary leading-relaxed">
                {manuallyReviewedCount > 0
                  ? `Your ${manuallyReviewedCount} manually reviewed ${
                      manuallyReviewedCount === 1
                        ? "screenshot will"
                        : "screenshots will"
                    } stay untouched.`
                  : "Any screenshots you manually categorize stay protected."}{" "}
                You can cancel at any point during processing.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 pl-6">
            <button
              type="button"
              id="confirm-reclassify-ai-button"
              onClick={() => {
                const onlyOutdated = confirmReclassifyMode === "outdated";
                setConfirmReclassifyMode(null);
                onReclassifyAiClick(onlyOutdated);
              }}
              className="inline-flex min-h-[32px] items-center gap-1.5 rounded-lg bg-brand px-3 py-1 text-xs font-medium text-white hover:bg-brand-hover transition-colors cursor-pointer"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
                {confirmReclassifyMode === "outdated"
                  ? `Reclassify ${outdatedAiCount} outdated`
                  : `Reclassify ${reclassifiableAiCount} eligible`}
              </span>
            </button>

            {confirmReclassifyMode === "outdated" &&
              reclassifiableAiCount > outdatedAiCount && (
                <button
                  type="button"
                  id="confirm-reclassify-all-ai-button"
                  onClick={() => {
                    setConfirmReclassifyMode(null);
                    onReclassifyAiClick(false);
                  }}
                  className="inline-flex min-h-[32px] items-center gap-1.5 rounded-lg border border-control bg-surface px-3 py-1 text-xs font-medium text-ink hover:bg-subtle transition-colors cursor-pointer"
                >
                  <span>
                    Reclassify all {reclassifiableAiCount} AI/pending instead
                  </span>
                </button>
              )}

            <button
              type="button"
              onClick={() => setConfirmReclassifyMode(null)}
              className="inline-flex min-h-[32px] items-center rounded-lg border border-control bg-surface px-3 py-1 text-xs font-medium text-ink-secondary hover:bg-subtle hover:text-ink transition-colors cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Model download / initialization progress */}
      {isModelLoading && (
        <div
          id="ai-model-loading-bar"
          role="status"
          aria-live="polite"
          className="rounded-lg border border-brand-border bg-brand-soft/70 px-3.5 py-2.5 space-y-1.5"
        >
          <div className="flex items-center justify-between gap-2 text-xs font-medium text-ink">
            <span>{modelStatus.message}</span>
            {modelStatus.progress !== null && (
              <span className="font-mono text-brand">
                {modelStatus.progress}%
              </span>
            )}
          </div>
          <div
            role="progressbar"
            aria-valuenow={modelStatus.progress ?? 0}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="AI model download progress"
            className="h-1.5 w-full overflow-hidden rounded-full bg-surface"
          >
            <div
              className="h-full rounded-full bg-brand transition-[width] duration-150"
              style={{
                width: `${modelStatus.progress ?? 15}%`,
              }}
            />
          </div>
          <p className="text-[11px] text-ink-secondary">
            First-time setup downloads {AI_MODEL_CONFIG.modelId} (~
            {AI_MODEL_CONFIG.approxWebgpuSizeMb}–
            {AI_MODEL_CONFIG.approxWasmSizeMb} MB quantized) into your
            browser&apos;s Cache API.
          </p>
        </div>
      )}

      {/* Batch analysis progress */}
      {isClassifying && batchProgress && !isModelLoading && (
        <div
          id="ai-batch-progress"
          role="status"
          aria-live="polite"
          className="rounded-lg border border-brand-border bg-brand-soft/70 px-3.5 py-2.5 space-y-1.5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-medium text-ink">
            <span className="truncate">
              Analyzing screenshot{" "}
              {Math.min(batchProgress.processed + 1, batchProgress.total)} of{" "}
              {batchProgress.total}
              {batchProgress.currentFileName
                ? ` · ${batchProgress.currentFileName}`
                : ""}
            </span>
            <span className="font-mono text-brand">{batchPercent}%</span>
          </div>

          <div
            role="progressbar"
            aria-valuenow={batchPercent}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Screenshot AI classification progress"
            className="h-1.5 w-full overflow-hidden rounded-full bg-surface"
          >
            <div
              className="h-full rounded-full bg-brand transition-[width] duration-150"
              style={{ width: `${batchPercent}%` }}
            />
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-ink-secondary tabular-nums">
            <span>Classified: {batchProgress.classified}</span>
            <span>Uncertain: {batchProgress.uncertain}</span>
            <span>Failed: {batchProgress.failed}</span>
            <span>Remaining: {batchProgress.remaining}</span>
          </div>
        </div>
      )}

      {/* AI error banner */}
      {aiError && (
        <div
          id="ai-error-banner"
          role="alert"
          className="flex items-start justify-between gap-3 rounded-lg border border-warn-border bg-warn-soft px-3.5 py-2.5 text-xs text-warn-ink"
        >
          <div className="flex items-start gap-2 min-w-0">
            <AlertCircle
              className="h-4 w-4 shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <div className="min-w-0 space-y-0.5">
              <p className="font-medium">{aiError}</p>
              <p className="opacity-90">
                Your saved screenshots are unaffected. You can still organize
                them manually or retry AI later.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onDismissError}
            aria-label="Dismiss AI error"
            className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md hover:bg-warn-border/40 cursor-pointer"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Batch completion summary */}
      {!isClassifying && batchSummary && (
        <div
          id="ai-batch-summary"
          role="status"
          aria-live="polite"
          className={`flex items-start justify-between gap-3 rounded-lg border px-3.5 py-2.5 text-xs ${
            batchSummary.failed > 0 || batchSummary.cancelled
              ? "border-warn-border bg-warn-soft text-warn-ink"
              : "border-line bg-surface text-ink"
          }`}
        >
          <div className="flex items-start gap-2 min-w-0">
            {batchSummary.failed > 0 || batchSummary.cancelled ? (
              <Info className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
            ) : (
              <CheckCircle2
                className="h-4 w-4 shrink-0 mt-0.5 text-sage"
                aria-hidden="true"
              />
            )}
            <div className="min-w-0 space-y-0.5">
              <p className="font-medium">
                {batchSummary.cancelled
                  ? `Classification paused after ${batchSummary.processed} of ${batchSummary.total} screenshots.`
                  : `Finished analyzing ${batchSummary.processed} ${
                      batchSummary.processed === 1
                        ? "screenshot"
                        : "screenshots"
                    }.`}
              </p>
              <p className="text-ink-secondary tabular-nums">
                Assigned: {batchSummary.classified} · Kept Uncategorized:
                {" "}
                {batchSummary.uncertain}
                {batchSummary.failed > 0
                  ? ` · Failed: ${batchSummary.failed}`
                  : ""}
                {batchSummary.averageInferenceMs !== null
                  ? ` · Avg ${batchSummary.averageInferenceMs} ms/image`
                  : ""}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onDismissSummary}
            aria-label="Dismiss classification summary"
            className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-ink-muted hover:text-ink cursor-pointer"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Expandable secondary options & model cache disclosure */}
      {detailsOpen && (
        <div
          id="ai-secondary-details"
          className="pt-2.5 border-t border-line space-y-2"
        >
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <label className="inline-flex items-center gap-2 text-xs text-ink-secondary cursor-pointer select-none">
              <input
                type="checkbox"
                id="auto-classify-upload-toggle"
                checked={autoClassifyOnUpload}
                onChange={(event) => onToggleAutoClassify(event.target.checked)}
                className="h-4 w-4 rounded border-control accent-brand cursor-pointer"
              />
              <span>Auto-classify newly saved uploads once AI is loaded</span>
            </label>

            {modelStatus.fallbackUsed && modelStatus.fallbackReason && (
              <p className="text-[11px] text-ink-muted">
                {modelStatus.fallbackReason}
              </p>
            )}
          </div>

          <p
            id="ai-download-disclosure"
            className="text-[11px] text-ink-muted leading-relaxed"
          >
            CLIP compares each screenshot against multiple visual descriptions
            across {builtInCount} built-in categories locally on your device —
            it suggests categories based on visual similarity rather than
            guaranteed accuracy. First run downloads ~
            {AI_MODEL_CONFIG.approxWebgpuSizeMb}–
            {AI_MODEL_CONFIG.approxWasmSizeMb} MB of quantized model weights
            from Hugging Face into your browser cache.
          </p>
        </div>
      )}
    </section>
  );
}
