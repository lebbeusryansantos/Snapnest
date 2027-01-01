const assert = require("node:assert/strict");
const Module = require("node:module");
const path = require("node:path");
const { describe, test, beforeEach } = require("node:test");
const { MockIDBFactory, MockIDBKeyRange } = require("./mock-indexeddb.cjs");

const distRoot = path.resolve(__dirname, "..", ".test-dist");
const origResolve = Module._resolveFilename;
Module._resolveFilename = function (request, parent, isMain, options) {
  if (request.startsWith("@/")) {
    const mapped = path.join(distRoot, request.slice(2));
    return origResolve.call(this, mapped, parent, isMain, options);
  }
  return origResolve.call(this, request, parent, isMain, options);
};

// Install in-memory IndexedDB globals before loading storage modules.
const mockIdb = new MockIDBFactory();
globalThis.indexedDB = mockIdb;
globalThis.IDBKeyRange = MockIDBKeyRange;

const { unzipSync } = require("fflate");
const {
  AI_TAXONOMY_VERSION,
  CATEGORY_IDS,
  CLASSIFICATION_CANDIDATES,
  SCREENSHOT_CATEGORIES,
  decideCategoryFromScores,
  getCategoryLabel,
  isEligibleForAIClassification,
  isEligibleForBulkReclassification,
  isOutdatedAIClassification,
  validateCustomCategoryName,
} = require("@/lib/categories");
const {
  SNAPNEST_DB_NAME,
  SNAPNEST_DB_VERSION,
  SNAPNEST_STORES,
  applySnapnestDBUpgrade,
  closeSnapnestDB,
  openSnapnestDB,
} = require("@/lib/storage/db");
const {
  createCustomCategory,
  deleteCustomCategory,
  getOriginalImageBlob,
  getThumbnailBlob,
  listCustomCategories,
  listScreenshots,
  PROCESSING_LEASE_TTL_MS,
  renewProcessingLease,
  resetStuckProcessingScreenshots,
  saveScreenshot,
  saveUploadSession,
  setManualScreenshotCategory,
  setManualScreenshotCategoryBulk,
  updateScreenshotClassification,
} = require("@/lib/storage/screenshot-repository");
const {
  DEFAULT_GALLERY_QUERY,
  deriveUploadSessions,
  filterAndSortScreenshots,
  isGalleryDensity,
  isGalleryViewMode,
} = require("@/lib/gallery-filter");
const {
  buildScreenshotsZipBlob,
  createUniqueZipPath,
  getArchiveFileName,
  sanitizeExportFileName,
} = require("@/lib/export/zip-export");
const {
  LEGACY_SESSION_FILTER_ID,
  StorageError,
  normalizeScreenshotRecord,
} = require("@/types/screenshot");
const { COMPLETED_MILESTONES, PLANNED_MILESTONES } = require("@/lib/updates-data");

function buildSyntheticScores(boostsByCategoryId, baseline = 0.008) {
  const raw = CLASSIFICATION_CANDIDATES.map((candidate) => {
    const key = candidate.categoryId ?? "__neutral__";
    const boost = boostsByCategoryId[key] ?? 0;
    return {
      label: candidate.label,
      score: baseline + boost,
    };
  });
  const total = raw.reduce((sum, item) => sum + item.score, 0);
  return raw.map((item) => ({ label: item.label, score: item.score / total }));
}

function makeScreenshotFile(name, bytes = [137, 80, 78, 71, 1, 2, 3], type = "image/png", lastModified = 1700000000000) {
  return new File([new Uint8Array(bytes)], name, { type, lastModified });
}

