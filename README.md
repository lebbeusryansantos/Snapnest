# Snapnest

**Every screenshot has a place.**

Snapnest is a personal, local-first screenshot organizer designed to help you collect, organize, and rediscover screenshots without clutter or cloud uploads.

## Current Status — Phase 06 (Intelligent Classification, Gallery Refinement & Product Identity)

Phase 06 expands Snapnest's browser-local CLIP classifier from 2 starter categories to a balanced 13-category taxonomy, adds user-created custom categories (`Add Other`), introduces dense gallery browsing (Small / Medium / Large + List view) and 12 sorting modes for large libraries, and adds dedicated **About** (`/about`) and **Updates** (`/updates`) pages.

### Implemented Across Phases 01–06

- Snapnest branding, custom SVG logo, calm neutral design tokens, and dedicated `/about` & `/updates` product pages
- Responsive application shell tested across desktop, laptop, tablet, and mobile viewports
- Multi-file drag-and-drop and file picker supporting `PNG`, `JPG`, `JPEG`, and `WEBP` with duplicate detection (`name::size::lastModified`)
- Explicit **Save Screenshots** workflow creating timestamped **Upload Sessions** distinguishable even when imports occur seconds apart
- Local thumbnail generation (`<= 320×320px`) stored separately from original full-resolution blobs in a non-destructive IndexedDB schema (`snapnest-db` v4: `screenshots`, `imageBlobs`, `thumbnails`, `uploadSessions`, `customCategories`)
- **Expanded 13-category local CLIP classification** (`Xenova/clip-vit-base-patch32` via Transformers.js in a Web Worker with WebGPU acceleration & WASM CPU fallback): 39 balanced visual prompts across 13 buckets, aggregated category scoring with margin/ratio uncertainty checks, preview explanations, and explicit bulk reclassification for previously AI-sorted items
- **Strict manual control & custom categories**: manually reviewed screenshots are never silently overwritten by AI; users can create custom categories via **Add Other** (stored by stable ID, protected against empty/duplicate names and accidental deletion when non-empty)
- **Gallery density, list view & 12 sort modes**: persisted Small / Medium / Large density presets, compact List view, progressive pagination, search (including custom category names), status/session/category filters, and multi-select bulk organization & confirmed deletion
- **Browser-local lossless ZIP export** (`fflate` STORE mode) packaging original full-resolution images into built-in, custom, and `Uncategorized/` folders with automatic duplicate filename numbering and size estimates

> **Privacy & local storage notice**: All screenshots, ZIP creation, and AI inference stay locally in your browser. The first time you run **Organize with AI**, an internet connection is required to download the quantized ONNX CLIP model weights (~126–154 MB) from Hugging Face Hub into the browser Cache API. Cached model files may need to be downloaded again if browser storage is cleared or evicted. Browser storage is local to your device and is not a permanent cloud backup.

## Tech Stack

- Next.js (App Router)
- React & TypeScript
- Tailwind CSS
- Lucide React icons
- IndexedDB (`snapnest-db` v4)
- `fflate` (browser-local lossless ZIP creation)
- Hugging Face Transformers.js (`@huggingface/transformers`)

## Development

```bash
npm install
npm run dev
```

Open `http://localhost:3000` in your browser.
