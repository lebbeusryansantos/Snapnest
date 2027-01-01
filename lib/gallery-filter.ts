import {
  getCategoryLabel,
  type GalleryCategoryFilter,
} from "@/lib/categories";
import {
  LEGACY_SESSION_FILTER_ID,
  type ScreenshotRecord,
  type UploadSessionSummary,
} from "@/types/screenshot";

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
  | "size-asc";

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
  newest: "Newest first",
  oldest: "Oldest first",
  "name-asc": "Name (A–Z)",
  "name-desc": "Name (Z–A)",
  "size-desc": "Largest first",
  "size-asc": "Smallest first",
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

function matchesSearchTokens(
  record: ScreenshotRecord,
  tokens: readonly string[]
): boolean {
  if (tokens.length === 0) return true;

  const categoryText = getCategoryLabel(record.categoryId).toLowerCase();
  const searchable = `${record.name.toLowerCase()} ${categoryText} ${record.fileType.toLowerCase()}`;

  return tokens.every((token) => searchable.includes(token));
}

function matchesCategoryFilter(
  record: ScreenshotRecord,
  categoryFilter: GalleryCategoryFilter
): boolean {
  if (categoryFilter === "all") return true;
  if (categoryFilter === "uncategorized") {
    return record.categoryId === null;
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
  query: GalleryQueryState
): ScreenshotRecord[] {
  const normalizedSearch = query.searchQuery.trim().toLowerCase();
  const tokens = normalizedSearch
    ? normalizedSearch.split(/\s+/).filter(Boolean)
    : [];

  const filtered = screenshots.filter(
    (record) =>
      matchesCategoryFilter(record, query.categoryFilter) &&
      matchesSourceFilter(record, query.sourceFilter) &&
      matchesSessionFilter(record, query.sessionFilter) &&
      matchesSearchTokens(record, tokens)
  );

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
      case "newest":
      default:
        return (
          b.dateAdded - a.dateAdded || naturalCollator.compare(a.name, b.name)
        );
    }
  });

  return sorted;
}
