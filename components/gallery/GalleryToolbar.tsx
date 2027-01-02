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
  Plus,
  RotateCcw,
  Search,
  Square,
  X,
} from "lucide-react";
import type {
  CategoryDefinition,
  GalleryCategoryFilter,
} from "@/lib/categories";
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
  categories: readonly CategoryDefinition[];
  countsByCategory: Record<string, number>;
  totalCount: number;
  uncategorizedCount: number;
  filteredCount: number;
  density: GalleryDensity;
  viewMode: GalleryViewMode;
  selectionMode: boolean;
  onDensityChange: (density: GalleryDensity) => void;
  onViewModeChange: (mode: GalleryViewMode) => void;
  onToggleSelectionMode: () => void;
  onOpenExport: () => void;
  onOpenAddCategory: () => void;
  onSearchChange: (value: string) => void;
  onCategoryChange: (filter: GalleryCategoryFilter) => void;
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
  categories,
  countsByCategory,
  totalCount,
  uncategorizedCount,
  filteredCount,
  density,
  viewMode,
  selectionMode,
  onDensityChange,
  onViewModeChange,
  onToggleSelectionMode,
  onOpenExport,
  onOpenAddCategory,
  onSearchChange,
  onCategoryChange,
  onSourceChange,
  onSortChange,
  onResetFilters,
}: GalleryToolbarProps) {
  const filtersActive = hasActiveGalleryFilters(query);

  const builtInCategories = categories.filter((c) => !c.isCustom);
  const customCategories = categories.filter((c) => c.isCustom);

  // Show quick pills for All, Uncategorized, populated categories, and whichever
  // category is currently selected so the bar stays uncluttered with 13+ categories.
  const quickCategoryPills = categories.filter(
    (category) =>
      (countsByCategory[category.id] ?? 0) > 0 ||
      query.categoryFilter === category.id
  );

  return (
    <div className="space-y-3">
      {/* Row 1: Search, status filter, sort, density/view controls, select mode, export */}
      <div className="flex flex-col gap-2.5 xl:flex-row xl:items-center xl:justify-between">
        {/* Filename & metadata search */}
        <div className="relative flex-1 min-w-0 xl:max-w-xs">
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
            placeholder="Search filename, category, format…"
            className="min-h-[40px] w-full rounded-xl border border-control bg-surface py-2 pl-9 pr-9 text-sm text-ink placeholder:text-ink-muted hover:border-control-hover focus:border-brand transition-colors"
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

        {/* Controls */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Status filter */}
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
              className="min-h-[40px] rounded-xl border border-control bg-surface py-2 pl-8 pr-3 text-xs font-medium text-ink hover:border-control-hover focus:border-brand transition-colors cursor-pointer"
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
              className="min-h-[40px] rounded-xl border border-control bg-surface py-2 pl-8 pr-3 text-xs font-medium text-ink hover:border-control-hover focus:border-brand transition-colors cursor-pointer"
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

          {/* Density segmented toggle (Small / Medium / Large) */}
          <div
            id="gallery-density-control"
            role="group"
            aria-label="Gallery card size"
            className="inline-flex items-center rounded-xl border border-control bg-surface p-0.5"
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
                  className={`inline-flex min-h-[34px] items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium transition-colors cursor-pointer ${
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
            <span
              aria-hidden="true"
              className="mx-0.5 h-4 w-px bg-line"
            />
            <button
              type="button"
              id="gallery-view-list"
              aria-label="List view"
              aria-pressed={viewMode === "list"}
              title="List view"
              onClick={() =>
                onViewModeChange(viewMode === "list" ? "grid" : "list")
              }
              className={`inline-flex min-h-[34px] items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium transition-colors cursor-pointer ${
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
            className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium transition-colors cursor-pointer ${
              selectionMode
                ? "border-brand bg-brand-soft text-brand"
                : "border-control bg-surface text-ink hover:bg-subtle hover:border-control-hover"
            }`}
          >
            <CheckSquare className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{selectionMode ? "Selecting" : "Select"}</span>
          </button>

          {/* Export ZIP */}
          <button
            type="button"
            id="gallery-export-zip-button"
            onClick={onOpenExport}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-control bg-surface px-3 py-2 text-xs font-medium text-ink hover:bg-subtle hover:border-control-hover transition-colors cursor-pointer"
          >
            <Download className="h-3.5 w-3.5 text-brand" aria-hidden="true" />
            <span>Export ZIP</span>
          </button>
        </div>
      </div>

      {/* Row 2: Category selector + populated quick-filter pills + result count & reset */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          {/* Full category jump dropdown (gives 1-click access to all 13 built-in + custom categories) */}
          <label htmlFor="gallery-category-select" className="sr-only">
            Filter by any category
          </label>
          <select
            id="gallery-category-select"
            value={query.categoryFilter}
            onChange={(event) =>
              onCategoryChange(event.target.value as GalleryCategoryFilter)
            }
            className="min-h-[34px] rounded-full border border-control bg-surface px-3 py-1 text-xs font-medium text-ink hover:border-brand transition-colors cursor-pointer"
          >
            <option value="all">All categories ({totalCount})</option>
            <option value="uncategorized">
              Uncategorized ({uncategorizedCount})
            </option>
            <optgroup label="Built-in Categories">
              {builtInCategories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name} ({countsByCategory[category.id] ?? 0})
                </option>
              ))}
            </optgroup>
            {customCategories.length > 0 && (
              <optgroup label="Custom Categories">
                {customCategories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name} ({countsByCategory[category.id] ?? 0})
                  </option>
                ))}
              </optgroup>
            )}
          </select>

          {/* Populated category quick pills */}
          <div
            role="tablist"
            aria-label="Quick category filters"
            className="flex flex-wrap items-center gap-1.5"
          >
            <button
              type="button"
              role="tab"
              aria-selected={query.categoryFilter === "all"}
              onClick={() => onCategoryChange("all")}
              className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors cursor-pointer ${
                query.categoryFilter === "all"
                  ? "border-brand-border bg-brand-soft text-brand"
                  : "border-line bg-surface text-ink-secondary hover:bg-subtle hover:text-ink"
              }`}
            >
              <span>All</span>
              <span className="font-mono text-[11px] opacity-80">
                {totalCount}
              </span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={query.categoryFilter === "uncategorized"}
              onClick={() => onCategoryChange("uncategorized")}
              className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors cursor-pointer ${
                query.categoryFilter === "uncategorized"
                  ? "border-brand-border bg-brand-soft text-brand"
                  : "border-line bg-surface text-ink-secondary hover:bg-subtle hover:text-ink"
              }`}
            >
              <span>Uncategorized</span>
              <span className="font-mono text-[11px] opacity-80">
                {uncategorizedCount}
              </span>
            </button>

            {quickCategoryPills.map((category) => {
              const isActive = query.categoryFilter === category.id;
              const count = countsByCategory[category.id] ?? 0;
              return (
                <button
                  key={category.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => onCategoryChange(category.id)}
                  className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors cursor-pointer ${
                    isActive
                      ? "border-brand-border bg-brand-soft text-brand"
                      : "border-line bg-surface text-ink-secondary hover:bg-subtle hover:text-ink"
                  }`}
                >
                  <span>{category.name}</span>
                  <span className="font-mono text-[11px] opacity-80">
                    {count}
                  </span>
                </button>
              );
            })}

            <button
              type="button"
              id="toolbar-add-category-button"
              onClick={onOpenAddCategory}
              className="inline-flex min-h-[34px] items-center gap-1 rounded-full border border-dashed border-line-strong bg-canvas px-2.5 py-1 text-xs font-medium text-ink-secondary hover:border-brand hover:text-brand transition-colors cursor-pointer"
            >
              <Plus className="h-3 w-3" aria-hidden="true" />
              <span>Add category</span>
            </button>
          </div>
        </div>

        {filtersActive && (
          <div className="flex items-center gap-2.5 text-xs text-ink-muted shrink-0">
            <span id="gallery-filter-summary" role="status" aria-live="polite">
              Showing {filteredCount} of {totalCount}
            </span>
            <button
              type="button"
              id="gallery-reset-filters-button"
              onClick={onResetFilters}
              className="inline-flex min-h-[32px] items-center gap-1 rounded-lg border border-control bg-surface px-2.5 py-1 text-xs font-medium text-ink-secondary hover:bg-subtle hover:text-ink transition-colors cursor-pointer"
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
