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
  StorageError,
  type ImageBlobRecord,
  type ScreenshotRecord,
  type ThumbnailRecord,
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

export interface SaveScreenshotInput {
  file: File;
  thumbnailResult: ThumbnailGenerationResult;
  dateAdded?: number;
}

/**
 * Atomically saves screenshot metadata, original full-resolution blob, and
 * optional generated thumbnail inside one IndexedDB readwrite transaction.
 */
export async function saveScreenshot({
  file,
  thumbnailResult,
  dateAdded = Date.now(),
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
 * Retrieves screenshot metadata records only (newest first).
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

    return records.sort((a, b) => b.dateAdded - a.dateAdded);
  } catch (error) {
    throw mapIndexedDBError(
      error,
      "Could not read your saved screenshots from local storage."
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