describe("1. Expanded Taxonomy & Multi-Prompt CLIP Classification", () => {
  test("includes all 13 built-in categories with stable IDs and preserved legacy IDs", () => {
    assert.equal(SCREENSHOT_CATEGORIES.length, 13);
    assert.equal(CATEGORY_IDS.chat, "chat-conversations");
    assert.equal(CATEGORY_IDS.gaming, "gaming");

    const ids = new Set(SCREENSHOT_CATEGORIES.map((c) => c.id));
    const names = new Set(SCREENSHOT_CATEGORIES.map((c) => c.name));
    assert.equal(ids.size, 13);
    assert.equal(names.size, 13);

    for (const expected of [
      "chat-conversations",
      "gaming",
      "academics",
      "social-media",
      "photos-people",
      "events-concerts",
      "work-productivity",
      "shopping-receipts",
      "news-articles",
      "documents-notes",
      "memes-entertainment",
      "travel-places",
      "other",
    ]) {
      assert.ok(ids.has(expected), `Missing built-in category: ${expected}`);
    }
  });

  test("balances prompt counts evenly across every semantic bucket and neutral anchor", () => {
    const counts = new Map();
    for (const candidate of CLASSIFICATION_CANDIDATES) {
      const key = candidate.categoryId ?? "__neutral__";
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
    assert.equal(counts.size, 13); // 12 semantic + 1 neutral bucket
    for (const [bucket, count] of counts.entries()) {
      assert.equal(count, 3, `Bucket ${bucket} should have exactly 3 prompts`);
    }
  });

  test("confidently classifies distinct non-gaming categories without false Gaming bias", () => {
    const academicScores = buildSyntheticScores({
      [CATEGORY_IDS.academics]: 0.14,
      [CATEGORY_IDS.documentsNotes]: 0.02,
      [CATEGORY_IDS.gaming]: 0.005,
    });
    const academicDecision = decideCategoryFromScores(academicScores);
    assert.equal(academicDecision.categoryId, CATEGORY_IDS.academics);
    assert.equal(academicDecision.isUncertain, false);
    assert.equal(academicDecision.taxonomyVersion, AI_TAXONOMY_VERSION);
    assert.ok(academicDecision.reason.length > 10);
    assert.ok(!academicDecision.reason.includes("%"), "Reason must not report fake accuracy percentages");

    const memeScores = buildSyntheticScores({
      [CATEGORY_IDS.memesEntertainment]: 0.16,
      [CATEGORY_IDS.gaming]: 0.02,
    });
    const memeDecision = decideCategoryFromScores(memeScores);
    assert.equal(memeDecision.categoryId, CATEGORY_IDS.memesEntertainment);
    assert.equal(memeDecision.isUncertain, false);

    const concertScores = buildSyntheticScores({
      [CATEGORY_IDS.eventsConcerts]: 0.15,
      [CATEGORY_IDS.photosPeople]: 0.02,
    });
    const concertDecision = decideCategoryFromScores(concertScores);
    assert.equal(concertDecision.categoryId, CATEGORY_IDS.eventsConcerts);
    assert.equal(concertDecision.isUncertain, false);
  });

  test("keeps ambiguous or neutral-winning screenshots Uncategorized with honest reason and suggestion", () => {
    // Narrow overlap between Gaming and Memes & Entertainment
    const splitScores = buildSyntheticScores({
      [CATEGORY_IDS.gaming]: 0.08,
      [CATEGORY_IDS.memesEntertainment]: 0.072,
    });
    const splitDecision = decideCategoryFromScores(splitScores);
    assert.equal(splitDecision.categoryId, null);
    assert.equal(splitDecision.isUncertain, true);
    assert.equal(splitDecision.suggestedCategoryId, CATEGORY_IDS.gaming);
    assert.match(splitDecision.reason, /overlapped|uncategorized/i);

    // Neutral anchor wins
    const neutralScores = buildSyntheticScores({
      __neutral__: 0.18,
      [CATEGORY_IDS.workProductivity]: 0.03,
    });
    const neutralDecision = decideCategoryFromScores(neutralScores);
    assert.equal(neutralDecision.categoryId, null);
    assert.equal(neutralDecision.isUncertain, true);
  });
});

describe("2. IndexedDB v3 -> v4 Non-Destructive Migration", () => {
  beforeEach(() => {
    closeSnapnestDB();
    mockIdb.reset();
  });

  test("preserves existing screenshots, blobs, thumbnails, upload sessions, and manual flags across v3 -> v4 upgrade", async () => {
    // Seed a legacy v3 database directly
    await new Promise((resolve, reject) => {
      const req = indexedDB.open(SNAPNEST_DB_NAME, 3);
      req.onupgradeneeded = (event) => {
        applySnapnestDBUpgrade(event.target.result, event.target.transaction, event.oldVersion);
      };
      req.onsuccess = () => {
        const db = req.result;
        const tx = db.transaction(
          [
            SNAPNEST_STORES.screenshots,
            SNAPNEST_STORES.imageBlobs,
            SNAPNEST_STORES.thumbnails,
            SNAPNEST_STORES.uploadSessions,
          ],
          "readwrite"
        );
        tx.objectStore(SNAPNEST_STORES.screenshots).add({
          id: "legacy-shot-1",
          name: "chat-old.png",
          fileType: "image/png",
          fileSize: 1024,
          lastModified: 1700000000000,
          fileKey: "chat-old.png::1024::1700000000000",
          dateAdded: 1700000001000,
          thumbnailId: "thumb-1",
          categoryId: "chat-conversations",
          classificationStatus: "completed",
          classificationSource: "manual",
          manuallyReviewed: true,
          uploadSessionId: "session-old",
          uploadSessionCreatedAt: 1700000001000,
        });
        tx.objectStore(SNAPNEST_STORES.imageBlobs).add({
          id: "blob-1",
          screenshotId: "legacy-shot-1",
          blob: new Blob([new Uint8Array([1, 2, 3, 4])], { type: "image/png" }),
          mimeType: "image/png",
        });
        tx.objectStore(SNAPNEST_STORES.thumbnails).add({
          id: "thumb-1",
          screenshotId: "legacy-shot-1",
          blob: new Blob([new Uint8Array([9, 9])], { type: "image/webp" }),
          mimeType: "image/webp",
          width: 100,
          height: 100,
        });
        tx.objectStore(SNAPNEST_STORES.uploadSessions).add({
          id: "session-old",
          createdAt: 1700000001000,
          initialCount: 1,
        });
        tx.oncomplete = () => {
          db.close();
          resolve();
        };
        tx.onerror = () => reject(tx.error);
      };
    });

    // Now open using Snapnest v4
    const db = await openSnapnestDB();
    assert.equal(db.version, SNAPNEST_DB_VERSION);
    assert.ok(db.objectStoreNames.contains(SNAPNEST_STORES.customCategories));

    const records = await listScreenshots();
    assert.equal(records.length, 1);
    assert.equal(records[0].id, "legacy-shot-1");
    assert.equal(records[0].categoryId, "chat-conversations");
    assert.equal(records[0].manuallyReviewed, true);
    assert.equal(records[0].uploadSessionId, "session-old");
    assert.equal(records[0].classificationTaxonomyVersion, null);
    assert.equal(records[0].classificationReason, null);

    const origBlob = await getOriginalImageBlob("legacy-shot-1");
    const thumbBlob = await getThumbnailBlob("legacy-shot-1");
    assert.ok(origBlob && origBlob.blob.size === 4);
    assert.ok(thumbBlob && thumbBlob.blob.size === 2);
  });
});

describe("3. Manual Protection, Multi-Tab Leases & Bulk Reclassification Eligibility", () => {
  beforeEach(() => {
    closeSnapnestDB();
    mockIdb.reset();
  });

  test("manually reviewed screenshots are protected from intermediate and final AI writes", async () => {
    const saved = await saveScreenshot({
      file: makeScreenshotFile("lecture.png"),
      thumbnailResult: { thumbnail: null, originalWidth: 100, originalHeight: 100 },
    });

    const manual = await setManualScreenshotCategory(saved.id, CATEGORY_IDS.academics);
    assert.equal(manual.categoryId, CATEGORY_IDS.academics);
    assert.equal(manual.manuallyReviewed, true);
    assert.equal(manual.classificationSource, "manual");

    // Non-manual AI writes must fail with MANUAL_PROTECTED
    await assert.rejects(
      () =>
        updateScreenshotClassification(saved.id, {
          classificationStatus: "processing",
          processingOwnerId: "tab-a",
          processingLeaseExpiresAt: Date.now() + 60_000,
        }),
      (err) => err instanceof StorageError && err.code === "MANUAL_PROTECTED"
    );

    await assert.rejects(
      () =>
        updateScreenshotClassification(saved.id, {
          categoryId: CATEGORY_IDS.gaming,
          classificationStatus: "completed",
          classificationSource: "ai",
        }),
      (err) => err instanceof StorageError && err.code === "MANUAL_PROTECTED"
    );

    // Record stays untouched
    const [after] = await listScreenshots();
    assert.equal(after.categoryId, CATEGORY_IDS.academics);
    assert.equal(after.manuallyReviewed, true);

    // Explicit allowManualOverride succeeds
    const overridden = await updateScreenshotClassification(
      saved.id,
      {
        categoryId: CATEGORY_IDS.documentsNotes,
        classificationStatus: "completed",
        classificationSource: "ai",
        manuallyReviewed: false,
      },
      { allowManualOverride: true }
    );
    assert.equal(overridden.categoryId, CATEGORY_IDS.documentsNotes);
    assert.equal(overridden.manuallyReviewed, false);
  });

  test("multi-tab processing leases block hijacking, support renewal, and recover expired leases", async () => {
    const saved = await saveScreenshot({
      file: makeScreenshotFile("concert.png"),
      thumbnailResult: { thumbnail: null, originalWidth: 100, originalHeight: 100 },
    });

    const now = 1_700_000_000_000;
    await updateScreenshotClassification(
      saved.id,
      {
        classificationStatus: "processing",
        processingOwnerId: "tab-A",
        processingLeaseExpiresAt: now + PROCESSING_LEASE_TTL_MS,
      },
      { now }
    );

    // Tab B cannot hijack while Tab A's lease is active
    await assert.rejects(
      () =>
        updateScreenshotClassification(
          saved.id,
          {
            classificationStatus: "processing",
            processingOwnerId: "tab-B",
            processingLeaseExpiresAt: now + PROCESSING_LEASE_TTL_MS,
          },
          { now: now + 10_000 }
        ),
      (err) => err instanceof StorageError && err.code === "LOCKED_BY_OTHER_TAB"
    );

    // Tab A renews lease; Tab B cannot renew Tab A's lease
    const renewed = await renewProcessingLease(saved.id, "tab-A", { now: now + 45_000 });
    assert.equal(renewed.processingLeaseExpiresAt, now + 45_000 + PROCESSING_LEASE_TTL_MS);

    await assert.rejects(
      () => renewProcessingLease(saved.id, "tab-B", { now: now + 50_000 }),
      (err) => err instanceof StorageError && err.code === "LEASE_LOST"
    );

    // Resetting stuck records before expiry leaves Tab A's active lease intact when called by Tab B
    const resetActive = await resetStuckProcessingScreenshots({
      now: now + 60_000,
      ownerId: "tab-B",
    });
    assert.equal(resetActive, 0);

    // Once expired, Tab B can reset and take over; stale Tab A commit fails with LEASE_LOST
    const resetExpired = await resetStuckProcessingScreenshots({
      now: now + 500_000,
      ownerId: "tab-B",
    });
    assert.equal(resetExpired, 1);

    await assert.rejects(
      () =>
        updateScreenshotClassification(
          saved.id,
          {
            categoryId: CATEGORY_IDS.eventsConcerts,
            classificationStatus: "completed",
            classificationSource: "ai",
          },
          { expectedOwnerId: "tab-A", now: now + 500_001 }
        ),
      (err) => err instanceof StorageError && err.code === "LEASE_LOST"
    );
  });

  test("bulk reclassification eligibility targets AI/pending/failed and excludes manual records", () => {
    const manualRec = normalizeScreenshotRecord({
      id: "1",
      name: "m.png",
      fileType: "image/png",
      fileSize: 100,
      lastModified: 1,
      fileKey: "1",
      dateAdded: 1,
      thumbnailId: null,
      categoryId: CATEGORY_IDS.gaming,
      classificationSource: "manual",
      manuallyReviewed: true,
    });
    const oldAiRec = normalizeScreenshotRecord({
      id: "2",
      name: "ai-old.png",
      fileType: "image/png",
      fileSize: 100,
      lastModified: 1,
      fileKey: "2",
      dateAdded: 2,
      thumbnailId: null,
      categoryId: CATEGORY_IDS.gaming,
      classificationStatus: "completed",
      classificationSource: "ai",
      manuallyReviewed: false,
      classificationTaxonomyVersion: null,
    });
    const v2AiRec = normalizeScreenshotRecord({
      id: "3",
      name: "ai-v2.png",
      fileType: "image/png",
      fileSize: 100,
      lastModified: 1,
      fileKey: "3",
      dateAdded: 3,
      thumbnailId: null,
      categoryId: CATEGORY_IDS.academics,
      classificationStatus: "completed",
      classificationSource: "ai",
      manuallyReviewed: false,
      classificationTaxonomyVersion: AI_TAXONOMY_VERSION,
    });
    const pendingRec = normalizeScreenshotRecord({
      id: "4",
      name: "p.png",
      fileType: "image/png",
      fileSize: 100,
      lastModified: 1,
      fileKey: "4",
      dateAdded: 4,
      thumbnailId: null,
      categoryId: null,
      classificationStatus: "pending",
      classificationSource: null,
      manuallyReviewed: false,
    });

    assert.equal(isEligibleForBulkReclassification(manualRec), false);
    assert.equal(isOutdatedAIClassification(manualRec), false);
    assert.equal(isEligibleForAIClassification(manualRec), false);

    assert.equal(isEligibleForBulkReclassification(oldAiRec), true);
    assert.equal(isOutdatedAIClassification(oldAiRec), true);
    assert.equal(isEligibleForAIClassification(oldAiRec), false);

    assert.equal(isEligibleForBulkReclassification(v2AiRec), true);
    assert.equal(isOutdatedAIClassification(v2AiRec), false);

    assert.equal(isEligibleForBulkReclassification(pendingRec), true);
    assert.equal(isEligibleForAIClassification(pendingRec), true);
  });
});

describe("4. Custom Categories Validation, Persistence & Safe Deletion", () => {
  beforeEach(() => {
    closeSnapnestDB();
    mockIdb.reset();
  });

  test("validates custom category names against empty, reserved, built-in, and duplicate names", () => {
    assert.equal(validateCustomCategoryName("   ").valid, false);
    assert.equal(validateCustomCategoryName("Uncategorized").valid, false);
    assert.equal(validateCustomCategoryName("gaming").valid, false);
    assert.equal(validateCustomCategoryName("Academics").valid, false);
    assert.equal(validateCustomCategoryName("a".repeat(60)).valid, false);

    const existing = [
      { id: "custom-1", name: "Design Inspo", createdAt: 1, accent: "indigo" },
    ];
    assert.equal(validateCustomCategoryName("design   inspo", existing).valid, false);

    const valid = validateCustomCategoryName("  Recipe   Ideas ", existing);
    assert.equal(valid.valid, true);
    if (valid.valid) {
      assert.equal(valid.normalizedName, "Recipe Ideas");
    }
  });

  test("persists custom categories across DB reopen and blocks deletion while non-empty unless reassigned", async () => {
    const created = await createCustomCategory("Recipes");
    assert.ok(created.id.startsWith("custom-"));
    assert.notEqual(created.id, "Recipes");

    // Duplicate creation fails cleanly
    await assert.rejects(
      () => createCustomCategory("recipes"),
      (err) => err instanceof StorageError && err.code === "INVALID_INPUT"
    );

    // Reopen DB (simulating browser refresh)
    closeSnapnestDB();
    const reloaded = await listCustomCategories();
    assert.equal(reloaded.length, 1);
    assert.equal(reloaded[0].id, created.id);
    assert.equal(reloaded[0].name, "Recipes");
    assert.equal(getCategoryLabel(created.id, reloaded), "Recipes");

    // Assign screenshot to custom category
    const shot = await saveScreenshot({
      file: makeScreenshotFile("pasta.png"),
      thumbnailResult: { thumbnail: null, originalWidth: 100, originalHeight: 100 },
    });
    await setManualScreenshotCategoryBulk([shot.id], created.id);

    // Deleting without reassignment must fail with CATEGORY_IN_USE
    await assert.rejects(
      () => deleteCustomCategory(created.id),
      (err) => err instanceof StorageError && err.code === "CATEGORY_IN_USE"
    );

    // Deleting with explicit reassignment moves screenshot atomically and removes category
    const deleted = await deleteCustomCategory(created.id, {
      reassignToCategoryId: CATEGORY_IDS.other,
    });
    assert.equal(deleted.reassignedScreenshots.length, 1);
    assert.equal(deleted.reassignedScreenshots[0].categoryId, CATEGORY_IDS.other);
    assert.equal((await listCustomCategories()).length, 0);
    assert.equal((await listScreenshots())[0].categoryId, CATEGORY_IDS.other);
  });
});

describe("5. Gallery Filtering, 12 Sort Modes, Density & Upload Sessions", () => {
  const customCategories = [
    { id: "custom-recipes", name: "Recipes", createdAt: 100, accent: "amber" },
  ];

  const records = [
    normalizeScreenshotRecord({
      id: "s1",
      name: "shot-2.png",
      fileType: "image/png",
      fileSize: 500,
      lastModified: 10,
      fileKey: "k1",
      dateAdded: 1000,
      thumbnailId: null,
      categoryId: "custom-recipes",
      classificationSource: "manual",
      manuallyReviewed: true,
      uploadSessionId: "sess-1",
      uploadSessionCreatedAt: 1000,
    }),
    normalizeScreenshotRecord({
      id: "s2",
      name: "shot-10.jpg",
      fileType: "image/jpeg",
      fileSize: 200,
      lastModified: 20,
      fileKey: "k2",
      dateAdded: 3000,
      thumbnailId: null,
      categoryId: CATEGORY_IDS.academics,
      classificationSource: "ai",
      classificationStatus: "completed",
      manuallyReviewed: false,
      uploadSessionId: "sess-2",
      uploadSessionCreatedAt: 3000,
    }),
    normalizeScreenshotRecord({
      id: "s3",
      name: "alpha.webp",
      fileType: "image/webp",
      fileSize: 900,
      lastModified: 30,
      fileKey: "k3",
      dateAdded: 2000,
      thumbnailId: null,
      categoryId: null,
      classificationSource: null,
      classificationStatus: "pending",
      manuallyReviewed: false,
      uploadSessionId: null,
      uploadSessionCreatedAt: null,
    }),
  ];

  test("supports search by custom category name, session filtering, and all new sort options", () => {
    // Custom category search
    const customSearch = filterAndSortScreenshots(
      records,
      { ...DEFAULT_GALLERY_QUERY, searchQuery: "recipes" },
      customCategories
    );
    assert.deepEqual(customSearch.map((r) => r.id), ["s1"]);

    // Natural filename A-Z
    const nameAsc = filterAndSortScreenshots(
      records,
      { ...DEFAULT_GALLERY_QUERY, sortBy: "name-asc" },
      customCategories
    );
    assert.deepEqual(nameAsc.map((r) => r.name), ["alpha.webp", "shot-2.png", "shot-10.jpg"]);

    // Category A-Z (Academics < Recipes < Uncategorized)
    const catAsc = filterAndSortScreenshots(
      records,
      { ...DEFAULT_GALLERY_QUERY, sortBy: "category-asc" },
      customCategories
    );
    assert.deepEqual(catAsc.map((r) => r.id), ["s2", "s1", "s3"]);

    // Category Z-A
    const catDesc = filterAndSortScreenshots(
      records,
      { ...DEFAULT_GALLERY_QUERY, sortBy: "category-desc" },
      customCategories
    );
    assert.deepEqual(catDesc.map((r) => r.id), ["s3", "s1", "s2"]);

    // File format A-Z (jpg < png < webp)
    const fmtAsc = filterAndSortScreenshots(
      records,
      { ...DEFAULT_GALLERY_QUERY, sortBy: "format-asc" },
      customCategories
    );
    assert.deepEqual(fmtAsc.map((r) => r.id), ["s2", "s1", "s3"]);

    // Classification source (Manual -> AI -> Pending)
    const bySource = filterAndSortScreenshots(
      records,
      { ...DEFAULT_GALLERY_QUERY, sortBy: "source" },
      customCategories
    );
    assert.deepEqual(bySource.map((r) => r.id), ["s1", "s2", "s3"]);

    // Upload session newest (sess-2 -> sess-1 -> legacy)
    const sessNewest = filterAndSortScreenshots(
      records,
      { ...DEFAULT_GALLERY_QUERY, sortBy: "session-newest" },
      customCategories
    );
    assert.deepEqual(sessNewest.map((r) => r.id), ["s2", "s1", "s3"]);

    // Upload sessions summary & legacy filtering
    const sessions = deriveUploadSessions(records);
    assert.deepEqual(sessions.map((s) => s.id), ["sess-2", "sess-1", LEGACY_SESSION_FILTER_ID]);

    assert.equal(isGalleryDensity("small"), true);
    assert.equal(isGalleryDensity("medium"), true);
    assert.equal(isGalleryDensity("large"), true);
    assert.equal(isGalleryDensity("huge"), false);
    assert.equal(isGalleryViewMode("grid"), true);
    assert.equal(isGalleryViewMode("list"), true);
  });
});

describe("6. Expanded ZIP Export & Updates Data Integrity", () => {
  test("exports built-in and custom categories losslessly with duplicate filename disambiguation", async () => {
    const customCategories = [
      { id: "custom-design", name: "Design Inspo", createdAt: 1, accent: "violet" },
    ];
    const b1 = new Uint8Array([137, 80, 78, 71, 10, 20, 30]);
    const b2 = new Uint8Array([137, 80, 78, 71, 40, 50, 60]);
    const b3 = new Uint8Array([255, 216, 255, 224, 70, 80]);

    const recs = [
      normalizeScreenshotRecord({
        id: "1",
        name: "slide.png",
        fileType: "image/png",
        fileSize: b1.length,
        lastModified: 1,
        fileKey: "1",
        dateAdded: 1,
        thumbnailId: null,
        categoryId: CATEGORY_IDS.academics,
      }),
      normalizeScreenshotRecord({
        id: "2",
        name: "SLIDE.png",
        fileType: "image/png",
        fileSize: b2.length,
        lastModified: 2,
        fileKey: "2",
        dateAdded: 2,
        thumbnailId: null,
        categoryId: CATEGORY_IDS.academics,
      }),
      normalizeScreenshotRecord({
        id: "3",
        name: "../ui:card?.jpg",
        fileType: "image/jpeg",
        fileSize: b3.length,
        lastModified: 3,
        fileKey: "3",
        dateAdded: 3,
        thumbnailId: null,
        categoryId: "custom-design",
      }),
    ];

    const blobs = new Map([
      ["1", new Blob([b1], { type: "image/png" })],
      ["2", new Blob([b2], { type: "image/png" })],
      ["3", new Blob([b3], { type: "image/jpeg" })],
    ]);

    const result = await buildScreenshotsZipBlob(recs, {
      scope: "all",
      customCategories,
      loadOriginalBlob: async (id) => blobs.get(id) ?? null,
    });

    assert.equal(result.archiveName, "Snapnest-Export.zip");
    assert.equal(result.exportedCount, 3);
    assert.deepEqual(result.entries, [
      "Academics/slide.png",
      "Academics/SLIDE (1).png",
      "Design Inspo/ui_card_.jpg",
    ]);

    const unzipped = unzipSync(new Uint8Array(await result.blob.arrayBuffer()));
    assert.deepEqual(Array.from(unzipped["Academics/slide.png"]), Array.from(b1));
    assert.deepEqual(Array.from(unzipped["Academics/SLIDE (1).png"]), Array.from(b2));
    assert.deepEqual(Array.from(unzipped["Design Inspo/ui_card_.jpg"]), Array.from(b3));

    assert.equal(getArchiveFileName(CATEGORY_IDS.academics), "Snapnest-Academics.zip");
    assert.equal(
      getArchiveFileName("custom-design", customCategories),
      "Snapnest-Design-Inspo.zip"
    );
    assert.equal(sanitizeExportFileName("..hidden", "image/webp"), "hidden.webp");

    const used = new Set();
    assert.equal(createUniqueZipPath("Gaming", "a.png", used), "Gaming/a.png");
    assert.equal(createUniqueZipPath("Gaming", "A.PNG", used), "Gaming/A (1).PNG");
  });

  test("Updates timeline cleanly separates completed milestones from planned work", () => {
    assert.ok(COMPLETED_MILESTONES.length >= 6);
    assert.ok(PLANNED_MILESTONES.length >= 2);
    for (const m of COMPLETED_MILESTONES) {
      assert.equal(m.status, "completed");
    }
    for (const m of PLANNED_MILESTONES) {
      assert.equal(m.status, "planned");
    }
  });
});
