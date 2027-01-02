/**
 * Pure keyboard focus-management helpers for modal dialogs and drawers.
 * Uses a module-level active dialog stack so stacked modals (e.g. DeleteConfirmDialog
 * or AddCategoryModal opened on top of ScreenshotPreview) never create conflicting
 * nested focus traps: only the topmost open dialog intercepts Tab and Escape.
 */

export const FOCUSABLE_SELECTOR = [
  "a[href]",
  "area[href]",
  "button:not([disabled])",
  'input:not([disabled]):not([type="hidden"])',
  "select:not([disabled])",
  "textarea:not([disabled])",
  '[tabindex]:not([tabindex="-1"])',
  '[contenteditable="true"]',
].join(", ");

const activeDialogStack: HTMLElement[] = [];

export function registerDialog(container: HTMLElement): void {
  const existingIdx = activeDialogStack.indexOf(container);
  if (existingIdx !== -1) {
    activeDialogStack.splice(existingIdx, 1);
  }
  activeDialogStack.push(container);
}

export function unregisterDialog(container: HTMLElement): void {
  const idx = activeDialogStack.indexOf(container);
  if (idx !== -1) {
    activeDialogStack.splice(idx, 1);
  }
}

export function isTopDialog(container: HTMLElement | null): boolean {
  if (!container || activeDialogStack.length === 0) return false;
  return activeDialogStack[activeDialogStack.length - 1] === container;
}

export function getActiveDialogStackSize(): number {
  return activeDialogStack.length;
}

export function resetDialogStack(): void {
  activeDialogStack.length = 0;
}

export function isElementFocusable(element: HTMLElement): boolean {
  if (element.hasAttribute("disabled")) return false;
  if (element.getAttribute("aria-hidden") === "true") return false;
  if (element.hasAttribute("hidden")) return false;

  if (typeof element.closest === "function") {
    if (element.closest('[aria-hidden="true"], [hidden], [inert]')) {
      return false;
    }
  }

  if (typeof window !== "undefined" && typeof window.getComputedStyle === "function") {
    try {
      const style = window.getComputedStyle(element);
      if (style.display === "none" || style.visibility === "hidden") {
        return false;
      }
    } catch {
      // Ignore synthetic elements outside a full DOM CSS engine.
    }
  }

  return true;
}

export function getFocusableElements(container: HTMLElement): HTMLElement[] {
  const candidates = Array.from(
    container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)
  );
  return candidates.filter(isElementFocusable);
}

export interface DialogKeyDownOptions {
  container: HTMLElement;
  activeElement: Element | null;
  onEscape?: () => void;
  canEscape?: boolean;
}

/**
 * Handles `Escape` and `Tab` / `Shift+Tab` containment for the topmost open
 * dialog. Returns `true` when the event was handled.
 */
export function handleDialogKeyDown(
  event: Pick<KeyboardEvent, "key" | "shiftKey" | "preventDefault" | "stopPropagation">,
  options: DialogKeyDownOptions
): boolean {
  const { container, activeElement, onEscape, canEscape = true } = options;

  if (!isTopDialog(container)) {
    return false;
  }

  if (event.key === "Escape") {
    if (canEscape && onEscape) {
      event.preventDefault();
      event.stopPropagation();
      onEscape();
      return true;
    }
    return false;
  }

  if (event.key !== "Tab") {
    return false;
  }

  const focusables = getFocusableElements(container);
  if (focusables.length === 0) {
    event.preventDefault();
    container.focus();
    return true;
  }

  const first = focusables[0];
  const last = focusables[focusables.length - 1];
  const isInside =
    activeElement !== null &&
    (activeElement === container || container.contains(activeElement));

  if (!isInside) {
    event.preventDefault();
    (event.shiftKey ? last : first).focus();
    return true;
  }

  if (event.shiftKey) {
    if (activeElement === first || activeElement === container) {
      event.preventDefault();
      last.focus();
      return true;
    }
  } else if (activeElement === last) {
    event.preventDefault();
    first.focus();
    return true;
  }

  return false;
}

/**
 * Resolves the element that should receive focus when a dialog closes.
 * Restores the original triggering element if it is still connected and
 * focusable; otherwise falls back cleanly to a provided fallback or `#main-content`.
 */
export function resolveFocusRestoreTarget(
  previousTrigger: HTMLElement | null,
  fallbackElement?: HTMLElement | null,
  doc?: Document
): HTMLElement | null {
  if (
    previousTrigger &&
    previousTrigger.isConnected &&
    isElementFocusable(previousTrigger)
  ) {
    return previousTrigger;
  }

  if (
    fallbackElement &&
    fallbackElement.isConnected &&
    isElementFocusable(fallbackElement)
  ) {
    return fallbackElement;
  }

  const targetDoc =
    doc ?? (typeof document !== "undefined" ? document : undefined);
  if (targetDoc) {
    const main = targetDoc.getElementById("main-content");
    if (main && main.isConnected) {
      return main;
    }
  }

  return null;
}
