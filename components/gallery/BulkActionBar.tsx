"use client";

import React, { useState } from "react";
import {
  CheckSquare,
  Download,
  FolderInput,
  Plus,
  Square,
  Trash2,
  X,
} from "lucide-react";
import {
  ADD_OTHER_CATEGORY_VALUE,
  type CategoryDefinition,
} from "@/lib/categories";

interface BulkActionBarProps {
  selectedCount: number;
  selectedInViewCount: number;
  filteredCount: number;
  allFilteredSelected: boolean;
  categories: readonly CategoryDefinition[];
  isBusy: boolean;
  onSelectAllFiltered: () => void;
  onClearSelection: () => void;
  onExitSelectionMode: () => void;
  onBulkMove: (categoryId: string | null) => void;
  onRequestAddCategoryForBulk: () => void;
  onBulkExport: () => void;
  onBulkDelete: () => void;
}

export function BulkActionBar({
  selectedCount,
  selectedInViewCount,
  filteredCount,
  allFilteredSelected,
  categories,
  isBusy,
  onSelectAllFiltered,
  onClearSelection,
  onExitSelectionMode,
  onBulkMove,
  onRequestAddCategoryForBulk,
  onBulkExport,
  onBulkDelete,
}: BulkActionBarProps) {
  const [targetCategory, setTargetCategory] = useState<string>(
    categories[0]?.id ?? "uncategorized"
  );

  const builtInCategories = categories.filter((c) => !c.isCustom);
  const customCategories = categories.filter((c) => c.isCustom);
  const hiddenSelectedCount = Math.max(0, selectedCount - selectedInViewCount);

  return (
    <div
      id="bulk-action-bar"
      role="region"
      aria-label="Bulk screenshot organization"
      className="sticky top-[64px] md:top-[92px] lg:top-3 z-20 rounded-xl border border-brand-border bg-surface/95 backdrop-blur-xs px-3.5 py-3 shadow-sm space-y-2.5"
    >
      {/* Top row: selection count + select all / deselect / exit */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span
            id="bulk-selection-count"
            role="status"
            aria-live="polite"
            className="inline-flex items-center gap-1.5 rounded-full bg-brand px-2.5 py-1 text-xs font-semibold text-white tabular-nums"
          >
            {selectedCount} selected
          </span>

          {hiddenSelectedCount > 0 && (
            <span className="text-[11px] text-ink-muted">
              ({hiddenSelectedCount} outside current filter)
            </span>
          )}

          <button
            type="button"
            id="bulk-select-all-button"
            disabled={isBusy || filteredCount === 0}
            onClick={
              allFilteredSelected ? onClearSelection : onSelectAllFiltered
            }
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-control bg-surface px-3 py-1.5 text-xs font-medium text-ink hover:bg-subtle hover:border-control-hover disabled:opacity-50 transition-colors cursor-pointer"
          >
            {allFilteredSelected ? (
              <Square className="h-3.5 w-3.5 text-ink-muted" aria-hidden="true" />
            ) : (
              <CheckSquare className="h-3.5 w-3.5 text-brand" aria-hidden="true" />
            )}
            <span>
              {allFilteredSelected
                ? "Deselect all"
                : `Select all in view (${filteredCount})`}
            </span>
          </button>

          {selectedCount > 0 && !allFilteredSelected && (
            <button
              type="button"
              id="bulk-deselect-button"
              disabled={isBusy}
              onClick={onClearSelection}
              className="inline-flex min-h-[40px] items-center rounded-lg border border-control bg-surface px-3 py-1.5 text-xs font-medium text-ink-secondary hover:bg-subtle hover:text-ink hover:border-control-hover disabled:opacity-50 transition-colors cursor-pointer"
            >
              Clear selection
            </button>
          )}
        </div>

        <button
          type="button"
          id="bulk-exit-button"
          disabled={isBusy}
          onClick={onExitSelectionMode}
          className="inline-flex min-h-[40px] items-center gap-1 rounded-lg border border-control bg-surface px-3 py-1.5 text-xs font-medium text-ink-secondary hover:bg-subtle hover:text-ink hover:border-control-hover disabled:opacity-50 transition-colors cursor-pointer"
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Done</span>
        </button>
      </div>

      {/* Bottom row: Move to any category + Export Selected + Delete Selected */}
      <div className="flex flex-col gap-2.5 md:flex-row md:items-center md:justify-between pt-2.5 border-t border-line">
        <div className="flex flex-wrap items-center gap-2">
          <label
            htmlFor="bulk-move-category-select"
            className="inline-flex items-center gap-1 text-xs font-medium text-ink-secondary"
          >
            <FolderInput className="h-3.5 w-3.5 text-brand" aria-hidden="true" />
            <span>Move to:</span>
          </label>

          <select
            id="bulk-move-category-select"
            value={targetCategory}
            disabled={isBusy}
            onChange={(event) => {
              const value = event.target.value;
              if (value === ADD_OTHER_CATEGORY_VALUE) {
                onRequestAddCategoryForBulk();
                return;
              }
              setTargetCategory(value);
            }}
            className="min-h-[40px] rounded-lg border border-control bg-canvas px-2.5 py-1.5 text-xs font-medium text-ink hover:border-control-hover focus:border-brand transition-colors cursor-pointer"
          >
            <option value="uncategorized">Uncategorized</option>
            <optgroup label="Built-in Categories">
              {builtInCategories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </optgroup>
            {customCategories.length > 0 && (
              <optgroup label="Custom Categories">
                {customCategories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </optgroup>
            )}
            <option value={ADD_OTHER_CATEGORY_VALUE}>+ Add Other…</option>
          </select>

          <button
            type="button"
            id="bulk-move-apply-button"
            disabled={isBusy || selectedCount === 0}
            onClick={() =>
              onBulkMove(
                targetCategory === "uncategorized" ? null : targetCategory
              )
            }
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-brand px-3.5 py-1.5 text-xs font-medium text-white hover:bg-brand-hover disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer"
          >
            <span>Move ({selectedCount})</span>
          </button>

          <button
            type="button"
            id="bulk-add-other-button"
            disabled={isBusy}
            onClick={onRequestAddCategoryForBulk}
            className="inline-flex min-h-[40px] items-center gap-1 rounded-lg border border-dashed border-control bg-surface px-2.5 py-1.5 text-xs font-medium text-ink-secondary hover:border-brand hover:text-brand disabled:opacity-45 transition-colors cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Add Other</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            id="bulk-export-zip-button"
            disabled={isBusy || selectedCount === 0}
            onClick={onBulkExport}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-control bg-surface px-3 py-1.5 text-xs font-medium text-ink hover:bg-subtle hover:border-control-hover disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer"
          >
            <Download className="h-3.5 w-3.5 text-brand" aria-hidden="true" />
            <span>Export ZIP</span>
          </button>

          <button
            type="button"
            id="bulk-delete-button"
            disabled={isBusy || selectedCount === 0}
            onClick={onBulkDelete}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-warn-border bg-warn-soft px-3 py-1.5 text-xs font-medium text-warn-ink hover:opacity-90 disabled:opacity-45 disabled:cursor-not-allowed transition-opacity cursor-pointer"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Delete ({selectedCount})</span>
          </button>
        </div>
      </div>
    </div>
  );
}
