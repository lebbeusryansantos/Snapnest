"use client";

import React, { useMemo, useState } from "react";
import { GalleryEmptyState } from "@/components/gallery/GalleryEmptyState";
import { ScreenshotCard } from "@/components/gallery/ScreenshotCard";
import {
  CATEGORY_IDS,
  type GalleryCategoryFilter,
} from "@/lib/categories";
import type { ScreenshotRecord } from "@/types/screenshot";

const PAGE_SIZE = 36;

interface ScreenshotGridProps {
  screenshots: ScreenshotRecord[];
  activeFilter: GalleryCategoryFilter;
  onFilterChange: (filter: GalleryCategoryFilter) => void;
  counts: {
    all: number;
    chat: number;
    gaming: number;
    uncategorized: number;
  };
  stagedCount: number;
  isLoading: boolean;
  isAiBusy: boolean;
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
  screenshots,
  activeFilter,
  onFilterChange,
  counts,
  stagedCount,
  isLoading,
  isAiBusy,
  onUploadClick,
  onPreview,
  onRequestDelete,
  onManualCategoryChange,
  onRetrySingle,
}: ScreenshotGridProps) {
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  const filteredScreenshots = useMemo(() => {
    if (activeFilter === "all") return screenshots;
    if (activeFilter === "uncategorized") {
      return screenshots.filter((item) => item.categoryId === null);
    }
    return screenshots.filter((item) => item.categoryId === activeFilter);
  }, [screenshots, activeFilter]);

  const filterTabs: Array<{
    id: GalleryCategoryFilter;
    label: string;
    count: number;
  }> = [
    { id: "all", label: "All", count: counts.all },
    {
      id: CATEGORY_IDS.chat,
      label: "Chat Conversations",
      count: counts.chat,
    },
    { id: CATEGORY_IDS.gaming, label: "Gaming", count: counts.gaming },
    {
      id: "uncategorized",
      label: "Uncategorized",
      count: counts.uncategorized,
    },
  ];

  if (isLoading) {
    return (
      <div
        aria-label="Loading saved screenshots"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"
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

  if (screenshots.length === 0) {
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

  return (
    <div id="screenshot-gallery-grid" className="space-y-4">
      {/* Category filter bar */}
      <div
        role="tablist"
        aria-label="Filter screenshots by category"
        className="flex flex-wrap items-center gap-2"
      >
        {filterTabs.map((tab) => {
          const isActive = activeFilter === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => {
                onFilterChange(tab.id);
                setVisibleCount(PAGE_SIZE);
              }}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                isActive
                  ? "border-brand-border bg-brand-soft text-brand"
                  : "border-line bg-surface text-ink-secondary hover:bg-subtle hover:text-ink"
              }`}
            >
              <span>{tab.label}</span>
              <span className="font-mono text-[11px] opacity-80">
                {tab.count}
              </span>
            </button>
          );
        })}
      </div>

      {filteredScreenshots.length === 0 ? (
        <div className="rounded-2xl border border-line bg-surface px-6 py-10 text-center">
          <p className="text-sm font-medium text-ink">
            No screenshots in this category yet.
          </p>
          <p className="mt-1 text-xs text-ink-secondary">
            Run Organize with AI or manually assign screenshots from your
            collection.
          </p>
          <button
            type="button"
            onClick={() => onFilterChange("all")}
            className="mt-4 inline-flex items-center justify-center rounded-xl border border-line-strong bg-surface px-3.5 py-1.5 text-xs font-medium text-ink hover:bg-subtle transition-colors cursor-pointer"
          >
            Show all screenshots ({counts.all})
          </button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {visibleScreenshots.map((screenshot) => (
              <ScreenshotCard
                key={screenshot.id}
                screenshot={screenshot}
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
                className="inline-flex items-center justify-center rounded-xl border border-line-strong bg-surface px-4 py-2 text-sm font-medium text-ink hover:bg-subtle transition-colors cursor-pointer"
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
