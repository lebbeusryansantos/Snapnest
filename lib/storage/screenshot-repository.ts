import {
  CUSTOM_CATEGORY_ID_PREFIX,
  pickCustomCategoryAccent,
  validateCustomCategoryName,
} from "@/lib/categories";
import { buildFileKey } from "@/lib/file-validation";
import {
  BLOB_INDEXES,
  mapIndexedDBError,
  openSnapnestDB,
  SCREENSHOT_INDEXES,
  SNAPNEST_STORES,
} from "@/lib/storage/db";
import type { ThumbnailGenerationResult } from "@/lib/storage/thumbnails";
import {
  normalizeScreenshotRecord,
  StorageError,
  type ClassificationSource,
  type ClassificationStatus,
  type CustomCategoryRecord,
  type ImageBlobRecord,
  type ScreenshotRecord,
  type ThumbnailRecord,
  type UploadSessionRecord,
} from "@/types/screenshot";

function createStableId(): string {
  if (
    typeof crypto !== "undefined" &&
    typeof crypto.randomUUID === "function"
  ) {
    return crypto.randomUUID();
  }
  return `sn-${Date.now()}-${Math.random().toString(36).slice(2, 11)}`;
}

export const PROCESSING_LEASE_TTL_MS = 2 * 60 * 1000;
export const PROCESSING_LEASE_RENEW_INTERVAL_MS = 45 * 1000;

let cachedTabSessionId: string | null = null;

export function getTabSessionId(): string {
  if (!cachedTabSessionId) {
    cachedTabSessionId = createStableId();
  }
  return cachedTabSessionId;
}

export function createUploadSessionDraft(
  createdAt = Date.now()
): { id: string; createdAt: number } {
  return {
    id: createStableId(),
    createdAt,
  };
}

export async function saveUploadSession(
  session: UploadSessionRecord
): Promise<UploadSessionRecord> {
  const db = await openSnapnestDB();

  try {
    return await new Promise<UploadSessionRecord>((resolve, reject) => {
      const transaction = db.transaction(
        SNAPNEST_STORES.uploadSessions,
        "readwrite"
      );
      const store = transaction.objectStore(SNAPNEST_STORES.uploadSessions);
      store.put(session);

      transaction.oncomplete = () => resolve(session);
      transaction.onerror = () => reject(transaction.error);
      transaction.onabort = () => reject(transaction.error);
    });
  } catch (error) {
    throw mapIndexedDBError(
      error,
      "Could not save upload session metadata to local storage."
    );
  }
}

export interface SaveScreenshotInput {
  file: File;
  thumbnailResult: ThumbnailGenerationResult;
  dateAdded?: number;
  uploadSessionId?: string | null;
  uploadSessionCreatedAt?: number | null;
}

/**
 * Atomically saves screenshot metadata, original full-resolution blob, and
 * optional generated thumbnail inside one IndexedDB readwrite transaction.
 */
