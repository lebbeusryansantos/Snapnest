import React from "react";
import {
  CATEGORY_ACCENT_STYLES,
  CategoryIcon,
} from "@/components/ui/CategoryIcon";
import type { CategoryPreviewItem } from "@/types/upload";

interface CategoryCardProps {
  category: CategoryPreviewItem;
  isSelected?: boolean;
  compact?: boolean;
  onSelect?: () => void;
}

export function CategoryCard({
  category,
  isSelected = false,
  compact = false,
  onSelect,
}: CategoryCardProps) {
  const accent = CATEGORY_ACCENT_STYLES[category.accent];

  const cardBody = compact ? (
    <div className="flex items-center justify-between gap-3">
      <div className="flex items-center gap-2.5 min-w-0">
        <span
          aria-hidden="true"
          className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${accent.iconBg} ${accent.iconText}`}
        >
          <CategoryIcon iconName={category.iconName} className="h-4 w-4" />
        </span>
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 min-w-0">
            <h3 className="truncate text-sm font-semibold text-ink leading-snug">
              {category.name}
            </h3>
            {category.isCustom && (
              <span className="shrink-0 rounded-full border border-line bg-canvas px-1.5 py-0.5 text-[10px] font-medium text-ink-muted">
                Custom
              </span>
            )}
          </div>
          <p className="truncate text-[11px] text-ink-secondary">
            {category.description}
          </p>
        </div>
      </div>

      <span className="shrink-0 rounded-full border border-line bg-canvas px-2.5 py-0.5 text-xs font-semibold font-mono text-ink tabular-nums">
        {category.count}
      </span>
    </div>
  ) : (
    <>
      <div>
        <div className="flex items-start justify-between gap-3">
          <span
            aria-hidden="true"
            className={`inline-flex h-10 w-10 items-center justify-center rounded-xl ${accent.iconBg} ${accent.iconText}`}
          >
            <CategoryIcon iconName={category.iconName} className="h-5 w-5" />
          </span>

          {(category.badgeLabel || category.isCustom) && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-canvas px-2.5 py-0.5 text-[11px] font-medium text-ink-muted">
              <span
                aria-hidden="true"
                className={`h-1.5 w-1.5 rounded-full ${accent.dot}`}
              />
              {category.badgeLabel ?? "Custom"}
            </span>
          )}
        </div>

        <h3 className="mt-3.5 text-[15px] font-semibold text-ink leading-snug truncate">
          {category.name}
        </h3>
        <p className="mt-1 text-xs text-ink-secondary leading-relaxed line-clamp-2">
          {category.description}
        </p>
      </div>

      <div className="mt-3.5 pt-3 border-t border-line flex items-baseline justify-between gap-2">
        <span className="text-lg font-semibold text-ink tabular-nums">
          {category.count}
        </span>
        <span className="text-xs text-ink-muted">
          {category.count === 1 ? "screenshot" : "screenshots"}
        </span>
      </div>
    </>
  );

  if (onSelect) {
    return (
      <button
        type="button"
        onClick={onSelect}
        aria-pressed={isSelected}
        className={`flex flex-col justify-between rounded-2xl border text-left transition-colors cursor-pointer shadow-[0_1px_2px_rgba(28,32,38,0.03)] ${
          compact ? "p-3.5" : "p-4"
        } ${
          isSelected
            ? "border-brand bg-brand-soft/35 ring-1 ring-brand/30"
            : "border-line bg-surface hover:border-line-strong"
        }`}
      >
        {cardBody}
      </button>
    );
  }

  return (
    <article
      className={`flex flex-col justify-between rounded-2xl border border-line bg-surface shadow-[0_1px_2px_rgba(28,32,38,0.03)] ${
        compact ? "p-3.5" : "p-4"
      }`}
    >
      {cardBody}
    </article>
  );
}
