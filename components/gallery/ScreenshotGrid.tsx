"use client";

import React, { useMemo, useState } from "react";
import { CheckCircle2, SearchX, X } from "lucide-react";
import { BulkActionBar } from "@/components/gallery/BulkActionBar";
import { GalleryEmptyState } from "@/components/gallery/GalleryEmptyState";
import { GalleryToolbar } from "@/components/gallery/GalleryToolbar";
import { ScreenshotCard } from "@/components/gallery/ScreenshotCard";
import { UploadSessionsBar } from "@/components/gallery/UploadSessionsBar";
import type {
  CategoryDefinition,
  GalleryCategoryFilter,
} from "@/lib/categories";
import {
  hasActiveGalleryFilters,
  type GalleryDensity,
  type GalleryQueryState,
  type GallerySortOption,
  type GallerySourceFilter,
  type GalleryViewMode,
} from "@/lib/gallery-filter";
import type {
  CustomCategoryRecord,
  ScreenshotRecord,
  UploadSessionSummary,
} from "@/types/screenshot";

function getPageSize(density: GalleryDensity, viewMode: GalleryViewMode): number {
  if (viewMode === "list") return 50;
  if (density === "small") return 60;
  if (density === "large") return 24;
  return 36;
}

function getGridClasses(density: GalleryDensity): string {
  if (density === "small") {
    return "grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5";
  }
  if (density === "large") {
    return "grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3";
  }
  return "grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4";
}

interface ScreenshotGridProps {
  totalCount: number;
  uncategorizedCount: number;
  filteredScreenshots: ScreenshotRecord[];
  categories: readonly CategoryDefinition[];
  customCategories: readonly CustomCategoryRecord[];
  countsByCategory: Record<string, number>;
  uploadSessions: readonly UploadSessionSummary[];
  query: GalleryQueryState;
  density: GalleryDensity;
  viewMode: GalleryViewMode;
  stagedCount: number;
  isLoading: boolean;
  isAiBusy: boolean;
  isBulkBusy: boolean;
  selectionMode: boolean;
  selectedIds: ReadonlySet<string>;
  bulkFeedback: string | null;
  onDismissBulkFeedback: () => void;
  onDensityChange: (density: GalleryDensity) => void;
  onViewModeChange: (mode: GalleryViewMode) => void;
  onToggleSelectionMode: () => void;
  onToggleSelect: (screenshotId: string) => void;
  onSelectAllFiltered: () => void;
  onClearSelection: () => void;
  onExitSelectionMode: () => void;
  onBulkMove: (categoryId: string | null) => void;
  onRequestAddCategory: (intent: { kind: "standalone" } | { kind: "single"; screenshotId: string } | { kind: "bulk" }) => void;
  onBulkExport: () => void;
  onBulkDelete: () => void;
  onOpenExport: () => void;
  onSearchChange: (value: string) => void;
  onCategoryChange: (filter: GalleryCategoryFilter) => void;
  onSourceChange: (filter: GallerySourceFilter) => void;
  onSessionChange: (sessionId: string) => void;
  onSortChange: (sortBy: GallerySortOption) => void;
  onResetFilters: () => void;
  onUploadClick: () => void;
  onPreview: (screenshot: ScreenshotRecord) => void;
  onRequestDelete: (screenshot: ScreenshotRecord) => void;
  onManualCategoryChange: (
    screenshotId: string,
    categoryId: string | null
  ) => void;
  onRetrySingle: (screenshot: ScreenshotRecord) => void;
}

