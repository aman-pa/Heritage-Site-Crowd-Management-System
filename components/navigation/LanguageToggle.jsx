'use client';

import { useState, useRef, useEffect } from 'react';
import { Globe, Check, ChevronDown } from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';

/**
 * User-mode 10-language translation selector dropdown.
 */
export default function LanguageToggle({ className = '', compact = false }) {
  const { language, setLanguage, languages, t } = useLanguage();
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);

  const currentLang = languages.find((l) => l.code === language) || languages[0];

  useEffect(() => {
    function handleOutsideClick(e) {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    }
    function handleEsc(e) {
      if (e.key === 'Escape') setOpen(false);
    }
    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleEsc);
    };
  }, []);

  return (
    <div ref={containerRef} className={`relative inline-block text-left ${className}`}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={t('nav.language', 'Language')}
        data-testid="language-toggle"
        className="inline-flex items-center gap-1.5 px-2.5 py-2 rounded-xl border border-heritage-sandstone/30 bg-white/80 dark:bg-heritage-charcoal-800 dark:border-heritage-charcoal-600 text-heritage-charcoal-700 dark:text-heritage-ivory-200 hover:border-heritage-green dark:hover:border-heritage-gold text-xs font-semibold transition-all shadow-heritage-subtle"
      >
        <Globe className="w-3.5 h-3.5 text-heritage-green dark:text-heritage-gold shrink-0" aria-hidden="true" />
        <span data-no-translate="true" className="font-mono text-[11px]">{compact ? currentLang.short : currentLang.nativeName}</span>
        <ChevronDown className={`w-3.5 h-3.5 transition-transform ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
      </button>

      {open && (
        <div
          role="listbox"
          aria-label="Select display language"
          className="absolute right-0 mt-2 w-56 rounded-2xl bg-white dark:bg-[#1a221e] border border-heritage-sandstone/30 dark:border-heritage-charcoal-700 shadow-heritage-lg py-1.5 z-50 max-h-80 overflow-y-auto"
        >
          <div className="px-3 py-1.5 text-[10px] font-mono uppercase tracking-wider text-heritage-charcoal-400 border-b border-heritage-sandstone/15">
            {t('nav.language', 'Language')} ({languages.length})
          </div>
          {languages.map((lang) => {
            const active = lang.code === language;
            return (
              <button
                key={lang.code}
                type="button"
                role="option"
                aria-selected={active}
                data-lang-option={lang.code}
                onClick={() => {
                  setLanguage(lang.code);
                  setOpen(false);
                }}
                className={`w-full px-3.5 py-2 text-left text-xs flex items-center justify-between transition-colors ${
                  active
                    ? 'bg-heritage-green/10 text-heritage-green dark:text-heritage-gold font-bold'
                    : 'text-heritage-charcoal dark:text-heritage-ivory-200 hover:bg-heritage-sandstone-50 dark:hover:bg-heritage-charcoal-800'
                }`}
              >
                <span data-no-translate="true" className="flex items-center gap-2">
                  <span className="font-mono text-[10px] w-6 text-heritage-charcoal-400">{lang.short}</span>
                  <span>{lang.nativeName}</span>
                  <span className="text-[10px] text-heritage-charcoal-400">({lang.name})</span>
                </span>
                {active && <Check className="w-3.5 h-3.5 text-heritage-green dark:text-heritage-gold shrink-0" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
