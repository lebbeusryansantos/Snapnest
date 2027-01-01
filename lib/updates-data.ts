export interface MilestoneEntry {
  id: string;
  phase: string;
  title: string;
  status: "completed" | "planned";
  summary: string;
  highlights: readonly string[];
}

export const COMPLETED_MILESTONES: readonly MilestoneEntry[] = [
  {
    id: "phase-06",
    phase: "Phase 06",
    title: "Intelligent Classification, Gallery Refinement & Product Identity",
    status: "completed",
    summary:
      "Overhauled local AI classification from 2 starter categories to a balanced 13-category taxonomy, added user-created custom categories, introduced dense gallery browsing for large libraries, and added dedicated About and Updates pages.",
    highlights: [
      "Expanded built-in taxonomy to 13 categories (Chat Conversations, Gaming, Academics, Social Media, Photos & People, Events & Concerts, Work & Productivity, Shopping & Receipts, News & Articles, Documents & Notes, Memes & Entertainment, Travel & Places, and Other)",
      "Upgraded local CLIP classification with 39 balanced visual prompts, aggregated category scoring, margin and ratio uncertainty checks, and brief preview explanations",
      "Added user-created custom categories via Add Other with duplicate/empty validation, non-destructive IndexedDB v4 persistence, and safe reassignment before deletion",
      "Added explicit bulk reclassification for previously AI-sorted screenshots while preserving all manually reviewed decisions and multi-tab leases",
      "Added Small, Medium, and Large gallery density presets, a compact List view, 12 sorting options, and expanded category ZIP export with size estimates",
      "Published About and Updates pages to document Snapnest's architecture, local-first philosophy, and milestone history",
    ],
  },
  {
    id: "phase-05b",
    phase: "Phase 05B",
    title: "ZIP Export, Bulk Organization, Upload Sessions & Responsive Polish",
    status: "completed",
    summary:
      "Turned Snapnest into a full browser-local screenshot manager capable of organizing, exporting, and curating large libraries without relying on a backend.",
    highlights: [
      "Added browser-local lossless ZIP export (fflate STORE mode) packaging original full-resolution screenshots into category folders with collision-safe duplicate filenames",
      "Added multi-select bulk manual categorization in a single IndexedDB transaction and confirmed single/bulk deletion",
      "Added timestamped Upload Sessions (snapnest-db v3) distinguishing import batches from original file modification times",
      "Audited controls and refined responsive navigation and touch targets across desktop, tablet, and mobile viewports",
    ],
  },
  {
    id: "phase-05a",
    phase: "Phase 05A",
    title: "Gallery Search, Status Filters, Sorting & AI Lease Renewal",
    status: "completed",
    summary:
      "Made larger libraries fast to navigate and hardened long-running local AI batches against premature lease timeouts.",
    highlights: [
      "Added instant search across filenames, categories, and file formats",
      "Added classification status filters (AI classified, manually reviewed, pending, failed) and natural filename sorting",
      "Added periodic processing lease renewal during inference so slower devices complete batches cleanly",
    ],
  },
  {
    id: "phase-04",
    phase: "Phase 04",
    title: "Manual Protection Hardening & Multi-Tab Safety",
    status: "completed",
    summary:
      "Hardened local storage transactions so user edits always win over automated classification and concurrent browser tabs never corrupt state.",
    highlights: [
      "Enforced atomic IndexedDB manual-review protection blocking intermediate and final AI writes on manually reviewed records",
      "Added multi-tab processing leases and stale-owner detection across open Snapnest tabs",
      "Added transparent browser Cache API download and eviction disclosures for local CLIP model weights",
    ],
  },
  {
    id: "phase-03",
    phase: "Phase 03",
    title: "Browser-Local AI Screenshot Classification",
    status: "completed",
    summary:
      "Introduced on-device visual classification using CLIP inside a dedicated Web Worker with zero server-side image uploads.",
    highlights: [
      "Integrated Xenova/clip-vit-base-patch32 via Hugging Face Transformers.js inside a Web Worker",
      "Added WebGPU execution with automatic quantized WASM CPU fallback, progress tracking, cancellation, and retry controls",
      "Kept original image saving completely independent of AI model availability",
    ],
  },
  {
    id: "phase-02",
    phase: "Phase 02",
    title: "Local Screenshot Library & Thumbnail Pipeline",
    status: "completed",
    summary:
      "Built the browser-local IndexedDB storage layer and responsive gallery with separate thumbnail and original-blob stores.",
    highlights: [
      "Implemented snapnest-db in IndexedDB with separate metadata, full-resolution blob, and thumbnail stores",
      "Added multi-file upload validation (PNG, JPG, JPEG, WEBP), duplicate detection, and progressive gallery loading",
      "Added on-demand full-resolution preview modal with keyboard arrow navigation",
    ],
  },
  {
    id: "phase-01",
    phase: "Phase 01",
    title: "Dashboard Foundation & Calm Workspace Shell",
    status: "completed",
    summary:
      "Established Snapnest's visual identity, custom SVG logo, neutral design tokens, and responsive Next.js App Router layout.",
    highlights: [
      "Created the Snapnest brand mark, calm surface palette, and accessible focus states",
      "Built the responsive sidebar, tablet navigation bar, mobile drawer, and dashboard overview skeleton",
    ],
  },
] as const;

export const PLANNED_MILESTONES: readonly MilestoneEntry[] = [
  {
    id: "planned-category-tools",
    phase: "Planned",
    title: "Custom Category Rename & Merge Workflows",
    status: "planned",
    summary:
      "Give users lightweight tools to rename existing custom categories or merge two categories together without losing manual review status.",
    highlights: [
      "In-place renaming of custom categories (safe because Snapnest stores opaque category IDs rather than display names)",
      "One-step merge tool to consolidate overlapping custom collections",
    ],
  },
  {
    id: "planned-triage-shortcuts",
    phase: "Planned",
    title: "Keyboard-First Triage in Preview Mode",
    status: "planned",
    summary:
      "Speed up reviewing uncertain screenshots with optional single-key category shortcuts while stepping through the preview modal.",
    highlights: [
      "Quick category picker hotkey inside full-resolution preview",
      "Filter shortcut to step directly through Uncategorized or Failed AI items",
    ],
  },
  {
    id: "planned-local-ocr",
    phase: "Exploring",
    title: "Optional On-Device Text Search (Local OCR)",
    status: "planned",
    summary:
      "Evaluate lightweight browser-local text extraction so users can search words inside receipts, slides, and chat screenshots while staying 100% private.",
    highlights: [
      "Opt-in local worker pipeline with clear storage and performance guardrails",
      "Zero external APIs or cloud indexing",
    ],
  },
] as const;
