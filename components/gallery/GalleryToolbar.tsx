"use client";

import React from "react";
import {
  ArrowUpDown,
  CheckSquare,
  Download,
  Filter,
  Grid3x3,
  LayoutGrid,
  List,
  RotateCcw,
  Search,
  Square,
  X,
} from "lucide-react";
import {
  hasActiveGalleryFilters,
  SORT_OPTION_LABELS,
  SOURCE_FILTER_LABELS,
  type GalleryDensity,
  type GalleryQueryState,
  type GallerySortOption,
  type GallerySourceFilter,
  type GalleryViewMode,
} from "@/lib/gallery-filter";

interface GalleryToolbarProps {
  query: GalleryQueryState;
  totalCount: number;
  filteredCount: number;
  density: GalleryDensity;
  viewMode: GalleryViewMode;
  selectionMode: boolean;
  onDensityChange: (density: GalleryDensity) => void;
  onViewModeChange: (mode: GalleryViewMode) => void;
  onToggleSelectionMode: () => void;
  onOpenExport: () => void;
  onSearchChange: (value: string) => void;
  onSourceChange: (filter: GallerySourceFilter) => void;
  onSortChange: (sortBy: GallerySortOption) => void;
  onResetFilters: () => void;
}

const DENSITY_OPTIONS: readonly {
  id: GalleryDensity;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: "small", label: "Small density (compact)", shortLabel: "S", icon: Grid3x3 },
  { id: "medium", label: "Medium density (balanced)", shortLabel: "M", icon: LayoutGrid },
  { id: "large", label: "Large density (spacious)", shortLabel: "L", icon: Square },
];

export function GalleryToolbar({
  query,
  totalCount,
  filteredCount,
  density,
  viewMode,
  selectionMode,
  onDensityChange,
  onViewModeChange,
  onToggleSelectionMode,
  onOpenExport,
  onSearchChange,
  onSourceChange,
  onSortChange,
  onResetFilters,
}: GalleryToolbarProps) {
  const filtersActive = hasActiveGalleryFilters(query);

  return (
    <div className="space-y-2">
      {/* Search, status filter, sort, density/view controls, select mode, export */}
      <div className="flex flex-col gap-2 xl:flex-row xl:items-center xl:justify-between">
        {/* Filename & metadata search */}
        <div className="relative flex-1 min-w-0 xl:max-w-sm">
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
            placeholder="Search screenshots…"
            className="min-h-[40px] w-full min-w-0 rounded-lg border border-control bg-surface py-1.5 pl-9 pr-9 text-sm text-ink placeholder:text-ink-muted hover:border-control-hover focus:border-brand transition-colors"
          />
          {query.searchQuery && (
            <button
              type="button"
              id="gallery-search-clear"
              onClick={() => onSearchChange("")}
              aria-label="Clear search"
              className="absolute right-1 top-1/2 -translate-y-1/2 inline-flex h-8 w-8 items-center justify-center rounded-md text-ink-muted hover:bg-subtle hover:text-ink transition-colors cursor-pointer"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </div>

        {/* Controls */}
        <div className="flex flex-wrap items-center gap-1.5">
          {/* Status filter */}
          <div className="relative inline-flex flex-1 sm:flex-none min-w-0 items-center">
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
              className="min-h-[40px] w-full sm:w-auto min-w-0 rounded-lg border border-control bg-surface py-1.5 pl-8 pr-2.5 text-xs font-medium text-ink hover:border-control-hover focus:border-brand transition-colors cursor-pointer"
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

          {/* Sort */}
          <div className="relative inline-flex flex-1 sm:flex-none min-w-0 items-center">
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
              className="min-h-[40px] w-full sm:w-auto min-w-0 rounded-lg border border-control bg-surface py-1.5 pl-8 pr-2.5 text-xs font-medium text-ink hover:border-control-hover focus:border-brand transition-colors cursor-pointer"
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

          {/* Density segmented toggle (Small / Medium / Large / List) */}
          <div
            id="gallery-density-control"
            role="group"
            aria-label="Gallery card size"
            className="inline-flex min-h-[40px] items-center rounded-lg border border-control bg-surface p-0.5"
          >
            {DENSITY_OPTIONS.map((opt) => {
              const Icon = opt.icon;
              const isActive = viewMode === "grid" && density === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  id={`gallery-density-${opt.id}`}
                  aria-label={opt.label}
                  aria-pressed={isActive}
                  title={opt.label}
                  onClick={() => {
                    onViewModeChange("grid");
                    onDensityChange(opt.id);
                  }}
                  className={`inline-flex min-h-[34px] min-w-[34px] items-center justify-center gap-1 rounded-md px-2 py-1 text-xs font-medium transition-colors cursor-pointer ${
                    isActive
                      ? "bg-brand-soft text-brand"
                      : "text-ink-secondary hover:bg-subtle hover:text-ink"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="hidden sm:inline">{opt.shortLabel}</span>
                </button>
              );
            })}
            <span aria-hidden="true" className="mx-0.5 h-4 w-px bg-line" />
            <button
              type="button"
              id="gallery-view-list"
              aria-label="List view"
              aria-pressed={viewMode === "list"}
              title="List view"
              onClick={() =>
                onViewModeChange(viewMode === "list" ? "grid" : "list")
              }
              className={`inline-flex min-h-[34px] min-w-[34px] items-center justify-center gap-1 rounded-md px-2 py-1 text-xs font-medium transition-colors cursor-pointer ${
                viewMode === "list"
                  ? "bg-brand-soft text-brand"
                  : "text-ink-secondary hover:bg-subtle hover:text-ink"
              }`}
            >
              <List className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">List</span>
            </button>
          </div>

          {/* Select mode */}
          <button
            type="button"
            id="gallery-select-mode-button"
            aria-pressed={selectionMode}
            onClick={onToggleSelectionMode}
            className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
              selectionMode
                ? "border-brand bg-brand-soft text-brand"
                : "border-control bg-surface text-ink hover:bg-subtle hover:border-control-hover"
            }`}
          >
            <CheckSquare className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{selectionMode ? "Selecting" : "Select"}</span>
          </button>

          {/* Contextual Export ZIP */}
          <button
            type="button"
            id="gallery-export-zip-button"
            aria-label="Export ZIP archive"
            onClick={onOpenExport}
            className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center gap-1.5 rounded-lg border border-control bg-surface px-2.5 py-1.5 text-xs font-medium text-ink hover:bg-subtle hover:border-control-hover transition-colors cursor-pointer"
          >
            <Download className="h-3.5 w-3.5 text-brand" aria-hidden="true" />
            <span className="hidden sm:inline">Export</span>
          </button>
        </div>
      </div>

      {/* Active filter summary & reset */}
      {filtersActive && (
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-ink-muted pt-0.5">
          <span
            id="gallery-filter-summary"
            role="status"
            aria-live="polite"
            className="tabular-nums"
          >
            Showing <strong className="font-semibold text-ink">{filteredCount}</strong> of{" "}
            {totalCount} screenshots
          </span>
          <button
            type="button"
            id="gallery-reset-filters-button"
            onClick={onResetFilters}
            className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-control bg-surface px-2.5 py-1 text-xs font-medium text-ink-secondary hover:bg-subtle hover:text-ink hover:border-control-hover transition-colors cursor-pointer"
          >
            <RotateCcw className="h-3 w-3" aria-hidden="true" />
            <span>Reset filters</span>
          </button>
        </div>
      )}
    </div>
  );
}
