# Snapnest Design System (`DESIGN.md`)

This document captures Snapnest's implemented visual language, semantic tokens, gallery-first layout conventions, and accessibility foundation across **Phase 07A–07C**. It reflects only tokens, components, and behaviors currently implemented in the codebase (`app/globals.css`, `lib/design-tokens.ts`, `components/ui/CategoryIcon.tsx`, `lib/a11y/focus-trap.ts`, `hooks/useDialogFocusTrap.ts`, and dashboard/gallery components).

---

## 1. Design Philosophy

Snapnest is a personal, browser-local digital screenshot archive—not a generic multi-tenant SaaS dashboard.

- **Warm-paper & steel-blue palette:** Quiet neutral backgrounds keep screenshots as the primary visual content.
- **Clarity through contrast and spacing:** Hierarchy relies on deep charcoal primary text, readable warm-slate secondary/muted ink, clean typographic rhythm, and purposeful spacing rather than decorative effects.
- **Restraint over ornament:** No unnecessary gradients, glassmorphism decoration, or motion gimmicks.
- **Accessible by default:** Text contrast, interactive control boundaries, keyboard navigation, modal focus containment, and reduced-motion preferences are engineered as first-class primitives.

---

## 2. Color Palette & Semantic Tokens

All core tokens are defined as CSS custom properties in `app/globals.css`, mapped to Tailwind v4 theme utilities via `@theme inline`, and mirrored in `lib/design-tokens.ts` for automated contrast verification.

### Surfaces

| CSS Variable | Tailwind Utility | Hex | Role |
|---|---|---|---|
| `--bg-canvas` | `bg-canvas` | `#f7f7f4` | Primary warm-paper page background and recessed wells |
| `--bg-surface` | `bg-surface` | `#ffffff` | Elevated cards, dialogs, sidebar, and form inputs |
| `--bg-subtle` | `bg-subtle` | `#f1f2ee` | Hover fills, secondary badges, and subtle containers |

### Typography Hierarchy (WCAG 2.2 SC 1.4.3)

| CSS Variable | Tailwind Utility | Hex | Contrast vs. `#ffffff` / `#f7f7f4` / `#f1f2ee` | Role |
|---|---|---|---|---|
| `--text-primary` | `text-ink` | `#1c2026` | 16.36:1 / 15.24:1 / 14.55:1 | Headings, primary labels, filenames |
| `--text-secondary` | `text-ink-secondary` | `#58606d` | 6.35:1 / 5.91:1 / 5.64:1 | Body copy, descriptions, nav items |
| `--text-muted` | `text-ink-muted` | `#5d6572` | 5.88:1 / 5.48:1 / 5.23:1 | Metadata, timestamps, hints, placeholders |

All three text levels exceed WCAG 2.2 AA (`>= 4.5:1`) on every standard surface.

### Structural Separators vs. Interactive Control Boundaries (WCAG 2.2 SC 1.4.11)

| CSS Variable | Tailwind Utility | Hex | Contrast vs. `#ffffff` / `#f7f7f4` / `#f1f2ee` | Role |
|---|---|---|---|---|
| `--border-subtle` | `border-line` | `#e5e5df` | 1.26:1 (structural only) | Section hairlines, card dividers, table rows |
| `--border-strong` | `border-line-strong` | `#d4d6ce` | 1.47:1 (structural only) | Card hover borders, dashed upload dropzone |
| `--border-control` | `border-control` | `#7f8690` | 3.67:1 / 3.42:1 / 3.27:1 | Inputs, `<select>`, unchecked checkboxes, outline buttons |
| `--border-control-hover` | `border-control-hover` | `#5d6572` | 5.88:1 / 5.48:1 / 5.23:1 | Interactive control hover borders |

> Rule: Use `border-control` whenever a visible border identifies an interactive control boundary (text inputs, selects, checkboxes, secondary buttons). Reserve `border-line` and `border-line-strong` for structural separators.

### Brand & Status Accents

