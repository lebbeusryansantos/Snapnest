"use client";

import React, { useEffect, useState } from "react";
import {
  Download,
  Folders,
  Images,
  Inbox,
  LayoutGrid,
  Menu,
} from "lucide-react";
import { dispatchSnapnestNav, Sidebar } from "@/components/layout/Sidebar";
import { SnapnestLogo } from "@/components/ui/SnapnestLogo";

interface AppShellProps {
  children: React.ReactNode;
}

interface TabletNavItem {
  id: "overview" | "all-screenshots" | "categories" | "uncategorized";
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  href: string;
  active?: boolean;
}

const TABLET_NAV_ITEMS: readonly TabletNavItem[] = [
  {
    id: "overview",
    label: "Overview",
    icon: LayoutGrid,
    href: "#overview-top",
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
    href: "#uncategorized",
  },
];

export function AppShell({ children }: AppShellProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    if (!mobileMenuOpen) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setMobileMenuOpen(false);
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [mobileMenuOpen]);

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-canvas text-ink">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-brand focus:px-3.5 focus:py-2 focus:text-sm focus:font-medium focus:text-white"
      >
        Skip to main content
      </a>

      {/* Mobile compact header (< 768px) */}
      <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-line bg-surface/95 backdrop-blur-xs px-4 py-3 md:hidden">
        <SnapnestLogo size="sm" />
        <button
          type="button"
          id="mobile-nav-toggle"
          onClick={() => setMobileMenuOpen(true)}
          aria-expanded={mobileMenuOpen}
          aria-controls="mobile-navigation-drawer"
          aria-label="Open navigation menu"
          className="inline-flex min-h-[38px] items-center gap-2 rounded-lg border border-line bg-surface px-3 py-1.5 text-sm font-medium text-ink hover:bg-subtle transition-colors cursor-pointer"
        >
          <Menu className="h-4 w-4" aria-hidden="true" />
          <span>Menu</span>
        </button>
      </header>

      {/* Tablet compact top navigation bar (768px - 1023px) */}
      <header
        aria-label="Tablet navigation"
        className="sticky top-0 z-30 hidden md:flex lg:hidden items-center justify-between gap-3 border-b border-line bg-surface/95 backdrop-blur-xs px-5 py-3"
      >
        <SnapnestLogo size="sm" />

        <nav aria-label="Compact navigation" className="flex items-center gap-1">
          {TABLET_NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            if (item.active) {
              return (
                <a
                  key={item.id}
                  href={item.href}
                  onClick={() => dispatchSnapnestNav(item.id)}
                  aria-current="page"
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-brand-soft px-2.5 py-1.5 text-xs font-medium text-brand"
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{item.label}</span>
                </a>
              );
            }

            return (
              <a
                key={item.id}
                href={item.href}
                onClick={() => dispatchSnapnestNav(item.id)}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-ink-secondary hover:bg-subtle hover:text-ink transition-colors"
              >
                <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </a>
            );
          })}

          <button
            type="button"
            onClick={() => dispatchSnapnestNav("export-zip")}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-line bg-surface px-2.5 py-1.5 text-xs font-medium text-ink hover:bg-subtle transition-colors cursor-pointer"
          >
            <Download className="h-3.5 w-3.5 shrink-0 text-brand" aria-hidden="true" />
            <span>Export</span>
          </button>
        </nav>
      </header>

      {/* Mobile slide-over drawer */}
      {mobileMenuOpen && (
        <div
          id="mobile-navigation-drawer"
          role="dialog"
          aria-modal="true"
          aria-label="Snapnest navigation"
          className="fixed inset-0 z-40 flex md:hidden"
        >
          <div
            className="fixed inset-0 bg-ink/30 transition-opacity"
            aria-hidden="true"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative z-10 w-72 max-w-[85vw] h-full border-r border-line shadow-lg">
            <Sidebar
              showCloseButton
              onCloseMobile={() => setMobileMenuOpen(false)}
            />
          </div>
        </div>
      )}

      {/* Desktop & iPad Pro persistent sidebar (>= 1024px) */}
      <aside className="hidden lg:block lg:w-64 shrink-0 border-r border-line bg-surface lg:sticky lg:top-0 lg:h-screen">
        <Sidebar />
      </aside>

      {/* Main content */}
      <main
        id="main-content"
        className="flex-1 min-w-0 px-4 py-6 sm:px-6 md:px-8 lg:px-8 xl:px-10 lg:py-9"
      >
        <div id="overview-top" className="mx-auto w-full max-w-5xl">
          {children}
        </div>
      </main>
    </div>
  );
}
