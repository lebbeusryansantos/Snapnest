"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Download,
  Folders,
  HardDrive,
  History,
  Images,
  Inbox,
  Info,
  LayoutGrid,
  X,
} from "lucide-react";
import { SnapnestLogo } from "@/components/ui/SnapnestLogo";

interface NavItemConfig {
  id: "overview" | "all-screenshots" | "categories" | "uncategorized";
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  hashHref: string;
  routeHref: string;
}

const PRIMARY_NAV_ITEMS: readonly NavItemConfig[] = [
  {
    id: "overview",
    label: "Overview",
    icon: LayoutGrid,
    hashHref: "#overview-top",
    routeHref: "/",
  },
  {
    id: "all-screenshots",
    label: "All Screenshots",
    icon: Images,
    hashHref: "#screenshot-gallery",
    routeHref: "/#screenshot-gallery",
  },
  {
    id: "categories",
    label: "Categories",
    icon: Folders,
    hashHref: "#collections-section",
    routeHref: "/#collections-section",
  },
  {
    id: "uncategorized",
    label: "Uncategorized",
    icon: Inbox,
    hashHref: "#uncategorized",
    routeHref: "/#uncategorized",
  },
];

const INFO_NAV_ITEMS = [
  {
    href: "/about",
    label: "About",
    icon: Info,
  },
  {
    href: "/updates",
    label: "Updates",
    icon: History,
  },
] as const;

export function dispatchSnapnestNav(target: string): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(
    new CustomEvent("snapnest:navigate", { detail: { target } })
  );
}

interface SidebarProps {
  onCloseMobile?: () => void;
  showCloseButton?: boolean;
}

export function Sidebar({
  onCloseMobile,
  showCloseButton = false,
}: SidebarProps) {
  const pathname = usePathname();
  const isHome = pathname === "/";

  return (
    <div className="flex h-full flex-col bg-surface">
      {/* Brand header */}
      <div className="flex items-center justify-between gap-2 px-5 py-5 border-b border-line">
        <Link
          href="/"
          onClick={() => onCloseMobile?.()}
          className="min-w-0 focus-visible:rounded-lg"
        >
          <SnapnestLogo showTagline />
        </Link>
        {showCloseButton && onCloseMobile && (
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation menu"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-ink-secondary hover:bg-subtle hover:text-ink transition-colors cursor-pointer"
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
              const isActive = isHome && item.id === "overview";
              const itemClasses = isActive
                ? "flex min-h-[40px] items-center gap-3 rounded-lg bg-brand-soft px-3 py-2 text-sm font-medium text-brand transition-colors"
                : "flex min-h-[40px] items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-ink-secondary hover:bg-subtle hover:text-ink transition-colors";

              if (isHome) {
                return (
                  <li key={item.id}>
                    <a
                      href={item.hashHref}
                      onClick={() => {
                        dispatchSnapnestNav(item.id);
                        onCloseMobile?.();
                      }}
                      aria-current={isActive ? "page" : undefined}
                      className={itemClasses}
                    >
                      <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span className="truncate">{item.label}</span>
                    </a>
                  </li>
                );
              }

              return (
                <li key={item.id}>
                  <Link
                    href={item.routeHref}
                    onClick={() => onCloseMobile?.()}
                    className={itemClasses}
                  >
                    <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span className="truncate">{item.label}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>

        <div>
          <p className="px-3 mb-2 text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
            Tools
          </p>
          <ul className="space-y-1">
            <li>
              {isHome ? (
                <button
                  type="button"
                  id="sidebar-export-zip-button"
                  onClick={() => {
                    dispatchSnapnestNav("export-zip");
                    onCloseMobile?.();
                  }}
                  className="flex min-h-[40px] w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-ink-secondary hover:bg-subtle hover:text-ink transition-colors cursor-pointer"
                >
                  <Download
                    className="h-4 w-4 shrink-0 text-brand"
                    aria-hidden="true"
                  />
                  <span className="truncate">Export ZIP</span>
                </button>
              ) : (
                <Link
                  href="/#export-zip"
                  id="sidebar-export-zip-button"
                  onClick={() => onCloseMobile?.()}
                  className="flex min-h-[40px] w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-ink-secondary hover:bg-subtle hover:text-ink transition-colors"
                >
                  <Download
                    className="h-4 w-4 shrink-0 text-brand"
                    aria-hidden="true"
                  />
                  <span className="truncate">Export ZIP</span>
                </Link>
              )}
            </li>
          </ul>
        </div>

        <div>
          <p className="px-3 mb-2 text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
            Product
          </p>
          <ul className="space-y-1">
            {INFO_NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = pathname === item.href;
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={() => onCloseMobile?.()}
                    aria-current={isActive ? "page" : undefined}
                    className={
                      isActive
                        ? "flex min-h-[40px] items-center gap-3 rounded-lg bg-brand-soft px-3 py-2 text-sm font-medium text-brand transition-colors"
                        : "flex min-h-[40px] items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-ink-secondary hover:bg-subtle hover:text-ink transition-colors"
                    }
                  >
                    <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span className="truncate">{item.label}</span>
                  </Link>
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
            Phase 06 · Smart Library
          </p>
        </div>
      </div>
    </div>
  );
}
