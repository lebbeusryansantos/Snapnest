import {
  getCategoryLabel,
  type GalleryCategoryFilter,
} from "@/lib/categories";
import { getFileExtension } from "@/lib/file-validation";
import {
  LEGACY_SESSION_FILTER_ID,
  type CustomCategoryRecord,
  type ScreenshotRecord,
  type UploadSessionSummary,
} from "@/types/screenshot";

export type GalleryDensity = "small" | "medium" | "large";
export type GalleryViewMode = "grid" | "list";

const DENSITY_STORAGE_KEY = "snapnest.gallery.density";
const VIEW_MODE_STORAGE_KEY = "snapnest.gallery.viewMode";
const PREFS_CHANGE_EVENT = "snapnest:gallery-prefs-changed";

export function subscribeGalleryPrefs(onStoreChange: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const handler = () => onStoreChange();
  window.addEventListener(PREFS_CHANGE_EVENT, handler);
  window.addEventListener("storage", handler);
  return () => {
    window.removeEventListener(PREFS_CHANGE_EVENT, handler);
    window.removeEventListener("storage", handler);
  };
}

export function isGalleryDensity(value: unknown): value is GalleryDensity {
  return value === "small" || value === "medium" || value === "large";
}

export function isGalleryViewMode(value: unknown): value is GalleryViewMode {
  return value === "grid" || value === "list";
}

export function loadGalleryDensity(): GalleryDensity {
  if (typeof window === "undefined") return "medium";
  try {
    const raw = window.localStorage.getItem(DENSITY_STORAGE_KEY);
    return isGalleryDensity(raw) ? raw : "medium";
  } catch {
    return "medium";
  }
}

export function saveGalleryDensity(density: GalleryDensity): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(DENSITY_STORAGE_KEY, density);
    window.dispatchEvent(new Event(PREFS_CHANGE_EVENT));
  } catch {
    // Ignore storage quota or private-mode restrictions on preference persistence.
  }
}

export function loadGalleryViewMode(): GalleryViewMode {
  if (typeof window === "undefined") return "grid";
  try {
    const raw = window.localStorage.getItem(VIEW_MODE_STORAGE_KEY);
    return isGalleryViewMode(raw) ? raw : "grid";
  } catch {
    return "grid";
  }
}

export function saveGalleryViewMode(mode: GalleryViewMode): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(VIEW_MODE_STORAGE_KEY, mode);
    window.dispatchEvent(new Event(PREFS_CHANGE_EVENT));
  } catch {
    // Ignore storage restrictions on preference persistence.
  }
}

export function deriveUploadSessions(
  screenshots: readonly ScreenshotRecord[]
): UploadSessionSummary[] {
  const sessionMap = new Map<string, UploadSessionSummary>();
  let legacyCount = 0;

  for (const item of screenshots) {
    if (!item.uploadSessionId) {
      legacyCount += 1;
      continue;
    }

    const existing = sessionMap.get(item.uploadSessionId);
    if (existing) {
      existing.count += 1;
      if (
        item.uploadSessionCreatedAt &&
        (!existing.createdAt || item.uploadSessionCreatedAt < existing.createdAt)
      ) {
        existing.createdAt = item.uploadSessionCreatedAt;
      }
    } else {
      sessionMap.set(item.uploadSessionId, {
        id: item.uploadSessionId,
        createdAt: item.uploadSessionCreatedAt ?? item.dateAdded,
        count: 1,
        isLegacy: false,
      });
    }
  }

  const sessions = Array.from(sessionMap.values()).sort(
    (a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0)
  );

  if (legacyCount > 0) {
    sessions.push({
      id: LEGACY_SESSION_FILTER_ID,
      createdAt: null,
      count: legacyCount,
      isLegacy: true,
    });
  }

  return sessions;
}

export type GallerySourceFilter = "all" | "ai" | "manual" | "pending" | "failed";

export type GallerySortOption =
  | "newest"
  | "oldest"
  | "name-asc"
  | "name-desc"
  | "size-desc"
  | "size-asc"
  | "category-asc"
  | "category-desc"
  | "format-asc"
  | "source"
  | "session-newest"
  | "session-oldest";