| CSS Variable | Tailwind Utility | Hex | Verified Contrast | Role |
|---|---|---|---|---|
| `--accent-primary` | `bg-brand` / `text-brand` | `#3b6cb7` | 5.23:1 (`#fff` on brand & brand on `#fff`), 4.73:1 on `--accent-primary-soft` | Primary actions, active navigation, focus rings |
| `--accent-primary-hover` | `bg-brand-hover` | `#305aa0` | 6.78:1 (`#fff` on hover) | Primary button hover |
| `--accent-primary-soft` | `bg-brand-soft` | `#eef4fc` | — | Active nav pills, selected control tint |
| `--accent-primary-border` | `border-brand-border` | `#cedef5` | — | Tinted callout/banner borders |
| `--accent-sage` | `text-sage` / `bg-sage` | `#3d7a5a` | 5.08:1 on `#fff`, 4.61:1 on `--accent-sage-soft` | Completion/ready status, Gaming accent |
| `--accent-sage-soft` | `bg-sage-soft` | `#edf6f1` | — | Success/ready banner & badge tint |
| `--warning-text` | `text-warn-ink` / `bg-warn-ink` | `#9a4a0c` | 5.84:1 on `--warning-soft`, 6.25:1 (`#fff` on `warn-ink`) | Destructive confirmations, warnings, AI failures |
| `--warning-soft` | `bg-warn-soft` | `#fef6ec` | — | Warning/error callout surface |
| `--warning-border` | `border-warn-border` | `#f3d5ad` | — | Warning/error callout border |

---

## 3. Consolidated Category Accent Tokens

All 12 category accents are defined in `app/globals.css` (`--cat-<name>-bg`, `--cat-<name>-fg`, `--cat-<name>-border`), exposed via Tailwind `@theme inline`, and consumed through `CATEGORY_ACCENT_STYLES` in `components/ui/CategoryIcon.tsx` (zero raw Tailwind rainbow classes).

Every foreground (`fg`) color passes **>= 6.0:1** against both its tinted badge background (`bg`) and `#ffffff`:

| Accent | `--cat-*-bg` | `--cat-*-fg` | `--cat-*-border` | Contrast (`fg` on `bg`) |
|---|---|---|---|---|
| `blue` | `#eef4fc` | `#2f5ba3` | `#c5d8f3` | 6.03:1 |
| `sage` | `#edf6f1` | `#2f664a` | `#c3dfcf` | 6.11:1 |
| `indigo` | `#eef0fb` | `#3d469e` | `#cdd2f3` | 7.20:1 |
| `sky` | `#ebf5fa` | `#1f5f82` | `#c0dfee` | 6.29:1 |
| `rose` | `#fbf0f2` | `#99324b` | `#ecc8d0` | 6.47:1 |
| `violet` | `#f3effb` | `#5b3b96` | `#d8ccf0` | 7.39:1 |
| `teal` | `#ebf6f5` | `#1d6360` | `#bedfd9` | 6.33:1 |
| `amber` | `#fcf4e6` | `#824c0c` | `#ebd3a7` | 6.43:1 |
| `slate` | `#eff1f4` | `#4b5461` | `#d2d7df` | 6.77:1 |
| `stone` | `#f2f1ed` | `#545049` | `#d7d4cc` | 7.09:1 |
| `orange` | `#fcf2ea` | `#964212` | `#eccbb3` | 6.17:1 |
| `emerald` | `#ebf6ef` | `#256642` | `#c0e1cc` | 6.20:1 |

---

## 4. Typography, Spacing & Radius Conventions

- **Primary UI font:** `Plus Jakarta Sans` (`--font-plus-jakarta`), weights `400`, `500`, `600`, `700`.
- **Technical / numeric font:** `Geist Mono` (`--font-geist-mono`) for file sizes, dimensions, counts, and progress percentages, paired with `tabular-nums` for aligned numeric columns.
- **Type scale:**
  - Page `h1`: `24px–30px` (`text-2xl sm:text-[28px]` / `sm:text-3xl`), `font-semibold`, `tracking-tight`, `leading-tight`.
  - Section `h2`: `14px–16px` (`text-sm` / `text-base`), `font-semibold`.
  - Card titles / `h3`: `13px–15px`, `font-medium` or `font-semibold`, truncated cleanly with `min-w-0` on flex parents.
  - Metadata / labels: `11px–12px` (`text-[11px]` / `text-xs`), always rendered at WCAG AA contrast (`text-ink-secondary` or `text-ink-muted`).
