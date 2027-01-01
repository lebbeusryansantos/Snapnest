"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AlertCircle, RefreshCw } from "lucide-react";
import { AIOrganizerBar } from "@/components/ai/AIOrganizerBar";
import { CategoryCard } from "@/components/dashboard/CategoryCard";
import { Header } from "@/components/dashboard/Header";
import { StatCard } from "@/components/dashboard/StatCard";
import { ExportZipDialog } from "@/components/export/ExportZipDialog";
import {
  DeleteConfirmDialog,
  type DeleteTarget,
} from "@/components/gallery/DeleteConfirmDialog";
import { ScreenshotGrid } from "@/components/gallery/ScreenshotGrid";
import { ScreenshotPreview } from "@/components/gallery/ScreenshotPreview";
import { SelectedFileList } from "@/components/upload/SelectedFileList";
import { UploadDropzone } from "@/components/upload/UploadDropzone";
import { useAIClassification } from "@/hooks/useAIClassification";
import { useScreenshotLibrary } from "@/hooks/useScreenshotLibrary";
import {
  CATEGORY_IDS,
  getCategoryLabel,
  SCREENSHOT_CATEGORIES,
  UNCATEGORIZED_CATEGORY,
  type GalleryCategoryFilter,
} from "@/lib/categories";
import type { ZipExportScope } from "@/lib/export/zip-export";
import { validateSelectedFiles } from "@/lib/file-validation";
import {
  DEFAULT_GALLERY_QUERY,
  filterAndSortScreenshots,
  type GalleryQueryState,
  type GallerySortOption,
  type GallerySourceFilter,
} from "@/lib/gallery-filter";
import type { SaveBatchSummary, ScreenshotRecord } from "@/types/screenshot";
import type {
  CategoryPreviewItem,
  OverviewStatItem,
  RejectedUploadFile,
  SelectedUploadFile,
} from "@/types/upload";

