import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  Clock,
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
import { ALL_DISCIPLINES, DEFAULT_COACHES } from '../../data/seedData';
import {
  addDays,
  computeEventHours,
  detectScheduleConflicts,
  formatDateShort,
  suggestFreeSlots,
  validateTimeRange,
} from '../../utils/logic';
import { EASE_SMOOTH, EmptyState, Modal } from '../shared/UiPrimitives';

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
  scopedCoachId,
  onChangeScopedClub,
  onChangeScopedCoach,
  onSaveEvent,
  onDeleteEvent,
}: {
  db: PulseClubDatabase;
  scopeRole: 'admin' | 'club' | 'coach';
  scopedClubId?: string;
  scopedCoachId?: string;
  onChangeScopedClub?: (clubId: string) => void;
  onChangeScopedCoach?: (coachId: string) => void;
  onSaveEvent: (payload: SaveEventPayload) => { ok: boolean; error?: string };
  onDeleteEvent: (eventId: string) => void;
}) {
  const coaches: CoachProfile[] =
    Array.isArray(db.coaches) && db.coaches.length > 0 ? db.coaches : DEFAULT_COACHES;

  const activeClub = db.clubs.find((c) => c.id === scopedClubId) || db.clubs[0];
  const activeCoach = coaches.find((c) => c.id === scopedCoachId) || coaches[0];

  const today = new Date().toISOString().slice(0, 10);
  const days = useMemo(() => Array.from({ length: 7 }, (_, i) => addDays(today, i)), [today]);

  const [selectedDay, setSelectedDay] = useState<string>('all');
  const [groupBy, setGroupBy] = useState<'jour' | 'salle'>('jour');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | undefined>(undefined);

  // Form fields
  const [title, setTitle] = useState('');
  const [clubId, setClubId] = useState(activeClub?.id || db.clubs[0]?.id || '');
  const [discipline, setDiscipline] = useState<Discipline>('CrossFit');
  const [kind, setKind] = useState<SessionKind>('cours');
  const [coachName, setCoachName] = useState(activeCoach?.name || coaches[0]?.name || '');
  const [room, setRoom] = useState(
    DEFAULT_ROOMS_BY_CLUB[activeClub?.id || 'club-centre']?.[0] || 'Studio Principal'
  );
  const [date, setDate] = useState(today);
  const [startTime, setStartTime] = useState('10:00');
  const [endTime, setEndTime] = useState('11:00');
  const [capacity, setCapacity] = useState(14);
  const [extraPrice, setExtraPrice] = useState(18);
  const [level, setLevel] = useState<ScheduleEvent['level']>('Tous niveaux');
  const [submitError, setSubmitError] = useState('');

  const clubMap = useMemo(
    () => Object.fromEntries(db.clubs.map((c) => [c.id, c.name])),
    [db.clubs]
  );

  // Visible events scoped strictly by role
  const visibleEvents = useMemo(() => {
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
        if (selectedDay !== 'all' && ev.date !== selectedDay) return false;
        return true;
      })
      .sort((a, b) => `${a.date} ${a.startTime}`.localeCompare(`${b.date} ${b.startTime}`));
  }, [db.events, scopeRole, activeClub, activeCoach, selectedDay]);

  const totalHours = useMemo(
    () =>
      Math.round(
        visibleEvents.reduce((sum, ev) => sum + computeEventHours(ev.startTime, ev.endTime), 0) * 10
      ) / 10,
    [visibleEvents]
  );

  const uniqueRooms = useMemo(() => {
    const known = new Set<string>(DEFAULT_ROOMS_BY_CLUB[clubId] || []);
    db.events.filter((e) => e.clubId === clubId).forEach((e) => known.add(e.room));
    return Array.from(known);
  }, [db.events, clubId]);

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

  const openCreateModal = (presetDate?: string) => {
    const defaultClub = scopeRole === 'club' && activeClub ? activeClub.id : activeCoach?.primaryClubId || db.clubs[0]?.id || '';
    const defaultCoach = scopeRole === 'coach' && activeCoach ? activeCoach.name : coaches[0]?.name || 'Claire Moreau';
    const defaultDisc =
      scopeRole === 'coach' && activeCoach?.specialties[0]
        ? activeCoach.specialties[0]
        : 'CrossFit';
    setEditingId(undefined);
    setTitle('');
    setClubId(defaultClub);
    setCoachName(defaultCoach);
    setDiscipline(defaultDisc);
    setKind('cours');
    setRoom(DEFAULT_ROOMS_BY_CLUB[defaultClub]?.[0] || 'Studio Principal');
    setDate(presetDate && presetDate !== 'all' ? presetDate : today);
    setStartTime('10:00');
    setEndTime('11:00');
    setCapacity(14);
    setExtraPrice(18);
    setLevel('Tous niveaux');
    setSubmitError('');
    setModalOpen(true);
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
    setSubmitError('');
    setModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError('');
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
    const res = onSaveEvent({
      id: editingId,
      title: title.trim(),
      clubId,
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

  const formatDayChip = (iso: string) => {
    const d = new Date(`${iso}T12:00:00`);
    const weekday = new Intl.DateTimeFormat('fr-FR', { weekday: 'short' }).format(d).replace('.', '');
    return { weekday, num: d.getDate() };
  };

  const totalSeatsFilled = visibleEvents.reduce((s, e) => s + e.registeredMemberIds.length, 0);

  return (
    <div className="space-y-6">
      {/* Header scoped by Role */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-xs font-medium text-teal-700 dark:text-teal-400">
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

        <div className="flex flex-wrap items-center gap-2.5">
          {scopeRole === 'club' && onChangeScopedClub && (
            <select
              value={activeClub?.id || ''}
              onChange={(e) => onChangeScopedClub(e.target.value)}
              aria-label="Choisir le club à gérer"
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            >
              {db.clubs.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          )}

          {scopeRole === 'coach' && onChangeScopedCoach && (
            <select
              value={activeCoach?.id || ''}
              onChange={(e) => onChangeScopedCoach(e.target.value)}
              aria-label="Choisir le profil coach"
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            >
              {coaches.map((c) => (
                <option key={c.id} value={c.id}>
                  Coach : {c.name}
                </option>
              ))}
            </select>
          )}

          <button
            type="button"
            onClick={() => openCreateModal(selectedDay)}
            className="inline-flex items-center gap-2 rounded-lg bg-teal-600 px-4 py-2 text-sm font-medium text-white hover:bg-teal-700 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Plus className="h-4 w-4" />
            <span>Nouveau créneau</span>
          </button>
        </div>
      </div>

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
                ? 'text-teal-700 dark:text-teal-400'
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

      {/* Day & Group Toolbar */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setSelectedDay('all')}
            className={`shrink-0 rounded-xl border px-3.5 py-2 text-xs font-medium transition-colors cursor-pointer ${
              selectedDay === 'all'
                ? 'border-slate-900 bg-slate-900 text-white dark:border-teal-600 dark:bg-teal-600'
                : 'border-slate-200 bg-white text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300'
            }`}
          >
            7 jours
          </button>
          {days.map((iso, idx) => {
            const chip = formatDayChip(iso);
            const active = selectedDay === iso;
            return (
              <button
                key={iso}
                type="button"
                onClick={() => setSelectedDay(iso)}
                className={`shrink-0 flex flex-col items-center rounded-xl border px-3 py-1.5 min-w-[60px] transition-colors cursor-pointer ${
                  active
                    ? 'border-teal-600 bg-teal-600 text-white'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300'
                }`}
              >
                <span className="text-[11px] opacity-80">{idx === 0 ? 'Auj.' : chip.weekday}</span>
                <span className="font-display text-sm font-bold tabular-nums">{chip.num}</span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-1 rounded-xl border border-slate-200 bg-white p-1 w-fit dark:border-slate-800 dark:bg-slate-900">
          <button
            type="button"
            onClick={() => setGroupBy('jour')}
            className={`rounded-lg px-3 py-1.5 text-xs font-medium cursor-pointer ${
              groupBy === 'jour'
                ? 'bg-slate-900 text-white dark:bg-teal-600'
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
                ? 'bg-slate-900 text-white dark:bg-teal-600'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            Par salle
          </button>
        </div>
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
                  return (
                    <motion.div
                      key={ev.id}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ duration: 0.2, ease: EASE_SMOOTH }}
                      className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/70 dark:hover:bg-slate-800/35 transition-colors"
                    >
                      <div className="flex items-start gap-4 min-w-0">
                        <div className="w-24 shrink-0">
                          <p className="font-mono text-sm font-semibold tabular-nums text-teal-700 dark:text-teal-400">
                            {ev.startTime}
                          </p>
                          <p className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                            → {ev.endTime}
                          </p>
                        </div>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                            <span>{ev.discipline}</span>
                            <span aria-hidden="true">·</span>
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
                          <h3 className="mt-0.5 font-medium text-sm text-slate-900 dark:text-slate-100 truncate">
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
                          <span>Modifier / Déplacer</span>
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
                      <span className="font-mono text-xs tabular-nums text-teal-700 dark:text-teal-400">
                        {hrs}h / {c.weeklyHoursTarget}h
                      </span>
                    </div>
                    <div className="mt-3 h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-teal-600 transition-all duration-300"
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
        onClose={() => setModalOpen(false)}
        title={editingId ? 'Modifier ou déplacer le créneau' : 'Créer un nouvel horaire'}
        subtitle="Vérification en temps réel des disponibilités salle et coach (multi-clubs)"
        maxWidth="max-w-xl"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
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
                        className="rounded-lg border border-teal-600 bg-white px-3 py-1.5 font-mono text-xs font-medium text-teal-700 hover:bg-teal-50 dark:bg-slate-900 dark:text-teal-300 cursor-pointer"
                      >
                        {slot.startTime} – {slot.endTime}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="rounded-xl border border-teal-200 bg-teal-50/70 px-4 py-2.5 text-xs text-teal-800 dark:border-teal-900/60 dark:bg-teal-950/35 dark:text-teal-200 flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>Créneau disponible — aucun conflit salle ni coach détecté.</span>
            </div>
          )}

          <div>
            <label htmlFor="org-title" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Titre du créneau *
            </label>
            <input
              id="org-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ex: CrossFit Endurance"
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="org-club" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Club
              </label>
              <select
                id="org-club"
                value={clubId}
                disabled={scopeRole === 'club'}
                onChange={(e) => {
                  const nextClub = e.target.value;
                  setClubId(nextClub);
                  setRoom(DEFAULT_ROOMS_BY_CLUB[nextClub]?.[0] || 'Studio Principal');
                }}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm disabled:opacity-65 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                {db.clubs.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="org-coach" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Coach assigné
              </label>
              <select
                id="org-coach"
                value={coachName}
                disabled={scopeRole === 'coach'}
                onChange={(e) => setCoachName(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm disabled:opacity-65 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                {coaches.map((c) => (
                  <option key={c.id} value={c.name}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="org-room" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Salle / Terrain
              </label>
              <select
                id="org-room"
                value={uniqueRooms.includes(room) ? room : uniqueRooms[0] || room}
                onChange={(e) => setRoom(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                {uniqueRooms.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="org-disc" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Discipline
              </label>
              <select
                id="org-disc"
                value={discipline}
                onChange={(e) => setDiscipline(e.target.value as Discipline)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                {ALL_DISCIPLINES.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label htmlFor="org-date" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Date
              </label>
              <input
                id="org-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-sm font-mono dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>
            <div>
              <label htmlFor="org-start" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Début
              </label>
              <input
                id="org-start"
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-sm font-mono dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>
            <div>
              <label htmlFor="org-end" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Fin
              </label>
              <input
                id="org-end"
                type="time"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-sm font-mono dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label htmlFor="org-kind" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Type
              </label>
              <select
                id="org-kind"
                value={kind}
                onChange={(e) => setKind(e.target.value as SessionKind)}
                className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                <option value="cours">Cours</option>
                <option value="libre">Libre</option>
                <option value="tournoi">Tournoi</option>
              </select>
            </div>
            <div>
              <label htmlFor="org-cap" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Places
              </label>
              <input
                id="org-cap"
                type="number"
                min={2}
                value={capacity}
                onChange={(e) => setCapacity(Number(e.target.value) || 10)}
                className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-sm font-mono dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>
            <div>
              <label htmlFor="org-price" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Tarif extra
              </label>
              <input
                id="org-price"
                type="number"
                min={0}
                value={extraPrice}
                onChange={(e) => setExtraPrice(Number(e.target.value) || 0)}
                className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-sm font-mono dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 dark:border-slate-700 dark:text-slate-300 cursor-pointer"
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={!timeValidation.ok || liveConflicts.length > 0}
              className="rounded-lg bg-teal-600 px-5 py-2 text-sm font-medium text-white hover:bg-teal-700 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              {editingId ? 'Enregistrer le changement' : 'Publier l’horaire'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
