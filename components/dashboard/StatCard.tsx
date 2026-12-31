import React from "react";
import { Folders, Images, Inbox } from "lucide-react";
import type { OverviewStatItem } from "@/types/upload";

const STAT_ICONS = {
  screenshots: Images,
  categories: Folders,
  uncategorized: Inbox,
} as const;

interface StatCardProps {
  stat: OverviewStatItem;
}

export function StatCard({ stat }: StatCardProps) {
  const Icon = STAT_ICONS[stat.iconName];

  return (
    <article className="rounded-2xl border border-line bg-surface p-5 shadow-[0_1px_2px_rgba(28,32,38,0.03)]">
      <div className="flex items-center justify-between gap-2 min-w-0">
        <p className="text-sm font-medium text-ink-secondary truncate">
          {stat.label}
        </p>
        <span
          aria-hidden="true"
          className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-subtle text-ink-secondary"
        >
          <Icon className="h-4 w-4" />
        </span>
      </div>

      <p className="mt-3 text-3xl font-semibold tracking-tight text-ink tabular-nums">
        {stat.value}
      </p>
      <p className="mt-1 text-xs text-ink-muted">{stat.hint}</p>
    </article>
  );
}
