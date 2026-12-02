'use client';

import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';
import { useLanguage } from '@/context/LanguageContext';

const SKIP_TAGS = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'TEXTAREA', 'CODE', 'PRE', 'SVG', 'PATH']);
const TRANSLATABLE_ATTRS = ['placeholder', 'title', 'aria-label'];
const OBSERVER_CONFIG = {
  childList: true,
  subtree: true,
  characterData: true,
  attributes: true,
  attributeFilter: TRANSLATABLE_ATTRS,
};

const origTextMap = new WeakMap();
const appliedTextMap = new WeakMap();

const attrOrigMap = {
  placeholder: new WeakMap(),
  title: new WeakMap(),
  'aria-label': new WeakMap(),
};

const attrAppliedMap = {
  placeholder: new WeakMap(),
  title: new WeakMap(),
  'aria-label': new WeakMap(),
};

// Track whether any DOM nodes have ever been translated so switching back to 'en' can skip unnecessary work on fresh loads
let hasTranslatedDom = false;
let cachedTranslateFn = null;

async function getTranslateFn() {
  if (cachedTranslateFn) return cachedTranslateFn;
  const mod = await import('@/lib/domTranslations');
  cachedTranslateFn = mod.translateDynamicText;
  return cachedTranslateFn;
}

function isExcludedElement(el) {
  if (!el || el.nodeType !== 1) return true;
  if (SKIP_TAGS.has(el.tagName)) return true;
  if (el.closest?.('[data-no-translate="true"], .notranslate')) return true;
  return false;
}

function processTextNode(node, targetLang, translateFn) {
  if (!node || node.nodeType !== 3) return;
  const parent = node.parentElement;
  if (!parent || isExcludedElement(parent)) return;

  const current = node.nodeValue || '';
  if (!current.trim()) return;

  const applied = appliedTextMap.get(node);
  let orig;
  if (applied && current === applied.value) {
    orig = origTextMap.get(node) ?? current;
  } else {
    orig = current;
    origTextMap.set(node, orig);
  }

  const desired = targetLang === 'en' || !translateFn ? orig : translateFn(targetLang, orig);

  if (desired !== current) {
    node.nodeValue = desired;
  }

  if (targetLang === 'en' || desired === orig) {
    appliedTextMap.delete(node);
  } else {
    hasTranslatedDom = true;
    appliedTextMap.set(node, { lang: targetLang, value: desired });
  }
}

function processElementAttrs(el, targetLang, translateFn) {
  if (isExcludedElement(el)) return;

  for (const attr of TRANSLATABLE_ATTRS) {
    if (!el.hasAttribute(attr)) continue;
    const current = el.getAttribute(attr);
    if (!current || !current.trim()) continue;

    const applied = attrAppliedMap[attr].get(el);
    let orig;
    if (applied && current === applied.value) {
      orig = attrOrigMap[attr].get(el) ?? current;
    } else {
      orig = current;
      attrOrigMap[attr].set(el, orig);
    }

    const desired = targetLang === 'en' || !translateFn ? orig : translateFn(targetLang, orig);
    if (desired !== current) {
      el.setAttribute(attr, desired);
    }

    if (targetLang === 'en' || desired === orig) {
      attrAppliedMap[attr].delete(el);
    } else {
      hasTranslatedDom = true;
      attrAppliedMap[attr].set(el, { lang: targetLang, value: desired });
    }
  }
}

function translateSubtree(root, targetLang, translateFn) {
  if (!root || typeof document === 'undefined') return;

  if (root.nodeType === 3) {
    processTextNode(root, targetLang, translateFn);
    return;
  }

  if (root.nodeType === 1) {
    if (isExcludedElement(root)) return;
    processElementAttrs(root, targetLang, translateFn);
  }

  const walker = document.createTreeWalker(root, 5 /* SHOW_ELEMENT | SHOW_TEXT */);
  let current = walker.nextNode();
  while (current) {
    if (current.nodeType === 1) {
      processElementAttrs(current, targetLang, translateFn);
    } else if (current.nodeType === 3) {
      processTextNode(current, targetLang, translateFn);
    }
    current = walker.nextNode();
  }
}

/**
 * Automatic client-side user-mode DOM translator.
 * Lazily loads full 9-language dictionaries when a user selects a non-English language,
 * translates headings, paragraphs, forms, monument dossiers, statuses, and templates,
 * and reverts cleanly when returning to English or entering /admin routes.
 */
export default function DomTranslator() {
  const { language } = useLanguage();
  const pathname = usePathname();
  const langRef = useRef('en');

  const effectiveLang = pathname?.startsWith('/admin') ? 'en' : language;
  langRef.current = effectiveLang;

  useEffect(() => {
    if (typeof document === 'undefined' || !document.body) return;

    let cancelled = false;
    let observer = null;
    let rafId = null;

    const runWithObserverPaused = (fn) => {
      if (observer) observer.disconnect();
      try {
        fn();
      } finally {
        if (observer && document.body && langRef.current !== 'en') {
          observer.observe(document.body, OBSERVER_CONFIG);
        }
      }
    };

    if (effectiveLang === 'en') {
      if (hasTranslatedDom) {
        translateSubtree(document.body, 'en', null);
      }
      return () => {};
    }

    getTranslateFn()
      .then((translateFn) => {
        if (cancelled || !document.body) return;

        observer = new MutationObserver((mutations) => {
          const targetLang = langRef.current;
          if (targetLang === 'en') return;
          runWithObserverPaused(() => {
            for (const mutation of mutations) {
              if (mutation.type === 'characterData') {
                processTextNode(mutation.target, targetLang, translateFn);
              } else if (mutation.type === 'attributes') {
                processElementAttrs(mutation.target, targetLang, translateFn);
              } else if (mutation.type === 'childList') {
                mutation.addedNodes.forEach((node) => translateSubtree(node, targetLang, translateFn));
              }
            }
          });
        });

        runWithObserverPaused(() => {
          translateSubtree(document.body, effectiveLang, translateFn);
        });

        rafId = window.requestAnimationFrame(() => {
          if (cancelled || !document.body) return;
          runWithObserverPaused(() => {
            translateSubtree(document.body, effectiveLang, translateFn);
          });
        });
      })
      .catch(() => {});

    return () => {
      cancelled = true;
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      if (observer) observer.disconnect();
    };
  }, [effectiveLang, pathname]);

  return null;
}
