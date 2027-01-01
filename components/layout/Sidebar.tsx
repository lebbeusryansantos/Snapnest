import React from "react";
import {
  Folders,
  HardDrive,
  Images,
  Inbox,
  LayoutGrid,
  Settings,
  X,
} from "lucide-react";
import { SnapnestLogo } from "@/components/ui/SnapnestLogo";

interface NavItemConfig {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  href?: string;
  active?: boolean;
  upcoming?: boolean;
  phaseHint?: string;
}

const PRIMARY_NAV_ITEMS: readonly NavItemConfig[] = [
  {
    id: "overview",
    label: "Overview",
    icon: LayoutGrid,
    active: true,
  },
  {
    id: "all-screenshots",
    label: "All Screenshots",
    icon: Images,
    href: "#screenshot-gallery",
  },
  {
    id: "categories",
    label: "Categories",
    icon: Folders,
    href: "#collections-section",
  },
  {
    id: "uncategorized",
    label: "Uncategorized",
    icon: Inbox,
    upcoming: true,
    phaseHint: "Dedicated view arrives in Phase 04",
  },
];

const SECONDARY_NAV_ITEMS: readonly NavItemConfig[] = [
  {
    id: "settings",
    label: "Settings",
    icon: Settings,
    upcoming: true,
    phaseHint: "Coming in a later phase",
  },
];

interface SidebarProps {
  onCloseMobile?: () => void;
  showCloseButton?: boolean;
}

export function Sidebar({
  onCloseMobile,
  showCloseButton = false,
}: SidebarProps) {
  return (
    <div className="flex h-full flex-col bg-surface">
      {/* Brand header */}
      <div className="flex items-center justify-between gap-2 px-5 py-5 border-b border-line">
        <SnapnestLogo showTagline />
        {showCloseButton && onCloseMobile && (
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation menu"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-ink-secondary hover:bg-subtle hover:text-ink transition-colors"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
      </div>

      {/* Navigation */}
      <nav
        aria-label="Main navigation"
        className="flex-1 overflow-y-auto px-3 py-5 space-y-6"
      >
        <div>
          <p className="px-3 mb-2 text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
            Workspace
          </p>
          <ul className="space-y-1">
            {PRIMARY_NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              if (item.active) {
                return (
                  <li key={item.id}>
                    <a
                      href={item.href ?? "#overview-top"}
                      onClick={onCloseMobile}
                      aria-current="page"
                      className="flex items-center gap-3 rounded-lg bg-brand-soft px-3 py-2 text-sm font-medium text-brand transition-colors"
                    >
                      <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span className="truncate">{item.label}</span>
                    </a>
                  </li>
                );
              }

              if (item.href && !item.upcoming) {
                return (
                  <li key={item.id}>
                    <a
                      href={item.href}
                      onClick={onCloseMobile}
                      className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-ink-secondary hover:bg-subtle hover:text-ink transition-colors"
                    >
                      <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span className="truncate">{item.label}</span>
                    </a>
                  </li>
                );
              }

              return (
                <li key={item.id}>
                  <span
                    role="link"
                    aria-disabled="true"
                    title={item.phaseHint}
                    className="flex items-center justify-between gap-2 rounded-lg px-3 py-2 text-sm text-ink-muted/85 cursor-not-allowed select-none"
                  >
                    <span className="flex items-center gap-3 min-w-0">
                      <Icon
                        className="h-4 w-4 shrink-0 text-ink-muted/70"
                        aria-hidden="true"
                      />
                      <span className="truncate">{item.label}</span>
                    </span>
                    <span className="shrink-0 rounded-md bg-subtle px-1.5 py-0.5 text-[10px] font-medium text-ink-muted">
                      Soon
                    </span>
                  </span>
                </li>
              );
            })}
          </ul>
        </div>

        <div>
          <p className="px-3 mb-2 text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
            Preferences
          </p>
          <ul className="space-y-1">
            {SECONDARY_NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <li key={item.id}>
                  <span
                    role="link"
                    aria-disabled="true"
                    title={item.phaseHint}
                    className="flex items-center justify-between gap-2 rounded-lg px-3 py-2 text-sm text-ink-muted/85 cursor-not-allowed select-none"
                  >
                    <span className="flex items-center gap-3 min-w-0">
                      <Icon
                        className="h-4 w-4 shrink-0 text-ink-muted/70"
                        aria-hidden="true"
                      />
                      <span className="truncate">{item.label}</span>
                    </span>
                    <span className="shrink-0 rounded-md bg-subtle px-1.5 py-0.5 text-[10px] font-medium text-ink-muted">
                      Soon
                    </span>
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      </nav>

      {/* Local-first footer */}
      <div className="p-4 border-t border-line">
        <div className="rounded-xl bg-canvas border border-line px-3.5 py-3">
          <div className="flex items-center gap-2 text-xs font-medium text-ink">
            <HardDrive
              className="h-3.5 w-3.5 text-brand shrink-0"
              aria-hidden="true"
            />
            <span>Local-first &amp; private</span>
          </div>
          <p className="mt-1 text-xs text-ink-secondary leading-relaxed">
            Screenshots stay in this browser. First AI run downloads ~126–154 MB
            of CLIP weights into browser cache (re-downloaded if cleared or
            evicted).
          </p>
          <p className="mt-2 text-[11px] font-medium text-ink-muted">
            Phase 03 · Local AI
          </p>
        </div>
      </div>
    </div>
  );
}
