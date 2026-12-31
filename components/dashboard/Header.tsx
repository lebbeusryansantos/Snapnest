import React from "react";
import { Upload } from "lucide-react";

interface HeaderProps {
  onUploadClick: () => void;
}

export function Header({ onUploadClick }: HeaderProps) {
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

      <div className="shrink-0">
        <button
          type="button"
          id="header-upload-button"
          onClick={onUploadClick}
          className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-xl bg-brand px-4 py-2.5 text-sm font-medium text-white shadow-[0_1px_2px_rgba(28,32,38,0.08)] hover:bg-brand-hover transition-colors cursor-pointer"
        >
          <Upload className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Upload Screenshots</span>
        </button>
      </div>
    </header>
  );
}
