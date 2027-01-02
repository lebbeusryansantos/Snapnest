"use client";

import React, { useRef, useState } from "react";
import { AlertCircle, Plus, Tag, Trash2, X } from "lucide-react";
import { useDialogFocusTrap } from "@/hooks/useDialogFocusTrap";
import {
  CUSTOM_CATEGORY_MAX_LENGTH,
  SCREENSHOT_CATEGORIES,
  validateCustomCategoryName,
  type CategoryDefinition,
} from "@/lib/categories";
import type { CustomCategoryRecord } from "@/types/screenshot";

interface AddCategoryModalProps {
  isOpen: boolean;
  customCategories: readonly CustomCategoryRecord[];
  allCategories: readonly CategoryDefinition[];
  countsByCategory: Record<string, number>;
  contextLabel?: string | null;
  onClose: () => void;
  onCreateCategory: (name: string) => Promise<void>;
  onDeleteCategory: (
    categoryId: string,
    reassignToCategoryId?: string | null
  ) => Promise<void>;
}

export function AddCategoryModal({
  isOpen,
  customCategories,
  allCategories,
  countsByCategory,
  contextLabel,
  onClose,
  onCreateCategory,
  onDeleteCategory,
}: AddCategoryModalProps) {
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [name, setName] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);
  const [reassignTarget, setReassignTarget] = useState<string>("uncategorized");
  const [isDeleting, setIsDeleting] = useState(false);

  useDialogFocusTrap({
    isOpen,
    containerRef: dialogRef,
    initialFocusRef: inputRef,
    onEscape: onClose,
    canEscape: !isSubmitting && !isDeleting,
    lockBodyScroll: true,
  });

  if (!isOpen) return null;

  const liveValidation = name.trim()
    ? validateCustomCategoryName(name, customCategories)
    : null;

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (isSubmitting) return;

    const validation = validateCustomCategoryName(name, customCategories);
    if (!validation.valid) {
      setErrorMessage(validation.error);
      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);
    try {
      await onCreateCategory(validation.normalizedName);
      setName("");
      onClose();
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Could not create this custom category."
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleConfirmDelete(categoryId: string, count: number) {
    if (isDeleting) return;
    setIsDeleting(true);
    setErrorMessage(null);
    try {
      if (count > 0) {
        await onDeleteCategory(
          categoryId,
          reassignTarget === "uncategorized" ? null : reassignTarget
        );
      } else {
        await onDeleteCategory(categoryId);
      }
      setPendingDeleteId(null);
      setReassignTarget("uncategorized");
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Could not remove this custom category."
      );
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <div
      id="add-category-modal"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-category-title"
      className="fixed inset-0 z-[55] flex items-center justify-center p-4"
    >
      <div
        className="fixed inset-0 bg-ink/45 backdrop-blur-xs"
        aria-hidden="true"
        onClick={isSubmitting || isDeleting ? undefined : onClose}
      />

      <div
        ref={dialogRef}
        tabIndex={-1}
        className="relative z-10 flex max-h-[88vh] w-full max-w-md flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-xl focus:outline-none"
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <span
              aria-hidden="true"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand"
            >
              <Tag className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <h2
                id="add-category-title"
                className="text-base font-semibold text-ink"
              >
                Add Custom Category
              </h2>
              <p className="text-xs text-ink-muted">
                Create your own manual category when built-in ones don&apos;t fit
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={isSubmitting || isDeleting}
            onClick={onClose}
            aria-label="Close custom category dialog"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-control text-ink-secondary hover:bg-subtle hover:text-ink hover:border-control-hover disabled:opacity-40 cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto overscroll-contain px-5 py-4 space-y-5">
          <form onSubmit={(e) => void handleSubmit(e)} className="space-y-3">
            <div>
              <label
                htmlFor="custom-category-name-input"
                className="block text-xs font-semibold text-ink mb-1.5"
              >
                Category name
              </label>
              <input
                ref={inputRef}
                id="custom-category-name-input"
                type="text"
                maxLength={CUSTOM_CATEGORY_MAX_LENGTH}
                value={name}
                aria-invalid={
                  Boolean(errorMessage) ||
                  (liveValidation !== null && !liveValidation.valid)
                }
                aria-describedby={
                  errorMessage
                    ? "custom-category-error"
                    : liveValidation && !liveValidation.valid
                      ? "custom-category-validation"
                      : "custom-category-hint"
                }
                onChange={(event) => {
                  setName(event.target.value);
                  setErrorMessage(null);
                }}
                placeholder="e.g., Recipes, Design Inspo, Finance, Thesis"
                className="min-h-[40px] w-full rounded-lg border border-control bg-canvas px-3 py-2 text-sm text-ink placeholder:text-ink-muted hover:border-control-hover focus:border-brand transition-colors"
              />
              <div
                id="custom-category-hint"
                className="mt-1.5 flex items-center justify-between gap-2 text-[11px] text-ink-muted"
              >
                <span>
                  {contextLabel ??
                    "Custom categories are user-controlled and never created automatically by AI."}
                </span>
                <span className="font-mono shrink-0">
                  {name.trim().length}/{CUSTOM_CATEGORY_MAX_LENGTH}
                </span>
              </div>
            </div>

            {liveValidation && !liveValidation.valid && !errorMessage && (
              <p
                id="custom-category-validation"
                role="alert"
                className="text-xs text-warn-ink"
              >
                {liveValidation.error}
              </p>
            )}

            {errorMessage && (
              <div
                id="custom-category-error"
                role="alert"
                className="flex items-start gap-2 rounded-xl border border-warn-border bg-warn-soft px-3.5 py-2.5 text-xs text-warn-ink"
              >
                <AlertCircle
                  className="h-4 w-4 shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <span>{errorMessage}</span>
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                disabled={isSubmitting || isDeleting}
                onClick={onClose}
                className="min-h-[40px] rounded-lg border border-control bg-surface px-3.5 py-1.5 text-xs font-medium text-ink hover:bg-subtle hover:border-control-hover disabled:opacity-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                id="create-custom-category-submit"
                disabled={
                  isSubmitting ||
                  !name.trim() ||
                  (liveValidation !== null && !liveValidation.valid)
                }
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-brand px-4 py-1.5 text-xs font-medium text-white hover:bg-brand-hover disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>
                  {isSubmitting ? "Creating…" : "Create Category"}
                </span>
              </button>
            </div>
          </form>

          {/* Existing custom categories management */}
          {customCategories.length > 0 && (
            <div className="pt-4 border-t border-line space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                  Your Custom Categories ({customCategories.length})
                </h3>
              </div>

              <ul className="space-y-2">
                {customCategories.map((category) => {
                  const count = countsByCategory[category.id] ?? 0;
                  const isPendingDelete = pendingDeleteId === category.id;
                  const reassignmentOptions = allCategories.filter(
                    (c) => c.id !== category.id
                  );

                  return (
                    <li
                      key={category.id}
                      className="rounded-xl border border-line bg-canvas/70 px-3 py-2.5 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-ink">
                            {category.name}
                          </p>
                          <p className="text-[11px] text-ink-muted">
                            {count}{" "}
                            {count === 1 ? "screenshot" : "screenshots"}
                          </p>
                        </div>

                        {!isPendingDelete && (
                          <button
                            type="button"
                            disabled={isDeleting}
                            onClick={() => {
                              setPendingDeleteId(category.id);
                              setReassignTarget("uncategorized");
                              setErrorMessage(null);
                            }}
                            aria-label={`Remove custom category ${category.name}`}
                            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-ink-muted hover:bg-warn-soft hover:text-warn-ink transition-colors cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        )}
                      </div>

                      {isPendingDelete && (
                        <div className="rounded-lg border border-warn-border bg-warn-soft/70 p-2.5 space-y-2 text-xs text-warn-ink">
                          {count > 0 ? (
                            <>
                              <p className="leading-relaxed">
                                This category has{" "}
                                <span className="font-semibold">{count}</span>{" "}
                                {count === 1 ? "screenshot" : "screenshots"}.
                                Choose where to move{" "}
                                {count === 1 ? "it" : "them"} before removing
                                this category:
                              </p>
                              <label
                                htmlFor={`reassign-select-${category.id}`}
                                className="sr-only"
                              >
                                Reassign screenshots before deleting{" "}
                                {category.name}
                              </label>
                              <select
                                id={`reassign-select-${category.id}`}
                                value={reassignTarget}
                                onChange={(e) =>
                                  setReassignTarget(e.target.value)
                                }
                                className="min-h-[34px] w-full rounded-lg border border-warn-border bg-surface px-2.5 py-1 text-xs font-medium text-ink"
                              >
                                <option value="uncategorized">
                                  Uncategorized
                                </option>
                                {reassignmentOptions.map((option) => (
                                  <option key={option.id} value={option.id}>
                                    {option.name}
                                  </option>
                                ))}
                              </select>
                            </>
                          ) : (
                            <p>Remove empty category &ldquo;{category.name}&rdquo;?</p>
                          )}

                          <div className="flex items-center justify-end gap-2">
                            <button
                              type="button"
                              disabled={isDeleting}
                              onClick={() => setPendingDeleteId(null)}
                              className="rounded-lg border border-warn-border bg-surface px-2.5 py-1 font-medium text-ink hover:bg-subtle cursor-pointer"
                            >
                              Keep
                            </button>
                            <button
                              type="button"
                              disabled={isDeleting}
                              onClick={() =>
                                void handleConfirmDelete(category.id, count)
                              }
                              className="rounded-lg bg-warn-ink px-2.5 py-1 font-medium text-white hover:opacity-90 disabled:opacity-50 cursor-pointer"
                            >
                              {isDeleting
                                ? "Removing…"
                                : count > 0
                                  ? "Reassign & Remove"
                                  : "Remove"}
                            </button>
                          </div>
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          )}

          <p className="text-[11px] text-ink-muted leading-relaxed">
            Built-in categories ({SCREENSHOT_CATEGORIES.length}) are always
            available. Custom categories persist in local browser storage and
            appear across selectors, search, filters, and ZIP exports.
          </p>
        </div>
      </div>
    </div>
  );
}
