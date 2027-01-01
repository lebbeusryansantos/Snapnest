import {
  normalizeScreenshotRecord,
  StorageError,
  type ScreenshotRecord,
} from "@/types/screenshot";

export const SNAPNEST_DB_NAME = "snapnest-db";
export const SNAPNEST_DB_VERSION = 4;

export const SNAPNEST_STORES = {
  screenshots: "screenshots",
  imageBlobs: "imageBlobs",
  thumbnails: "thumbnails",
  uploadSessions: "uploadSessions",
  customCategories: "customCategories",
} as const;

export const SCREENSHOT_INDEXES = {
  byDateAdded: "by_dateAdded",
  byCategoryId: "by_categoryId",
  byFileKey: "by_fileKey",
  byClassificationStatus: "by_classificationStatus",
  byUploadSessionId: "by_uploadSessionId",
} as const;

export const UPLOAD_SESSION_INDEXES = {
  byCreatedAt: "by_createdAt",
} as const;

export const CUSTOM_CATEGORY_INDEXES = {
  byCreatedAt: "by_createdAt",
} as const;

export const BLOB_INDEXES = {
  byScreenshotId: "by_screenshotId",
} as const;

let dbPromise: Promise<IDBDatabase> | null = null;
let cachedDb: IDBDatabase | null = null;

export function isIndexedDBSupported(): boolean {
  return typeof indexedDB !== "undefined" && indexedDB !== null;
}

export function mapIndexedDBError(
  error: unknown,
  fallbackMessage = "A local storage error occurred."
): StorageError {
  if (error instanceof StorageError) {
    return error;
  }

  const domError = error as { name?: string; message?: string } | null;
  const errorName = domError?.name ?? "";

  if (errorName === "QuotaExceededError") {
    return new StorageError(
      "QUOTA_EXCEEDED",
      "Your browser storage is full. Delete older screenshots or free up disk space before saving more.",
      { cause: error }
    );
  }

  if (errorName === "SecurityError" || errorName === "InvalidStateError") {
    return new StorageError(
      "UNAVAILABLE",
      "Local browser storage is unavailable in this browsing mode. Try disabling private browsing restrictions.",
      { cause: error }
    );
  }

  if (errorName === "ConstraintError") {
    return new StorageError(
      "DUPLICATE",
      "This item is already saved in your local library.",
      { cause: error }
    );
  }

  if (errorName === "AbortError" || errorName === "TransactionInactiveError") {
    return new StorageError(
      "TRANSACTION_FAILED",
      "The storage operation was interrupted. No existing screenshots were modified.",
      { cause: error }
    );
  }

  return new StorageError("UNKNOWN", fallbackMessage, { cause: error });
}

/**
 * Pure schema upgrade handler separated so IndexedDB migrations (v1 -> v2 -> v3 -> v4)
 * can be exercised directly in automated tests without changing runtime behavior.
 */
