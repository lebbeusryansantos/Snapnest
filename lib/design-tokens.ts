import type { CategoryAccent } from "@/types/upload";

/**
 * Single source of truth for Snapnest's core warm-paper & steel-blue palette.
 * Must stay synchronized with CSS custom properties in `app/globals.css`.
 */
export const CORE_COLOR_TOKENS = {
  bgCanvas: "#f7f7f4",
  bgSurface: "#ffffff",
  bgSubtle: "#f1f2ee",
  borderSubtle: "#e5e5df",
  borderStrong: "#d4d6ce",
  borderControl: "#7f8690",
  borderControlHover: "#5d6572",
  textPrimary: "#1c2026",
  textSecondary: "#58606d",
  textMuted: "#5d6572",
  accentPrimary: "#3b6cb7",
  accentPrimaryHover: "#305aa0",
  accentPrimarySoft: "#eef4fc",
  accentPrimaryBorder: "#cedef5",
  accentSage: "#3d7a5a",
  accentSageSoft: "#edf6f1",
  accentSlate: "#5c6573",
  accentSlateSoft: "#f0f2f5",
  warningText: "#9a4a0c",
  warningSoft: "#fef6ec",
  warningBorder: "#f3d5ad",
} as const;

export interface CategoryColorTokenSet {
  bg: string;
  fg: string;
  border: string;
}

/**
 * Restrained archival category accent tokens. Every `fg` color is verified to
 * exceed WCAG 2.2 AA (>= 4.5:1) against both its tinted `bg` and `#ffffff`.
 */
export const CATEGORY_COLOR_TOKENS: Record<
  CategoryAccent,
  CategoryColorTokenSet
> = {
  blue: { bg: "#eef4fc", fg: "#2f5ba3", border: "#c5d8f3" },
  sage: { bg: "#edf6f1", fg: "#2f664a", border: "#c3dfcf" },
  indigo: { bg: "#eef0fb", fg: "#3d469e", border: "#cdd2f3" },
  sky: { bg: "#ebf5fa", fg: "#1f5f82", border: "#c0dfee" },
  rose: { bg: "#fbf0f2", fg: "#99324b", border: "#ecc8d0" },
  violet: { bg: "#f3effb", fg: "#5b3b96", border: "#d8ccf0" },
  teal: { bg: "#ebf6f5", fg: "#1d6360", border: "#bedfd9" },
  amber: { bg: "#fcf4e6", fg: "#824c0c", border: "#ebd3a7" },
  slate: { bg: "#eff1f4", fg: "#4b5461", border: "#d2d7df" },
  stone: { bg: "#f2f1ed", fg: "#545049", border: "#d7d4cc" },
  orange: { bg: "#fcf2ea", fg: "#964212", border: "#eccbb3" },
  emerald: { bg: "#ebf6ef", fg: "#256642", border: "#c0e1cc" },
};

/**
 * Computes WCAG 2.x relative luminance for a 6-digit hex color (`#rrggbb`).
 */
export function getRelativeLuminance(hex: string): number {
  const normalized = hex.replace("#", "").trim();
  if (!/^[0-9a-fA-F]{6}$/.test(normalized)) {
    throw new Error(`Invalid hex color: "${hex}"`);
  }
  const [r, g, b] = [0, 2, 4].map((offset) => {
    const channel = parseInt(normalized.slice(offset, offset + 2), 16) / 255;
    return channel <= 0.03928
      ? channel / 12.92
      : Math.pow((channel + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/**
 * Computes the WCAG 2.x contrast ratio between two hex colors (1.0 to 21.0).
 */
export function getContrastRatio(hexA: string, hexB: string): number {
  const lumA = getRelativeLuminance(hexA);
  const lumB = getRelativeLuminance(hexB);
  const lighter = Math.max(lumA, lumB);
  const darker = Math.min(lumA, lumB);
  return (lighter + 0.05) / (darker + 0.05);
}
