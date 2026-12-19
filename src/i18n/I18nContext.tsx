import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { LOCALE_MAP, type Locale } from './types';
import { translateText } from './dictionaries';

const STORAGE_KEY = 'pulseclub_locale_v1';

interface I18nContextValue {
  locale: Locale;
  dir: 'ltr' | 'rtl';
  isRtl: boolean;
  setLocale: (locale: Locale) => void;
  t: (frText: string) => string;
}

const I18nContext = createContext<I18nContextValue>({
  locale: 'fr',
  dir: 'ltr',
  isRtl: false,
  setLocale: () => undefined,
  t: (s) => s,
});

const SKIP_TAGS = new Set(['SCRIPT', 'STYLE', 'CODE', 'PRE', 'NOSCRIPT']);
const SKIP_TEXT_TAGS = new Set(['TEXTAREA', 'INPUT']);
const originalTextMap = new WeakMap<Text, string>();
const originalAttrMap = new WeakMap<Element, Map<string, string>>();
const TRANSLATABLE_ATTRS = ['placeholder', 'title', 'aria-label', 'alt'] as const;

function shouldSkipElement(el: Element | null): boolean {
  if (!el) return true;
  if (SKIP_TAGS.has(el.tagName)) return true;
  if (el.closest('[data-no-translate="true"]')) return true;
  if (el.closest('.gm-style')) return true;
  return false;
}

function applyTranslationToNode(node: Node, locale: Locale): void {
  if (node.nodeType === Node.TEXT_NODE) {
    const textNode = node as Text;
    const parent = textNode.parentElement;
    if (!parent || shouldSkipElement(parent) || SKIP_TEXT_TAGS.has(parent.tagName)) return;
    const current = textNode.nodeValue || '';
    if (!current.trim()) return;

    if (!originalTextMap.has(textNode)) {
      originalTextMap.set(textNode, current);
    }
    const base = originalTextMap.get(textNode) || current;
    const target = locale === 'fr' ? base : translateText(base, locale);
    if (textNode.nodeValue !== target) {
      textNode.nodeValue = target;
    }
    return;
  }

  if (node.nodeType === Node.ELEMENT_NODE) {
    const el = node as Element;
    if (shouldSkipElement(el)) return;

    let savedAttrs = originalAttrMap.get(el);
    for (const attr of TRANSLATABLE_ATTRS) {
      const val = el.getAttribute(attr);
      if (val === null) continue;
      if (!savedAttrs) {
        savedAttrs = new Map<string, string>();
        originalAttrMap.set(el, savedAttrs);
      }
      if (!savedAttrs.has(attr)) {
        savedAttrs.set(attr, val);
      }
      const base = savedAttrs.get(attr) || val;
      const target = locale === 'fr' ? base : translateText(base, locale);
      if (val !== target) {
        el.setAttribute(attr, target);
      }
    }

    if (el.tagName === 'INPUT') {
      const type = (el.getAttribute('type') || '').toLowerCase();
      if (type === 'button' || type === 'submit' || type === 'reset') {
        const val = el.getAttribute('value');
        if (val !== null) {
          if (!savedAttrs) {
            savedAttrs = new Map<string, string>();
            originalAttrMap.set(el, savedAttrs);
          }
          if (!savedAttrs.has('value')) {
            savedAttrs.set('value', val);
          }
          const base = savedAttrs.get('value') || val;
          const target = locale === 'fr' ? base : translateText(base, locale);
          if (val !== target) {
            el.setAttribute('value', target);
          }
        }
      }
    }

    if (SKIP_TEXT_TAGS.has(el.tagName)) return;
    el.childNodes.forEach((child) => applyTranslationToNode(child, locale));
  }
}

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(() => {
    try {
      const stored = window.localStorage.getItem(STORAGE_KEY) as Locale | null;
      if (stored && (stored === 'fr' || stored === 'ar' || stored === 'en' || stored === 'es' || stored === 'zh')) {
        return stored;
      }
    } catch {
      // ignore storage errors
    }
    return 'fr';
  });

  const meta = LOCALE_MAP[locale];

  const setLocale = useCallback((next: Locale) => {
    setLocaleState(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // ignore
    }
  }, []);

  // Update <html lang dir> and document.title immediately
  useEffect(() => {
    document.documentElement.lang = meta.code;
    document.documentElement.dir = meta.dir;
    document.documentElement.classList.toggle('rtl-locale', meta.dir === 'rtl');
    const titles: Record<Locale, string> = {
      fr: 'PulseClub — Gestion Multi-Clubs & Abonnements',
      ar: 'PulseClub — إدارة الأندية المتعددة والاشتراكات',
      en: 'PulseClub — Multi-Club & Membership Management',
      es: 'PulseClub — Gestión Multiclub y Suscripciones',
      zh: 'PulseClub — 多俱乐部与会员管理平台',
    };
    document.title = titles[locale];
  }, [meta, locale]);

  // Apply lossless DOM translation observer across the entire app
  useEffect(() => {
    const root = document.getElementById('root');
    if (!root) return;

    let applying = false;
    const runPass = (targetNode: Node) => {
      if (applying) return;
      applying = true;
      try {
        applyTranslationToNode(targetNode, locale);
      } finally {
        applying = false;
      }
    };

    // Initial pass (and restore original FR cleanly when locale === 'fr')
    runPass(root);

    if (locale === 'fr') return;

    const observer = new MutationObserver((mutations) => {
      if (applying) return;
      applying = true;
      try {
        for (const m of mutations) {
          if (m.type === 'childList') {
            m.addedNodes.forEach((added) => applyTranslationToNode(added, locale));
          } else if (m.type === 'characterData' && m.target) {
            const textNode = m.target as Text;
            const parent = textNode.parentElement;
            if (parent && !shouldSkipElement(parent) && !SKIP_TEXT_TAGS.has(parent.tagName)) {
              const raw = textNode.nodeValue || '';
              if (raw.trim()) {
                const translated = translateText(raw, locale);
                if (translated !== raw) {
                  originalTextMap.set(textNode, raw);
                  textNode.nodeValue = translated;
                }
              }
            }
          } else if (m.type === 'attributes' && m.target && m.attributeName) {
            const el = m.target as Element;
            if (!shouldSkipElement(el)) {
              const attr = m.attributeName;
              if (attr === 'value') {
                const inputType = el.tagName === 'INPUT' ? (el.getAttribute('type') || '').toLowerCase() : '';
                if (inputType !== 'button' && inputType !== 'submit' && inputType !== 'reset') continue;
              }
              const raw = el.getAttribute(attr);
              if (raw && raw.trim()) {
                const translated = translateText(raw, locale);
                if (translated !== raw) {
                  let savedAttrs = originalAttrMap.get(el);
                  if (!savedAttrs) {
                    savedAttrs = new Map<string, string>();
                    originalAttrMap.set(el, savedAttrs);
                  }
                  savedAttrs.set(attr, raw);
                  el.setAttribute(attr, translated);
                }
              }
            }
          }
        }
      } finally {
        applying = false;
      }
    });

    observer.observe(root, {
      childList: true,
      subtree: true,
      characterData: true,
      attributes: true,
      attributeFilter: ['placeholder', 'title', 'aria-label', 'alt', 'value'],
    });

    return () => observer.disconnect();
  }, [locale]);

  const t = useCallback((frText: string) => translateText(frText, locale), [locale]);

  const value = useMemo(
    () => ({
      locale,
      dir: meta.dir,
      isRtl: meta.dir === 'rtl',
      setLocale,
      t,
    }),
    [locale, meta.dir, setLocale, t]
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  return useContext(I18nContext);
}
