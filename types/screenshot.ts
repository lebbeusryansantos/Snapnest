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
}
