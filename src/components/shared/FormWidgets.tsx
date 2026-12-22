import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, Clock } from 'lucide-react';
import { addDays } from '../../utils/logic';
import { EASE_SMOOTH } from './UiPrimitives';
import { useI18n } from '../../i18n/I18nContext';
import { LOCALE_MAP } from '../../i18n/types';

const QUICK_TIMES = ['05:00', '07:00', '09:00', '12:00', '15:00', '18:00', '20:00', '22:00', '23:00', '24:00'];

function buildWeekdays(dateLocale: string): string[] {
  const fmt = new Intl.DateTimeFormat(dateLocale, { weekday: 'short' });
  return Array.from({ length: 7 }, (_, i) => {
    const label = fmt.format(new Date(2024, 0, 1 + i, 12, 0, 0)).replace('.', '');
    return label.charAt(0).toUpperCase() + label.slice(1);
  });
}

function isoToDate(iso: string): Date {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return new Date();
  return new Date(`${iso}T12:00:00`);
}

function dateToIso(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function formatReadableDate(iso: string, dateLocale: string): string {
  const d = isoToDate(iso);
  return new Intl.DateTimeFormat(dateLocale, {
    weekday: 'short',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(d);
}

export function DatePickerField({
  id,
  label,
  value,
  onChange,
  minIso,
  maxIso,
  showYearSelector = false,
  showQuickShortcuts = true,
}: {
  id?: string;
  label?: string;
  value: string;
  onChange: (iso: string) => void;
  minIso?: string;
  maxIso?: string;
  showYearSelector?: boolean;
  showQuickShortcuts?: boolean;
}) {
  const { locale } = useI18n();
  const dateLocale = LOCALE_MAP[locale].dateLocale;
  const weekdays = useMemo(() => buildWeekdays(dateLocale), [dateLocale]);
  const [open, setOpen] = useState(false);
  const selectedDate = useMemo(() => isoToDate(value), [value]);
  const [viewYear, setViewYear] = useState(selectedDate.getFullYear());
  const [viewMonth, setViewMonth] = useState(selectedDate.getMonth());
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open) {
      setViewYear(selectedDate.getFullYear());
      setViewMonth(selectedDate.getMonth());
    }
  }, [open, selectedDate]);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('mousedown', onPointerDown);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const todayIso = dateToIso(new Date());

  const monthLabel = useMemo(() => {
    const d = new Date(viewYear, viewMonth, 1, 12, 0, 0);
    const str = new Intl.DateTimeFormat(dateLocale, { month: 'long', year: 'numeric' }).format(d);
    return str.charAt(0).toUpperCase() + str.slice(1);
  }, [viewYear, viewMonth, dateLocale]);

  const calendarCells = useMemo(() => {
    const first = new Date(viewYear, viewMonth, 1, 12, 0, 0);
    const startOffset = (first.getDay() + 6) % 7; // Monday = 0
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const cells: (string | null)[] = Array.from({ length: startOffset }, () => null);
    for (let day = 1; day <= daysInMonth; day++) {
      cells.push(dateToIso(new Date(viewYear, viewMonth, day, 12, 0, 0)));
    }
    return cells;
  }, [viewYear, viewMonth]);

  const goPrevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const goNextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const pickDate = (iso: string) => {
    if (minIso && iso < minIso) return;
    if (maxIso && iso > maxIso) return;
    onChange(iso);
    setOpen(false);
  };

  const currentYear = new Date().getFullYear();
  const years = useMemo(
    () => Array.from({ length: 100 }, (_, i) => currentYear - i),
    [currentYear]
  );

  const quickShortcuts = [
    { label: 'Aujourd’hui', iso: todayIso },
    { label: 'Demain', iso: addDays(todayIso, 1) },
    { label: '+3 jours', iso: addDays(todayIso, 3) },
    { label: '+7 jours', iso: addDays(todayIso, 7) },
  ];

  return (
    <div ref={containerRef} className="relative">
      {label && (
        <label htmlFor={id} className="field-label">
          {label}
        </label>
      )}
      <button
        id={id}
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="dialog"
        aria-expanded={open}
        className={`field-input flex items-center justify-between gap-2 text-left cursor-pointer ${
          open ? 'border-petrol-800 ring-2 ring-apricot-400/40' : ''
        }`}
      >
        <span className="inline-flex items-center gap-2.5 min-w-0">
          <CalendarIcon className="h-4.5 w-4.5 shrink-0 text-apricot-600 dark:text-apricot-400" />
          <span className="capitalize truncate font-medium text-[15px]">
            {formatReadableDate(value, dateLocale)}
          </span>
        </span>
        <span className="font-mono text-xs text-petrol-500 shrink-0 hidden sm:inline">
          {value}
        </span>
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.98 }}
            transition={{ duration: 0.16, ease: EASE_SMOOTH }}
            role="dialog"
            aria-label="Sélecteur de date"
            className="absolute left-0 right-0 sm:right-auto sm:w-[344px] z-50 mt-2 rounded-3xl border border-petrol-900/12 bg-white p-4 shadow-2xl dark:border-white/15 dark:bg-[#0F262F]"
          >
            {/* Quick shortcuts */}
            {showQuickShortcuts && !showYearSelector && (
              <div className="flex items-center justify-between gap-1.5 pb-3 mb-3 border-b border-petrol-900/8 dark:border-white/10 overflow-x-auto no-scrollbar">
                {quickShortcuts.map((s) => (
                  <button
                    key={s.label}
                    type="button"
                    onClick={() => pickDate(s.iso)}
                    className={`rounded-full px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                      value === s.iso
                        ? 'bg-petrol-800 text-white'
                        : 'bg-petrol-50 text-petrol-800 hover:bg-[#FFF0DF] dark:bg-white/10 dark:text-slate-200 dark:hover:bg-white/15'
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            )}

            {/* Month & optional Year navigation */}
            <div className="flex items-center justify-between gap-2 mb-3">
              <button
                type="button"
                onClick={goPrevMonth}
                aria-label="Mois précédent"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-petrol-200 text-petrol-800 hover:bg-petrol-50 dark:border-white/15 dark:text-slate-200 dark:hover:bg-white/10 cursor-pointer"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              {showYearSelector ? (
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className="font-display text-sm font-bold text-petrol-900 dark:text-white truncate capitalize">
                    {new Intl.DateTimeFormat(dateLocale, { month: 'long' }).format(new Date(viewYear, viewMonth, 1, 12, 0, 0))}
                  </span>
                  <select
                    value={viewYear}
                    onChange={(e) => setViewYear(Number(e.target.value))}
                    aria-label="Choisir l'année"
                    className="rounded-xl border border-petrol-200 bg-petrol-50 px-2 py-1 text-xs font-bold text-petrol-900 dark:border-white/15 dark:bg-petrol-950 dark:text-white cursor-pointer"
                  >
                    {years.map((yr) => (
                      <option key={yr} value={yr}>
                        {yr}
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                <span className="font-display text-sm font-bold text-petrol-900 dark:text-white">
                  {monthLabel}
                </span>
              )}
              <button
                type="button"
                onClick={goNextMonth}
                aria-label="Mois suivant"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-petrol-200 text-petrol-800 hover:bg-petrol-50 dark:border-white/15 dark:text-slate-200 dark:hover:bg-white/10 cursor-pointer"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>

            {/* Weekday headers */}
            <div className="grid grid-cols-7 gap-1 text-center mb-1.5">
              {weekdays.map((wd) => (
                <span key={wd} className="text-[11px] font-semibold text-petrol-500 dark:text-slate-400 truncate">
                  {wd}
                </span>
              ))}
            </div>

            {/* Day grid (>= 40px touch buttons) */}
            <div className="grid grid-cols-7 gap-1">
              {calendarCells.map((iso, idx) => {
                if (!iso) return <div key={`empty-${idx}`} />;
                const dayNum = Number(iso.slice(8, 10));
                const isSelected = iso === value;
                const isToday = iso === todayIso;
                const disabled = Boolean((minIso && iso < minIso) || (maxIso && iso > maxIso));
                return (
                  <button
                    key={iso}
                    type="button"
                    disabled={disabled}
                    onClick={() => pickDate(iso)}
                    className={`h-10 w-full rounded-full text-sm font-semibold tabular-nums transition-colors cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed ${
                      isSelected
                        ? 'bg-apricot-500 text-petrol-950 font-extrabold shadow-sm'
                        : isToday
                        ? 'border border-petrol-700 text-petrol-800 dark:text-apricot-300 bg-[#FFF0DF] dark:bg-apricot-500/15'
                        : 'text-petrol-900 hover:bg-petrol-50 dark:text-slate-200 dark:hover:bg-white/10'
                    }`}
                  >
                    {dayNum}
                  </button>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function TimeSlotField({
  id,
  label,
  value,
  onChange,
  showQuickChips = false,
}: {
  id?: string;
  label?: string;
  value: string;
  onChange: (time: string) => void;
  showQuickChips?: boolean;
}) {
  return (
    <div className="space-y-1.5">
      {label && (
        <label htmlFor={id} className="field-label">
          {label}
        </label>
      )}
      <div className="relative">
        <Clock className="h-4 w-4 text-apricot-600 dark:text-apricot-400 pointer-events-none absolute left-3 top-1/2 -translate-y-1/2" />
        <input
          id={id}
          type={value === '24:00' ? 'text' : 'time'}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="field-input pl-9 font-mono font-semibold tabular-nums"
        />
      </div>
      {showQuickChips && (
        <div className="flex flex-wrap gap-1.5 pt-0.5">
          {QUICK_TIMES.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => onChange(t)}
              className={`rounded-full px-3 py-1 text-xs font-mono font-semibold transition-colors cursor-pointer ${
                value === t
                  ? 'bg-petrol-800 text-white'
                  : 'bg-petrol-50 text-petrol-800 hover:bg-[#FFF0DF] dark:bg-white/10 dark:text-slate-200'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
