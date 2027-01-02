"use client";

import { useEffect, useRef, type RefObject } from "react";
import {
  getFocusableElements,
  handleDialogKeyDown,
  registerDialog,
  resolveFocusRestoreTarget,
  unregisterDialog,
} from "@/lib/a11y/focus-trap";

// Reference-counted body scroll lock so stacked modals do not unlock scrolling
// while a parent modal remains open underneath.
let bodyScrollLockCount = 0;
let savedBodyOverflow: string | null = null;

function acquireBodyScrollLock(): void {
  if (typeof document === "undefined") return;
  if (bodyScrollLockCount === 0) {
    savedBodyOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
  }
  bodyScrollLockCount += 1;
}

function releaseBodyScrollLock(): void {
  if (typeof document === "undefined") return;
  bodyScrollLockCount = Math.max(0, bodyScrollLockCount - 1);
  if (bodyScrollLockCount === 0 && savedBodyOverflow !== null) {
    document.body.style.overflow = savedBodyOverflow;
    savedBodyOverflow = null;
  }
}

export interface UseDialogFocusTrapOptions {
  isOpen: boolean;
  containerRef: RefObject<HTMLElement | null>;
  onEscape?: () => void;
  canEscape?: boolean;
  initialFocusRef?: RefObject<HTMLElement | null>;
  restoreFocusFallback?: () => HTMLElement | null;
  lockBodyScroll?: boolean;
}

/**
 * Accessible focus management for modal dialogs and drawers:
 * - Moves focus into the dialog once upon opening (never steals focus on updates)
 * - Traps Tab / Shift+Tab within the topmost open dialog (stack-safe)
 * - Handles Escape when allowed
 * - Restores focus to the original trigger (or safe fallback if removed) on close
 */
export function useDialogFocusTrap({
  isOpen,
  containerRef,
  onEscape,
  canEscape = true,
  initialFocusRef,
  restoreFocusFallback,
  lockBodyScroll = false,
}: UseDialogFocusTrapOptions): void {
  const onEscapeRef = useRef(onEscape);
  const canEscapeRef = useRef(canEscape);
  const restoreFallbackRef = useRef(restoreFocusFallback);

  useEffect(() => {
    onEscapeRef.current = onEscape;
    canEscapeRef.current = canEscape;
    restoreFallbackRef.current = restoreFocusFallback;
  });

  useEffect(() => {
    if (!isOpen) return;
    const container = containerRef.current;
    if (!container) return;

    const previousTrigger =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;

    registerDialog(container);
    if (lockBodyScroll) {
      acquireBodyScrollLock();
    }

    // Move focus inside the dialog once when opened (skip if already inside).
    const alreadyInside =
      document.activeElement !== null &&
      container.contains(document.activeElement);

    if (!alreadyInside) {
      const preferred = initialFocusRef?.current;
      if (preferred && container.contains(preferred)) {
        preferred.focus();
      } else {
        const focusables = getFocusableElements(container);
        if (focusables.length > 0) {
          focusables[0].focus();
        } else {
          container.focus();
        }
      }
    }

    function onKeyDown(event: KeyboardEvent) {
      if (!container) return;
      handleDialogKeyDown(event, {
        container,
        activeElement: document.activeElement,
        onEscape: onEscapeRef.current,
        canEscape: canEscapeRef.current,
      });
    }

    document.addEventListener("keydown", onKeyDown, true);

    return () => {
      document.removeEventListener("keydown", onKeyDown, true);
      unregisterDialog(container);
      if (lockBodyScroll) {
        releaseBodyScrollLock();
      }

      const restoreTarget = resolveFocusRestoreTarget(
        previousTrigger,
        restoreFallbackRef.current?.()
      );
      if (restoreTarget) {
        restoreTarget.focus();
      }
    };
  }, [isOpen, containerRef, initialFocusRef, lockBodyScroll]);
}
