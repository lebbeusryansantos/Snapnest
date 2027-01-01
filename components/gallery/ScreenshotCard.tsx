"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  Calendar,
  Check,
  Eye,
  ImageOff,
  Loader2,
  RotateCcw,
  Sparkles,
  Trash2,
  UserCheck,
} from "lucide-react";
import {
  CATEGORY_IDS,
  getCategoryLabel,
  SCREENSHOT_CATEGORIES,
} from "@/lib/categories";
import { formatDateAdded, formatFileSize } from "@/lib/file-validation";
import { getThumbnailBlob } from "@/lib/storage/screenshot-repository";
import type { ScreenshotRecord } from "@/types/screenshot";

interface ScreenshotCardProps {
  screenshot: ScreenshotRecord;
  isSelected: boolean;
  selectionMode: boolean;
  onToggleSelect: (screenshotId: string) => void;
  onPreview: (screenshot: ScreenshotRecord) => void;
  onRequestDelete: (screenshot: ScreenshotRecord) => void;
  onManualCategoryChange: (
    screenshotId: string,
    categoryId: string | null
  ) => void;
  onRetrySingle?: (screenshot: ScreenshotRecord) => void;
  isAiBusy?: boolean;
}

function getCategoryBadgeClasses(categoryId: string | null): string {
  if (categoryId === CATEGORY_IDS.chat) {
    return "border-brand-border bg-brand-soft/95 text-brand";
  }
  if (categoryId === CATEGORY_IDS.gaming) {
    return "border-line bg-sage-soft/95 text-sage";
  }
  return "border-line bg-surface/90 text-ink-secondary";
}

