import React from "react";
import { Download, Upload } from "lucide-react";

interface HeaderProps {
  totalCount: number;
  populatedCategoryCount: number;
  totalCategoryCount: number;
  customCategoryCount: number;
  uncategorizedCount: number;
  uploadSessionCount: number;
  storageUsageLabel: string | null;
  onUploadClick: () => void;
  onExportClick: () => void;
  onUncategorizedClick?: () => void;
}

export function Header({
  totalCount,
  populatedCategoryCount,
  totalCategoryCount,
  customCategoryCount,
  uncategorizedCount,
  uploadSessionCount,
  storageUsageLabel,
  onUploadClick,
  onExportClick,
  onUncategorizedClick,
}: HeaderProps) {
  return (
    <header className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between pb-3 border-b border-line">
      <div className="min-w-0">
        <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
          <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-ink leading-tight">
            Screenshot Library
          </h1>
          <span className="text-xs text-ink-muted">
            Personal local archive
          </span>
        </div>

        {/* Compact inline library summary strip */}
        <div
          id="overview-stats-strip"
          aria-label="Library overview statistics"
          className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-ink-secondary tabular-nums"
        >
          <span>
            <strong className="font-semibold text-ink">{totalCount}</strong>{" "}
            {totalCount === 1 ? "screenshot" : "screenshots"}
          </span>

          <span aria-hidden="true" className="text-line-strong">
            ·
          </span>

          <span>
            <strong className="font-semibold text-ink">
              {populatedCategoryCount}
            </strong>{" "}
            of {totalCategoryCount} categories
            {customCategoryCount > 0 ? ` (${customCategoryCount} custom)` : ""}
          </span>

          <span aria-hidden="true" className="text-line-strong">
            ·
          </span>

          {uncategorizedCount > 0 && onUncategorizedClick ? (
            <button
              type="button"
              onClick={onUncategorizedClick}
              aria-label={`Filter to ${uncategorizedCount} uncategorized screenshots`}
              className="inline-flex items-center gap-1 rounded px-0.5 font-medium text-brand hover:underline cursor-pointer"
            >
              <strong className="font-semibold">{uncategorizedCount}</strong>{" "}
              uncategorized
            </button>
          ) : (
            <span>
              <strong className="font-semibold text-ink">
                {uncategorizedCount}
              </strong>{" "}
              uncategorized
            </span>
          )}

          {uploadSessionCount > 0 && (
            <>
              <span aria-hidden="true" className="text-line-strong">
                ·
              </span>
              <span>
                {uploadSessionCount}{" "}
                {uploadSessionCount === 1 ? "session" : "sessions"}
              </span>
            </>
          )}

          {storageUsageLabel && (
            <>
              <span aria-hidden="true" className="text-line-strong">
                ·
              </span>
              <span className="font-mono text-[11px] text-ink-muted">
                ~{storageUsageLabel} local
              </span>
            </>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          id="header-export-zip-button"
          onClick={onExportClick}
          className="inline-flex min-h-[40px] flex-1 sm:flex-none items-center justify-center gap-1.5 rounded-lg border border-control bg-surface px-3.5 py-2 text-xs sm:text-sm font-medium text-ink hover:bg-subtle hover:border-control-hover transition-colors cursor-pointer"
        >
          <Download
            className="h-4 w-4 shrink-0 text-brand"
            aria-hidden="true"
          />
          <span>Export ZIP{totalCount > 0 ? ` (${totalCount})` : ""}</span>
        </button>

        <button
          type="button"
          id="header-upload-button"
          onClick={onUploadClick}
          className="inline-flex min-h-[40px] flex-1 sm:flex-none items-center justify-center gap-1.5 rounded-lg bg-brand px-3.5 py-2 text-xs sm:text-sm font-medium text-white shadow-[0_1px_2px_rgba(28,32,38,0.08)] hover:bg-brand-hover transition-colors cursor-pointer"
        >
          <Upload className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Upload</span>
        </button>
      </div>
    </header>
  );
}
