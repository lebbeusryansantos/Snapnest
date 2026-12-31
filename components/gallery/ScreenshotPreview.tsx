"use client";

import React, { useEffect, useState } from "react";
import { AlertCircle, Calendar, HardDrive, Trash2, X } from "lucide-react";
import { formatDateAdded, formatFileSize } from "@/lib/file-validation";
import { getOriginalImageBlob } from "@/lib/storage/screenshot-repository";
import type { ScreenshotRecord } from "@/types/screenshot";

interface ScreenshotPreviewProps {
  screenshot: ScreenshotRecord | null;
  onClose: () => void;
  onRequestDelete: (screenshot: ScreenshotRecord) => void;
}

interface ScreenshotPreviewModalProps {
  screenshot: ScreenshotRecord;
  onClose: () => void;
  onRequestDelete: (screenshot: ScreenshotRecord) => void;
}

function ScreenshotPreviewModal({
  screenshot,
  onClose,
  onRequestDelete,
}: ScreenshotPreviewModalProps) {
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onClose();
      }
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [onClose]);

  useEffect(() => {
    let isCancelled = false;
    let createdObjectUrl: string | null = null;
    const targetId = screenshot.id;

    async function loadOriginal() {
      try {
        const record = await getOriginalImageBlob(targetId);
        if (isCancelled) return;

        if (!record || !record.blob || record.blob.size === 0) {
          setErrorMessage(
            "The original image file could not be found in local browser storage."
          );
          return;
        }

        createdObjectUrl = URL.createObjectURL(record.blob);
        setImageUrl(createdObjectUrl);
      } catch (error) {
        if (!isCancelled) {
          setErrorMessage(
            error instanceof Error
              ? error.message
              : "Could not load the full-resolution screenshot."
          );
        }
      } finally {
        if (!isCancelled) {
          setIsLoading(false);
        }
      }
    }

    void loadOriginal();

    return () => {
      isCancelled = true;
      if (createdObjectUrl) {
        URL.revokeObjectURL(createdObjectUrl);
      }
    };
  }, [screenshot.id]);

  return (
    <div
      id="screenshot-preview-modal"
      role="dialog"
      aria-modal="true"
      aria-labelledby="preview-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6"
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-ink/55 backdrop-blur-xs"
        aria-hidden="true"
        onClick={onClose}
      />

      {/* Modal panel */}
      <div className="relative z-10 flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-xl">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3.5 sm:px-5">
          <div className="min-w-0">
            <h2
              id="preview-modal-title"
              className="truncate text-sm sm:text-base font-semibold text-ink"
              title={screenshot.name}
            >
              {screenshot.name}
            </h2>
            <p className="mt-0.5 text-xs text-ink-muted">
              Original full-resolution preview · Uncategorized
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              id="preview-delete-button"
              onClick={() => onRequestDelete(screenshot)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-line px-2.5 py-1.5 text-xs font-medium text-ink-secondary hover:bg-warn-soft hover:text-warn-ink transition-colors cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Delete</span>
            </button>

            <button
              type="button"
              id="preview-close-button"
              onClick={onClose}
              aria-label="Close preview"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-line bg-surface text-ink-secondary hover:bg-subtle hover:text-ink transition-colors cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Image viewport */}
        <div className="flex-1 overflow-auto bg-canvas p-4 sm:p-6 flex items-center justify-center min-h-[260px]">
          {isLoading ? (
            <div className="flex flex-col items-center gap-2.5 text-sm text-ink-secondary">
              <div className="h-7 w-7 animate-spin rounded-full border-2 border-line-strong border-t-brand" />
              <span>Loading full-resolution screenshot…</span>
            </div>
          ) : errorMessage ? (
            <div
              role="alert"
              className="flex max-w-md items-start gap-2.5 rounded-xl border border-warn-border bg-warn-soft px-4 py-3 text-sm text-warn-ink"
            >
              <AlertCircle
                className="h-4 w-4 shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <p>{errorMessage}</p>
            </div>
          ) : imageUrl ? (
            // Blob URLs generated on demand from IndexedDB cannot use next/image optimization.
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={imageUrl}
              alt={screenshot.name}
              onError={() =>
                setErrorMessage(
                  "This image could not be decoded by the browser. The file may be corrupted."
                )
              }
              className="max-h-[70vh] max-w-full rounded-lg border border-line bg-surface object-contain shadow-xs"
            />
          ) : null}
        </div>

        {/* Footer metadata */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line bg-surface px-4 py-3 sm:px-5 text-xs text-ink-secondary">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <span className="font-mono">
              {formatFileSize(screenshot.fileSize)}
            </span>
            {screenshot.width && screenshot.height && (
              <span className="font-mono">
                {screenshot.width} × {screenshot.height}px
              </span>
            )}
            <span className="inline-flex items-center gap-1">
              <Calendar
                className="h-3.5 w-3.5 text-ink-muted"
                aria-hidden="true"
              />
              <span>Added {formatDateAdded(screenshot.dateAdded)}</span>
            </span>
          </div>

          <span className="inline-flex items-center gap-1.5 text-ink-muted">
            <HardDrive className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Stored locally on this device</span>
          </span>
        </div>
      </div>
    </div>
  );
}

export function ScreenshotPreview({
  screenshot,
  onClose,
  onRequestDelete,
}: ScreenshotPreviewProps) {
  if (!screenshot) {
    return null;
  }

  return (
    <ScreenshotPreviewModal
      key={screenshot.id}
      screenshot={screenshot}
      onClose={onClose}
      onRequestDelete={onRequestDelete}
    />
  );
}
