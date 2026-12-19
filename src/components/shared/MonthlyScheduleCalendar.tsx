import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Flag } from 'lucide-react';
import type { Club, CoachProfile, Holiday, ScheduleEvent } from '../../types/pulseclub';
import { getCoachHolidayStatus, getHolidayForDate, getMonthDaysMatrix } from '../../utils/holidays';
import { useI18n } from '../../i18n/I18nContext';
import { LOCALE_MAP } from '../../i18n/types';

interface MonthlyScheduleCalendarProps {
  selectedDate: string;
  onSelectDate: (iso: string) => void;
  events: ScheduleEvent[];
  holidays?: Holiday[];
  clubs?: Club[];
  coaches?: CoachProfile[];
  clubId?: string;
}

function buildLocalizedWeekdays(dateLocale: string): string[] {
  // 2024-01-01 is a Monday
  const fmt = new Intl.DateTimeFormat(dateLocale, { weekday: 'short' });
  return Array.from({ length: 7 }, (_, i) => {
    const label = fmt.format(new Date(2024, 0, 1 + i, 12, 0, 0)).replace('.', '');
    return label.charAt(0).toUpperCase() + label.slice(1);
  });
}

function getInitials(name: string) {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('');
}

export function MonthlyScheduleCalendar({
  selectedDate,
  onSelectDate,
  events,
  holidays,
  clubs = [],
  coaches = [],
  clubId,
}: MonthlyScheduleCalendarProps) {
  const { locale } = useI18n();
  const dateLocale = LOCALE_MAP[locale].dateLocale;
  const weekdays = useMemo(() => buildLocalizedWeekdays(dateLocale), [dateLocale]);
  const initialDate = new Date(`${selectedDate || new Date().toISOString().slice(0, 10)}T12:00:00`);
  const [year, setYear] = useState(initialDate.getFullYear());
  const [month, setMonth] = useState(initialDate.getMonth());

  const cells = useMemo(() => getMonthDaysMatrix(year, month), [year, month]);
  const monthLabel = useMemo(() => {
    const label = new Intl.DateTimeFormat(dateLocale, {
      month: 'long',
      year: 'numeric',
    }).format(new Date(year, month, 1));
    return label.charAt(0).toUpperCase() + label.slice(1);
  }, [year, month, dateLocale]);

  const activeHoliday = getHolidayForDate(holidays, selectedDate, clubId === 'all' ? undefined : clubId);
  const clubMap = useMemo(() => Object.fromEntries(clubs.map((c) => [c.id, c])), [clubs]);

  const prevMonth = () => {
    if (month === 0) {
      setYear((y) => y - 1);
      setMonth(11);
    } else {
      setMonth((m) => m - 1);
    }
  };

  const nextMonth = () => {
    if (month === 11) {
      setYear((y) => y + 1);
      setMonth(0);
    } else {
      setMonth((m) => m + 1);
    }
  };

  return (
    <div className="rounded-3xl border border-slate-200/80 bg-white p-5 sm:p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900 space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between gap-2">
        <h3 className="font-display text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100">
          {monthLabel}
        </h3>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={prevMonth}
            aria-label="Mois précédent"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 cursor-pointer"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={nextMonth}
            aria-label="Mois suivant"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 cursor-pointer"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Weekday headers */}
      <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-semibold text-slate-400">
        {weekdays.map((wd) => (
          <span key={wd} className="truncate">{wd}</span>
        ))}
      </div>

      {/* Round colored day circles (inspired by Image 5) */}
      <div className="grid grid-cols-7 gap-y-2 gap-x-1 place-items-center">
        {cells.map((iso, i) => {
          if (!iso) return <span key={`empty-${i}`} className="h-10 w-10" />;
          const dayNum = Number(iso.slice(8, 10));
          const isSelected = iso === selectedDate;
          const dayHoliday = getHolidayForDate(
            holidays,
            iso,
            clubId === 'all' ? undefined : clubId
          );
          const hasEvents = events.some(
            (ev) => ev.date === iso && (!clubId || clubId === 'all' || ev.clubId === clubId)
          );

          return (
            <button
              key={iso}
              type="button"
              onClick={() => onSelectDate(iso)}
              title={dayHoliday ? `${dayHoliday.title} (jour férié)` : undefined}
              className={`relative flex h-10 w-10 items-center justify-center rounded-full text-sm font-semibold tabular-nums transition-all cursor-pointer ${
                isSelected
                  ? dayHoliday
                    ? 'bg-slate-900 text-white shadow-md scale-105 ring-2 ring-amber-400 ring-offset-2 dark:bg-apricot-500 dark:ring-offset-slate-900'
                    : 'bg-slate-900 text-white shadow-md scale-105 dark:bg-apricot-500'
                  : dayHoliday
                  ? 'bg-amber-400/25 text-amber-900 ring-1 ring-amber-400/60 hover:bg-amber-400/40 dark:bg-amber-500/25 dark:text-amber-200'
                  : hasEvents
                  ? 'bg-apricot-500/20 text-petrol-950 hover:bg-apricot-500/35 dark:bg-apricot-500/25 dark:text-apricot-200'
                  : 'text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
              }`}
            >
              {dayNum}
              {dayHoliday && (
                <span
                  className={`absolute -top-0.5 -right-0.5 flex h-4 w-4 items-center justify-center rounded-full ${
                    isSelected
                      ? 'bg-amber-400 text-slate-950 shadow-xs'
                      : 'bg-amber-100 text-amber-700 dark:bg-amber-500/30 dark:text-amber-200'
                  }`}
                >
                  <Flag className="h-2.5 w-2.5" />
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Legend */}
      <div className="flex flex-wrap items-center gap-4 pt-2 border-t border-slate-100 dark:border-slate-800 text-[11px] text-slate-500 dark:text-slate-400">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-apricot-500/45" />
          Séances prévues
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
          Jour férié Algérie / Club
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-slate-900 dark:bg-apricot-500" />
          Sélectionné
        </span>
      </div>

      {/* Coach availability row (inspired by Image 5 Team Members strip) */}
      {coaches.length > 0 && (
        <div className="pt-3 border-t border-slate-100 dark:border-slate-800">
          <p className="text-xs font-semibold text-slate-700 dark:text-slate-200 mb-3">
            Coachs · {activeHoliday ? 'Disponibilité jour férié' : 'Équipe active'}
          </p>
          <div className="flex items-start gap-3 overflow-x-auto pb-1">
            {coaches.map((coach) => {
              const status = getCoachHolidayStatus(
                coach,
                clubMap[coach.primaryClubId],
                activeHoliday
              );
              return (
                <div
                  key={coach.id}
                  title={`${coach.name} — ${status.label}`}
                  className="flex flex-col items-center gap-1.5 shrink-0 w-14 text-center"
                >
                  <div className="relative">
                    <span
                      className={`flex h-11 w-11 items-center justify-center rounded-full text-xs font-bold ${
                        status.working
                          ? 'bg-slate-900 text-white dark:bg-petrol-600'
                          : 'bg-slate-200 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                      }`}
                    >
                      {getInitials(coach.name)}
                    </span>
                    <span
                      className={`absolute bottom-0 right-0 h-3.5 w-3.5 rounded-full ring-2 ring-white dark:ring-slate-900 ${
                        status.working ? 'bg-emerald-500' : 'bg-amber-500'
                      }`}
                    />
                  </div>
                  <span className="text-[11px] font-medium text-slate-700 dark:text-slate-300 truncate w-full">
                    {coach.name.split(' ')[0]}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
