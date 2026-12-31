"use client";

import React, { useState } from "react";
import { GalleryEmptyState } from "@/components/gallery/GalleryEmptyState";
import { ScreenshotCard } from "@/components/gallery/ScreenshotCard";
import type { ScreenshotRecord } from "@/types/screenshot";

const PAGE_SIZE = 36;

interface ScreenshotGridProps {
  screenshots: ScreenshotRecord[];
  stagedCount: number;
  isLoading: boolean;
  onUploadClick: () => void;
  onPreview: (screenshot: ScreenshotRecord) => void;
  onRequestDelete: (screenshot: ScreenshotRecord) => void;
}

export function ScreenshotGrid({
  screenshots,
  stagedCount,
  isLoading,
  onUploadClick,
  onPreview,
  onRequestDelete,
}: ScreenshotGridProps) {
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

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

  const effectiveVisibleCount = Math.min(visibleCount, screenshots.length);
  const visibleScreenshots = screenshots.slice(0, effectiveVisibleCount);
  const remainingCount = screenshots.length - effectiveVisibleCount;

  return (
    <div id="screenshot-gallery-grid" className="space-y-5">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {visibleScreenshots.map((screenshot) => (
          <ScreenshotCard
            key={screenshot.id}
            screenshot={screenshot}
            onPreview={onPreview}
            onRequestDelete={onRequestDelete}
          />
        ))}
      </div>

      {remainingCount > 0 && (
        <div className="flex flex-col items-center gap-2 pt-2">
          <p className="text-xs text-ink-muted">
            Showing {effectiveVisibleCount} of {screenshots.length} screenshots
          </p>
          <button
            type="button"
            id="load-more-screenshots-button"
            onClick={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
            className="inline-flex items-center justify-center rounded-xl border border-line-strong bg-surface px-4 py-2 text-sm font-medium text-ink hover:bg-subtle transition-colors cursor-pointer"
          >
            Show more ({Math.min(PAGE_SIZE, remainingCount)} of {remainingCount}{" "}
            remaining)
          </button>
        </div>
      )}
    </div>
  );
}
