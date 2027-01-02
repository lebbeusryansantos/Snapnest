import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Cpu,
  FolderArchive,
  HardDrive,
  History,
  Layers,
  ShieldCheck,
  Sparkles,
  UserCheck,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { SnapnestLogo } from "@/components/ui/SnapnestLogo";
import { AI_MODEL_CONFIG, SCREENSHOT_CATEGORIES } from "@/lib/categories";

export const metadata: Metadata = {
  title: "About — Snapnest",
  description:
    "How Snapnest organizes everyday screenshots locally in your browser with on-device CLIP classification, manual control, and zero cloud uploads.",
};

const TECH_STACK = [
  {
    name: "Next.js & React",
    role: "App Router foundation, fast client transitions, and responsive UI architecture.",
  },
  {
    name: "TypeScript & Tailwind CSS",
    role: "Strict end-to-end typing and a calm, readable workspace design system.",
  },
  {
    name: "IndexedDB (snapnest-db)",
    role: "Non-destructive browser-local storage separating metadata, thumbnails, originals, sessions, and custom categories.",
  },
  {
    name: "Transformers.js (CLIP)",
    role: `On-device ${AI_MODEL_CONFIG.modelId} running in a Web Worker via WebGPU with automatic quantized WASM fallback.`,
  },
  {
    name: "fflate (STORE mode)",
    role: "Browser-local lossless ZIP archive creation preserving original full-resolution image bytes.",
  },
  {
    name: "Lucide Icons",
    role: "Consistent visual cues across categories, density controls, and navigation.",
  },
] as const;

