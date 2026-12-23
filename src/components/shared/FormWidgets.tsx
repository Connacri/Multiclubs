import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, Clock, Minus, Plus, X } from 'lucide-react';
import { addDays, formatMinutesToTime, parseTimeToMinutes } from '../../utils/logic';
import { EASE_SMOOTH } from './UiPrimitives';
import { useI18n } from '../../i18n/I18nContext';
import { LOCALE_MAP } from '../../i18n/types';

const QUICK_TIMES = ['05:00', '07:00', '09:00', '12:00', '15:00', '18:00', '20:00', '22:00', '23:00', '24:00'];
const MINUTE_STEPS = Array.from({ length: 12 }, (_, i) => i * 5);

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
            className="absolute left-0 right-0 sm:right-auto sm:w-[344px] z-50 mt-2 rounded-3xl border border-petrol-900/12 bg-white p-4 shadow-2xl dark:border-white/15 dark:bg-[#1A1E36]"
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
                        : 'bg-petrol-50 text-petrol-800 hover:bg-[#F4EAD7] dark:bg-white/10 dark:text-slate-200 dark:hover:bg-white/15'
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
                        ? 'border border-petrol-700 text-petrol-800 dark:text-apricot-300 bg-[#F4EAD7] dark:bg-apricot-500/15'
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

function parseDraftHourMinute(value: string, allowMidnight24: boolean): { hour: number; minute: number } {
  const mins = parseTimeToMinutes(value || '10:00');
  if (Number.isNaN(mins)) return { hour: 10, minute: 0 };
  if (mins >= 24 * 60) {
    return allowMidnight24 ? { hour: 24, minute: 0 } : { hour: 23, minute: 55 };
  }
  return { hour: Math.floor(mins / 60), minute: mins % 60 };
}

