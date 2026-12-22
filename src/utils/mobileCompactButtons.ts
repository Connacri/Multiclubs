import { useEffect } from 'react';

const MOBILE_MAX_WIDTH = 639;
const COMPACT_ATTR = 'data-mobile-icon-only';
const AUTO_ARIA_ATTR = 'data-mobile-auto-aria';
const AUTO_TITLE_ATTR = 'data-mobile-auto-title';
const LINE_TOLERANCE_PX = 4;
const MAX_BUTTON_HEIGHT_PX = 104;

export interface RectLike {
  top: number;
  width: number;
  height: number;
}

/**
 * Counts how many distinct vertical text lines are occupied by client rects.
 */
export function countTextLines(rects: ReadonlyArray<RectLike>, tolerance = LINE_TOLERANCE_PX): number {
  const lineTops: number[] = [];
  for (const r of rects) {
    if (r.width <= 1 || r.height <= 1) continue;
    if (!lineTops.some((t) => Math.abs(t - r.top) < tolerance)) {
      lineTops.push(r.top);
    }
  }
  return lineTops.length;
}

/**
 * Normalizes multi-space / newline button text into a single accessible label.
 */
export function extractButtonLabel(rawText: string): string {
  return rawText.replace(/\s+/g, ' ').trim();
}

/**
 * Determines whether a button should never be collapsed to icon-only on mobile
 * (e.g. vertical dock tabs, multi-block interactive cards, explicit opt-outs).
 */
export function shouldSkipButtonElement(
  el: HTMLButtonElement,
  rect: DOMRect,
  style: CSSStyleDeclaration
): boolean {
  if (el.hasAttribute('data-keep-label') || el.classList.contains('btn-amber')) return true;
  if (style.display === 'none' || style.visibility === 'hidden' || style.opacity === '0') {
    return true;
  }
  if (rect.width === 0 || rect.height === 0 || rect.height > MAX_BUTTON_HEIGHT_PX) {
    return true;
  }
  // Skip mobile bottom dock tabs where icon sits above short label
  if (el.closest('nav[aria-label*="Navigation mobile"]') || el.closest('nav[aria-label*="mobile"]')) {
    return true;
  }
  // Skip vertical tile/tab layouts and card-style row buttons
  if (style.flexDirection === 'column' || style.flexDirection === 'column-reverse') return true;
  if (el.querySelector('p, h1, h2, h3, h4, ul, ol, article, img')) return true;
  // Must have a direct SVG icon so collapsing text never produces an empty button
  if (!el.querySelector(':scope > svg')) return true;
  return false;
}

function getMaxTextLinesInButton(btn: HTMLButtonElement): number {
  const walker = document.createTreeWalker(btn, NodeFilter.SHOW_TEXT);
  let maxLines = 1;
  let node: Node | null;
  while ((node = walker.nextNode())) {
    if (!node.textContent || !node.textContent.trim()) continue;
    const parentEl = node.parentElement;
    if (parentEl) {
      const ps = window.getComputedStyle(parentEl);
      if (ps.display === 'none' || ps.visibility === 'hidden') continue;
    }
    const range = document.createRange();
    range.selectNodeContents(node);
    const rects = Array.from(range.getClientRects());
    const lines = countTextLines(rects);
    if (lines > maxLines) maxLines = lines;
  }
  return maxLines;
}

function restoreButton(btn: HTMLButtonElement) {
  if (!btn.hasAttribute(COMPACT_ATTR)) return;
  btn.removeAttribute(COMPACT_ATTR);
  if (btn.hasAttribute(AUTO_ARIA_ATTR)) {
    btn.removeAttribute('aria-label');
    btn.removeAttribute(AUTO_ARIA_ATTR);
  }
  if (btn.hasAttribute(AUTO_TITLE_ATTR)) {
    btn.removeAttribute('title');
    btn.removeAttribute(AUTO_TITLE_ATTR);
  }
}

function restoreAllButtons() {
  document.querySelectorAll<HTMLButtonElement>(`button[${COMPACT_ATTR}]`).forEach(restoreButton);
}

function evaluateButton(btn: HTMLButtonElement) {
  if (btn.hasAttribute(COMPACT_ATTR)) return;
  const style = window.getComputedStyle(btn);
  const rect = btn.getBoundingClientRect();
  if (shouldSkipButtonElement(btn, rect, style)) return;

  const label = extractButtonLabel(btn.innerText || btn.textContent || '');
  if (!label) return;

  const lines = getMaxTextLinesInButton(btn);
  if (lines <= 1) return;

  if (!btn.getAttribute('aria-label')) {
    btn.setAttribute('aria-label', label);
    btn.setAttribute(AUTO_ARIA_ATTR, '1');
  }
  if (!btn.getAttribute('title')) {
    btn.setAttribute('title', label);
    btn.setAttribute(AUTO_TITLE_ATTR, '1');
  }
  btn.setAttribute(COMPACT_ATTR, 'true');
}

/**
 * Globally collapses any icon+text button whose label wraps onto 2+ lines on mobile (< 640px)
 * into a clean, accessible icon-only button. Automatically restores labels on wider viewports.
 */
export function useAutoCompactMobileButtons() {
  useEffect(() => {
    if (typeof window === 'undefined' || typeof document === 'undefined') return;

    const mq = window.matchMedia(`(max-width: ${MOBILE_MAX_WIDTH}px)`);
    let rafId = 0;
    let lastWidth = window.innerWidth;

    const scan = (forceReset = false) => {
      if (rafId) window.cancelAnimationFrame(rafId);
      rafId = window.requestAnimationFrame(() => {
        if (!mq.matches) {
          restoreAllButtons();
          return;
        }
        if (forceReset) {
          restoreAllButtons();
        }
        document.querySelectorAll<HTMLButtonElement>('button').forEach(evaluateButton);
      });
    };

    const onResize = () => {
      const nextWidth = window.innerWidth;
      const changed = Math.abs(nextWidth - lastWidth) >= 8;
      lastWidth = nextWidth;
      if (!mq.matches) {
        restoreAllButtons();
        return;
      }
      if (changed) {
        scan(true);
      }
    };

    const observer = new MutationObserver(() => {
      if (mq.matches) {
        scan(false);
      }
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true,
      characterData: true,
    });

    window.addEventListener('resize', onResize, { passive: true });
    if (mq.addEventListener) {
      mq.addEventListener('change', onResize);
    }

    // Initial scan after first paint + fonts ready
    scan(true);
    const fontsReady = document.fonts?.ready;
    if (fontsReady) {
      void fontsReady.then(() => {
        if (mq.matches) scan(true);
      });
    }

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      observer.disconnect();
      window.removeEventListener('resize', onResize);
      if (mq.removeEventListener) {
        mq.removeEventListener('change', onResize);
      }
      restoreAllButtons();
    };
  }, []);
}
