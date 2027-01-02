const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { describe, test } = require("node:test");

const repoRoot = path.resolve(__dirname, "..");

function readSource(...segments) {
  return fs.readFileSync(path.join(repoRoot, ...segments), "utf8");
}

describe("Phase 07C — Category Rail, Card Hierarchy & ARIA Hygiene", () => {
  test("category rail uses a valid toggle group instead of mixing <select> inside role=tablist", () => {
    const dashboard = readSource("components", "dashboard", "DashboardClient.tsx");
    assert.doesNotMatch(dashboard, /role="tablist"/);
    assert.match(dashboard, /role="group"\s*\r?\n?\s*aria-label="Quick category filters"/);
    assert.match(dashboard, /aria-controls="collections-directory-grid"/);
    assert.match(dashboard, /id="collections-directory-grid"/);
    assert.match(dashboard, /overflow-x-auto rail-scroll/);
  });

  test("upload sessions bar stays a single-row scrollable group without multi-row pileup", () => {
    const sessionsBar = readSource("components", "gallery", "UploadSessionsBar.tsx");
    assert.match(sessionsBar, /role="group"/);
    assert.match(sessionsBar, /overflow-x-auto rail-scroll/);
    assert.match(sessionsBar, /aria-pressed=/);
  });

  test("screenshot cards reveal selection checkboxes on keyboard focus-within and provide accessible status text", () => {
    const card = readSource("components", "gallery", "ScreenshotCard.tsx");
    assert.match(card, /sm:group-focus-within:opacity-100/);
    assert.match(card, /className=\{compact \? "sr-only" : undefined\}/);
    assert.doesNotMatch(card, /inline-flex h-7 w-7/);
  });

  test("sidebar and tablet nav track active workspace section instead of hardcoding overview", () => {
    const sidebar = readSource("components", "layout", "Sidebar.tsx");
    const shell = readSource("components", "layout", "AppShell.tsx");
    assert.match(sidebar, /activeHomeSection === item\.id/);
    assert.match(shell, /activeHomeSection === item\.id/);
    assert.match(sidebar, /resolveNavTargetFromHash/);
    assert.match(shell, /resolveNavTargetFromHash/);
  });
});

describe("Phase 07C — Dialog Accessibility, Control Borders & Touch Targets", () => {
  test("ExportZipDialog progressbar has an accessible label and 40px action buttons", () => {
    const exportDialog = readSource("components", "export", "ExportZipDialog.tsx");
    assert.match(exportDialog, /role="progressbar"[\s\S]*?aria-label="ZIP export progress"/);
    assert.match(exportDialog, /h-10 w-10/);
    assert.match(exportDialog, /min-h-\[40px\]/);
  });

  test("AddCategoryModal wires aria-invalid and aria-describedby to the category name input", () => {
    const modal = readSource("components", "gallery", "AddCategoryModal.tsx");
    assert.match(modal, /id="custom-category-name-input"[\s\S]*?aria-invalid=/);
    assert.match(modal, /aria-describedby=/);
    assert.match(modal, /id="custom-category-error"/);
    assert.match(modal, /id="custom-category-validation"/);
  });

  test("SelectedFileList and AIOrganizerBar avoid tiny <32px dismiss buttons", () => {
    const selectedList = readSource("components", "upload", "SelectedFileList.tsx");
    const aiBar = readSource("components", "ai", "AIOrganizerBar.tsx");
    assert.doesNotMatch(selectedList, /\bh-[56]\s+w-[56]\b/);
    assert.doesNotMatch(aiBar, /\bh-7\s+w-7\b/);
  });

  test("outline interactive buttons use border-control consistently across BulkActionBar, About, and Updates", () => {
    const bulkBar = readSource("components", "gallery", "BulkActionBar.tsx");
    const about = readSource("app", "about", "page.tsx");
    const updates = readSource("app", "updates", "page.tsx");

    assert.doesNotMatch(bulkBar, /id="bulk-deselect-button"[\s\S]{0,220}border-line\b/);
    assert.doesNotMatch(bulkBar, /id="bulk-exit-button"[\s\S]{0,220}border-line\b/);
    assert.doesNotMatch(bulkBar, /id="bulk-add-other-button"[\s\S]{0,220}border-line-strong\b/);
    assert.match(about, /href="\/updates"[\s\S]{0,180}border-control/);
    assert.match(updates, /href="\/about"[\s\S]{0,180}border-control/);
  });
});
