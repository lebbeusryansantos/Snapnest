# Snapnest

**Every screenshot has a place.**

Snapnest is a personal, local-first screenshot organizer designed to help you collect, organize, and rediscover screenshots without clutter.

## Current Status — Phase 04 (Search, Filtering & Refinement)

Phase 04 builds on Phases 01–03 (plus Phase 03.2 lease renewal and ownership race protection) with instant client-side search, status filtering, sorting, and lightbox keyboard navigation.

### Implemented in Phases 01–04

- Snapnest branding, custom SVG logo, and calm neutral design tokens
- Responsive application shell (desktop sidebar, tablet compact top navigation, mobile drawer)
- Multi-file drag-and-drop and file picker supporting `PNG`, `JPG`, `JPEG`, and `WEBP`
- Duplicate detection (`name::size::lastModified`) across staged selections and saved screenshots
- Explicit **Save Screenshots** workflow with non-blocking batch processing and live progress feedback
- Local thumbnail generation (`<= 320×320px`) stored separately from original full-resolution blobs
- Non-destructive IndexedDB schema (`snapnest-db` v2) with `screenshots`, `imageBlobs`, and `thumbnails` object stores
- Browser-based CLIP zero-shot classification (`Xenova/clip-vit-base-patch32`) running in a Web Worker with WebGPU acceleration and WASM CPU fallback
- Neutral anchor prompts plus configurable score threshold (`minMatchScore`) and margin (`minScoreMargin`) in `lib/categories.ts` so uncertain screenshots remain Uncategorized
- Explicit **Organize with AI** batch action with live progress, cancellation, retry of failed items, opt-in auto-classification for new uploads, and renewable multi-tab processing leases with owner verification
- Manual category corrections (`Chat Conversations`, `Gaming`, `Uncategorized`) protected from all intermediate and final AI status writes
- Live dashboard counts, clickable collection cards, instant filename/category/format search, status filtering (`All`, `AI classified`, `Manually reviewed`, `Pending AI`, `Failed AI`), sorting (newest/oldest, A–Z/Z–A, largest/smallest), on-demand full-resolution preview with `←` / `→` keyboard browsing, and transactional deletion

> **Privacy & local storage notice**: All screenshots and inference stay locally in your browser. The first time you run **Organize with AI**, an internet connection is required to download the quantized ONNX CLIP model weights (~126–154 MB) from Hugging Face Hub into the browser Cache API. Cached model files may need to be downloaded again if browser storage is cleared or evicted. Browser storage is local to your device and is not a permanent cloud backup.

### Planned for Later Phases (Not Yet Implemented)

- **Phase 05**: Final end-to-end real-machine testing, production deployment, and limitation documentation

## Tech Stack

- Next.js (App Router)
- React & TypeScript
- Tailwind CSS
- Lucide React icons
- IndexedDB (browser-local persistence)
- Hugging Face Transformers.js (`@huggingface/transformers`)

## Development

```bash
npm install
npm run dev
```

Open `http://localhost:3000` in your browser.