export function DashboardClient() {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const uploadSectionRef = useRef<HTMLElement | null>(null);
  const gallerySectionRef = useRef<HTMLElement | null>(null);
  const collectionsSectionRef = useRef<HTMLElement | null>(null);

  const {
    screenshots,
    customCategories,
    allCategories,
    uploadSessions,
    totalCount,
    chatCount,
    gamingCount,
    uncategorizedCount,
    populatedCategoryCount,
    eligibleForAiCount,
    reclassifiableAiCount,
    outdatedAiCount,
    manuallyReviewedCount,
    failedAiCount,
    savedFileKeys,
    isLoading,
    storageError,
    isSaving,
    saveProgress,
    reloadLibrary,
    applyRecordUpdate,
    saveSelectedFiles,
    setManualCategory,
    setManualCategoryBulk,
    deleteScreenshotById,
    deleteScreenshotsByIds,
  } = useScreenshotLibrary();

  const {
    modelStatus,
    isClassifying,
    batchProgress,
    batchSummary,
    aiError,
    autoClassifyOnUpload,
    setAutoClassifyOnUpload,
    organizeEligible,
    reclassifyEligibleAI,
    retryFailed,
    classifyNewlySaved,
    reclassifySingle,
    cancelClassification,
    dismissSummary,
    dismissError,
  } = useAIClassification({ onRecordUpdated: applyRecordUpdate });

  const [selectedFiles, setSelectedFiles] = useState<SelectedUploadFile[]>([]);
  const [rejectedFiles, setRejectedFiles] = useState<RejectedUploadFile[]>([]);
  const [savedDuplicateCount, setSavedDuplicateCount] = useState(0);
  const [batchDuplicateCount, setBatchDuplicateCount] = useState(0);
  const [saveSummary, setSaveSummary] = useState<SaveBatchSummary | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const [galleryQuery, setGalleryQuery] = useState<GalleryQueryState>(
    DEFAULT_GALLERY_QUERY
  );
  const [selectionMode, setSelectionMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set());
  const [isBulkBusy, setIsBulkBusy] = useState(false);
  const [bulkFeedback, setBulkFeedback] = useState<string | null>(null);

  const [exportDialogOpen, setExportDialogOpen] = useState(false);
  const [exportInitialScope, setExportInitialScope] =
    useState<ZipExportScope>("all");

  const [previewTargetId, setPreviewTargetId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<DeleteTarget | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  // Handle navigation actions dispatched by Sidebar / Tablet nav (works even on repeated clicks).
  useEffect(() => {
    function handleNavigateEvent(event: Event) {
      const detail = (event as CustomEvent<{ target?: string }>).detail;
      const target = detail?.target;
      if (!target) return;

      if (target === "overview") {
        window.scrollTo({ top: 0, behavior: "smooth" });
      } else if (target === "all-screenshots") {
        setGalleryQuery((prev) => ({
          ...prev,
          categoryFilter: "all",
          sessionFilter: "all",
        }));
        gallerySectionRef.current?.scrollIntoView({
          behavior: "smooth",
          block: "start",
        });
      } else if (target === "categories") {
        collectionsSectionRef.current?.scrollIntoView({
          behavior: "smooth",
          block: "start",
        });
      } else if (target === "uncategorized") {
        setGalleryQuery((prev) => ({
          ...prev,
          categoryFilter: "uncategorized",
        }));
        gallerySectionRef.current?.scrollIntoView({
          behavior: "smooth",
          block: "start",
        });
      } else if (target === "export-zip") {
        setExportInitialScope("all");
        setExportDialogOpen(true);
      }
    }

    function syncFromHash() {
      const hash = window.location.hash;
      if (hash === "#uncategorized") {
        setGalleryQuery((prev) => ({
          ...prev,
          categoryFilter: "uncategorized",
        }));
        gallerySectionRef.current?.scrollIntoView({
          behavior: "smooth",
          block: "start",
        });
      } else if (hash === "#screenshot-gallery") {
        setGalleryQuery((prev) =>
          prev.categoryFilter === "uncategorized"
            ? { ...prev, categoryFilter: "all" }
            : prev
        );
      }
    }

    syncFromHash();
    window.addEventListener("snapnest:navigate", handleNavigateEvent);
    window.addEventListener("hashchange", syncFromHash);
    return () => {
      window.removeEventListener("snapnest:navigate", handleNavigateEvent);
      window.removeEventListener("hashchange", syncFromHash);
    };
  }, []);

  const filteredScreenshots = useMemo(
    () => filterAndSortScreenshots(screenshots, galleryQuery),
    [screenshots, galleryQuery]
  );

  // Keep selectedIds synced with still-existing screenshots.
  const validSelectedIds = useMemo(() => {
    if (selectedIds.size === 0) return selectedIds;
    const existingSet = new Set(screenshots.map((s) => s.id));
    let hasStale = false;
    for (const id of selectedIds) {
      if (!existingSet.has(id)) {
        hasStale = true;
        break;
      }
    }
    if (!hasStale) return selectedIds;
    const next = new Set<string>();
    for (const id of selectedIds) {
      if (existingSet.has(id)) next.add(id);
    }
    return next;
  }, [screenshots, selectedIds]);

  const activePreviewIndex = useMemo(() => {
    if (!previewTargetId) return -1;
    return filteredScreenshots.findIndex((item) => item.id === previewTargetId);
  }, [filteredScreenshots, previewTargetId]);

  const activePreviewScreenshot = useMemo(() => {
    if (!previewTargetId) return null;
    if (activePreviewIndex >= 0) {
      return filteredScreenshots[activePreviewIndex];
    }
    return screenshots.find((item) => item.id === previewTargetId) ?? null;
  }, [filteredScreenshots, activePreviewIndex, screenshots, previewTargetId]);

  const handlePreviewPrev = useMemo(() => {
    if (activePreviewIndex <= 0) return null;
    const prevRecord = filteredScreenshots[activePreviewIndex - 1];
    return prevRecord ? () => setPreviewTargetId(prevRecord.id) : null;
  }, [filteredScreenshots, activePreviewIndex]);

  const handlePreviewNext = useMemo(() => {
    if (
      activePreviewIndex < 0 ||
      activePreviewIndex >= filteredScreenshots.length - 1
    ) {
      return null;
    }
    const nextRecord = filteredScreenshots[activePreviewIndex + 1];
    return nextRecord ? () => setPreviewTargetId(nextRecord.id) : null;
  }, [filteredScreenshots, activePreviewIndex]);

  const stats: OverviewStatItem[] = useMemo(
    () => [
      {
        id: "total-screenshots",
        label: "Total Screenshots",
        value: totalCount,
        hint:
          totalCount === 0
            ? "No screenshots saved yet"
            : `${uploadSessions.length} ${
                uploadSessions.length === 1 ? "upload session" : "upload sessions"
              } · Local`,
        iconName: "screenshots",
      },
      {
        id: "categories",
        label: "Categories",
        value: populatedCategoryCount,
        hint: `of ${SCREENSHOT_CATEGORIES.length} active collections populated`,
        iconName: "categories",
      },
      {
        id: "uncategorized",
        label: "Uncategorized",
        value: uncategorizedCount,
        hint:
          totalCount === 0
            ? "Waiting for screenshots"
            : uncategorizedCount === 0
              ? "Everything is organized"
              : eligibleForAiCount > 0
                ? `${eligibleForAiCount} ready for AI organization`
                : "Uncertain or manually kept here",
        iconName: "uncategorized",
      },
    ],
    [
      totalCount,
      uploadSessions.length,
      populatedCategoryCount,
      uncategorizedCount,
      eligibleForAiCount,
    ]
  );

  const collections: Array<
    CategoryPreviewItem & { filterId: GalleryCategoryFilter }
  > = useMemo(
    () => [
      {
        id: CATEGORY_IDS.chat,
        filterId: CATEGORY_IDS.chat,
        name: "Chat Conversations",
        description: "Messages, DMs, and everyday chat threads.",
        count: chatCount,
        accent: "blue",
        iconName: "chat",
      },
      {
        id: CATEGORY_IDS.gaming,
        filterId: CATEGORY_IDS.gaming,
        name: "Gaming",
        description: "Match results, loadouts, and gameplay highlights.",
        count: gamingCount,
        accent: "sage",
        iconName: "gaming",
      },
      {
        id: "uncategorized",
        filterId: UNCATEGORIZED_CATEGORY.filterId,
        name: UNCATEGORIZED_CATEGORY.name,
        description: UNCATEGORIZED_CATEGORY.description,
        count: uncategorizedCount,
        accent: UNCATEGORIZED_CATEGORY.accent,
        iconName: UNCATEGORIZED_CATEGORY.iconName,
      },
    ],
    [chatCount, gamingCount, uncategorizedCount]
  );

  const handleTriggerUpload = useCallback(() => {
    uploadSectionRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "nearest",
    });
    fileInputRef.current?.click();
  }, []);

  const handleOpenExportDialog = useCallback((scope: ZipExportScope) => {
    setExportInitialScope(scope);
    setExportDialogOpen(true);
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
    setActionError(null);

    const { summary, remainingFailedFiles, newlySavedRecords } =
      await saveSelectedFiles(selectedFiles);

    setSelectedFiles(remainingFailedFiles);
    setSaveSummary(summary);

    // Original image save is always independent of AI availability.
    // Only auto-classify if the user explicitly opted in AND the model is already loaded.
    if (newlySavedRecords.length > 0) {
      void classifyNewlySaved(newlySavedRecords);
    }
  }, [selectedFiles, isSaving, saveSelectedFiles, classifyNewlySaved]);

  const handleSelectCollectionCard = useCallback(
    (filterId: GalleryCategoryFilter) => {
      setGalleryQuery((prev) => ({
        ...prev,
        categoryFilter: prev.categoryFilter === filterId ? "all" : filterId,
      }));
      gallerySectionRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    },
    []
  );

  const handleSearchChange = useCallback((searchQuery: string) => {
    setGalleryQuery((prev) => ({ ...prev, searchQuery }));
  }, []);

  const handleCategoryChange = useCallback(
    (categoryFilter: GalleryCategoryFilter) => {
      setGalleryQuery((prev) => ({ ...prev, categoryFilter }));
    },
    []
  );

  const handleSourceChange = useCallback(
    (sourceFilter: GallerySourceFilter) => {
      setGalleryQuery((prev) => ({ ...prev, sourceFilter }));
    },
    []
  );

  const handleSessionChange = useCallback((sessionFilter: string) => {
    setGalleryQuery((prev) => ({ ...prev, sessionFilter }));
  }, []);

  const handleSortChange = useCallback((sortBy: GallerySortOption) => {
    setGalleryQuery((prev) => ({ ...prev, sortBy }));
  }, []);

  const handleResetFilters = useCallback(() => {
    setGalleryQuery((prev) => ({
      ...DEFAULT_GALLERY_QUERY,
      sortBy: prev.sortBy,
    }));
  }, []);

  // Bulk selection controls
  const handleToggleSelectionMode = useCallback(() => {
    setSelectionMode((prev) => {
      if (prev) {
        setSelectedIds(new Set());
      }
      return !prev;
    });
  }, []);

  const handleToggleSelect = useCallback((screenshotId: string) => {
    setSelectionMode(true);
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(screenshotId)) {
        next.delete(screenshotId);
      } else {
        next.add(screenshotId);
      }
      return next;
    });
  }, []);

  const handleSelectAllFiltered = useCallback(() => {
    setSelectionMode(true);
    setSelectedIds(new Set(filteredScreenshots.map((item) => item.id)));
  }, [filteredScreenshots]);

  const handleClearSelection = useCallback(() => {
    setSelectedIds(new Set());
  }, []);

  const handleExitSelectionMode = useCallback(() => {
    setSelectionMode(false);
    setSelectedIds(new Set());
  }, []);

  const handleManualCategoryChange = useCallback(
    async (screenshotId: string, categoryId: string | null) => {
      setActionError(null);
      try {
        await setManualCategory(screenshotId, categoryId);
      } catch (error) {
        setActionError(
          error instanceof Error
            ? error.message
            : "Could not save your manual category change."
        );
      }
    },
    [setManualCategory]
  );

  const handleBulkMove = useCallback(
    async (categoryId: string | null) => {
      const ids = Array.from(validSelectedIds);
      if (ids.length === 0 || isBulkBusy) return;

      setIsBulkBusy(true);
      setActionError(null);
      setBulkFeedback(null);

      try {
        const updated = await setManualCategoryBulk(ids, categoryId);
        const label = getCategoryLabel(categoryId);
        setBulkFeedback(
          `Moved ${updated.length} ${
            updated.length === 1 ? "screenshot" : "screenshots"
          } to ${label} (manually reviewed & protected from AI overwrites).`
        );
        setSelectedIds(new Set());
      } catch (error) {
        setActionError(
          error instanceof Error
            ? error.message
            : "Could not update the selected screenshots."
        );
      } finally {
        setIsBulkBusy(false);
      }
    },
    [validSelectedIds, isBulkBusy, setManualCategoryBulk]
  );

  const handleRequestSingleDelete = useCallback(
    (screenshot: ScreenshotRecord) => {
      setDeleteError(null);
      setDeleteTarget({ kind: "single", screenshot });
    },
    []
  );

  const handleRequestBulkDelete = useCallback(() => {
    const targets = screenshots.filter((s) => validSelectedIds.has(s.id));
    if (targets.length === 0) return;
    setDeleteError(null);
    setDeleteTarget({ kind: "bulk", screenshots: targets });
  }, [screenshots, validSelectedIds]);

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
      if (deleteTarget.kind === "single") {
        const deletedId = deleteTarget.screenshot.id;
        await deleteScreenshotById(deletedId);
        setDeleteTarget(null);
        setPreviewTargetId((currentId) =>
          currentId === deletedId ? null : currentId
        );
        setSelectedIds((prev) => {
          if (!prev.has(deletedId)) return prev;
          const next = new Set(prev);
          next.delete(deletedId);
          return next;
        });
      } else {
        const deletedIds = deleteTarget.screenshots.map((s) => s.id);
        const deletedSet = new Set(deletedIds);
        await deleteScreenshotsByIds(deletedIds);
        setDeleteTarget(null);
        setPreviewTargetId((currentId) =>
          currentId && deletedSet.has(currentId) ? null : currentId
        );
        setSelectedIds(new Set());
        setSelectionMode(false);
        setBulkFeedback(
          `Deleted ${deletedIds.length} ${
            deletedIds.length === 1 ? "screenshot" : "screenshots"
          } from local browser storage.`
        );
      }
    } catch (error) {
      setDeleteError(
        error instanceof Error
          ? error.message
          : "Could not delete the selected screenshot(s). Please try again."
      );
    } finally {
      setIsDeleting(false);
    }
  }, [deleteTarget, isDeleting, deleteScreenshotById, deleteScreenshotsByIds]);

  const defaultToolbarExportScope: ZipExportScope =
    validSelectedIds.size > 0
      ? "selected"
      : galleryQuery.categoryFilter === "all"
        ? "all"
        : galleryQuery.categoryFilter;

  return (
    <div className="space-y-8">
      <Header
        totalCount={totalCount}
        onUploadClick={handleTriggerUpload}
        onExportClick={() => handleOpenExportDialog("all")}
      />

      {/* Storage or manual-action error banner */}
      {(storageError || actionError) && (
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
            <p className="min-w-0">{storageError ?? actionError}</p>
          </div>
          <button
            type="button"
            onClick={() => {
              setActionError(null);
              void reloadLibrary();
            }}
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

      {/* Local AI organizer */}
      <AIOrganizerBar
        modelStatus={modelStatus}
        isClassifying={isClassifying}
        batchProgress={batchProgress}
        batchSummary={batchSummary}
        aiError={aiError}
        eligibleCount={eligibleForAiCount}
        reclassifiableAiCount={reclassifiableAiCount}
        outdatedAiCount={outdatedAiCount}
        manuallyReviewedCount={manuallyReviewedCount}
        failedCount={failedAiCount}
        totalCount={totalCount}
        autoClassifyOnUpload={autoClassifyOnUpload}
        onToggleAutoClassify={setAutoClassifyOnUpload}
        onOrganizeClick={() => void organizeEligible(screenshots)}
        onReclassifyAiClick={(onlyOutdated) =>
          void reclassifyEligibleAI(screenshots, { onlyOutdated })
        }
        onRetryFailedClick={() => void retryFailed(screenshots)}
        onCancelClick={cancelClassification}
        onDismissSummary={dismissSummary}
        onDismissError={dismissError}
      />

      {/* Functional collections (clickable filters) */}
      <section
        ref={collectionsSectionRef}
        id="collections-section"
        aria-labelledby="collections-heading"
        className="scroll-mt-20"
      >
        <div className="mb-3.5 flex flex-wrap items-baseline justify-between gap-2">
          <h2
            id="collections-heading"
            className="text-sm font-semibold text-ink"
          >
            Your Collections
          </h2>
          <p className="text-xs text-ink-muted">
            Click a collection to filter your screenshots below
          </p>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          {collections.map((category) => (
            <CategoryCard
              key={category.id}
              category={category}
              isSelected={galleryQuery.categoryFilter === category.filterId}
              onSelect={() => handleSelectCollectionCard(category.filterId)}
            />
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
            Each save creates a timestamped upload session in your local library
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

      {/* Saved screenshot gallery with sessions, search, bulk controls, filters & sorting */}
      <section
        ref={gallerySectionRef}
        id="screenshot-gallery"
        aria-labelledby="recent-uploads-heading"
        className="scroll-mt-20"
      >
        <span id="uncategorized" className="sr-only" aria-hidden="true" />
        <div className="mb-3.5 flex flex-wrap items-baseline justify-between gap-2">
          <h2
            id="recent-uploads-heading"
            className="text-sm font-semibold text-ink"
          >
            Screenshot Library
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
          totalCount={totalCount}
          filteredScreenshots={filteredScreenshots}
          uploadSessions={uploadSessions}
          query={galleryQuery}
          counts={{
            all: totalCount,
            chat: chatCount,
            gaming: gamingCount,
            uncategorized: uncategorizedCount,
          }}
          stagedCount={selectedFiles.length}
          isLoading={isLoading}
          isAiBusy={isClassifying}
          isBulkBusy={isBulkBusy}
          selectionMode={selectionMode}
          selectedIds={validSelectedIds}
          bulkFeedback={bulkFeedback}
          onDismissBulkFeedback={() => setBulkFeedback(null)}
          onToggleSelectionMode={handleToggleSelectionMode}
          onToggleSelect={handleToggleSelect}
          onSelectAllFiltered={handleSelectAllFiltered}
          onClearSelection={handleClearSelection}
          onExitSelectionMode={handleExitSelectionMode}
          onBulkMove={(catId) => void handleBulkMove(catId)}
          onBulkExport={() => handleOpenExportDialog("selected")}
          onBulkDelete={handleRequestBulkDelete}
          onOpenExport={() =>
            handleOpenExportDialog(defaultToolbarExportScope)
          }
          onSearchChange={handleSearchChange}
          onCategoryChange={handleCategoryChange}
          onSourceChange={handleSourceChange}
          onSessionChange={handleSessionChange}
          onSortChange={handleSortChange}
          onResetFilters={handleResetFilters}
          onUploadClick={handleTriggerUpload}
          onPreview={(record) => setPreviewTargetId(record.id)}
          onRequestDelete={handleRequestSingleDelete}
          onManualCategoryChange={(id, catId) =>
            void handleManualCategoryChange(id, catId)
          }
          onRetrySingle={(record) =>
            void reclassifySingle(record, { allowManualOverride: false })
          }
        />
      </section>

      {/* Full-resolution preview modal with filtered gallery browsing */}
      <ScreenshotPreview
        screenshot={activePreviewScreenshot}
        categories={allCategories}
        customCategories={customCategories}
        currentIndex={activePreviewIndex}
        totalInView={filteredScreenshots.length}
        isAiBusy={isClassifying}
        onClose={() => setPreviewTargetId(null)}
        onPrev={handlePreviewPrev}
        onNext={handlePreviewNext}
        onRequestDelete={handleRequestSingleDelete}
        onManualCategoryChange={(id, catId) =>
          void handleManualCategoryChange(id, catId)
        }
        onReclassifySingle={(record, options) =>
          void reclassifySingle(record, options)
        }
      />

      {/* Export ZIP modal */}
      <ExportZipDialog
        isOpen={exportDialogOpen}
        initialScope={exportInitialScope}
        screenshots={screenshots}
        selectedIds={validSelectedIds}
        onClose={() => setExportDialogOpen(false)}
      />

      {/* Delete confirmation modal (single & bulk) */}
      <DeleteConfirmDialog
        target={deleteTarget}
        isDeleting={isDeleting}
        errorMessage={deleteError}
        onCancel={handleCancelDelete}
        onConfirm={() => void handleConfirmDelete()}
      />
    </div>
  );
}
