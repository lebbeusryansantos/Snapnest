"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Download,
  Folders,
  History,
  Images,
  Inbox,
  Info,
  LayoutGrid,
  Menu,
} from "lucide-react";
import {
  dispatchSnapnestNav,
  resolveNavTargetFromHash,
  Sidebar,
  type WorkspaceNavTarget,
} from "@/components/layout/Sidebar";
import { SnapnestLogo } from "@/components/ui/SnapnestLogo";
import { useDialogFocusTrap } from "@/hooks/useDialogFocusTrap";

interface AppShellProps {
  children: React.ReactNode;
}

interface TabletNavItem {
  id: "overview" | "all-screenshots" | "categories" | "uncategorized";
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  hashHref: string;
  routeHref: string;
}

const TABLET_NAV_ITEMS: readonly TabletNavItem[] = [
  {
    id: "overview",
    label: "Overview",
    icon: LayoutGrid,
    hashHref: "#overview-top",
    routeHref: "/",
  },
  {
    id: "all-screenshots",
    label: "Library",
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

export function AppShell({ children }: AppShellProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeHomeSection, setActiveHomeSection] =
    useState<WorkspaceNavTarget>("overview");
  const mobileDrawerRef = useRef<HTMLDivElement | null>(null);
  const pathname = usePathname();
  const isHome = pathname === "/";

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

  useDialogFocusTrap({
    isOpen: mobileMenuOpen,
    containerRef: mobileDrawerRef,
    onEscape: () => setMobileMenuOpen(false),
    lockBodyScroll: true,
  });

  // Close the mobile modal drawer automatically if the viewport widens to md+.
  useEffect(() => {
    if (!mobileMenuOpen || typeof window === "undefined") return;
    const mq = window.matchMedia("(min-width: 768px)");
    const handleChange = (event: MediaQueryListEvent) => {
      if (event.matches) setMobileMenuOpen(false);
    };
    mq.addEventListener("change", handleChange);
    return () => mq.removeEventListener("change", handleChange);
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
        <Link href="/" className="min-w-0">
          <SnapnestLogo size="sm" />
        </Link>
        <button
          type="button"
          id="mobile-nav-toggle"
          onClick={() => setMobileMenuOpen(true)}
          aria-expanded={mobileMenuOpen}
          aria-controls="mobile-navigation-drawer"
          aria-label="Open navigation menu"
          className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-control bg-surface px-3 py-1.5 text-sm font-medium text-ink hover:bg-subtle hover:border-control-hover transition-colors cursor-pointer"
        >
          <Menu className="h-4 w-4" aria-hidden="true" />
          <span>Menu</span>
        </button>
      </header>

      {/* Tablet compact top navigation bar (768px - 1023px) */}
      <header
        aria-label="Tablet navigation"
        className="sticky top-0 z-30 hidden md:flex lg:hidden flex-wrap items-center justify-between gap-2 border-b border-line bg-surface/95 backdrop-blur-xs px-4 py-2"
      >
        <Link href="/" className="shrink-0">
          <SnapnestLogo size="sm" />
        </Link>

        <nav
          aria-label="Compact navigation"
          className="flex flex-wrap items-center justify-end gap-1 min-w-0"
        >
          {TABLET_NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = isHome && activeHomeSection === item.id;
            const linkClass = isActive
              ? "inline-flex min-h-[38px] items-center gap-1 rounded-lg bg-brand-soft px-2 py-1 text-xs font-medium text-brand whitespace-nowrap"
              : "inline-flex min-h-[38px] items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-ink-secondary hover:bg-subtle hover:text-ink transition-colors whitespace-nowrap";

            if (isHome) {
              return (
                <a
                  key={item.id}
                  href={item.hashHref}
                  onClick={() => dispatchSnapnestNav(item.id)}
                  aria-current={isActive ? "page" : undefined}
                  className={linkClass}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{item.label}</span>
                </a>
              );
            }

            return (
              <Link key={item.id} href={item.routeHref} className={linkClass}>
                <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </Link>
            );
          })}

          <Link
            href="/about"
            aria-current={pathname === "/about" ? "page" : undefined}
            className={
              pathname === "/about"
                ? "inline-flex min-h-[38px] items-center gap-1 rounded-lg bg-brand-soft px-2 py-1 text-xs font-medium text-brand whitespace-nowrap"
                : "inline-flex min-h-[38px] items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-ink-secondary hover:bg-subtle hover:text-ink transition-colors whitespace-nowrap"
            }
          >
            <Info className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>About</span>
          </Link>

          <Link
            href="/updates"
            aria-current={pathname === "/updates" ? "page" : undefined}
            className={
              pathname === "/updates"
                ? "inline-flex min-h-[38px] items-center gap-1 rounded-lg bg-brand-soft px-2 py-1 text-xs font-medium text-brand whitespace-nowrap"
                : "inline-flex min-h-[38px] items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-ink-secondary hover:bg-subtle hover:text-ink transition-colors whitespace-nowrap"
            }
          >
            <History className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Updates</span>
          </Link>

          {isHome ? (
            <button
              type="button"
              onClick={() => dispatchSnapnestNav("export-zip")}
              className="inline-flex min-h-[38px] items-center gap-1 rounded-lg border border-control bg-surface px-2 py-1 text-xs font-medium text-ink hover:bg-subtle hover:border-control-hover transition-colors cursor-pointer whitespace-nowrap"
            >
              <Download
                className="h-3.5 w-3.5 shrink-0 text-brand"
                aria-hidden="true"
              />
              <span>Export</span>
            </button>
          ) : (
            <Link
              href="/#export-zip"
              className="inline-flex min-h-[38px] items-center gap-1 rounded-lg border border-control bg-surface px-2 py-1 text-xs font-medium text-ink hover:bg-subtle hover:border-control-hover transition-colors whitespace-nowrap"
            >
              <Download
                className="h-3.5 w-3.5 shrink-0 text-brand"
                aria-hidden="true"
              />
              <span>Export</span>
            </Link>
          )}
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
          <div
            ref={mobileDrawerRef}
            tabIndex={-1}
            className="relative z-10 w-72 max-w-[85vw] h-full border-r border-line shadow-lg overscroll-contain focus:outline-none"
          >
            <Sidebar
              showCloseButton
              onCloseMobile={() => setMobileMenuOpen(false)}
            />
          </div>
        </div>
      )}

      {/* Desktop & iPad Pro persistent sidebar (>= 1024px) */}
      <aside className="hidden lg:block lg:w-60 shrink-0 border-r border-line bg-surface lg:sticky lg:top-0 lg:h-screen">
        <Sidebar />
      </aside>

      {/* Main content */}
      <main
        id="main-content"
        tabIndex={-1}
        className="flex-1 min-w-0 px-4 py-4 sm:px-6 md:px-7 lg:px-8 lg:py-6 focus:outline-none"
      >
        <div id="overview-top" className="mx-auto w-full max-w-6xl">
          {children}
        </div>
      </main>
    </div>
  );
}
