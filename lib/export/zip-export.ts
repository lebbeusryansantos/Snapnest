import { Zip, ZipPassThrough } from "fflate";
import { getCategoryLabel } from "@/lib/categories";
import { getOriginalImageBlob } from "@/lib/storage/screenshot-repository";
import type { CustomCategoryRecord, ScreenshotRecord } from "@/types/screenshot";

/**
 * Scope for ZIP export: entire library, currently checked selection,
 * uncategorized items, or any built-in / custom category ID.
 */
export type ZipExportScope = "all" | "selected" | "uncategorized" | (string & {});

export interface ZipExportProgress {
  total: number;
  processed: number;
  exported: number;
  skipped: number;
  currentFileName: string | null;
}

export interface ZipExportResult {
  blob: Blob;
  archiveName: string;
  exportedCount: number;
  skippedFiles: string[];
  entries: string[];
}

export type OriginalBlobLoader = (screenshotId: string) => Promise<Blob | null>;

function yieldToMainThread(): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, 0);
  });
}

function extensionFromMimeType(mimeType: string): string {
  const lower = mimeType.toLowerCase();
  if (lower === "image/png") return ".png";
  if (lower === "image/jpeg" || lower === "image/jpg") return ".jpg";
  if (lower === "image/webp") return ".webp";
  return ".png";
}

