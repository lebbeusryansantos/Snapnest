"use client";

import React from "react";
import {
  ArrowUpDown,
  CheckSquare,
  Download,
  Filter,
  RotateCcw,
  Search,
  X,
} from "lucide-react";
import {
  CATEGORY_IDS,
  type GalleryCategoryFilter,
} from "@/lib/categories";
import {
  hasActiveGalleryFilters,
  SORT_OPTION_LABELS,
  SOURCE_FILTER_LABELS,
  type GalleryQueryState,
  type GallerySortOption,
  type GallerySourceFilter,
} from "@/lib/gallery-filter";

interface GalleryToolbarProps {
  query: GalleryQueryState;
  counts: {
    all: number;
    chat: number;
    gaming: number;
    uncategorized: number;
  };
  filteredCount: number;
  selectionMode: boolean;
  onToggleSelectionMode: () => void;
  onOpenExport: () => void;
  onSearchChange: (value: string) => void;
  onCategoryChange: (filter: GalleryCategoryFilter) => void;
  onSourceChange: (filter: GallerySourceFilter) => void;
  onSortChange: (sortBy: GallerySortOption) => void;
  onResetFilters: () => void;
}

export function GalleryToolbar({
  query,
  counts,
  filteredCount,
  selectionMode,
  onToggleSelectionMode,
  onOpenExport,
  onSearchChange,
  onCategoryChange,
  onSourceChange,
  onSortChange,
  onResetFilters,
}: GalleryToolbarProps) {
  const filtersActive = hasActiveGalleryFilters(query);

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

  return (
    <div className="space-y-3">
      {/* Search, status filter, sort, select mode, and export controls */}
      <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
        {/* Filename & metadata search */}
        <div className="relative flex-1 min-w-0 lg:max-w-sm">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
            aria-hidden="true"
          />
          <label htmlFor="gallery-search-input" className="sr-only">
            Search screenshots by filename, category, or format
          </label>
          <input
            id="gallery-search-input"
            type="search"
            value={query.searchQuery}
            onChange={(event) => onSearchChange(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Escape" && query.searchQuery) {
                onSearchChange("");
              }
            }}
            placeholder="Search by filename, category, or format…"
            className="min-h-[40px] w-full rounded-xl border border-line bg-surface py-2 pl-9 pr-9 text-sm text-ink placeholder:text-ink-muted hover:border-line-strong focus:border-brand transition-colors"
          />
          {query.searchQuery && (
            <button
              type="button"
              id="gallery-search-clear"
              onClick={() => onSearchChange("")}
              aria-label="Clear search"
              className="absolute right-2 top-1/2 -translate-y-1/2 inline-flex h-7 w-7 items-center justify-center rounded-md text-ink-muted hover:bg-subtle hover:text-ink transition-colors cursor-pointer"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </div>

        {/* Status filter + Sort + Select Mode + Export ZIP */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative inline-flex items-center">
            <Filter
              className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-ink-muted"
              aria-hidden="true"
            />
            <label htmlFor="gallery-source-filter" className="sr-only">
              Filter by classification status
            </label>
            <select
              id="gallery-source-filter"
              value={query.sourceFilter}
              onChange={(event) =>
                onSourceChange(event.target.value as GallerySourceFilter)
              }
              className="min-h-[40px] rounded-xl border border-line bg-surface py-2 pl-8 pr-3 text-xs font-medium text-ink hover:border-line-strong focus:border-brand transition-colors cursor-pointer"
            >
              {(
                Object.keys(SOURCE_FILTER_LABELS) as GallerySourceFilter[]
              ).map((key) => (
                <option key={key} value={key}>
                  {SOURCE_FILTER_LABELS[key]}
                </option>
              ))}
            </select>
          </div>

          <div className="relative inline-flex items-center">
            <ArrowUpDown
              className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-ink-muted"
              aria-hidden="true"
            />
            <label htmlFor="gallery-sort-select" className="sr-only">
              Sort screenshots
            </label>
            <select
              id="gallery-sort-select"
              value={query.sortBy}
              onChange={(event) =>
                onSortChange(event.target.value as GallerySortOption)
              }
              className="min-h-[40px] rounded-xl border border-line bg-surface py-2 pl-8 pr-3 text-xs font-medium text-ink hover:border-line-strong focus:border-brand transition-colors cursor-pointer"
            >
              {(Object.keys(SORT_OPTION_LABELS) as GallerySortOption[]).map(
                (key) => (
                  <option key={key} value={key}>
                    {SORT_OPTION_LABELS[key]}
                  </option>
                )
              )}
            </select>
          </div>

          <button
            type="button"
            id="gallery-select-mode-button"
            aria-pressed={selectionMode}
            onClick={onToggleSelectionMode}
            className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium transition-colors cursor-pointer ${
              selectionMode
                ? "border-brand bg-brand-soft text-brand"
                : "border-line bg-surface text-ink hover:bg-subtle"
            }`}
          >
            <CheckSquare className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{selectionMode ? "Selecting" : "Select"}</span>
          </button>

          <button
            type="button"
            id="gallery-export-zip-button"
            onClick={onOpenExport}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-line bg-surface px-3 py-2 text-xs font-medium text-ink hover:bg-subtle transition-colors cursor-pointer"
          >
            <Download className="h-3.5 w-3.5 text-brand" aria-hidden="true" />
            <span>Export ZIP</span>
          </button>
        </div>
      </div>

      {/* Category tabs + result count & reset */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div
          role="tablist"
          aria-label="Filter screenshots by category"
          className="flex flex-wrap items-center gap-2"
        >
          {filterTabs.map((tab) => {
            const isActive = query.categoryFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => onCategoryChange(tab.id)}
                className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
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

        {filtersActive && (
          <div className="flex items-center gap-2.5 text-xs text-ink-muted">
            <span id="gallery-filter-summary" role="status" aria-live="polite">
              Showing {filteredCount} of {counts.all}
            </span>
            <button
              type="button"
              id="gallery-reset-filters-button"
              onClick={onResetFilters}
              className="inline-flex min-h-[32px] items-center gap-1 rounded-lg border border-line bg-surface px-2.5 py-1 text-xs font-medium text-ink-secondary hover:bg-subtle hover:text-ink transition-colors cursor-pointer"
            >
              <RotateCcw className="h-3 w-3" aria-hidden="true" />
              <span>Reset</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
