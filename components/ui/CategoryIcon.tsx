import React from "react";
import {
  Briefcase,
  Camera,
  FileText,
  Gamepad2,
  GraduationCap,
  Inbox,
  MapPin,
  MessageSquare,
  Music,
  Newspaper,
  Shapes,
  Share2,
  ShoppingBag,
  Smile,
  Tag,
} from "lucide-react";
import type { CategoryAccent, CategoryIconName } from "@/types/upload";

export const CATEGORY_ICON_MAP: Record<
  CategoryIconName,
  React.ComponentType<{ className?: string }>
> = {
  chat: MessageSquare,
  gaming: Gamepad2,
  academics: GraduationCap,
  social: Share2,
  photos: Camera,
  events: Music,
  work: Briefcase,
  shopping: ShoppingBag,
  news: Newspaper,
  documents: FileText,
  memes: Smile,
  travel: MapPin,
  other: Shapes,
  custom: Tag,
  uncategorized: Inbox,
};

/**
 * Semantic token-backed category accent styles defined in `app/globals.css`
 * and verified in `lib/design-tokens.ts` (all fg/bg pairs >= 6.0:1).
 */
export const CATEGORY_ACCENT_STYLES: Record<
  CategoryAccent,
  {
    iconBg: string;
    iconText: string;
    dot: string;
    badge: string;
  }
> = {
  blue: {
    iconBg: "bg-cat-blue-bg",
    iconText: "text-cat-blue-fg",
    dot: "bg-cat-blue-fg",
    badge: "border-cat-blue-border bg-cat-blue-bg text-cat-blue-fg",
  },
  sage: {
    iconBg: "bg-cat-sage-bg",
    iconText: "text-cat-sage-fg",
    dot: "bg-cat-sage-fg",
    badge: "border-cat-sage-border bg-cat-sage-bg text-cat-sage-fg",
  },
  indigo: {
    iconBg: "bg-cat-indigo-bg",
    iconText: "text-cat-indigo-fg",
    dot: "bg-cat-indigo-fg",
    badge: "border-cat-indigo-border bg-cat-indigo-bg text-cat-indigo-fg",
  },
  sky: {
    iconBg: "bg-cat-sky-bg",
    iconText: "text-cat-sky-fg",
    dot: "bg-cat-sky-fg",
    badge: "border-cat-sky-border bg-cat-sky-bg text-cat-sky-fg",
  },
  rose: {
    iconBg: "bg-cat-rose-bg",
    iconText: "text-cat-rose-fg",
    dot: "bg-cat-rose-fg",
    badge: "border-cat-rose-border bg-cat-rose-bg text-cat-rose-fg",
  },
  violet: {
    iconBg: "bg-cat-violet-bg",
    iconText: "text-cat-violet-fg",
    dot: "bg-cat-violet-fg",
    badge: "border-cat-violet-border bg-cat-violet-bg text-cat-violet-fg",
  },
  teal: {
    iconBg: "bg-cat-teal-bg",
    iconText: "text-cat-teal-fg",
    dot: "bg-cat-teal-fg",
    badge: "border-cat-teal-border bg-cat-teal-bg text-cat-teal-fg",
  },
  amber: {
    iconBg: "bg-cat-amber-bg",
    iconText: "text-cat-amber-fg",
    dot: "bg-cat-amber-fg",
    badge: "border-cat-amber-border bg-cat-amber-bg text-cat-amber-fg",
  },
  slate: {
    iconBg: "bg-cat-slate-bg",
    iconText: "text-cat-slate-fg",
    dot: "bg-cat-slate-fg",
    badge: "border-cat-slate-border bg-cat-slate-bg text-cat-slate-fg",
  },
  stone: {
    iconBg: "bg-cat-stone-bg",
    iconText: "text-cat-stone-fg",
    dot: "bg-cat-stone-fg",
    badge: "border-cat-stone-border bg-cat-stone-bg text-cat-stone-fg",
  },
  orange: {
    iconBg: "bg-cat-orange-bg",
    iconText: "text-cat-orange-fg",
    dot: "bg-cat-orange-fg",
    badge: "border-cat-orange-border bg-cat-orange-bg text-cat-orange-fg",
  },
  emerald: {
    iconBg: "bg-cat-emerald-bg",
    iconText: "text-cat-emerald-fg",
    dot: "bg-cat-emerald-fg",
    badge: "border-cat-emerald-border bg-cat-emerald-bg text-cat-emerald-fg",
  },
};

export function CategoryIcon({
  iconName,
  className = "h-4 w-4",
}: {
  iconName: CategoryIconName;
  className?: string;
}) {
  const Icon = CATEGORY_ICON_MAP[iconName] ?? Inbox;
  return <Icon className={className} aria-hidden="true" />;
}
