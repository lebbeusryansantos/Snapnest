import React from "react";
import {
  Briefcase,
  FileText,
  Gamepad2,
  GraduationCap,
  Inbox,
  MapPin,
  MessageSquare,
  Music,
  Newspaper,
  Share2,
  ShoppingBag,
  Smile,
  Tag,
  Camera,
  Shapes,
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
    iconBg: "bg-brand-soft",
    iconText: "text-brand",
    dot: "bg-brand",
    badge: "border-brand-border bg-brand-soft/95 text-brand",
  },
  sage: {
    iconBg: "bg-sage-soft",
    iconText: "text-sage",
    dot: "bg-sage",
    badge: "border-emerald-200/80 bg-sage-soft/95 text-sage",
  },
  indigo: {
    iconBg: "bg-indigo-50",
    iconText: "text-indigo-700",
    dot: "bg-indigo-600",
    badge: "border-indigo-200/80 bg-indigo-50/95 text-indigo-700",
  },
  sky: {
    iconBg: "bg-sky-50",
    iconText: "text-sky-700",
    dot: "bg-sky-600",
    badge: "border-sky-200/80 bg-sky-50/95 text-sky-700",
  },
  rose: {
    iconBg: "bg-rose-50",
    iconText: "text-rose-700",
    dot: "bg-rose-600",
    badge: "border-rose-200/80 bg-rose-50/95 text-rose-700",
  },
  violet: {
    iconBg: "bg-violet-50",
    iconText: "text-violet-700",
    dot: "bg-violet-600",
    badge: "border-violet-200/80 bg-violet-50/95 text-violet-700",
  },
  teal: {
    iconBg: "bg-teal-50",
    iconText: "text-teal-700",
    dot: "bg-teal-600",
    badge: "border-teal-200/80 bg-teal-50/95 text-teal-700",
  },
  amber: {
    iconBg: "bg-amber-50",
    iconText: "text-amber-800",
    dot: "bg-amber-600",
    badge: "border-amber-200/80 bg-amber-50/95 text-amber-800",
  },
  slate: {
    iconBg: "bg-slate-soft",
    iconText: "text-slate-accent",
    dot: "bg-slate-accent",
    badge: "border-line bg-surface/95 text-ink-secondary",
  },
  stone: {
    iconBg: "bg-stone-100",
    iconText: "text-stone-700",
    dot: "bg-stone-600",
    badge: "border-stone-200/90 bg-stone-100/95 text-stone-700",
  },
  orange: {
    iconBg: "bg-orange-50",
    iconText: "text-orange-700",
    dot: "bg-orange-600",
    badge: "border-orange-200/80 bg-orange-50/95 text-orange-700",
  },
  emerald: {
    iconBg: "bg-emerald-50",
    iconText: "text-emerald-700",
    dot: "bg-emerald-600",
    badge: "border-emerald-200/80 bg-emerald-50/95 text-emerald-700",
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
