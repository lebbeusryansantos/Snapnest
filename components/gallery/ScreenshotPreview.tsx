"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  Calendar,
  ChevronLeft,
  ChevronRight,
  HardDrive,
  Info,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { useDialogFocusTrap } from "@/hooks/useDialogFocusTrap";
import { isTopDialog } from "@/lib/a11y/focus-trap";
import {
  ADD_OTHER_CATEGORY_VALUE,
  getCategoryLabel,
  type CategoryDefinition,
} from "@/lib/categories";
import { formatDateAdded, formatFileSize } from "@/lib/file-validation";
import { getOriginalImageBlob } from "@/lib/storage/screenshot-repository";
import type { CustomCategoryRecord, ScreenshotRecord } from "@/types/screenshot";

interface ScreenshotPreviewProps {
  screenshot: ScreenshotRecord | null;
  categories: readonly CategoryDefinition[];
  customCategories: readonly CustomCategoryRecord[];
  currentIndex: number;
  totalInView: number;
  isAiBusy: boolean;
  onClose: () => void;
  onPrev: (() => void) | null;
  onNext: (() => void) | null;
  onRequestDelete: (screenshot: ScreenshotRecord) => void;
  onManualCategoryChange: (
    screenshotId: string,
    categoryId: string | null
  ) => void;
  onRequestAddCategory?: (screenshotId: string) => void;
  onReclassifySingle: (
    screenshot: ScreenshotRecord,
    options?: { allowManualOverride?: boolean }
  ) => void;
}

interface PreviewImageCanvasProps {
  screenshotId: string;
  screenshotName: string;
}

function PreviewImageCanvas({
  screenshotId,
  screenshotName,
}: PreviewImageCanvasProps) {
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    let isCancelled = false;
    let createdObjectUrl: string | null = null;

    async function loadOriginal() {
      try {
        const record = await getOriginalImageBlob(screenshotId);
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
  }, [screenshotId]);

  if (isLoading) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="flex flex-col items-center gap-2.5 text-sm text-ink-secondary"
      >
        <div
          aria-hidden="true"
          className="h-7 w-7 animate-spin rounded-full border-2 border-line-strong border-t-brand"
        />
        <span>Loading full-resolution screenshot…</span>
      </div>
    );
  }

  if (errorMessage) {
    return (
      <div
        role="alert"
        className="flex max-w-md items-start gap-2.5 rounded-xl border border-warn-border bg-warn-soft px-4 py-3 text-sm text-warn-ink"
      >
        <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
        <p>{errorMessage}</p>
      </div>
    );
  }

  if (!imageUrl) {
    return null;
  }

  return (
    // Blob URLs generated on demand from IndexedDB cannot use next/image optimization.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={imageUrl}
      alt={screenshotName}
      onError={() =>
        setErrorMessage(
          "This image could not be decoded by the browser. The file may be corrupted."
        )
      }
      className="max-h-[70vh] max-w-full rounded-lg border border-line bg-surface object-contain shadow-xs"
    />
  );
}

interface ScreenshotPreviewModalProps
  extends Omit<ScreenshotPreviewProps, "screenshot"> {
  screenshot: ScreenshotRecord;
}

