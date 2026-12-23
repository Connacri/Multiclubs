import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowLeftRight,
  CalendarClock,
  CheckCircle2,
  Clock,
  Flag,
  LayoutGrid,
  List,
  Pencil,
  Plus,
  Trash2,
  Users,
} from 'lucide-react';
import type {
  CoachProfile,
  Discipline,
  PulseClubDatabase,
  ScheduleEvent,
  SessionKind,
} from '../../types/pulseclub';
import { DEFAULT_COACHES } from '../../data/seedData';
import {
  computeEndTimeAfterStart,
  computeEventHours,
  detectScheduleConflicts,
  formatDateShort,
  suggestFreeSlots,
  validateTimeRange,
} from '../../utils/logic';
import { getDisciplineColor } from '../../utils/disciplineColors';
import { getClubHolidayStatus, getHolidayForDate } from '../../utils/holidays';
import { getClubLogo, getCoachAvatar } from '../../utils/seasons';
import { EASE_SMOOTH, EmptyState, Modal } from '../shared/UiPrimitives';
import { DatePickerField, TimeSlotField } from '../shared/FormWidgets';
import { HorizontalPillCalendar } from '../shared/HorizontalPillCalendar';
import { ProfileHomeAds } from '../shared/AdSlotBanner';
import { WeeklyClubTimetable } from './WeeklyClubTimetable';

import { useDisciplineCatalog, registerCustomDiscipline } from '../../hooks/useDisciplineCatalog';
import { useSyncClubId } from '../../hooks/useSyncClubId';
import { MediaGalleryPicker } from '../shared/MediaGalleryPicker';
export interface SaveEventPayload {
  id?: string;
  title: string;
  clubId: string;
  discipline: Discipline;
  kind: SessionKind;
  coach: string;
  room: string;
  date: string;
  startTime: string;
  endTime: string;
  capacity: number;
  extraPrice: number;
  level: ScheduleEvent['level'];
  tournamentFormat?: string;
  prizePool?: string;
  imageUrl?: string;
  imageUrls?: string[];
}

const DEFAULT_ROOMS_BY_CLUB: Record<string, string[]> = {
  'club-centre': ['Zone Turf A', 'Ring Principal', 'Plateau Racks', 'Studio Cardio'],
  'club-marina': ['Bassin 25m · Lignes 1-3', 'Studio Lumière', 'Arena Principale', 'Salle Récup'],
  'club-parc': ['Court Vitré 2', 'Court Extérieur A', 'Courts 1 à 4', 'Zone Cross-Parc'],
};

