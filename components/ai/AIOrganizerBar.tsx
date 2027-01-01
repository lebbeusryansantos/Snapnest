"use client";

import React from "react";
import {
  AlertCircle,
  CheckCircle2,
  Cpu,
  Info,
  Loader2,
  RotateCcw,
  Sparkles,
  Square,
  X,
} from "lucide-react";
import type { ModelStatusSnapshot } from "@/lib/ai/classifier-client";
import { AI_MODEL_CONFIG } from "@/lib/categories";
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
  failedCount: number;
  totalCount: number;
  autoClassifyOnUpload: boolean;
  onToggleAutoClassify: (enabled: boolean) => void;
  onOrganizeClick: () => void;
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
  failedCount,
  totalCount,
  autoClassifyOnUpload,
  onToggleAutoClassify,
  onOrganizeClick,
  onRetryFailedClick,
  onCancelClick,
  onDismissSummary,
  onDismissError,
}: AIOrganizerBarProps) {
  const isModelLoading =
    modelStatus.status === "preparing" ||
    modelStatus.status === "downloading" ||
    modelStatus.status === "loading";

  const batchPercent =
    batchProgress && batchProgress.total > 0
      ? Math.round((batchProgress.processed / batchProgress.total) * 100)
      : 0;

  function renderStatusBadge() {
    if (isClassifying) {
      return (
        <span
          id="ai-status-badge"
          className="inline-flex items-center gap-1.5 rounded-full border border-brand-border bg-brand-soft px-2.5 py-0.5 text-xs font-medium text-brand"
        >
          <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
          <span>Classification in progress</span>
        </span>
      );
    }

    if (isModelLoading) {
      return (
        <span
          id="ai-status-badge"
          className="inline-flex items-center gap-1.5 rounded-full border border-brand-border bg-brand-soft px-2.5 py-0.5 text-xs font-medium text-brand"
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
          className="inline-flex items-center gap-1.5 rounded-full border border-warn-border bg-warn-soft px-2.5 py-0.5 text-xs font-medium text-warn-ink"
        >
          <AlertCircle className="h-3 w-3" aria-hidden="true" />
          <span>Classification unavailable</span>
        </span>
      );
    }

    if (batchSummary && !batchSummary.cancelled && batchSummary.failed === 0) {
      return (
        <span
          id="ai-status-badge"
          className="inline-flex items-center gap-1.5 rounded-full border border-line bg-sage-soft px-2.5 py-0.5 text-xs font-medium text-sage"
        >
          <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
          <span>Classification completed</span>
        </span>
      );
    }

    if (modelStatus.status === "ready") {
      return (
        <span
          id="ai-status-badge"
          className="inline-flex items-center gap-1.5 rounded-full border border-line bg-sage-soft px-2.5 py-0.5 text-xs font-medium text-sage"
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
        className="inline-flex items-center gap-1.5 rounded-full border border-line bg-canvas px-2.5 py-0.5 text-xs font-medium text-ink-secondary"
      >
        <span
          aria-hidden="true"
          className="h-1.5 w-1.5 rounded-full bg-ink-muted"
        />
        <span>AI not loaded</span>
      </span>
    );
  }

  return (
    <section
      id="ai-organizer-panel"
      aria-labelledby="ai-organizer-heading"
      className="rounded-2xl border border-line bg-surface p-5 shadow-[0_1px_2px_rgba(28,32,38,0.03)] space-y-4"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2.5">
            <h2
              id="ai-organizer-heading"
              className="text-sm font-semibold text-ink"
            >
              Local AI Organization
            </h2>
            {renderStatusBadge()}
            {modelStatus.backend && (
              <span
                title={
                  modelStatus.fallbackReason ??
                  `Running locally via ${modelStatus.backend.toUpperCase()}`
                }
                className="inline-flex items-center gap-1 rounded-full border border-line bg-subtle px-2 py-0.5 text-[11px] font-medium text-ink-secondary"
              >
                <Cpu className="h-3 w-3 text-ink-muted" aria-hidden="true" />
                <span>
                  {modelStatus.backend === "webgpu"
                    ? "WebGPU"
                    : "WASM CPU fallback"}
                </span>
              </span>
            )}
          </div>

          <p className="text-xs text-ink-secondary leading-relaxed">
            {totalCount === 0
              ? "Save screenshots first, then use local CLIP classification to group Chat Conversations and Gaming automatically."
              : eligibleCount > 0
                ? `${eligibleCount} ${
                    eligibleCount === 1
                      ? "screenshot is ready"
                      : "screenshots are ready"
                  } for automatic classification. Manually reviewed screenshots are always protected.`
                : "All eligible screenshots have been analyzed. Manual category edits are preserved."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {isClassifying ? (
            <button
              type="button"
              id="cancel-ai-button"
              disabled={batchProgress?.cancelling}
              onClick={onCancelClick}
              className="inline-flex items-center gap-1.5 rounded-xl border border-warn-border bg-warn-soft px-3.5 py-2 text-xs font-medium text-warn-ink hover:opacity-90 disabled:opacity-60 transition-opacity cursor-pointer"
            >
              <Square className="h-3.5 w-3.5" aria-hidden="true" />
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
                  className="inline-flex items-center gap-1.5 rounded-xl border border-line-strong bg-surface px-3.5 py-2 text-xs font-medium text-ink hover:bg-subtle transition-colors cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Retry Failed ({failedCount})</span>
                </button>
              )}

              <button
                type="button"
                id="organize-with-ai-button"
                disabled={eligibleCount === 0}
                onClick={onOrganizeClick}
                className="inline-flex items-center gap-1.5 rounded-xl bg-brand px-4 py-2 text-xs font-medium text-white shadow-[0_1px_2px_rgba(28,32,38,0.08)] hover:bg-brand-hover disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer"
              >
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                <span>
                  Organize with AI
                  {eligibleCount > 0 ? ` (${eligibleCount})` : ""}
                </span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Model download / initialization progress */}
      {isModelLoading && (
        <div
          id="ai-model-loading-bar"
          role="status"
          aria-live="polite"
          className="rounded-xl border border-brand-border bg-brand-soft/60 px-4 py-3 space-y-2"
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
              className="h-full rounded-full bg-brand transition-all duration-150"
              style={{
                width: `${modelStatus.progress ?? 15}%`,
              }}
            />
          </div>
          <p className="text-[11px] text-ink-secondary">
            First-time setup requires internet to download{" "}
            {AI_MODEL_CONFIG.modelId} (~{AI_MODEL_CONFIG.approxWebgpuSizeMb}–
            {AI_MODEL_CONFIG.approxWasmSizeMb} MB quantized) into your
            browser&apos;s Cache API. Cached weights may re-download if browser
            storage is cleared or evicted.
          </p>
        </div>
      )}

      {/* Batch analysis progress */}
      {isClassifying && batchProgress && !isModelLoading && (
        <div
          id="ai-batch-progress"
          role="status"
          aria-live="polite"
          className="rounded-xl border border-brand-border bg-brand-soft/60 px-4 py-3 space-y-2"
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
              className="h-full rounded-full bg-brand transition-all duration-150"
              style={{ width: `${batchPercent}%` }}
            />
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-ink-secondary">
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
          className="flex items-start justify-between gap-3 rounded-xl border border-warn-border bg-warn-soft px-4 py-3 text-xs text-warn-ink"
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
            className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md hover:bg-warn-border/40 cursor-pointer"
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
          className={`flex items-start justify-between gap-3 rounded-xl border px-4 py-3 text-xs ${
            batchSummary.failed > 0 || batchSummary.cancelled
              ? "border-warn-border bg-warn-soft text-warn-ink"
              : "border-line bg-canvas text-ink"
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
              <p className="text-ink-secondary">
                Assigned: {batchSummary.classified} · Kept Uncategorized
                (uncertain): {batchSummary.uncertain}
                {batchSummary.failed > 0
                  ? ` · Failed: ${batchSummary.failed}`
                  : ""}
                {batchSummary.averageInferenceMs !== null
                  ? ` · Avg ${batchSummary.averageInferenceMs} ms/image`
                  : ""}
              </p>
              {batchSummary.cancelled && (
                <p className="opacity-90">
                  Completed assignments were kept. Click Organize with AI
                  anytime to resume the rest.
                </p>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={onDismissSummary}
            aria-label="Dismiss classification summary"
            className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-ink-muted hover:text-ink cursor-pointer"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Fallback notice + opt-in auto-classify toggle + transparent download/cache disclosure */}
      <div className="pt-3 border-t border-line space-y-2">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <label className="inline-flex items-center gap-2 text-xs text-ink-secondary cursor-pointer select-none">
            <input
              type="checkbox"
              id="auto-classify-upload-toggle"
              checked={autoClassifyOnUpload}
              onChange={(event) => onToggleAutoClassify(event.target.checked)}
              className="h-3.5 w-3.5 rounded border-line-strong accent-brand cursor-pointer"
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
          First run requires internet to download the ~
          {AI_MODEL_CONFIG.approxWebgpuSizeMb}–
          {AI_MODEL_CONFIG.approxWasmSizeMb} MB CLIP model from Hugging Face
          into your browser cache. Cached files may need to be downloaded again
          if browser storage is cleared or evicted. Your screenshots always
          remain local on this device.
        </p>
      </div>
    </section>
  );
}