export async function saveScreenshot({
  file,
  thumbnailResult,
  dateAdded = Date.now(),
  uploadSessionId = null,
  uploadSessionCreatedAt = null,
}: SaveScreenshotInput): Promise<ScreenshotRecord> {
  const db = await openSnapnestDB();

  const screenshotId = createStableId();
  const imageBlobId = createStableId();
  const thumbnailId = thumbnailResult.thumbnail ? createStableId() : null;
  const fileKey = buildFileKey(file);

  const screenshotRecord: ScreenshotRecord = {
    id: screenshotId,
    name: file.name,
    fileType: file.type || "image/png",
    fileSize: file.size,
    lastModified: file.lastModified,
    fileKey,
    dateAdded,
    thumbnailId,
    categoryId: null,
    width: thumbnailResult.originalWidth,
    height: thumbnailResult.originalHeight,
    thumbnailError: thumbnailResult.error,
    classificationStatus: "pending",
    classificationSource: null,
    classificationScore: null,
    classificationModel: null,
    classifiedAt: null,
    manuallyReviewed: false,
    classificationError: null,
    processingOwnerId: null,
    processingLeaseExpiresAt: null,
    uploadSessionId,
    uploadSessionCreatedAt,
    classificationTaxonomyVersion: null,
    classificationReason: null,
    classificationSuggestedCategoryId: null,
  };

  const imageBlobRecord: ImageBlobRecord = {
    id: imageBlobId,
    screenshotId,
    blob: file,
    mimeType: file.type || "application/octet-stream",
  };

  const thumbnailRecord: ThumbnailRecord | null = thumbnailResult.thumbnail
    ? {
        id: thumbnailId as string,
        screenshotId,
        blob: thumbnailResult.thumbnail.blob,
        mimeType: thumbnailResult.thumbnail.mimeType,
        width: thumbnailResult.thumbnail.width,
        height: thumbnailResult.thumbnail.height,
      }
    : null;

  try {
    return await new Promise<ScreenshotRecord>((resolve, reject) => {
      const transaction = db.transaction(
        [
          SNAPNEST_STORES.screenshots,
          SNAPNEST_STORES.imageBlobs,
          SNAPNEST_STORES.thumbnails,
        ],
        "readwrite"
      );

      let abortedForDuplicate = false;

      transaction.oncomplete = () => resolve(screenshotRecord);
      transaction.onerror = () => {
        if (!abortedForDuplicate) {
          reject(transaction.error);
        }
      };
      transaction.onabort = () => {
        if (!abortedForDuplicate) {
          reject(
            transaction.error ??
              new StorageError(
                "TRANSACTION_FAILED",
                "The storage transaction was aborted."
              )
          );
        }
      };

      const screenshotsStore = transaction.objectStore(
        SNAPNEST_STORES.screenshots
      );
      const blobsStore = transaction.objectStore(SNAPNEST_STORES.imageBlobs);
      const thumbnailsStore = transaction.objectStore(
        SNAPNEST_STORES.thumbnails
      );

      const lookupRequest = screenshotsStore
        .index(SCREENSHOT_INDEXES.byFileKey)
        .get(fileKey);

      lookupRequest.onsuccess = () => {
        if (lookupRequest.result) {
          abortedForDuplicate = true;
          transaction.abort();
          reject(
            new StorageError(
              "DUPLICATE",
              `"${file.name}" is already saved in your library.`
            )
          );
          return;
        }

        screenshotsStore.add(screenshotRecord);
        blobsStore.add(imageBlobRecord);
        if (thumbnailRecord) {
          thumbnailsStore.add(thumbnailRecord);
        }
      };

      lookupRequest.onerror = () => {
        reject(lookupRequest.error);
      };
    });
  } catch (error) {
    throw mapIndexedDBError(
      error,
      `Could not save "${file.name}" to local storage.`
    );
  }
}

/**
 * Retrieves screenshot metadata records only (newest first), safely normalized
 * for backwards compatibility with Phase 02 records.
 * Never loads full-resolution image blobs or thumbnails into memory.
 */
export async function listScreenshots(): Promise<ScreenshotRecord[]> {
  const db = await openSnapnestDB();

  try {
    const records = await new Promise<ScreenshotRecord[]>((resolve, reject) => {
      const transaction = db.transaction(
        SNAPNEST_STORES.screenshots,
        "readonly"
      );
      const store = transaction.objectStore(SNAPNEST_STORES.screenshots);
      const request = store.getAll();

      let result: ScreenshotRecord[] = [];
      request.onsuccess = () => {
        result = request.result;
      };
      request.onerror = () => reject(request.error);
      transaction.oncomplete = () => resolve(result);
      transaction.onerror = () => reject(transaction.error);
      transaction.onabort = () => reject(transaction.error);
    });

    return records
      .map(normalizeScreenshotRecord)
      .sort((a, b) => b.dateAdded - a.dateAdded);
  } catch (error) {
    throw mapIndexedDBError(
      error,
      "Could not read your saved screenshots from local storage."
    );
  }
}

export interface ClassificationUpdatePatch {
  categoryId?: string | null;
  classificationStatus: ClassificationStatus;
  classificationSource?: ClassificationSource | null;
  classificationScore?: number | null;
  classificationModel?: string | null;
  classifiedAt?: number | null;
  manuallyReviewed?: boolean;
  classificationError?: string | null;
  processingOwnerId?: string | null;
  processingLeaseExpiresAt?: number | null;
  classificationTaxonomyVersion?: string | null;
  classificationReason?: string | null;
  classificationSuggestedCategoryId?: string | null;
}

