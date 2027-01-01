import type { CustomCategoryRecord, ScreenshotRecord } from "@/types/screenshot";
import type { CategoryAccent, CategoryIconName } from "@/types/upload";

export const CATEGORY_IDS = {
  chat: "chat-conversations",
  gaming: "gaming",
  academics: "academics",
  socialMedia: "social-media",
  photosPeople: "photos-people",
  eventsConcerts: "events-concerts",
  workProductivity: "work-productivity",
  shoppingReceipts: "shopping-receipts",
  newsArticles: "news-articles",
  documentsNotes: "documents-notes",
  memesEntertainment: "memes-entertainment",
  travelPlaces: "travel-places",
  other: "other",
} as const;

export type BuiltInCategoryId =
  (typeof CATEGORY_IDS)[keyof typeof CATEGORY_IDS];

/**
 * Stable category identifier. Built-in categories use slug IDs (`chat-conversations`,
 * `gaming`, `academics`, etc.) while user-created categories use opaque `custom-*` IDs
 * so renaming or display-label adjustments never break stored references.
 */
export type ScreenshotCategoryId = BuiltInCategoryId | (string & {});

export type GalleryCategoryFilter = "all" | "uncategorized" | ScreenshotCategoryId;

export const ADD_OTHER_CATEGORY_VALUE = "__add_other__";

export const CUSTOM_CATEGORY_ID_PREFIX = "custom-";

export const CUSTOM_CATEGORY_MAX_LENGTH = 48;

export interface CategoryDefinition {
  id: string;
  name: string;
  shortName: string;
  description: string;
  accent: CategoryAccent;
  iconName: CategoryIconName;
  isCustom?: boolean;
}

export const SCREENSHOT_CATEGORIES: readonly CategoryDefinition[] = [
  {
    id: CATEGORY_IDS.chat,
    name: "Chat Conversations",
    shortName: "Chat",
    description: "Messenger, Discord, SMS, and everyday chat threads.",
    accent: "blue",
    iconName: "chat",
  },
  {
    id: CATEGORY_IDS.gaming,
    name: "Gaming",
    shortName: "Gaming",
    description: "Gameplay, game HUDs, inventories, and match achievements.",
    accent: "sage",
    iconName: "gaming",
  },
  {
    id: CATEGORY_IDS.academics,
    name: "Academics",
    shortName: "Academics",
    description: "Lecture slides, assignments, reviewers, and study material.",
    accent: "indigo",
    iconName: "academics",
  },
  {
    id: CATEGORY_IDS.socialMedia,
    name: "Social Media",
    shortName: "Social",
    description: "Feeds, profiles, posts, comments, and short-form video UIs.",
    accent: "sky",
    iconName: "social",
  },
  {
    id: CATEGORY_IDS.photosPeople,
    name: "Photos & People",
    shortName: "Photos",
    description: "Portraits, selfies, group shots, and everyday photographs.",
    accent: "rose",
    iconName: "photos",
  },
  {
    id: CATEGORY_IDS.eventsConcerts,
    name: "Events & Concerts",
    shortName: "Events",
    description: "Live concerts, stage performances, livestreams, and posters.",
    accent: "violet",
    iconName: "events",
  },
  {
    id: CATEGORY_IDS.workProductivity,
    name: "Work & Productivity",
    shortName: "Work",
    description: "Dashboards, calendars, spreadsheets, emails, and code tools.",
    accent: "teal",
    iconName: "work",
  },
  {
    id: CATEGORY_IDS.shoppingReceipts,
    name: "Shopping & Receipts",
    shortName: "Shopping",
    description: "Product pages, online orders, checkouts, and digital receipts.",
    accent: "amber",
    iconName: "shopping",
  },
  {
    id: CATEGORY_IDS.newsArticles,
    name: "News & Articles",
    shortName: "News",
    description: "News websites, editorial stories, headlines, and blog posts.",
    accent: "slate",
    iconName: "news",
  },
  {
    id: CATEGORY_IDS.documentsNotes,
    name: "Documents & Notes",
    shortName: "Docs & Notes",
    description: "PDFs, checklists, forms, notes apps, and reference sheets.",
    accent: "stone",
    iconName: "documents",
  },
  {
    id: CATEGORY_IDS.memesEntertainment,
    name: "Memes & Entertainment",
    shortName: "Memes",
    description: "Memes, comics, cartoons, anime frames, and video clips.",
    accent: "orange",
    iconName: "memes",
  },
  {
    id: CATEGORY_IDS.travelPlaces,
    name: "Travel & Places",
    shortName: "Travel",
    description: "Maps, routes, bookings, itineraries, and travel spots.",
    accent: "emerald",
    iconName: "travel",
  },
  {
    id: CATEGORY_IDS.other,
    name: "Other",
    shortName: "Other",
    description: "Miscellaneous screenshots that don't fit standard buckets.",
    accent: "slate",
    iconName: "other",
  },
] as const;