export function applySnapnestDBUpgrade(
  db: IDBDatabase,
  tx: IDBTransaction | null,
  oldVersion: number
): void {
  // Version 1: core stores for metadata, original blobs, and thumbnails
  let screenshotsStore: IDBObjectStore;
  if (!db.objectStoreNames.contains(SNAPNEST_STORES.screenshots)) {
    screenshotsStore = db.createObjectStore(SNAPNEST_STORES.screenshots, {
      keyPath: "id",
    });
    screenshotsStore.createIndex(SCREENSHOT_INDEXES.byDateAdded, "dateAdded", {
      unique: false,
    });
    screenshotsStore.createIndex(
      SCREENSHOT_INDEXES.byCategoryId,
      "categoryId",
      { unique: false }
    );
    screenshotsStore.createIndex(SCREENSHOT_INDEXES.byFileKey, "fileKey", {
      unique: true,
    });
  } else {
    screenshotsStore = tx!.objectStore(SNAPNEST_STORES.screenshots);
  }

  if (!db.objectStoreNames.contains(SNAPNEST_STORES.imageBlobs)) {
    const blobsStore = db.createObjectStore(SNAPNEST_STORES.imageBlobs, {
      keyPath: "id",
    });
    blobsStore.createIndex(BLOB_INDEXES.byScreenshotId, "screenshotId", {
      unique: true,
    });
  }

  if (!db.objectStoreNames.contains(SNAPNEST_STORES.thumbnails)) {
    const thumbnailsStore = db.createObjectStore(SNAPNEST_STORES.thumbnails, {
      keyPath: "id",
    });
    thumbnailsStore.createIndex(BLOB_INDEXES.byScreenshotId, "screenshotId", {
      unique: true,
    });
  }

  // Version 2: non-destructive classification metadata index & in-place backfill
  if (oldVersion < 2) {
    if (
      !screenshotsStore.indexNames.contains(
        SCREENSHOT_INDEXES.byClassificationStatus
      )
    ) {
      screenshotsStore.createIndex(
        SCREENSHOT_INDEXES.byClassificationStatus,
        "classificationStatus",
        { unique: false }
      );
    }
  }

  // Version 3: non-destructive upload sessions store & index
  if (oldVersion < 3) {
    if (
      !screenshotsStore.indexNames.contains(
        SCREENSHOT_INDEXES.byUploadSessionId
      )
    ) {
      screenshotsStore.createIndex(
        SCREENSHOT_INDEXES.byUploadSessionId,
        "uploadSessionId",
        { unique: false }
      );
    }

    if (!db.objectStoreNames.contains(SNAPNEST_STORES.uploadSessions)) {
      const sessionsStore = db.createObjectStore(
        SNAPNEST_STORES.uploadSessions,
        { keyPath: "id" }
      );
      sessionsStore.createIndex(UPLOAD_SESSION_INDEXES.byCreatedAt, "createdAt", {
        unique: false,
      });
    }
  }

  // Version 4: non-destructive custom categories store + Phase 06 field backfill
  if (oldVersion < 4) {
    if (!db.objectStoreNames.contains(SNAPNEST_STORES.customCategories)) {
      const customStore = db.createObjectStore(
        SNAPNEST_STORES.customCategories,
        { keyPath: "id" }
      );
      customStore.createIndex(CUSTOM_CATEGORY_INDEXES.byCreatedAt, "createdAt", {
        unique: false,
      });
    }
  }

  // Preserve all existing records, originals, thumbnails, upload sessions, and
  // manual corrections while safely normalizing missing optional fields in-place.
  if (oldVersion > 0 && oldVersion < SNAPNEST_DB_VERSION) {
    const cursorRequest = screenshotsStore.openCursor();
    cursorRequest.onsuccess = () => {
      const cursor = cursorRequest.result;
      if (!cursor) return;
      const existing = cursor.value as ScreenshotRecord;
      const migrated = normalizeScreenshotRecord(existing);
      cursor.update(migrated);
      cursor.continue();
    };
  }
}

export function openSnapnestDB(): Promise<IDBDatabase> {
  if (!isIndexedDBSupported()) {
    return Promise.reject(
      new StorageError(
        "UNAVAILABLE",
        "IndexedDB is not available in this browser. Snapnest needs local browser storage to save screenshots."
      )
    );
  }

  if (cachedDb) {
    return Promise.resolve(cachedDb);
  }

  if (dbPromise) {
    return dbPromise;
  }

  dbPromise = new Promise<IDBDatabase>((resolve, reject) => {
    let request: IDBOpenDBRequest;

    try {
      request = indexedDB.open(SNAPNEST_DB_NAME, SNAPNEST_DB_VERSION);
    } catch (error) {
      dbPromise = null;
      reject(
        mapIndexedDBError(
          error,
          "Could not open Snapnest's local database. Please check browser storage permissions."
        )
      );
      return;
    }

    request.onupgradeneeded = (event) => {
      const openReq = event.target as IDBOpenDBRequest;
      applySnapnestDBUpgrade(openReq.result, openReq.transaction, event.oldVersion);
    };

    request.onsuccess = () => {
      const db = request.result;
      cachedDb = db;

      db.onversionchange = () => {
        db.close();
        cachedDb = null;
        dbPromise = null;
      };

      db.onclose = () => {
        cachedDb = null;
        dbPromise = null;
      };

      resolve(db);
    };

    request.onerror = () => {
      dbPromise = null;
      reject(
        mapIndexedDBError(
          request.error,
          "Could not initialize Snapnest's local database. Existing data was not modified."
        )
      );
    };

    request.onblocked = () => {
      dbPromise = null;
      reject(
        new StorageError(
          "INIT_FAILED",
          "Local storage upgrade is blocked by another open Snapnest tab. Close other tabs and refresh."
        )
      );
    };
  });

  return dbPromise;
}

export function closeSnapnestDB(): void {
  if (cachedDb) {
    cachedDb.close();
    cachedDb = null;
  }
  dbPromise = null;
}