export interface ClassificationUpdateOptions {
  /**
   * Must be explicitly true to allow an AI update (including intermediate
   * `"processing"` or `"failed"` transitions) to touch a screenshot that was
   * manually reviewed by the user.
   */
  allowManualOverride?: boolean;
  /**
   * If set, verifies that this tab still owns the active `"processing"` lease
   * before committing the update; otherwise aborts with `LEASE_LOST`.
   */
  expectedOwnerId?: string;
  /**
   * Current clock timestamp in ms (injectable for deterministic tests).
   */
  now?: number;
}

/**
 * Atomically updates a screenshot's classification metadata in IndexedDB.
 * Enforces:
 * 1. Manual-review protection against ALL non-manual updates (including
 *    intermediate `"processing"` / `"failed"` statuses) unless explicitly overridden.
 * 2. Multi-tab lease protection so another tab cannot hijack an actively
 *    processing screenshot before its lease expires.
 * 3. Optional `expectedOwnerId` ownership verification so a stale tab whose
 *    lease expired and was taken over cannot overwrite newer state.
 */
export async function updateScreenshotClassification(
  screenshotId: string,
  patch: ClassificationUpdatePatch,
  options?: ClassificationUpdateOptions
): Promise<ScreenshotRecord> {
  const db = await openSnapnestDB();
  const now = options?.now ?? Date.now();

  try {
    return await new Promise<ScreenshotRecord>((resolve, reject) => {
      const transaction = db.transaction(
        SNAPNEST_STORES.screenshots,
        "readwrite"
      );
      const store = transaction.objectStore(SNAPNEST_STORES.screenshots);
      let updatedRecord: ScreenshotRecord | null = null;
      let customAbortError: StorageError | null = null;

      transaction.oncomplete = () => {
        if (updatedRecord) {
          resolve(updatedRecord);
        }
      };
      transaction.onerror = () => {
        if (!customAbortError) {
          reject(transaction.error);
        }
      };
      transaction.onabort = () => {
        if (customAbortError) {
          reject(customAbortError);
          return;
        }
        reject(
          transaction.error ??
            new StorageError(
              "TRANSACTION_FAILED",
              "The classification update was aborted."
            )
        );
      };

      const getRequest = store.get(screenshotId);
      getRequest.onsuccess = () => {
        const rawExisting = getRequest.result as ScreenshotRecord | undefined;
        if (!rawExisting) {
          customAbortError = new StorageError(
            "NOT_FOUND",
            "Screenshot record was not found in local storage."
          );
          transaction.abort();
          return;
        }

        const existing = normalizeScreenshotRecord(rawExisting);
        const isManualWrite = patch.classificationSource === "manual";

        // Protect manually reviewed records from ALL non-manual writes,
        // including intermediate "processing", "failed", and final AI writes.
        if (
          existing.manuallyReviewed &&
          !isManualWrite &&
          !options?.allowManualOverride
        ) {
          customAbortError = new StorageError(
            "MANUAL_PROTECTED",
            "This screenshot was manually categorized and is protected from automatic AI updates."
          );
          transaction.abort();
          return;
        }

        // Verify caller still owns the processing lease when committing a
        // renewal, completion, or failure from an in-flight batch.
        if (options?.expectedOwnerId) {
          if (
            existing.classificationStatus !== "processing" ||
            existing.processingOwnerId !== options.expectedOwnerId
          ) {
            customAbortError = new StorageError(
              "LEASE_LOST",
              "Another tab took over or updated this screenshot while processing."
            );
            transaction.abort();
            return;
          }
        }

        // Prevent a second tab from taking over an actively leased "processing" record.
        if (
          patch.classificationStatus === "processing" &&
          existing.classificationStatus === "processing" &&
          existing.processingOwnerId &&
          patch.processingOwnerId &&
          existing.processingOwnerId !== patch.processingOwnerId &&
          (existing.processingLeaseExpiresAt ?? 0) > now
        ) {
          customAbortError = new StorageError(
            "LOCKED_BY_OTHER_TAB",
            "This screenshot is currently being analyzed in another open Snapnest tab."
          );
          transaction.abort();
          return;
        }

        const isProcessing = patch.classificationStatus === "processing";
        const nextOwnerId = isProcessing
          ? (patch.processingOwnerId ?? existing.processingOwnerId ?? null)
          : null;
        const nextLeaseExpiresAt = isProcessing
          ? (patch.processingLeaseExpiresAt ??
            existing.processingLeaseExpiresAt ??
            now + PROCESSING_LEASE_TTL_MS)
          : null;

        updatedRecord = {
          ...existing,
          categoryId:
            patch.categoryId !== undefined
              ? patch.categoryId
              : existing.categoryId,
          classificationStatus: patch.classificationStatus,
          classificationSource:
            patch.classificationSource !== undefined
              ? patch.classificationSource
              : existing.classificationSource,
          classificationScore:
            patch.classificationScore !== undefined
              ? patch.classificationScore
              : existing.classificationScore,
          classificationModel:
            patch.classificationModel !== undefined
              ? patch.classificationModel
              : existing.classificationModel,
          classifiedAt:
            patch.classifiedAt !== undefined
              ? patch.classifiedAt
              : existing.classifiedAt,
          manuallyReviewed:
            patch.manuallyReviewed !== undefined
              ? patch.manuallyReviewed
              : existing.manuallyReviewed,
          classificationError:
            patch.classificationError !== undefined
              ? patch.classificationError
              : existing.classificationError,
          processingOwnerId: nextOwnerId,
          processingLeaseExpiresAt: nextLeaseExpiresAt,
          classificationTaxonomyVersion:
            patch.classificationTaxonomyVersion !== undefined
              ? patch.classificationTaxonomyVersion
              : existing.classificationTaxonomyVersion,
          classificationReason:
            patch.classificationReason !== undefined
              ? patch.classificationReason
              : existing.classificationReason,
          classificationSuggestedCategoryId:
            patch.classificationSuggestedCategoryId !== undefined
              ? patch.classificationSuggestedCategoryId
              : existing.classificationSuggestedCategoryId,
        };

        store.put(updatedRecord);
      };

      getRequest.onerror = () => reject(getRequest.error);
    });
  } catch (error) {
    throw mapIndexedDBError(
      error,
      "Could not update this screenshot's category in local storage."
    );
  }
}

