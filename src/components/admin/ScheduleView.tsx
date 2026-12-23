import React, { useMemo, useState } from 'react';
import { THEME_ASSETS } from '../../data/themeAssets';
import { motion } from 'framer-motion';
import { CalendarDays, Flag, Plus } from 'lucide-react';
import type {
  Discipline,
  PulseClubDatabase,
  ScheduleEvent,
  SessionKind,
} from '../../types/pulseclub';
import { CLUB_IMAGES } from '../../data/seedData';
import {
  computeEndTimeAfterStart,
  detectScheduleConflicts,
  formatCurrency,
  formatDateShort,
  validateTimeRange,
} from '../../utils/logic';
import {
  getClubHolidayStatus,
  getCoachHolidayStatus,
  getHolidayForDate,
} from '../../utils/holidays';
import { getDisciplineColor } from '../../utils/disciplineColors';
import { getCoachAvatar } from '../../utils/seasons';
import { EASE_SMOOTH, EmptyState, Modal, SafeImage } from '../shared/UiPrimitives';
import { DatePickerField, TimeSlotField } from '../shared/FormWidgets';
import { AvailableSessionsTable } from '../shared/AvailableSessionsTable';
import { HorizontalPillCalendar } from '../shared/HorizontalPillCalendar';
import { AnimatedSessionTimeline } from '../shared/AnimatedSessionTimeline';
import { MonthlyScheduleCalendar } from '../shared/MonthlyScheduleCalendar';

import { useDisciplineCatalog } from '../../hooks/useDisciplineCatalog';
import { useSyncClubId } from '../../hooks/useSyncClubId';
import { AutocompleteField } from '../shared/AutocompleteField';
import { MediaImagePicker } from '../shared/MediaImagePicker';
import { AutoImageCarousel } from '../shared/AutoImageCarousel';
export interface NewEventPayload {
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
}