export function TimeSlotField({
  id,
  label,
  value,
  onChange,
  showQuickChips = false,
  allowMidnight24 = true,
}: {
  id?: string;
  label?: string;
  value: string;
  onChange: (time: string) => void;
  showQuickChips?: boolean;
  allowMidnight24?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const initial = useMemo(
    () => parseDraftHourMinute(value, allowMidnight24),
    [value, allowMidnight24]
  );
  const [draftHour, setDraftHour] = useState(initial.hour);
  const [draftMinute, setDraftMinute] = useState(initial.minute);
  const hoursListRef = useRef<HTMLDivElement>(null);

  const hours = useMemo(
    () => Array.from({ length: allowMidnight24 ? 25 : 24 }, (_, i) => i),
    [allowMidnight24]
  );

  const quickTimes = useMemo(
    () => (allowMidnight24 ? QUICK_TIMES : QUICK_TIMES.filter((t) => t !== '24:00')),
    [allowMidnight24]
  );

  useEffect(() => {
    if (!open) return;
    const parsed = parseDraftHourMinute(value, allowMidnight24);
    setDraftHour(parsed.hour);
    setDraftMinute(parsed.minute);

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        setOpen(false);
      }
    };
    window.addEventListener('keydown', onKey, true);

    const scrollTimer = window.setTimeout(() => {
      const selectedBtn = hoursListRef.current?.querySelector<HTMLButtonElement>(
        `[data-hour="${parsed.hour}"]`
      );
      selectedBtn?.scrollIntoView({ block: 'center', behavior: 'instant' as ScrollBehavior });
    }, 30);

    return () => {
      window.clearTimeout(scrollTimer);
      window.removeEventListener('keydown', onKey, true);
    };
  }, [open, value, allowMidnight24]);

  const draftFormatted =
    draftHour === 24
      ? '24:00'
      : `${String(draftHour).padStart(2, '0')}:${String(draftMinute).padStart(2, '0')}`;

  const adjustMinutes = (delta: number) => {
    const maxMins = allowMidnight24 ? 24 * 60 : 23 * 60 + 59;
    const current = draftHour === 24 ? 24 * 60 : draftHour * 60 + draftMinute;
    const next = Math.max(0, Math.min(maxMins, current + delta));
    const formatted = formatMinutesToTime(next);
    const parsed = parseDraftHourMinute(formatted, allowMidnight24);
    setDraftHour(parsed.hour);
    setDraftMinute(parsed.minute);
  };

  const handleConfirm = () => {
    onChange(draftFormatted);
    setOpen(false);
  };

  return (
    <div className="space-y-1.5 min-w-0">
      {label && (
        <label htmlFor={id} className="field-label">
          {label}
        </label>
      )}
      <button
        id={id}
        type="button"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={label ? `${label} : ${value}` : `Heure : ${value}`}
        className={`field-input flex items-center justify-between gap-2 text-left cursor-pointer ${
          open ? 'border-petrol-800 ring-2 ring-apricot-400/40' : ''
        }`}
      >
        <span className="inline-flex items-center gap-2.5 min-w-0">
          <Clock className="h-4 w-4 shrink-0 text-apricot-600 dark:text-apricot-400" />
          <span className="font-mono text-[15px] font-semibold tabular-nums">
            {value || '10:00'}
          </span>
        </span>
        <span className="text-[11px] font-semibold text-petrol-500 dark:text-slate-400 shrink-0">
          Choisir
        </span>
      </button>

      {showQuickChips && (
        <div className="flex flex-wrap gap-1.5 pt-0.5">
          {quickTimes.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => onChange(t)}
              className={`rounded-full px-3 py-1 text-xs font-mono font-semibold transition-colors cursor-pointer ${
                value === t
                  ? 'bg-petrol-800 text-white'
                  : 'bg-petrol-50 text-petrol-800 hover:bg-[#F4EAD7] dark:bg-white/10 dark:text-slate-200'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      )}

      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {open && (
              <div
                className="fixed inset-0 z-[80] flex items-center justify-center p-3 sm:p-4"
                role="dialog"
                aria-modal="true"
                aria-label={label || 'Sélecteur d’heure'}
              >
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.14 }}
                  onClick={() => setOpen(false)}
                  className="absolute inset-0 bg-slate-950/55"
                />
                <motion.div
                  initial={{ opacity: 0, scale: 0.96, y: 12 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.96, y: 12 }}
                  transition={{ duration: 0.16, ease: EASE_SMOOTH }}
                  className="relative z-10 flex w-full max-w-[min(360px,calc(100vw-1.5rem))] max-h-[calc(100dvh-1.5rem)] flex-col overflow-hidden rounded-[24px] border border-petrol-900/12 bg-white shadow-2xl dark:border-white/15 dark:bg-[#1A1E36]"
                >
                  {/* Pinned Header */}
                  <div className="shrink-0 flex items-center justify-between gap-2 border-b border-petrol-900/8 px-4 py-3 dark:border-white/10">
                    <div className="min-w-0">
                      <p className="text-[11px] font-bold uppercase tracking-wide text-petrol-500 dark:text-slate-400 truncate">
                        {label || 'Choisir l’heure'}
                      </p>
                      <div className="mt-0.5 flex items-center gap-2">
                        <span className="font-mono text-2xl font-extrabold tabular-nums text-petrol-950 dark:text-white">
                          {draftFormatted}
                        </span>
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => adjustMinutes(-1)}
                            aria-label="Moins 1 minute"
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-petrol-200 text-petrol-800 hover:bg-petrol-50 dark:border-white/15 dark:text-slate-200 dark:hover:bg-white/10 cursor-pointer"
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => adjustMinutes(1)}
                            aria-label="Plus 1 minute"
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-petrol-200 text-petrol-800 hover:bg-petrol-50 dark:border-white/15 dark:text-slate-200 dark:hover:bg-white/10 cursor-pointer"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setOpen(false)}
                      aria-label="Fermer le sélecteur d’heure"
                      className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-petrol-50 text-petrol-700 hover:bg-petrol-100 dark:bg-white/10 dark:text-slate-200 cursor-pointer"
                    >
                      <X className="h-4.5 w-4.5" />
                    </button>
                  </div>

                  {/* Scrollable Hours & Minutes Selector */}
                  <div className="min-h-0 flex-1 grid grid-cols-2 gap-3 p-3 sm:p-4 overflow-hidden">
                    <div className="flex flex-col min-h-0">
                      <p className="shrink-0 mb-1.5 text-center text-[11px] font-bold text-petrol-600 dark:text-slate-300">
                        Heures
                      </p>
                      <div
                        ref={hoursListRef}
                        className="min-h-0 max-h-[42dvh] flex-1 overflow-y-auto overscroll-contain rounded-2xl border border-petrol-900/8 bg-petrol-50/40 p-1.5 space-y-1 dark:border-white/10 dark:bg-white/[0.03]"
                      >
                        {hours.map((h) => {
                          const active = h === draftHour;
                          return (
                            <button
                              key={h}
                              type="button"
                              data-hour={h}
                              onClick={() => {
                                setDraftHour(h);
                                if (h === 24) setDraftMinute(0);
                              }}
                              className={`w-full min-h-[40px] rounded-xl font-mono text-sm font-bold tabular-nums transition-colors cursor-pointer ${
                                active
                                  ? 'bg-petrol-800 text-white dark:bg-apricot-500 dark:text-petrol-950'
                                  : 'text-petrol-900 hover:bg-white dark:text-slate-200 dark:hover:bg-white/10'
                              }`}
                            >
                              {String(h).padStart(2, '0')} h
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="flex flex-col min-h-0">
                      <p className="shrink-0 mb-1.5 text-center text-[11px] font-bold text-petrol-600 dark:text-slate-300">
                        Minutes
                      </p>
                      <div className="min-h-0 max-h-[42dvh] flex-1 overflow-y-auto overscroll-contain rounded-2xl border border-petrol-900/8 bg-petrol-50/40 p-1.5 grid grid-cols-2 gap-1 content-start dark:border-white/10 dark:bg-white/[0.03]">
                        {MINUTE_STEPS.map((m) => {
                          const disabled = draftHour === 24 && m !== 0;
                          const active = draftMinute === m;
                          return (
                            <button
                              key={m}
                              type="button"
                              disabled={disabled}
                              onClick={() => setDraftMinute(m)}
                              className={`min-h-[40px] rounded-xl font-mono text-sm font-bold tabular-nums transition-colors cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed ${
                                active
                                  ? 'bg-apricot-500 text-petrol-950 font-extrabold'
                                  : 'bg-white/70 text-petrol-900 hover:bg-white dark:bg-white/5 dark:text-slate-200 dark:hover:bg-white/10'
                              }`}
                            >
                              {String(m).padStart(2, '0')}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  {/* Pinned Footer — Always visible on mobile */}
                  <div className="shrink-0 grid grid-cols-2 gap-2.5 border-t border-petrol-900/8 bg-white px-3.5 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] dark:border-white/10 dark:bg-[#1A1E36]">
                    <button
                      type="button"
                      onClick={() => setOpen(false)}
                      className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      Annuler
                    </button>
                    <button
                      type="button"
                      onClick={handleConfirm}
                      className="btn-ghibli min-h-[44px] w-full rounded-xl bg-petrol-800 px-3 text-sm font-bold text-white hover:bg-petrol-700 dark:bg-apricot-500 dark:text-petrol-950 dark:hover:bg-apricot-400 cursor-pointer"
                    >
                      Définir
                    </button>
                  </div>
                </motion.div>
              </div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </div>
  );
}
