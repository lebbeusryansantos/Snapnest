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
import { CATEGORY_ACCENT_STYLES } from "@/components/ui/CategoryIcon";
import {
  ADD_OTHER_CATEGORY_VALUE,
  getCategoryDefinition,
  getCategoryLabel,
  type CategoryDefinition,
} from "@/lib/categories";
import { formatDateAdded, formatFileSize } from "@/lib/file-validation";
import type { GalleryDensity, GalleryViewMode } from "@/lib/gallery-filter";
import { getThumbnailBlob } from "@/lib/storage/screenshot-repository";
import type { CustomCategoryRecord, ScreenshotRecord } from "@/types/screenshot";

interface ScreenshotCardProps {
  screenshot: ScreenshotRecord;
  categories: readonly CategoryDefinition[];
  customCategories: readonly CustomCategoryRecord[];
  density: GalleryDensity;
  viewMode: GalleryViewMode;
  isSelected: boolean;
  selectionMode: boolean;
  onToggleSelect: (screenshotId: string) => void;
  onPreview: (screenshot: ScreenshotRecord) => void;
  onRequestDelete: (screenshot: ScreenshotRecord) => void;
  onManualCategoryChange: (
    screenshotId: string,
    categoryId: string | null
  ) => void;
  onRequestAddCategory: (screenshotId: string) => void;
  onRetrySingle?: (screenshot: ScreenshotRecord) => void;
  isAiBusy?: boolean;
}

