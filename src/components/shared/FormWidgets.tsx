import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, Clock } from 'lucide-react';
import { addDays } from '../../utils/logic';
import { EASE_SMOOTH } from './UiPrimitives';

const WEEKDAYS_FR = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'];
const QUICK_TIMES = ['08:00', '10:00', '12:00', '14:00', '17:30', '18:30', '19:30'];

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

function formatReadableFr(iso: string): string {
  const d = isoToDate(iso);
  return new Intl.DateTimeFormat('fr-FR', {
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
}: {
  id?: string;
  label?: string;
  value: string;
  onChange: (iso: string) => void;
  minIso?: string;
}) {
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
    const str = new Intl.DateTimeFormat('fr-FR', { month: 'long', year: 'numeric' }).format(d);
    return str.charAt(0).toUpperCase() + str.slice(1);
  }, [viewYear, viewMonth]);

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
    onChange(iso);
    setOpen(false);
  };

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
          open ? 'border-teal-600 ring-2 ring-teal-500/20' : ''
        }`}
      >
        <span className="inline-flex items-center gap-2.5 min-w-0">
          <CalendarIcon className="h-4.5 w-4.5 shrink-0 text-teal-600 dark:text-teal-400" />
          <span className="capitalize truncate font-medium text-[15px]">
            {formatReadableFr(value)}
          </span>
        </span>
        <span className="font-mono text-xs text-slate-400 shrink-0 hidden sm:inline">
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
            className="absolute left-0 right-0 sm:right-auto sm:w-[344px] z-50 mt-2 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xl dark:border-slate-700 dark:bg-slate-900"
          >
            {/* Quick shortcuts */}
            <div className="flex items-center justify-between gap-1.5 pb-3 mb-3 border-b border-slate-100 dark:border-slate-800 overflow-x-auto">
              {quickShortcuts.map((s) => (
                <button
                  key={s.label}
                  type="button"
                  onClick={() => pickDate(s.iso)}
                  className={`rounded-lg px-2.5 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    value === s.iso
                      ? 'bg-teal-600 text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-teal-50 hover:text-teal-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>

            {/* Month navigation */}
            <div className="flex items-center justify-between mb-3">
              <button
                type="button"
                onClick={goPrevMonth}
                aria-label="Mois précédent"
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <span className="font-display text-sm font-bold text-slate-900 dark:text-slate-100">
                {monthLabel}
              </span>
              <button
                type="button"
                onClick={goNextMonth}
                aria-label="Mois suivant"
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>

            {/* Weekday headers */}
            <div className="grid grid-cols-7 gap-1 text-center mb-1.5">
              {WEEKDAYS_FR.map((wd) => (
                <span key={wd} className="text-[11px] font-semibold text-slate-400">
                  {wd}
                </span>
              ))}
            </div>

            {/* Day grid (>= 38-40px touch buttons) */}
            <div className="grid grid-cols-7 gap-1">
              {calendarCells.map((iso, idx) => {
                if (!iso) return <div key={`empty-${idx}`} />;
                const dayNum = Number(iso.slice(8, 10));
                const isSelected = iso === value;
                const isToday = iso === todayIso;
                const disabled = Boolean(minIso && iso < minIso);
                return (
                  <button
                    key={iso}
                    type="button"
                    disabled={disabled}
                    onClick={() => pickDate(iso)}
                    className={`h-10 w-full rounded-xl text-sm font-medium tabular-nums transition-colors cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed ${
                      isSelected
                        ? 'bg-teal-600 text-white font-bold shadow-sm'
                        : isToday
                        ? 'border border-teal-500 text-teal-700 dark:text-teal-300 bg-teal-50/70 dark:bg-teal-950/40'
                        : 'text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800'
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
        <Clock className="h-4 w-4 text-teal-600 dark:text-teal-400 pointer-events-none absolute left-3 top-1/2 -translate-y-1/2" />
        <input
          id={id}
          type="time"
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
              className={`rounded-lg px-2.5 py-1 text-xs font-mono font-medium transition-colors cursor-pointer ${
                value === t
                  ? 'bg-teal-600 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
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