export function ScheduleView({
  db,
  readOnly = false,
  scopedClubId,
  canSelectAllClubs = true,
  onCreateEvent,
  onToggleRegister,
}: {
  db: PulseClubDatabase;
  readOnly?: boolean;
  scopedClubId?: string;
  canSelectAllClubs?: boolean;
  onCreateEvent?: (payload: NewEventPayload) => { ok: boolean; error?: string };
  onToggleRegister?: (eventId: string, memberId: string) => void;
}) {
  const disciplineOptions = useDisciplineCatalog();
  const today = new Date().toISOString().slice(0, 10);

  const [selectedDay, setSelectedDay] = useState<string>('all');
  const [clubFilter, setClubFilter] = useState(scopedClubId || 'all');
  const effectiveClubFilter = scopedClubId || (canSelectAllClubs ? clubFilter : '__none__');
  const [disciplineFilter, setDisciplineFilter] = useState('all');
  const [kindFilter, setKindFilter] = useState<'all' | SessionKind>('all');
  const [displayMode, setDisplayMode] = useState<'timeline' | 'cards'>('timeline');
  const [showMonthModal, setShowMonthModal] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [manageEventId, setManageEventId] = useState<string | null>(null);
  const [selectedMemberToAdd, setSelectedMemberToAdd] = useState(db.members[0]?.id || '');

  // Create form
  const [title, setTitle] = useState('');
  const [clubId, setClubId] = useState(scopedClubId || db.clubs[0]?.id || '');
  useSyncClubId(db.clubs, clubId, setClubId, scopedClubId);
  const [discipline, setDiscipline] = useState<Discipline>('');
  const [kind, setKind] = useState<SessionKind>('cours');
  const [coach, setCoach] = useState(db.coaches?.[0]?.name || 'Amira Benali');
  const [room, setRoom] = useState('Studio Principal');
  const [date, setDate] = useState(today);
  const [startTime, setStartTime] = useState('18:00');
  const [endTime, setEndTime] = useState('19:00');
  const [capacity, setCapacity] = useState(14);
  const [extraPrice, setExtraPrice] = useState(1800);
  const [level, setLevel] = useState<ScheduleEvent['level']>('Tous niveaux');
  const [tournamentFormat, setTournamentFormat] = useState('Poules + Finale');
  const [prizePool, setPrizePool] = useState('30 000 DZD en crédits prépayés');
  const [eventImageUrl, setEventImageUrl] = useState('');
  const [eventImageUploading, setEventImageUploading] = useState(false);
  const [formError, setFormError] = useState('');

  const currency = db.settings.currency;
  const clubMap = useMemo(
    () => Object.fromEntries(db.clubs.map((c) => [c.id, c.name])),
    [db.clubs]
  );

  const filteredEvents = useMemo(() => {
    return db.events
      .filter((ev) => {
        if (selectedDay !== 'all' && ev.date !== selectedDay) return false;
        if (effectiveClubFilter !== 'all' && ev.clubId !== effectiveClubFilter) return false;
        if (disciplineFilter !== 'all' && ev.discipline !== disciplineFilter) return false;
        if (kindFilter !== 'all' && ev.kind !== kindFilter) return false;
        return true;
      })
      .sort((a, b) => `${a.date} ${a.startTime}`.localeCompare(`${b.date} ${b.startTime}`));
  }, [db.events, selectedDay, effectiveClubFilter, disciplineFilter, kindFilter]);

  const managedEvent = db.events.find((e) => e.id === manageEventId) || null;
  const selectedHoliday =
    selectedDay !== 'all'
      ? getHolidayForDate(db.holidays, selectedDay, effectiveClubFilter === 'all' ? undefined : effectiveClubFilter)
      : undefined;
  const createDateHoliday = getHolidayForDate(db.holidays, date, clubId);
  const createClub = db.clubs.find((c) => c.id === clubId);
  const createCoachProfile = (db.coaches || []).find(
    (c) => c.name.toLowerCase() === coach.trim().toLowerCase()
  );

  const liveTimeCheck = useMemo(
    () => validateTimeRange(startTime, endTime),
    [startTime, endTime]
  );

  const liveConflicts = useMemo(() => {
    if (!showCreateModal || !liveTimeCheck.ok || !room.trim() || !coach.trim()) return [];
    return detectScheduleConflicts(db.events, {
      clubId,
      room,
      coach,
      date,
      startTime,
      endTime,
    });
  }, [showCreateModal, liveTimeCheck.ok, db.events, clubId, room, coach, date, startTime, endTime]);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (readOnly || !onCreateEvent) return;
    setFormError('');
    if (!discipline) {
      setFormError('Sélectionnez une discipline active du catalogue.');
      return;
    }
    if (!title.trim() || !coach.trim()) {
      setFormError('Le titre et le coach sont obligatoires.');
      return;
    }
    if (!liveTimeCheck.ok) {
      setFormError(liveTimeCheck.error || 'Plage horaire invalide.');
      return;
    }
    if (liveConflicts.length > 0) {
      setFormError(liveConflicts[0].message);
      return;
    }
    const res = onCreateEvent({
      title: title.trim(),
      clubId,
      discipline,
      kind,
      coach: coach.trim(),
      room: room.trim() || 'Salle 1',
      date,
      startTime,
      endTime,
      capacity: Math.max(2, capacity),
      extraPrice: Math.max(0, extraPrice),
      level,
      tournamentFormat: kind === 'tournoi' ? tournamentFormat.trim() : undefined,
      prizePool: kind === 'tournoi' ? prizePool.trim() : undefined,
      imageUrl: eventImageUrl || undefined,
    });
    if (!res.ok) {
      setFormError(res.error || 'Chevauchement détecté.');
      return;
    }
    setTitle('');
    setEventImageUrl('');
    setShowCreateModal(false);
  };

  return (
    <div className="space-y-6">
      <div className="relative overflow-hidden rounded-3xl bg-[#1E223D] p-5 sm:p-6 text-white shadow-md">
        <img
          src={THEME_ASSETS.training}
          alt="Calendrier et séances PulseClub"
          referrerPolicy="no-referrer"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-35"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#111324]/92 via-[#1E223D]/82 to-[#1E223D]/40" />
        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white">
              Calendrier, emploi du temps &amp; tournois
            </h1>
            <p className="mt-1 text-sm text-white/85">
              {readOnly
                ? 'Consultez les cours, séances libres et compétitions du réseau.'
                : 'Planifiez les cours, séances libres et compétitions inter-salles.'}
            </p>
          </div>
          {!readOnly && onCreateEvent && (
            <button
              type="button"
              onClick={() => {
                setFormError('');
                setShowCreateModal(true);
              }}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#F54F1B] px-5 text-sm font-bold text-[#1E223D] hover:bg-[#F87447] transition-colors cursor-pointer shrink-0"
            >
              <Plus className="h-4 w-4" />
              <span>Créer un créneau / tournoi</span>
            </button>
          )}
        </div>
      </div>

      {/* Available Sessions & Seats Overview Table */}
      <AvailableSessionsTable
        db={db}
        mode={readOnly ? 'readonly' : 'admin'}
        onAction={(ev) => {
          if (!readOnly) setManageEventId(ev.id);
        }}
      />

      {/* Animated Horizontal Pill Calendar (Images 1, 2 & 4) */}
      <HorizontalPillCalendar
        selectedDate={selectedDay}
        onSelectDate={setSelectedDay}
        events={db.events}
        holidays={db.holidays}
        clubId={clubFilter}
        includeAllOption
        onOpenMonthPicker={() => setShowMonthModal(true)}
      />

      {/* Algerian Holiday Availability Notice when a holiday is selected */}
      {selectedHoliday && (
        <div className="rounded-3xl border border-amber-300 bg-amber-50/90 p-4 sm:p-5 dark:border-amber-600/60 dark:bg-amber-950/35 space-y-2.5">
          <div className="flex items-start gap-2.5">
            <Flag className="h-4.5 w-4.5 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-display text-sm font-bold text-amber-950 dark:text-amber-100">
                {selectedHoliday.title} · {selectedHoliday.scope === 'national' ? 'Jour férié Algérie' : 'Fermeture club'}
              </p>
              <p className="text-xs text-amber-800 dark:text-amber-200 mt-0.5">
                {db.clubs
                  .map((c) => `${c.name.replace('PulseClub ', '')}: ${getClubHolidayStatus(c, selectedHoliday).label}`)
                  .join(' · ')}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2.5 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
          {[
            { id: 'all' as const, label: 'Tout' },
            { id: 'cours' as const, label: 'Cours' },
            { id: 'libre' as const, label: 'Libre' },
            { id: 'tournoi' as const, label: 'Tournois' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setKindFilter(tab.id)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                kindFilter === tab.id
                  ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-slate-100'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {canSelectAllClubs && !scopedClubId && (
          <select
            value={clubFilter}
            onChange={(e) => setClubFilter(e.target.value)}
            aria-label="Filtrer planning par club"
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <option value="all">Tous les clubs</option>
            {db.clubs.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        )}

        <select
          value={disciplineFilter}
          onChange={(e) => setDisciplineFilter(e.target.value)}
          aria-label="Filtrer planning par discipline"
          className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
        >
          <option value="all">Toutes disciplines</option>
          {disciplineOptions.map((d) => (
            <option key={d} value={d}>
              {d}
            </option>
          ))}
        </select>

        <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1 ml-auto dark:bg-slate-800">
          <button
            type="button"
            onClick={() => setDisplayMode('timeline')}
            className={`rounded-md px-3 py-1.5 text-xs font-medium cursor-pointer ${
              displayMode === 'timeline'
                ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-slate-100'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            Timeline
          </button>
          <button
            type="button"
            onClick={() => setDisplayMode('cards')}
            className={`rounded-md px-3 py-1.5 text-xs font-medium cursor-pointer ${
              displayMode === 'cards'
                ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-slate-100'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            Cartes
          </button>
        </div>
      </div>

      {/* Events List: Timeline or Cards */}
      {filteredEvents.length === 0 ? (
        <EmptyState
          icon={CalendarDays}
          title="Aucun créneau sur cette sélection"
          description={
            readOnly
              ? 'Ajustez les filtres pour consulter d’autres séances.'
              : 'Ajustez les filtres ou planifiez un nouveau cours ou tournoi.'
          }
          actionLabel={!readOnly && onCreateEvent ? 'Planifier un créneau' : undefined}
          onAction={!readOnly && onCreateEvent ? () => setShowCreateModal(true) : undefined}
        />
      ) : displayMode === 'timeline' ? (
        <AnimatedSessionTimeline
          events={filteredEvents}
          clubs={db.clubs}
          members={db.members}
          currency={currency}
          mode={readOnly ? 'readonly' : 'admin'}
          onAction={(ev) => {
            if (!readOnly) setManageEventId(ev.id);
          }}
          onAddOpenSlot={
            !readOnly && onCreateEvent
              ? () => {
                  if (selectedDay !== 'all') setDate(selectedDay);
                  setFormError('');
                  setShowCreateModal(true);
                }
              : undefined
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 items-start">
          {filteredEvents.map((ev) => {
            const isTournament = ev.kind === 'tournoi';
            const fillPct = Math.min(100, Math.round((ev.registeredMemberIds.length / ev.capacity) * 100));
            const theme = getDisciplineColor(ev.discipline);
            const coachObj = (db.coaches || []).find(
              (c) => c.name.toLowerCase() === ev.coach.toLowerCase()
            );
            return (
              <motion.div
                key={ev.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.24, ease: EASE_SMOOTH }}
                style={theme.borderLeftStyle}
                className="overflow-hidden rounded-2xl border border-l-4 border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 flex flex-col"
              >
                {(isTournament || ev.imageUrl || (ev.imageUrls && ev.imageUrls.length > 0)) && (
                  <div className="relative h-36 w-full">
                    <AutoImageCarousel
                      images={[
                        ...(ev.imageUrls || []),
                        ev.imageUrl || (isTournament ? CLUB_IMAGES.tournament : ''),
                      ]}
                      alt={ev.title}
                      className="h-full w-full"
                      imgClassName="h-full w-full object-cover"
                    />
                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/25 to-transparent" />
                    {isTournament && (
                      <div className="bottom-2.5 left-4 right-4 flex items-center justify-between text-white text-xs absolute">
                        <span className="inline-flex items-center gap-1.5 font-medium">
                          Tournoi officiel
                        </span>
                        <span>{ev.tournamentFormat}</span>
                      </div>
                    )}
                  </div>
                )}

                <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                          <span
                            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${theme.badgeClass}`}
                          >
                            <span className={`h-1.5 w-1.5 rounded-full ${theme.dotClass}`} />
                            {ev.discipline}
                          </span>
                          <span>
                            {ev.kind === 'tournoi' ? 'Tournoi' : ev.kind === 'libre' ? 'Séance libre' : 'Cours collectif'} · {ev.level}
                          </span>
                        </div>
                        <h3 className="mt-1.5 font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                          {ev.title}
                        </h3>
                      </div>
                      <span className="font-mono text-xs font-semibold tabular-nums text-petrol-800 dark:text-apricot-400 whitespace-nowrap">
                        {ev.startTime} – {ev.endTime}
                      </span>
                    </div>

                    <div className="mt-2.5 flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
                      <img
                        referrerPolicy="no-referrer"
                        src={getCoachAvatar(coachObj)}
                        alt={ev.coach}
                        className="h-6 w-6 rounded-full object-cover ring-2 ring-white shadow-xs dark:ring-slate-800 shrink-0 bg-white"
                      />
                      <span className="truncate">
                        {formatDateShort(ev.date)} · {(clubMap[ev.clubId] || '').replace('PulseClub ', '')} · {ev.room} · Coach {ev.coach}
                      </span>
                    </div>
                    {ev.prizePool && (
                      <p className="mt-1.5 text-xs text-amber-700 dark:text-amber-400">
                        Dotation : {ev.prizePool}
                      </p>
                    )}
                  </div>

                  <div className="space-y-3">
                    <div>
                      <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 mb-1">
                        <span className="inline-flex items-center gap-1.5">
                          <span className="font-mono tabular-nums">
                            {ev.registeredMemberIds.length}/{ev.capacity} inscrits
                          </span>
                        </span>
                        <span className="font-mono tabular-nums">
                          Extra : {formatCurrency(ev.extraPrice, currency)}
                        </span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                        <div
                          className={`h-full rounded-full ${isTournament ? 'bg-amber-500' : theme.barClass}`}
                          style={{ width: `${fillPct}%` }}
                        />
                      </div>
                    </div>

                    {!readOnly && (
                      <div className="flex items-center justify-end">
                        <button
                          type="button"
                          onClick={() => setManageEventId(ev.id)}
                          className="rounded-lg border border-slate-200 px-3.5 py-1.5 text-xs font-medium text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                        >
                          Gérer les inscrits
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}

      {/* Manage Participants Modal */}
      <Modal
        open={Boolean(managedEvent)}
        onClose={() => setManageEventId(null)}
        title={managedEvent?.title || ''}
        subtitle={
          managedEvent
            ? `${formatDateShort(managedEvent.date)} · ${managedEvent.startTime} – ${managedEvent.endTime} · ${managedEvent.registeredMemberIds.length}/${managedEvent.capacity} places`
            : ''
        }
      >
        {managedEvent && (
          <div className="space-y-5">
            <div className="flex gap-2">
              <select
                value={selectedMemberToAdd}
                onChange={(e) => setSelectedMemberToAdd(e.target.value)}
                aria-label="Choisir un adhérent à inscrire"
                className="flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                {db.members.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.fullName} ({m.memberCode})
                  </option>
                ))}
              </select>
              {!readOnly && onToggleRegister && (
                <button
                  type="button"
                  onClick={() => onToggleRegister(managedEvent.id, selectedMemberToAdd)}
                  className="rounded-lg bg-petrol-800 px-4 py-2 text-sm font-medium text-white hover:bg-petrol-700 cursor-pointer whitespace-nowrap"
                >
                  {managedEvent.registeredMemberIds.includes(selectedMemberToAdd) ? 'Retirer' : 'Inscrire'}
                </button>
              )}
            </div>

            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {managedEvent.registeredMemberIds.length === 0 ? (
                <p className="py-6 text-center text-sm text-slate-500">
                  Aucun participant inscrit pour l’instant.
                </p>
              ) : (
                managedEvent.registeredMemberIds.map((mid) => {
                  const member = db.members.find((m) => m.id === mid);
                  if (!member) return null;
                  return (
                    <div key={mid} className="flex items-center justify-between py-2.5 text-sm">
                      <div>
                        <p className="font-medium text-slate-900 dark:text-slate-100">{member.fullName}</p>
                        {!readOnly && (
                          <p className="text-xs font-mono text-slate-500 dark:text-slate-400">
                            {member.memberCode} · {member.phone}
                          </p>
                        )}
                      </div>
                      {!readOnly && onToggleRegister && (
                        <button
                          type="button"
                          onClick={() => onToggleRegister(managedEvent.id, mid)}
                          className="text-xs font-medium text-red-600 hover:text-red-700 dark:text-red-400 cursor-pointer"
                        >
                          Désinscrire
                        </button>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}
      </Modal>

      {/* Create Event Modal */}
      <Modal
        open={!readOnly && showCreateModal}
        onClose={() => setShowCreateModal(false)}
        title="Planifier un créneau ou tournoi"
        subtitle="Visible immédiatement dans l’emploi du temps client"
      >
        <form onSubmit={handleCreate} className="space-y-4">
          {formError && (
            <div className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/50 dark:text-red-200">
              {formError}
            </div>
          )}
          {!formError && liveConflicts.length > 0 && (
            <div className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700 dark:border-red-900/60 dark:bg-red-950/50 dark:text-red-200">
              Chevauchement détecté : {liveConflicts[0].message}
            </div>
          )}
          <div className="grid grid-cols-3 gap-2.5">
            {(['cours', 'libre', 'tournoi'] as SessionKind[]).map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => setKind(k)}
                className={`min-h-[44px] rounded-xl border px-3 text-xs sm:text-sm font-semibold cursor-pointer ${
                  kind === k
                    ? 'border-slate-900 bg-slate-900 text-white dark:border-apricot-500 dark:bg-petrol-600'
                    : 'border-slate-200 text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300'
                }`}
              >
                {k === 'cours' ? 'Cours collectif' : k === 'libre' ? 'Séance libre' : 'Tournoi'}
              </button>
            ))}
          </div>

          <div>
            <label htmlFor="ev-title" className="field-label">
              Titre *
            </label>
            <AutocompleteField id="ev-title" type="text" value={title} onChange={setTitle} options={db.events.filter((event) => event.clubId === clubId).map((event) => event.title)} />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="ev-club" className="field-label">
                Club
              </label>
              <select
                id="ev-club"
                value={scopedClubId || clubId}
                disabled={Boolean(scopedClubId)}
                onChange={(e) => setClubId(e.target.value)}
                className="field-select disabled:opacity-70"
              >
                {db.clubs
                  .filter((c) => !scopedClubId || c.id === scopedClubId)
                  .map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
              </select>
            </div>
            <div>
              <label htmlFor="ev-disc" className="field-label">
                Discipline
              </label>
              <select
                id="ev-disc"
                value={discipline}
                onChange={(e) => setDiscipline(e.target.value as Discipline)}
                className="field-select"
              >
                {disciplineOptions.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <DatePickerField
            id="ev-date"
            label="Date de la séance"
            value={date}
            onChange={setDate}
          />

          {createDateHoliday && (
            <div className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900 dark:border-amber-600/60 dark:bg-amber-950/40 dark:text-amber-200 flex items-start gap-2">
              <Flag className="h-4 w-4 shrink-0 mt-0.5 text-amber-600" />
              <div>
                <p className="font-semibold">
                  {createDateHoliday.title} ({createDateHoliday.scope === 'national' ? 'Férié Algérie' : 'Fermeture club'})
                </p>
                {createClub && (
                  <p className="mt-0.5">
                    Club : {getClubHolidayStatus(createClub, createDateHoliday).label}
                    {createCoachProfile
                      ? ` · Coach : ${getCoachHolidayStatus(createCoachProfile, createClub, createDateHoliday).label}`
                      : ''}
                  </p>
                )}
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <TimeSlotField
              id="ev-start"
              label="Heure de début"
              value={startTime}
              onChange={(nextStart) => {
                setStartTime(nextStart);
                setEndTime(computeEndTimeAfterStart(nextStart, 60));
              }}
              showQuickChips
              allowMidnight24={false}
            />
            <TimeSlotField
              id="ev-end"
              label="Heure de fin"
              value={endTime}
              onChange={setEndTime}
              allowMidnight24
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="ev-coach" className="field-label">
                Coach / Arbitre
              </label>
              <AutocompleteField id="ev-coach" type="text" value={coach} onChange={setCoach} options={[...(db.coaches || []).filter((item) => item.primaryClubId === clubId).map((item) => item.name), ...db.events.filter((event) => event.clubId === clubId).map((event) => event.coach)]} />
            </div>
            <div>
              <label htmlFor="ev-room" className="field-label">
                Salle / Terrain
              </label>
              <AutocompleteField id="ev-room" type="text" value={room} onChange={setRoom} options={db.events.filter((event) => event.clubId === clubId).map((event) => event.room)} />
            </div>
            <div>
              <label htmlFor="ev-cap" className="field-label">
                Capacité max (places)
              </label>
              <input
                id="ev-cap"
                type="number"
                min={2}
                value={capacity}
                onChange={(e) => setCapacity(Number(e.target.value) || 10)}
                className="field-input font-mono tabular-nums"
              />
            </div>
            <div>
              <label htmlFor="ev-price" className="field-label">
                Tarif extra / entrée ({currency})
              </label>
              <input
                id="ev-price"
                type="number"
                min={0}
                step={50}
                value={extraPrice}
                onChange={(e) => setExtraPrice(Number(e.target.value) || 0)}
                className="field-input font-mono tabular-nums"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="ev-level" className="field-label">
                Niveau
              </label>
              <select
                id="ev-level"
                value={level}
                onChange={(e) => setLevel(e.target.value as ScheduleEvent['level'])}
                className="field-select"
              >
                <option value="Tous niveaux">Tous niveaux</option>
                <option value="Débutant">Débutant</option>
                <option value="Intermédiaire">Intermédiaire</option>
                <option value="Avancé">Avancé</option>
              </select>
            </div>
            {kind === 'tournoi' && (
              <div>
                <label htmlFor="ev-format" className="field-label">
                  Format tournoi
                </label>
                <input
                  id="ev-format"
                  type="text"
                  value={tournamentFormat}
                  onChange={(e) => setTournamentFormat(e.target.value)}
                  className="field-input"
                />
              </div>
            )}
          </div>

          {kind === 'tournoi' && (
            <div>
              <label htmlFor="ev-prize" className="field-label">
                Récompenses / Dotation
              </label>
              <input
                id="ev-prize"
                type="text"
                value={prizePool}
                onChange={(e) => setPrizePool(e.target.value)}
                className="field-input"
              />
            </div>
          )}

          <MediaImagePicker
            label="Visuel / flyer de la séance (optionnel)"
            helperText="Affiché sur la fiche de l’événement et le portail public."
            value={eventImageUrl}
            onChange={setEventImageUrl}
            folder="clubs"
            ownerId={clubId || 'event'}
            shape="landscape"
            uploadLabel="Importer visuel"
            onUploadingChange={setEventImageUploading}
          />

          <div className="flex flex-col-reverse sm:flex-row justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setShowCreateModal(false)}
              className="min-h-[46px] rounded-xl border border-slate-300 px-5 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 cursor-pointer"
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={!liveTimeCheck.ok || liveConflicts.length > 0 || eventImageUploading}
              className="btn-ghibli min-h-[46px] rounded-xl bg-petrol-800 px-6 text-sm font-semibold text-white hover:bg-petrol-700 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              Publier au planning
            </button>
          </div>
        </form>
      </Modal>
      {/* Monthly Holiday & Coaches Calendar Modal */}
      <Modal
        open={showMonthModal}
        onClose={() => setShowMonthModal(false)}
        title="Calendrier mensuel & jours fériés"
        subtitle="Sélectionnez une date pour filtrer le planning"
      >
        <MonthlyScheduleCalendar
          selectedDate={selectedDay === 'all' ? today : selectedDay}
          onSelectDate={(iso) => {
            setSelectedDay(iso);
            setShowMonthModal(false);
          }}
          events={db.events}
          holidays={db.holidays}
          clubs={db.clubs}
          coaches={db.coaches}
          clubId={clubFilter}
        />
      </Modal>
    </div>
  );
}