function ScreenshotCardInner({
  screenshot,
  categories,
  customCategories,
  density,
  viewMode,
  isSelected,
  selectionMode,
  onToggleSelect,
  onPreview,
  onRequestDelete,
  onManualCategoryChange,
  onRequestAddCategory,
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
      { rootMargin: "250px" }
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

  const categoryDef = getCategoryDefinition(
    screenshot.categoryId,
    customCategories
  );
  const categoryLabel = getCategoryLabel(
    screenshot.categoryId,
    customCategories
  );
  const accentStyle = categoryDef
    ? CATEGORY_ACCENT_STYLES[categoryDef.accent]
    : CATEGORY_ACCENT_STYLES.slate;
  const badgeClasses = accentStyle.badge;
  const status = screenshot.classificationStatus ?? "pending";

  const builtInCategories = categories.filter((c) => !c.isCustom);
  const userCategories = categories.filter((c) => c.isCustom);

  function renderClassificationTag(compact = false) {
    if (status === "processing") {
      return (
        <span
          title="Analyzing locally with CLIP"
          className="inline-flex items-center gap-1 rounded-full border border-brand-border bg-brand-soft/95 px-2 py-0.5 text-[10px] font-medium text-brand backdrop-blur-xs"
        >
          <Loader2 className="h-2.5 w-2.5 animate-spin" aria-hidden="true" />
          <span className={compact ? "sr-only" : undefined}>Analyzing</span>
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
          <span className={compact ? "sr-only" : undefined}>Manual</span>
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
          <span className={compact ? "sr-only" : undefined}>Failed</span>
        </span>
      );
    }

    if (screenshot.classificationSource === "ai") {
      return (
        <span
          title={screenshot.classificationReason ?? "Suggested locally by CLIP AI"}
          className="inline-flex items-center gap-1 rounded-full border border-line bg-surface/95 px-2 py-0.5 text-[10px] font-medium text-ink-secondary backdrop-blur-xs"
        >
          <Sparkles className="h-2.5 w-2.5 text-brand" aria-hidden="true" />
          <span className={compact ? "sr-only" : undefined}>AI</span>
        </span>
      );
    }

    if (compact) return null;

    return (
      <span className="inline-flex items-center rounded-full border border-line bg-surface/90 px-2 py-0.5 text-[10px] font-medium text-ink-muted backdrop-blur-xs">
        Pending
      </span>
    );
  }

  function renderCategorySelect(compactHeight = false) {
    return (
      <div className="relative flex items-center min-w-0 flex-1">
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute left-2.5 h-2 w-2 rounded-full ${accentStyle.dot}`}
        />
        <select
          id={`category-select-${screenshot.id}`}
          value={screenshot.categoryId ?? "uncategorized"}
          onChange={(event) => {
            const value = event.target.value;
            if (value === ADD_OTHER_CATEGORY_VALUE) {
              onRequestAddCategory(screenshot.id);
              return;
            }
            onManualCategoryChange(
              screenshot.id,
              value === "uncategorized" ? null : value
            );
          }}
          aria-label={`Change category for ${screenshot.name}`}
          className={`${
            compactHeight ? "min-h-[38px] py-1" : "min-h-[40px] py-1.5"
          } w-full min-w-0 rounded-lg border border-control bg-canvas pl-6 pr-2 text-xs font-medium text-ink hover:border-control-hover focus:border-brand transition-colors cursor-pointer`}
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
          <option value={ADD_OTHER_CATEGORY_VALUE}>+ Add Other…</option>
        </select>
      </div>
    );
  }

  // LIST VIEW ROW
  if (viewMode === "list") {
    return (
      <article
        ref={cardRef}
        data-screenshot-id={screenshot.id}
        data-selected={isSelected ? "true" : "false"}
        data-view-mode="list"
        className={`group flex flex-col gap-2.5 sm:flex-row sm:items-center justify-between rounded-xl border bg-surface px-3 py-2.5 shadow-[0_1px_2px_rgba(28,32,38,0.03)] transition-colors ${
          isSelected
            ? "border-brand ring-2 ring-brand/25"
            : "border-line hover:border-line-strong"
        }`}
      >
        <div className="flex items-center gap-3 min-w-0 flex-1">
          <button
            type="button"
            role="checkbox"
            aria-checked={isSelected}
            aria-label={`Select ${screenshot.name}`}
            onClick={() => onToggleSelect(screenshot.id)}
            className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border transition-colors cursor-pointer ${
              isSelected
                ? "border-brand bg-brand text-white"
                : "border-control bg-canvas text-transparent hover:border-brand"
            }`}
          >
            <Check className="h-3.5 w-3.5" strokeWidth={2.5} aria-hidden="true" />
          </button>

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
            className="relative h-12 w-16 shrink-0 overflow-hidden rounded-lg border border-line bg-canvas cursor-pointer"
          >
            {thumbnailState === "ready" && thumbnailUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={thumbnailUrl}
                alt={screenshot.name}
                loading="lazy"
                decoding="async"
                onError={() => setThumbnailState("fallback")}
                className="h-full w-full object-contain p-0.5"
              />
            ) : thumbnailState === "fallback" ? (
              <div className="flex h-full w-full items-center justify-center text-ink-muted">
                <ImageOff className="h-4 w-4" aria-hidden="true" />
              </div>
            ) : (
              <div className="h-full w-full animate-pulse bg-subtle/70" />
            )}
          </button>

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 min-w-0">
              <button
                type="button"
                onClick={() => onPreview(screenshot)}
                className="truncate text-left text-sm font-medium text-ink hover:text-brand transition-colors cursor-pointer min-w-0"
                title={screenshot.name}
              >
                {screenshot.name}
              </button>
              <span className="shrink-0">{renderClassificationTag()}</span>
            </div>
            <div className="mt-0.5 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11px] text-ink-muted tabular-nums">
              <span className="font-mono">
                {formatFileSize(screenshot.fileSize)}
              </span>
              {screenshot.width && screenshot.height && (
                <span className="font-mono hidden md:inline">
                  {screenshot.width}×{screenshot.height}
                </span>
              )}
              <span>{formatDateAdded(screenshot.dateAdded)}</span>
              <span
                className={`inline-flex items-center rounded-full border px-2 py-0 text-[10px] font-medium ${badgeClasses}`}
              >
                {categoryLabel}
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 sm:w-auto pl-11 sm:pl-0">
          <div className="flex-1 sm:flex-none sm:w-44 min-w-0">
            {renderCategorySelect(true)}
          </div>

          <button
            type="button"
            onClick={() => onPreview(screenshot)}
            aria-label={`Open full preview of ${screenshot.name}`}
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-control bg-surface text-ink-secondary hover:bg-subtle hover:text-ink hover:border-control-hover transition-colors cursor-pointer"
          >
            <Eye className="h-4 w-4 text-brand" aria-hidden="true" />
          </button>

          {status === "failed" && onRetrySingle && (
            <button
              type="button"
              disabled={isAiBusy}
              onClick={() => onRetrySingle(screenshot)}
              aria-label={`Retry AI classification for ${screenshot.name}`}
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-warn-border bg-warn-soft text-warn-ink hover:opacity-90 disabled:opacity-50 cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
            </button>
          )}

          <button
            type="button"
            onClick={() => onRequestDelete(screenshot)}
            aria-label={`Delete ${screenshot.name}`}
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-ink-muted hover:bg-warn-soft hover:text-warn-ink transition-colors cursor-pointer"
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </article>
    );
  }

  // SMALL COMPACT GRID CARD (maximum screenshots visible for large libraries)
  if (density === "small") {
    return (
      <article
        ref={cardRef}
        data-screenshot-id={screenshot.id}
        data-selected={isSelected ? "true" : "false"}
        data-density="small"
        className={`group flex flex-col overflow-hidden rounded-xl border bg-surface shadow-[0_1px_2px_rgba(28,32,38,0.03)] transition-colors ${
          isSelected
            ? "border-brand ring-2 ring-brand/25"
            : "border-line hover:border-line-strong"
        }`}
      >
        <div className="relative aspect-[4/3] w-full overflow-hidden border-b border-line bg-canvas">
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
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={thumbnailUrl}
                alt={screenshot.name}
                loading="lazy"
                decoding="async"
                onError={() => setThumbnailState("fallback")}
                className="h-full w-full object-contain p-1 motion-safe-transform transition-transform duration-200 group-hover:scale-[1.03]"
              />
            ) : thumbnailState === "fallback" ? (
              <div className="flex h-full w-full items-center justify-center text-ink-muted">
                <ImageOff className="h-4 w-4" aria-hidden="true" />
              </div>
            ) : (
              <div
                aria-hidden="true"
                className="h-full w-full animate-pulse bg-subtle/70"
              />
            )}
          </button>

          <button
            type="button"
            role="checkbox"
            aria-checked={isSelected}
            aria-label={`Select ${screenshot.name}`}
            onClick={(event) => {
              event.stopPropagation();
              onToggleSelect(screenshot.id);
            }}
            className={`absolute top-1.5 left-1.5 inline-flex h-8 w-8 items-center justify-center rounded-lg border transition-colors cursor-pointer ${
              isSelected
                ? "border-brand bg-brand text-white shadow-xs"
                : selectionMode
                  ? "border-control bg-surface/95 text-transparent hover:border-brand"
                  : "border-control bg-surface/90 text-transparent opacity-90 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100 sm:focus-visible:opacity-100 hover:border-brand"
            }`}
          >
            <Check className="h-3.5 w-3.5" strokeWidth={2.5} aria-hidden="true" />
          </button>

          <div className="pointer-events-none absolute top-1.5 right-1.5 flex items-center gap-1">
            {renderClassificationTag(true)}
          </div>
        </div>

        <div className="flex items-center justify-between gap-1.5 px-2.5 py-2">
          <div className="min-w-0 flex-1">
            <button
              type="button"
              onClick={() => onPreview(screenshot)}
              className="block w-full truncate text-left text-xs font-medium text-ink hover:text-brand transition-colors cursor-pointer"
              title={screenshot.name}
            >
              {screenshot.name}
            </button>
            <span
              className={`mt-1 inline-block max-w-full truncate rounded-full border px-1.5 py-0 text-[10px] font-medium ${badgeClasses}`}
            >
              {categoryLabel}
            </span>
          </div>

          <button
            type="button"
            onClick={() => onRequestDelete(screenshot)}
            aria-label={`Delete ${screenshot.name}`}
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-ink-muted hover:bg-warn-soft hover:text-warn-ink transition-colors cursor-pointer"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </article>
    );
  }

  // MEDIUM (balanced) & LARGE (spacious) GRID CARDS
  const isLarge = density === "large";

  return (
    <article
      ref={cardRef}
      data-screenshot-id={screenshot.id}
      data-selected={isSelected ? "true" : "false"}
      data-density={density}
      className={`group flex flex-col overflow-hidden rounded-xl border bg-surface shadow-[0_1px_2px_rgba(28,32,38,0.03)] transition-colors ${
        isSelected
          ? "border-brand ring-2 ring-brand/25"
          : "border-line hover:border-line-strong"
      }`}
    >
      {/* Unobstructed archival thumbnail with selection checkbox & compact AI/Manual indicator */}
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
              className="h-full w-full object-contain p-1.5 motion-safe-transform transition-transform duration-200 group-hover:scale-[1.02]"
            />
          ) : thumbnailState === "fallback" ? (
            <div className="flex h-full w-full flex-col items-center justify-center gap-1 px-4 text-center text-ink-muted">
              <ImageOff className="h-5 w-5" aria-hidden="true" />
              <span className="text-xs font-medium text-ink-secondary">
                Thumbnail unavailable
              </span>
              {isLarge && (
                <span className="text-[11px] text-ink-muted">
                  Click to preview original
                </span>
              )}
            </div>
          ) : (
            <div
              aria-hidden="true"
              className="h-full w-full animate-pulse bg-subtle/70"
            />
          )}
        </button>

        {/* Selection checkbox (always visible on touch/selection mode, revealed on hover or keyboard focus) */}
        <button
          type="button"
          role="checkbox"
          aria-checked={isSelected}
          aria-label={`Select ${screenshot.name}`}
          onClick={(event) => {
            event.stopPropagation();
            onToggleSelect(screenshot.id);
          }}
          className={`absolute top-2 left-2 inline-flex h-9 w-9 items-center justify-center rounded-lg border transition-colors cursor-pointer ${
            isSelected
              ? "border-brand bg-brand text-white shadow-xs"
              : selectionMode
                ? "border-control bg-surface/95 text-transparent hover:border-brand"
                : "border-control bg-surface/90 text-transparent opacity-90 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100 sm:focus-visible:opacity-100 hover:border-brand"
          }`}
        >
          <Check className="h-4 w-4" strokeWidth={2.5} aria-hidden="true" />
        </button>

        {/* Compact AI / Manual / Failed status pill */}
        <div className="pointer-events-none absolute top-2 right-2 flex items-center gap-1">
          {renderClassificationTag(!isLarge)}
        </div>
      </div>

      {/* Metadata, color-coded manual category selector & quiet footer actions */}
      <div
        className={`flex flex-1 flex-col justify-between ${
          isLarge ? "p-3.5" : "p-2.5"
        }`}
      >
        <div className="min-w-0">
          <button
            type="button"
            onClick={() => onPreview(screenshot)}
            className={`block w-full truncate text-left font-medium text-ink hover:text-brand transition-colors cursor-pointer ${
              isLarge ? "text-sm" : "text-[13px]"
            }`}
            title={screenshot.name}
          >
            {screenshot.name}
          </button>

          <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11px] text-ink-muted tabular-nums">
            <span className="font-mono">
              {formatFileSize(screenshot.fileSize)}
            </span>
            {isLarge && screenshot.width && screenshot.height && (
              <span className="font-mono">
                {screenshot.width}×{screenshot.height}
              </span>
            )}
            <span className="inline-flex items-center gap-1">
              <Calendar className="h-3 w-3 shrink-0" aria-hidden="true" />
              <span>{formatDateAdded(screenshot.dateAdded)}</span>
            </span>
          </div>

          {/* Inline color-coded manual category selector */}
          <div className={isLarge ? "mt-3" : "mt-2"}>
            <label
              htmlFor={`category-select-${screenshot.id}`}
              className="sr-only"
            >
              Category for {screenshot.name}
            </label>
            {renderCategorySelect(!isLarge)}
          </div>
        </div>

        <div
          className={`${
            isLarge ? "mt-3 pt-2.5" : "mt-2 pt-2"
          } border-t border-line flex items-center justify-between gap-2`}
        >
          <div className="flex items-center gap-1.5 min-w-0">
            <button
              type="button"
              onClick={() => onPreview(screenshot)}
              aria-label={`Open full preview of ${screenshot.name}`}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-control bg-surface px-2.5 py-1 text-xs font-medium text-ink hover:bg-subtle hover:border-control-hover transition-colors cursor-pointer"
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
                className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-warn-border bg-warn-soft px-2 py-1 text-xs font-medium text-warn-ink hover:opacity-90 disabled:opacity-50 cursor-pointer"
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
            className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-ink-muted hover:bg-warn-soft hover:text-warn-ink transition-colors cursor-pointer"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            {isLarge && <span>Delete</span>}
          </button>
        </div>
      </div>
    </article>
  );
}

export const ScreenshotCard = React.memo(ScreenshotCardInner);