export function ScreenshotGrid({
  totalCount,
  uncategorizedCount,
  filteredScreenshots,
  categories,
  customCategories,
  countsByCategory,
  uploadSessions,
  query,
  density,
  viewMode,
  stagedCount,
  isLoading,
  isAiBusy,
  isBulkBusy,
  selectionMode,
  selectedIds,
  bulkFeedback,
  onDismissBulkFeedback,
  onDensityChange,
  onViewModeChange,
  onToggleSelectionMode,
  onToggleSelect,
  onSelectAllFiltered,
  onClearSelection,
  onExitSelectionMode,
  onBulkMove,
  onRequestAddCategory,
  onBulkExport,
  onBulkDelete,
  onOpenExport,
  onSearchChange,
  onCategoryChange,
  onSourceChange,
  onSessionChange,
  onSortChange,
  onResetFilters,
  onUploadClick,
  onPreview,
  onRequestDelete,
  onManualCategoryChange,
  onRetrySingle,
}: ScreenshotGridProps) {
  const pageSize = getPageSize(density, viewMode);
  const [visibleCount, setVisibleCount] = useState(pageSize);

  function resetPagination(nextPageSize = pageSize) {
    setVisibleCount(nextPageSize);
  }

  const selectedInViewCount = useMemo(() => {
    if (selectedIds.size === 0) return 0;
    let count = 0;
    for (const item of filteredScreenshots) {
      if (selectedIds.has(item.id)) count += 1;
    }
    return count;
  }, [filteredScreenshots, selectedIds]);

  if (isLoading) {
    return (
      <div
        aria-label="Loading saved screenshots"
        className={getGridClasses(density)}
      >
        {[0, 1, 2, 3].map((index) => (
          <div
            key={index}
            className="overflow-hidden rounded-2xl border border-line bg-surface"
          >
            <div className="aspect-[16/10] animate-pulse bg-subtle/70" />
            <div className="p-3.5 space-y-2">
              <div className="h-4 w-3/4 animate-pulse rounded bg-subtle" />
              <div className="h-3 w-1/2 animate-pulse rounded bg-subtle" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (totalCount === 0) {
    return (
      <GalleryEmptyState
        stagedCount={stagedCount}
        onUploadClick={onUploadClick}
      />
    );
  }

  const effectiveVisibleCount = Math.min(
    Math.max(visibleCount, pageSize),
    filteredScreenshots.length
  );
  const visibleScreenshots = filteredScreenshots.slice(
    0,
    effectiveVisibleCount
  );
  const remainingCount = filteredScreenshots.length - effectiveVisibleCount;
  const trimmedSearch = query.searchQuery.trim();
  const filtersActive = hasActiveGalleryFilters(query);

  const allFilteredSelected =
    filteredScreenshots.length > 0 &&
    selectedInViewCount === filteredScreenshots.length;

  return (
    <div id="screenshot-gallery-grid" className="space-y-4">
      <UploadSessionsBar
        sessions={uploadSessions}
        activeSessionId={query.sessionFilter}
        totalCount={totalCount}
        onSelectSession={(sessionId) => {
          resetPagination();
          onSessionChange(sessionId);
        }}
      />

      <GalleryToolbar
        query={query}
        categories={categories}
        countsByCategory={countsByCategory}
        totalCount={totalCount}
        uncategorizedCount={uncategorizedCount}
        filteredCount={filteredScreenshots.length}
        density={density}
        viewMode={viewMode}
        selectionMode={selectionMode}
        onDensityChange={(nextDensity) => {
          onDensityChange(nextDensity);
          setVisibleCount(getPageSize(nextDensity, "grid"));
        }}
        onViewModeChange={(nextMode) => {
          onViewModeChange(nextMode);
          setVisibleCount(getPageSize(density, nextMode));
        }}
        onToggleSelectionMode={onToggleSelectionMode}
        onOpenExport={onOpenExport}
        onOpenAddCategory={() => onRequestAddCategory({ kind: "standalone" })}
        onSearchChange={(val) => {
          resetPagination();
          onSearchChange(val);
        }}
        onCategoryChange={(filter) => {
          resetPagination();
          onCategoryChange(filter);
        }}
        onSourceChange={(filter) => {
          resetPagination();
          onSourceChange(filter);
        }}
        onSortChange={(sortBy) => {
          resetPagination();
          onSortChange(sortBy);
        }}
        onResetFilters={() => {
          resetPagination();
          onResetFilters();
        }}
      />

      {(selectionMode || selectedIds.size > 0) && (
        <BulkActionBar
          selectedCount={selectedIds.size}
          selectedInViewCount={selectedInViewCount}
          filteredCount={filteredScreenshots.length}
          allFilteredSelected={allFilteredSelected}
          categories={categories}
          isBusy={isBulkBusy}
          onSelectAllFiltered={onSelectAllFiltered}
          onClearSelection={onClearSelection}
          onExitSelectionMode={onExitSelectionMode}
          onBulkMove={onBulkMove}
          onRequestAddCategoryForBulk={() =>
            onRequestAddCategory({ kind: "bulk" })
          }
          onBulkExport={onBulkExport}
          onBulkDelete={onBulkDelete}
        />
      )}

      {bulkFeedback && (
        <div
          id="bulk-feedback-banner"
          role="status"
          aria-live="polite"
          className="flex items-center justify-between gap-3 rounded-xl border border-line bg-sage-soft px-4 py-2.5 text-xs font-medium text-sage"
        >
          <div className="flex items-center gap-2 min-w-0">
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{bulkFeedback}</span>
          </div>
          <button
            type="button"
            onClick={onDismissBulkFeedback}
            aria-label="Dismiss update message"
            className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md hover:bg-black/5 cursor-pointer"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      )}

      {filteredScreenshots.length === 0 ? (
        <div
          id="gallery-no-matches"
          className="rounded-2xl border border-line bg-surface px-6 py-10 text-center"
        >
          <div
            aria-hidden="true"
            className="mx-auto flex h-10 w-10 items-center justify-center rounded-xl bg-subtle text-ink-secondary"
          >
            <SearchX className="h-5 w-5" />
          </div>
          <p className="mt-3 text-sm font-medium text-ink">
            {trimmedSearch
              ? `No screenshots match "${trimmedSearch}".`
              : "No screenshots match the current filters."}
          </p>
          <p className="mt-1 text-xs text-ink-secondary">
            {filtersActive
              ? "Try adjusting your search terms, upload session, category filter, or status filter."
              : "Run Organize with AI or manually assign screenshots from your collection."}
          </p>
          <button
            type="button"
            onClick={() => {
              resetPagination();
              onResetFilters();
            }}
            className="mt-4 inline-flex min-h-[38px] items-center justify-center rounded-xl border border-control bg-surface px-3.5 py-1.5 text-xs font-medium text-ink hover:bg-subtle hover:border-control-hover transition-colors cursor-pointer"
          >
            Show all screenshots ({totalCount})
          </button>
        </div>
      ) : (
        <>
          <div
            className={
              viewMode === "list"
                ? "flex flex-col gap-2"
                : getGridClasses(density)
            }
          >
            {visibleScreenshots.map((screenshot) => (
              <ScreenshotCard
                key={screenshot.id}
                screenshot={screenshot}
                categories={categories}
                customCategories={customCategories}
                density={density}
                viewMode={viewMode}
                isSelected={selectedIds.has(screenshot.id)}
                selectionMode={selectionMode}
                onToggleSelect={onToggleSelect}
                onPreview={onPreview}
                onRequestDelete={onRequestDelete}
                onManualCategoryChange={onManualCategoryChange}
                onRequestAddCategory={(screenshotId) =>
                  onRequestAddCategory({ kind: "single", screenshotId })
                }
                onRetrySingle={onRetrySingle}
                isAiBusy={isAiBusy}
              />
            ))}
          </div>

          {remainingCount > 0 && (
            <div className="flex flex-col items-center gap-2 pt-2">
              <p className="text-xs text-ink-muted">
                Showing {effectiveVisibleCount} of {filteredScreenshots.length}{" "}
                screenshots
              </p>
              <button
                type="button"
                id="load-more-screenshots-button"
                onClick={() => setVisibleCount((prev) => prev + pageSize)}
                className="inline-flex min-h-[40px] items-center justify-center rounded-xl border border-control bg-surface px-4 py-2 text-sm font-medium text-ink hover:bg-subtle hover:border-control-hover transition-colors cursor-pointer"
              >
                Show more ({Math.min(pageSize, remainingCount)} of{" "}
                {remainingCount} remaining)
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