/**
 * Renews an active `"processing"` lease owned by `ownerId` so slow inference
 * on large or busy devices does not expire prematurely. Fails with `LEASE_LOST`
 * if another tab already took over, or `MANUAL_PROTECTED` if the user manually
 * categorized the screenshot.
 */
export async function renewProcessingLease(
  screenshotId: string,
  ownerId: string,
  options?: { allowManualOverride?: boolean; now?: number }
): Promise<ScreenshotRecord> {
  const now = options?.now ?? Date.now();
  return updateScreenshotClassification(
    screenshotId,
    {
      classificationStatus: "processing",
      processingOwnerId: ownerId,
      processingLeaseExpiresAt: now + PROCESSING_LEASE_TTL_MS,
    },
    {
      expectedOwnerId: ownerId,
      allowManualOverride: options?.allowManualOverride,
      now,
    }
  );
}

/**
 * Saves an explicit manual category assignment by the user, clearing any
 * active processing lease and protecting the screenshot from future AI updates.
 */
export async function setManualScreenshotCategory(
  screenshotId: string,
  categoryId: string | null
): Promise<ScreenshotRecord> {
  return updateScreenshotClassification(
    screenshotId,
    {
      categoryId,
      classificationStatus: "completed",
      classificationSource: "manual",
      classificationScore: null,
      classifiedAt: Date.now(),
      manuallyReviewed: true,
      classificationError: null,
      processingOwnerId: null,
      processingLeaseExpiresAt: null,
      classificationReason: null,
      classificationSuggestedCategoryId: null,
    },
    { allowManualOverride: true }
  );
}

export interface ResetStuckProcessingOptions {
  /**
   * Current clock timestamp in ms (injectable for deterministic tests).
   */
  now?: number;
  /**
   * Optional owner ID of the current tab. Any `"processing"` record belonging
   * to this owner is also reset, while unexpired leases owned by other tabs
   * are preserved safely.
   */
  ownerId?: string;
}