export const UNCATEGORIZED_CATEGORY = {
  id: null,
  filterId: "uncategorized" as const,
  name: "Uncategorized",
  shortName: "Uncategorized",
  description: "Screenshots waiting for sorting or marked uncertain.",
  accent: "slate" as CategoryAccent,
  iconName: "uncategorized" as CategoryIconName,
};

const BUILT_IN_CATEGORY_MAP = new Map<string, CategoryDefinition>(
  SCREENSHOT_CATEGORIES.map((category) => [category.id, category])
);

const CUSTOM_CATEGORY_ACCENTS: readonly CategoryAccent[] = [
  "indigo",
  "teal",
  "amber",
  "rose",
  "violet",
  "emerald",
  "sky",
  "orange",
];

export function pickCustomCategoryAccent(seed: string): CategoryAccent {
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return CUSTOM_CATEGORY_ACCENTS[hash % CUSTOM_CATEGORY_ACCENTS.length];
}

export function customRecordToDefinition(
  record: CustomCategoryRecord
): CategoryDefinition {
  return {
    id: record.id,
    name: record.name,
    shortName: record.name,
    description: "Custom category created by you.",
    accent: record.accent ?? pickCustomCategoryAccent(record.id),
    iconName: "custom",
    isCustom: true,
  };
}

export function resolveAllCategories(
  customCategories: readonly CustomCategoryRecord[] = []
): CategoryDefinition[] {
  const customDefs = [...customCategories]
    .sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: "base" }))
    .map(customRecordToDefinition);
  return [...SCREENSHOT_CATEGORIES, ...customDefs];
}

export function getCategoryDefinition(
  categoryId: string | null,
  customCategories: readonly CustomCategoryRecord[] = []
): CategoryDefinition | null {
  if (!categoryId) return null;
  const builtIn = BUILT_IN_CATEGORY_MAP.get(categoryId);
  if (builtIn) return builtIn;
  const custom = customCategories.find((c) => c.id === categoryId);
  return custom ? customRecordToDefinition(custom) : null;
}

export function getCategoryLabel(
  categoryId: string | null,
  customCategories: readonly CustomCategoryRecord[] = []
): string {
  if (!categoryId) return UNCATEGORIZED_CATEGORY.name;
  const def = getCategoryDefinition(categoryId, customCategories);
  return def ? def.name : UNCATEGORIZED_CATEGORY.name;
}

export function isBuiltInCategoryId(
  value: string | null
): value is BuiltInCategoryId {
  return value !== null && BUILT_IN_CATEGORY_MAP.has(value);
}

export function isValidCategoryId(
  value: string | null,
  customCategories: readonly CustomCategoryRecord[] = []
): value is ScreenshotCategoryId {
  if (!value) return false;
  if (BUILT_IN_CATEGORY_MAP.has(value)) return true;
  return customCategories.some((c) => c.id === value);
}

export function normalizeCategoryNameKey(rawName: string): string {
  return rawName.trim().replace(/\s+/g, " ").toLowerCase();
}