function ScreenshotCardInner({
  screenshot,
  isSelected,
  selectionMode,
  onToggleSelect,
  onPreview,
  onRequestDelete,
  onManualCategoryChange,
  onRetrySingle,
  isAiBusy = false,
}: ScreenshotCardProps) {
  const cardRef = useRef<HTMLElement | null>(null);
  const [shouldLoad, setShouldLoad] = useState(
    () => typeof IntersectionObserver === "undefined"
  );
  const [thumbnailUrl, setThumbnailUrl] = useState<string | null>(null);
  const [thumbnailState, setThumbnailState] = useState<
    "idle" | "loading" | "ready" | "fallback"
  >(() => (screenshot.thumbnailId ? "idle" : "fallback"));

  useEffect(() => {
    if (shouldLoad || !screenshot.thumbnailId) return;
    const node = cardRef.current;
    if (!node || typeof IntersectionObserver === "undefined") {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setShouldLoad(true);
          observer.disconnect();
        }
      },
      { rootMargin: "200px" }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [shouldLoad, screenshot.thumbnailId]);

  useEffect(() => {
    if (!shouldLoad || !screenshot.thumbnailId) {
      return;
    }

    let isCancelled = false;
    let createdObjectUrl: string | null = null;

    async function loadThumbnail() {
      setThumbnailState("loading");
      try {
        const record = await getThumbnailBlob(screenshot.id);
        if (isCancelled) return;

        if (!record || !record.blob || record.blob.size === 0) {
          setThumbnailState("fallback");
          return;
        }

        createdObjectUrl = URL.createObjectURL(record.blob);
        setThumbnailUrl(createdObjectUrl);
        setThumbnailState("ready");
      } catch {
        if (!isCancelled) {
          setThumbnailState("fallback");
        }
      }
    }

    void loadThumbnail();

    return () => {
      isCancelled = true;
      if (createdObjectUrl) {
        URL.revokeObjectURL(createdObjectUrl);
      }
    };
  }, [shouldLoad, screenshot.id, screenshot.thumbnailId]);

  const categoryLabel = getCategoryLabel(screenshot.categoryId);
  const status = screenshot.classificationStatus ?? "pending";

  function renderClassificationTag() {
    if (status === "processing") {
      return (
        <span className="inline-flex items-center gap-1 rounded-full border border-brand-border bg-brand-soft/95 px-2 py-0.5 text-[10px] font-medium text-brand backdrop-blur-xs">
          <Loader2 className="h-2.5 w-2.5 animate-spin" aria-hidden="true" />
          <span>Analyzing</span>
        </span>
      );
    }

    if (screenshot.manuallyReviewed) {
      return (
        <span
          title="Manually categorized (protected from automatic AI changes)"
          className="inline-flex items-center gap-1 rounded-full border border-line bg-surface/95 px-2 py-0.5 text-[10px] font-medium text-ink backdrop-blur-xs"
        >
          <UserCheck className="h-2.5 w-2.5 text-brand" aria-hidden="true" />
          <span>Manual</span>
        </span>
      );
    }

    if (status === "failed") {
      return (
        <span
          title={screenshot.classificationError ?? "AI classification failed"}
          className="inline-flex items-center gap-1 rounded-full border border-warn-border bg-warn-soft/95 px-2 py-0.5 text-[10px] font-medium text-warn-ink backdrop-blur-xs"
        >
          <AlertCircle className="h-2.5 w-2.5" aria-hidden="true" />
          <span>Failed</span>
        </span>
      );
    }

    if (screenshot.classificationSource === "ai") {
      return (
        <span
          title="Assigned locally by CLIP AI"
          className="inline-flex items-center gap-1 rounded-full border border-line bg-surface/95 px-2 py-0.5 text-[10px] font-medium text-ink-secondary backdrop-blur-xs"
        >
          <Sparkles className="h-2.5 w-2.5 text-brand" aria-hidden="true" />
          <span>AI</span>
        </span>
      );
    }

    return (
      <span className="inline-flex items-center rounded-full border border-line bg-surface/90 px-2 py-0.5 text-[10px] font-medium text-ink-muted backdrop-blur-xs">
        Pending
      </span>
    );
  }

  return (
    <article
      ref={cardRef}
      data-screenshot-id={screenshot.id}
      data-selected={isSelected ? "true" : "false"}
      className={`group flex flex-col overflow-hidden rounded-2xl border bg-surface shadow-[0_1px_2px_rgba(28,32,38,0.03)] transition-colors ${
        isSelected
          ? "border-brand ring-2 ring-brand/25"
          : "border-line hover:border-line-strong"
      }`}
    >
      {/* Thumbnail container with explicit touch-friendly selection checkbox */}
      <div className="relative aspect-[16/10] w-full overflow-hidden border-b border-line bg-canvas">
        <button
          type="button"
          onClick={() =>
            selectionMode
              ? onToggleSelect(screenshot.id)
              : onPreview(screenshot)
          }
          aria-label={
            selectionMode
              ? `${isSelected ? "Deselect" : "Select"} ${screenshot.name}`
              : `Preview ${screenshot.name}`
          }
          className="block h-full w-full text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand"
        >
          {thumbnailState === "ready" && thumbnailUrl ? (
            // Blob URLs generated from IndexedDB thumbnails cannot be served through next/image optimization.
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={thumbnailUrl}
              alt={screenshot.name}
              loading="lazy"
              decoding="async"
              onError={() => setThumbnailState("fallback")}
              className="h-full w-full object-contain p-1.5 transition-transform duration-200 group-hover:scale-[1.02]"
            />
          ) : thumbnailState === "fallback" ? (
            <div className="flex h-full w-full flex-col items-center justify-center gap-1.5 px-4 text-center text-ink-muted">
              <ImageOff className="h-5 w-5" aria-hidden="true" />
              <span className="text-xs font-medium text-ink-secondary">
                Thumbnail unavailable
              </span>
              <span className="text-[11px] text-ink-muted">
                Click to preview original
              </span>
            </div>
          ) : (
            <div
              aria-hidden="true"
              className="h-full w-full animate-pulse bg-subtle/70"
            />
          )}
        </button>

        {/* Selection checkbox (always accessible on touch & desktop) */}
        <button
          type="button"
          role="checkbox"
          aria-checked={isSelected}
          aria-label={`Select ${screenshot.name}`}
          onClick={(event) => {
            event.stopPropagation();
            onToggleSelect(screenshot.id);
          }}
          className={`absolute top-2 left-2 inline-flex h-8 w-8 items-center justify-center rounded-lg border transition-colors cursor-pointer ${
            isSelected
              ? "border-brand bg-brand text-white shadow-xs"
              : selectionMode
                ? "border-line-strong bg-surface/95 text-transparent hover:border-brand"
                : "border-line-strong bg-surface/90 text-transparent opacity-90 sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100 hover:border-brand"
          }`}
        >
          <Check className="h-4 w-4" strokeWidth={2.5} aria-hidden="true" />
        </button>

        {/* Category + status badges */}
        <div className="pointer-events-none absolute top-2.5 right-2.5 left-12 flex items-center justify-end gap-1.5">
          <span
            className={`truncate rounded-full border px-2 py-0.5 text-[10px] font-medium backdrop-blur-xs ${getCategoryBadgeClasses(
              screenshot.categoryId
            )}`}
          >
            {categoryLabel}
          </span>
          {renderClassificationTag()}
        </div>
      </div>

      {/* Metadata, manual category selector & actions */}
      <div className="flex flex-1 flex-col justify-between p-4">
        <div className="min-w-0">
          <h3
            className="truncate text-sm font-medium text-ink"
            title={screenshot.name}
          >
            {screenshot.name}
          </h3>

          <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-muted">
            <span className="font-mono">
              {formatFileSize(screenshot.fileSize)}
            </span>
            <span className="inline-flex items-center gap-1">
              <Calendar className="h-3 w-3 shrink-0" aria-hidden="true" />
              <span>{formatDateAdded(screenshot.dateAdded)}</span>
            </span>
          </div>

          {/* Manual category correction selector */}
          <div className="mt-3">
            <label
              htmlFor={`category-select-${screenshot.id}`}
              className="sr-only"
            >
              Category for {screenshot.name}
            </label>
            <select
              id={`category-select-${screenshot.id}`}
              value={screenshot.categoryId ?? "uncategorized"}
              onChange={(event) => {
                const value = event.target.value;
                onManualCategoryChange(
                  screenshot.id,
                  value === "uncategorized" ? null : value
                );
              }}
              aria-label={`Change category for ${screenshot.name}`}
              className="min-h-[38px] w-full rounded-lg border border-line bg-canvas px-2.5 py-1.5 text-xs font-medium text-ink hover:border-line-strong focus:border-brand transition-colors cursor-pointer"
            >
              <option value="uncategorized">Uncategorized</option>
              {SCREENSHOT_CATEGORIES.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="mt-3.5 pt-3 border-t border-line flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => onPreview(screenshot)}
              aria-label={`Open full preview of ${screenshot.name}`}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-line bg-surface px-2.5 py-1.5 text-xs font-medium text-ink hover:bg-subtle transition-colors cursor-pointer"
            >
              <Eye className="h-3.5 w-3.5 text-brand" aria-hidden="true" />
              <span>Preview</span>
            </button>

            {status === "failed" && onRetrySingle && (
              <button
                type="button"
                disabled={isAiBusy}
                onClick={() => onRetrySingle(screenshot)}
                aria-label={`Retry AI classification for ${screenshot.name}`}
                className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-warn-border bg-warn-soft px-2 py-1.5 text-xs font-medium text-warn-ink hover:opacity-90 disabled:opacity-50 cursor-pointer"
              >
                <RotateCcw className="h-3 w-3" aria-hidden="true" />
                <span>Retry</span>
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => onRequestDelete(screenshot)}
            aria-label={`Delete ${screenshot.name}`}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-ink-muted hover:bg-warn-soft hover:text-warn-ink transition-colors cursor-pointer"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Delete</span>
          </button>
        </div>
      </div>
    </article>
  );
}

export const ScreenshotCard = React.memo(ScreenshotCardInner);
