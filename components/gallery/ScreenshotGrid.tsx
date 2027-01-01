"use client";

import React, { useState } from "react";
import { CheckCircle2, SearchX, X } from "lucide-react";
import { BulkActionBar } from "@/components/gallery/BulkActionBar";
import { GalleryEmptyState } from "@/components/gallery/GalleryEmptyState";
import { GalleryToolbar } from "@/components/gallery/GalleryToolbar";
import { ScreenshotCard } from "@/components/gallery/ScreenshotCard";
import { UploadSessionsBar } from "@/components/gallery/UploadSessionsBar";
import type { GalleryCategoryFilter } from "@/lib/categories";
import {
  hasActiveGalleryFilters,
  type GalleryQueryState,
  type GallerySortOption,
  type GallerySourceFilter,
} from "@/lib/gallery-filter";
import type { ScreenshotRecord, UploadSessionSummary } from "@/types/screenshot";

const PAGE_SIZE = 36;

interface ScreenshotGridProps {
  totalCount: number;
  filteredScreenshots: ScreenshotRecord[];
  uploadSessions: readonly UploadSessionSummary[];
  query: GalleryQueryState;
  counts: {
    all: number;
    chat: number;
    gaming: number;
    uncategorized: number;
  };
  stagedCount: number;
  isLoading: boolean;
  isAiBusy: boolean;
  isBulkBusy: boolean;
  selectionMode: boolean;
  selectedIds: ReadonlySet<string>;
  bulkFeedback: string | null;
  onDismissBulkFeedback: () => void;
  onToggleSelectionMode: () => void;
  onToggleSelect: (screenshotId: string) => void;
  onSelectAllFiltered: () => void;
  onClearSelection: () => void;
  onExitSelectionMode: () => void;
  onBulkMove: (categoryId: string | null) => void;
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
  filteredScreenshots,
  uploadSessions,
  query,
  counts,
  stagedCount,
  isLoading,
  isAiBusy,
  isBulkBusy,
  selectionMode,
  selectedIds,
  bulkFeedback,
  onDismissBulkFeedback,
  onToggleSelectionMode,
  onToggleSelect,
  onSelectAllFiltered,
  onClearSelection,
  onExitSelectionMode,
  onBulkMove,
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
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  function resetPagination() {
    setVisibleCount(PAGE_SIZE);
  }

  if (isLoading) {
    return (
      <div
        aria-label="Loading saved screenshots"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3"
      >
        {[0, 1, 2].map((index) => (
          <div
            key={index}
            className="overflow-hidden rounded-2xl border border-line bg-surface"
          >
            <div className="aspect-[16/10] animate-pulse bg-subtle/70" />
            <div className="p-4 space-y-2.5">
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
    visibleCount,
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
    filteredScreenshots.every((item) => selectedIds.has(item.id));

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
        counts={counts}
        filteredCount={filteredScreenshots.length}
        selectionMode={selectionMode}
        onToggleSelectionMode={onToggleSelectionMode}
        onOpenExport={onOpenExport}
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
          filteredCount={filteredScreenshots.length}
          allFilteredSelected={allFilteredSelected}
          isBusy={isBulkBusy}
          onSelectAllFiltered={onSelectAllFiltered}
          onClearSelection={onClearSelection}
          onExitSelectionMode={onExitSelectionMode}
          onBulkMove={onBulkMove}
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
              ? "Try adjusting your search terms, upload session, category tab, or status filter."
              : "Run Organize with AI or manually assign screenshots from your collection."}
          </p>
          <button
            type="button"
            onClick={() => {
              resetPagination();
              onResetFilters();
            }}
            className="mt-4 inline-flex min-h-[38px] items-center justify-center rounded-xl border border-line-strong bg-surface px-3.5 py-1.5 text-xs font-medium text-ink hover:bg-subtle transition-colors cursor-pointer"
          >
            Show all screenshots ({counts.all})
          </button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {visibleScreenshots.map((screenshot) => (
              <ScreenshotCard
                key={screenshot.id}
                screenshot={screenshot}
                isSelected={selectedIds.has(screenshot.id)}
                selectionMode={selectionMode}
                onToggleSelect={onToggleSelect}
                onPreview={onPreview}
                onRequestDelete={onRequestDelete}
                onManualCategoryChange={onManualCategoryChange}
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
                onClick={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
                className="inline-flex min-h-[40px] items-center justify-center rounded-xl border border-line-strong bg-surface px-4 py-2 text-sm font-medium text-ink hover:bg-subtle transition-colors cursor-pointer"
              >
                Show more ({Math.min(PAGE_SIZE, remainingCount)} of{" "}
                {remainingCount} remaining)
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
