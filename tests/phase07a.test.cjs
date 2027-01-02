const assert = require("node:assert/strict");
const fs = require("node:fs");
const Module = require("node:module");
const path = require("node:path");
const { describe, test, beforeEach } = require("node:test");

const repoRoot = path.resolve(__dirname, "..");
const distRoot = path.join(repoRoot, ".test-dist");
const origResolve = Module._resolveFilename;
Module._resolveFilename = function (request, parent, isMain, options) {
  if (request.startsWith("@/")) {
    const mapped = path.join(distRoot, request.slice(2));
    return origResolve.call(this, mapped, parent, isMain, options);
  }
  return origResolve.call(this, request, parent, isMain, options);
};

const {
  CATEGORY_COLOR_TOKENS,
  CORE_COLOR_TOKENS,
  getContrastRatio,
} = require("@/lib/design-tokens");
const {
  getActiveDialogStackSize,
  getFocusableElements,
  handleDialogKeyDown,
  isTopDialog,
  registerDialog,
  resetDialogStack,
  resolveFocusRestoreTarget,
  unregisterDialog,
} = require("@/lib/a11y/focus-trap");

function createFakeElement(id, options = {}) {
  const attrs = new Map(Object.entries(options.attrs ?? {}));
  let focused = false;
  const el = {
    id,
    isConnected: options.isConnected ?? true,
    _children: [],
    hasAttribute(name) {
      return attrs.has(name);
    },
    getAttribute(name) {
      return attrs.get(name) ?? null;
    },
    closest() {
      return null;
    },
    focus() {
      focused = true;
      if (options.onFocus) options.onFocus(el);
    },
    wasFocused() {
      return focused;
    },
    resetFocused() {
      focused = false;
    },
    contains(target) {
      return target === el || this._children.includes(target);
    },
    querySelectorAll() {
      return this._children;
    },
  };
  return el;
}

describe("Phase 07A — Design Tokens & WCAG 2.2 AA Contrast Math", () => {
  const globalsCss = fs.readFileSync(
    path.join(repoRoot, "app", "globals.css"),
    "utf8"
  );

  test("app/globals.css stays synchronized with CORE_COLOR_TOKENS and CATEGORY_COLOR_TOKENS", () => {
    assert.match(globalsCss, new RegExp(`--text-muted:\\s*${CORE_COLOR_TOKENS.textMuted}`, "i"));
    assert.match(globalsCss, new RegExp(`--border-control:\\s*${CORE_COLOR_TOKENS.borderControl}`, "i"));
    assert.match(globalsCss, new RegExp(`--border-control-hover:\\s*${CORE_COLOR_TOKENS.borderControlHover}`, "i"));

    for (const [accent, set] of Object.entries(CATEGORY_COLOR_TOKENS)) {
      assert.match(globalsCss, new RegExp(`--cat-${accent}-bg:\\s*${set.bg}`, "i"));
      assert.match(globalsCss, new RegExp(`--cat-${accent}-fg:\\s*${set.fg}`, "i"));
      assert.match(globalsCss, new RegExp(`--cat-${accent}-border:\\s*${set.border}`, "i"));
    }
  });

  test("primary, secondary, and muted text tokens pass >= 4.5:1 on surface, canvas, and subtle", () => {
    const surfaces = [
      CORE_COLOR_TOKENS.bgSurface,
      CORE_COLOR_TOKENS.bgCanvas,
      CORE_COLOR_TOKENS.bgSubtle,
    ];
    for (const fg of [
      CORE_COLOR_TOKENS.textPrimary,
      CORE_COLOR_TOKENS.textSecondary,
      CORE_COLOR_TOKENS.textMuted,
    ]) {
      for (const bg of surfaces) {
        const ratio = getContrastRatio(fg, bg);
        assert.ok(
          ratio >= 4.5,
          `Expected ${fg} on ${bg} to be >= 4.5:1, got ${ratio.toFixed(2)}:1`
        );
      }
    }
  });

  test("interactive control border tokens pass >= 3.0:1 (WCAG 1.4.11) on all core surfaces", () => {
    for (const bg of [
      CORE_COLOR_TOKENS.bgSurface,
      CORE_COLOR_TOKENS.bgCanvas,
      CORE_COLOR_TOKENS.bgSubtle,
    ]) {
      const ratio = getContrastRatio(CORE_COLOR_TOKENS.borderControl, bg);
      assert.ok(
        ratio >= 3.0,
        `Expected --border-control on ${bg} to be >= 3.0:1, got ${ratio.toFixed(2)}:1`
      );
    }
  });

  test("brand, sage, warning, and all 12 consolidated category accents pass >= 4.5:1", () => {
    assert.ok(getContrastRatio("#ffffff", CORE_COLOR_TOKENS.accentPrimary) >= 4.5);
    assert.ok(getContrastRatio(CORE_COLOR_TOKENS.accentPrimary, CORE_COLOR_TOKENS.accentPrimarySoft) >= 4.5);
    assert.ok(getContrastRatio(CORE_COLOR_TOKENS.accentSage, CORE_COLOR_TOKENS.accentSageSoft) >= 4.5);
    assert.ok(getContrastRatio(CORE_COLOR_TOKENS.warningText, CORE_COLOR_TOKENS.warningSoft) >= 4.5);

    for (const [accent, set] of Object.entries(CATEGORY_COLOR_TOKENS)) {
      const onBg = getContrastRatio(set.fg, set.bg);
      const onWhite = getContrastRatio(set.fg, "#ffffff");
      assert.ok(onBg >= 4.5, `Category ${accent} fg on bg failed: ${onBg.toFixed(2)}:1`);
      assert.ok(onWhite >= 4.5, `Category ${accent} fg on white failed: ${onWhite.toFixed(2)}:1`);
    }
  });
});