export function validateCustomCategoryName(
  rawName: string,
  existingCustomCategories: readonly CustomCategoryRecord[] = []
): { valid: true; normalizedName: string } | { valid: false; error: string } {
  const trimmed = rawName.trim().replace(/\s+/g, " ");
  if (!trimmed) {
    return { valid: false, error: "Enter a category name." };
  }
  if (trimmed.length > CUSTOM_CATEGORY_MAX_LENGTH) {
    return {
      valid: false,
      error: `Category names must be ${CUSTOM_CATEGORY_MAX_LENGTH} characters or fewer.`,
    };
  }

  const key = trimmed.toLowerCase();
  if (key === UNCATEGORIZED_CATEGORY.name.toLowerCase() || key === "all") {
    return {
      valid: false,
      error: `"${trimmed}" is reserved by Snapnest.`,
    };
  }

  for (const builtIn of SCREENSHOT_CATEGORIES) {
    if (builtIn.name.toLowerCase() === key) {
      return {
        valid: false,
        error: `"${builtIn.name}" is already a built-in category.`,
      };
    }
  }

  for (const custom of existingCustomCategories) {
    if (normalizeCategoryNameKey(custom.name) === key) {
      return {
        valid: false,
        error: `You already have a custom category named "${custom.name}".`,
      };
    }
  }

  return { valid: true, normalizedName: trimmed };
}

export interface ClassificationPromptCandidate {
  label: string;
  categoryId: BuiltInCategoryId | null;
  /** Short, human-readable explanation fragment shown in screenshot preview. */
  cue: string;
}

export interface ClassificationThresholdConfig {
  /**
   * Minimum aggregated category score (sum of softmax mass across a category's
   * prompts) required to assign a category automatically.
   * Because CLIP zero-shot scores are relative softmax scores over all candidate
   * prompts (not calibrated accuracy probabilities), tune this together with
   * `minCategoryMargin` and `minTopToRunnerUpRatio`.
   */
  minCategoryScore: number;
  /**
   * Minimum difference between the top semantic category's aggregated score and
   * the runner-up bucket (either the second-best category or the neutral anchor).
   */
  minCategoryMargin: number;
  /**
   * Minimum ratio between top category score and runner-up score so narrow wins
   * across 13 buckets stay Uncategorized rather than forcing a guess.
   */
  minTopToRunnerUpRatio: number;
  /**
   * Minimum aggregated score required to surface a non-binding suggestion in
   * the preview modal when the screenshot is kept Uncategorized.
   */
  minSuggestionScore: number;
}

export const AI_TAXONOMY_VERSION = "v2-13cat";

/**
 * Eligible for initial / pending AI organization: never touches manually
 * reviewed screenshots.
 */
export function isEligibleForAIClassification(
  record: ScreenshotRecord
): boolean {
  if (record.manuallyReviewed) {
    return false;
  }
  if (
    record.classificationStatus === "pending" ||
    record.classificationStatus === "failed"
  ) {
    return true;
  }
  return record.categoryId === null && record.classificationSource === null;
}

/**
 * Eligible for explicit bulk AI reclassification (e.g., after upgrading to the
 * expanded 13-category taxonomy): targets AI-classified, pending, or failed
 * screenshots while strictly excluding all manually reviewed records.
 */
export function isEligibleForBulkReclassification(
  record: ScreenshotRecord
): boolean {
  if (record.manuallyReviewed) {
    return false;
  }
  if (record.classificationSource === "manual") {
    return false;
  }
  return (
    record.classificationSource === "ai" ||
    record.classificationStatus === "pending" ||
    record.classificationStatus === "failed" ||
    (record.categoryId === null && record.classificationSource === null)
  );
}

/**
 * Returns true if the screenshot was previously classified by AI under an older
 * taxonomy version (such as the original 2-category Chat/Gaming classifier).
 */
export function isOutdatedAIClassification(record: ScreenshotRecord): boolean {
  if (record.manuallyReviewed || record.classificationSource !== "ai") {
    return false;
  }
  return record.classificationTaxonomyVersion !== AI_TAXONOMY_VERSION;
}

export const AI_MODEL_CONFIG = {
  modelId: "Xenova/clip-vit-base-patch32",
  modelSource: "Hugging Face Hub",
  taxonomyVersion: AI_TAXONOMY_VERSION,
  wasmDtype: "q8" as const,
  webgpuDtype: "q4f16" as const,
  approxWasmSizeMb: 154,
  approxWebgpuSizeMb: 126,
  hypothesisTemplate: "{}",
} as const;

/**
 * Thresholds calibrated for the 13-bucket multi-prompt taxonomy (12 semantic
 * categories + 1 neutral/ambiguous anchor bucket, 3 prompts per bucket = 39
 * equal-weight prompts; uniform baseline per bucket is 1/13 ≈ 0.077).
 */
