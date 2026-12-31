"use client";

import React, { useEffect, useRef, useState } from "react";
import { Calendar, Eye, ImageOff, Trash2 } from "lucide-react";
import { formatDateAdded, formatFileSize } from "@/lib/file-validation";
import { getThumbnailBlob } from "@/lib/storage/screenshot-repository";
import type { ScreenshotRecord } from "@/types/screenshot";

interface ScreenshotCardProps {
  screenshot: ScreenshotRecord;
  onPreview: (screenshot: ScreenshotRecord) => void;
  onRequestDelete: (screenshot: ScreenshotRecord) => void;
}

function ScreenshotCardInner({
  screenshot,
  onPreview,
  onRequestDelete,
}: ScreenshotCardProps) {
  const cardRef = useRef<HTMLElement | null>(null);
  const [shouldLoad, setShouldLoad] = useState(
    () => typeof IntersectionObserver === "undefined"
  );
  const [thumbnailUrl, setThumbnailUrl] = useState<string | null>(null);
  const [thumbnailState, setThumbnailState] = useState<
    "idle" | "loading" | "ready" | "fallback"
  >(() => (screenshot.thumbnailId ? "idle" : "fallback"));

  useEffect(() => {
    if (shouldLoad || !screenshot.thumbnailId) return;
    const node = cardRef.current;
    if (!node || typeof IntersectionObserver === "undefined") {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setShouldLoad(true);
          observer.disconnect();
        }
      },
      { rootMargin: "200px" }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [shouldLoad, screenshot.thumbnailId]);

  useEffect(() => {
    if (!shouldLoad || !screenshot.thumbnailId) {
      return;
    }

    let isCancelled = false;
    let createdObjectUrl: string | null = null;

    async function loadThumbnail() {
      setThumbnailState("loading");
      try {
        const record = await getThumbnailBlob(screenshot.id);
        if (isCancelled) return;

        if (!record || !record.blob || record.blob.size === 0) {
          setThumbnailState("fallback");
          return;
        }

        createdObjectUrl = URL.createObjectURL(record.blob);
        setThumbnailUrl(createdObjectUrl);
        setThumbnailState("ready");
      } catch {
        if (!isCancelled) {
          setThumbnailState("fallback");
        }
      }
    }

    void loadThumbnail();

    return () => {
      isCancelled = true;
      if (createdObjectUrl) {
        URL.revokeObjectURL(createdObjectUrl);
      }
    };
  }, [shouldLoad, screenshot.id, screenshot.thumbnailId]);

  return (
    <article
      ref={cardRef}
      data-screenshot-id={screenshot.id}
      className="group flex flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-[0_1px_2px_rgba(28,32,38,0.03)] transition-colors hover:border-line-strong"
    >
      {/* Clickable thumbnail frame */}
      <button
        type="button"
        onClick={() => onPreview(screenshot)}
        aria-label={`Preview ${screenshot.name}`}
        className="relative aspect-[16/10] w-full overflow-hidden border-b border-line bg-canvas text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand"
      >
        {thumbnailState === "ready" && thumbnailUrl ? (
          // Blob URLs generated from IndexedDB thumbnails cannot be served through next/image optimization.
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={thumbnailUrl}
            alt={screenshot.name}
            loading="lazy"
            decoding="async"
            onError={() => setThumbnailState("fallback")}
            className="h-full w-full object-contain p-1.5 transition-transform duration-200 group-hover:scale-[1.02]"
          />
        ) : thumbnailState === "fallback" ? (
          <div className="flex h-full w-full flex-col items-center justify-center gap-1.5 px-4 text-center text-ink-muted">
            <ImageOff className="h-5 w-5" aria-hidden="true" />
            <span className="text-xs font-medium text-ink-secondary">
              Thumbnail unavailable
            </span>
            <span className="text-[11px] text-ink-muted">
              Click to preview original
            </span>
          </div>
        ) : (
          <div
            aria-hidden="true"
            className="h-full w-full animate-pulse bg-subtle/70"
          />
        )}

        <span className="pointer-events-none absolute top-2.5 left-2.5 rounded-full border border-line bg-surface/90 px-2 py-0.5 text-[10px] font-medium text-ink-secondary backdrop-blur-xs">
          Uncategorized
        </span>
      </button>

      {/* Metadata & actions */}
      <div className="flex flex-1 flex-col justify-between p-4">
        <div className="min-w-0">
          <h3
            className="truncate text-sm font-medium text-ink"
            title={screenshot.name}
          >
            {screenshot.name}
          </h3>

          <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-muted">
            <span className="font-mono">
              {formatFileSize(screenshot.fileSize)}
            </span>
            <span className="inline-flex items-center gap-1">
              <Calendar className="h-3 w-3 shrink-0" aria-hidden="true" />
              <span>{formatDateAdded(screenshot.dateAdded)}</span>
            </span>
          </div>
        </div>

        <div className="mt-3.5 pt-3 border-t border-line flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => onPreview(screenshot)}
            aria-label={`Open full preview of ${screenshot.name}`}
            className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface px-2.5 py-1.5 text-xs font-medium text-ink hover:bg-subtle transition-colors cursor-pointer"
          >
            <Eye className="h-3.5 w-3.5 text-brand" aria-hidden="true" />
            <span>Preview</span>
          </button>

          <button
            type="button"
            onClick={() => onRequestDelete(screenshot)}
            aria-label={`Delete ${screenshot.name}`}
            className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-ink-muted hover:bg-warn-soft hover:text-warn-ink transition-colors cursor-pointer"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Delete</span>
          </button>
        </div>
      </div>
    </article>
  );
}

export const ScreenshotCard = React.memo(ScreenshotCardInner);
