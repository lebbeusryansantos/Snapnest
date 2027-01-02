"use client";

import React, { useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Download,
  FolderArchive,
  Info,
  Loader2,
  X,
} from "lucide-react";
import { useDialogFocusTrap } from "@/hooks/useDialogFocusTrap";
import type { CategoryDefinition } from "@/lib/categories";
import {
  buildScreenshotsZipBlob,
  triggerZipDownload,
  type ZipExportProgress,
  type ZipExportScope,
} from "@/lib/export/zip-export";
import { formatFileSize } from "@/lib/file-validation";
import type { CustomCategoryRecord, ScreenshotRecord } from "@/types/screenshot";

interface ExportZipDialogProps {
  isOpen: boolean;
  initialScope?: ZipExportScope;
  screenshots: readonly ScreenshotRecord[];
  categories: readonly CategoryDefinition[];
  customCategories: readonly CustomCategoryRecord[];
  selectedIds: ReadonlySet<string>;
  onClose: () => void;
}

interface ExportDialogInnerProps {
  initialScope: ZipExportScope;
  screenshots: readonly ScreenshotRecord[];
  categories: readonly CategoryDefinition[];
  customCategories: readonly CustomCategoryRecord[];
  selectedIds: ReadonlySet<string>;
  onClose: () => void;
}

const LARGE_EXPORT_COUNT_WARNING = 150;
const LARGE_EXPORT_BYTES_WARNING = 150 * 1024 * 1024;