export interface GalleryQueryState {
  searchQuery: string;
  categoryFilter: GalleryCategoryFilter;
  sourceFilter: GallerySourceFilter;
  sessionFilter: string;
  sortBy: GallerySortOption;
}

export const DEFAULT_GALLERY_QUERY: GalleryQueryState = {
  searchQuery: "",
  categoryFilter: "all",
  sourceFilter: "all",
  sessionFilter: "all",
  sortBy: "newest",
};

export const SORT_OPTION_LABELS: Record<GallerySortOption, string> = {
  newest: "Newest imported",
  oldest: "Oldest imported",
  "name-asc": "Filename (A–Z)",
  "name-desc": "Filename (Z–A)",
  "size-desc": "Largest file first",
  "size-asc": "Smallest file first",
  "category-asc": "Category (A–Z)",
  "category-desc": "Category (Z–A)",
  "format-asc": "File format (A–Z)",
  source: "Classification source",
  "session-newest": "Upload session (newest)",
  "session-oldest": "Upload session (oldest)",
};

export const SOURCE_FILTER_LABELS: Record<GallerySourceFilter, string> = {
  all: "All statuses",
  ai: "AI classified",
  manual: "Manually reviewed",
  pending: "Pending AI",
  failed: "Failed AI",
};

export function hasActiveGalleryFilters(query: GalleryQueryState): boolean {
  return (
    query.searchQuery.trim().length > 0 ||
    query.categoryFilter !== "all" ||
    query.sourceFilter !== "all" ||
    query.sessionFilter !== "all"
  );
}

function getFormatKey(record: ScreenshotRecord): string {
  const ext = getFileExtension(record.name).replace(/^\./, "");
  if (ext) return ext;
  const mimePart = record.fileType.split("/")[1] ?? record.fileType;
  return mimePart.toLowerCase();
}

function getSourceRank(record: ScreenshotRecord): number {
  if (record.manuallyReviewed) return 0;
  if (record.classificationSource === "ai") return 1;
  if (record.classificationStatus === "failed") return 3;
  return 2; // pending / processing
}

function matchesSearchTokens(
  record: ScreenshotRecord,
  tokens: readonly string[],
  customCategories: readonly CustomCategoryRecord[]
): boolean {
  if (tokens.length === 0) return true;

  const categoryText = getCategoryLabel(
    record.categoryId,
    customCategories
  ).toLowerCase();
  const formatText = getFormatKey(record);
  const searchable = `${record.name.toLowerCase()} ${categoryText} ${record.fileType.toLowerCase()} ${formatText}`;

  return tokens.every((token) => searchable.includes(token));
}

function matchesCategoryFilter(
  record: ScreenshotRecord,
  categoryFilter: GalleryCategoryFilter,
  validCategoryIds: ReadonlySet<string> | null
): boolean {
  if (categoryFilter === "all") return true;
  if (categoryFilter === "uncategorized") {
    if (record.categoryId === null) return true;
    return validCategoryIds !== null && !validCategoryIds.has(record.categoryId);
  }
  return record.categoryId === categoryFilter;
}

function matchesSourceFilter(
  record: ScreenshotRecord,
  sourceFilter: GallerySourceFilter
): boolean {
  if (sourceFilter === "all") return true;
  if (sourceFilter === "manual") {
    return Boolean(record.manuallyReviewed);
  }
  if (sourceFilter === "ai") {
    return record.classificationSource === "ai" && !record.manuallyReviewed;
  }
  if (sourceFilter === "failed") {
    return record.classificationStatus === "failed";
  }
  if (sourceFilter === "pending") {
    return (
      !record.manuallyReviewed &&
      record.classificationStatus !== "failed" &&
      record.classificationStatus !== "processing" &&
      (record.classificationStatus === "pending" ||
        (record.categoryId === null && record.classificationSource === null))
    );
  }
  return true;
}

