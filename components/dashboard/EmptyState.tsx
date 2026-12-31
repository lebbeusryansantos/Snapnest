import React from "react";
import { Images, Upload } from "lucide-react";

interface EmptyStateProps {
  stagedCount: number;
  onUploadClick: () => void;
}

export function EmptyState({ stagedCount, onUploadClick }: EmptyStateProps) {
  return (
    <div className="rounded-2xl border border-line bg-surface px-6 py-12 text-center shadow-[0_1px_2px_rgba(28,32,38,0.03)]">
      <div
        aria-hidden="true"
        className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-subtle text-ink-secondary"
      >
        <Images className="h-5 w-5" />
      </div>

      <h3 className="mt-4 text-base font-semibold text-ink">
        No screenshots yet.
      </h3>
      <p className="mx-auto mt-1.5 max-w-md text-sm text-ink-secondary leading-relaxed">
        Your screenshot collection will appear here once you start uploading.
      </p>

      <div className="mt-5">
        <button
          type="button"
          id="empty-state-upload-button"
          onClick={onUploadClick}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-line-strong bg-surface px-4 py-2 text-sm font-medium text-ink hover:bg-subtle transition-colors cursor-pointer"
        >
          <Upload className="h-4 w-4 text-brand" aria-hidden="true" />
          <span>Select Screenshots</span>
        </button>
      </div>

      {stagedCount > 0 && (
        <p className="mx-auto mt-4 max-w-md text-xs text-ink-muted">
          {stagedCount} {stagedCount === 1 ? "image is" : "images are"} currently
          staged in the upload selection above. Saving to your local library
          arrives in Phase 02.
        </p>
      )}
    </div>
  );
}
