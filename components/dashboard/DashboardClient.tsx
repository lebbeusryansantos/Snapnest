"use client";

import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import {
  AlertCircle,
  ChevronDown,
  ChevronUp,
  Plus,
  RefreshCw,
} from "lucide-react";
import { AIOrganizerBar } from "@/components/ai/AIOrganizerBar";
import { CategoryCard } from "@/components/dashboard/CategoryCard";
import { Header } from "@/components/dashboard/Header";
import { ExportZipDialog } from "@/components/export/ExportZipDialog";
import { AddCategoryModal } from "@/components/gallery/AddCategoryModal";
import {
  DeleteConfirmDialog,
  type DeleteTarget,
} from "@/components/gallery/DeleteConfirmDialog";
import { ScreenshotGrid } from "@/components/gallery/ScreenshotGrid";
import { ScreenshotPreview } from "@/components/gallery/ScreenshotPreview";
import {
  CATEGORY_ACCENT_STYLES,
  CategoryIcon,
} from "@/components/ui/CategoryIcon";
import { SelectedFileList } from "@/components/upload/SelectedFileList";
import { UploadDropzone } from "@/components/upload/UploadDropzone";
import { useAIClassification } from "@/hooks/useAIClassification";
import { useScreenshotLibrary } from "@/hooks/useScreenshotLibrary";
import {
  getCategoryLabel,
  UNCATEGORIZED_CATEGORY,
  type GalleryCategoryFilter,
} from "@/lib/categories";
import type { ZipExportScope } from "@/lib/export/zip-export";
import { formatFileSize, validateSelectedFiles } from "@/lib/file-validation";
import {
  DEFAULT_GALLERY_QUERY,
  filterAndSortScreenshots,
  loadGalleryDensity,
  loadGalleryViewMode,
  saveGalleryDensity,
  saveGalleryViewMode,
  subscribeGalleryPrefs,
  type GalleryDensity,
  type GalleryQueryState,
  type GallerySortOption,
  type GallerySourceFilter,
  type GalleryViewMode,
} from "@/lib/gallery-filter";
import type { SaveBatchSummary, ScreenshotRecord } from "@/types/screenshot";
import type {
  CategoryPreviewItem,
  RejectedUploadFile,
  SelectedUploadFile,
} from "@/types/upload";

