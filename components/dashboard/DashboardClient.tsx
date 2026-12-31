"use client";

import React, { useCallback, useMemo, useRef, useState } from "react";
import { AlertCircle, RefreshCw } from "lucide-react";
import { CategoryCard } from "@/components/dashboard/CategoryCard";
import { Header } from "@/components/dashboard/Header";
import { StatCard } from "@/components/dashboard/StatCard";
import { DeleteConfirmDialog } from "@/components/gallery/DeleteConfirmDialog";
import { ScreenshotGrid } from "@/components/gallery/ScreenshotGrid";
import { ScreenshotPreview } from "@/components/gallery/ScreenshotPreview";
import { SelectedFileList } from "@/components/upload/SelectedFileList";
import { UploadDropzone } from "@/components/upload/UploadDropzone";
import { useScreenshotLibrary } from "@/hooks/useScreenshotLibrary";
import { validateSelectedFiles } from "@/lib/file-validation";
import type { SaveBatchSummary, ScreenshotRecord } from "@/types/screenshot";
import type {
  CategoryPreviewItem,
  OverviewStatItem,
  RejectedUploadFile,
  SelectedUploadFile,
} from "@/types/upload";

const PROPOSED_COLLECTION_COUNT = 3;

export function DashboardClient() {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const uploadSectionRef = useRef<HTMLElement | null>(null);

  const {
    screenshots,
    totalCount,
    uncategorizedCount,
    savedFileKeys,
    isLoading,
    storageError,
    isSaving,
    saveProgress,
    reloadLibrary,
    saveSelectedFiles,
    deleteScreenshotById,
  } = useScreenshotLibrary();

  const [selectedFiles, setSelectedFiles] = useState<SelectedUploadFile[]>([]);
  const [rejectedFiles, setRejectedFiles] = useState<RejectedUploadFile[]>([]);
  const [savedDuplicateCount, setSavedDuplicateCount] = useState(0);
  const [batchDuplicateCount, setBatchDuplicateCount] = useState(0);
  const [saveSummary, setSaveSummary] = useState<SaveBatchSummary | null>(null);

  const [previewTarget, setPreviewTarget] = useState<ScreenshotRecord | null>(
    null
  );
  const [deleteTarget, setDeleteTarget] = useState<ScreenshotRecord | null>(
    null
  );
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const stats: OverviewStatItem[] = useMemo(
    () => [
      {
        id: "total-screenshots",
        label: "Total Screenshots",
        value: totalCount,
        hint:
          totalCount === 0
            ? "No screenshots saved yet"
            : "Saved locally in this browser",
        iconName: "screenshots",
      },
      {
        id: "categories",
        label: "Categories",
        value: PROPOSED_COLLECTION_COUNT,
        hint: "Proposed collections · AI in Phase 03",
        iconName: "categories",
      },
      {
        id: "uncategorized",
        label: "Uncategorized",
        value: uncategorizedCount,
        hint:
          uncategorizedCount === 0
            ? "Waiting to be sorted"
            : "Ready for Phase 03 sorting",
        iconName: "uncategorized",
      },
    ],
    [totalCount, uncategorizedCount]
  );

  const collections: CategoryPreviewItem[] = useMemo(
    () => [
      {
        id: "chat-conversations",
        name: "Chat Conversations",
        description: "Messages, DMs, and everyday chat threads.",
        count: 0,
        accent: "blue",
        iconName: "chat",
        badgeLabel: "Preview",
      },
      {
        id: "gaming",
        name: "Gaming",
        description: "Match results, loadouts, and gameplay highlights.",
        count: 0,
        accent: "sage",
        iconName: "gaming",
        badgeLabel: "Preview",
      },
      {
        id: "uncategorized",
        name: "Uncategorized",
        description: "Saved screenshots not yet assigned to a category.",
        count: uncategorizedCount,
        accent: "slate",
        iconName: "uncategorized",
        badgeLabel: "Active",
      },
    ],
    [uncategorizedCount]
  );

  const handleTriggerUpload = useCallback(() => {
    uploadSectionRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "nearest",
    });
    fileInputRef.current?.click();
  }, []);

  const handleFilesAdded = useCallback(
    (incomingFiles: FileList | File[]) => {
      const result = validateSelectedFiles(
        incomingFiles,
        selectedFiles,
        savedFileKeys
      );

      if (result.accepted.length > 0) {
        setSelectedFiles((prev) => [...prev, ...result.accepted]);
      }
      setRejectedFiles(result.rejected);
      setSavedDuplicateCount(result.savedDuplicateCount);
      setBatchDuplicateCount(result.batchDuplicateCount);
      setSaveSummary(null);
    },
    [selectedFiles, savedFileKeys]
  );

  const handleRemoveFile = useCallback((id: string) => {
    setSelectedFiles((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const handleClearAll = useCallback(() => {
    setSelectedFiles([]);
    setRejectedFiles([]);
    setSavedDuplicateCount(0);
    setBatchDuplicateCount(0);
  }, []);

  const handleDismissAlerts = useCallback(() => {
    setRejectedFiles([]);
    setSavedDuplicateCount(0);
    setBatchDuplicateCount(0);
  }, []);

  const handleSaveFiles = useCallback(async () => {
    if (selectedFiles.length === 0 || isSaving) return;

    setRejectedFiles([]);
    setSavedDuplicateCount(0);
    setBatchDuplicateCount(0);
    setSaveSummary(null);

    const { summary, remainingFailedFiles } =
      await saveSelectedFiles(selectedFiles);

    setSelectedFiles(remainingFailedFiles);
    setSaveSummary(summary);
  }, [selectedFiles, isSaving, saveSelectedFiles]);

  const handleRequestDelete = useCallback((screenshot: ScreenshotRecord) => {
    setDeleteError(null);
    setDeleteTarget(screenshot);
  }, []);

  const handleCancelDelete = useCallback(() => {
    if (isDeleting) return;
    setDeleteTarget(null);
    setDeleteError(null);
  }, [isDeleting]);

  const handleConfirmDelete = useCallback(async () => {
    if (!deleteTarget || isDeleting) return;

    setIsDeleting(true);
    setDeleteError(null);

    try {
      const deletedId = deleteTarget.id;
      await deleteScreenshotById(deletedId);
      setDeleteTarget(null);
      setPreviewTarget((current) =>
        current && current.id === deletedId ? null : current
      );
    } catch (error) {
      setDeleteError(
        error instanceof Error
          ? error.message
          : "Could not delete this screenshot. Please try again."
      );
    } finally {
      setIsDeleting(false);
    }
  }, [deleteTarget, isDeleting, deleteScreenshotById]);

  return (
    <div className="space-y-8">
      <Header onUploadClick={handleTriggerUpload} />

      {/* Storage error banner if IndexedDB fails */}
      {storageError && (
        <div
          id="storage-error-banner"
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-warn-border bg-warn-soft px-4 py-3.5 text-sm text-warn-ink"
        >
          <div className="flex items-start gap-2.5 min-w-0">
            <AlertCircle
              className="h-4 w-4 shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <p className="min-w-0">{storageError}</p>
          </div>
          <button
            type="button"
            onClick={() => void reloadLibrary()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-warn-border bg-surface px-3 py-1.5 text-xs font-medium text-warn-ink hover:bg-warn-soft transition-colors cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Retry</span>
          </button>
        </div>
      )}

      {/* Overview statistics */}
      <section aria-labelledby="overview-stats-heading">
        <div className="mb-3.5 flex items-center justify-between gap-2">
          <h2
            id="overview-stats-heading"
            className="text-sm font-semibold text-ink"
          >
            Overview
          </h2>
          <span className="text-xs text-ink-muted">
            Local library · IndexedDB
          </span>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          {stats.map((stat) => (
            <StatCard key={stat.id} stat={stat} />
          ))}
        </div>
      </section>

      {/* Proposed category cards + live Uncategorized count */}
      <section aria-labelledby="collections-heading">
        <div className="mb-3.5 flex flex-wrap items-baseline justify-between gap-2">
          <h2
            id="collections-heading"
            className="text-sm font-semibold text-ink"
          >
            Your Collections
          </h2>
          <p className="text-xs text-ink-muted">
            Newly saved screenshots stay Uncategorized until AI sorting arrives
            in Phase 03
          </p>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          {collections.map((category) => (
            <CategoryCard key={category.id} category={category} />
          ))}
        </div>
      </section>

      {/* Upload interface */}
      <section
        ref={uploadSectionRef}
        aria-labelledby="upload-section-heading"
        className="space-y-4"
      >
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2
            id="upload-section-heading"
            className="text-sm font-semibold text-ink"
          >
            Upload Screenshots
          </h2>
          <p className="text-xs text-ink-muted">
            Select multiple images, then save them locally to your library
          </p>
        </div>

        <UploadDropzone
          inputRef={fileInputRef}
          onFilesAdded={handleFilesAdded}
          selectedCount={selectedFiles.length}
          disabled={isSaving}
        />

        <SelectedFileList
          files={selectedFiles}
          rejectedFiles={rejectedFiles}
          savedDuplicateCount={savedDuplicateCount}
          batchDuplicateCount={batchDuplicateCount}
          isSaving={isSaving}
          saveProgress={saveProgress}
          saveSummary={saveSummary}
          onRemoveFile={handleRemoveFile}
          onClearAll={handleClearAll}
          onSaveFiles={() => void handleSaveFiles()}
          onDismissAlerts={handleDismissAlerts}
          onDismissSummary={() => setSaveSummary(null)}
        />
      </section>

      {/* Recent uploads / saved screenshot gallery */}
      <section
        id="screenshot-gallery"
        aria-labelledby="recent-uploads-heading"
        className="scroll-mt-20"
      >
        <div className="mb-3.5 flex flex-wrap items-baseline justify-between gap-2">
          <h2
            id="recent-uploads-heading"
            className="text-sm font-semibold text-ink"
          >
            Recent Uploads
          </h2>
          <span className="text-xs text-ink-muted">
            {totalCount === 0
              ? "Saved screenshots"
              : `${totalCount} ${
                  totalCount === 1 ? "screenshot" : "screenshots"
                } stored locally`}
          </span>
        </div>

        <ScreenshotGrid
          screenshots={screenshots}
          stagedCount={selectedFiles.length}
          isLoading={isLoading}
          onUploadClick={handleTriggerUpload}
          onPreview={setPreviewTarget}
          onRequestDelete={handleRequestDelete}
        />
      </section>

      {/* Full-resolution preview modal */}
      <ScreenshotPreview
        screenshot={previewTarget}
        onClose={() => setPreviewTarget(null)}
        onRequestDelete={handleRequestDelete}
      />

      {/* Delete confirmation modal */}
      <DeleteConfirmDialog
        screenshot={deleteTarget}
        isDeleting={isDeleting}
        errorMessage={deleteError}
        onCancel={handleCancelDelete}
        onConfirm={() => void handleConfirmDelete()}
      />
    </div>
  );
}