function ScreenshotPreviewModal({
  screenshot,
  categories,
  customCategories,
  currentIndex,
  totalInView,
  isAiBusy,
  onClose,
  onPrev,
  onNext,
  onRequestDelete,
  onManualCategoryChange,
  onRequestAddCategory,
  onReclassifySingle,
}: ScreenshotPreviewModalProps) {
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const [confirmOverrideId, setConfirmOverrideId] = useState<string | null>(
    null
  );
  const confirmOverrideOpen = confirmOverrideId === screenshot.id;

  useDialogFocusTrap({
    isOpen: true,
    containerRef: dialogRef,
    initialFocusRef: closeButtonRef,
    onEscape: onClose,
    lockBodyScroll: true,
  });

  useEffect(() => {
    function handleArrowKeyDown(event: KeyboardEvent) {
      // Only browse screenshots when this preview modal is the topmost open dialog.
      if (!isTopDialog(dialogRef.current)) return;

      const target = event.target as HTMLElement | null;
      const isFormControl =
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "SELECT" ||
          target.tagName === "TEXTAREA");
      if (isFormControl) return;

      if (event.key === "ArrowLeft" && onPrev) {
        event.preventDefault();
        onPrev();
      } else if (event.key === "ArrowRight" && onNext) {
        event.preventDefault();
        onNext();
      }
    }

    window.addEventListener("keydown", handleArrowKeyDown);
    return () => window.removeEventListener("keydown", handleArrowKeyDown);
  }, [onPrev, onNext]);

  const categoryLabel = getCategoryLabel(
    screenshot.categoryId,
    customCategories
  );
  const suggestedLabel = screenshot.classificationSuggestedCategoryId
    ? getCategoryLabel(
        screenshot.classificationSuggestedCategoryId,
        customCategories
      )
    : null;

  const builtInCategories = categories.filter((c) => !c.isCustom);
  const userCategories = categories.filter((c) => c.isCustom);

  const sourceDescription = screenshot.manuallyReviewed
    ? "Manually categorized (protected)"
    : screenshot.classificationSource === "ai"
      ? "Suggested locally by AI"
      : screenshot.classificationStatus === "failed"
        ? "Classification failed"
        : "Awaiting AI classification";

  function handleReclassifyClick() {
    if (screenshot.manuallyReviewed) {
      setConfirmOverrideId(screenshot.id);
      return;
    }
    onReclassifySingle(screenshot, { allowManualOverride: false });
  }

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

      {/* Modal panel (remains mounted while stepping prev/next so focus stays trapped) */}
      <div
        ref={dialogRef}
        tabIndex={-1}
        className="relative z-10 flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-xl focus:outline-none"
      >
        {/* Header */}
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between border-b border-line px-4 py-3 sm:px-5">
          <div className="min-w-0 flex-1">
            <h2
              id="preview-modal-title"
              className="truncate text-sm sm:text-base font-semibold text-ink"
              title={screenshot.name}
            >
              {screenshot.name}
            </h2>
            <p className="mt-0.5 text-xs text-ink-muted tabular-nums">
              {categoryLabel} · {sourceDescription}
              {totalInView > 1 && currentIndex >= 0
                ? ` · ${currentIndex + 1} of ${totalInView}`
                : ""}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
            {totalInView > 1 && (
              <div className="inline-flex items-center gap-1 mr-0.5">
                <button
                  type="button"
                  id="preview-prev-button"
                  disabled={!onPrev}
                  onClick={onPrev ?? undefined}
                  aria-label="Previous screenshot"
                  className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-control bg-surface text-ink-secondary hover:bg-subtle hover:text-ink hover:border-control-hover disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  id="preview-next-button"
                  disabled={!onNext}
                  onClick={onNext ?? undefined}
                  aria-label="Next screenshot"
                  className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-control bg-surface text-ink-secondary hover:bg-subtle hover:text-ink hover:border-control-hover disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                >
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            )}

            <label htmlFor="preview-category-select" className="sr-only">
              Change screenshot category
            </label>
            <select
              id="preview-category-select"
              value={screenshot.categoryId ?? "uncategorized"}
              onChange={(event) => {
                const value = event.target.value;
                if (value === ADD_OTHER_CATEGORY_VALUE) {
                  onRequestAddCategory?.(screenshot.id);
                  return;
                }
                setConfirmOverrideId(null);
                onManualCategoryChange(
                  screenshot.id,
                  value === "uncategorized" ? null : value
                );
              }}
              className="min-h-[40px] max-w-[165px] sm:max-w-none rounded-lg border border-control bg-canvas px-2.5 py-1.5 text-xs font-medium text-ink hover:border-control-hover focus:border-brand cursor-pointer"
            >
              <option value="uncategorized">Uncategorized</option>
              <optgroup label="Built-in Categories">
                {builtInCategories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </optgroup>
              {userCategories.length > 0 && (
                <optgroup label="Custom Categories">
                  {userCategories.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
                </optgroup>
              )}
              {onRequestAddCategory && (
                <option value={ADD_OTHER_CATEGORY_VALUE}>+ Add Other…</option>
              )}
            </select>

            <button
              type="button"
              id="preview-reclassify-button"
              disabled={isAiBusy}
              onClick={handleReclassifyClick}
              aria-label="Re-run AI classification"
              className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center gap-1.5 rounded-lg border border-control px-2.5 py-1.5 text-xs font-medium text-ink-secondary hover:bg-subtle hover:text-ink hover:border-control-hover disabled:opacity-50 transition-colors cursor-pointer"
            >
              <Sparkles className="h-4 w-4 text-brand" aria-hidden="true" />
              <span className="hidden sm:inline">Re-run AI</span>
            </button>

            <button
              type="button"
              id="preview-delete-button"
              onClick={() => onRequestDelete(screenshot)}
              aria-label={`Delete ${screenshot.name}`}
              className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center gap-1.5 rounded-lg border border-control px-2.5 py-1.5 text-xs font-medium text-ink-secondary hover:bg-warn-soft hover:text-warn-ink hover:border-warn-border transition-colors cursor-pointer"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">Delete</span>
            </button>

            <button
              ref={closeButtonRef}
              type="button"
              id="preview-close-button"
              onClick={onClose}
              aria-label="Close preview"
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-control bg-surface text-ink-secondary hover:bg-subtle hover:text-ink hover:border-control-hover transition-colors cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Deliberate confirmation before overriding a manual classification */}
        {confirmOverrideOpen && (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-3 border-b border-warn-border bg-warn-soft px-4 py-2.5 sm:px-5 text-xs text-warn-ink"
          >
            <p>
              You manually categorized this screenshot. Let AI analyze and
              replace your manual choice?
            </p>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setConfirmOverrideId(null)}
                className="rounded-lg border border-warn-border bg-surface px-2.5 py-1 font-medium text-ink hover:bg-subtle cursor-pointer"
              >
                Keep manual
              </button>
              <button
                type="button"
                id="confirm-ai-override-button"
                onClick={() => {
                  setConfirmOverrideId(null);
                  onReclassifySingle(screenshot, {
                    allowManualOverride: true,
                  });
                }}
                className="rounded-lg bg-warn-ink px-2.5 py-1 font-medium text-white hover:opacity-90 cursor-pointer"
              >
                Re-run AI
              </button>
            </div>
          </div>
        )}

        {/* Honest AI classification explanation / suggestion bar */}
        {!screenshot.manuallyReviewed &&
          (screenshot.classificationReason ||
            screenshot.classificationStatus === "failed") && (
            <div
              id="preview-ai-explanation"
              className={`flex flex-wrap items-center justify-between gap-2.5 border-b px-4 py-2.5 sm:px-5 text-xs ${
                screenshot.classificationStatus === "failed"
                  ? "border-warn-border bg-warn-soft/70 text-warn-ink"
                  : "border-line bg-canvas/80 text-ink-secondary"
              }`}
            >
              <div className="flex items-start gap-2 min-w-0">
                <Info
                  className="h-3.5 w-3.5 shrink-0 mt-0.5 text-brand"
                  aria-hidden="true"
                />
                <p className="min-w-0 leading-relaxed">
                  <span className="font-medium text-ink">AI note: </span>
                  {screenshot.classificationStatus === "failed"
                    ? (screenshot.classificationError ??
                      "Local AI could not classify this screenshot.")
                    : screenshot.classificationReason}
                </p>
              </div>

              {screenshot.categoryId === null &&
                screenshot.classificationSuggestedCategoryId &&
                suggestedLabel && (
                  <button
                    type="button"
                    id="preview-apply-suggestion-button"
                    onClick={() =>
                      onManualCategoryChange(
                        screenshot.id,
                        screenshot.classificationSuggestedCategoryId ?? null
                      )
                    }
                    className="shrink-0 rounded-lg border border-brand-border bg-brand-soft px-2.5 py-1 text-xs font-medium text-brand hover:bg-brand hover:text-white transition-colors cursor-pointer"
                  >
                    Assign to {suggestedLabel}
                  </button>
                )}
            </div>
          )}

        {/* Image viewport */}
        <div className="flex-1 overflow-auto overscroll-contain bg-canvas p-4 sm:p-6 flex items-center justify-center min-h-[260px]">
          <PreviewImageCanvas
            key={screenshot.id}
            screenshotId={screenshot.id}
            screenshotName={screenshot.name}
          />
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
            <span>
              {totalInView > 1
                ? "Use ← / → keys to browse · Stored locally"
                : "Stored locally on this device"}
            </span>
          </span>
        </div>
      </div>
    </div>
  );
}

export function ScreenshotPreview({
  screenshot,
  categories,
  customCategories,
  currentIndex,
  totalInView,
  isAiBusy,
  onClose,
  onPrev,
  onNext,
  onRequestDelete,
  onManualCategoryChange,
  onRequestAddCategory,
  onReclassifySingle,
}: ScreenshotPreviewProps) {
  if (!screenshot) {
    return null;
  }

  return (
    <ScreenshotPreviewModal
      screenshot={screenshot}
      categories={categories}
      customCategories={customCategories}
      currentIndex={currentIndex}
      totalInView={totalInView}
      isAiBusy={isAiBusy}
      onClose={onClose}
      onPrev={onPrev}
      onNext={onNext}
      onRequestDelete={onRequestDelete}
      onManualCategoryChange={onManualCategoryChange}
      onRequestAddCategory={onRequestAddCategory}
      onReclassifySingle={onReclassifySingle}
    />
  );
}
