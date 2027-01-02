"use client";

import React, { useEffect, useState } from "react";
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

export type WorkspaceNavTarget =
  | "overview"
  | "all-screenshots"
  | "categories"
  | "uncategorized";

export function dispatchSnapnestNav(target: string): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(
    new CustomEvent("snapnest:navigate", { detail: { target } })
  );
}

export function resolveNavTargetFromHash(hash: string): WorkspaceNavTarget {
  if (hash === "#screenshot-gallery") return "all-screenshots";
  if (hash === "#collections-section") return "categories";
  if (hash === "#uncategorized") return "uncategorized";
  return "overview";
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
  const [activeHomeSection, setActiveHomeSection] =
    useState<WorkspaceNavTarget>("overview");

  useEffect(() => {
    if (!isHome || typeof window === "undefined") return;

    function handleNavEvent(event: Event) {
      const target = (event as CustomEvent<{ target?: string }>).detail?.target;
      if (
        target === "overview" ||
        target === "all-screenshots" ||
        target === "categories" ||
        target === "uncategorized"
      ) {
        setActiveHomeSection(target);
      }
    }

    function handleHashChange() {
      setActiveHomeSection(resolveNavTargetFromHash(window.location.hash));
    }

    handleHashChange();
    window.addEventListener("snapnest:navigate", handleNavEvent);
    window.addEventListener("hashchange", handleHashChange);
    return () => {
      window.removeEventListener("snapnest:navigate", handleNavEvent);
      window.removeEventListener("hashchange", handleHashChange);
    };
  }, [isHome]);

  const itemHeightClass = showCloseButton ? "min-h-[42px]" : "min-h-[36px]";

  return (
    <div className="flex h-full flex-col bg-surface">
      {/* Compact brand header */}
      <div className="flex items-center justify-between gap-2 px-4 py-3.5 border-b border-line">
        <Link
          href="/"
          onClick={() => onCloseMobile?.()}
          className="min-w-0 focus-visible:rounded-lg"
        >
          <SnapnestLogo size="sm" showTagline />
        </Link>
        {showCloseButton && onCloseMobile && (
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation menu"
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-control text-ink-secondary hover:bg-subtle hover:text-ink hover:border-control-hover transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
      </div>

      {/* Navigation: structured cleanly so Workspace, Tools, and Product fit at 1280x720 without scrolling */}
      <nav
        aria-label="Main navigation"
        className="flex-1 overflow-y-auto px-3 py-3 space-y-4"
      >
        <div>
          <p className="px-2.5 mb-1 text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
            Workspace
          </p>
          <ul className="space-y-0.5">
            {PRIMARY_NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = isHome && activeHomeSection === item.id;
              const itemClasses = isActive
                ? `flex ${itemHeightClass} items-center gap-2.5 rounded-lg bg-brand-soft px-2.5 py-1.5 text-[13px] font-medium text-brand transition-colors`
                : `flex ${itemHeightClass} items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-[13px] font-medium text-ink-secondary hover:bg-subtle hover:text-ink transition-colors`;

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

        <div className="pt-3 border-t border-line">
          <p className="px-2.5 mb-1 text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
            Tools
          </p>
          <ul className="space-y-0.5">
            <li>
              {isHome ? (
                <button
                  type="button"
                  id="sidebar-export-zip-button"
                  onClick={() => {
                    dispatchSnapnestNav("export-zip");
                    onCloseMobile?.();
                  }}
                  className={`flex ${itemHeightClass} w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-[13px] font-medium text-ink-secondary hover:bg-subtle hover:text-ink transition-colors cursor-pointer`}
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
                  className={`flex ${itemHeightClass} w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-[13px] font-medium text-ink-secondary hover:bg-subtle hover:text-ink transition-colors`}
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

        <div className="pt-3 border-t border-line">
          <p className="px-2.5 mb-1 text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
            Product
          </p>
          <ul className="space-y-0.5">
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
                        ? `flex ${itemHeightClass} items-center gap-2.5 rounded-lg bg-brand-soft px-2.5 py-1.5 text-[13px] font-medium text-brand transition-colors`
                        : `flex ${itemHeightClass} items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-[13px] font-medium text-ink-secondary hover:bg-subtle hover:text-ink transition-colors`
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

      {/* Condensed local-first status footer */}
      <div className="px-3.5 py-3 border-t border-line bg-canvas/70">
        <div className="flex items-center gap-1.5 text-xs font-medium text-ink">
          <HardDrive
            className="h-3.5 w-3.5 text-brand shrink-0"
            aria-hidden="true"
          />
          <span>Local-first &amp; private</span>
        </div>
        <p className="mt-0.5 text-[11px] text-ink-muted leading-snug">
          Stored in this browser only.{" "}
          <Link
            href="/about"
            onClick={() => onCloseMobile?.()}
            className="font-medium text-brand hover:underline"
          >
            How it works
          </Link>
        </p>
      </div>
    </div>
  );
}
