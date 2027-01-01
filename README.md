# Snapnest

**Every screenshot has a place.**

Snapnest is a personal, local-first screenshot organizer designed to help you collect, organize, and rediscover screenshots without clutter.

## Current Status — Phase 05B (Smart Organization, ZIP Export & Upload Sessions)

Phase 05B makes Snapnest genuinely practical for organizing large screenshot collections even without relying on AI: browser-local ZIP export into category folders, multi-select bulk categorization and bulk deletion, timestamped upload sessions, and responsive touch-friendly UX across desktop, iPad, and mobile.

### Implemented in Phases 01–05B

- Snapnest branding, custom SVG logo, and calm neutral design tokens
- Responsive application shell tested across desktop, laptop, iPad/tablet, and mobile viewports
- Multi-file drag-and-drop and file picker supporting `PNG`, `JPG`, `JPEG`, and `WEBP`
- Duplicate detection (`name::size::lastModified`) across staged selections and saved screenshots
- Explicit **Save Screenshots** workflow creating timestamped **Upload Sessions** (`snapnest-db` v3) distinguishable even when imports occur seconds apart
- Local thumbnail generation (`<= 320×320px`) stored separately from original full-resolution blobs
- Non-destructive IndexedDB schema (`snapnest-db` v3) with `screenshots`, `imageBlobs`, `thumbnails`, and `uploadSessions` object stores
- Browser-based CLIP zero-shot classification (`Xenova/clip-vit-base-patch32`) running in a Web Worker with WebGPU acceleration, WASM CPU fallback, cancellation, retry, and renewable multi-tab processing leases
- Individual and **bulk manual organization** (multi-select cards, Select All in filtered view, bulk move to `Chat Conversations` / `Gaming` / `Uncategorized`, and confirmed bulk deletion), with manual decisions protected from all intermediate and final AI status updates
- **Browser-local ZIP export** (`fflate` STORE mode) packaging original full-resolution screenshots into `Chat Conversations/`, `Gaming/`, and `Uncategorized/` folders with automatic duplicate filename disambiguation (`image (1).png`) and export progress
- Instant filename/category/format search, upload session filtering, classification status filtering, 6 natural sort modes, and on-demand full-resolution preview with `←` / `→` keyboard browsing

> **Privacy & local storage notice**: All screenshots, ZIP creation, and AI inference stay locally in your browser. The first time you run **Organize with AI**, an internet connection is required to download the quantized ONNX CLIP model weights (~126–154 MB) from Hugging Face Hub into the browser Cache API. Cached model files may need to be downloaded again if browser storage is cleared or evicted. Browser storage is local to your device and is not a permanent cloud backup.

## Tech Stack

- Next.js (App Router)
- React & TypeScript
- Tailwind CSS
- Lucide React icons
- IndexedDB (browser-local persistence)
- `fflate` (browser-local lossless ZIP creation)
- Hugging Face Transformers.js (`@huggingface/transformers`)

## Development

```bash
npm install
npm run dev
```

Open `http://localhost:3000` in your browser.
