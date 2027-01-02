"use client";

import React from "react";
import {
  AlertCircle,
  CheckCircle2,
  FileImage,
  HardDriveDownload,
  Info,
  Loader2,
  Trash2,
  X,
} from "lucide-react";
import { formatFileSize, SUPPORTED_FORMATS_LABEL } from "@/lib/file-validation";
import type { SaveBatchProgress, SaveBatchSummary } from "@/types/screenshot";
import type { RejectedUploadFile, SelectedUploadFile } from "@/types/upload";

interface SelectedFileListProps {
  files: SelectedUploadFile[];
  rejectedFiles: RejectedUploadFile[];
  savedDuplicateCount: number;
  batchDuplicateCount: number;
  isSaving: boolean;
  saveProgress: SaveBatchProgress | null;
  saveSummary: SaveBatchSummary | null;
  onRemoveFile: (id: string) => void;
  onClearAll: () => void;
  onSaveFiles: () => void;
  onDismissAlerts: () => void;
  onDismissSummary: () => void;
}

export function SelectedFileList({
  files,
  rejectedFiles,
  savedDuplicateCount,
  batchDuplicateCount,
  isSaving,
  saveProgress,
  saveSummary,
  onRemoveFile,
  onClearAll,
  onSaveFiles,
  onDismissAlerts,
  onDismissSummary,
}: SelectedFileListProps) {
  const totalBytes = files.reduce((sum, item) => sum + item.size, 0);
  const totalDuplicates = savedDuplicateCount + batchDuplicateCount;
  const selectionSummary =
    files.length === 0
      ? "No images selected yet."
      : `${files.length} ${files.length === 1 ? "image" : "images"} selected.`;

  const progressPercent =
    saveProgress && saveProgress.total > 0
      ? Math.round((saveProgress.processed / saveProgress.total) * 100)
      : 0;

  function buildDuplicateMessage(): string {
    const parts: string[] = [];
    if (savedDuplicateCount > 0) {
      parts.push(
        `${savedDuplicateCount} ${
          savedDuplicateCount === 1 ? "image is" : "images are"
        } already saved in your library`
      );
    }
    if (batchDuplicateCount > 0) {
      parts.push(
        `${batchDuplicateCount} ${
          batchDuplicateCount === 1 ? "image was" : "images were"
        } already in your current selection`
      );
    }
    return `Duplicate skipped: ${parts.join(" and ")}.`;
  }

  return (
    <div className="space-y-3">
      {/* Batch save progress banner */}
      {isSaving && saveProgress && (
        <div
          id="upload-save-progress"
          role="status"
          aria-live="polite"
          className="rounded-2xl border border-brand-border bg-brand-soft/60 px-4 py-3.5 sm:px-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
            <div className="flex items-center gap-2 font-medium text-ink min-w-0">
              <Loader2
                className="h-4 w-4 animate-spin text-brand shrink-0"
                aria-hidden="true"
              />
              <span className="truncate">
                Saving screenshots ({saveProgress.processed} of{" "}
                {saveProgress.total})
                {saveProgress.currentFileName
                  ? ` · ${saveProgress.currentFileName}`
                  : ""}
              </span>
            </div>
            <span className="text-xs font-mono text-brand font-medium">
              {progressPercent}%
            </span>
          </div>

          <div
            role="progressbar"
            aria-valuenow={progressPercent}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Screenshot saving progress"
            className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-surface"
          >
            <div
              className="h-full rounded-full bg-brand transition-[width] duration-150"
              style={{ width: `${progressPercent}%` }}
            />
          </div>

          <p className="mt-2 text-xs text-ink-secondary">
            Saved: {saveProgress.saved}
            {saveProgress.skippedDuplicates > 0
              ? ` · Skipped duplicates: ${saveProgress.skippedDuplicates}`
              : ""}
            {saveProgress.failed > 0 ? ` · Failed: ${saveProgress.failed}` : ""}
          </p>
        </div>
      )}

      {/* Post-save completion summary */}
      {!isSaving && saveSummary && saveSummary.total > 0 && (
        <div
          id="upload-save-summary"
          role={saveSummary.failed > 0 ? "alert" : "status"}
          aria-live="polite"
          className={`flex items-start justify-between gap-3 rounded-xl border px-4 py-3 text-sm ${
            saveSummary.failed > 0
              ? "border-warn-border bg-warn-soft text-warn-ink"
              : "border-brand-border bg-brand-soft/70 text-ink"
          }`}
        >
          <div className="flex items-start gap-2.5 min-w-0">
            {saveSummary.failed > 0 ? (
              <AlertCircle
                className="h-4 w-4 shrink-0 mt-0.5"
                aria-hidden="true"
              />
            ) : (
              <CheckCircle2
                className="h-4 w-4 shrink-0 mt-0.5 text-sage"
                aria-hidden="true"
              />
            )}
            <div className="min-w-0 space-y-1">
              <p className="font-medium">
                {saveSummary.saved > 0
                  ? `Saved ${saveSummary.saved} ${
                      saveSummary.saved === 1 ? "screenshot" : "screenshots"
                    } to your local library.`
                  : "No new screenshots were saved."}
                {saveSummary.skippedDuplicates > 0
                  ? ` Skipped ${saveSummary.skippedDuplicates} ${
                      saveSummary.skippedDuplicates === 1
                        ? "duplicate"
                        : "duplicates"
                    }.`
                  : ""}
                {saveSummary.failed > 0
                  ? ` ${saveSummary.failed} failed.`
                  : ""}
              </p>

              {saveSummary.thumbnailFallbacks > 0 && (
                <p className="text-xs opacity-90">
                  {saveSummary.thumbnailFallbacks}{" "}
                  {saveSummary.thumbnailFallbacks === 1
                    ? "image was"
                    : "images were"}{" "}
                  saved at full resolution without a generated thumbnail. You
                  can still open them in Preview.
                </p>
              )}

              {saveSummary.failures.length > 0 && (
                <ul className="mt-1 space-y-0.5 text-xs opacity-90 list-disc pl-4">
                  {saveSummary.failures.slice(0, 5).map((failure, idx) => (
                    <li key={`${failure.fileName}-${idx}`}>
                      <span className="font-medium">{failure.fileName}:</span>{" "}
                      {failure.message}
                    </li>
                  ))}
                  {saveSummary.failures.length > 5 && (
                    <li>
                      And {saveSummary.failures.length - 5} more failed items.
                    </li>
                  )}
                </ul>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={onDismissSummary}
            aria-label="Dismiss save summary"
            className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md opacity-80 hover:bg-black/5 transition-colors cursor-pointer"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Unsupported file warning */}
      {rejectedFiles.length > 0 && (
        <div
          role="alert"
          id="upload-validation-error"
          className="flex items-start justify-between gap-3 rounded-xl border border-warn-border bg-warn-soft px-4 py-3 text-sm text-warn-ink"
        >
          <div className="flex items-start gap-2.5 min-w-0">
            <AlertCircle
              className="h-4 w-4 shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <div className="min-w-0">
              <p className="font-medium">
                Unsupported file type. Only {SUPPORTED_FORMATS_LABEL} images are
                supported.
              </p>
              <p className="mt-1 text-xs opacity-90 break-words">
                Skipped: {rejectedFiles.map((item) => item.name).join(", ")}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onDismissAlerts}
            aria-label="Dismiss validation message"
            className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-warn-ink/80 hover:bg-warn-border/40 transition-colors cursor-pointer"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Duplicate file note */}
      {totalDuplicates > 0 && (
        <div
          id="upload-duplicate-notice"
          role="status"
          aria-live="polite"
          className="flex items-center justify-between gap-3 rounded-xl border border-line bg-subtle px-4 py-2.5 text-xs text-ink-secondary"
        >
          <div className="flex items-center gap-2 min-w-0">
            <Info
              className="h-3.5 w-3.5 shrink-0 text-ink-muted"
              aria-hidden="true"
            />
            <span>{buildDuplicateMessage()}</span>
          </div>
          <button
            type="button"
            onClick={onDismissAlerts}
            aria-label="Dismiss duplicate notice"
            className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded text-ink-muted hover:text-ink transition-colors cursor-pointer"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Selection status bar + Save/Clear actions + staged file list */}
      <div className="rounded-2xl border border-line bg-surface shadow-[0_1px_2px_rgba(28,32,38,0.03)]">
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-5">
          <div
            role="status"
            aria-live="polite"
            id="upload-selection-status"
            className="flex items-center gap-2 text-sm"
          >
            {files.length > 0 ? (
              <CheckCircle2
                className="h-4 w-4 text-brand shrink-0"
                aria-hidden="true"
              />
            ) : (
              <FileImage
                className="h-4 w-4 text-ink-muted shrink-0"
                aria-hidden="true"
              />
            )}
            <span
              className={
                files.length > 0
                  ? "font-medium text-ink"
                  : "text-ink-secondary"
              }
            >
              {selectionSummary}
            </span>
            {files.length > 0 && (
              <span className="text-xs text-ink-muted font-mono">
                ({formatFileSize(totalBytes)} total)
              </span>
            )}
          </div>

          {files.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                id="clear-selection-button"
                disabled={isSaving}
                onClick={onClearAll}
                className="inline-flex items-center gap-1.5 rounded-lg border border-control px-2.5 py-1.5 text-xs font-medium text-ink-secondary hover:bg-subtle hover:text-ink hover:border-control-hover disabled:opacity-50 transition-colors cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Clear selection</span>
              </button>

              <button
                type="button"
                id="save-screenshots-button"
                disabled={isSaving}
                onClick={onSaveFiles}
                className="inline-flex items-center gap-1.5 rounded-lg bg-brand px-3.5 py-1.5 text-xs font-medium text-white shadow-[0_1px_2px_rgba(28,32,38,0.08)] hover:bg-brand-hover disabled:opacity-60 transition-colors cursor-pointer"
              >
                {isSaving ? (
                  <Loader2
                    className="h-3.5 w-3.5 animate-spin"
                    aria-hidden="true"
                  />
                ) : (
                  <HardDriveDownload
                    className="h-3.5 w-3.5"
                    aria-hidden="true"
                  />
                )}
                <span>
                  {isSaving ? "Saving…" : "Save Screenshots"}
                </span>
              </button>
            </div>
          )}
        </div>

        {files.length > 0 && (
          <>
            <div className="border-t border-line bg-canvas/60 px-4 py-2 sm:px-5 text-xs text-ink-muted">
              Review your selected files, then click{" "}
              <span className="font-medium text-ink-secondary">
                Save Screenshots
              </span>{" "}
              to store them locally in your browser.
            </div>
            <ul
              aria-label="Selected screenshot files"
              className="divide-y divide-line max-h-72 overflow-y-auto"
            >
              {files.map((item) => (
                <li
                  key={item.id}
                  className="flex items-center justify-between gap-3 px-4 py-3 sm:px-5 hover:bg-canvas/50 transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      aria-hidden="true"
                      className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-brand"
                    >
                      <FileImage className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <p
                        className="text-sm font-medium text-ink truncate"
                        title={item.name}
                      >
                        {item.name}
                      </p>
                      <div className="mt-0.5 flex items-center gap-2 text-xs text-ink-muted">
                        <span className="rounded bg-subtle px-1.5 py-0.5 text-[10px] font-medium text-ink-secondary">
                          {item.extensionLabel}
                        </span>
                        <span className="font-mono">
                          {formatFileSize(item.size)}
                        </span>
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={isSaving}
                    onClick={() => onRemoveFile(item.id)}
                    aria-label={`Remove ${item.name}`}
                    className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-ink-muted hover:bg-subtle hover:text-ink disabled:opacity-40 transition-colors cursor-pointer"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </div>
  );
}