export const DEFAULT_CLASSIFICATION_THRESHOLDS: ClassificationThresholdConfig = {
  minCategoryScore: 0.24,
  minCategoryMargin: 0.06,
  minTopToRunnerUpRatio: 1.3,
  minSuggestionScore: 0.16,
};

/**
 * Multi-prompt candidate descriptions passed to CLIP zero-shot image-text
 * similarity. Every semantic category and the neutral anchor bucket receive
 * exactly 3 balanced, visually distinct prompts so no single category has an
 * unfair prompt-count prior.
 *
 * Gaming prompts deliberately specify actual game HUDs, gameplay, inventories,
 * and match scoreboards so cartoons, memes, concerts, or colorful graphics are
 * not pulled into Gaming.
 */
export const CLASSIFICATION_CANDIDATES: readonly ClassificationPromptCandidate[] =
  [
    // 1. Chat Conversations
    {
      categoryId: CATEGORY_IDS.chat,
      label:
        "A screenshot of a messaging app with chat bubbles and direct messages between people on Messenger, WhatsApp, or SMS",
      cue: "messaging bubbles and a chat conversation layout",
    },
    {
      categoryId: CATEGORY_IDS.chat,
      label:
        "A screenshot of a Discord, Slack, or group chat channel showing sequential text replies and user avatars",
      cue: "group chat messages and user replies",
    },
    {
      categoryId: CATEGORY_IDS.chat,
      label:
        "A phone or desktop conversation thread with incoming and outgoing text messages and timestamps",
      cue: "a direct text conversation thread",
    },

    // 2. Gaming (tightly scoped to real game interfaces & gameplay)
    {
      categoryId: CATEGORY_IDS.gaming,
      label:
        "An in-game video game gameplay screenshot showing a heads-up display, health bar, minimap, or game controls",
      cue: "in-game gameplay and a video game HUD",
    },
    {
      categoryId: CATEGORY_IDS.gaming,
      label:
        "A video game menu, character loadout, inventory screen, or skill tree inside a PC, console, or mobile game",
      cue: "a game inventory, loadout, or lobby menu",
    },
    {
      categoryId: CATEGORY_IDS.gaming,
      label:
        "A video game match scoreboard, victory or defeat summary screen, rank badge, or game achievement popup",
      cue: "a game scoreboard, rank screen, or achievement",
    },

    // 3. Academics
    {
      categoryId: CATEGORY_IDS.academics,
      label:
        "A screenshot of university or school lecture slides with educational diagrams, formulas, or bullet points",
      cue: "lecture slides or educational diagrams",
    },
    {
      categoryId: CATEGORY_IDS.academics,
      label:
        "A screenshot of an online class assignment, quiz, Canvas or Google Classroom instructions, or exam reviewer",
      cue: "coursework instructions, a quiz, or a study reviewer",
    },
    {
      categoryId: CATEGORY_IDS.academics,
      label:
        "A screenshot of a textbook page, academic paper, math problem, or handwritten study notes for school",
      cue: "academic reading, textbook content, or study notes",
    },

    // 4. Social Media
    {
      categoryId: CATEGORY_IDS.socialMedia,
      label:
        "A screenshot of a social media feed post from Facebook, Instagram, or X showing likes, comments, and share icons",
      cue: "a social media post with engagement icons",
    },
    {
      categoryId: CATEGORY_IDS.socialMedia,
      label:
        "A screenshot of a social media user profile page displaying a bio, follower count, and photo grid",
      cue: "a social media profile page",
    },
    {
      categoryId: CATEGORY_IDS.socialMedia,
      label:
        "A screenshot of a vertical short-form social video app like TikTok or Instagram Reels with overlay captions and buttons",
      cue: "a short-form social video interface",
    },

    // 5. Photos & People
    {
      categoryId: CATEGORY_IDS.photosPeople,
      label:
        "A real-world portrait photograph or selfie of a person or group of friends smiling at the camera",
      cue: "a portrait, selfie, or photo of people",
    },
    {
      categoryId: CATEGORY_IDS.photosPeople,
      label:
        "A candid everyday camera photograph of people, family, or pets in an indoor or outdoor setting",
      cue: "a candid real-world photograph",
    },
    {
      categoryId: CATEGORY_IDS.photosPeople,
      label:
        "A clear full-frame photograph of people or daily life with no app user interface or text overlay",
      cue: "a full-frame camera photo",
    },

    // 6. Events & Concerts
    {
      categoryId: CATEGORY_IDS.eventsConcerts,
      label:
        "A screenshot or photo of a live music concert stage with performers, spotlights, giant screens, and a crowd",
      cue: "a live concert stage or audience performance",
    },
    {
      categoryId: CATEGORY_IDS.eventsConcerts,
      label:
        "A screenshot of a concert livestream, live performance broadcast, or music festival video feed",
      cue: "a live performance or event stream",
    },
    {
      categoryId: CATEGORY_IDS.eventsConcerts,
      label:
        "An event poster, concert lineup schedule, venue seating chart, or digital event ticket with dates",
      cue: "an event poster, lineup, or ticket details",
    },

    // 7. Work & Productivity
    {
      categoryId: CATEGORY_IDS.workProductivity,
      label:
        "A screenshot of a work analytics dashboard, project management board, spreadsheet table, or business chart",
      cue: "a dashboard, spreadsheet, or project tracker",
    },
    {
      categoryId: CATEGORY_IDS.workProductivity,
      label:
        "A screenshot of a calendar schedule, email inbox, video meeting screen, or workplace productivity app",
      cue: "a calendar, email inbox, or productivity tool",
    },
    {
      categoryId: CATEGORY_IDS.workProductivity,
      label:
        "A screenshot of a software code editor, terminal window, developer tool, or technical workspace",
      cue: "a code editor, terminal, or technical workspace",
    },

    // 8. Shopping & Receipts
    {
      categoryId: CATEGORY_IDS.shoppingReceipts,
      label:
        "A screenshot of an online shopping product page showing an item photo, price tag, ratings, and add-to-cart button",
      cue: "an online product listing and price",
    },
    {
      categoryId: CATEGORY_IDS.shoppingReceipts,
      label:
        "A screenshot of an online order confirmation, shopping cart checkout, or parcel delivery tracking status",
      cue: "an order summary, checkout, or delivery tracker",
    },
    {
      categoryId: CATEGORY_IDS.shoppingReceipts,
      label:
        "A digital payment receipt, bank transfer confirmation, invoice, or itemized purchase bill",
      cue: "a digital receipt, invoice, or payment confirmation",
    },

    // 9. News & Articles
    {
      categoryId: CATEGORY_IDS.newsArticles,
      label:
        "A screenshot of an online news website showing a bold journalism headline, byline, and article text",
      cue: "a news headline and article layout",
    },
    {
      categoryId: CATEGORY_IDS.newsArticles,
      label:
        "A screenshot of a long-form web article, blog post, or editorial story in a browser reading view",
      cue: "a web article or blog post",
    },
    {
      categoryId: CATEGORY_IDS.newsArticles,
      label:
        "A breaking news graphic card, press release headline, or current events report from a news outlet",
      cue: "a breaking news card or press update",
    },

    // 10. Documents & Notes
    {
      categoryId: CATEGORY_IDS.documentsNotes,
      label:
        "A screenshot of a PDF document page, official form, letter, or structured multi-paragraph document",
      cue: "a PDF page, form, or structured document",
    },
    {
      categoryId: CATEGORY_IDS.documentsNotes,
      label:
        "A screenshot of a personal notes app, to-do checklist, plain text memo, or bulleted outline",
      cue: "a notes app, checklist, or written memo",
    },
    {
      categoryId: CATEGORY_IDS.documentsNotes,
      label:
        "A screenshot of a reference guide, instructions sheet, printable table, or documentation page",
      cue: "a reference guide or documentation sheet",
    },

    // 11. Memes & Entertainment
    {
      categoryId: CATEGORY_IDS.memesEntertainment,
      label:
        "A funny internet meme image or reaction picture with humorous caption text",
      cue: "an internet meme or captioned reaction image",
    },
    {
      categoryId: CATEGORY_IDS.memesEntertainment,
      label:
        "A comic strip, cartoon illustration, anime frame, or stylized entertainment artwork not from a video game HUD",
      cue: "a cartoon, comic panel, or entertainment artwork",
    },
    {
      categoryId: CATEGORY_IDS.memesEntertainment,
      label:
        "A screenshot of a movie scene, TV series frame, YouTube video player, or streaming entertainment clip",
      cue: "a movie, show, or video entertainment clip",
    },

    // 12. Travel & Places
    {
      categoryId: CATEGORY_IDS.travelPlaces,
      label:
        "A screenshot of a digital map showing street roads, GPS route directions, or pinned locations",
      cue: "a map view or route directions",
    },
    {
      categoryId: CATEGORY_IDS.travelPlaces,
      label:
        "A screenshot of a flight itinerary, hotel booking, boarding pass, or travel reservation",
      cue: "a travel booking, itinerary, or boarding pass",
    },
    {
      categoryId: CATEGORY_IDS.travelPlaces,
      label:
        "A travel destination guide, scenic landmark view, restaurant location card, or tourist attraction photo",
      cue: "a travel destination, landmark, or place listing",
    },

    // 13. Neutral / Ambiguous anchors (keep genuinely unclear screenshots Uncategorized)
    {
      categoryId: null,
      label:
        "A generic device system settings screen, blank loading screen, or plain phone lock screen",
      cue: "generic system UI without a clear content category",
    },
    {
      categoryId: null,
      label:
        "A tightly cropped abstract graphic, solid background, blurred image, or ambiguous visual fragment",
      cue: "an ambiguous or cropped visual without clear context",
    },
    {
      categoryId: null,
      label:
        "A mixed collage or miscellaneous screen that does not clearly match a single everyday category",
      cue: "mixed or ambiguous visual signals",
    },
  ] as const;

