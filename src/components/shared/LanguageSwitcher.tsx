import { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { LOCALES } from '../../i18n/types';
import { useI18n } from '../../i18n/I18nContext';

interface LanguageSwitcherProps {
  compact?: boolean;
}

export function LanguageSwitcher({ compact = false }: LanguageSwitcherProps) {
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

  if (!compact) {
    return (
      <div
        data-no-translate="true"
        className="grid grid-cols-5 gap-1 rounded-2xl bg-slate-100 p-1 dark:bg-white/10"
        role="group"
        aria-label="Language"
      >
        {LOCALES.map((loc) => {
          const active = loc.code === locale;
          return (
            <button
              key={loc.code}
              type="button"
              onClick={() => setLocale(loc.code)}
              title={loc.nativeLabel}
              aria-label={loc.nativeLabel}
              className={`flex flex-col items-center justify-center min-h-[42px] rounded-xl text-[11px] font-bold transition cursor-pointer ${
                active
                  ? 'bg-petrol-800 text-white shadow-sm dark:bg-apricot-500 dark:text-petrol-950'
                  : 'text-slate-700 hover:bg-white/70 dark:text-slate-200 dark:hover:bg-white/10'
              }`}
            >
              <span className="text-base leading-none" aria-hidden="true">{loc.flag}</span>
              <span className="mt-0.5 leading-none">{loc.shortLabel}</span>
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div ref={ref} data-no-translate="true" className="relative shrink-0">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={`Language: ${current.nativeLabel}`}
        title={current.nativeLabel}
        className="flex h-9 items-center gap-1 rounded-xl border border-petrol-200 bg-white px-2 text-xs font-extrabold text-petrol-900 hover:bg-petrol-50 dark:border-white/15 dark:bg-white/5 dark:text-white dark:hover:bg-white/10 transition cursor-pointer"
      >
        <span className="text-base leading-none" aria-hidden="true">{current.flag}</span>
        <span className="hidden sm:inline">{current.shortLabel}</span>
        <ChevronDown className="h-3 w-3 opacity-60 shrink-0" />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 6, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.96 }}
            transition={{ duration: 0.14 }}
            className="absolute end-0 top-11 z-50 w-48 rounded-2xl border border-petrol-900/10 bg-white p-1.5 shadow-xl dark:border-white/12 dark:bg-[#0F262F]"
          >
            {LOCALES.map((loc) => {
              const active = loc.code === locale;
              return (
                <button
                  key={loc.code}
                  type="button"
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
                    <span className="text-base leading-none" aria-hidden="true">{loc.flag}</span>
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
