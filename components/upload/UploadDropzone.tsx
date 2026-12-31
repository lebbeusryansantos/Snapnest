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
  disabled?: boolean;
}

export function UploadDropzone({
  inputRef,
  onFilesAdded,
  selectedCount,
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

  return (
    <div
      id="upload-dropzone"
      onDragEnter={handleDragEnter}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={`relative rounded-2xl border-2 border-dashed px-6 py-9 sm:py-11 text-center transition-colors ${
        disabled
          ? "border-line bg-canvas/70 opacity-75"
          : isDragging
            ? "border-brand bg-brand-soft/70"
            : "border-line-strong bg-surface hover:border-brand/55 hover:bg-canvas/50"
      }`}
    >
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

      <div
        aria-hidden="true"
        className={`mx-auto flex h-12 w-12 items-center justify-center rounded-2xl transition-colors ${
          isDragging ? "bg-brand text-white" : "bg-brand-soft text-brand"
        }`}
      >
        <UploadCloud className="h-6 w-6" />
      </div>

      <h3 className="mt-4 text-base sm:text-[17px] font-semibold text-ink">
        {isDragging
          ? "Release to add your screenshots"
          : "Drop your screenshots here"}
      </h3>
      <p className="mt-1 text-sm text-ink-secondary">
        Or browse files from your device.
      </p>

      <div className="mt-5 flex flex-col sm:flex-row items-center justify-center gap-3">
        <button
          type="button"
          id="browse-files-button"
          disabled={disabled}
          onClick={openFilePicker}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand px-4 py-2.5 text-sm font-medium text-white shadow-[0_1px_2px_rgba(28,32,38,0.08)] hover:bg-brand-hover disabled:opacity-60 transition-colors cursor-pointer"
        >
          <FolderOpen className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{selectedCount > 0 ? "Add More Files" : "Browse Files"}</span>
        </button>
      </div>

      <p className="mt-4 text-xs text-ink-muted">
        Supported formats:{" "}
        <span className="font-medium text-ink-secondary">
          {SUPPORTED_FORMATS_LABEL}
        </span>
      </p>
      <p className="mt-1 text-[11px] text-ink-muted">
        Saved locally in this browser · Not synced across devices or backed up
        to the cloud.
      </p>
    </div>
  );
}