/**
 * Recovers stale `"processing"` records whose lease has expired (or that have
 * no lease metadata from an older version), returning them safely to `"pending"`
 * without disrupting another tab's active unexpired processing batch.
 */
export async function resetStuckProcessingScreenshots(
  options?: ResetStuckProcessingOptions
): Promise<number> {
  const db = await openSnapnestDB();
  const now = options?.now ?? Date.now();
  const ownerId = options?.ownerId;

  try {
    return await new Promise<number>((resolve, reject) => {
      const transaction = db.transaction(
        SNAPNEST_STORES.screenshots,
        "readwrite"
      );
      const store = transaction.objectStore(SNAPNEST_STORES.screenshots);
      let resetCount = 0;

      transaction.oncomplete = () => resolve(resetCount);
      transaction.onerror = () => reject(transaction.error);
      transaction.onabort = () => reject(transaction.error);

      const index = store.index(SCREENSHOT_INDEXES.byClassificationStatus);
      const cursorReq = index.openCursor(IDBKeyRange.only("processing"));
      cursorReq.onsuccess = () => {
        const cursor = cursorReq.result;
        if (!cursor) return;
        const record = normalizeScreenshotRecord(
          cursor.value as ScreenshotRecord
        );

        const isOwnedByCaller =
          Boolean(ownerId) && record.processingOwnerId === ownerId;
        const isLeaseExpired =
          record.processingLeaseExpiresAt === null ||
          record.processingLeaseExpiresAt === undefined ||
          record.processingLeaseExpiresAt <= now;

        // Only reset expired leases (or this tab's own records). Leave active
        // unexpired leases owned by another tab untouched.
        if (isOwnedByCaller || isLeaseExpired) {
          cursor.update({
            ...record,
            classificationStatus: "pending",
            processingOwnerId: null,
            processingLeaseExpiresAt: null,
          });
          resetCount += 1;
        }

        cursor.continue();
      };
    });
  } catch (error) {
    throw mapIndexedDBError(
      error,
      "Could not reset interrupted classification states."
    );
  }
}

/**
 * Retrieves a single screenshot's thumbnail blob record by screenshot ID.
 */
export async function getThumbnailBlob(
  screenshotId: string
): Promise<ThumbnailRecord | null> {
  const db = await openSnapnestDB();

  try {
    return await new Promise<ThumbnailRecord | null>((resolve, reject) => {
      const transaction = db.transaction(
        SNAPNEST_STORES.thumbnails,
        "readonly"
      );
      const store = transaction.objectStore(SNAPNEST_STORES.thumbnails);
      const request = store.index(BLOB_INDEXES.byScreenshotId).get(screenshotId);

      let result: ThumbnailRecord | null = null;
      request.onsuccess = () => {
        result = request.result ?? null;
      };
      request.onerror = () => reject(request.error);
      transaction.oncomplete = () => resolve(result);
      transaction.onerror = () => reject(transaction.error);
      transaction.onabort = () => reject(transaction.error);
    });
  } catch (error) {
    throw mapIndexedDBError(
      error,
      "Could not load the thumbnail from local storage."
    );
  }
}

/**
 * Retrieves a single screenshot's original full-resolution blob on demand.
 */
export async function getOriginalImageBlob(
  screenshotId: string
): Promise<ImageBlobRecord | null> {
  const db = await openSnapnestDB();

  try {
    return await new Promise<ImageBlobRecord | null>((resolve, reject) => {
      const transaction = db.transaction(
        SNAPNEST_STORES.imageBlobs,
        "readonly"
      );
      const store = transaction.objectStore(SNAPNEST_STORES.imageBlobs);
      const request = store.index(BLOB_INDEXES.byScreenshotId).get(screenshotId);

      let result: ImageBlobRecord | null = null;
      request.onsuccess = () => {
        result = request.result ?? null;
      };
      request.onerror = () => reject(request.error);
      transaction.oncomplete = () => resolve(result);
      transaction.onerror = () => reject(transaction.error);
      transaction.onabort = () => reject(transaction.error);
    });
  } catch (error) {
    throw mapIndexedDBError(
      error,
      "Could not load the full-resolution screenshot from local storage."
    );
  }
}