export default function AboutPage() {
  return (
    <AppShell>
      <div className="space-y-8 pb-6">
        {/* Top breadcrumb & hero */}
        <header className="border-b border-line pb-7 space-y-4">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-secondary hover:text-brand transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back to Screenshot Library</span>
          </Link>

          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="space-y-2 max-w-2xl">
              <div className="inline-flex items-center gap-2 rounded-full border border-brand-border bg-brand-soft px-3 py-1 text-xs font-medium text-brand">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Local-First Screenshot Organizer</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-ink leading-tight">
                A calmer way to keep hundreds of everyday screenshots organized.
              </h1>
              <p className="text-sm sm:text-[15px] text-ink-secondary leading-relaxed">
                Snapnest started from a simple frustration: screenshots capture
                real life — lecture slides, chat replies, receipts, concert
                schedules, game moments, memes — yet almost every device dumps
                them into one endless camera roll. Snapnest gives them a
                private, structured home right inside your browser.
              </p>
            </div>

            <div className="shrink-0">
              <SnapnestLogo showTagline />
            </div>
          </div>
        </header>

        {/* Core pillars */}
        <section aria-labelledby="pillars-heading" className="space-y-4">
          <h2 id="pillars-heading" className="text-sm font-semibold text-ink">
            What Snapnest Is Built Around
          </h2>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <article className="rounded-2xl border border-line bg-surface p-5 shadow-[0_1px_2px_rgba(28,32,38,0.03)] space-y-2.5">
              <span
                aria-hidden="true"
                className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-brand-soft text-brand"
              >
                <HardDrive className="h-4 w-4" />
              </span>
              <h3 className="text-[15px] font-semibold text-ink">
                Privacy-first &amp; browser-local
              </h3>
              <p className="text-xs sm:text-sm text-ink-secondary leading-relaxed">
                Your screenshots never leave your device. Originals, compact
                thumbnails, upload sessions, and custom categories are stored
                locally in IndexedDB, and ZIP archives are assembled directly in
                your browser with zero backend uploads.
              </p>
            </article>

            <article className="rounded-2xl border border-line bg-surface p-5 shadow-[0_1px_2px_rgba(28,32,38,0.03)] space-y-2.5">
              <span
                aria-hidden="true"
                className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-cat-indigo-bg text-cat-indigo-fg"
              >
                <Cpu className="h-4 w-4" />
              </span>
              <h3 className="text-[15px] font-semibold text-ink">
                On-device CLIP classification
              </h3>
              <p className="text-xs sm:text-sm text-ink-secondary leading-relaxed">
                When you choose to run AI organization, Snapnest loads a
                quantized CLIP vision-language model inside a Web Worker using
                WebGPU when available (or WASM CPU fallback). It compares each
                screenshot against multiple visual prompts across{" "}
                {SCREENSHOT_CATEGORIES.length} built-in categories.
              </p>
            </article>

            <article className="rounded-2xl border border-line bg-surface p-5 shadow-[0_1px_2px_rgba(28,32,38,0.03)] space-y-2.5">
              <span
                aria-hidden="true"
                className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-sage-soft text-sage"
              >
                <UserCheck className="h-4 w-4" />
              </span>
              <h3 className="text-[15px] font-semibold text-ink">
                Manual control always wins
              </h3>
              <p className="text-xs sm:text-sm text-ink-secondary leading-relaxed">
                AI is treated as a helpful starting point, not an authority.
                Whenever visual signals are ambiguous, Snapnest keeps the
                screenshot Uncategorized instead of forcing a guess — and once
                you categorize a screenshot manually, automatic AI runs never
                silently overwrite your choice.
              </p>
            </article>

            <article className="rounded-2xl border border-line bg-surface p-5 shadow-[0_1px_2px_rgba(28,32,38,0.03)] space-y-2.5">
              <span
                aria-hidden="true"
                className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-cat-amber-bg text-cat-amber-fg"
              >
                <FolderArchive className="h-4 w-4" />
              </span>
              <h3 className="text-[15px] font-semibold text-ink">
                No lock-in — export originals anytime
              </h3>
              <p className="text-xs sm:text-sm text-ink-secondary leading-relaxed">
                Your library is always portable. Export the whole collection, a
                single category, or a selected batch into a clean ZIP archive
                with category folders and original unmodified image bytes.
              </p>
            </article>
          </div>
        </section>

        {/* Honest AI & Storage explanation */}
        <section
          aria-labelledby="how-ai-works-heading"
          className="rounded-2xl border border-line bg-surface p-6 shadow-[0_1px_2px_rgba(28,32,38,0.03)] space-y-4"
        >
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="h-4 w-4 text-brand shrink-0" aria-hidden="true" />
            <h2
              id="how-ai-works-heading"
              className="text-base font-semibold text-ink"
            >
              How the Local AI &amp; Storage Design Works
            </h2>
          </div>

          <div className="space-y-3 text-sm text-ink-secondary leading-relaxed">
            <p>
              CLIP works by measuring visual similarity between an image and a
              set of descriptive text prompts. Because similarity scores are
              relative rankings rather than verified accuracy guarantees,
              Snapnest intentionally avoids presenting them as certainty
              percentages. Instead, Phase 06 uses multiple balanced visual
              descriptions per category, checks both score strength and margin
              against competing categories, and surfaces brief plain-language
              cues in the preview modal.
            </p>
            <p>
              On the first AI run, your browser downloads approximately{" "}
              {AI_MODEL_CONFIG.approxWebgpuSizeMb}–
              {AI_MODEL_CONFIG.approxWasmSizeMb} MB of quantized ONNX weights
              from Hugging Face Hub into the browser Cache API. Subsequent runs
              reuse that local cache unless your browser clears or evicts site
              storage. Because IndexedDB lives inside your current browser
              profile, Snapnest recommends exporting periodic ZIP backups for
              screenshots you never want to lose.
            </p>
          </div>
        </section>

        {/* Tech stack */}
        <section aria-labelledby="tech-stack-heading" className="space-y-4">
          <div className="flex items-center gap-2">
            <Layers className="h-4 w-4 text-brand" aria-hidden="true" />
            <h2 id="tech-stack-heading" className="text-sm font-semibold text-ink">
              Technologies Behind Snapnest
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {TECH_STACK.map((item) => (
              <div
                key={item.name}
                className="rounded-xl border border-line bg-surface p-4 space-y-1"
              >
                <h3 className="text-sm font-semibold text-ink">{item.name}</h3>
                <p className="text-xs text-ink-secondary leading-relaxed">
                  {item.role}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Development philosophy */}
        <section
          aria-labelledby="philosophy-heading"
          className="rounded-2xl border border-line bg-canvas p-6 space-y-3"
        >
          <h2 id="philosophy-heading" className="text-base font-semibold text-ink">
            Development Philosophy
          </h2>
          <p className="text-sm text-ink-secondary leading-relaxed">
            Snapnest is built iteratively against real everyday screenshot
            libraries — hundreds of mixed captures from phones, laptops, games,
            chats, and study sessions. When testing revealed that a 2-category
            classifier mislabeled unrelated screenshots as Gaming, or that large
            cards made browsing 600+ screenshots tedious, the architecture
            evolved directly to fix those real bottlenecks: non-destructive
            IndexedDB migrations, multi-tab leases, dense grid and list views,
            custom categories, and a broader 13-category visual taxonomy.
          </p>

          <div className="pt-2 flex flex-wrap items-center gap-3">
            <Link
              href="/"
              className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-brand px-4 py-2 text-sm font-medium text-white hover:bg-brand-hover transition-colors"
            >
              <span>Open Your Library</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              href="/updates"
              className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-control bg-surface px-4 py-2 text-sm font-medium text-ink hover:bg-subtle hover:border-control-hover transition-colors"
            >
              <History className="h-4 w-4 text-brand" aria-hidden="true" />
              <span>View Development Updates</span>
            </Link>
          </div>
        </section>
      </div>
    </AppShell>
  );
}
