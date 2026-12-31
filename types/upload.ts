export type SupportedImageMimeType =
  | "image/png"
  | "image/jpeg"
  | "image/webp";

export interface SelectedUploadFile {
  id: string;
  file: File;
  name: string;
  size: number;
  type: string;
  extensionLabel: string;
  lastModified: number;
}

export interface RejectedUploadFile {
  name: string;
  reason: string;
}

export interface FileValidationResult {
  accepted: SelectedUploadFile[];
  rejected: RejectedUploadFile[];
  duplicateCount: number;
  savedDuplicateCount: number;
  batchDuplicateCount: number;
}

export type CategoryAccent = "blue" | "sage" | "slate";

export interface CategoryPreviewItem {
  id: string;
  name: string;
  description: string;
  count: number;
  accent: CategoryAccent;
  iconName: "chat" | "gaming" | "uncategorized";
  badgeLabel?: string;
}

export interface OverviewStatItem {
  id: string;
  label: string;
  value: number;
  hint: string;
  iconName: "screenshots" | "categories" | "uncategorized";
}
