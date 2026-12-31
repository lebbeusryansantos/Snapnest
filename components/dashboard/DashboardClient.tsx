"use client";

import React, { useRef, useState } from "react";
import { CategoryCard } from "@/components/dashboard/CategoryCard";
import { EmptyState } from "@/components/dashboard/EmptyState";
import { Header } from "@/components/dashboard/Header";
import { StatCard } from "@/components/dashboard/StatCard";
import { SelectedFileList } from "@/components/upload/SelectedFileList";
import { UploadDropzone } from "@/components/upload/UploadDropzone";
import { validateSelectedFiles } from "@/lib/file-validation";
import type {
  CategoryPreviewItem,
  OverviewStatItem,
  RejectedUploadFile,
  SelectedUploadFile,
} from "@/types/upload";

const INITIAL_STATS: readonly OverviewStatItem[] = [
  {
    id: "total-screenshots",
    label: "Total Screenshots",
    value: 0,
    hint: "No screenshots saved yet",
    iconName: "screenshots",
  },
  {
    id: "categories",
    label: "Categories",
    value: 0,
    hint: "Active collections",
    iconName: "categories",
  },
  {
    id: "uncategorized",
    label: "Uncategorized",
    value: 0,
    hint: "Waiting to be sorted",
    iconName: "uncategorized",
  },
];

const PROPOSED_CATEGORIES: readonly CategoryPreviewItem[] = [
  {
    id: "chat-conversations",
    name: "Chat Conversations",
    description: "Messages, DMs, and everyday chat threads.",
    count: 0,
    accent: "blue",
    iconName: "chat",
  },
  {
    id: "gaming",
    name: "Gaming",
    description: "Match results, loadouts, and gameplay highlights.",
    count: 0,
    accent: "sage",
    iconName: "gaming",
  },
  {
    id: "uncategorized",
    name: "Uncategorized",
    description: "Screenshots waiting for automatic or manual grouping.",
    count: 0,
    accent: "slate",
    iconName: "uncategorized",
  },
];

export function DashboardClient() {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const uploadSectionRef = useRef<HTMLElement | null>(null);

  const [selectedFiles, setSelectedFiles] = useState<SelectedUploadFile[]>([]);
  const [rejectedFiles, setRejectedFiles] = useState<RejectedUploadFile[]>([]);
  const [duplicateCount, setDuplicateCount] = useState(0);

  function handleTriggerUpload() {
    uploadSectionRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "nearest",
    });
    fileInputRef.current?.click();
  }

  function handleFilesAdded(incomingFiles: FileList | File[]) {
    const result = validateSelectedFiles(incomingFiles, selectedFiles);

    if (result.accepted.length > 0) {
      setSelectedFiles((prev) => [...prev, ...result.accepted]);
    }
    setRejectedFiles(result.rejected);
    setDuplicateCount(result.duplicateCount);
  }

  function handleRemoveFile(id: string) {
    setSelectedFiles((prev) => prev.filter((item) => item.id !== id));
  }

  function handleClearAll() {
    setSelectedFiles([]);
    setRejectedFiles([]);
    setDuplicateCount(0);
  }

  function handleDismissAlerts() {
    setRejectedFiles([]);
    setDuplicateCount(0);
  }

  return (
    <div className="space-y-8">
      <Header onUploadClick={handleTriggerUpload} />

      {/* Overview statistics */}
      <section aria-labelledby="overview-stats-heading">
        <div className="mb-3.5 flex items-center justify-between gap-2">
          <h2
            id="overview-stats-heading"
            className="text-sm font-semibold text-ink"
          >
            Overview
          </h2>
          <span className="text-xs text-ink-muted">Local library status</span>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          {INITIAL_STATS.map((stat) => (
            <StatCard key={stat.id} stat={stat} />
          ))}
        </div>
      </section>

      {/* Proposed category previews */}
      <section aria-labelledby="collections-heading">
        <div className="mb-3.5 flex flex-wrap items-baseline justify-between gap-2">
          <h2
            id="collections-heading"
            className="text-sm font-semibold text-ink"
          >
            Your Collections
          </h2>
          <p className="text-xs text-ink-muted">
            Interface preview · Persistent collections arrive in Phases 02–03
          </p>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          {PROPOSED_CATEGORIES.map((category) => (
            <CategoryCard key={category.id} category={category} />
          ))}
        </div>
      </section>

      {/* Upload interface */}
      <section
        ref={uploadSectionRef}
        aria-labelledby="upload-section-heading"
        className="space-y-4"
      >
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2
            id="upload-section-heading"
            className="text-sm font-semibold text-ink"
          >
            Upload Screenshots
          </h2>
          <p className="text-xs text-ink-muted">
            Select multiple images to preview your upload queue
          </p>
        </div>

        <UploadDropzone
          inputRef={fileInputRef}
          onFilesAdded={handleFilesAdded}
          selectedCount={selectedFiles.length}
        />

        <SelectedFileList
          files={selectedFiles}
          rejectedFiles={rejectedFiles}
          duplicateCount={duplicateCount}
          onRemoveFile={handleRemoveFile}
          onClearAll={handleClearAll}
          onDismissAlerts={handleDismissAlerts}
        />
      </section>

      {/* Recent uploads empty state */}
      <section aria-labelledby="recent-uploads-heading">
        <div className="mb-3.5 flex flex-wrap items-baseline justify-between gap-2">
          <h2
            id="recent-uploads-heading"
            className="text-sm font-semibold text-ink"
          >
            Recent Uploads
          </h2>
          <span className="text-xs text-ink-muted">Saved screenshots</span>
        </div>
        <EmptyState
          stagedCount={selectedFiles.length}
          onUploadClick={handleTriggerUpload}
        />
      </section>
    </div>
  );
}
