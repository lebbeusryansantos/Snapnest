import React from "react";
import { Gamepad2, Inbox, MessageSquare } from "lucide-react";
import type { CategoryAccent, CategoryPreviewItem } from "@/types/upload";

const CATEGORY_ICONS = {
  chat: MessageSquare,
  gaming: Gamepad2,
  uncategorized: Inbox,
} as const;

const ACCENT_STYLES: Record<
  CategoryAccent,
  {
    iconBg: string;
    iconText: string;
    dot: string;
  }
> = {
  blue: {
    iconBg: "bg-brand-soft",
    iconText: "text-brand",
    dot: "bg-brand",
  },
  sage: {
    iconBg: "bg-sage-soft",
    iconText: "text-sage",
    dot: "bg-sage",
  },
  slate: {
    iconBg: "bg-slate-soft",
    iconText: "text-slate-accent",
    dot: "bg-slate-accent",
  },
};

interface CategoryCardProps {
  category: CategoryPreviewItem;
}

export function CategoryCard({ category }: CategoryCardProps) {
  const Icon = CATEGORY_ICONS[category.iconName];
  const accent = ACCENT_STYLES[category.accent];

  return (
    <article className="flex flex-col justify-between rounded-2xl border border-line bg-surface p-5 shadow-[0_1px_2px_rgba(28,32,38,0.03)]">
      <div>
        <div className="flex items-start justify-between gap-3">
          <span
            aria-hidden="true"
            className={`inline-flex h-10 w-10 items-center justify-center rounded-xl ${accent.iconBg} ${accent.iconText}`}
          >
            <Icon className="h-5 w-5" />
          </span>

          <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-canvas px-2.5 py-0.5 text-[11px] font-medium text-ink-muted">
            <span
              aria-hidden="true"
              className={`h-1.5 w-1.5 rounded-full ${accent.dot}`}
            />
            {category.badgeLabel ?? "Preview"}
          </span>
        </div>

        <h3 className="mt-4 text-[15px] font-semibold text-ink leading-snug">
          {category.name}
        </h3>
        <p className="mt-1 text-xs text-ink-secondary leading-relaxed">
          {category.description}
        </p>
      </div>

      <div className="mt-4 pt-3.5 border-t border-line flex items-baseline justify-between gap-2">
        <span className="text-lg font-semibold text-ink tabular-nums">
          {category.count}
        </span>
        <span className="text-xs text-ink-muted">
          {category.count === 1 ? "screenshot" : "screenshots"}
        </span>
      </div>
    </article>
  );
}
