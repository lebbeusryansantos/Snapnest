# Snapnest

**Every screenshot has a place.**

Snapnest is a personal, local-first screenshot organizer designed to help you collect, organize, and rediscover screenshots without clutter.

## Current Status — Phase 03 (AI-Powered Screenshot Classification)

Phase 03 adds local, browser-based screenshot classification using Hugging Face Transformers.js and `Xenova/clip-vit-base-patch32` inside a dedicated Web Worker.

### Implemented in Phases 01–03

- Snapnest branding, custom SVG logo, and calm neutral design tokens
- Responsive application shell (desktop sidebar, tablet compact top navigation, mobile drawer)
- Multi-file drag-and-drop and file picker supporting `PNG`, `JPG`, `JPEG`, and `WEBP`
- Duplicate detection (`name::size::lastModified`) across staged selections and saved screenshots
- Explicit **Save Screenshots** workflow with non-blocking batch processing and live progress feedback
- Local thumbnail generation (`<= 320×320px`) stored separately from original full-resolution blobs
- Non-destructive IndexedDB schema (`snapnest-db` v2) with `screenshots`, `imageBlobs`, and `thumbnails` object stores
- Browser-based CLIP zero-shot classification (`Xenova/clip-vit-base-patch32`) running in a Web Worker with WebGPU acceleration and WASM CPU fallback
- Neutral anchor prompts plus configurable score threshold (`minMatchScore`) and margin (`minScoreMargin`) in `lib/categories.ts` so uncertain screenshots remain Uncategorized
- Explicit **Organize with AI** batch action with live progress, cancellation, retry of failed items, and opt-in auto-classification for new uploads
- Manual category corrections (`Chat Conversations`, `Gaming`, `Uncategorized`) protected from automatic AI overwrites
- Live dashboard counts, clickable collection cards, category filter tabs, on-demand full-resolution preview, and transactional deletion

> **Privacy & local storage notice**: All screenshots and inference stay locally in your browser. The first time you run **Organize with AI**, an internet connection is required to download the quantized ONNX CLIP model weights (~126–154 MB) from Hugging Face Hub into the browser Cache API. Cached model files may need to be downloaded again if browser storage is cleared or evicted. Browser storage is local to your device and is not a permanent cloud backup.

### Planned for Later Phases (Not Yet Implemented)

- **Phase 04**: Search, refined filtering/navigation views, and UX polish
- **Phase 05**: End-to-end testing, production deployment, and limitation documentation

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
