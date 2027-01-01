import type {
  FileValidationResult,
  RejectedUploadFile,
  SelectedUploadFile,
  SupportedImageMimeType,
} from "@/types/upload";

export const SUPPORTED_IMAGE_MIME_TYPES: readonly SupportedImageMimeType[] = [
  "image/png",
  "image/jpeg",
  "image/webp",
];

export const SUPPORTED_IMAGE_EXTENSIONS = [
  ".png",
  ".jpg",
  ".jpeg",
  ".webp",
] as const;

export const SUPPORTED_FORMATS_LABEL = "PNG, JPG, JPEG, and WEBP";

export const FILE_INPUT_ACCEPT =
  ".png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp";

export function getFileExtension(fileName: string): string {
  const dotIndex = fileName.lastIndexOf(".");
  if (dotIndex === -1) return "";
  return fileName.slice(dotIndex).toLowerCase();
}

export function getFileExtensionLabel(file: File): string {
  const ext = getFileExtension(file.name);
  if (ext === ".png") return "PNG";
  if (ext === ".jpg") return "JPG";
  if (ext === ".jpeg") return "JPEG";
  if (ext === ".webp") return "WEBP";

  if (file.type === "image/png") return "PNG";
  if (file.type === "image/jpeg") return "JPG";
  if (file.type === "image/webp") return "WEBP";

  return "IMAGE";
}

export function isSupportedScreenshotFile(file: File): boolean {
  const ext = getFileExtension(file.name);
  const hasSupportedExtension = (
    SUPPORTED_IMAGE_EXTENSIONS as readonly string[]
  ).includes(ext);
  const hasSupportedMime = (
    SUPPORTED_IMAGE_MIME_TYPES as readonly string[]
  ).includes(file.type.toLowerCase());

  if (file.type) {
    // When the browser provides a MIME type, require it to be supported.
    // If an extension is present, also require it to match a supported format.
    return hasSupportedMime && (ext === "" || hasSupportedExtension);
  }

  // Fallback for environments that omit MIME type on drag-and-drop.
  return hasSupportedExtension;
}

export function buildFileKey(
  file: Pick<File, "name" | "size" | "lastModified">
): string {
  return `${file.name}::${file.size}::${file.lastModified}`;
}

export function validateSelectedFiles(
  incomingFiles: FileList | File[],
  existingFiles: SelectedUploadFile[],
  savedFileKeys?: ReadonlySet<string>
): FileValidationResult {
  const fileArray = Array.from(incomingFiles);
  const batchKeys = new Set(
    existingFiles.map((item) =>
      buildFileKey({
        name: item.name,
        size: item.size,
        lastModified: item.lastModified,
      })
    )
  );

  const accepted: SelectedUploadFile[] = [];
  const rejected: RejectedUploadFile[] = [];
  let savedDuplicateCount = 0;
  let batchDuplicateCount = 0;

  for (const file of fileArray) {
    if (!isSupportedScreenshotFile(file)) {
      rejected.push({
        name: file.name,
        reason: "Unsupported file type.",
      });
      continue;
    }

    const key = buildFileKey(file);

    if (savedFileKeys?.has(key)) {
      savedDuplicateCount += 1;
      continue;
    }

    if (batchKeys.has(key)) {
      batchDuplicateCount += 1;
      continue;
    }

    batchKeys.add(key);
    accepted.push({
      id: `${key}::${accepted.length}`,
      file,
      name: file.name,
      size: file.size,
      type: file.type,
      extensionLabel: getFileExtensionLabel(file),
      lastModified: file.lastModified,
    });
  }

  return {
    accepted,
    rejected,
    duplicateCount: savedDuplicateCount + batchDuplicateCount,
    savedDuplicateCount,
    batchDuplicateCount,
  };
}

export function formatFileSize(bytes: number): string {
  if (bytes < 0 || !Number.isFinite(bytes)) return "0 B";
  if (bytes < 1024) return `${bytes} B`;

  const kb = bytes / 1024;
  if (kb < 1024) {
    return `${kb < 10 ? kb.toFixed(1) : Math.round(kb)} KB`;
  }

  const mb = kb / 1024;
  if (mb < 1024) {
    return `${mb.toFixed(mb < 10 ? 2 : 1)} MB`;
  }

  const gb = mb / 1024;
  return `${gb.toFixed(2)} GB`;
}

export function formatDateAdded(timestamp: number): string {
  if (!Number.isFinite(timestamp)) return "";
  try {
    return new Intl.DateTimeFormat(undefined, {
      month: "short",
      day: "numeric",
      year: "numeric",
    }).format(new Date(timestamp));
  } catch {
    return new Date(timestamp).toDateString();
  }
}

export function formatUploadSessionTime(timestamp: number): string {
  if (!Number.isFinite(timestamp)) return "Unknown time";
  try {
    const target = new Date(timestamp);
    const now = new Date();
    const isSameDay =
      target.getFullYear() === now.getFullYear() &&
      target.getMonth() === now.getMonth() &&
      target.getDate() === now.getDate();

    const timePart = new Intl.DateTimeFormat(undefined, {
      hour: "numeric",
      minute: "2-digit",
    }).format(target);

    if (isSameDay) {
      return `Today · ${timePart}`;
    }

    const yesterday = new Date(now);
    yesterday.setDate(now.getDate() - 1);
    const isYesterday =
      target.getFullYear() === yesterday.getFullYear() &&
      target.getMonth() === yesterday.getMonth() &&
      target.getDate() === yesterday.getDate();

    if (isYesterday) {
      return `Yesterday · ${timePart}`;
    }

    const datePart = new Intl.DateTimeFormat(undefined, {
      month: "short",
      day: "numeric",
      year:
        target.getFullYear() !== now.getFullYear() ? "numeric" : undefined,
    }).format(target);

    return `${datePart} · ${timePart}`;
  } catch {
    return new Date(timestamp).toLocaleString();
  }
}
