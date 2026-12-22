import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeftRight,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Flag,
  GripVertical,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react';
import type {
  Club,
  CoachProfile,
  Discipline,
  Holiday,
  ScheduleEvent,
} from '../../types/pulseclub';
import {
  computeMovedSlot,
  getDisciplineColor,
  getWeekDates,
  shiftIsoDate,
} from '../../utils/disciplineColors';
import {
  detectScheduleConflicts,
  formatDateShort,
  parseTimeToMinutes,
  validateTimeRange,
} from '../../utils/logic';
import { getClubHolidayStatus, getHolidayForDate } from '../../utils/holidays';
import { getCoachAvatar } from '../../utils/seasons';
import { Modal } from '../shared/UiPrimitives';
import { useDisciplineCatalog } from '../../hooks/useDisciplineCatalog';
import { DatePickerField, TimeSlotField } from '../shared/FormWidgets';

const START_HOUR = 5;
const END_HOUR = 24;
const HOURS = Array.from({ length: END_HOUR - START_HOUR + 1 }, (_, i) => i + START_HOUR); // 05:00 .. 24:00
const DAY_SHORT_FR = ['Dim', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam'];
const MONTH_SHORT_FR = [
  'janv.',
  'févr.',
  'mars',
  'avr.',
  'mai',
  'juin',
  'juil.',
  'août',
  'sept.',
  'oct.',
  'nov.',
  'déc.',
];

function formatDayHeader(iso: string) {
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return {
    dayName: DAY_SHORT_FR[dt.getUTCDay()],
    dayNum: String(d).padStart(2, '0'),
    monthShort: MONTH_SHORT_FR[m - 1],
  };
}

function formatWeekRangeLabel(weekDates: string[]) {
  if (weekDates.length < 7) return '';
  const start = formatDayHeader(weekDates[0]);
  const end = formatDayHeader(weekDates[6]);
  return `${start.dayNum} ${start.monthShort} – ${end.dayNum} ${end.monthShort} ${weekDates[6].slice(0, 4)}`;
}

function eventHourBucket(startTime: string): number {
  const hour = Math.floor(parseTimeToMinutes(startTime) / 60);
  return Math.max(START_HOUR, Math.min(END_HOUR, hour));
}

export interface WeeklyClubTimetableProps {
  allEvents: ScheduleEvent[];
  scopedEvents: ScheduleEvent[];
  coaches: CoachProfile[];
  holidays: Holiday[];
  activeClub?: Club;
  conflictIds: Set<string>;
  canEdit: boolean;
  onCreateAtSlot: (date: string, startTime: string) => void;
  onEmptySlotClick?: (date: string, startTime: string) => void;
  onEditEvent: (ev: ScheduleEvent) => void;
  onMoveEvent: (
    ev: ScheduleEvent,
    targetDate: string,
    targetStartTime: string,
    targetEndTime: string
  ) => { ok: boolean; error?: string };
  onSwapEvents: (evA: ScheduleEvent, evB: ScheduleEvent) => { ok: boolean; error?: string };
  onDeleteEvent: (eventId: string) => void;
}

export function WeeklyClubTimetable({
  allEvents,
  scopedEvents,
  coaches,
  holidays,
  activeClub,
  conflictIds,
  canEdit,
  onCreateAtSlot,
  onEmptySlotClick,
  onEditEvent,
  onMoveEvent,
  onSwapEvents,
  onDeleteEvent,
}: WeeklyClubTimetableProps) {
  const disciplineOptions = useDisciplineCatalog();
  const today = new Date().toISOString().slice(0, 10);
  const initialAnchor = scopedEvents[0]?.date || today;

  const [anchorDate, setAnchorDate] = useState<string>(initialAnchor);
  const [disciplineFilter, setDisciplineFilter] = useState<string>('all');
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [dropCellKey, setDropCellKey] = useState<string | null>(null);
  const [dropEventId, setDropEventId] = useState<string | null>(null);
  const [feedbackBanner, setFeedbackBanner] = useState<{
    tone: 'ok' | 'error';
    text: string;
  } | null>(null);

  // Move / Swap dialog (ideal for mobile touch & quick swaps on desktop)
  const [actionEvent, setActionEvent] = useState<ScheduleEvent | null>(null);
  const [actionTab, setActionTab] = useState<'swap' | 'move'>('swap');
  const [moveDate, setMoveDate] = useState<string>(today);
  const [moveStart, setMoveStart] = useState<string>('10:00');
  const [moveEnd, setMoveEnd] = useState<string>('11:00');
  const [actionError, setActionError] = useState<string>('');

  const weekDates = useMemo(() => getWeekDates(anchorDate), [anchorDate]);
  const weekSet = useMemo(() => new Set(weekDates), [weekDates]);

  const coachByName = useMemo(() => {
    const map = new Map<string, CoachProfile>();
    coaches.forEach((c) => map.set(c.name.toLowerCase(), c));
    return map;
  }, [coaches]);

  const visibleDisciplines = useMemo(
    () => Array.from(new Set([...disciplineOptions, ...scopedEvents.map((event) => event.discipline)])),
    [disciplineOptions, scopedEvents]
  );

  useEffect(() => {
    if (disciplineFilter !== 'all' && !visibleDisciplines.includes(disciplineFilter as Discipline)) {
      setDisciplineFilter('all');
    }
  }, [disciplineFilter, visibleDisciplines]);

  const weekEvents = useMemo(() => {
    return scopedEvents
      .filter((ev) => {
        if (!weekSet.has(ev.date)) return false;
        if (disciplineFilter !== 'all' && ev.discipline !== disciplineFilter) return false;
        return true;
      })
      .sort((a, b) => `${a.date} ${a.startTime}`.localeCompare(`${b.date} ${b.startTime}`));
  }, [scopedEvents, weekSet, disciplineFilter]);

  const cellMap = useMemo(() => {
    const map = new Map<string, ScheduleEvent[]>();
    for (const ev of weekEvents) {
      const h = eventHourBucket(ev.startTime);
      const key = `${ev.date}|${h}`;
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(ev);
    }
    return map;
  }, [weekEvents]);

  const dayCountMap = useMemo(() => {
    const map = new Map<string, number>();
    for (const ev of weekEvents) {
      map.set(ev.date, (map.get(ev.date) || 0) + 1);
    }
    return map;
  }, [weekEvents]);

  const flashBanner = (tone: 'ok' | 'error', text: string) => {
    setFeedbackBanner({ tone, text });
    window.setTimeout(() => {
      setFeedbackBanner((cur) => (cur?.text === text ? null : cur));
    }, 4200);
  };

  const openActionModal = (ev: ScheduleEvent, tab: 'swap' | 'move' = 'swap') => {
    setActionEvent(ev);
    setActionTab(tab);
    setMoveDate(ev.date);
    setMoveStart(ev.startTime);
    setMoveEnd(ev.endTime);
    setActionError('');
  };

  const handleCellDrop = (e: React.DragEvent, targetDate: string, targetHour: number) => {
    e.preventDefault();
    setDropCellKey(null);
    setDropEventId(null);
    const sourceId = e.dataTransfer.getData('text/plain') || draggedId;
    setDraggedId(null);
    if (!canEdit || !sourceId) return;
    const ev = scopedEvents.find((item) => item.id === sourceId);
    if (!ev) return;
    const targetStart = `${String(targetHour).padStart(2, '0')}:00`;
    const slot = computeMovedSlot(ev.startTime, ev.endTime, targetStart);
    if (ev.date === targetDate && ev.startTime === slot.startTime) return;
    const res = onMoveEvent(ev, targetDate, slot.startTime, slot.endTime);
    if (res.ok) {
      flashBanner(
        'ok',
        `« ${ev.title} » déplacé au ${formatDateShort(targetDate)} (${slot.startTime}–${slot.endTime}).`
      );
    } else {
      flashBanner('error', res.error || 'Impossible de déplacer ce cours (conflit détecté).');
    }
  };

  const handleEventDrop = (e: React.DragEvent, targetEv: ScheduleEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDropCellKey(null);
    setDropEventId(null);
    const sourceId = e.dataTransfer.getData('text/plain') || draggedId;
    setDraggedId(null);
    if (!canEdit || !sourceId || sourceId === targetEv.id) return;
    const sourceEv = scopedEvents.find((item) => item.id === sourceId);
    if (!sourceEv) return;
    const res = onSwapEvents(sourceEv, targetEv);
    if (res.ok) {
      flashBanner(
        'ok',
        `Permutation réussie : « ${sourceEv.title} » ↔ « ${targetEv.title} ».`
      );
    } else {
      flashBanner('error', res.error || 'Permutation impossible (chevauchement détecté).');
    }
  };

  const moveValidation = useMemo(() => validateTimeRange(moveStart, moveEnd), [moveStart, moveEnd]);

  const moveConflicts = useMemo(() => {
    if (!actionEvent || actionTab !== 'move' || !moveValidation.ok) return [];
    return detectScheduleConflicts(allEvents, {
      id: actionEvent.id,
      clubId: actionEvent.clubId,
      room: actionEvent.room,
      coach: actionEvent.coach,
      date: moveDate,
      startTime: moveStart,
      endTime: moveEnd,
    });
  }, [actionEvent, actionTab, moveValidation.ok, allEvents, moveDate, moveStart, moveEnd]);

  const swapCandidates = useMemo(() => {
    if (!actionEvent) return [];
    return scopedEvents
      .filter((ev) => ev.id !== actionEvent.id)
      .sort((a, b) => `${a.date} ${a.startTime}`.localeCompare(`${b.date} ${b.startTime}`));
  }, [actionEvent, scopedEvents]);

  const handleConfirmMove = (e: React.FormEvent) => {
    e.preventDefault();
    if (!actionEvent) return;
    if (!moveValidation.ok) {
      setActionError(moveValidation.error || 'Plage horaire invalide.');
      return;
    }
    if (moveConflicts.length > 0) {
      setActionError(moveConflicts[0].message);
      return;
    }
    const res = onMoveEvent(actionEvent, moveDate, moveStart, moveEnd);
    if (!res.ok) {
      setActionError(res.error || 'Déplacement refusé.');
      return;
    }
    flashBanner(
      'ok',
      `« ${actionEvent.title} » déplacé au ${formatDateShort(moveDate)} (${moveStart}–${moveEnd}).`
    );
    setActionEvent(null);
  };

  const handleConfirmSwap = (targetEv: ScheduleEvent) => {
    if (!actionEvent) return;
    const res = onSwapEvents(actionEvent, targetEv);
    if (!res.ok) {
      setActionError(res.error || 'Permutation impossible (conflit détecté).');
      return;
    }
    flashBanner('ok', `Permutation effectuée : « ${actionEvent.title} » ↔ « ${targetEv.title} ».`);
    setActionEvent(null);
  };

  return (
    <div className="space-y-4">
      {/* Week Controls + Drag Hint */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setAnchorDate((d) => shiftIsoDate(d, -7))}
            aria-label="Semaine précédente"
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-petrol-800 hover:bg-petrol-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 cursor-pointer shrink-0"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs sm:text-sm font-bold text-petrol-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white whitespace-nowrap">
            <CalendarDays className="h-4 w-4 text-apricot-500 shrink-0" />
            <span className="tabular-nums">{formatWeekRangeLabel(weekDates)}</span>
          </div>
          <button
            type="button"
            onClick={() => setAnchorDate((d) => shiftIsoDate(d, 7))}
            aria-label="Semaine suivante"
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-petrol-800 hover:bg-petrol-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 cursor-pointer shrink-0"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setAnchorDate(today)}
            className="hidden sm:inline-flex min-h-[40px] items-center rounded-xl border border-petrol-200 bg-petrol-50 px-3 text-xs font-bold text-petrol-800 hover:bg-petrol-100 dark:border-white/15 dark:bg-white/5 dark:text-slate-200 cursor-pointer whitespace-nowrap"
          >
            Aujourd’hui
          </button>
        </div>

        <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400">
          <span className="sm:hidden">Glissez horizontalement pour parcourir les jours (horaires figés).</span>
          <span className="hidden sm:inline">
            Glissez-déposez un cours sur une case libre pour déplacer, ou sur un autre cours pour permuter.
          </span>
        </p>
      </div>

      {/* Discipline Color Legend & Quick Filter */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
        <button
          type="button"
          onClick={() => setDisciplineFilter('all')}
          className={`shrink-0 rounded-full border px-3 py-1.5 text-[11px] font-bold transition cursor-pointer whitespace-nowrap ${
            disciplineFilter === 'all'
              ? 'bg-petrol-800 text-white border-petrol-800 dark:bg-apricot-500 dark:text-petrol-950 dark:border-apricot-500'
              : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50 dark:bg-slate-900 dark:text-slate-300 dark:border-slate-700'
          }`}
        >
          Toutes ({scopedEvents.filter((e) => weekSet.has(e.date)).length})
        </button>
        {visibleDisciplines.map((disc) => {
          const theme = getDisciplineColor(disc as Discipline);
          const active = disciplineFilter === disc;
          return (
            <button
              key={disc}
              type="button"
              onClick={() => setDisciplineFilter(active ? 'all' : disc)}
              className={`shrink-0 inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-bold transition cursor-pointer whitespace-nowrap ${
                active
                  ? theme.legendActiveClass
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50 dark:bg-slate-900 dark:text-slate-200 dark:border-slate-700'
              }`}
            >
              <span
                className={`h-2.5 w-2.5 rounded-full shrink-0 ${active ? 'bg-white' : theme.dotClass}`}
              />
              <span>{disc}</span>
            </button>
          );
        })}
      </div>

      {/* Action Feedback Banner */}
      {feedbackBanner && (
        <div
          role="status"
          className={`rounded-2xl border px-4 py-2.5 text-xs font-semibold flex items-center gap-2 ${
            feedbackBanner.tone === 'ok'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-100'
              : 'border-rose-200 bg-rose-50 text-rose-900 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-100'
          }`}
        >
          {feedbackBanner.tone === 'error' && <AlertTriangle className="h-4 w-4 shrink-0" />}
          <span>{feedbackBanner.text}</span>
        </div>
      )}

      {/* Horizontal Weekly Timetable: Frozen vertical time axis + 2 day columns on mobile / 7 on desktop */}
      <div className="rounded-3xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-[#1e223d] overflow-hidden">
        <div className="overflow-x-auto overflow-y-auto max-h-[74vh] snap-x snap-mandatory relative">
          <div className="min-w-full w-max lg:w-full">
            {/* Sticky Day Header Row */}
            <div className="sticky top-0 z-20 grid grid-cols-[56px_repeat(7,calc((100vw-88px)/2))] sm:grid-cols-[64px_repeat(7,180px)] lg:grid-cols-[64px_repeat(7,minmax(0,1fr))] border-b border-slate-200 dark:border-slate-700/80 bg-slate-50/95 dark:bg-[#171A30]/95 backdrop-blur-md">
              {/* Frozen corner cell */}
              <div className="sticky left-0 z-30 flex items-center justify-center border-e border-slate-200 dark:border-slate-700/80 bg-slate-50/95 dark:bg-[#171A30]/95 px-1 py-3 text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Heure
              </div>
              {weekDates.map((iso) => {
                const { dayName, dayNum, monthShort } = formatDayHeader(iso);
                const isToday = iso === today;
                const count = dayCountMap.get(iso) || 0;
                const holiday = getHolidayForDate(holidays, iso, activeClub?.id);
                const holidayStatus =
                  holiday && activeClub ? getClubHolidayStatus(activeClub, holiday) : null;
                return (
                  <div
                    key={iso}
                    className={`snap-start border-e last:border-e-0 border-slate-200/80 dark:border-slate-700/60 px-2 py-2.5 text-center transition-colors ${
                      isToday ? 'bg-apricot-50/80 dark:bg-apricot-500/12' : ''
                    }`}
                  >
                    <p
                      className={`text-[10px] font-bold uppercase tracking-wider ${
                        isToday ? 'text-apricot-600 dark:text-apricot-300' : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {dayName}
                    </p>
                    <div className="mt-0.5 flex items-center justify-center gap-1">
                      <span
                        className={`inline-flex h-7 w-7 items-center justify-center rounded-full font-display text-sm font-extrabold tabular-nums ${
                          isToday
                            ? 'bg-petrol-800 text-white dark:bg-apricot-500 dark:text-petrol-950'
                            : 'text-slate-900 dark:text-slate-100'
                        }`}
                      >
                        {dayNum}
                      </span>
                      {count > 0 && (
                        <span className="rounded-full bg-petrol-100 dark:bg-white/10 px-1.5 py-0.5 font-mono text-[10px] font-bold tabular-nums text-petrol-800 dark:text-slate-200">
                          {count}
                        </span>
                      )}
                    </div>
                    <p className="text-[10px] text-slate-400 dark:text-slate-500">{monthShort}</p>
                    {holiday && (
                      <span
                        title={`${holiday.title}${holidayStatus ? ` · ${holidayStatus.label}` : ''}`}
                        className={`mt-1 inline-flex max-w-full items-center gap-1 rounded-full px-1.5 py-0.5 text-[9px] font-bold truncate ${
                          holidayStatus && !holidayStatus.open
                            ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-200'
                            : 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-200'
                        }`}
                      >
                        <Flag className="h-2.5 w-2.5 shrink-0" />
                        <span className="truncate">{holiday.title}</span>
                      </span>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Hourly Rows */}
            <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {HOURS.map((hour) => {
                const hourLabel = `${String(hour).padStart(2, '0')}:00`;
                return (
                  <div
                    key={hour}
                    className="grid grid-cols-[56px_repeat(7,calc((100vw-88px)/2))] sm:grid-cols-[64px_repeat(7,180px)] lg:grid-cols-[64px_repeat(7,minmax(0,1fr))] min-h-[84px]"
                  >
                    {/* Frozen Vertical Time Cell */}
                    <div className="sticky left-0 z-10 flex flex-col items-center justify-start pt-2 border-e border-slate-200 dark:border-slate-700/80 bg-white/95 dark:bg-[#1e223d]/95 backdrop-blur-md">
                      <span className="font-mono text-[11px] font-bold tabular-nums text-petrol-700 dark:text-slate-300">
                        {hourLabel}
                      </span>
                    </div>

                    {/* 7 Day Cells */}
                    {weekDates.map((iso) => {
                      const key = `${iso}|${hour}`;
                      const cellEvents = cellMap.get(key) || [];
                      const isDropTarget = dropCellKey === key;
                      const isToday = iso === today;
                      return (
                        <div
                          key={key}
                          onDragOver={(e) => {
                            if (!canEdit) return;
                            e.preventDefault();
                            if (dropCellKey !== key) setDropCellKey(key);
                          }}
                          onDragLeave={() => {
                            if (dropCellKey === key) setDropCellKey(null);
                          }}
                          onDrop={(e) => handleCellDrop(e, iso, hour)}
                          className={`snap-start relative border-e last:border-e-0 border-slate-100 dark:border-slate-800/70 p-1.5 space-y-1.5 transition-colors min-w-0 ${
                            isDropTarget
                              ? 'bg-apricot-100/80 ring-2 ring-inset ring-apricot-500 dark:bg-apricot-500/20'
                              : isToday
                              ? 'bg-apricot-50/25 dark:bg-apricot-500/5'
                              : ''
                          }`}
                        >
                          {cellEvents.map((ev) => {
                            const theme = getDisciplineColor(ev.discipline);
                            const coachObj = coachByName.get(ev.coach.toLowerCase());
                            const avatarSrc = getCoachAvatar(coachObj);
                            const isConflict = conflictIds.has(ev.id);
                            const isSwapTarget = dropEventId === ev.id;
                            const isBeingDragged = draggedId === ev.id;

                            return (
                              <div
                                key={ev.id}
                                draggable={canEdit}
                                onDragStart={(e) => {
                                  if (!canEdit) return;
                                  e.dataTransfer.setData('text/plain', ev.id);
                                  e.dataTransfer.effectAllowed = 'move';
                                  setDraggedId(ev.id);
                                }}
                                onDragEnd={() => {
                                  setDraggedId(null);
                                  setDropCellKey(null);
                                  setDropEventId(null);
                                }}
                                onDragOver={(e) => {
                                  if (!canEdit || draggedId === ev.id) return;
                                  e.preventDefault();
                                  e.stopPropagation();
                                  setDropCellKey(null);
                                  if (dropEventId !== ev.id) setDropEventId(ev.id);
                                }}
                                onDragLeave={(e) => {
                                  e.stopPropagation();
                                  if (dropEventId === ev.id) setDropEventId(null);
                                }}
                                onDrop={(e) => handleEventDrop(e, ev)}
                                style={theme.borderLeftStyle}
                                className={`group relative rounded-2xl border border-l-4 p-2 shadow-xs transition-all min-w-0 ${
                                  theme.cardBg
                                } ${
                                  isConflict
                                    ? 'border-rose-500 ring-2 ring-rose-400/70'
                                    : isSwapTarget
                                    ? 'border-emerald-500 ring-2 ring-emerald-400 scale-[1.03] shadow-md'
                                    : theme.cardBorder
                                } ${isBeingDragged ? 'opacity-45 scale-95' : ''} ${
                                  canEdit ? 'cursor-grab active:cursor-grabbing' : ''
                                }`}
                              >
                                <div className="flex items-start justify-between gap-1">
                                  <span
                                    className={`inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-[9px] font-extrabold truncate max-w-[100%] ${theme.badgeClass}`}
                                  >
                                    <span className={`h-1.5 w-1.5 rounded-full shrink-0 ${theme.dotClass}`} />
                                    <span className="truncate">{ev.discipline}</span>
                                  </span>
                                  {canEdit && (
                                    <GripVertical className="hidden lg:block h-3.5 w-3.5 shrink-0 text-slate-400 opacity-50 group-hover:opacity-100" />
                                  )}
                                </div>

                                <p className={`mt-1 text-[11px] font-extrabold leading-tight line-clamp-2 ${theme.cardText}`}>
                                  {ev.title}
                                </p>

                                <p className="mt-0.5 font-mono text-[10px] font-semibold tabular-nums text-slate-600 dark:text-slate-300">
                                  {ev.startTime}–{ev.endTime}
                                </p>

                                <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                                  {ev.room}
                                </p>

                                {/* Circular Coach Photo + Enrolled Seats */}
                                <div className="mt-1.5 flex items-center justify-between gap-1.5">
                                  <div className="flex items-center gap-1.5 min-w-0">
                                    <img
                                      referrerPolicy="no-referrer"
                                      src={avatarSrc}
                                      alt={ev.coach}
                                      className="h-7 w-7 rounded-full object-cover ring-2 ring-white dark:ring-slate-900 shrink-0 bg-white"
                                    />
                                    <span className="text-[10px] font-semibold text-slate-700 dark:text-slate-200 truncate">
                                      {ev.coach.split(' ')[0]}
                                    </span>
                                  </div>
                                  <span className="font-mono text-[9px] font-bold tabular-nums text-slate-600 dark:text-slate-300 shrink-0">
                                    {ev.registeredMemberIds.length}/{ev.capacity}
                                  </span>
                                </div>

                                {isConflict && (
                                  <div className="mt-1 flex items-center gap-1 text-[9px] font-bold text-rose-700 dark:text-rose-300">
                                    <AlertTriangle className="h-3 w-3 shrink-0" />
                                    <span>Conflit</span>
                                  </div>
                                )}

                                {canEdit && (
                                  <div className="mt-1.5 flex items-center justify-end gap-1 pt-1 border-t border-black/5 dark:border-white/10">
                                    <button
                                      type="button"
                                      data-keep-label="true"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        openActionModal(ev, 'swap');
                                      }}
                                      title="Déplacer ou permuter"
                                      aria-label={`Déplacer ou permuter ${ev.title}`}
                                      className="flex h-7 w-7 min-h-[28px] items-center justify-center rounded-lg bg-white/85 text-petrol-800 hover:bg-white border border-black/10 dark:bg-slate-900/75 dark:text-slate-200 dark:border-white/10 cursor-pointer"
                                    >
                                      <ArrowLeftRight className="h-3.5 w-3.5" />
                                    </button>
                                    <button
                                      type="button"
                                      data-keep-label="true"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        onEditEvent(ev);
                                      }}
                                      title="Modifier le cours"
                                      aria-label={`Modifier ${ev.title}`}
                                      className="flex h-7 w-7 min-h-[28px] items-center justify-center rounded-lg bg-white/85 text-petrol-800 hover:bg-white border border-black/10 dark:bg-slate-900/75 dark:text-slate-200 dark:border-white/10 cursor-pointer"
                                    >
                                      <Pencil className="h-3.5 w-3.5" />
                                    </button>
                                    <button
                                      type="button"
                                      data-keep-label="true"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        onDeleteEvent(ev.id);
                                      }}
                                      title="Supprimer le cours"
                                      aria-label={`Supprimer ${ev.title}`}
                                      className="flex h-7 w-7 min-h-[28px] items-center justify-center rounded-lg bg-white/85 text-rose-600 hover:bg-rose-50 border border-black/10 dark:bg-slate-900/75 dark:text-rose-300 dark:border-white/10 cursor-pointer"
                                    >
                                      <Trash2 className="h-3.5 w-3.5" />
                                    </button>
                                  </div>
                                )}
                              </div>
                            );
                          })}

                          {/* Quick Add Trigger on Empty Slot (editable) or Service Proposal Trigger (read-only coach) */}
                          {canEdit && cellEvents.length === 0 && (
                            <button
                              type="button"
                              onClick={() => onCreateAtSlot(iso, hour === 24 ? '23:00' : hourLabel)}
                              aria-label={`Ajouter un cours le ${formatDateShort(iso)} à ${hourLabel}`}
                              className="group flex h-full min-h-[68px] w-full items-center justify-center rounded-xl border border-dashed border-transparent hover:border-petrol-300 hover:bg-petrol-50/50 dark:hover:border-white/20 dark:hover:bg-white/5 transition-colors cursor-pointer"
                            >
                              <Plus className="h-4 w-4 text-slate-300 opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 dark:text-slate-600 transition-opacity" />
                            </button>
                          )}
                          {!canEdit && onEmptySlotClick && cellEvents.length === 0 && (
                            <button
                              type="button"
                              onClick={() => onEmptySlotClick(iso, hour === 24 ? '23:00' : hourLabel)}
                              aria-label={`Proposer mes services le ${formatDateShort(iso)} à ${hourLabel}`}
                              className="group flex h-full min-h-[68px] w-full flex-col items-center justify-center gap-0.5 rounded-xl border border-dashed border-emerald-200/80 bg-emerald-50/25 hover:border-emerald-500 hover:bg-emerald-50 dark:border-emerald-800/60 dark:bg-emerald-950/15 dark:hover:bg-emerald-950/40 transition-colors cursor-pointer px-1"
                            >
                              <Plus className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                              <span className="text-[9px] font-bold text-emerald-700 dark:text-emerald-300">
                                Libre
                              </span>
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Move / Swap Dialog (Touch-friendly for mobile + fast swap on desktop) */}
      <Modal
        open={Boolean(actionEvent)}
        onClose={() => setActionEvent(null)}
        title={actionEvent ? `Réorganiser · ${actionEvent.title}` : ''}
        subtitle={
          actionEvent
            ? `${formatDateShort(actionEvent.date)} · ${actionEvent.startTime}–${actionEvent.endTime} · ${actionEvent.room}`
            : ''
        }
        maxWidth="max-w-lg"
      >
        {actionEvent && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
              <button
                type="button"
                onClick={() => {
                  setActionTab('swap');
                  setActionError('');
                }}
                className={`rounded-lg py-2 text-xs font-bold transition cursor-pointer ${
                  actionTab === 'swap'
                    ? 'bg-white text-petrol-900 shadow-sm dark:bg-petrol-800 dark:text-white'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                Permuter avec un cours
              </button>
              <button
                type="button"
                onClick={() => {
                  setActionTab('move');
                  setActionError('');
                }}
                className={`rounded-lg py-2 text-xs font-bold transition cursor-pointer ${
                  actionTab === 'move'
                    ? 'bg-white text-petrol-900 shadow-sm dark:bg-petrol-800 dark:text-white'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                Déplacer l’horaire
              </button>
            </div>

            {actionError && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-800 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-200 flex items-start gap-2">
                <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{actionError}</span>
              </div>
            )}

            {actionTab === 'swap' ? (
              <div className="max-h-72 overflow-y-auto space-y-2 pr-1">
                {swapCandidates.length === 0 ? (
                  <p className="text-center text-xs text-slate-500 py-6">
                    Aucun autre cours disponible pour permutation.
                  </p>
                ) : (
                  swapCandidates.map((cand) => {
                    const theme = getDisciplineColor(cand.discipline);
                    const cCoach = coachByName.get(cand.coach.toLowerCase());
                    return (
                      <button
                        key={cand.id}
                        type="button"
                        onClick={() => handleConfirmSwap(cand)}
                        style={theme.borderLeftStyle}
                        className="w-full flex items-center justify-between gap-3 rounded-2xl border border-l-4 border-slate-200 bg-white px-3.5 py-2.5 text-left hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:hover:bg-slate-800 cursor-pointer transition"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <img
                            referrerPolicy="no-referrer"
                            src={getCoachAvatar(cCoach)}
                            alt={cand.coach}
                            className="h-8 w-8 rounded-full object-cover ring-2 ring-slate-100 dark:ring-slate-800 shrink-0"
                          />
                          <div className="min-w-0">
                            <p className="text-xs font-extrabold text-slate-900 dark:text-white truncate">
                              {cand.title}
                            </p>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                              {formatDateShort(cand.date)} · {cand.startTime}–{cand.endTime} · {cand.discipline}
                            </p>
                          </div>
                        </div>
                        <ArrowLeftRight className="h-4 w-4 text-petrol-700 dark:text-apricot-400 shrink-0" />
                      </button>
                    );
                  })
                )}
              </div>
            ) : (
              <form onSubmit={handleConfirmMove} className="space-y-4">
                <DatePickerField
                  id="swap-move-date"
                  label="Nouvelle date"
                  value={moveDate}
                  onChange={setMoveDate}
                />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <TimeSlotField
                    id="swap-move-start"
                    label="Heure de début"
                    value={moveStart}
                    onChange={setMoveStart}
                    showQuickChips
                  />
                  <TimeSlotField
                    id="swap-move-end"
                    label="Heure de fin"
                    value={moveEnd}
                    onChange={setMoveEnd}
                  />
                </div>
                {moveConflicts.length > 0 && (
                  <p className="text-xs font-semibold text-rose-600 dark:text-rose-400">
                    {moveConflicts[0].message}
                  </p>
                )}
                <div className="flex justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setActionEvent(null)}
                    className="min-h-[42px] rounded-xl border border-slate-300 px-4 text-xs font-bold text-slate-700 dark:border-slate-700 dark:text-slate-200 cursor-pointer"
                  >
                    Annuler
                  </button>
                  <button
                    type="submit"
                    disabled={!moveValidation.ok || moveConflicts.length > 0}
                    className="min-h-[42px] rounded-xl bg-petrol-800 px-5 text-xs font-bold text-white hover:bg-petrol-700 disabled:opacity-40 cursor-pointer"
                  >
                    Déplacer le cours
                  </button>
                </div>
              </form>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