export interface RawCandidateScore {
  label: string;
  score: number;
}

export interface CategoryAggregatedScore {
  categoryId: BuiltInCategoryId | null;
  score: number;
  topPromptScore: number;
  topPromptLabel: string;
  topCue: string;
  promptCount: number;
}

export interface ClassificationDecision {
  categoryId: BuiltInCategoryId | null;
  /** Aggregated score of the winning bucket (internal ranking signal, not accuracy %). */
  matchScore: number;
  margin: number;
  isUncertain: boolean;
  topLabel: string;
  suggestedCategoryId: BuiltInCategoryId | null;
  reason: string;
  taxonomyVersion: string;
  categoryScores: CategoryAggregatedScore[];
  candidateScores: Array<{
    categoryId: BuiltInCategoryId | null;
    label: string;
    score: number;
  }>;
}

/**
 * Pure multi-prompt decision function mapping CLIP candidate similarity scores
 * into aggregated per-category scores, applying confidence, margin, and ratio
 * checks before assigning a Snapnest category (or keeping Uncategorized).
 */
export function decideCategoryFromScores(
  rawScores: readonly RawCandidateScore[],
  thresholds: ClassificationThresholdConfig = DEFAULT_CLASSIFICATION_THRESHOLDS
): ClassificationDecision {
  const promptLookup = new Map<string, ClassificationPromptCandidate>(
    CLASSIFICATION_CANDIDATES.map((c) => [c.label, c])
  );

  const mapped = rawScores
    .map((entry) => {
      const candidate = promptLookup.get(entry.label);
      return {
        categoryId: candidate ? candidate.categoryId : null,
        label: entry.label,
        cue: candidate?.cue ?? "visual similarity cues",
        score: Number.isFinite(entry.score) && entry.score > 0 ? entry.score : 0,
      };
    })
    .sort((a, b) => b.score - a.score);

  if (mapped.length === 0) {
    return {
      categoryId: null,
      matchScore: 0,
      margin: 0,
      isUncertain: true,
      topLabel: "",
      suggestedCategoryId: null,
      reason: "No visual cues were returned by the local classifier.",
      taxonomyVersion: AI_TAXONOMY_VERSION,
      categoryScores: [],
      candidateScores: [],
    };
  }

  // Aggregate multiple prompt scores per bucket (normalized by prompt count so
  // uneven prompt counts never bias a category).
  const bucketMap = new Map<
    BuiltInCategoryId | null,
    {
      sum: number;
      count: number;
      topPromptScore: number;
      topPromptLabel: string;
      topCue: string;
    }
  >();

  for (const entry of mapped) {
    const existing = bucketMap.get(entry.categoryId);
    if (existing) {
      existing.sum += entry.score;
      existing.count += 1;
      if (entry.score > existing.topPromptScore) {
        existing.topPromptScore = entry.score;
        existing.topPromptLabel = entry.label;
        existing.topCue = entry.cue;
      }
    } else {
      bucketMap.set(entry.categoryId, {
        sum: entry.score,
        count: 1,
        topPromptScore: entry.score,
        topPromptLabel: entry.label,
        topCue: entry.cue,
      });
    }
  }

  // Compute average-per-prompt weighted distribution normalized to sum to 1.0.
  let totalNormalizedWeight = 0;
  const rawBuckets: Array<{
    categoryId: BuiltInCategoryId | null;
    avgScore: number;
    topPromptScore: number;
    topPromptLabel: string;
    topCue: string;
    promptCount: number;
  }> = [];

  for (const [categoryId, stats] of bucketMap.entries()) {
    const avgScore = stats.count > 0 ? stats.sum / stats.count : 0;
    totalNormalizedWeight += avgScore;
    rawBuckets.push({
      categoryId,
      avgScore,
      topPromptScore: stats.topPromptScore,
      topPromptLabel: stats.topPromptLabel,
      topCue: stats.topCue,
      promptCount: stats.count,
    });
  }

  const categoryScores: CategoryAggregatedScore[] = rawBuckets
    .map((bucket) => ({
      categoryId: bucket.categoryId,
      score:
        totalNormalizedWeight > 0 ? bucket.avgScore / totalNormalizedWeight : 0,
      topPromptScore: bucket.topPromptScore,
      topPromptLabel: bucket.topPromptLabel,
      topCue: bucket.topCue,
      promptCount: bucket.promptCount,
    }))
    .sort((a, b) => b.score - a.score);

  const best = categoryScores[0];
  const runnerUp = categoryScores[1];
  const margin = runnerUp ? best.score - runnerUp.score : best.score;
  const ratio =
    runnerUp && runnerUp.score > 0 ? best.score / runnerUp.score : Infinity;

  const bestSemantic =
    categoryScores.find((entry) => entry.categoryId !== null) ?? null;
  const suggestedCategoryId =
    bestSemantic && bestSemantic.score >= thresholds.minSuggestionScore
      ? bestSemantic.categoryId
      : null;

  const candidateScores = mapped.map(({ categoryId, label, score }) => ({
    categoryId,
    label,
    score,
  }));

  // If the neutral/ambiguous anchor wins, keep Uncategorized safely.
  if (best.categoryId === null) {
    const suggestionNote = suggestedCategoryId
      ? ` Closest built-in match was ${getCategoryLabel(suggestedCategoryId)}.`
      : "";
    return {
      categoryId: null,
      matchScore: best.score,
      margin,
      isUncertain: true,
      topLabel: best.topPromptLabel,
      suggestedCategoryId,
      reason: `Visual cues looked general or ambiguous — kept uncategorized for review.${suggestionNote}`,
      taxonomyVersion: AI_TAXONOMY_VERSION,
      categoryScores,
      candidateScores,
    };
  }

  const meetsThreshold = best.score >= thresholds.minCategoryScore;
  const meetsMargin = margin >= thresholds.minCategoryMargin;
  const meetsRatio = ratio >= thresholds.minTopToRunnerUpRatio;

  if (!meetsThreshold || !meetsMargin || !meetsRatio) {
    const topName = getCategoryLabel(best.categoryId);
    const runnerName =
      runnerUp && runnerUp.categoryId !== null
        ? getCategoryLabel(runnerUp.categoryId)
        : null;

    const reason = !meetsThreshold
      ? `Visual cues were weak across all categories (leaned slightly toward ${topName}) — kept uncategorized.`
      : runnerName
        ? `Visual cues overlapped between ${topName} and ${runnerName} — kept uncategorized for manual review.`
        : `Visual cues for ${topName} were not distinct enough — kept uncategorized for review.`;

    return {
      categoryId: null,
      matchScore: best.score,
      margin,
      isUncertain: true,
      topLabel: best.topPromptLabel,
      suggestedCategoryId,
      reason,
      taxonomyVersion: AI_TAXONOMY_VERSION,
      categoryScores,
      candidateScores,
    };
  }

  return {
    categoryId: best.categoryId,
    matchScore: best.score,
    margin,
    isUncertain: false,
    topLabel: best.topPromptLabel,
    suggestedCategoryId: best.categoryId,
    reason: `Matched visual cues for ${best.topCue}.`,
    taxonomyVersion: AI_TAXONOMY_VERSION,
    categoryScores,
    candidateScores,
  };
}
