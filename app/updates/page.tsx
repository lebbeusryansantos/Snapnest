import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowLeft,
  CheckCircle2,
  Compass,
  History,
  Info,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import {
  COMPLETED_MILESTONES,
  PLANNED_MILESTONES,
} from "@/lib/updates-data";

export const metadata: Metadata = {
  title: "Updates — Snapnest",
  description:
    "Chronological development milestones, shipped improvements, and planned roadmap for Snapnest.",
};

export default function UpdatesPage() {
  return (
    <AppShell>
      <div className="space-y-8 pb-6">
        {/* Header */}
        <header className="border-b border-line pb-7 space-y-4">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-secondary hover:text-brand transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back to Screenshot Library</span>
          </Link>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div className="space-y-2 max-w-2xl">
              <div className="inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3 py-1 text-xs font-medium text-ink-secondary">
                <History className="h-3.5 w-3.5 text-brand" aria-hidden="true" />
                <span>Development Changelog</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-ink leading-tight">
                Updates &amp; Milestones
              </h1>
              <p className="text-sm sm:text-[15px] text-ink-secondary leading-relaxed">
                A transparent record of how Snapnest evolved from an initial
                dashboard prototype into a local-first screenshot manager.
                Completed milestones reflect shipped functionality; planned
                items are clearly marked separately.
              </p>
            </div>

            <Link
              href="/about"
              className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-lg border border-control bg-surface px-3.5 py-2 text-xs font-medium text-ink hover:bg-subtle hover:border-control-hover transition-colors"
            >
              <Info className="h-3.5 w-3.5 text-brand" aria-hidden="true" />
              <span>About Snapnest</span>
            </Link>
          </div>
        </header>

        {/* Completed timeline */}
        <section aria-labelledby="completed-milestones-heading" className="space-y-5">
          <div className="flex items-center justify-between gap-2">
            <h2
              id="completed-milestones-heading"
              className="text-sm font-semibold text-ink"
            >
              Completed Milestones
            </h2>
            <span className="text-xs text-ink-muted">
              {COMPLETED_MILESTONES.length} shipped phases · Newest first
            </span>
          </div>

          <ol className="relative space-y-4 before:absolute before:left-[15px] before:top-3 before:bottom-3 before:w-px before:bg-line">
            {COMPLETED_MILESTONES.map((milestone, index) => (
              <li key={milestone.id} className="relative pl-10">
                <span
                  aria-hidden="true"
                  className={`absolute left-0 top-4 inline-flex h-8 w-8 items-center justify-center rounded-full border ${
                    index === 0
                      ? "border-brand-border bg-brand-soft text-brand"
                      : "border-line bg-surface text-sage"
                  }`}
                >
                  <CheckCircle2 className="h-4 w-4" />
                </span>

                <article className="rounded-2xl border border-line bg-surface p-5 shadow-[0_1px_2px_rgba(28,32,38,0.03)] space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                          index === 0
                            ? "border-brand-border bg-brand-soft text-brand"
                            : "border-line bg-canvas text-ink-secondary"
                        }`}
                      >
                        {milestone.phase}
                      </span>
                      <h3 className="text-base font-semibold text-ink">
                        {milestone.title}
                      </h3>
                    </div>

                    <span className="inline-flex items-center gap-1 rounded-full border border-line bg-sage-soft px-2.5 py-0.5 text-[11px] font-medium text-sage">
                      Completed
                    </span>
                  </div>

                  <p className="text-xs sm:text-sm text-ink-secondary leading-relaxed">
                    {milestone.summary}
                  </p>

                  <ul className="space-y-1.5 pt-1 text-xs sm:text-[13px] text-ink-secondary">
                    {milestone.highlights.map((highlight) => (
                      <li key={highlight} className="flex items-start gap-2">
                        <span
                          aria-hidden="true"
                          className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-brand/70"
                        />
                        <span className="leading-relaxed">{highlight}</span>
                      </li>
                    ))}
                  </ul>
                </article>
              </li>
            ))}
          </ol>
        </section>

        {/* Planned / Exploring */}
        <section aria-labelledby="planned-milestones-heading" className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Compass className="h-4 w-4 text-ink-muted" aria-hidden="true" />
              <h2
                id="planned-milestones-heading"
                className="text-sm font-semibold text-ink"
              >
                Planned &amp; Exploring Next
              </h2>
            </div>
            <span className="text-xs text-ink-muted">Not yet implemented</span>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {PLANNED_MILESTONES.map((item) => (
              <article
                key={item.id}
                className="flex flex-col justify-between rounded-2xl border border-dashed border-line-strong bg-canvas/80 p-5 space-y-3"
              >
                <div className="space-y-2">
                  <span className="inline-flex items-center rounded-full border border-line bg-surface px-2.5 py-0.5 text-[11px] font-medium text-ink-muted">
                    {item.phase}
                  </span>
                  <h3 className="text-sm font-semibold text-ink leading-snug">
                    {item.title}
                  </h3>
                  <p className="text-xs text-ink-secondary leading-relaxed">
                    {item.summary}
                  </p>
                </div>

                <ul className="space-y-1 pt-2 border-t border-line text-[11px] text-ink-muted">
                  {item.highlights.map((highlight) => (
                    <li key={highlight} className="leading-relaxed">
                      · {highlight}
                    </li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
        </section>
      </div>
    </AppShell>
  );
}