export function ScheduleOrganizerPanel({
  db,
  scopeRole,
  scopedClubId,
  allowedClubIds,
  scopedCoachId,
  allowedCoachIds,
  onChangeScopedClub,
  onChangeScopedCoach,
  onSaveEvent,
  onSwapEvents,
  onDeleteEvent,
  onCreateCoach,
  onCreateRoom,
  onCreateDiscipline,
  onCreateSessionKind,
  onClickAd,
  onOpenAdDetail,
  onOpenAdsSpace,
}: {
  db: PulseClubDatabase;
  scopeRole: 'admin' | 'club' | 'coach';
  scopedClubId?: string;
  allowedClubIds?: string[];
  scopedCoachId?: string;
  allowedCoachIds?: string[];
  onChangeScopedClub?: (clubId: string) => void;
  onChangeScopedCoach?: (coachId: string) => void;
  onSaveEvent: (payload: SaveEventPayload) => { ok: boolean; error?: string };
  onSwapEvents?: (evA: ScheduleEvent, evB: ScheduleEvent) => { ok: boolean; error?: string };
  onDeleteEvent: (eventId: string) => void;
  onCreateCoach?: (coachName: string, clubId: string) => void;
  onCreateRoom?: (clubId: string, roomName: string) => void;
  onCreateDiscipline?: (discipline: string) => void;
  onCreateSessionKind?: (kindLabel: string) => void;
  onClickAd?: (adId: string) => void;
  onOpenAdDetail?: (adId: string) => void;
  onOpenAdsSpace?: () => void;
}) {
  const disciplineOptions = useDisciplineCatalog();
  const coaches: CoachProfile[] = db.settings.isClearedEmpty
    ? db.coaches || []
    : Array.isArray(db.coaches)
    ? db.coaches
    : DEFAULT_COACHES;

  const selectableClubs = useMemo(() => {
    if (scopeRole !== 'club') return db.clubs;
    if (allowedClubIds) {
      const set = new Set(allowedClubIds);
      return db.clubs.filter((c) => set.has(c.id));
    }
    return scopedClubId ? db.clubs.filter((c) => c.id === scopedClubId) : [];
  }, [db.clubs, scopeRole, allowedClubIds, scopedClubId]);

  const selectableCoaches = useMemo(() => {
    if (scopeRole !== 'coach') return coaches;
    if (allowedCoachIds) {
      const set = new Set(allowedCoachIds);
      return coaches.filter((c) => set.has(c.id));
    }
    return scopedCoachId ? coaches.filter((c) => c.id === scopedCoachId) : [];
  }, [coaches, scopeRole, allowedCoachIds, scopedCoachId]);

  const activeClub =
    scopeRole === 'club'
      ? selectableClubs.find((c) => c.id === scopedClubId) || selectableClubs[0]
      : selectableClubs.find((c) => c.id === scopedClubId) || selectableClubs[0] || db.clubs[0];
  const activeCoach =
    scopeRole === 'coach'
      ? selectableCoaches.find((c) => c.id === scopedCoachId) || selectableCoaches[0]
      : coaches.find((c) => c.id === scopedCoachId) || coaches[0];

  const today = new Date().toISOString().slice(0, 10);

  const [viewMode, setViewMode] = useState<'grille' | 'liste'>('grille');
  const [selectedDay, setSelectedDay] = useState<string>('all');
  const [groupBy, setGroupBy] = useState<'jour' | 'salle'>('jour');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | undefined>(undefined);

  // Form fields
  const [title, setTitle] = useState('');
  const [clubId, setClubId] = useState(activeClub?.id || db.clubs[0]?.id || '');
  useSyncClubId(db.clubs, clubId, setClubId, activeClub?.id);
  const [discipline, setDiscipline] = useState<Discipline>('');
  const [kind, setKind] = useState<SessionKind>('cours');
  const [coachName, setCoachName] = useState(activeCoach?.name || coaches[0]?.name || '');
  const [room, setRoom] = useState(
    DEFAULT_ROOMS_BY_CLUB[activeClub?.id || 'club-centre']?.[0] || 'Studio Principal'
  );
  const [date, setDate] = useState(today);
  const [startTime, setStartTime] = useState('10:00');
  const [endTime, setEndTime] = useState('11:00');
  const [capacity, setCapacity] = useState(14);
  const [extraPrice, setExtraPrice] = useState(1800);
  const [level, setLevel] = useState<ScheduleEvent['level']>('Tous niveaux');
  const [imageUrls, setImageUrls] = useState<string[]>([]);
  const [galleryUploading, setGalleryUploading] = useState(false);
  const [addingField, setAddingField] = useState<'coach' | 'room' | 'discipline' | 'kind' | null>(null);
  const [newFieldValue, setNewFieldValue] = useState('');
  const [submitError, setSubmitError] = useState('');

  const clubMap = useMemo(
    () => Object.fromEntries(db.clubs.map((c) => [c.id, c.name])),
    [db.clubs]
  );

  const coachByName = useMemo(() => {
    const map = new Map<string, CoachProfile>();
    coaches.forEach((c) => map.set(c.name.toLowerCase(), c));
    return map;
  }, [coaches]);

  // All events scoped strictly by role (without day filter, for the 7-day weekly timetable)
  const roleScopedEvents = useMemo(() => {
    return db.events
      .filter((ev) => {
        if (scopeRole === 'club' && activeClub && ev.clubId !== activeClub.id) return false;
        if (
          scopeRole === 'coach' &&
          activeCoach &&
          ev.coach.toLowerCase() !== activeCoach.name.toLowerCase()
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => `${a.date} ${a.startTime}`.localeCompare(`${b.date} ${b.startTime}`));
  }, [db.events, scopeRole, activeClub, activeCoach]);

  // Visible events scoped strictly by role + optional day filter (used in List mode & KPIs)
  const visibleEvents = useMemo(() => {
    if (viewMode === 'grille' || selectedDay === 'all') return roleScopedEvents;
    return roleScopedEvents.filter((ev) => ev.date === selectedDay);
  }, [roleScopedEvents, viewMode, selectedDay]);

  const totalHours = useMemo(
    () =>
      Math.round(
        visibleEvents.reduce((sum, ev) => sum + computeEventHours(ev.startTime, ev.endTime), 0) * 10
      ) / 10,
    [visibleEvents]
  );

  const uniqueRooms = useMemo(() => {
    const known = new Set<string>([
      ...(DEFAULT_ROOMS_BY_CLUB[clubId] || []),
      ...(db.settings.customRoomsByClub?.[clubId] || []),
    ]);
    db.events.filter((e) => e.clubId === clubId).forEach((e) => known.add(e.room));
    if (room.trim()) known.add(room.trim());
    return Array.from(known);
  }, [db.events, db.settings.customRoomsByClub, clubId, room]);

  const availableDisciplines = useMemo(() => {
    return Array.from(
      new Set([
        ...disciplineOptions,
        ...(db.settings.customDisciplines || []),
        ...db.events.map((e) => e.discipline),
        ...(discipline ? [discipline] : []),
      ].filter(Boolean))
    );
  }, [disciplineOptions, db.settings.customDisciplines, db.events, discipline]);

  const availableKinds = useMemo(() => {
    const base: Array<{ value: string; label: string }> = [
      { value: 'cours', label: 'Cours collectif' },
      { value: 'libre', label: 'Séance libre' },
      { value: 'tournoi', label: 'Tournoi' },
    ];
    const seen = new Set(base.map((b) => b.value.toLowerCase()));
    const extras = [
      ...(db.settings.customSessionKinds || []),
      ...db.events.map((e) => String(e.kind || '').trim()),
      String(kind || '').trim(),
    ];
    extras.forEach((raw) => {
      if (!raw) return;
      const key = raw.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        base.push({ value: raw, label: raw });
      }
    });
    return base;
  }, [db.settings.customSessionKinds, db.events, kind]);

  const commitInlineNew = () => {
    const val = newFieldValue.trim();
    if (!val || !addingField) {
      setAddingField(null);
      setNewFieldValue('');
      return;
    }
    if (addingField === 'coach') {
      setCoachName(val);
      onCreateCoach?.(val, clubId);
    } else if (addingField === 'room') {
      setRoom(val);
      onCreateRoom?.(clubId, val);
    } else if (addingField === 'discipline') {
      const clean = registerCustomDiscipline(val) || val;
      setDiscipline(clean as Discipline);
      onCreateDiscipline?.(clean);
    } else if (addingField === 'kind') {
      setKind(val as SessionKind);
      onCreateSessionKind?.(val);
    }
    setAddingField(null);
    setNewFieldValue('');
  };

  // Existing conflicts audit across all visible events
  const existingConflictIds = useMemo(() => {
    const ids = new Set<string>();
    for (const ev of visibleEvents) {
      const clashes = detectScheduleConflicts(db.events, {
        id: ev.id,
        clubId: ev.clubId,
        room: ev.room,
        coach: ev.coach,
        date: ev.date,
        startTime: ev.startTime,
        endTime: ev.endTime,
      });
      if (clashes.length > 0) ids.add(ev.id);
    }
    return ids;
  }, [visibleEvents, db.events]);

  // Live conflict check inside Create/Edit modal
  const timeValidation = useMemo(
    () => validateTimeRange(startTime, endTime),
    [startTime, endTime]
  );

  const liveConflicts = useMemo(() => {
    if (!modalOpen || !timeValidation.ok || !room.trim() || !coachName.trim()) return [];
    return detectScheduleConflicts(db.events, {
      id: editingId,
      clubId,
      room,
      coach: coachName,
      date,
      startTime,
      endTime,
    });
  }, [modalOpen, timeValidation.ok, db.events, editingId, clubId, room, coachName, date, startTime, endTime]);

  const freeSuggestions = useMemo(() => {
    if (!modalOpen || liveConflicts.length === 0 || !timeValidation.durationMinutes) return [];
    return suggestFreeSlots(
      db.events,
      {
        id: editingId,
        clubId,
        room,
        coach: coachName,
        date,
        durationMinutes: timeValidation.durationMinutes,
      },
      4
    );
  }, [modalOpen, liveConflicts.length, timeValidation.durationMinutes, db.events, editingId, clubId, room, coachName, date]);

  const openCreateModal = (presetDate?: string, presetStartTime?: string) => {
    const defaultClub = scopeRole === 'club' && activeClub ? activeClub.id : activeCoach?.primaryClubId || db.clubs[0]?.id || '';
    const defaultCoach = scopeRole === 'coach' && activeCoach ? activeCoach.name : coaches[0]?.name || 'Amira Benali';
    const defaultDisc =
      scopeRole === 'coach' && activeCoach?.specialties[0]
        ? activeCoach.specialties[0]
        : disciplineOptions[0] || '';
    const startSlot = presetStartTime || '10:00';
    const endSlot = computeEndTimeAfterStart(startSlot, 60);
    setEditingId(undefined);
    setTitle('');
    setClubId(defaultClub);
    setCoachName(defaultCoach);
    setDiscipline(defaultDisc);
    setKind('cours');
    setRoom(DEFAULT_ROOMS_BY_CLUB[defaultClub]?.[0] || 'Studio Principal');
    setDate(presetDate && presetDate !== 'all' ? presetDate : today);
    setStartTime(startSlot);
    setEndTime(endSlot);
    setCapacity(14);
    setExtraPrice(1800);
    setLevel('Tous niveaux');
    setImageUrls([]);
    setGalleryUploading(false);
    setAddingField(null);
    setNewFieldValue('');
    setSubmitError('');
    setModalOpen(true);
  };

  const handleStartTimeChange = (nextStart: string) => {
    setStartTime(nextStart);
    setEndTime(computeEndTimeAfterStart(nextStart, 60));
    setSubmitError('');
  };

  const handleMoveEvent = (
    ev: ScheduleEvent,
    targetDate: string,
    targetStartTime: string,
    targetEndTime: string
  ): { ok: boolean; error?: string } => {
    return onSaveEvent({
      id: ev.id,
      title: ev.title,
      clubId: ev.clubId,
      discipline: ev.discipline,
      kind: ev.kind,
      coach: ev.coach,
      room: ev.room,
      date: targetDate,
      startTime: targetStartTime,
      endTime: targetEndTime,
      capacity: ev.capacity,
      extraPrice: ev.extraPrice,
      level: ev.level,
      tournamentFormat: ev.tournamentFormat,
      prizePool: ev.prizePool,
    });
  };

  const handleSwapFallback = (
    evA: ScheduleEvent,
    evB: ScheduleEvent
  ): { ok: boolean; error?: string } => {
    if (onSwapEvents) return onSwapEvents(evA, evB);
    const others = db.events.filter((e) => e.id !== evA.id && e.id !== evB.id);
    const clashesA = detectScheduleConflicts(others, {
      id: evA.id,
      clubId: evA.clubId,
      room: evA.room,
      coach: evA.coach,
      date: evB.date,
      startTime: evB.startTime,
      endTime: evB.endTime,
    });
    if (clashesA.length > 0) return { ok: false, error: clashesA[0].message };
    const clashesB = detectScheduleConflicts(others, {
      id: evB.id,
      clubId: evB.clubId,
      room: evB.room,
      coach: evB.coach,
      date: evA.date,
      startTime: evA.startTime,
      endTime: evA.endTime,
    });
    if (clashesB.length > 0) return { ok: false, error: clashesB[0].message };
    return { ok: false, error: 'Action de permutation non connectée.' };
  };

  const openEditModal = (ev: ScheduleEvent) => {
    setEditingId(ev.id);
    setTitle(ev.title);
    setClubId(ev.clubId);
    setDiscipline(ev.discipline);
    setKind(ev.kind);
    setCoachName(ev.coach);
    setRoom(ev.room);
    setDate(ev.date);
    setStartTime(ev.startTime);
    setEndTime(ev.endTime);
    setCapacity(ev.capacity);
    setExtraPrice(ev.extraPrice);
    setLevel(ev.level);
    setImageUrls(
      Array.from(new Set([...(ev.imageUrls || []), ...(ev.imageUrl ? [ev.imageUrl] : [])]))
    );
    setGalleryUploading(false);
    setAddingField(null);
    setNewFieldValue('');
    setSubmitError('');
    setModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError('');
    if (!discipline) {
      setSubmitError('Sélectionnez une discipline active du catalogue.');
      return;
    }
    if (!title.trim()) {
      setSubmitError('Veuillez saisir un intitulé de séance.');
      return;
    }
    if (!timeValidation.ok) {
      setSubmitError(timeValidation.error || 'Plage horaire invalide.');
      return;
    }
    if (liveConflicts.length > 0) {
      setSubmitError('Chevauchement détecté. Choisissez un créneau libre ci-dessous avant d’enregistrer.');
      return;
    }
    const effectiveClubId =
      scopeRole === 'club' && activeClub ? activeClub.id : clubId;
    const res = onSaveEvent({
      id: editingId,
      title: title.trim(),
      clubId: effectiveClubId,
      discipline,
      kind,
      coach: coachName.trim(),
      room: room.trim(),
      date,
      startTime,
      endTime,
      capacity: Math.max(2, capacity),
      extraPrice: Math.max(0, extraPrice),
      level,
      imageUrl: imageUrls[0] || undefined,
      imageUrls: imageUrls.length > 0 ? imageUrls : undefined,
    });
    if (!res.ok) {
      setSubmitError(res.error || 'Enregistrement impossible.');
      return;
    }
    setModalOpen(false);
  };

  const grouped = useMemo(() => {
    const map = new Map<string, ScheduleEvent[]>();
    for (const ev of visibleEvents) {
      const key =
        groupBy === 'jour'
          ? ev.date
          : `${ev.room} · ${(clubMap[ev.clubId] || '').replace('PulseClub ', '')}`;
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(ev);
    }
    return Array.from(map.entries());
  }, [visibleEvents, groupBy, clubMap]);

  const selectedHoliday =
    selectedDay !== 'all'
      ? getHolidayForDate(
          db.holidays,
          selectedDay,
          scopeRole === 'club' ? activeClub?.id : undefined
        )
      : undefined;

  const totalSeatsFilled = visibleEvents.reduce((s, e) => s + e.registeredMemberIds.length, 0);

  return (
    <div className="space-y-6">
      {/* Header scoped by Role */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="flex items-start gap-3.5 min-w-0">
          {(scopeRole === 'club' || scopeRole === 'coach') && (
            <img
referrerPolicy="no-referrer"               src={scopeRole === 'club' ? getClubLogo(activeClub) : getCoachAvatar(activeCoach)}
              alt=""
              className="h-12 w-12 shrink-0 rounded-full object-cover ring-2 ring-apricot-400 bg-white mt-0.5"
            />
          )}
          <div className="min-w-0">
            <p className="text-xs font-semibold text-apricot-600 dark:text-apricot-400">
              {scopeRole === 'club'
                ? `Espace Responsable Club · ${activeClub?.city || ''}`
                : scopeRole === 'coach'
                ? `Espace Coach · ${activeCoach?.specialties.join(' & ') || ''}`
                : 'Organisation multi-clubs sans chevauchement'}
            </p>
            <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
              {scopeRole === 'club'
                ? `Planning · ${activeClub?.name || 'Club'}`
                : scopeRole === 'coach'
                ? `Mes horaires · ${activeCoach?.name || 'Coach'}`
                : 'Organisateur horaires & coachs'}
            </h1>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Créez ou déplacez les créneaux avec blocage automatique des conflits de salle et de coach.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {scopeRole === 'club' && onChangeScopedClub && selectableClubs.length > 1 && (
            <select
              value={activeClub?.id || ''}
              onChange={(e) => onChangeScopedClub(e.target.value)}
              aria-label="Choisir le club à gérer"
              className="rounded-xl border border-petrol-200 bg-white px-3 py-2 text-sm text-petrol-900 dark:border-white/15 dark:bg-petrol-900 dark:text-slate-100"
            >
              {selectableClubs.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          )}

          {scopeRole === 'coach' && onChangeScopedCoach && selectableCoaches.length > 1 && (
            <select
              value={activeCoach?.id || ''}
              onChange={(e) => onChangeScopedCoach(e.target.value)}
              aria-label="Choisir le profil coach"
              className="rounded-xl border border-petrol-200 bg-white px-3 py-2 text-sm text-petrol-900 dark:border-white/15 dark:bg-petrol-900 dark:text-slate-100"
            >
              {selectableCoaches.map((c) => (
                <option key={c.id} value={c.id}>
                  Coach : {c.name}
                </option>
              ))}
            </select>
          )}

          <button
            type="button"
            onClick={() => openCreateModal(selectedDay)}
            className="btn-amber inline-flex min-h-[42px] items-center gap-2 rounded-full bg-apricot-500 px-5 text-sm font-bold text-petrol-950 hover:bg-apricot-400 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Plus className="h-4 w-4" />
            <span>Nouveau créneau</span>
          </button>
        </div>
      </div>

      {/* Matching Active Ads at the top of Club / Coach / Admin Organizer Homepage */}
      <ProfileHomeAds
        ads={db.ads}
        audience={scopeRole}
        clubId={scopeRole === 'club' ? activeClub?.id : undefined}
        heading={
          scopeRole === 'coach'
            ? 'Annonces actives · Espace Coach'
            : scopeRole === 'club'
            ? `Annonces actives · ${activeClub?.name || 'Club'}`
            : 'Annonces actives · Planning'
        }
        onClickAd={onClickAd}
        onOpenAdDetail={onOpenAdDetail}
        onOpenAdsSpace={onOpenAdsSpace}
      />

      {/* Role-specific KPI Strip */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs text-slate-500 dark:text-slate-400">Créneaux planifiés</p>
          <p className="mt-1.5 font-display text-2xl font-bold tabular-nums text-slate-900 dark:text-slate-100">
            {visibleEvents.length}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {scopeRole === 'coach' ? 'Heures / objectif' : 'Volume horaire'}
          </p>
          <p className="mt-1.5 font-display text-2xl font-bold tabular-nums text-slate-900 dark:text-slate-100">
            {totalHours} h
            {scopeRole === 'coach' && activeCoach && (
              <span className="text-sm font-normal text-slate-400 ml-1">
                / {activeCoach.weeklyHoursTarget} h
              </span>
            )}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs text-slate-500 dark:text-slate-400">Participants inscrits</p>
          <p className="mt-1.5 font-display text-2xl font-bold tabular-nums text-slate-900 dark:text-slate-100">
            {totalSeatsFilled}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs text-slate-500 dark:text-slate-400">Chevauchements</p>
          <p
            className={`mt-1.5 font-display text-2xl font-bold tabular-nums flex items-center gap-2 ${
              existingConflictIds.size === 0
                ? 'text-petrol-800 dark:text-apricot-400'
                : 'text-red-600 dark:text-red-400'
            }`}
          >
            {existingConflictIds.size}
            {existingConflictIds.size === 0 ? (
              <CheckCircle2 className="h-5 w-5" />
            ) : (
              <AlertTriangle className="h-5 w-5" />
            )}
          </p>
        </div>
      </div>

      {/* View Mode Switcher: Horizontal Weekly Timetable vs List */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 rounded-2xl border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-slate-900">
          <button
            type="button"
            onClick={() => setViewMode('grille')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition cursor-pointer whitespace-nowrap ${
              viewMode === 'grille'
                ? 'bg-petrol-800 text-white shadow-xs dark:bg-apricot-500 dark:text-petrol-950'
                : 'text-slate-600 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800'
            }`}
          >
            <LayoutGrid className="h-3.5 w-3.5 shrink-0" />
            <span>Grille semaine</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('liste')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition cursor-pointer whitespace-nowrap ${
              viewMode === 'liste'
                ? 'bg-petrol-800 text-white shadow-xs dark:bg-apricot-500 dark:text-petrol-950'
                : 'text-slate-600 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800'
            }`}
          >
            <List className="h-3.5 w-3.5 shrink-0" />
            <span>Liste</span>
          </button>
        </div>

        {viewMode === 'liste' && (
          <div className="flex items-center gap-1 rounded-xl border border-slate-200 bg-white p-1 w-fit dark:border-slate-800 dark:bg-slate-900">
            <button
              type="button"
              onClick={() => setGroupBy('jour')}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium cursor-pointer ${
                groupBy === 'jour'
                  ? 'bg-slate-900 text-white dark:bg-petrol-600'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Par jour
            </button>
            <button
              type="button"
              onClick={() => setGroupBy('salle')}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium cursor-pointer ${
                groupBy === 'salle'
                  ? 'bg-slate-900 text-white dark:bg-petrol-600'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Par salle
            </button>
          </div>
        )}
      </div>

      {viewMode === 'grille' ? (
        <WeeklyClubTimetable
          allEvents={db.events}
          scopedEvents={roleScopedEvents}
          coaches={coaches}
          holidays={db.holidays || []}
          activeClub={scopeRole === 'club' ? activeClub : undefined}
          conflictIds={existingConflictIds}
          canEdit
          onCreateAtSlot={(slotDate, slotStart) => openCreateModal(slotDate, slotStart)}
          onEditEvent={openEditModal}
          onMoveEvent={handleMoveEvent}
          onSwapEvents={handleSwapFallback}
          onDeleteEvent={onDeleteEvent}
        />
      ) : (
        <>
          {/* Animated Horizontal Pill Calendar with Algerian Holiday markers */}
          <div className="space-y-4">
            <HorizontalPillCalendar
              selectedDate={selectedDay}
              onSelectDate={setSelectedDay}
              events={roleScopedEvents}
              holidays={db.holidays}
              clubId={scopeRole === 'club' ? activeClub?.id : undefined}
              includeAllOption
            />

            {selectedHoliday && (
              <div className="rounded-3xl border border-amber-300 bg-amber-50/90 p-4 dark:border-amber-600/60 dark:bg-amber-950/35 flex items-start gap-2.5 text-xs text-amber-900 dark:text-amber-100">
                <Flag className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold">
                    {selectedHoliday.title} · {selectedHoliday.scope === 'national' ? 'Jour férié Algérie' : 'Fermeture club'}
                  </p>
                  {activeClub && (
                    <p className="mt-0.5">
                      {activeClub.name} : {getClubHolidayStatus(activeClub, selectedHoliday).label}
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Organized Groups */}
          {grouped.length === 0 ? (
            <EmptyState
              icon={CalendarClock}
              title="Aucun créneau planifié"
              description="Ajoutez un horaire pour commencer à organiser cette journée sans chevauchement."
              actionLabel="Créer un créneau"
              onAction={() => openCreateModal(selectedDay)}
            />
          ) : (
            <div className="space-y-5">
              {grouped.map(([groupKey, items]) => (
                <section
                  key={groupKey}
                  className="rounded-2xl border border-slate-200 bg-white overflow-hidden dark:border-slate-800 dark:bg-slate-900"
                >
                  <div className="px-5 py-3.5 border-b border-slate-100 bg-slate-50/70 dark:border-slate-800 dark:bg-slate-800/40 flex items-center justify-between">
                    <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {groupBy === 'jour' ? formatDateShort(groupKey) : groupKey}
                    </h2>
                    <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                      {items.length} créneau{items.length > 1 ? 'x' : ''}
                    </span>
                  </div>

                  <div className="divide-y divide-slate-100 dark:divide-slate-800">
                    {items.map((ev) => {
                      const hasClash = existingConflictIds.has(ev.id);
                      const theme = getDisciplineColor(ev.discipline);
                      const coachObj = coachByName.get(ev.coach.toLowerCase());
                      return (
                        <motion.div
                          key={ev.id}
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          transition={{ duration: 0.2, ease: EASE_SMOOTH }}
                          style={theme.borderLeftStyle}
                          className="border-l-4 px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/70 dark:hover:bg-slate-800/35 transition-colors"
                        >
                          <div className="flex items-start gap-3.5 min-w-0">
                            <img
                              referrerPolicy="no-referrer"
                              src={getCoachAvatar(coachObj)}
                              alt={ev.coach}
                              className="h-10 w-10 rounded-full object-cover ring-2 ring-white shadow-xs dark:ring-slate-800 shrink-0 bg-white mt-0.5"
                            />
                            <div className="w-20 shrink-0">
                              <p className="font-mono text-sm font-semibold tabular-nums text-petrol-800 dark:text-apricot-400">
                                {ev.startTime}
                              </p>
                              <p className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                                → {ev.endTime}
                              </p>
                            </div>
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                                <span
                                  className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${theme.badgeClass}`}
                                >
                                  <span className={`h-1.5 w-1.5 rounded-full ${theme.dotClass}`} />
                                  {ev.discipline}
                                </span>
                                <span>{ev.kind === 'tournoi' ? 'Tournoi' : ev.kind === 'libre' ? 'Libre' : 'Cours'}</span>
                                <span aria-hidden="true">·</span>
                                <span>{(clubMap[ev.clubId] || '').replace('PulseClub ', '')}</span>
                                {hasClash && (
                                  <>
                                    <span aria-hidden="true">·</span>
                                    <span className="font-medium text-red-600 dark:text-red-400 inline-flex items-center gap-1">
                                      <AlertTriangle className="h-3 w-3" />
                                      Conflit
                                    </span>
                                  </>
                                )}
                              </div>
                              <h3 className="mt-1 font-semibold text-sm text-slate-900 dark:text-slate-100 truncate">
                                {ev.title}
                              </h3>
                              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                                {groupBy === 'salle' ? `${formatDateShort(ev.date)} · ` : ''}
                                {ev.room} · Coach {ev.coach} · {ev.registeredMemberIds.length}/{ev.capacity} inscrits
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                            <button
                              type="button"
                              onClick={() => openEditModal(ev)}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                              <span>Modifier</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setViewMode('grille')}
                              title="Permuter dans la grille semaine"
                              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
                            >
                              <ArrowLeftRight className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onDeleteEvent(ev.id)}
                              aria-label={`Supprimer ${ev.title}`}
                              className="rounded-lg border border-slate-200 p-1.5 text-slate-500 hover:border-red-200 hover:text-red-600 dark:border-slate-700 dark:hover:text-red-400 cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </motion.div>
                      );
                    })}
                  </div>
                </section>
              ))}
            </div>
          )}
        </>
      )}

      {/* Coaches Overview Strip inside Club & Admin roles */}
      {scopeRole !== 'coach' && (
        <section className="space-y-3">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
            Charge horaire des coachs
          </h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {coaches
              .filter((c) => scopeRole === 'admin' || !activeClub || c.primaryClubId === activeClub.id)
              .map((c) => {
                const coachEvents = db.events.filter(
                  (e) => e.coach.toLowerCase() === c.name.toLowerCase()
                );
                const hrs =
                  Math.round(
                    coachEvents.reduce(
                      (s, e) => s + computeEventHours(e.startTime, e.endTime),
                      0
                    ) * 10
                  ) / 10;
                const pct = Math.min(100, Math.round((hrs / Math.max(1, c.weeklyHoursTarget)) * 100));
                return (
                  <div
                    key={c.id}
                    className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-medium text-sm text-slate-900 dark:text-slate-100">
                          {c.name}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {c.specialties.join(' · ')}
                        </p>
                      </div>
                      <span className="font-mono text-xs tabular-nums text-petrol-800 dark:text-apricot-400">
                        {hrs}h / {c.weeklyHoursTarget}h
                      </span>
                    </div>
                    <div className="mt-3 h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-petrol-800 transition-all duration-300"
                        style={{ width: `${Math.max(5, pct)}%` }}
                      />
                    </div>
                    <p className="mt-2 flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                      <Users className="h-3.5 w-3.5" />
                      <span>{coachEvents.length} créneau(x) attribué(s)</span>
                    </p>
                  </div>
                );
              })}
          </div>
        </section>
      )}

      {/* Create / Reschedule Modal with Live Overlap Checker */}
      <Modal
        open={modalOpen}
        onClose={() => {
          setGalleryUploading(false);
          setModalOpen(false);
        }}
        title={editingId ? 'Modifier ou déplacer le créneau' : 'Créer un nouvel horaire'}
        subtitle="Vérification en temps réel des disponibilités salle et coach (multi-clubs)"
        maxWidth="max-w-xl"
      >
        <form onSubmit={handleSubmit} className="w-full min-w-0 space-y-4">
          {submitError && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-900/60 dark:bg-red-950/60 dark:text-red-200">
              {submitError}
            </div>
          )}

          {/* Live Conflict Banner */}
          {!timeValidation.ok ? (
            <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200 flex items-center gap-2">
              <Clock className="h-4 w-4 shrink-0" />
              <span>{timeValidation.error}</span>
            </div>
          ) : liveConflicts.length > 0 ? (
            <div className="rounded-xl border border-red-200 bg-red-50/90 p-4 space-y-3 dark:border-red-900/60 dark:bg-red-950/45">
              <div className="flex items-start gap-2 text-sm text-red-800 dark:text-red-200">
                <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-red-600 dark:text-red-400" />
                <div className="space-y-1">
                  <p className="font-semibold">Chevauchement détecté — modification bloquée</p>
                  {liveConflicts.map((c, idx) => (
                    <p key={idx} className="text-xs">
                      {c.message}
                    </p>
                  ))}
                </div>
              </div>
              {freeSuggestions.length > 0 && (
                <div className="pt-2 border-t border-red-200/70 dark:border-red-900/50">
                  <p className="text-xs font-medium text-red-900 dark:text-red-200 mb-2">
                    Créneaux libres suggérés le {formatDateShort(date)} :
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {freeSuggestions.map((slot) => (
                      <button
                        key={`${slot.startTime}-${slot.endTime}`}
                        type="button"
                        onClick={() => {
                          setStartTime(slot.startTime);
                          setEndTime(slot.endTime);
                          setSubmitError('');
                        }}
                        className="rounded-lg border border-petrol-800 bg-white px-3 py-1.5 font-mono text-xs font-medium text-petrol-800 hover:bg-petrol-50 dark:bg-slate-900 dark:text-apricot-300 cursor-pointer"
                      >
                        {slot.startTime} – {slot.endTime}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="rounded-xl border border-petrol-100 bg-petrol-50/70 px-4 py-2.5 text-xs text-petrol-900 dark:border-petrol-700/60 dark:bg-petrol-900/35 dark:text-apricot-200 flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>Créneau disponible — aucun conflit salle ni coach détecté.</span>
            </div>
          )}

          <div>
            <label htmlFor="org-title" className="field-label">
              Titre du créneau *
            </label>
            <input
              id="org-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ex: CrossFit Endurance"
              className="field-input"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 min-w-0">
            {scopeRole !== 'club' && (
              <div className="min-w-0">
                <label htmlFor="org-club" className="field-label">
                  Club
                </label>
                <select
                  id="org-club"
                  value={clubId}
                  onChange={(e) => {
                    const nextClub = e.target.value;
                    setClubId(nextClub);
                    setRoom(
                      db.settings.customRoomsByClub?.[nextClub]?.[0] ||
                        DEFAULT_ROOMS_BY_CLUB[nextClub]?.[0] ||
                        'Studio Principal'
                    );
                  }}
                  className="field-select w-full min-w-0"
                >
                  {db.clubs.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="min-w-0">
              <div className="flex items-center justify-between gap-2 mb-1">
                <label htmlFor="org-coach" className="field-label mb-0">
                  Coach assigné
                </label>
                {scopeRole !== 'coach' && (
                  <button
                    type="button"
                    onClick={() => {
                      setAddingField((cur) => (cur === 'coach' ? null : 'coach'));
                      setNewFieldValue('');
                    }}
                    className="text-[11px] font-bold text-apricot-600 hover:underline cursor-pointer"
                  >
                    + Nouveau coach
                  </button>
                )}
              </div>
              <select
                id="org-coach"
                value={coachName}
                disabled={scopeRole === 'coach'}
                onChange={(e) => setCoachName(e.target.value)}
                className="field-select"
              >
                {coaches.map((c) => (
                  <option key={c.id} value={c.name}>
                    {c.name} ({c.worksOnHolidays ? 'Travaille fériés' : 'Repos fériés'})
                  </option>
                ))}
                {coachName && !coaches.some((c) => c.name === coachName) && (
                  <option value={coachName}>{coachName}</option>
                )}
              </select>
              {addingField === 'coach' && (
                <div className="mt-1.5 flex gap-1.5">
                  <input
                    type="text"
                    value={newFieldValue}
                    onChange={(e) => setNewFieldValue(e.target.value)}
                    placeholder="Nom du nouveau coach…"
                    className="field-input py-1.5 text-xs"
                  />
                  <button
                    type="button"
                    onClick={commitInlineNew}
                    className="shrink-0 rounded-xl bg-petrol-800 px-3 text-xs font-bold text-white cursor-pointer"
                  >
                    Ajouter
                  </button>
                </div>
              )}
            </div>

            <div className="min-w-0">
              <div className="flex items-center justify-between gap-2 mb-1">
                <label htmlFor="org-room" className="field-label mb-0">
                  Salle / Terrain
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setAddingField((cur) => (cur === 'room' ? null : 'room'));
                    setNewFieldValue('');
                  }}
                  className="text-[11px] font-bold text-apricot-600 hover:underline cursor-pointer"
                >
                  + Nouvelle salle
                </button>
              </div>
              <select
                id="org-room"
                value={uniqueRooms.includes(room) ? room : uniqueRooms[0] || room}
                onChange={(e) => setRoom(e.target.value)}
                className="field-select"
              >
                {uniqueRooms.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
              {addingField === 'room' && (
                <div className="mt-1.5 flex gap-1.5">
                  <input
                    type="text"
                    value={newFieldValue}
                    onChange={(e) => setNewFieldValue(e.target.value)}
                    placeholder="Ex: Salle Pilates, Court 3…"
                    className="field-input py-1.5 text-xs"
                  />
                  <button
                    type="button"
                    onClick={commitInlineNew}
                    className="shrink-0 rounded-xl bg-petrol-800 px-3 text-xs font-bold text-white cursor-pointer"
                  >
                    Ajouter
                  </button>
                </div>
              )}
            </div>

            <div className={`min-w-0 ${scopeRole === 'club' ? 'sm:col-span-2' : ''}`}>
              <div className="flex items-center justify-between gap-2 mb-1">
                <label htmlFor="org-disc" className="field-label mb-0">
                  Discipline
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setAddingField((cur) => (cur === 'discipline' ? null : 'discipline'));
                    setNewFieldValue('');
                  }}
                  className="text-[11px] font-bold text-apricot-600 hover:underline cursor-pointer"
                >
                  + Nouvelle discipline
                </button>
              </div>
              <select
                id="org-disc"
                value={discipline}
                onChange={(e) => setDiscipline(e.target.value as Discipline)}
                className="field-select"
              >
                {!discipline && <option value="">Choisir une discipline…</option>}
                {availableDisciplines.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
              {addingField === 'discipline' && (
                <div className="mt-1.5 flex gap-1.5">
                  <input
                    type="text"
                    value={newFieldValue}
                    onChange={(e) => setNewFieldValue(e.target.value)}
                    placeholder="Ex: Hyrox, Calisthénie…"
                    className="field-input py-1.5 text-xs"
                  />
                  <button
                    type="button"
                    onClick={commitInlineNew}
                    className="shrink-0 rounded-xl bg-petrol-800 px-3 text-xs font-bold text-white cursor-pointer"
                  >
                    Ajouter
                  </button>
                </div>
              )}
            </div>
          </div>

          <DatePickerField
            id="org-date"
            label="Date du créneau"
            value={date}
            onChange={setDate}
          />

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <TimeSlotField
              id="org-start"
              label="Heure de début"
              value={startTime}
              onChange={handleStartTimeChange}
              showQuickChips
              allowMidnight24={false}
            />
            <TimeSlotField
              id="org-end"
              label="Heure de fin"
              value={endTime}
              onChange={setEndTime}
              allowMidnight24
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 min-w-0">
            <div className="min-w-0">
              <div className="flex items-center justify-between gap-2 mb-1">
                <label htmlFor="org-kind" className="field-label mb-0">
                  Type
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setAddingField((cur) => (cur === 'kind' ? null : 'kind'));
                    setNewFieldValue('');
                  }}
                  className="text-[11px] font-bold text-apricot-600 hover:underline cursor-pointer"
                >
                  + Nouveau
                </button>
              </div>
              <select
                id="org-kind"
                value={kind}
                onChange={(e) => setKind(e.target.value as SessionKind)}
                className="field-select"
              >
                {availableKinds.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
              {addingField === 'kind' && (
                <div className="mt-1.5 flex gap-1.5">
                  <input
                    type="text"
                    value={newFieldValue}
                    onChange={(e) => setNewFieldValue(e.target.value)}
                    placeholder="Ex: Stage, Atelier…"
                    className="field-input py-1.5 text-xs"
                  />
                  <button
                    type="button"
                    onClick={commitInlineNew}
                    className="shrink-0 rounded-xl bg-petrol-800 px-2.5 text-xs font-bold text-white cursor-pointer"
                  >
                    OK
                  </button>
                </div>
              )}
            </div>
            <div>
              <label htmlFor="org-cap" className="field-label">
                Places max
              </label>
              <input
                id="org-cap"
                type="number"
                min={2}
                value={capacity}
                onChange={(e) => setCapacity(Number(e.target.value) || 10)}
                className="field-input font-mono tabular-nums"
              />
            </div>
            <div>
              <label htmlFor="org-price" className="field-label">
                Tarif extra ({db.settings.currency})
              </label>
              <input
                id="org-price"
                type="number"
                min={0}
                step={50}
                value={extraPrice}
                onChange={(e) => setExtraPrice(Number(e.target.value) || 0)}
                className="field-input font-mono tabular-nums"
              />
            </div>
          </div>

          <MediaGalleryPicker
            label="Images dédiées (carrousel auto)"
            helperText="Ces photos défilent automatiquement chez les autres utilisateurs sur la carte de ce créneau."
            images={imageUrls}
            onChange={setImageUrls}
            folder="clubs"
            ownerId={clubId || 'schedule'}
            onUploadingChange={setGalleryUploading}
          />

          <div className="flex flex-col-reverse sm:flex-row justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="min-h-[46px] rounded-xl border border-slate-300 px-5 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 cursor-pointer"
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={!timeValidation.ok || liveConflicts.length > 0 || galleryUploading}
              className="btn-ghibli min-h-[46px] rounded-xl bg-petrol-800 px-6 text-sm font-semibold text-white hover:bg-petrol-700 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              {editingId ? 'Enregistrer le changement' : 'Publier l’horaire'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