/**
 * Atomically deletes a screenshot's metadata, original image blob, and thumbnail
 * inside a single readwrite transaction so no orphaned records remain.
 */
export async function deleteScreenshot(screenshotId: string): Promise<void> {
  const db = await openSnapnestDB();

  try {
    await new Promise<void>((resolve, reject) => {
      const transaction = db.transaction(
        [
          SNAPNEST_STORES.screenshots,
          SNAPNEST_STORES.imageBlobs,
          SNAPNEST_STORES.thumbnails,
        ],
        "readwrite"
      );

      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error);
      transaction.onabort = () =>
        reject(
          transaction.error ??
            new StorageError(
              "TRANSACTION_FAILED",
              "The delete transaction was aborted."
            )
        );

      const screenshotsStore = transaction.objectStore(
        SNAPNEST_STORES.screenshots
      );
      const blobsStore = transaction.objectStore(SNAPNEST_STORES.imageBlobs);
      const thumbnailsStore = transaction.objectStore(
        SNAPNEST_STORES.thumbnails
      );

      screenshotsStore.delete(screenshotId);

      const blobKeyReq = blobsStore
        .index(BLOB_INDEXES.byScreenshotId)
        .getKey(screenshotId);
      blobKeyReq.onsuccess = () => {
        if (blobKeyReq.result !== undefined) {
          blobsStore.delete(blobKeyReq.result);
        }
      };

      const thumbKeyReq = thumbnailsStore
        .index(BLOB_INDEXES.byScreenshotId)
        .getKey(screenshotId);
      thumbKeyReq.onsuccess = () => {
        if (thumbKeyReq.result !== undefined) {
          thumbnailsStore.delete(thumbKeyReq.result);
        }
      };
    });
  } catch (error) {
    throw mapIndexedDBError(
      error,
      "Could not delete this screenshot. Your saved record was left unchanged."
    );
  }
}

/**
 * Atomically applies a manual category assignment to multiple screenshots inside
 * one IndexedDB readwrite transaction, clearing any active processing leases and
 * marking every updated screenshot as manually reviewed (protected from AI).
 */
export async function setManualScreenshotCategoryBulk(
  screenshotIds: readonly string[],
  categoryId: string | null
): Promise<ScreenshotRecord[]> {
  const uniqueIds = Array.from(new Set(screenshotIds));
  if (uniqueIds.length === 0) return [];

  const db = await openSnapnestDB();
  const now = Date.now();

  try {
    return await new Promise<ScreenshotRecord[]>((resolve, reject) => {
      const transaction = db.transaction(
        SNAPNEST_STORES.screenshots,
        "readwrite"
      );
      const store = transaction.objectStore(SNAPNEST_STORES.screenshots);
      const updatedRecords: ScreenshotRecord[] = [];

      transaction.oncomplete = () => resolve(updatedRecords);
      transaction.onerror = () => reject(transaction.error);
      transaction.onabort = () =>
        reject(
          transaction.error ??
            new StorageError(
              "TRANSACTION_FAILED",
              "The bulk category update was interrupted. No screenshots were modified."
            )
        );

      for (const screenshotId of uniqueIds) {
        const getReq = store.get(screenshotId);
        getReq.onsuccess = () => {
          const raw = getReq.result as ScreenshotRecord | undefined;
          if (!raw) return;
          const existing = normalizeScreenshotRecord(raw);
          const updated: ScreenshotRecord = {
            ...existing,
            categoryId,
            classificationStatus: "completed",
            classificationSource: "manual",
            classificationScore: null,
            classifiedAt: now,
            manuallyReviewed: true,
            classificationError: null,
            processingOwnerId: null,
            processingLeaseExpiresAt: null,
            classificationReason: null,
            classificationSuggestedCategoryId: null,
          };
          updatedRecords.push(updated);
          store.put(updated);
        };
        getReq.onerror = () => reject(getReq.error);
      }
    });
  } catch (error) {
    throw mapIndexedDBError(
      error,
      "Could not update the selected screenshots. No changes were saved."
    );
  }
}

/**
 * Atomically deletes multiple screenshots along with their original image blobs
 * and thumbnails inside a single readwrite transaction so no orphans remain.
 */
