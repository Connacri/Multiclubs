import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { CalendarDays, ChevronLeft, ChevronRight, Flag } from 'lucide-react';
import type { Holiday, ScheduleEvent } from '../../types/pulseclub';
import { addDays } from '../../utils/logic';
import { buildDateRange } from '../../utils/community';
import { getHolidayForDate } from '../../utils/holidays';
import { useI18n } from '../../i18n/I18nContext';
import { LOCALE_MAP } from '../../i18n/types';

interface HorizontalPillCalendarProps {
  selectedDate: string; // 'all' or ISO YYYY-MM-DD
  onSelectDate: (iso: string) => void;
  events: ScheduleEvent[];
  holidays?: Holiday[];
  clubId?: string;
  includeAllOption?: boolean;
  startDateIso?: string;
  daysCount?: number;
  onOpenMonthPicker?: () => void;
  primaryCtaLabel?: string;
  onPrimaryCta?: () => void;
}

const CHUNK_SIZE = 28;
const EDGE_THRESHOLD_PX = 240;

/**
 * Infinite bidirectional lazy-scrolling horizontal calendar wrapped in the
 * deep petrol teal (#073E46) header panel with warm amber (#F88324) active circle,
 * matching the user's reference mockup.
 */
export function HorizontalPillCalendar({
  selectedDate,
  onSelectDate,
  events,
  holidays,
  clubId,
  includeAllOption = false,
  startDateIso,
  onOpenMonthPicker,
  primaryCtaLabel,
  onPrimaryCta,
}: HorizontalPillCalendarProps) {
  const { locale, t } = useI18n();
  const dateLocale = LOCALE_MAP[locale].dateLocale;
  const todayIso = useMemo(() => new Date().toISOString().slice(0, 10), []);
  const anchorIso = useMemo(
    () =>
      selectedDate && selectedDate !== 'all'
        ? selectedDate
        : startDateIso || todayIso,
    [selectedDate, startDateIso, todayIso]
  );

  // Dynamic bidirectional window state for infinite lazy scrolling
  const [windowStartIso, setWindowStartIso] = useState(() => addDays(anchorIso, -21));
  const [windowLength, setWindowLength] = useState(66);
  const [visibleMonthIso, setVisibleMonthIso] = useState(anchorIso);

  const scrollRef = useRef<HTMLDivElement | null>(null);
  const prependRestoreRef = useRef<number | null>(null);
  const hasCenteredInitialRef = useRef(false);

  const days = useMemo(
    () => buildDateRange(windowStartIso, windowLength),
    [windowStartIso, windowLength]
  );

  const eventCountsByDate = useMemo(() => {
    const map: Record<string, number> = {};
    for (const ev of events) {
      if (clubId && clubId !== 'all' && ev.clubId !== clubId) continue;
      map[ev.date] = (map[ev.date] || 0) + 1;
    }
    return map;
  }, [events, clubId]);

  // Preserve scroll position seamlessly when prepending older days on the left
  useLayoutEffect(() => {
    const el = scrollRef.current;
    if (!el || prependRestoreRef.current === null) return;
    const prevScrollWidth = prependRestoreRef.current;
    const diff = el.scrollWidth - prevScrollWidth;
    if (diff > 0) {
      el.scrollLeft += diff;
    }
    prependRestoreRef.current = null;
  }, [windowStartIso]);

  // Center the initial scroll view on the active anchor date
  useEffect(() => {
    if (hasCenteredInitialRef.current) return;
    const el = scrollRef.current;
    if (!el) return;
    const target = el.querySelector<HTMLElement>(`[data-date="${anchorIso}"]`);
    if (target) {
      const offset = target.offsetLeft - el.clientWidth / 2 + target.offsetWidth / 2;
      el.scrollLeft = Math.max(0, offset);
      hasCenteredInitialRef.current = true;
    }
  }, [anchorIso, days.length]);

  const extendLeft = useCallback(() => {
    const el = scrollRef.current;
    if (!el || prependRestoreRef.current !== null) return;
    prependRestoreRef.current = el.scrollWidth;
    setWindowStartIso((prev) => addDays(prev, -CHUNK_SIZE));
    setWindowLength((len) => len + CHUNK_SIZE);
  }, []);

  const extendRight = useCallback(() => {
    setWindowLength((len) => len + CHUNK_SIZE);
  }, []);

  const handleScroll = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    if (el.scrollLeft < EDGE_THRESHOLD_PX) {
      extendLeft();
    } else if (el.scrollLeft + el.clientWidth > el.scrollWidth - EDGE_THRESHOLD_PX) {
      extendRight();
    }

    // Update live visible month title accurately from the DOM element nearest 35% of the strip
    const probeX = el.scrollLeft + el.clientWidth * 0.35;
    const buttons = el.querySelectorAll<HTMLElement>('[data-date]');
    let bestIso = visibleMonthIso;
    let bestDist = Infinity;
    for (let i = 0; i < buttons.length; i++) {
      const btn = buttons[i];
      const center = btn.offsetLeft + btn.offsetWidth / 2;
      const dist = Math.abs(center - probeX);
      if (dist < bestDist) {
        bestDist = dist;
        const isoAttr = btn.getAttribute('data-date');
        if (isoAttr) bestIso = isoAttr;
      }
    }
    if (bestIso && bestIso.slice(0, 7) !== visibleMonthIso.slice(0, 7)) {
      setVisibleMonthIso(bestIso);
    }
  }, [extendLeft, extendRight, visibleMonthIso]);

  const scrollBy = (delta: number) => {
    const el = scrollRef.current;
    if (!el) return;
    if (delta < 0 && el.scrollLeft < EDGE_THRESHOLD_PX) {
      extendLeft();
    }
    el.scrollBy({ left: delta, behavior: 'smooth' });
  };

  const monthLabel = useMemo(() => {
    const d = new Date(`${visibleMonthIso}T12:00:00`);
    const label = new Intl.DateTimeFormat(dateLocale, {
      month: 'long',
      year: 'numeric',
    }).format(d);
    return label.charAt(0).toUpperCase() + label.slice(1);
  }, [visibleMonthIso, dateLocale]);

  const jumpToToday = () => {
    onSelectDate(todayIso);
    setVisibleMonthIso(todayIso);
    const el = scrollRef.current;
    const target = el?.querySelector<HTMLElement>(`[data-date="${todayIso}"]`);
    if (el && target) {
      const offset = target.offsetLeft - el.clientWidth / 2 + target.offsetWidth / 2;
      el.scrollTo({ left: Math.max(0, offset), behavior: 'smooth' });
    }
  };

  return (
    <div className="bento-surface w-full max-w-full min-w-0 overflow-hidden rounded-[32px] p-5 sm:p-6 space-y-5">
      {/* Header matching Ref Image 6 Upcoming Meetings card */}
      <div className="flex items-start justify-between gap-3 min-w-0">
        <div className="min-w-0">
          <div className="flex items-center gap-2 min-w-0">
            <CalendarDays className="h-5 w-5 shrink-0 text-petrol-800 dark:text-apricot-400" />
            <h3 className="font-display text-lg sm:text-xl font-extrabold tracking-tight text-petrol-950 dark:text-white truncate">
              {monthLabel}
            </h3>
          </div>
          <p className="mt-1 text-xs font-medium text-slate-500 dark:text-slate-400 tabular-nums">
            {selectedDate === 'all'
              ? `${Object.values(eventCountsByDate).reduce((a, b) => a + b, 0)} séance(s)`
              : `${eventCountsByDate[selectedDate] || 0} séance(s) · ${selectedDate}`}
          </p>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => scrollBy(-280)}
            aria-label="Jours précédents"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-petrol-900/10 bg-white text-petrol-900 hover:bg-petrol-50 dark:border-white/12 dark:bg-white/6 dark:text-white transition-colors cursor-pointer"
          >
            <ChevronLeft className="h-4 w-4 rtl:rotate-180" />
          </button>
          {onOpenMonthPicker && (
            <button
              type="button"
              onClick={onOpenMonthPicker}
              className="hidden sm:inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-petrol-900/12 bg-white px-3.5 text-xs font-bold text-petrol-900 hover:bg-petrol-50 dark:border-white/12 dark:bg-white/6 dark:text-white transition-colors cursor-pointer"
            >
              <span className="truncate max-w-[110px]">{monthLabel.split(' ')[0]}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => scrollBy(280)}
            aria-label="Jours suivants"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-petrol-900/10 bg-white text-petrol-900 hover:bg-petrol-50 dark:border-white/12 dark:bg-white/6 dark:text-white transition-colors cursor-pointer"
          >
            <ChevronRight className="h-4 w-4 rtl:rotate-180" />
          </button>
        </div>
      </div>

      {/* Infinite lazy-scrolling vertical date pills (Ref Image 6) */}
      <div className="relative">
        <div
          ref={scrollRef}
          onScroll={handleScroll}
          className="flex items-stretch gap-2 overflow-x-auto no-scrollbar pb-2 -mx-1 px-1"
        >
          {days.map((iso) => {
            const d = new Date(`${iso}T12:00:00`);
            const weekday = new Intl.DateTimeFormat(dateLocale, { weekday: 'short' })
              .format(d)
              .replace('.', '');
            const dayNum = d.getDate();
            const isSelected = selectedDate === iso;
            const isToday = iso === todayIso;
            const count = eventCountsByDate[iso] || 0;
            const holiday = getHolidayForDate(holidays, iso, clubId === 'all' ? undefined : clubId);

            return (
              <button
                key={iso}
                type="button"
                data-date={iso}
                onClick={() => {
                  onSelectDate(iso);
                  setVisibleMonthIso(iso);
                }}
                title={holiday ? `${holiday.title} (jour férié)` : undefined}
                className="relative flex min-w-[56px] sm:min-w-[62px] shrink-0 flex-col items-center gap-2.5 cursor-pointer group"
              >
                <span
                  className={`relative flex h-[74px] w-full flex-col items-center justify-center gap-1 rounded-full border transition-all ${
                    isSelected
                      ? 'border-apricot-500 bg-gradient-to-b from-apricot-300 to-apricot-500 text-petrol-950 shadow-[0_10px_22px_-8px_rgba(248, 131, 36,0.65)] scale-[1.03]'
                      : holiday
                      ? 'border-apricot-300 bg-apricot-50 text-petrol-950 dark:border-apricot-400/40 dark:bg-apricot-500/15 dark:text-apricot-100'
                      : isToday
                      ? 'border-petrol-700/40 bg-petrol-50 text-petrol-950 dark:border-apricot-400/50 dark:bg-white/10 dark:text-white'
                      : 'border-petrol-900/6 bg-[#f6f9fa] text-petrol-900 hover:bg-petrol-50 dark:border-white/8 dark:bg-white/5 dark:text-slate-200 dark:hover:bg-white/10'
                  }`}
                >
                  <span className="font-display text-base font-extrabold tabular-nums leading-none">
                    {dayNum}
                  </span>
                  <span className="text-[11px] font-semibold capitalize opacity-75 leading-none">
                    {isToday ? t('Auj.') : locale === 'zh' || locale === 'ar' ? weekday : weekday.slice(0, 3)}
                  </span>
                  {holiday && (
                    <span
                      className={`absolute -top-1 -end-1 flex h-4 w-4 items-center justify-center rounded-full ${
                        isSelected
                          ? 'bg-petrol-950 text-apricot-400'
                          : 'bg-apricot-500 text-petrol-950'
                      }`}
                    >
                      <Flag className="h-2.5 w-2.5" />
                    </span>
                  )}
                </span>

                {/* Dotted timeline node underneath matching Ref Image 6 */}
                <span className="relative flex h-3 w-full items-center justify-center">
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 border-t border-dotted border-petrol-300/70 dark:border-white/20"
                  />
                  {isSelected ? (
                    <motion.span
                      layoutId="infinite-cal-dot"
                      className="relative z-10 h-2.5 w-2.5 rounded-full bg-petrol-950 ring-2 ring-white dark:bg-apricot-400 dark:ring-[#073e46]"
                    />
                  ) : count > 0 ? (
                    <span className="relative z-10 h-2 w-2 rounded-full bg-apricot-500" />
                  ) : (
                    <span className="relative z-10 h-1.5 w-1.5 rounded-full bg-petrol-200 dark:bg-white/25" />
                  )}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Bottom quick controls */}
      <div className="flex flex-wrap items-center gap-2 pt-0.5">
        {primaryCtaLabel && onPrimaryCta ? (
          <button
            type="button"
            onClick={onPrimaryCta}
            className="btn-amber flex min-h-[44px] flex-1 min-w-[160px] items-center justify-center gap-2 rounded-full bg-petrol-950 px-5 text-sm font-bold text-white hover:bg-petrol-800 dark:bg-apricot-500 dark:text-petrol-950 cursor-pointer"
          >
            {primaryCtaLabel}
          </button>
        ) : (
          <button
            type="button"
            onClick={jumpToToday}
            className="flex min-h-[42px] flex-1 min-w-[120px] items-center justify-center gap-2 rounded-full bg-petrol-950 px-5 text-xs sm:text-sm font-bold text-white hover:bg-petrol-800 dark:bg-apricot-500 dark:text-petrol-950 transition-colors cursor-pointer"
          >
            Aller à aujourd’hui
          </button>
        )}

        {includeAllOption && (
          <button
            type="button"
            onClick={() => onSelectDate('all')}
            className={`min-h-[42px] rounded-full px-4 text-xs sm:text-sm font-bold transition-colors whitespace-nowrap cursor-pointer ${
              selectedDate === 'all'
                ? 'bg-apricot-500 text-petrol-950'
                : 'bg-petrol-50 text-petrol-900 hover:bg-petrol-100 dark:bg-white/8 dark:text-slate-200'
            }`}
          >
            Tout voir
          </button>
        )}
      </div>
    </div>
  );
}