function matchesSessionFilter(
  record: ScreenshotRecord,
  sessionFilter: string
): boolean {
  if (sessionFilter === "all") return true;
  if (sessionFilter === LEGACY_SESSION_FILTER_ID) {
    return !record.uploadSessionId;
  }
  return record.uploadSessionId === sessionFilter;
}

const naturalCollator = new Intl.Collator(undefined, {
  numeric: true,
  sensitivity: "base",
});

export function filterAndSortScreenshots(
  screenshots: readonly ScreenshotRecord[],
  query: GalleryQueryState,
  customCategories: readonly CustomCategoryRecord[] = [],
  validCategoryIds: ReadonlySet<string> | null = null
): ScreenshotRecord[] {
  const normalizedSearch = query.searchQuery.trim().toLowerCase();
  const tokens = normalizedSearch
    ? normalizedSearch.split(/\s+/).filter(Boolean)
    : [];

  const filtered = screenshots.filter(
    (record) =>
      matchesCategoryFilter(record, query.categoryFilter, validCategoryIds) &&
      matchesSourceFilter(record, query.sourceFilter) &&
      matchesSessionFilter(record, query.sessionFilter) &&
      matchesSearchTokens(record, tokens, customCategories)
  );

  // Precompute category labels once per sort if sorting by category.
  const categoryLabelCache =
    query.sortBy === "category-asc" || query.sortBy === "category-desc"
      ? new Map<string, string>(
          filtered.map((item) => [
            item.id,
            getCategoryLabel(item.categoryId, customCategories),
          ])
        )
      : null;

  const sorted = [...filtered];
  sorted.sort((a, b) => {
    switch (query.sortBy) {
      case "oldest":
        return (
          a.dateAdded - b.dateAdded || naturalCollator.compare(a.name, b.name)
        );
      case "name-asc":
        return (
          naturalCollator.compare(a.name, b.name) || b.dateAdded - a.dateAdded
        );
      case "name-desc":
        return (
          naturalCollator.compare(b.name, a.name) || b.dateAdded - a.dateAdded
        );
      case "size-desc":
        return b.fileSize - a.fileSize || b.dateAdded - a.dateAdded;
      case "size-asc":
        return a.fileSize - b.fileSize || b.dateAdded - a.dateAdded;
      case "category-asc": {
        const labelA = categoryLabelCache?.get(a.id) ?? "";
        const labelB = categoryLabelCache?.get(b.id) ?? "";
        const cmp = naturalCollator.compare(labelA, labelB);
        return cmp !== 0 ? cmp : b.dateAdded - a.dateAdded;
      }
      case "category-desc": {
        const labelA = categoryLabelCache?.get(a.id) ?? "";
        const labelB = categoryLabelCache?.get(b.id) ?? "";
        const cmp = naturalCollator.compare(labelB, labelA);
        return cmp !== 0 ? cmp : b.dateAdded - a.dateAdded;
      }
      case "format-asc": {
        const cmp = naturalCollator.compare(getFormatKey(a), getFormatKey(b));
        return cmp !== 0 ? cmp : naturalCollator.compare(a.name, b.name);
      }
      case "source": {
        const diff = getSourceRank(a) - getSourceRank(b);
        return diff !== 0 ? diff : b.dateAdded - a.dateAdded;
      }
      case "session-newest": {
        const sessA = a.uploadSessionCreatedAt ?? -1;
        const sessB = b.uploadSessionCreatedAt ?? -1;
        if (sessB !== sessA) return sessB - sessA;
        return b.dateAdded - a.dateAdded;
      }
      case "session-oldest": {
        // Legacy records without session timestamps sort after timestamped sessions when ascending,
        // or chronologically by dateAdded when both are legacy.
        const sessA = a.uploadSessionCreatedAt ?? Number.MAX_SAFE_INTEGER;
        const sessB = b.uploadSessionCreatedAt ?? Number.MAX_SAFE_INTEGER;
        if (sessA !== sessB) return sessA - sessB;
        return a.dateAdded - b.dateAdded;
      }
      case "newest":
      default:
        return (
          b.dateAdded - a.dateAdded || naturalCollator.compare(a.name, b.name)
        );
    }
  });

  return sorted;
}