export async function deleteScreenshotsBulk(
  screenshotIds: readonly string[]
): Promise<void> {
  const uniqueIds = Array.from(new Set(screenshotIds));
  if (uniqueIds.length === 0) return;

  const db = await openSnapnestDB();

  try {
    await new Promise<void>((resolve, reject) => {
      const transaction = db.transaction(
        [
          SNAPNEST_STORES.screenshots,
          SNAPNEST_STORES.imageBlobs,
          SNAPNEST_STORES.thumbnails,
        ],
        "readwrite"
      );

      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error);
      transaction.onabort = () =>
        reject(
          transaction.error ??
            new StorageError(
              "TRANSACTION_FAILED",
              "The bulk delete was interrupted. Your screenshots were left unchanged."
            )
        );

      const screenshotsStore = transaction.objectStore(
        SNAPNEST_STORES.screenshots
      );
      const blobsStore = transaction.objectStore(SNAPNEST_STORES.imageBlobs);
      const thumbnailsStore = transaction.objectStore(
        SNAPNEST_STORES.thumbnails
      );
      const blobIndex = blobsStore.index(BLOB_INDEXES.byScreenshotId);
      const thumbIndex = thumbnailsStore.index(BLOB_INDEXES.byScreenshotId);

      for (const screenshotId of uniqueIds) {
        screenshotsStore.delete(screenshotId);

        const blobKeyReq = blobIndex.getKey(screenshotId);
        blobKeyReq.onsuccess = () => {
          if (blobKeyReq.result !== undefined) {
            blobsStore.delete(blobKeyReq.result);
          }
        };

        const thumbKeyReq = thumbIndex.getKey(screenshotId);
        thumbKeyReq.onsuccess = () => {
          if (thumbKeyReq.result !== undefined) {
            thumbnailsStore.delete(thumbKeyReq.result);
          }
        };
      }
    });
  } catch (error) {
    throw mapIndexedDBError(
      error,
      "Could not delete the selected screenshots. Your saved library was left unchanged."
    );
  }
}

/**
 * Retrieves all user-created custom categories sorted alphabetically.
 */
export async function listCustomCategories(): Promise<CustomCategoryRecord[]> {
  const db = await openSnapnestDB();

  try {
    const records = await new Promise<CustomCategoryRecord[]>(
      (resolve, reject) => {
        const transaction = db.transaction(
          SNAPNEST_STORES.customCategories,
          "readonly"
        );
        const store = transaction.objectStore(SNAPNEST_STORES.customCategories);
        const request = store.getAll();

        let result: CustomCategoryRecord[] = [];
        request.onsuccess = () => {
          result = request.result;
        };
        request.onerror = () => reject(request.error);
        transaction.oncomplete = () => resolve(result);
        transaction.onerror = () => reject(transaction.error);
        transaction.onabort = () => reject(transaction.error);
      }
    );

    return records.sort((a, b) =>
      a.name.localeCompare(b.name, undefined, { sensitivity: "base" })
    );
  } catch (error) {
    throw mapIndexedDBError(
      error,
      "Could not load custom categories from local storage."
    );
  }
}

/**
 * Validates and persists a new user-created custom category using a stable
 * `custom-<uuid>` identifier (never relying on display name as DB key).
 */
export async function createCustomCategory(
  rawName: string
): Promise<CustomCategoryRecord> {
  const db = await openSnapnestDB();

  try {
    return await new Promise<CustomCategoryRecord>((resolve, reject) => {
      const transaction = db.transaction(
        SNAPNEST_STORES.customCategories,
        "readwrite"
      );
      const store = transaction.objectStore(SNAPNEST_STORES.customCategories);
      let created: CustomCategoryRecord | null = null;
      let customAbortError: StorageError | null = null;

      transaction.oncomplete = () => {
        if (created) {
          resolve(created);
        }
      };
      transaction.onerror = () => {
        if (!customAbortError) {
          reject(transaction.error);
        }
      };
      transaction.onabort = () => {
        if (customAbortError) {
          reject(customAbortError);
          return;
        }
        reject(
          transaction.error ??
            new StorageError(
              "TRANSACTION_FAILED",
              "Could not create the custom category."
            )
        );
      };

      const allReq = store.getAll();
      allReq.onsuccess = () => {
        const existing = (allReq.result as CustomCategoryRecord[]) ?? [];
        const validation = validateCustomCategoryName(rawName, existing);
        if (!validation.valid) {
          customAbortError = new StorageError(
            "INVALID_INPUT",
            validation.error
          );
          transaction.abort();
          return;
        }

        const id = `${CUSTOM_CATEGORY_ID_PREFIX}${createStableId()}`;
        created = {
          id,
          name: validation.normalizedName,
          createdAt: Date.now(),
          accent: pickCustomCategoryAccent(validation.normalizedName),
        };
        store.add(created);
      };
      allReq.onerror = () => reject(allReq.error);
    });
  } catch (error) {
    throw mapIndexedDBError(
      error,
      "Could not save your custom category to local storage."
    );
  }
}

