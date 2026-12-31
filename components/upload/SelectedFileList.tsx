"use client";

import React from "react";
import {
  AlertCircle,
  CheckCircle2,
  FileImage,
  Info,
  Trash2,
  X,
} from "lucide-react";
import { formatFileSize, SUPPORTED_FORMATS_LABEL } from "@/lib/file-validation";
import type { RejectedUploadFile, SelectedUploadFile } from "@/types/upload";

interface SelectedFileListProps {
  files: SelectedUploadFile[];
  rejectedFiles: RejectedUploadFile[];
  duplicateCount: number;
  onRemoveFile: (id: string) => void;
  onClearAll: () => void;
  onDismissAlerts: () => void;
}

export function SelectedFileList({
  files,
  rejectedFiles,
  duplicateCount,
  onRemoveFile,
  onClearAll,
  onDismissAlerts,
}: SelectedFileListProps) {
  const totalBytes = files.reduce((sum, item) => sum + item.size, 0);
  const selectionSummary =
    files.length === 0
      ? "No images selected yet."
      : `${files.length} ${files.length === 1 ? "image" : "images"} selected.`;

  return (
    <div className="space-y-3">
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
                Skipped:{" "}
                {rejectedFiles.map((item) => item.name).join(", ")}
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
      {duplicateCount > 0 && (
        <div
          role="status"
          aria-live="polite"
          className="flex items-center justify-between gap-3 rounded-xl border border-line bg-subtle px-4 py-2.5 text-xs text-ink-secondary"
        >
          <div className="flex items-center gap-2 min-w-0">
            <Info className="h-3.5 w-3.5 shrink-0 text-ink-muted" aria-hidden="true" />
            <span>
              {duplicateCount}{" "}
              {duplicateCount === 1
                ? "duplicate image was"
                : "duplicate images were"}{" "}
              already in your selection and skipped.
            </span>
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

      {/* Selection status bar + file list */}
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
            <button
              type="button"
              id="clear-selection-button"
              onClick={onClearAll}
              className="inline-flex items-center gap-1.5 rounded-lg border border-line px-2.5 py-1.5 text-xs font-medium text-ink-secondary hover:bg-subtle hover:text-ink transition-colors cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Clear selection</span>
            </button>
          )}
        </div>

        {files.length > 0 && (
          <>
            <div className="border-t border-line bg-canvas/60 px-4 py-2 sm:px-5 text-xs text-ink-muted">
              Selected files are held temporarily in your browser for this
              preview and are not saved yet.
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
                    onClick={() => onRemoveFile(item.id)}
                    aria-label={`Remove ${item.name}`}
                    className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-ink-muted hover:bg-subtle hover:text-ink transition-colors cursor-pointer"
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
