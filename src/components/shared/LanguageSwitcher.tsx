import { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { LOCALES, type Locale } from '../../i18n/types';
import { useI18n } from '../../i18n/I18nContext';

/**
 * Hardcoded inline SVG flags so they render crisply on every OS/browser
 * (including Windows) without Firebase, CDN, or emoji font dependencies.
 */
function LocaleFlag({ code }: { code: Locale }) {
  switch (code) {
    case 'fr':
      return (
        <svg
          viewBox="0 0 24 16"
          className="h-3.5 w-5 shrink-0 rounded-[3px] ring-1 ring-black/10 dark:ring-white/15"
          aria-hidden="true"
        >
          <rect width="8" height="16" x="0" y="0" fill="#0055A4" />
          <rect width="8" height="16" x="8" y="0" fill="#FFFFFF" />
          <rect width="8" height="16" x="16" y="0" fill="#EF4135" />
        </svg>
      );
    case 'ar':
      return (
        <svg
          viewBox="0 0 24 16"
          className="h-3.5 w-5 shrink-0 rounded-[3px] ring-1 ring-black/10 dark:ring-white/15"
          aria-hidden="true"
        >
          <rect width="12" height="16" x="0" y="0" fill="#006233" />
          <rect width="12" height="16" x="12" y="0" fill="#FFFFFF" />
          <path
            d="M12 3.6a4.4 4.4 0 1 0 3.2 7.4 3.55 3.55 0 1 1 0-6A4.4 4.4 0 0 0 12 3.6Z"
            fill="#D21034"
          />
          <polygon
            points="13.5,6 14.05,7.45 15.6,7.45 14.35,8.35 14.8,9.8 13.5,8.9 12.2,9.8 12.65,8.35 11.4,7.45 12.95,7.45"
            fill="#D21034"
          />
        </svg>
      );
    case 'en':
      return (
        <svg
          viewBox="0 0 24 16"
          className="h-3.5 w-5 shrink-0 rounded-[3px] ring-1 ring-black/10 dark:ring-white/15"
          aria-hidden="true"
        >
          <rect width="24" height="16" fill="#012169" />
          <path d="M0,0 L24,16 M24,0 L0,16" stroke="#FFFFFF" strokeWidth="3.2" />
          <path d="M0,0 L24,16 M24,0 L0,16" stroke="#C8102E" strokeWidth="1.4" />
          <path d="M12,0 L12,16 M0,8 L24,8" stroke="#FFFFFF" strokeWidth="5.2" />
          <path d="M12,0 L12,16 M0,8 L24,8" stroke="#C8102E" strokeWidth="3" />
        </svg>
      );
    case 'es':
      return (
        <svg
          viewBox="0 0 24 16"
          className="h-3.5 w-5 shrink-0 rounded-[3px] ring-1 ring-black/10 dark:ring-white/15"
          aria-hidden="true"
        >
          <rect width="24" height="4" x="0" y="0" fill="#AA151B" />
          <rect width="24" height="8" x="0" y="4" fill="#F1BF00" />
          <rect width="24" height="4" x="0" y="12" fill="#AA151B" />
          <rect width="2.4" height="3.2" x="5.6" y="6.4" rx="0.5" fill="#AA151B" />
          <circle cx="6.8" cy="7.5" r="0.7" fill="#F1BF00" />
        </svg>
      );
    case 'zh':
      return (
        <svg
          viewBox="0 0 24 16"
          className="h-3.5 w-5 shrink-0 rounded-[3px] ring-1 ring-black/10 dark:ring-white/15"
          aria-hidden="true"
        >
          <rect width="24" height="16" fill="#DE2910" />
          <polygon
            points="5,2.4 5.7,4.5 7.9,4.5 6.1,5.8 6.8,7.9 5,6.6 3.2,7.9 3.9,5.8 2.1,4.5 4.3,4.5"
            fill="#FFDE00"
          />
          <circle cx="9.8" cy="2.6" r="0.75" fill="#FFDE00" />
          <circle cx="11.3" cy="4.4" r="0.75" fill="#FFDE00" />
          <circle cx="11.3" cy="6.8" r="0.75" fill="#FFDE00" />
          <circle cx="9.8" cy="8.5" r="0.75" fill="#FFDE00" />
        </svg>
      );
  }
}

interface LanguageSwitcherProps {
  compact?: boolean;
  placement?: 'top' | 'bottom';
}

export function LanguageSwitcher({
  compact = false,
  placement = 'bottom',
}: LanguageSwitcherProps) {
  const { locale, setLocale } = useI18n();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const onDocClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    window.addEventListener('keydown', onEsc);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      window.removeEventListener('keydown', onEsc);
    };
  }, [open]);

  const current = LOCALES.find((l) => l.code === locale) || LOCALES[0];
  const openUpward = placement === 'top';

  return (
    <div
      ref={ref}
      data-no-translate="true"
      className={compact ? 'relative shrink-0' : 'relative w-full'}
    >
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={`Language: ${current.nativeLabel}`}
        aria-haspopup="listbox"
        aria-expanded={open}
        title={current.nativeLabel}
        className={
          compact
            ? 'flex h-9 items-center gap-1.5 rounded-xl border border-petrol-200 bg-white px-2 text-xs font-extrabold text-petrol-900 hover:bg-petrol-50 dark:border-white/15 dark:bg-white/5 dark:text-white dark:hover:bg-white/10 transition cursor-pointer'
            : 'flex w-full min-h-[42px] items-center justify-between gap-2 rounded-xl border border-petrol-200 bg-white px-3 py-2 text-xs font-extrabold text-petrol-900 hover:bg-petrol-50 dark:border-white/15 dark:bg-white/5 dark:text-white dark:hover:bg-white/10 transition cursor-pointer'
        }
      >
        {compact ? (
          <>
            <LocaleFlag code={current.code} />
            <span className="hidden sm:inline">{current.shortLabel}</span>
          </>
        ) : (
          <span className="flex items-center gap-2.5 min-w-0">
            <LocaleFlag code={current.code} />
            <span className="truncate">{current.nativeLabel}</span>
            <span className="rounded-md bg-petrol-50 px-1.5 py-0.5 text-[10px] font-bold text-petrol-700 dark:bg-white/10 dark:text-slate-300 shrink-0">
              {current.shortLabel}
            </span>
          </span>
        )}
        <ChevronDown
          className={`h-3.5 w-3.5 opacity-60 shrink-0 transition-transform ${
            open ? (openUpward ? '' : 'rotate-180') : openUpward ? 'rotate-180' : ''
          }`}
        />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            role="listbox"
            aria-label="Language"
            initial={{ opacity: 0, y: openUpward ? -6 : 6, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: openUpward ? -4 : 4, scale: 0.96 }}
            transition={{ duration: 0.14 }}
            className={`absolute z-50 rounded-2xl border border-petrol-900/10 bg-white p-1.5 shadow-xl dark:border-white/12 dark:bg-[#1A1E36] ${
              compact ? 'end-0 w-48' : 'start-0 w-full min-w-48'
            } ${openUpward ? 'bottom-full mb-2' : 'top-full mt-2'}`}
          >
            {LOCALES.map((loc) => {
              const active = loc.code === locale;
              return (
                <button
                  key={loc.code}
                  type="button"
                  role="option"
                  aria-selected={active}
                  onClick={() => {
                    setLocale(loc.code);
                    setOpen(false);
                  }}
                  className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-xs font-bold transition cursor-pointer ${
                    active
                      ? 'bg-petrol-800 text-white dark:bg-apricot-500/20 dark:text-apricot-300'
                      : 'text-petrol-900 hover:bg-petrol-50 dark:text-slate-200 dark:hover:bg-white/10'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <LocaleFlag code={loc.code} />
                    <span>{loc.nativeLabel}</span>
                  </span>
                  {active && <Check className="h-3.5 w-3.5 text-apricot-400" />}
                </button>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
