import type { CategoryAccent } from "@/types/upload";

export const CATEGORY_IDS = {
  chat: "chat-conversations",
  gaming: "gaming",
} as const;

export type ScreenshotCategoryId =
  (typeof CATEGORY_IDS)[keyof typeof CATEGORY_IDS];

export type GalleryCategoryFilter = "all" | ScreenshotCategoryId | "uncategorized";

export interface CategoryDefinition {
  id: ScreenshotCategoryId;
  name: string;
  shortName: string;
  description: string;
  accent: CategoryAccent;
  iconName: "chat" | "gaming";
}

export const SCREENSHOT_CATEGORIES: readonly CategoryDefinition[] = [
  {
    id: CATEGORY_IDS.chat,
    name: "Chat Conversations",
    shortName: "Chat",
    description: "Messages, DMs, and everyday chat threads.",
    accent: "blue",
    iconName: "chat",
  },
  {
    id: CATEGORY_IDS.gaming,
    name: "Gaming",
    shortName: "Gaming",
    description: "Match results, loadouts, and gameplay highlights.",
    accent: "sage",
    iconName: "gaming",
  },
] as const;

export const UNCATEGORIZED_CATEGORY = {
  id: null,
  filterId: "uncategorized" as const,
  name: "Uncategorized",
  shortName: "Uncategorized",
  description: "Screenshots waiting for sorting or marked uncertain.",
  accent: "slate" as CategoryAccent,
  iconName: "uncategorized" as const,
};

export function getCategoryLabel(categoryId: string | null): string {
  if (categoryId === CATEGORY_IDS.chat) return "Chat Conversations";
  if (categoryId === CATEGORY_IDS.gaming) return "Gaming";
  return "Uncategorized";
}

export function isValidCategoryId(
  value: string | null
): value is ScreenshotCategoryId {
  return value === CATEGORY_IDS.chat || value === CATEGORY_IDS.gaming;
}

export interface ClassificationPromptCandidate {
  label: string;
  categoryId: ScreenshotCategoryId | null;
}

export interface ClassificationThresholdConfig {
  /**
   * Minimum normalized match score required for a target category to be assigned.
   * Because CLIP zero-shot scores are relative softmax scores over candidate
   * descriptions (not calibrated probabilities), adjust this value together with
   * `minScoreMargin` when tuning precision vs. recall.
   */
  minMatchScore: number;
  /**
   * Minimum gap between the top target category and the runner-up candidate
   * (either the competing category or the strongest neutral anchor).
   */
  minScoreMargin: number;
}

export const AI_MODEL_CONFIG = {
  modelId: "Xenova/clip-vit-base-patch32",
  modelSource: "Hugging Face Hub",
  wasmDtype: "q8" as const,
  webgpuDtype: "q4f16" as const,
  approxWasmSizeMb: 154,
  approxWebgpuSizeMb: 126,
  hypothesisTemplate: "{}",
} as const;

export const DEFAULT_CLASSIFICATION_THRESHOLDS: ClassificationThresholdConfig = {
  minMatchScore: 0.42,
  minScoreMargin: 0.12,
};

/**
 * Candidate text descriptions passed to CLIP zero-shot image-text similarity.
 * Neutral anchors allow unrelated or ambiguous screenshots (documents, settings,
 * articles, photos) to win an anchor or narrow the margin so they safely remain
 * Uncategorized instead of being forced into Chat Conversations or Gaming.
 */
export const CLASSIFICATION_CANDIDATES: readonly ClassificationPromptCandidate[] =
  [
    {
      categoryId: CATEGORY_IDS.chat,
      label:
        "A screenshot of a messaging app showing chat bubbles, text conversation history, or direct messages between people",
    },
    {
      categoryId: CATEGORY_IDS.gaming,
      label:
        "A screenshot from a video game showing gameplay, game characters, HUD, game menu, or match scoreboard",
    },
    {
      categoryId: null,
      label:
        "A screenshot of a general webpage, article, document, spreadsheet, code editor, or system settings screen",
    },
    {
      categoryId: null,
      label:
        "A real-world photograph, landscape, graphic, or general picture that is neither a chat conversation nor a video game",
    },
  ] as const;

export interface RawCandidateScore {
  label: string;
  score: number;
}

export interface ClassificationDecision {
  categoryId: ScreenshotCategoryId | null;
  matchScore: number;
  margin: number;
  isUncertain: boolean;
  topLabel: string;
  candidateScores: Array<{
    categoryId: ScreenshotCategoryId | null;
    label: string;
    score: number;
  }>;
}

/**
 * Pure decision function mapping CLIP candidate similarity scores to a Snapnest
 * category (or `null` for Uncategorized when uncertain).
 */
export function decideCategoryFromScores(
  rawScores: readonly RawCandidateScore[],
  thresholds: ClassificationThresholdConfig = DEFAULT_CLASSIFICATION_THRESHOLDS
): ClassificationDecision {
  const promptLookup = new Map<string, ScreenshotCategoryId | null>(
    CLASSIFICATION_CANDIDATES.map((c) => [c.label, c.categoryId])
  );

  const mapped = rawScores
    .map((entry) => ({
      categoryId: promptLookup.get(entry.label) ?? null,
      label: entry.label,
      score: Number.isFinite(entry.score) ? entry.score : 0,
    }))
    .sort((a, b) => b.score - a.score);

  if (mapped.length === 0) {
    return {
      categoryId: null,
      matchScore: 0,
      margin: 0,
      isUncertain: true,
      topLabel: "",
      candidateScores: [],
    };
  }

  const best = mapped[0];
  const runnerUp = mapped[1];
  const margin = runnerUp ? best.score - runnerUp.score : best.score;

  // If a neutral anchor wins, the image does not clearly belong to a target category.
  if (best.categoryId === null) {
    return {
      categoryId: null,
      matchScore: best.score,
      margin,
      isUncertain: true,
      topLabel: best.label,
      candidateScores: mapped,
    };
  }

  const meetsThreshold = best.score >= thresholds.minMatchScore;
  const meetsMargin = margin >= thresholds.minScoreMargin;

  if (!meetsThreshold || !meetsMargin) {
    return {
      categoryId: null,
      matchScore: best.score,
      margin,
      isUncertain: true,
      topLabel: best.label,
      candidateScores: mapped,
    };
  }

  return {
    categoryId: best.categoryId,
    matchScore: best.score,
    margin,
    isUncertain: false,
    topLabel: best.label,
    candidateScores: mapped,
  };
}
