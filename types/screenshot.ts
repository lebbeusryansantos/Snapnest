import type { CategoryAccent } from "@/types/upload";

export type ClassificationStatus =
  | "pending"
  | "processing"
  | "completed"
  | "failed"
  | "skipped";

export type ClassificationSource = "ai" | "manual";

export interface UploadSessionRecord {
  id: string;
  createdAt: number;
  initialCount: number;
}

export interface CustomCategoryRecord {
  id: string;
  name: string;
  createdAt: number;
  accent: CategoryAccent;
}

export const LEGACY_SESSION_FILTER_ID = "legacy";

export interface UploadSessionSummary {
  id: string;
  createdAt: number | null;
  count: number;
  isLegacy: boolean;
}

export interface ScreenshotRecord {
  id: string;
  name: string;
  fileType: string;
  fileSize: number;
  lastModified: number;
  fileKey: string;
  dateAdded: number;
  thumbnailId: string | null;
  categoryId: string | null;
  width?: number;
  height?: number;
  thumbnailError?: string;
  // Phase 03 classification metadata (optional on legacy Phase 02 records before normalization)
  classificationStatus?: ClassificationStatus;
  classificationSource?: ClassificationSource | null;
  classificationScore?: number | null;
  classificationModel?: string | null;
  classifiedAt?: number | null;
  manuallyReviewed?: boolean;
  classificationError?: string | null;
  processingOwnerId?: string | null;
  processingLeaseExpiresAt?: number | null;
  // Phase 05B upload session metadata (distinct from original file lastModified)
  uploadSessionId?: string | null;
  uploadSessionCreatedAt?: number | null;
  // Phase 06 taxonomy & explanation metadata (optional on pre-Phase-06 records)
  classificationTaxonomyVersion?: string | null;
  classificationReason?: string | null;
  classificationSuggestedCategoryId?: string | null;
}

export interface ImageBlobRecord {
  id: string;
  screenshotId: string;
  blob: Blob;
  mimeType: string;
}

export interface ThumbnailRecord {
  id: string;
  screenshotId: string;
  blob: Blob;
  mimeType: string;
  width: number;
  height: number;
}

export type StorageErrorCode =
  | "UNAVAILABLE"
  | "INIT_FAILED"
  | "QUOTA_EXCEEDED"
  | "TRANSACTION_FAILED"
  | "DUPLICATE"
  | "NOT_FOUND"
  | "MANUAL_PROTECTED"
  | "LOCKED_BY_OTHER_TAB"
  | "LEASE_LOST"
  | "INVALID_INPUT"
  | "CATEGORY_IN_USE"
  | "UNKNOWN";

export class StorageError extends Error {
  readonly code: StorageErrorCode;

  constructor(code: StorageErrorCode, message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = "StorageError";
    this.code = code;
  }
}

export interface SaveBatchFailure {
  fileName: string;
  message: string;
}

export interface SaveBatchProgress {
  total: number;
  processed: number;
  saved: number;
  failed: number;
  skippedDuplicates: number;
  currentFileName: string | null;
}

export interface SaveBatchSummary {
  total: number;
  saved: number;
  failed: number;
  skippedDuplicates: number;
  thumbnailFallbacks: number;
  failures: SaveBatchFailure[];
  quotaExceeded: boolean;
  uploadSessionId?: string | null;
}

export type AIExecutionBackend = "webgpu" | "wasm";

export type AIModelStatus =
  | "idle"
  | "preparing"
  | "downloading"
  | "loading"
  | "ready"
  | "error";

export interface ClassificationBatchProgress {
  total: number;
  processed: number;
  classified: number;
  uncertain: number;
  failed: number;
  remaining: number;
  currentFileName: string | null;
  cancelling: boolean;
}

export interface ClassificationBatchSummary {
  total: number;
  processed: number;
  classified: number;
  uncertain: number;
  failed: number;
  cancelled: boolean;
  averageInferenceMs: number | null;
}

/**
 * Safely normalizes Phase 02, Phase 03, Phase 05B, or Phase 06 records so
 * callers always observe consistent classification, session, and taxonomy
 * metadata without mutating stored image blobs.
 */
export function normalizeScreenshotRecord(
  record: ScreenshotRecord
): ScreenshotRecord {
  const manuallyReviewed = Boolean(record.manuallyReviewed);
  const classificationSource =
    record.classificationSource ?? (manuallyReviewed ? "manual" : null);
  const classificationStatus: ClassificationStatus =
    record.classificationStatus ??
    (record.categoryId !== null || manuallyReviewed ? "completed" : "pending");

  return {
    ...record,
    classificationStatus,
    classificationSource,
    classificationScore: record.classificationScore ?? null,
    classificationModel: record.classificationModel ?? null,
    classifiedAt: record.classifiedAt ?? null,
    manuallyReviewed,
    classificationError: record.classificationError ?? null,
    processingOwnerId: record.processingOwnerId ?? null,
    processingLeaseExpiresAt: record.processingLeaseExpiresAt ?? null,
    uploadSessionId: record.uploadSessionId ?? null,
    uploadSessionCreatedAt: record.uploadSessionCreatedAt ?? null,
    classificationTaxonomyVersion: record.classificationTaxonomyVersion ?? null,
    classificationReason: record.classificationReason ?? null,
    classificationSuggestedCategoryId:
      record.classificationSuggestedCategoryId ?? null,
  };
}