describe("Phase 07A — Reduced-Motion & CSS Hygiene", () => {
  test("globals.css provides intentional prefers-reduced-motion rules", () => {
    const css = fs.readFileSync(path.join(repoRoot, "app", "globals.css"), "utf8");
    assert.match(css, /@media\s*\(\s*prefers-reduced-motion:\s*reduce\s*\)/);
    assert.match(css, /scroll-behavior:\s*auto/);
    assert.match(css, /\.animate-pulse[\s\S]*animation:\s*none/);
    assert.match(css, /\.motion-safe-transform/);
  });

  test("components do not use transition-all or hardcoded Tailwind rainbow accents in CategoryIcon", () => {
    const categoryIconSrc = fs.readFileSync(
      path.join(repoRoot, "components", "ui", "CategoryIcon.tsx"),
      "utf8"
    );
    assert.doesNotMatch(
      categoryIconSrc,
      /(bg|text|border)-(indigo|sky|rose|violet|teal|amber|stone|orange|emerald)-\d+/
    );

    function walk(dir, acc = []) {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) walk(full, acc);
        else if (entry.name.endsWith(".tsx")) acc.push(full);
      }
      return acc;
    }

    for (const file of walk(path.join(repoRoot, "components"))) {
      const src = fs.readFileSync(file, "utf8");
      assert.doesNotMatch(src, /\btransition-all\b/, `Found transition-all in ${file}`);
    }
  });
});

