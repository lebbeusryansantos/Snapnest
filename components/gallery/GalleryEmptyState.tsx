import React from "react";
import { Images, Upload } from "lucide-react";

interface GalleryEmptyStateProps {
  stagedCount: number;
  onUploadClick: () => void;
}

export function GalleryEmptyState({
  stagedCount,
  onUploadClick,
}: GalleryEmptyStateProps) {
  return (
    <div
      id="gallery-empty-state"
      className="rounded-xl border border-line bg-surface px-6 py-10 text-center shadow-[0_1px_2px_rgba(28,32,38,0.03)]"
    >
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
          className="inline-flex min-h-[40px] items-center justify-center gap-2 rounded-lg border border-control bg-surface px-4 py-2 text-sm font-medium text-ink hover:bg-subtle hover:border-control-hover transition-colors cursor-pointer"
        >
          <Upload className="h-4 w-4 text-brand" aria-hidden="true" />
          <span>Select Screenshots</span>
        </button>
      </div>

      {stagedCount > 0 && (
        <p className="mx-auto mt-4 max-w-md text-xs text-ink-muted">
          You have {stagedCount} {stagedCount === 1 ? "image" : "images"} ready
          above. Click{" "}
          <span className="font-medium text-ink-secondary">
            Save Screenshots
          </span>{" "}
          to store {stagedCount === 1 ? "it" : "them"} locally in your library.
        </p>
      )}
    </div>
  );
}