function ExportZipDialogInner({
  initialScope,
  screenshots,
  categories,
  customCategories,
  selectedIds,
  onClose,
}: ExportDialogInnerProps) {
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const [scope, setScope] = useState<ZipExportScope>(initialScope);
  const [isExporting, setIsExporting] = useState(false);
  const [progress, setProgress] = useState<ZipExportProgress | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  useDialogFocusTrap({
    isOpen: true,
    containerRef: dialogRef,
    onEscape: onClose,
    canEscape: !isExporting,
    lockBodyScroll: true,
  });

  const validCategoryIds = useMemo(
    () => new Set(categories.map((c) => c.id)),
    [categories]
  );

  const groupedByScope = useMemo(() => {
    const map = new Map<string, ScreenshotRecord[]>();
    map.set("all", [...screenshots]);
    map.set(
      "selected",
      screenshots.filter((s) => selectedIds.has(s.id))
    );
    map.set(
      "uncategorized",
      screenshots.filter(
        (s) => s.categoryId === null || !validCategoryIds.has(s.categoryId)
      )
    );

    for (const category of categories) {
      map.set(category.id, []);
    }
    for (const s of screenshots) {
      if (s.categoryId && map.has(s.categoryId)) {
        map.get(s.categoryId)!.push(s);
      }
    }
    return map;
  }, [screenshots, categories, selectedIds, validCategoryIds]);

  const targetRecords = useMemo(
    () => groupedByScope.get(scope) ?? [],
    [groupedByScope, scope]
  );
  const estimatedBytes = useMemo(
    () => targetRecords.reduce((sum, item) => sum + item.fileSize, 0),
    [targetRecords]
  );
  const isLargeExport =
    targetRecords.length >= LARGE_EXPORT_COUNT_WARNING ||
    estimatedBytes >= LARGE_EXPORT_BYTES_WARNING;

  const progressPercent =
    progress && progress.total > 0
      ? Math.round((progress.processed / progress.total) * 100)
      : 0;

  const populatedCategories = categories.filter(
    (category) =>
      (groupedByScope.get(category.id)?.length ?? 0) > 0 ||
      scope === category.id
  );

  const scopeOptions: Array<{
    id: ZipExportScope;
    label: string;
    description: string;
    count: number;
  }> = [
    {
      id: "all",
      label: "Entire library",
      description:
        "Exports all screenshots organized into built-in, custom, and Uncategorized folders.",
      count: groupedByScope.get("all")?.length ?? 0,
    },
    ...(selectedIds.size > 0
      ? [
          {
            id: "selected" as const,
            label: "Selected screenshots",
            description:
              "Exports only the screenshots currently checked in the gallery.",
            count: groupedByScope.get("selected")?.length ?? 0,
          },
        ]
      : []),
    ...populatedCategories.map((category) => ({
      id: category.id,
      label: category.isCustom ? `${category.name} (Custom)` : category.name,
      description: `Only screenshots assigned to ${category.name}.`,
      count: groupedByScope.get(category.id)?.length ?? 0,
    })),
    {
      id: "uncategorized",
      label: "Uncategorized",
      description: "Only screenshots currently in Uncategorized.",
      count: groupedByScope.get("uncategorized")?.length ?? 0,
    },
  ];

  async function handleExport() {
    if (isExporting || targetRecords.length === 0) return;

    setIsExporting(true);
    setErrorMessage(null);
    setSuccessMessage(null);
    setProgress({
      total: targetRecords.length,
      processed: 0,
      exported: 0,
      skipped: 0,
      currentFileName: targetRecords[0]?.name ?? null,
    });

    try {
      const result = await buildScreenshotsZipBlob(targetRecords, {
        scope,
        customCategories,
        onProgress: (next) => setProgress(next),
      });

      triggerZipDownload(result.blob, result.archiveName);

      const skippedNote =
        result.skippedFiles.length > 0
          ? ` (${result.skippedFiles.length} unavailable ${
              result.skippedFiles.length === 1 ? "file was" : "files were"
            } skipped.)`
          : "";

      setSuccessMessage(
        `Downloaded ${result.archiveName} with ${result.exportedCount} original ${
          result.exportedCount === 1 ? "screenshot" : "screenshots"
        } (${formatFileSize(result.blob.size)}).${skippedNote}`
      );
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Could not create the ZIP archive locally."
      );
    } finally {
      setIsExporting(false);
      setProgress(null);
    }
  }

  return (
    <div
      id="export-zip-dialog"
      role="dialog"
      aria-modal="true"
      aria-labelledby="export-zip-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6"
    >
      <div
        className="fixed inset-0 bg-ink/45 backdrop-blur-xs"
        aria-hidden="true"
        onClick={isExporting ? undefined : onClose}
      />

      <div
        ref={dialogRef}
        tabIndex={-1}
        className="relative z-10 flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-xl focus:outline-none"
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <span
              aria-hidden="true"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand"
            >
              <FolderArchive className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <h2
                id="export-zip-title"
                className="text-base font-semibold text-ink"
              >
                Export ZIP Archive
              </h2>
              <p className="text-xs text-ink-muted">
                Created locally in your browser using original full-resolution
                images
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={isExporting}
            onClick={onClose}
            aria-label="Close export dialog"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-control text-ink-secondary hover:bg-subtle hover:text-ink hover:border-control-hover disabled:opacity-40 cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto overscroll-contain px-5 py-4 space-y-4">
          {screenshots.length === 0 ? (
            <div className="rounded-xl border border-line bg-canvas px-4 py-6 text-center text-sm text-ink-secondary">
              Your library is empty. Save screenshots first to export them into
              organized ZIP folders.
            </div>
          ) : (
            <fieldset disabled={isExporting} className="space-y-2">
              <legend className="text-xs font-semibold uppercase tracking-wider text-ink-muted mb-2">
                Choose what to export
              </legend>

              {scopeOptions.map((option) => {
                const checked = scope === option.id;
                const isEmpty = option.count === 0;
                return (
                  <label
                    key={option.id}
                    className={`flex items-start justify-between gap-3 rounded-xl border px-3.5 py-3 transition-colors ${
                      isEmpty
                        ? "border-line bg-canvas/60 opacity-60 cursor-not-allowed"
                        : checked
                          ? "border-brand bg-brand-soft/45 cursor-pointer"
                          : "border-line bg-surface hover:border-line-strong cursor-pointer"
                    }`}
                  >
                    <div className="flex items-start gap-2.5 min-w-0">
                      <input
                        type="radio"
                        name="zip-export-scope"
                        value={option.id}
                        checked={checked}
                        disabled={isEmpty || isExporting}
                        onChange={() => {
                          setScope(option.id);
                          setErrorMessage(null);
                          setSuccessMessage(null);
                        }}
                        className="mt-0.5 h-4 w-4 accent-brand cursor-pointer"
                      />
                      <div className="min-w-0">
                        <span className="block text-sm font-medium text-ink">
                          {option.label}
                        </span>
                        <span className="block text-xs text-ink-secondary leading-relaxed">
                          {option.description}
                        </span>
                      </div>
                    </div>

                    <span className="shrink-0 rounded-full border border-line bg-surface px-2 py-0.5 text-xs font-mono text-ink-secondary">
                      {option.count}
                    </span>
                  </label>
                );
              })}
            </fieldset>
          )}

          {/* Large export guidance */}
          {targetRecords.length > 0 && isLargeExport && !isExporting && (
            <div className="flex items-start gap-2 rounded-xl border border-line bg-canvas px-3.5 py-2.5 text-xs text-ink-secondary">
              <Info
                className="h-4 w-4 shrink-0 mt-0.5 text-brand"
                aria-hidden="true"
              />
              <span>
                This export includes{" "}
                <span className="font-medium text-ink">
                  {targetRecords.length} original files (~
                  {formatFileSize(estimatedBytes)})
                </span>
                . Packaging runs locally in browser memory — on mobile or
                low-RAM devices, exporting one category at a time is faster.
              </span>
            </div>
          )}

          {/* Export progress */}
          {isExporting && progress && (
            <div
              id="zip-export-progress"
              role="status"
              aria-live="polite"
              className="rounded-xl border border-brand-border bg-brand-soft/60 px-4 py-3 space-y-2"
            >
              <div className="flex items-center justify-between gap-2 text-xs font-medium text-ink">
                <span className="truncate">
                  Packaging {progress.processed} of {progress.total}
                  {progress.currentFileName
                    ? ` · ${progress.currentFileName}`
                    : ""}
                </span>
                <span className="font-mono text-brand">{progressPercent}%</span>
              </div>
              <div
                role="progressbar"
                aria-valuenow={progressPercent}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label="ZIP export progress"
                className="h-1.5 w-full overflow-hidden rounded-full bg-surface"
              >
                <div
                  className="h-full rounded-full bg-brand transition-[width] duration-150"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
            </div>
          )}

          {/* Feedback messages */}
          {errorMessage && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-warn-border bg-warn-soft px-3.5 py-2.5 text-xs text-warn-ink"
            >
              <AlertCircle
                className="h-4 w-4 shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <span>{errorMessage}</span>
            </div>
          )}

          {successMessage && (
            <div
              role="status"
              aria-live="polite"
              className="flex items-start gap-2 rounded-xl border border-line bg-sage-soft px-3.5 py-2.5 text-xs text-sage"
            >
              <CheckCircle2
                className="h-4 w-4 shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <span>{successMessage}</span>
            </div>
          )}

          <p className="text-[11px] text-ink-muted leading-relaxed">
            Duplicate filenames inside the same folder are automatically
            numbered (for example, <code>image (1).png</code>) so no screenshot
            is overwritten. Nothing is uploaded to any server.
          </p>
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-line bg-canvas/60 px-5 py-3.5">
          <span className="text-xs font-mono text-ink-muted">
            {targetRecords.length > 0
              ? `Est. ~${formatFileSize(estimatedBytes)}`
              : ""}
          </span>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              disabled={isExporting}
              onClick={onClose}
              className="min-h-[40px] rounded-lg border border-control bg-surface px-4 py-2 text-sm font-medium text-ink hover:bg-subtle hover:border-control-hover disabled:opacity-50 transition-colors cursor-pointer"
            >
              Close
            </button>

            <button
              type="button"
              id="confirm-export-zip-button"
              disabled={isExporting || targetRecords.length === 0}
              onClick={() => void handleExport()}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-brand px-4 py-2 text-sm font-medium text-white shadow-[0_1px_2px_rgba(28,32,38,0.08)] hover:bg-brand-hover disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              {isExporting ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Download className="h-4 w-4" aria-hidden="true" />
              )}
              <span>
                {isExporting
                  ? "Creating ZIP…"
                  : `Download ZIP (${targetRecords.length})`}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function ExportZipDialog({
  isOpen,
  initialScope = "all",
  screenshots,
  categories,
  customCategories,
  selectedIds,
  onClose,
}: ExportZipDialogProps) {
  if (!isOpen) return null;

  return (
    <ExportZipDialogInner
      key={`${initialScope}-${selectedIds.size}`}
      initialScope={initialScope}
      screenshots={screenshots}
      categories={categories}
      customCategories={customCategories}
      selectedIds={selectedIds}
      onClose={onClose}
    />
  );
}
