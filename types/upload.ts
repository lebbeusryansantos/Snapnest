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

export type CategoryAccent =
  | "blue"
  | "sage"
  | "indigo"
  | "sky"
  | "rose"
  | "violet"
  | "teal"
  | "amber"
  | "slate"
  | "stone"
  | "orange"
  | "emerald";

export type CategoryIconName =
  | "chat"
  | "gaming"
  | "academics"
  | "social"
  | "photos"
  | "events"
  | "work"
  | "shopping"
  | "news"
  | "documents"
  | "memes"
  | "travel"
  | "other"
  | "custom"
  | "uncategorized";

export interface CategoryPreviewItem {
  id: string;
  name: string;
  description: string;
  count: number;
  accent: CategoryAccent;
  iconName: CategoryIconName;
  badgeLabel?: string;
  isCustom?: boolean;
}

export interface OverviewStatItem {
  id: string;
  label: string;
  value: number;
  hint: string;
  iconName: "screenshots" | "categories" | "uncategorized";
}
