"use client";

import React, { useEffect } from "react";
import { AlertCircle, Trash2 } from "lucide-react";
import type { ScreenshotRecord } from "@/types/screenshot";

interface DeleteConfirmDialogProps {
  screenshot: ScreenshotRecord | null;
  isDeleting: boolean;
  errorMessage: string | null;
  onCancel: () => void;
  onConfirm: () => void;
}

export function DeleteConfirmDialog({
  screenshot,
  isDeleting,
  errorMessage,
  onCancel,
  onConfirm,
}: DeleteConfirmDialogProps) {
  useEffect(() => {
    if (!screenshot || isDeleting) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onCancel();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [screenshot, isDeleting, onCancel]);

  if (!screenshot) {
    return null;
  }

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

      <div className="relative z-10 w-full max-w-md rounded-2xl border border-line bg-surface p-6 shadow-xl">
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
              Delete screenshot?
            </h2>
            <p
              id="delete-dialog-description"
              className="mt-1.5 text-sm text-ink-secondary leading-relaxed"
            >
              This will permanently remove{" "}
              <span className="font-medium text-ink break-all">
                {screenshot.name}
              </span>{" "}
              and its thumbnail from your browser&apos;s local storage. This
              cannot be undone.
            </p>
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
            type="button"
            id="delete-cancel-button"
            disabled={isDeleting}
            onClick={onCancel}
            className="rounded-xl border border-line-strong bg-surface px-4 py-2 text-sm font-medium text-ink hover:bg-subtle disabled:opacity-50 transition-colors cursor-pointer"
          >
            Cancel
          </button>

          <button
            type="button"
            id="delete-confirm-button"
            disabled={isDeleting}
            onClick={onConfirm}
            className="inline-flex items-center gap-1.5 rounded-xl bg-warn-ink px-4 py-2 text-sm font-medium text-white hover:opacity-90 disabled:opacity-60 transition-opacity cursor-pointer"
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
            <span>{isDeleting ? "Deleting…" : "Delete"}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