export function sanitizeExportFileName(
  rawName: string,
  fallbackMimeType = "image/png"
): string {
  // Strip any directory separators and illegal filesystem characters.
  const base = rawName.split(/[\\/]/).pop() ?? "";
  const cleaned = base
    .replace(/[<>:"|?*\u0000-\u001F]/g, "_")
    .replace(/^\.+/, "")
    .trim();

  if (!cleaned) {
    return `screenshot${extensionFromMimeType(fallbackMimeType)}`;
  }

  const dotIdx = cleaned.lastIndexOf(".");
  if (dotIdx <= 0 || dotIdx === cleaned.length - 1) {
    return `${cleaned}${extensionFromMimeType(fallbackMimeType)}`;
  }

  return cleaned;
}

export function sanitizeFolderName(rawFolder: string): string {
  const cleaned = rawFolder
    .replace(/[\\/]/g, "-")
    .replace(/[<>:"|?*\u0000-\u001F]/g, "_")
    .replace(/^\.+/, "")
    .trim();
  return cleaned || "Uncategorized";
}

export function splitFileName(fileName: string): { stem: string; ext: string } {
  const dotIndex = fileName.lastIndexOf(".");
  if (dotIndex <= 0) {
    return { stem: fileName, ext: "" };
  }
  return {
    stem: fileName.slice(0, dotIndex),
    ext: fileName.slice(dotIndex),
  };
}

/**
 * Generates a unique, collision-safe ZIP entry path inside `<CategoryFolder>/`,
 * handling case-insensitive duplicate filenames (e.g. `shot.png` -> `shot (1).png`).
 */
export function createUniqueZipPath(
  folderName: string,
  fileName: string,
  usedLowercasePaths: Set<string>
): string {
  const safeFolder = sanitizeFolderName(folderName);
  const initialPath = `${safeFolder}/${fileName}`;
  if (!usedLowercasePaths.has(initialPath.toLowerCase())) {
    usedLowercasePaths.add(initialPath.toLowerCase());
    return initialPath;
  }

  const { stem, ext } = splitFileName(fileName);
  let counter = 1;
  while (counter < 10_000) {
    const candidate = `${safeFolder}/${stem} (${counter})${ext}`;
    if (!usedLowercasePaths.has(candidate.toLowerCase())) {
      usedLowercasePaths.add(candidate.toLowerCase());
      return candidate;
    }
    counter += 1;
  }

  const fallback = `${safeFolder}/${stem}-${Date.now()}${ext}`;
  usedLowercasePaths.add(fallback.toLowerCase());
  return fallback;
}

function toArchiveSlug(label: string): string {
  const slug = label
    .replace(/&/g, "and")
    .replace(/[^a-zA-Z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return slug || "Category";
}

export function getArchiveFileName(
  scope: ZipExportScope,
  customCategories: readonly CustomCategoryRecord[] = []
): string {
  if (scope === "all") return "Snapnest-Export.zip";
  if (scope === "selected") return "Snapnest-Selected-Export.zip";
  if (scope === "uncategorized") return "Snapnest-Uncategorized.zip";
  if (scope === "chat-conversations") return "Snapnest-Chat-Conversations.zip";
  if (scope === "gaming") return "Snapnest-Gaming.zip";

  const label = getCategoryLabel(scope, customCategories);
  return `Snapnest-${toArchiveSlug(label)}.zip`;
}

/**
 * Builds a browser-local ZIP archive containing original full-resolution images
 * organized into category folders (built-in, custom, and `Uncategorized/`).
 * Uses STORE mode (`ZipPassThrough`) to preserve original image bytes with zero
 * recompression overhead and yields periodically to keep large exports responsive.
 */
export async function buildScreenshotsZipBlob(
  screenshots: readonly ScreenshotRecord[],
  options?: {
    scope?: ZipExportScope;
    customCategories?: readonly CustomCategoryRecord[];
    loadOriginalBlob?: OriginalBlobLoader;
    onProgress?: (progress: ZipExportProgress) => void;
  }
): Promise<ZipExportResult> {
  if (screenshots.length === 0) {
    throw new Error("There are no screenshots available in this selection to export.");
  }

  const scope = options?.scope ?? "all";
  const customCategories = options?.customCategories ?? [];
  const loadOriginal: OriginalBlobLoader =
    options?.loadOriginalBlob ??
    (async (id: string) => {
      const record = await getOriginalImageBlob(id);
      return record?.blob ?? null;
    });

  const chunks: Uint8Array[] = [];
  let zipError: Error | null = null;

  const zip = new Zip((err, chunk) => {
    if (err) {
      zipError = err;
      return;
    }
    if (chunk && chunk.length > 0) {
      chunks.push(chunk);
    }
  });

  const usedPaths = new Set<string>();
  const entries: string[] = [];
  const skippedFiles: string[] = [];
  const total = screenshots.length;
  let processed = 0;
  let exportedCount = 0;

  for (let index = 0; index < screenshots.length; index += 1) {
    const record = screenshots[index];

    options?.onProgress?.({
      total,
      processed,
      exported: exportedCount,
      skipped: skippedFiles.length,
      currentFileName: record.name,
    });

    if (index > 0) {
      await yieldToMainThread();
    }

    try {
      const originalBlob = await loadOriginal(record.id);
      if (!originalBlob || originalBlob.size === 0) {
        skippedFiles.push(record.name);
        processed += 1;
        continue;
      }

      const folderName = getCategoryLabel(record.categoryId, customCategories);
      const safeFileName = sanitizeExportFileName(record.name, record.fileType);
      const entryPath = createUniqueZipPath(folderName, safeFileName, usedPaths);

      const arrayBuffer = await originalBlob.arrayBuffer();
      const fileBytes = new Uint8Array(arrayBuffer);

      const entry = new ZipPassThrough(entryPath);
      zip.add(entry);
      entry.push(fileBytes, true);

      if (zipError) {
        throw zipError;
      }

      entries.push(entryPath);
      exportedCount += 1;
    } catch {
      skippedFiles.push(record.name);
    }

    processed += 1;
  }

  zip.end();

  if (zipError) {
    throw zipError;
  }

  if (exportedCount === 0) {
    throw new Error(
      "Could not read any original screenshot files from local storage to include in the ZIP archive."
    );
  }

  options?.onProgress?.({
    total,
    processed: total,
    exported: exportedCount,
    skipped: skippedFiles.length,
    currentFileName: null,
  });

  const blobParts: BlobPart[] = chunks.map((chunk) => {
    const copy = new Uint8Array(new ArrayBuffer(chunk.byteLength));
    copy.set(chunk);
    return copy;
  });
  const blob = new Blob(blobParts, { type: "application/zip" });

  return {
    blob,
    archiveName: getArchiveFileName(scope, customCategories),
    exportedCount,
    skippedFiles,
    entries,
  };
}

export function triggerZipDownload(blob: Blob, archiveName: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = archiveName;
  anchor.style.display = "none";
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  // Defer revocation slightly so the browser starts streaming the download cleanly.
  setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 5_000);
}
