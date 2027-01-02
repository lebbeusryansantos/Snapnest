"use client";

import React, { useRef } from "react";
import { AlertCircle, Trash2 } from "lucide-react";
import { useDialogFocusTrap } from "@/hooks/useDialogFocusTrap";
import type { ScreenshotRecord } from "@/types/screenshot";

export type DeleteTarget =
  | { kind: "single"; screenshot: ScreenshotRecord }
  | { kind: "bulk"; screenshots: ScreenshotRecord[] };

interface DeleteConfirmDialogProps {
  target: DeleteTarget | null;
  isDeleting: boolean;
  errorMessage: string | null;
  onCancel: () => void;
  onConfirm: () => void;
}

export function DeleteConfirmDialog({
  target,
  isDeleting,
  errorMessage,
  onCancel,
  onConfirm,
}: DeleteConfirmDialogProps) {
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const cancelButtonRef = useRef<HTMLButtonElement | null>(null);

  useDialogFocusTrap({
    isOpen: target !== null,
    containerRef: dialogRef,
    initialFocusRef: cancelButtonRef,
    onEscape: onCancel,
    canEscape: !isDeleting,
    lockBodyScroll: true,
  });

  if (!target) {
    return null;
  }

  const isBulk = target.kind === "bulk";
  const count = isBulk ? target.screenshots.length : 1;

  return (
    <div
      id="delete-confirm-dialog"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="delete-dialog-title"
      aria-describedby="delete-dialog-description"
      className="fixed inset-0 z-[60] flex items-center justify-center p-4"
    >
      <div
        className="fixed inset-0 bg-ink/45 backdrop-blur-xs"
        aria-hidden="true"
        onClick={isDeleting ? undefined : onCancel}
      />

      <div
        ref={dialogRef}
        tabIndex={-1}
        className="relative z-10 w-full max-w-md rounded-2xl border border-line bg-surface p-6 shadow-xl focus:outline-none"
      >
        <div className="flex items-start gap-3">
          <span
            aria-hidden="true"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-warn-soft text-warn-ink"
          >
            <Trash2 className="h-5 w-5" />
          </span>

          <div className="min-w-0">
            <h2
              id="delete-dialog-title"
              className="text-base font-semibold text-ink"
            >
              {isBulk
                ? `Delete ${count} ${count === 1 ? "screenshot" : "screenshots"}?`
                : "Delete screenshot?"}
            </h2>
            <p
              id="delete-dialog-description"
              className="mt-1.5 text-sm text-ink-secondary leading-relaxed"
            >
              {isBulk ? (
                <>
                  This will permanently remove{" "}
                  <span className="font-medium text-ink">
                    {count} selected{" "}
                    {count === 1 ? "screenshot" : "screenshots"}
                  </span>
                  , their original image files, and their thumbnails from your
                  browser&apos;s local storage. This cannot be undone.
                </>
              ) : (
                <>
                  This will permanently remove{" "}
                  <span className="font-medium text-ink break-all">
                    {target.screenshot.name}
                  </span>{" "}
                  and its thumbnail from your browser&apos;s local storage. This
                  cannot be undone.
                </>
              )}
            </p>

            {isBulk && target.screenshots.length > 0 && (
              <p className="mt-2 text-xs text-ink-muted truncate">
                Including:{" "}
                {target.screenshots
                  .slice(0, 3)
                  .map((s) => s.name)
                  .join(", ")}
                {target.screenshots.length > 3
                  ? ` and ${target.screenshots.length - 3} more`
                  : ""}
              </p>
            )}
          </div>
        </div>

        {errorMessage && (
          <div
            role="alert"
            className="mt-4 flex items-start gap-2 rounded-xl border border-warn-border bg-warn-soft px-3.5 py-2.5 text-xs text-warn-ink"
          >
            <AlertCircle
              className="h-4 w-4 shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <span>{errorMessage}</span>
          </div>
        )}

        <div className="mt-6 flex items-center justify-end gap-2.5">
          <button
            ref={cancelButtonRef}
            type="button"
            id="delete-cancel-button"
            disabled={isDeleting}
            onClick={onCancel}
            className="min-h-[40px] rounded-xl border border-control bg-surface px-4 py-2 text-sm font-medium text-ink hover:bg-subtle hover:border-control-hover disabled:opacity-50 transition-colors cursor-pointer"
          >
            Cancel
          </button>

          <button
            type="button"
            id="delete-confirm-button"
            disabled={isDeleting}
            onClick={onConfirm}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-warn-ink px-4 py-2 text-sm font-medium text-white hover:opacity-90 disabled:opacity-60 transition-opacity cursor-pointer"
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
            <span>
              {isDeleting
                ? "Deleting…"
                : isBulk
                  ? `Delete ${count}`
                  : "Delete"}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
