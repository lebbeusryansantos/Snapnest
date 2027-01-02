"use client";

import React, { useRef, useState } from "react";
import { FolderOpen, UploadCloud } from "lucide-react";
import {
  FILE_INPUT_ACCEPT,
  SUPPORTED_FORMATS_LABEL,
} from "@/lib/file-validation";

interface UploadDropzoneProps {
  inputRef: React.RefObject<HTMLInputElement | null>;
  onFilesAdded: (files: FileList | File[]) => void;
  selectedCount: number;
  compact?: boolean;
  disabled?: boolean;
}

export function UploadDropzone({
  inputRef,
  onFilesAdded,
  selectedCount,
  compact = false,
  disabled = false,
}: UploadDropzoneProps) {
  const [isDragging, setIsDragging] = useState(false);
  const dragDepthRef = useRef(0);

  function handleDragEnter(event: React.DragEvent<HTMLDivElement>) {
    event.preventDefault();
    event.stopPropagation();
    if (disabled) return;
    dragDepthRef.current += 1;
    setIsDragging(true);
  }

  function handleDragOver(event: React.DragEvent<HTMLDivElement>) {
    event.preventDefault();
    event.stopPropagation();
    if (disabled) return;
    if (!isDragging) {
      setIsDragging(true);
    }
  }

  function handleDragLeave(event: React.DragEvent<HTMLDivElement>) {
    event.preventDefault();
    event.stopPropagation();
    if (disabled) return;
    dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
    if (dragDepthRef.current === 0) {
      setIsDragging(false);
    }
  }

  function handleDrop(event: React.DragEvent<HTMLDivElement>) {
    event.preventDefault();
    event.stopPropagation();
    dragDepthRef.current = 0;
    setIsDragging(false);
    if (disabled) return;

    if (event.dataTransfer.files && event.dataTransfer.files.length > 0) {
      onFilesAdded(event.dataTransfer.files);
    }
  }

  function handleInputChange(event: React.ChangeEvent<HTMLInputElement>) {
    if (disabled) return;
    if (event.target.files && event.target.files.length > 0) {
      onFilesAdded(event.target.files);
    }
    // Reset value so the same file can be re-selected after removal.
    event.target.value = "";
  }

  function openFilePicker() {
    if (disabled) return;
    inputRef.current?.click();
  }

  const fileInput = (
    <input
      ref={inputRef}
      id="screenshot-file-input"
      type="file"
      multiple
      disabled={disabled}
      accept={FILE_INPUT_ACCEPT}
      onChange={handleInputChange}
      aria-label="Select screenshot image files"
      className="sr-only"
    />
  );

  // Compact drop strip for populated libraries so screenshots stay above the fold
  if (compact) {
    return (
      <div
        id="upload-dropzone"
        onDragEnter={handleDragEnter}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`relative flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between rounded-xl border border-dashed px-3.5 py-2.5 transition-colors ${
          disabled
            ? "border-line bg-canvas/70 opacity-75"
            : isDragging
              ? "border-brand bg-brand-soft/75"
              : "border-control bg-surface/80 hover:border-brand hover:bg-surface"
        }`}
      >
        {fileInput}

        <div className="flex items-center gap-2.5 min-w-0">
          <span
            aria-hidden="true"
            className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-colors ${
              isDragging
                ? "bg-brand text-white"
                : "bg-brand-soft text-brand"
            }`}
          >
            <UploadCloud className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <p className="text-xs font-medium text-ink truncate">
              {isDragging
                ? "Release to add your screenshots"
                : "Drop screenshots here to add to your archive"}
            </p>
            <p className="text-[11px] text-ink-muted truncate">
              {SUPPORTED_FORMATS_LABEL} · Saved locally in this browser
            </p>
          </div>
        </div>

        <button
          type="button"
          id="browse-files-button"
          disabled={disabled}
          onClick={openFilePicker}
          className="inline-flex min-h-[34px] shrink-0 items-center justify-center gap-1.5 rounded-lg border border-control bg-surface px-3 py-1 text-xs font-medium text-ink hover:bg-subtle hover:border-control-hover disabled:opacity-60 transition-colors cursor-pointer"
        >
          <FolderOpen className="h-3.5 w-3.5 text-brand" aria-hidden="true" />
          <span>{selectedCount > 0 ? "Add More Files" : "Browse Files"}</span>
        </button>
      </div>
    );
  }

  // Roomier onboarding dropzone when the library is still empty
  return (
    <div
      id="upload-dropzone"
      onDragEnter={handleDragEnter}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={`relative rounded-xl border-2 border-dashed px-5 py-7 sm:py-8 text-center transition-colors ${
        disabled
          ? "border-line bg-canvas/70 opacity-75"
          : isDragging
            ? "border-brand bg-brand-soft/70"
            : "border-control bg-surface hover:border-brand/70 hover:bg-canvas/40"
      }`}
    >
      {fileInput}

      <div
        aria-hidden="true"
        className={`mx-auto flex h-10 w-10 items-center justify-center rounded-xl transition-colors ${
          isDragging ? "bg-brand text-white" : "bg-brand-soft text-brand"
        }`}
      >
        <UploadCloud className="h-5 w-5" />
      </div>

      <h2 className="mt-3 text-base font-semibold text-ink">
        {isDragging
          ? "Release to add your screenshots"
          : "Drop your screenshots here"}
      </h2>
      <p className="mt-1 text-xs sm:text-sm text-ink-secondary">
        Or browse files from your device to start your local archive.
      </p>

      <div className="mt-4 flex items-center justify-center">
        <button
          type="button"
          id="browse-files-button"
          disabled={disabled}
          onClick={openFilePicker}
          className="inline-flex min-h-[38px] items-center justify-center gap-2 rounded-lg bg-brand px-4 py-2 text-sm font-medium text-white shadow-[0_1px_2px_rgba(28,32,38,0.08)] hover:bg-brand-hover disabled:opacity-60 transition-colors cursor-pointer"
        >
          <FolderOpen className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{selectedCount > 0 ? "Add More Files" : "Browse Files"}</span>
        </button>
      </div>

      <p className="mt-3 text-xs text-ink-muted">
        Supported: <span className="font-medium text-ink-secondary">{SUPPORTED_FORMATS_LABEL}</span>{" "}
        · Stored locally in this browser, not synced to the cloud.
      </p>
    </div>
  );
}