- **Spacing & containers:** Centered main workspace (`max-w-6xl`), compact gallery-first section rhythm (`space-y-3`), single-row scrollable category and upload-session rails (`.rail-scroll`), and card internal padding `p-2.5` to `p-4`.
- **Corner radii:**
  - Interactive buttons, inputs, selects, and compact controls: `rounded-lg` (`8px`).
  - Cards, panels, and utility strips: `rounded-xl` (`12px`).
  - Modal dialogs: `rounded-2xl` (`16px`).
  - Filter pills and status badges: `rounded-full`.
- **Touch targets:** Primary actions, toolbar inputs/selects, bulk actions, and modal close/navigation buttons use `min-h-[38px]`–`min-h-[40px]` (`h-10 w-10` on modal icon actions), while compact utility chips and dismiss buttons use `min-h-[32px]`–`min-h-[36px]`.
- **Browser surface details:** Authored `::selection` tint (`--accent-primary-soft`), thin scrollbars, `text-wrap: balance` on `h1`/`h2`, and `tabular-nums` for counts, file sizes, and dimensions.

---

## 5. Interactive Controls & Focus Indicators

- **Primary buttons:** Solid `bg-brand text-white hover:bg-brand-hover` with clear disabled states (`disabled:opacity-50 disabled:cursor-not-allowed`).
- **Secondary / outline buttons:** `border-control bg-surface text-ink hover:bg-subtle hover:border-control-hover`.
- **Destructive buttons:** `bg-warn-ink text-white` (confirmations) or `border-warn-border bg-warn-soft text-warn-ink` (triggers).
- **Inputs & selects:** `border-control bg-surface` (or `bg-canvas` inside cards/modals), `hover:border-control-hover`, `focus:border-brand`, `caret-color: var(--accent-primary)`.
- **Focus rings:** Global `*:focus-visible { outline: 2px solid var(--accent-primary); outline-offset: 2px; }` ensures keyboard focus is unmistakably visible across all buttons, links, selects, inputs, and checkboxes without showing rings on pointer click.

---

## 6. Dialog & Drawer Accessibility Contract

All five modal/drawer experiences (`ScreenshotPreview`, `ExportZipDialog`, `AddCategoryModal`, `DeleteConfirmDialog`, and the mobile navigation drawer in `AppShell`) share `useDialogFocusTrap` (`hooks/useDialogFocusTrap.ts`) backed by `lib/a11y/focus-trap.ts`:

1. **Initial focus:** Moves focus once into the opened dialog (`initialFocusRef` when specified—e.g. Cancel button on `DeleteConfirmDialog`, name input on `AddCategoryModal`, Close button on `ScreenshotPreview`—otherwise the first focusable control or the dialog panel itself).
2. **No focus stealing:** Internal updates (such as stepping `←`/`→` inside `ScreenshotPreview` or progress updates during ZIP export) do not re-trigger initial focus.
3. **Containment without nested traps:** A module-level dialog stack guarantees only the topmost open dialog intercepts `Tab`, `Shift+Tab`, and `Escape` (e.g., opening `DeleteConfirmDialog` or `AddCategoryModal` over `ScreenshotPreview` traps focus cleanly in the top dialog and restores it to `ScreenshotPreview` on close).
4. **Focus restoration & deleted-trigger fallback:** Restores focus to the triggering element on close; if the trigger was removed from the DOM (such as deleting a screenshot card), falls back cleanly to `#main-content` (`tabIndex={-1}`).
5. **Scroll containment:** Scrollable modal regions and the mobile drawer apply `overscroll-contain` (`overscroll-behavior: contain`) alongside reference-counted `document.body` scroll locking.
6. **Responsive drawer hygiene:** The mobile navigation drawer automatically closes if the viewport widens to `>= 768px` (`md`), preventing focus from remaining trapped inside a hidden drawer.

---

## 7. Reduced-Motion Behavior

In `app/globals.css`, `@media (prefers-reduced-motion: reduce)` provides a deliberate static alternative without removing progress or status communication:

- `html { scroll-behavior: auto; }` disables smooth-scroll jumps.
- `.animate-pulse` and `.animate-spin` stop pulsing/rotating while static text labels (`"Analyzing"`, `"Saving…"`, `"Creating ZIP…"`, `"Loading full-resolution screenshot…"`) and progress bar widths remain visible.
- `.motion-safe-transform` disables thumbnail hover zoom transforms.
- Progress bars animate `width` only (`transition-[width]`) instead of `transition-all`.
