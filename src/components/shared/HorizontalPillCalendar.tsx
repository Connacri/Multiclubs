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
 * deep petrol teal (#14404E) header panel with warm amber (#F5AA46) active circle,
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
    <div className="card-petrol w-full max-w-full min-w-0 overflow-hidden rounded-[28px] p-4 sm:p-6 space-y-4">
      {/* Header: < Month Year > matching reference right screen */}
      <div className="flex items-center justify-between gap-2 min-w-0">
        <button
          type="button"
          onClick={() => scrollBy(-280)}
          aria-label="Jours précédents"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20 transition-colors cursor-pointer"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>

        <div className="flex items-center justify-center gap-2 min-w-0 flex-1">
          {onOpenMonthPicker ? (
            <button
              type="button"
              onClick={onOpenMonthPicker}
              className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 font-display text-base sm:text-lg font-bold text-white hover:bg-white/10 transition-colors truncate cursor-pointer"
            >
              <CalendarDays className="h-4 w-4 text-apricot-400 shrink-0" />
              <span className="truncate">{monthLabel}</span>
            </button>
          ) : (
            <span className="inline-flex items-center gap-1.5 font-display text-base sm:text-lg font-bold text-white truncate">
              <span className="truncate">{monthLabel}</span>
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={() => scrollBy(280)}
          aria-label="Jours suivants"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20 transition-colors cursor-pointer"
        >
          <ChevronRight className="h-5 w-5" />
        </button>
      </div>

      {/* Infinite lazy-scrolling horizontal date strip */}
      <div
        ref={scrollRef}
        onScroll={handleScroll}
        className="flex items-stretch gap-1.5 sm:gap-2 overflow-x-auto no-scrollbar pb-1 -mx-1 px-1"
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
              className="relative flex min-w-[54px] sm:min-w-[60px] shrink-0 flex-col items-center gap-1.5 py-1.5 text-center cursor-pointer group"
            >
              <span
                className={`text-[11px] font-medium capitalize transition-colors ${
                  isSelected
                    ? 'text-apricot-400 font-semibold'
                    : holiday
                    ? 'text-apricot-200'
                    : 'text-white/65 group-hover:text-white'
                }`}
              >
                {isToday ? t('Auj.') : locale === 'zh' || locale === 'ar' ? weekday : weekday.slice(0, 3)}
              </span>

              <span
                className={`relative flex h-11 w-11 items-center justify-center rounded-full font-display text-sm sm:text-base font-bold tabular-nums transition-all ${
                  isSelected
                    ? 'bg-apricot-500 text-petrol-950 shadow-lg shadow-apricot-500/35 scale-105'
                    : holiday
                    ? 'bg-apricot-500/20 text-apricot-200 ring-1 ring-apricot-400/70 group-hover:bg-apricot-500/35'
                    : isToday
                    ? 'bg-white/15 text-white ring-1 ring-white/40 group-hover:bg-white/25'
                    : 'text-white/90 group-hover:bg-white/10'
                }`}
              >
                {dayNum}
                {holiday && (
                  <span
                    className={`absolute -top-0.5 -right-0.5 flex h-4 w-4 items-center justify-center rounded-full ${
                      isSelected
                        ? 'bg-petrol-900 text-apricot-400'
                        : 'bg-apricot-500 text-petrol-950'
                    }`}
                  >
                    <Flag className="h-2.5 w-2.5" />
                  </span>
                )}
              </span>

              {/* Subtle dot indicator for sessions */}
              <span className="h-1.5 flex items-center justify-center">
                {count > 0 && !isSelected && (
                  <span className="h-1.5 w-1.5 rounded-full bg-apricot-400" />
                )}
                {isSelected && count > 0 && (
                  <motion.span
                    layoutId="infinite-cal-dot"
                    className="h-1 w-4 rounded-full bg-apricot-400"
                  />
                )}
              </span>
            </button>
          );
        })}
      </div>

      {/* Bottom quick controls + signature warm amber full-width pill CTA */}
      <div className="flex flex-wrap items-center gap-2">
        {primaryCtaLabel && onPrimaryCta ? (
          <button
            type="button"
            onClick={onPrimaryCta}
            className="btn-amber flex min-h-[46px] flex-1 min-w-[160px] items-center justify-center gap-2 rounded-full bg-apricot-500 px-5 text-sm font-bold text-petrol-950 hover:bg-apricot-400 shadow-lg shadow-apricot-500/25 cursor-pointer"
          >
            {primaryCtaLabel}
          </button>
        ) : (
          <button
            type="button"
            onClick={jumpToToday}
            className="btn-amber flex min-h-[44px] flex-1 min-w-[120px] items-center justify-center gap-2 rounded-full bg-apricot-500 px-5 text-xs sm:text-sm font-bold text-petrol-950 hover:bg-apricot-400 cursor-pointer"
          >
            Aller à aujourd’hui
          </button>
        )}

        {includeAllOption && (
          <button
            type="button"
            onClick={() => onSelectDate('all')}
            className={`min-h-[44px] rounded-full px-4 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              selectedDate === 'all'
                ? 'bg-white text-petrol-900'
                : 'bg-white/12 text-white hover:bg-white/20'
            }`}
          >
            Tout voir
          </button>
        )}
      </div>
    </div>
  );
}
