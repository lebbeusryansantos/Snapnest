"use client";

import React from "react";
import {
  CheckSquare,
  Download,
  FolderInput,
  Gamepad2,
  Inbox,
  MessageSquare,
  Square,
  Trash2,
  X,
} from "lucide-react";
import { CATEGORY_IDS } from "@/lib/categories";

interface BulkActionBarProps {
  selectedCount: number;
  filteredCount: number;
  allFilteredSelected: boolean;
  isBusy: boolean;
  onSelectAllFiltered: () => void;
  onClearSelection: () => void;
  onExitSelectionMode: () => void;
  onBulkMove: (categoryId: string | null) => void;
  onBulkExport: () => void;
  onBulkDelete: () => void;
}

export function BulkActionBar({
  selectedCount,
  filteredCount,
  allFilteredSelected,
  isBusy,
  onSelectAllFiltered,
  onClearSelection,
  onExitSelectionMode,
  onBulkMove,
  onBulkExport,
  onBulkDelete,
}: BulkActionBarProps) {
  return (
    <div
      id="bulk-action-bar"
      role="region"
      aria-label="Bulk screenshot organization"
      className="rounded-2xl border border-brand-border bg-brand-soft/55 px-4 py-3.5 shadow-[0_1px_2px_rgba(28,32,38,0.04)] space-y-3"
    >
      {/* Top row: selection count + select all / deselect / exit */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <span
            id="bulk-selection-count"
            role="status"
            aria-live="polite"
            className="inline-flex items-center gap-1.5 rounded-full bg-brand px-2.5 py-1 text-xs font-semibold text-white"
          >
            {selectedCount} selected
          </span>

          <button
            type="button"
            id="bulk-select-all-button"
            disabled={isBusy || filteredCount === 0}
            onClick={
              allFilteredSelected ? onClearSelection : onSelectAllFiltered
            }
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-line-strong bg-surface px-3 py-1.5 text-xs font-medium text-ink hover:bg-subtle disabled:opacity-50 transition-colors cursor-pointer"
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
              className="inline-flex min-h-[36px] items-center rounded-xl border border-line bg-surface px-3 py-1.5 text-xs font-medium text-ink-secondary hover:bg-subtle hover:text-ink disabled:opacity-50 transition-colors cursor-pointer"
            >
              Deselect all
            </button>
          )}
        </div>

        <button
          type="button"
          id="bulk-exit-button"
          disabled={isBusy}
          onClick={onExitSelectionMode}
          className="inline-flex min-h-[36px] items-center gap-1 rounded-xl border border-line bg-surface px-3 py-1.5 text-xs font-medium text-ink-secondary hover:bg-subtle hover:text-ink disabled:opacity-50 transition-colors cursor-pointer"
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Done</span>
        </button>
      </div>

      {/* Bottom row: Move to category + Export Selected + Delete Selected */}
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between pt-2.5 border-t border-brand-border/60">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1 text-xs font-medium text-ink-secondary mr-0.5">
            <FolderInput className="h-3.5 w-3.5 text-brand" aria-hidden="true" />
            <span>Move to:</span>
          </span>

          <button
            type="button"
            id="bulk-move-chat-button"
            disabled={isBusy || selectedCount === 0}
            onClick={() => onBulkMove(CATEGORY_IDS.chat)}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-brand-border bg-surface px-3 py-1.5 text-xs font-medium text-brand hover:bg-brand-soft disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer"
          >
            <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Chat Conversations</span>
          </button>

          <button
            type="button"
            id="bulk-move-gaming-button"
            disabled={isBusy || selectedCount === 0}
            onClick={() => onBulkMove(CATEGORY_IDS.gaming)}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-line-strong bg-surface px-3 py-1.5 text-xs font-medium text-sage hover:bg-sage-soft disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer"
          >
            <Gamepad2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Gaming</span>
          </button>

          <button
            type="button"
            id="bulk-move-uncategorized-button"
            disabled={isBusy || selectedCount === 0}
            onClick={() => onBulkMove(null)}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-line-strong bg-surface px-3 py-1.5 text-xs font-medium text-ink-secondary hover:bg-subtle hover:text-ink disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer"
          >
            <Inbox className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Uncategorized</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            id="bulk-export-zip-button"
            disabled={isBusy || selectedCount === 0}
            onClick={onBulkExport}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-line-strong bg-surface px-3 py-1.5 text-xs font-medium text-ink hover:bg-subtle disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer"
          >
            <Download className="h-3.5 w-3.5 text-brand" aria-hidden="true" />
            <span>Export ZIP</span>
          </button>

          <button
            type="button"
            id="bulk-delete-button"
            disabled={isBusy || selectedCount === 0}
            onClick={onBulkDelete}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-warn-border bg-warn-soft px-3 py-1.5 text-xs font-medium text-warn-ink hover:opacity-90 disabled:opacity-45 disabled:cursor-not-allowed transition-opacity cursor-pointer"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Delete ({selectedCount})</span>
          </button>
        </div>
      </div>
    </div>
  );
}
