# Snapnest

**Every screenshot has a place.**

Snapnest is a personal, local-first screenshot organizer designed to help you collect, organize, and rediscover screenshots without clutter.

## Current Status — Phase 02 (Image Management & IndexedDB Persistence)

Phase 02 connects the Phase 01 dashboard and upload experience to browser-local IndexedDB storage (`snapnest-db`), turning Snapnest into a persistent local screenshot library.

### Implemented in Phases 01–02

- Snapnest branding, custom SVG logo, and calm neutral design tokens
- Responsive application shell (desktop sidebar, tablet compact top navigation, mobile drawer)
- Multi-file drag-and-drop and file picker supporting `PNG`, `JPG`, `JPEG`, and `WEBP`
- Duplicate detection (`name::size::lastModified`) across both staged selections and saved screenshots
- Explicit **Save Screenshots** workflow with non-blocking batch processing and live progress feedback
- Local thumbnail generation (`<= 320×320px`, aspect-ratio preserved) stored separately from full-resolution original blobs
- Persistent IndexedDB storage (`snapnest-db` v1) with `screenshots`, `imageBlobs`, and `thumbnails` object stores
- Responsive screenshot gallery with lazy thumbnail loading and automatic object URL revocation
- On-demand full-resolution screenshot preview modal (`Escape` and backdrop dismissible)
- Transactional screenshot deletion with confirmation dialog and live dashboard statistics

> **Local storage notice**: Screenshots are stored locally in your browser via IndexedDB. They are not synced across devices and browser storage is not a permanent cloud backup.

### Planned for Later Phases (Not Yet Implemented)

- **Phase 03**: Browser-based AI classification with Transformers.js and CLIP
- **Phase 04**: Search, category filtering, and manual category correction
- **Phase 05**: End-to-end testing, build verification, and deployment

## Tech Stack

- Next.js (App Router)
- React
- TypeScript
- Tailwind CSS
- Lucide React icons
- IndexedDB (browser-local persistence)

## Development

```bash
npm install
npm run dev
```

Open `http://localhost:3000` in your browser.
