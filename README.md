# Snapnest

**Every screenshot has a place.**

Snapnest is a personal, local-first screenshot organizer designed to help you collect, organize, and rediscover screenshots without clutter.

## Current Status — Phase 01 (Foundation & Dashboard)

This milestone establishes the visual identity, responsive application shell, overview dashboard, and client-side upload selection experience.

### Implemented in Phase 01

- Snapnest branding, custom SVG logo, and calm neutral design tokens
- Responsive application shell with persistent desktop/tablet sidebar and collapsible mobile navigation drawer
- Dashboard header, honest empty-state overview statistics, proposed category preview cards, and recent uploads empty state
- Multi-file drag-and-drop upload zone and file picker supporting `PNG`, `JPG`, `JPEG`, and `WEBP`
- Client-side file type validation, duplicate detection, per-file removal, and selection reset

### Planned for Later Phases (Not Yet Implemented)

- **Phase 02**: Persistent local storage with IndexedDB, thumbnail gallery, preview, and delete
- **Phase 03**: Browser-based AI classification with Transformers.js and CLIP
- **Phase 04**: Search, category filtering, and manual category correction
- **Phase 05**: End-to-end testing, build verification, and deployment

## Tech Stack

- Next.js (App Router)
- React
- TypeScript
- Tailwind CSS
- Lucide React icons

## Development

```bash
npm install
npm run dev
```

Open `http://localhost:3000` in your browser.