export interface DeleteCustomCategoryResult {
  deletedCategoryId: string;
  reassignedScreenshots: ScreenshotRecord[];
}

/**
 * Deletes a user-created custom category safely inside a single transaction.
 * Refuses deletion with `CATEGORY_IN_USE` if screenshots still belong to this
 * category unless `reassignToCategoryId` (e.g. `null` for Uncategorized or
 * another valid category ID) is explicitly specified.
 */
export async function deleteCustomCategory(
  categoryId: string,
  options?: { reassignToCategoryId?: string | null }
): Promise<DeleteCustomCategoryResult> {
  const db = await openSnapnestDB();

  try {
    return await new Promise<DeleteCustomCategoryResult>((resolve, reject) => {
      const transaction = db.transaction(
        [SNAPNEST_STORES.customCategories, SNAPNEST_STORES.screenshots],
        "readwrite"
      );
      const customStore = transaction.objectStore(
        SNAPNEST_STORES.customCategories
      );
      const screenshotsStore = transaction.objectStore(
        SNAPNEST_STORES.screenshots
      );

      let customAbortError: StorageError | null = null;
      const reassignedScreenshots: ScreenshotRecord[] = [];

      transaction.oncomplete = () =>
        resolve({
          deletedCategoryId: categoryId,
          reassignedScreenshots,
        });
      transaction.onerror = () => {
        if (!customAbortError) {
          reject(transaction.error);
        }
      };
      transaction.onabort = () => {
        if (customAbortError) {
          reject(customAbortError);
          return;
        }
        reject(
          transaction.error ??
            new StorageError(
              "TRANSACTION_FAILED",
              "The custom category deletion was interrupted."
            )
        );
      };

      const categoryIndex = screenshotsStore.index(
        SCREENSHOT_INDEXES.byCategoryId
      );
      const matchingReq = categoryIndex.getAll(IDBKeyRange.only(categoryId));

      matchingReq.onsuccess = () => {
        const matching = (matchingReq.result as ScreenshotRecord[]) ?? [];

        if (
          matching.length > 0 &&
          options?.reassignToCategoryId === undefined
        ) {
          customAbortError = new StorageError(
            "CATEGORY_IN_USE",
            `This category still contains ${matching.length} ${
              matching.length === 1 ? "screenshot" : "screenshots"
            }. Choose a destination category before removing it.`
          );
          transaction.abort();
          return;
        }

        const now = Date.now();
        if (matching.length > 0) {
          const targetCategory = options?.reassignToCategoryId ?? null;
          for (const raw of matching) {
            const existing = normalizeScreenshotRecord(raw);
            const updated: ScreenshotRecord = {
              ...existing,
              categoryId: targetCategory,
              classificationStatus: "completed",
              classificationSource: "manual",
              classifiedAt: now,
              manuallyReviewed: true,
              processingOwnerId: null,
              processingLeaseExpiresAt: null,
              classificationReason: null,
              classificationSuggestedCategoryId: null,
            };
            reassignedScreenshots.push(updated);
            screenshotsStore.put(updated);
          }
        }

        customStore.delete(categoryId);
      };
      matchingReq.onerror = () => reject(matchingReq.error);
    });
  } catch (error) {
    throw mapIndexedDBError(
      error,
      "Could not remove the custom category from local storage."
    );
  }
}
