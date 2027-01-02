import React from "react";
import { Download, Upload } from "lucide-react";

interface HeaderProps {
  totalCount: number;
  onUploadClick: () => void;
  onExportClick: () => void;
}

export function Header({
  totalCount,
  onUploadClick,
  onExportClick,
}: HeaderProps) {
  return (
    <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between pb-7 border-b border-line">
      <div className="min-w-0">
        <h1 className="text-2xl sm:text-[28px] font-semibold tracking-tight text-ink leading-tight">
          Good day! Welcome to Snapnest.
        </h1>
        <p className="mt-1.5 text-sm sm:text-[15px] text-ink-secondary leading-relaxed">
          Your personal space for collecting and organizing screenshots.
        </p>
      </div>

      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 shrink-0">
        <button
          type="button"
          id="header-export-zip-button"
          onClick={onExportClick}
          className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl border border-control bg-surface px-4 py-2.5 text-sm font-medium text-ink shadow-[0_1px_2px_rgba(28,32,38,0.03)] hover:bg-subtle hover:border-control-hover transition-colors cursor-pointer"
        >
          <Download className="h-4 w-4 shrink-0 text-brand" aria-hidden="true" />
          <span>Export ZIP{totalCount > 0 ? ` (${totalCount})` : ""}</span>
        </button>

        <button
          type="button"
          id="header-upload-button"
          onClick={onUploadClick}
          className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl bg-brand px-4 py-2.5 text-sm font-medium text-white shadow-[0_1px_2px_rgba(28,32,38,0.08)] hover:bg-brand-hover transition-colors cursor-pointer"
        >
          <Upload className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Upload Screenshots</span>
        </button>
      </div>
    </header>
  );
}