type AddCategoryIntent =
  | { kind: "standalone" }
  | { kind: "single"; screenshotId: string }
  | { kind: "bulk" };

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
    countsByCategory,
    totalCount,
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
    addCustomCategory,
    removeCustomCategory,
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
  const density = useSyncExternalStore<GalleryDensity>(
    subscribeGalleryPrefs,
    loadGalleryDensity,
    () => "medium"
  );
  const viewMode = useSyncExternalStore<GalleryViewMode>(
    subscribeGalleryPrefs,
    loadGalleryViewMode,
    () => "grid"
  );
  const [showAllCollections, setShowAllCollections] = useState(false);

  const [selectionMode, setSelectionMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set());
  const [isBulkBusy, setIsBulkBusy] = useState(false);
  const [bulkFeedback, setBulkFeedback] = useState<string | null>(null);

  const [addCategoryIntent, setAddCategoryIntent] =
    useState<AddCategoryIntent | null>(null);

  const [exportDialogOpen, setExportDialogOpen] = useState(false);
  const [exportInitialScope, setExportInitialScope] =
    useState<ZipExportScope>("all");

  const [previewTargetId, setPreviewTargetId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<DeleteTarget | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [storageEstimate, setStorageEstimate] = useState<{
    usage: number;
    quota: number;
  } | null>(null);

  // Measure browser-reported storage estimate when available (non-blocking).
  useEffect(() => {
    let cancelled = false;
    async function measureStorage() {
      try {
        if (
          typeof navigator === "undefined" ||
          !navigator.storage ||
          typeof navigator.storage.estimate !== "function"
        ) {
          return;
        }
        const estimate = await navigator.storage.estimate();
        if (
          !cancelled &&
          typeof estimate.usage === "number" &&
          typeof estimate.quota === "number" &&
          estimate.quota > 0
        ) {
          setStorageEstimate({
            usage: estimate.usage,
            quota: estimate.quota,
          });
        }
      } catch {
        // Ignore browsers that restrict StorageManager.estimate().
      }
    }
    void measureStorage();
    return () => {
      cancelled = true;
    };
  }, [totalCount]);

  // Handle navigation actions dispatched by Sidebar / Tablet nav.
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
        setShowAllCollections(true);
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
      } else if (hash === "#collections-section") {
        setShowAllCollections(true);
        collectionsSectionRef.current?.scrollIntoView({
          behavior: "smooth",
          block: "start",
        });
      } else if (hash === "#export-zip") {
        setExportInitialScope("all");
        setExportDialogOpen(true);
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

  const validCategoryIds = useMemo(
    () => new Set(allCategories.map((c) => c.id)),
    [allCategories]
  );

  const filteredScreenshots = useMemo(
    () =>
      filterAndSortScreenshots(
        screenshots,
        galleryQuery,
        customCategories,
        validCategoryIds
      ),
    [screenshots, galleryQuery, customCategories, validCategoryIds]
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

  const allCollectionCards: Array<
    CategoryPreviewItem & { filterId: GalleryCategoryFilter }
  > = useMemo(() => {
    const items: Array<
      CategoryPreviewItem & { filterId: GalleryCategoryFilter }
    > = allCategories.map((category) => ({
      id: category.id,
      filterId: category.id,
      name: category.name,
      description: category.description,
      count: countsByCategory[category.id] ?? 0,
      accent: category.accent,
      iconName: category.iconName,
      isCustom: category.isCustom,
    }));

    items.push({
      id: "uncategorized",
      filterId: UNCATEGORIZED_CATEGORY.filterId,
      name: UNCATEGORIZED_CATEGORY.name,
      description: UNCATEGORIZED_CATEGORY.description,
      count: uncategorizedCount,
      accent: UNCATEGORIZED_CATEGORY.accent,
      iconName: UNCATEGORIZED_CATEGORY.iconName,
    });

    return items;
  }, [allCategories, countsByCategory, uncategorizedCount]);

  // Compact rail shows active filter, populated categories (largest first), and custom categories.
  const railCategories = useMemo(
    () =>
      allCategories
        .filter(
          (category) =>
            (countsByCategory[category.id] ?? 0) > 0 ||
            category.isCustom ||
            galleryQuery.categoryFilter === category.id
        )
        .sort((a, b) => {
          if (galleryQuery.categoryFilter === a.id) return -1;
          if (galleryQuery.categoryFilter === b.id) return 1;
          const countDiff =
            (countsByCategory[b.id] ?? 0) - (countsByCategory[a.id] ?? 0);
          if (countDiff !== 0) return countDiff;
          return a.name.localeCompare(b.name);
        }),
    [allCategories, countsByCategory, galleryQuery.categoryFilter]
  );

  const builtInCategories = useMemo(
    () => allCategories.filter((c) => !c.isCustom),
    [allCategories]
  );
  const customCategoryDefs = useMemo(
    () => allCategories.filter((c) => c.isCustom),
    [allCategories]
  );

  const handleDensityChange = useCallback((next: GalleryDensity) => {
    saveGalleryDensity(next);
  }, []);

  const handleViewModeChange = useCallback((next: GalleryViewMode) => {
    saveGalleryViewMode(next);
  }, []);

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
        const label = getCategoryLabel(categoryId, customCategories);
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
    [validSelectedIds, isBulkBusy, setManualCategoryBulk, customCategories]
  );

  const handleCreateCustomCategory = useCallback(
    async (name: string) => {
      const created = await addCustomCategory(name);
      const intent = addCategoryIntent;

      if (intent?.kind === "single") {
        await setManualCategory(intent.screenshotId, created.id);
        setBulkFeedback(
          `Created "${created.name}" and assigned it to your screenshot (manually reviewed).`
        );
      } else if (intent?.kind === "bulk" && validSelectedIds.size > 0) {
        const ids = Array.from(validSelectedIds);
        const updated = await setManualCategoryBulk(ids, created.id);
        setBulkFeedback(
          `Created "${created.name}" and moved ${updated.length} ${
            updated.length === 1 ? "screenshot" : "screenshots"
          } into it.`
        );
        setSelectedIds(new Set());
      } else {
        setBulkFeedback(`Created custom category "${created.name}".`);
      }
    },
    [
      addCustomCategory,
      addCategoryIntent,
      setManualCategory,
      setManualCategoryBulk,
      validSelectedIds,
    ]
  );

  const handleDeleteCustomCategory = useCallback(
    async (categoryId: string, reassignToCategoryId?: string | null) => {
      await removeCustomCategory(
        categoryId,
        reassignToCategoryId !== undefined
          ? { reassignToCategoryId }
          : undefined
      );
      setGalleryQuery((prev) =>
        prev.categoryFilter === categoryId
          ? { ...prev, categoryFilter: "all" }
          : prev
      );
    },
    [removeCustomCategory]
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

  const addCategoryContextLabel = useMemo(() => {
    if (!addCategoryIntent) return null;
    if (addCategoryIntent.kind === "single") {
      const target = screenshots.find(
        (s) => s.id === addCategoryIntent.screenshotId
      );
      return target
        ? `Will be applied to "${target.name}" immediately.`
        : null;
    }
    if (addCategoryIntent.kind === "bulk" && validSelectedIds.size > 0) {
      return `Will be applied to all ${validSelectedIds.size} selected screenshots.`;
    }
    return null;
  }, [addCategoryIntent, screenshots, validSelectedIds.size]);

  return (
    <div className="space-y-3">
      {/* Compact gallery-first header with inline stats strip */}
      <Header
        totalCount={totalCount}
        populatedCategoryCount={populatedCategoryCount}
        totalCategoryCount={allCategories.length}
        customCategoryCount={customCategories.length}
        uncategorizedCount={uncategorizedCount}
        uploadSessionCount={uploadSessions.length}
        storageUsageLabel={
          storageEstimate ? formatFileSize(storageEstimate.usage) : null
        }
        onUploadClick={handleTriggerUpload}
        onExportClick={() => handleOpenExportDialog("all")}
        onUncategorizedClick={() => {
          setGalleryQuery((prev) => ({
            ...prev,
            categoryFilter: "uncategorized",
          }));
          gallerySectionRef.current?.scrollIntoView({
            behavior: "smooth",
            block: "start",
          });
        }}
      />

      {/* Storage or manual-action error banner */}
      {(storageError || actionError) && (
        <div
          id="storage-error-banner"
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-warn-border bg-warn-soft px-4 py-3 text-sm text-warn-ink"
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

      {/* Compact AI organizer + compact upload strip */}
      <div className="space-y-2">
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

        <section
          ref={uploadSectionRef}
          aria-label="Upload screenshots"
          className="space-y-2.5"
        >
          <UploadDropzone
            inputRef={fileInputRef}
            onFilesAdded={handleFilesAdded}
            selectedCount={selectedFiles.length}
            compact={totalCount > 0}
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
      </div>

      {/* Primary Gallery Workspace: unified Collections rail + Toolbar + Screenshot Grid */}
      <section
        ref={gallerySectionRef}
        id="screenshot-gallery"
        aria-labelledby="recent-uploads-heading"
        className="scroll-mt-20 pt-2 border-t border-line space-y-3"
      >
        <span id="uncategorized" className="sr-only" aria-hidden="true" />
        <h2 id="recent-uploads-heading" className="sr-only">
          Screenshot Library
        </h2>

        {/* Compact single-row Collections / Category navigation rail */}
        <section
          ref={collectionsSectionRef}
          id="collections-section"
          aria-label="Browse by category"
          className="scroll-mt-20 space-y-2"
        >
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            {/* Scrollable quick-filter rail: stays 1 compact row even when all 13+ categories have items */}
            <div className="flex items-center gap-1.5 min-w-0 flex-1 overflow-x-auto rail-scroll py-0.5">
              <label htmlFor="gallery-category-select" className="sr-only">
                Jump to any category
              </label>
              <select
                id="gallery-category-select"
                value={galleryQuery.categoryFilter}
                onChange={(event) =>
                  handleCategoryChange(
                    event.target.value as GalleryCategoryFilter
                  )
                }
                className="min-h-[36px] shrink-0 rounded-lg border border-control bg-surface px-2.5 py-1 text-xs font-medium text-ink hover:border-control-hover focus:border-brand transition-colors cursor-pointer"
              >
                <option value="all">All categories ({totalCount})</option>
                <option value="uncategorized">
                  Uncategorized ({uncategorizedCount})
                </option>
                <optgroup label="Built-in Categories">
                  {builtInCategories.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name} ({countsByCategory[category.id] ?? 0})
                    </option>
                  ))}
                </optgroup>
                {customCategoryDefs.length > 0 && (
                  <optgroup label="Custom Categories">
                    {customCategoryDefs.map((category) => (
                      <option key={category.id} value={category.id}>
                        {category.name} ({countsByCategory[category.id] ?? 0})
                      </option>
                    ))}
                  </optgroup>
                )}
              </select>

              <div
                role="group"
                aria-label="Quick category filters"
                className="flex items-center gap-1.5 shrink-0"
              >
                <button
                  type="button"
                  aria-pressed={galleryQuery.categoryFilter === "all"}
                  onClick={() => handleCategoryChange("all")}
                  className={`inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                    galleryQuery.categoryFilter === "all"
                      ? "border-brand bg-brand-soft text-brand"
                      : "border-control/70 bg-surface text-ink-secondary hover:bg-subtle hover:text-ink hover:border-control"
                  }`}
                >
                  <span>All</span>
                  <span className="font-mono text-[11px] tabular-nums opacity-85">
                    {totalCount}
                  </span>
                </button>

                <button
                  type="button"
                  aria-pressed={galleryQuery.categoryFilter === "uncategorized"}
                  onClick={() => handleSelectCollectionCard("uncategorized")}
                  className={`inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                    galleryQuery.categoryFilter === "uncategorized"
                      ? "border-brand bg-brand-soft text-brand"
                      : "border-control/70 bg-surface text-ink-secondary hover:bg-subtle hover:text-ink hover:border-control"
                  }`}
                >
                  <span>Uncategorized</span>
                  <span className="font-mono text-[11px] tabular-nums opacity-85">
                    {uncategorizedCount}
                  </span>
                </button>

                {railCategories.map((category) => {
                  const isActive = galleryQuery.categoryFilter === category.id;
                  const count = countsByCategory[category.id] ?? 0;
                  const accent = CATEGORY_ACCENT_STYLES[category.accent];
                  return (
                    <button
                      key={category.id}
                      type="button"
                      aria-pressed={isActive}
                      onClick={() => handleSelectCollectionCard(category.id)}
                      className={`inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                        isActive
                          ? "border-brand bg-brand-soft text-brand"
                          : "border-control/70 bg-surface text-ink-secondary hover:bg-subtle hover:text-ink hover:border-control"
                      }`}
                    >
                      <span
                        className={`inline-flex items-center ${accent.iconText}`}
                        aria-hidden="true"
                      >
                        <CategoryIcon
                          iconName={category.iconName}
                          className="h-3.5 w-3.5"
                        />
                      </span>
                      <span>{category.name}</span>
                      <span className="font-mono text-[11px] tabular-nums opacity-85">
                        {count}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Pinned Add custom category + Expand all categories grid toggle */}
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                id="collections-add-category-button"
                onClick={() => setAddCategoryIntent({ kind: "standalone" })}
                className="inline-flex min-h-[36px] flex-1 sm:flex-none items-center justify-center gap-1 rounded-lg border border-dashed border-control bg-canvas px-2.5 py-1 text-xs font-medium text-ink hover:bg-subtle hover:border-brand transition-colors cursor-pointer whitespace-nowrap"
              >
                <Plus className="h-3.5 w-3.5 text-brand" aria-hidden="true" />
                <span>
                  {customCategories.length > 0
                    ? `Custom (${customCategories.length})`
                    : "Add category"}
                </span>
              </button>

              <button
                type="button"
                id="toggle-all-collections-button"
                aria-expanded={showAllCollections}
                aria-controls="collections-directory-grid"
                onClick={() => setShowAllCollections((prev) => !prev)}
                className="inline-flex min-h-[36px] flex-1 sm:flex-none items-center justify-center gap-1 rounded-lg border border-control bg-surface px-2.5 py-1 text-xs font-medium text-ink-secondary hover:bg-subtle hover:text-ink hover:border-control-hover transition-colors cursor-pointer whitespace-nowrap"
              >
                {showAllCollections ? (
                  <>
                    <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Hide grid</span>
                  </>
                ) : (
                  <>
                    <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>All {allCollectionCards.length}</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Expandable full categories directory grid */}
          {showAllCollections && (
            <div
              id="collections-directory-grid"
              className="grid grid-cols-1 gap-2 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 pt-1"
            >
              {allCollectionCards.map((category) => (
                <CategoryCard
                  key={category.id}
                  category={category}
                  compact
                  isSelected={galleryQuery.categoryFilter === category.filterId}
                  onSelect={() => handleSelectCollectionCard(category.filterId)}
                />
              ))}
            </div>
          )}
        </section>

        <ScreenshotGrid
          totalCount={totalCount}
          filteredScreenshots={filteredScreenshots}
          categories={allCategories}
          customCategories={customCategories}
          uploadSessions={uploadSessions}
          query={galleryQuery}
          density={density}
          viewMode={viewMode}
          stagedCount={selectedFiles.length}
          isLoading={isLoading}
          isAiBusy={isClassifying}
          isBulkBusy={isBulkBusy}
          selectionMode={selectionMode}
          selectedIds={validSelectedIds}
          bulkFeedback={bulkFeedback}
          onDismissBulkFeedback={() => setBulkFeedback(null)}
          onDensityChange={handleDensityChange}
          onViewModeChange={handleViewModeChange}
          onToggleSelectionMode={handleToggleSelectionMode}
          onToggleSelect={handleToggleSelect}
          onSelectAllFiltered={handleSelectAllFiltered}
          onClearSelection={handleClearSelection}
          onExitSelectionMode={handleExitSelectionMode}
          onBulkMove={(catId) => void handleBulkMove(catId)}
          onRequestAddCategory={(intent) => setAddCategoryIntent(intent)}
          onBulkExport={() => handleOpenExportDialog("selected")}
          onBulkDelete={handleRequestBulkDelete}
          onOpenExport={() =>
            handleOpenExportDialog(defaultToolbarExportScope)
          }
          onSearchChange={handleSearchChange}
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
        onRequestAddCategory={(screenshotId) =>
          setAddCategoryIntent({ kind: "single", screenshotId })
        }
        onReclassifySingle={(record, options) =>
          void reclassifySingle(record, options)
        }
      />

      {/* Custom category creation & management modal */}
      <AddCategoryModal
        isOpen={addCategoryIntent !== null}
        customCategories={customCategories}
        allCategories={allCategories}
        countsByCategory={countsByCategory}
        contextLabel={addCategoryContextLabel}
        onClose={() => setAddCategoryIntent(null)}
        onCreateCategory={handleCreateCustomCategory}
        onDeleteCategory={handleDeleteCustomCategory}
      />

      {/* Export ZIP modal */}
      <ExportZipDialog
        isOpen={exportDialogOpen}
        initialScope={exportInitialScope}
        screenshots={screenshots}
        categories={allCategories}
        customCategories={customCategories}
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