describe("Phase 07A — Reusable Dialog & Drawer Focus Management", () => {
  beforeEach(() => {
    resetDialogStack();
  });

  test("wraps Tab from last -> first and Shift+Tab from first -> last inside the dialog", () => {
    let currentFocus = null;
    const dialog = createFakeElement("dialog", { onFocus: (e) => (currentFocus = e) });
    const btnFirst = createFakeElement("btn-first", { onFocus: (e) => (currentFocus = e) });
    const btnDisabled = createFakeElement("btn-disabled", { attrs: { disabled: "" } });
    const btnLast = createFakeElement("btn-last", { onFocus: (e) => (currentFocus = e) });
    dialog._children = [btnFirst, btnDisabled, btnLast];

    const focusables = getFocusableElements(dialog);
    assert.deepEqual(focusables.map((e) => e.id), ["btn-first", "btn-last"]);

    registerDialog(dialog);

    // Tab on last element wraps to first
    let prevented = false;
    currentFocus = btnLast;
    const handledForward = handleDialogKeyDown(
      {
        key: "Tab",
        shiftKey: false,
        preventDefault: () => {
          prevented = true;
        },
        stopPropagation: () => {},
      },
      { container: dialog, activeElement: currentFocus }
    );
    assert.equal(handledForward, true);
    assert.equal(prevented, true);
    assert.equal(currentFocus.id, "btn-first");

    // Shift+Tab on first element wraps to last
    prevented = false;
    const handledBackward = handleDialogKeyDown(
      {
        key: "Tab",
        shiftKey: true,
        preventDefault: () => {
          prevented = true;
        },
        stopPropagation: () => {},
      },
      { container: dialog, activeElement: currentFocus }
    );
    assert.equal(handledBackward, true);
    assert.equal(prevented, true);
    assert.equal(currentFocus.id, "btn-last");
  });

  test("handles Escape only when allowed and enforces top-of-stack precedence without nested traps", () => {
    const parentDialog = createFakeElement("preview-dialog");
    const childDialog = createFakeElement("delete-dialog");

    registerDialog(parentDialog);
    registerDialog(childDialog);
    assert.equal(getActiveDialogStackSize(), 2);
    assert.equal(isTopDialog(parentDialog), false);
    assert.equal(isTopDialog(childDialog), true);

    let parentEscaped = false;
    let childEscaped = false;

    // Parent must ignore Escape while child is on top
    const parentHandled = handleDialogKeyDown(
      { key: "Escape", shiftKey: false, preventDefault: () => {}, stopPropagation: () => {} },
      { container: parentDialog, activeElement: null, onEscape: () => (parentEscaped = true) }
    );
    assert.equal(parentHandled, false);
    assert.equal(parentEscaped, false);

    // Child ignores Escape when canEscape=false (e.g. busy deleting/exporting)
    const busyHandled = handleDialogKeyDown(
      { key: "Escape", shiftKey: false, preventDefault: () => {}, stopPropagation: () => {} },
      {
        container: childDialog,
        activeElement: null,
        canEscape: false,
        onEscape: () => (childEscaped = true),
      }
    );
    assert.equal(busyHandled, false);
    assert.equal(childEscaped, false);

    // Child handles Escape when canEscape=true
    const childHandled = handleDialogKeyDown(
      { key: "Escape", shiftKey: false, preventDefault: () => {}, stopPropagation: () => {} },
      {
        container: childDialog,
        activeElement: null,
        canEscape: true,
        onEscape: () => (childEscaped = true),
      }
    );
    assert.equal(childHandled, true);
    assert.equal(childEscaped, true);

    // After child closes, parent becomes top dialog again
    unregisterDialog(childDialog);
    assert.equal(isTopDialog(parentDialog), true);
  });

  test("restores focus to original trigger or safely falls back when trigger was deleted", () => {
    const liveTrigger = createFakeElement("trigger-btn", { isConnected: true });
    const removedTrigger = createFakeElement("deleted-card-btn", { isConnected: false });
    const mainLandmark = createFakeElement("main-content", { isConnected: true });
    const fakeDoc = {
      getElementById(id) {
        return id === "main-content" ? mainLandmark : null;
      },
    };

    assert.equal(resolveFocusRestoreTarget(liveTrigger, null, fakeDoc), liveTrigger);
    assert.equal(resolveFocusRestoreTarget(removedTrigger, null, fakeDoc), mainLandmark);
  });
});
