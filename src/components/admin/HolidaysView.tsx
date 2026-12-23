import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Building2,
  CheckCircle2,
  Flag,
  Plus,
  Trash2,
  Users,
  XCircle,
} from 'lucide-react';
import type {
  AppRole,
  Holiday,
  PulseClubDatabase,
} from '../../types/pulseclub';
import { addDays, formatDateShort } from '../../utils/logic';
import { getCoachClubIds, isCoachInClub } from '../../utils/affiliations';
import {
  getClubHolidayStatus,
  getCoachHolidayStatus,
  getHolidayForDate,
} from '../../utils/holidays';
import { EASE_SMOOTH, Modal } from '../shared/UiPrimitives';
import { DatePickerField } from '../shared/FormWidgets';
import { MonthlyScheduleCalendar } from '../shared/MonthlyScheduleCalendar';
import { THEME_ASSETS } from '../../data/themeAssets';

interface HolidaysViewProps {
  db: PulseClubDatabase;
  role: AppRole;
  activeClubId?: string;
  onAddHoliday: (holiday: Omit<Holiday, 'id'>) => void;
  onDeleteHoliday: (holidayId: string) => void;
  onUpdateClubHoliday: (clubId: string, worksOnHolidays: boolean, holidayHours: string) => void;
  onToggleCoachHoliday: (coachId: string, worksOnHolidays: boolean) => void;
}

export function HolidaysView({
  db,
  role,
  activeClubId,
  onAddHoliday,
  onDeleteHoliday,
  onUpdateClubHoliday,
  onToggleCoachHoliday,
}: HolidaysViewProps) {
  const todayIso = new Date().toISOString().slice(0, 10);
  const defaultFocus = db.holidays?.[0]?.date || addDays(todayIso, 4);
  const [selectedDate, setSelectedDate] = useState(defaultFocus);
  const [showAddModal, setShowAddModal] = useState(false);

  const [newTitle, setNewTitle] = useState('');
  const [newDate, setNewDate] = useState(addDays(todayIso, 7));
  const [newScopeClubId, setNewScopeClubId] = useState(
    role === 'club' && activeClubId ? activeClubId : 'all'
  );
  const [newNotes, setNewNotes] = useState('');

  const canManage = role === 'admin' || role === 'club';
  const holidays = db.holidays || [];
  const coaches = db.coaches || [];
  const clubMap = useMemo(
    () => Object.fromEntries(db.clubs.map((c) => [c.id, c])),
    [db.clubs]
  );

  const selectedHoliday = getHolidayForDate(
    holidays,
    selectedDate,
    role === 'club' ? activeClubId : undefined
  );

  const sortedHolidays = useMemo(
    () => [...holidays].sort((a, b) => a.date.localeCompare(b.date)),
    [holidays]
  );

  const openClubsCount = db.clubs.filter((c) => c.worksOnHolidays !== false).length;
  const workingCoachesCount = coaches.filter((c) => c.worksOnHolidays).length;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newDate) return;
    const targetClubId =
      role === 'club' && activeClubId
        ? activeClubId
        : newScopeClubId === 'all'
        ? undefined
        : newScopeClubId;
    onAddHoliday({
      title: newTitle.trim(),
      date: newDate,
      scope: 'club',
      clubId: targetClubId,
      notes: newNotes.trim() || undefined,
      createdBy: role === 'club' ? clubMap[activeClubId || '']?.managerName || 'Responsable club' : 'Administrateur',
    });
    setSelectedDate(newDate);
    setNewTitle('');
    setNewNotes('');
    setShowAddModal(false);
  };

  return (
    <div className="space-y-6 pb-24 md:pb-6">
      {/* Header */}
      <div className="relative overflow-hidden rounded-3xl bg-[#1E223D] p-5 sm:p-6 text-white shadow-md">
        <img
          src={THEME_ASSETS.holiday}
          alt="Jours fériés et calendrier PulseClub"
          referrerPolicy="no-referrer"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-40"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#111324]/90 via-[#1E223D]/80 to-[#1E223D]/35" />
        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-xl">
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white">
              Jours fériés d’Algérie &amp; disponibilités
            </h1>
            <p className="mt-1 text-sm text-white/85">
              Calendrier officiel algérien, fermetures personnalisées et statut d’ouverture des clubs et coachs.
            </p>
          </div>

          {canManage && (
            <button
              type="button"
              onClick={() => {
                if (role === 'club' && activeClubId) {
                  setNewScopeClubId(activeClubId);
                }
                setShowAddModal(true);
              }}
              className="btn-ghibli inline-flex min-h-[46px] items-center justify-center gap-2 rounded-full bg-[#F54F1B] px-5 text-sm font-bold text-[#1E223D] hover:bg-[#F87447] cursor-pointer shrink-0"
            >
              <Plus className="h-4 w-4" />
              <span>Ajouter un jour férié</span>
            </button>
          )}
        </div>
      </div>

      {/* Quick overview metrics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-3xl border border-amber-200/80 bg-amber-50/70 p-5 dark:border-amber-700/50 dark:bg-amber-950/30">
          <p className="text-xs font-semibold text-amber-800 dark:text-amber-300 flex items-center gap-1.5">
            <Flag className="h-3.5 w-3.5" />
            Jours fériés enregistrés
          </p>
          <p className="mt-1.5 font-display text-3xl font-bold tabular-nums text-amber-950 dark:text-amber-100">
            {holidays.length}
          </p>
          <p className="text-xs text-amber-800/80 dark:text-amber-300/80 mt-0.5">
            {holidays.filter((h) => h.scope === 'national').length} officiels Algérie · {holidays.filter((h) => h.scope === 'club').length} ajoutés
          </p>
        </div>

        <div className="rounded-3xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
            <Building2 className="h-3.5 w-3.5 text-apricot-600" />
            Clubs ouverts les fériés
          </p>
          <p className="mt-1.5 font-display text-3xl font-bold tabular-nums text-slate-900 dark:text-slate-100">
            {openClubsCount} / {db.clubs.length}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Horaires aménagés par établissement
          </p>
        </div>

        <div className="rounded-3xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
            <Users className="h-3.5 w-3.5 text-apricot-600" />
            Coachs disponibles fériés
          </p>
          <p className="mt-1.5 font-display text-3xl font-bold tabular-nums text-slate-900 dark:text-slate-100">
            {workingCoachesCount} / {coaches.length}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Visible lors de la planification
          </p>
        </div>
      </div>

      {/* Main 2-column grid */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12 items-start">
        {/* Left: Monthly interactive calendar + coach strip */}
        <div className="xl:col-span-5 space-y-5">
          <MonthlyScheduleCalendar
            selectedDate={selectedDate}
            onSelectDate={setSelectedDate}
            events={db.events}
            holidays={holidays}
            clubs={db.clubs}
            coaches={coaches}
            clubId={role === 'club' ? activeClubId : undefined}
          />

          {/* Selected Date Status Banner */}
          <div
            className={`rounded-3xl border p-5 ${
              selectedHoliday
                ? 'border-amber-300 bg-amber-50/80 dark:border-amber-600/60 dark:bg-amber-950/35'
                : 'border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900'
            }`}
          >
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Date sélectionnée · {formatDateShort(selectedDate)}
            </p>
            {selectedHoliday ? (
              <>
                <h3 className="mt-1 font-display text-lg font-bold text-amber-950 dark:text-amber-100 flex items-center gap-2">
                  <Flag className="h-4.5 w-4.5 text-amber-600 shrink-0" />
                  {selectedHoliday.title}
                </h3>
                <p className="mt-1 text-xs text-amber-800 dark:text-amber-200">
                  {selectedHoliday.scope === 'national'
                    ? 'Jour férié national (Algérie)'
                    : selectedHoliday.clubId
                    ? `Fermeture locale · ${clubMap[selectedHoliday.clubId]?.name || ''}`
                    : 'Jour férié personnalisé (tous les clubs)'}
                  {selectedHoliday.notes ? ` · ${selectedHoliday.notes}` : ''}
                </p>
              </>
            ) : (
              <p className="mt-1 text-sm font-medium text-slate-700 dark:text-slate-200">
                Journée ordinaire — tous les clubs et coachs fonctionnent selon leurs horaires habituels.
              </p>
            )}
          </div>
        </div>

        {/* Right: Club & Coach Holiday Toggle Tables + Holiday List */}
        <div className="xl:col-span-7 space-y-6">
          {/* Clubs Holiday Availability */}
          <section className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 dark:border-slate-800 dark:bg-slate-900 space-y-4">
            <div>
              <h2 className="font-display text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100">
                Ouverture des clubs les jours fériés d’Algérie
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Définissez si chaque salle reste ouverte avec horaires réduits ou fermée.
              </p>
            </div>

            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {db.clubs.map((club) => {
                const status = getClubHolidayStatus(
                  club,
                  selectedHoliday || holidays.find((h) => h.scope === 'national')
                );
                const works = club.worksOnHolidays !== false;
                const editable = role === 'admin' || (role === 'club' && club.id === activeClubId);
                return (
                  <div
                    key={club.id}
                    className="py-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold text-sm text-slate-900 dark:text-slate-100">
                        {club.name}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 flex items-center gap-1.5">
                        {works ? (
                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                        ) : (
                          <XCircle className="h-3.5 w-3.5 text-amber-600 shrink-0" />
                        )}
                        <span>{status.label}</span>
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5">
                      {editable && works && (
                        <input
                          type="text"
                          value={club.holidayHours || '09h00 – 14h00'}
                          onChange={(e) => onUpdateClubHoliday(club.id, true, e.target.value)}
                          aria-label={`Horaires jours fériés pour ${club.name}`}
                          className="field-input w-40 min-h-[40px] py-1.5 text-xs font-mono"
                        />
                      )}
                      {editable ? (
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateClubHoliday(
                              club.id,
                              !works,
                              !works ? club.holidayHours || '09h00 – 14h00' : 'Fermé'
                            )
                          }
                          className={`min-h-[40px] rounded-full px-4 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                            works
                              ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                              : 'bg-amber-100 text-amber-900 hover:bg-amber-200 dark:bg-amber-950/60 dark:text-amber-200'
                          }`}
                        >
                          {works ? 'Ouvert fériés' : 'Fermé fériés'}
                        </button>
                      ) : (
                        <span
                          className={`text-xs font-semibold ${
                            works ? 'text-emerald-700 dark:text-emerald-400' : 'text-amber-700 dark:text-amber-400'
                          }`}
                        >
                          {works ? 'Ouvert fériés' : 'Fermé fériés'}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Coaches Holiday Availability */}
          <section className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 dark:border-slate-800 dark:bg-slate-900 space-y-4">
            <div>
              <h2 className="font-display text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100">
                Coachs qui travaillent les jours fériés
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Utilisé pour prévenir automatiquement les conflits d’horaires les jours fériés.
              </p>
            </div>

            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {coaches.map((coach) => {
                const clubIds = getCoachClubIds(coach);
                const club = clubMap[clubIds[0] || coach.primaryClubId];
                const clubNames = clubIds
                  .map((id) => clubMap[id]?.name.replace('PulseClub ', ''))
                  .filter(Boolean)
                  .join(', ');
                const state = getCoachHolidayStatus(coach, club, selectedHoliday);
                const editable = role === 'admin' || (role === 'club' && isCoachInClub(coach, activeClubId));
                return (
                  <div
                    key={coach.id}
                    className="py-3.5 flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold text-sm text-slate-900 dark:text-slate-100">
                        {coach.name}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        {clubNames || 'Indépendant'} · {coach.specialties.join(', ')} · {state.label}
                      </p>
                    </div>

                    {editable ? (
                      <button
                        type="button"
                        onClick={() => onToggleCoachHoliday(coach.id, !coach.worksOnHolidays)}
                        className={`self-start sm:self-center min-h-[40px] rounded-full px-4 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                          coach.worksOnHolidays
                            ? 'bg-slate-900 text-white hover:bg-petrol-800 dark:bg-petrol-600'
                            : 'border border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100 dark:border-amber-700 dark:bg-amber-950/40 dark:text-amber-200'
                        }`}
                      >
                        {coach.worksOnHolidays ? 'Travaille fériés' : 'Repos fériés'}
                      </button>
                    ) : (
                      <span
                        className={`text-xs font-semibold ${
                          coach.worksOnHolidays
                            ? 'text-petrol-800 dark:text-apricot-400'
                            : 'text-amber-700 dark:text-amber-400'
                        }`}
                      >
                        {coach.worksOnHolidays ? 'Travaille fériés' : 'Repos fériés'}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </section>

          {/* List of Holidays */}
          <section className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 dark:border-slate-800 dark:bg-slate-900 space-y-4">
            <h2 className="font-display text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100">
              Liste des jours fériés ({sortedHolidays.length})
            </h2>

            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {sortedHolidays.map((h) => (
                <motion.div
                  key={h.id}
                  layout
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.18, ease: EASE_SMOOTH }}
                  className="py-3.5 flex items-start justify-between gap-3"
                >
                  <button
                    type="button"
                    onClick={() => setSelectedDate(h.date)}
                    className="text-left min-w-0 flex-1 cursor-pointer group"
                  >
                    <p className="font-mono text-xs font-semibold text-amber-700 dark:text-amber-400">
                      {formatDateShort(h.date)} · {h.scope === 'national' ? 'Algérie (officiel)' : h.clubId ? clubMap[h.clubId]?.name.replace('PulseClub ', '') || 'Club' : 'Tous les clubs'}
                    </p>
                    <p className="font-semibold text-sm text-slate-900 dark:text-slate-100 group-hover:text-petrol-800 dark:group-hover:text-apricot-400 mt-0.5">
                      {h.title}
                    </p>
                    {h.notes && (
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        {h.notes}
                      </p>
                    )}
                  </button>

                  {canManage &&
                    h.scope === 'club' &&
                    (role === 'admin' || !activeClubId || h.clubId === activeClubId) && (
                    <button
                      type="button"
                      onClick={() => onDeleteHoliday(h.id)}
                      aria-label={`Supprimer ${h.title}`}
                      className="flex h-10 w-10 items-center justify-center rounded-full text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40 shrink-0 cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </motion.div>
              ))}
            </div>
          </section>
        </div>
      </div>

      {/* Add Holiday Modal */}
      <Modal
        open={showAddModal}
        onClose={() => setShowAddModal(false)}
        title="Ajouter un jour férié ou une fermeture"
        subtitle="Visible immédiatement sur le calendrier horizontal et les plannings"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="hol-title" className="field-label">
              Intitulé du jour férié *
            </label>
            <input
              id="hol-title"
              type="text"
              required
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="Ex: Fermeture exceptionnelle, Tournoi régional..."
              className="field-input"
            />
          </div>

          <DatePickerField
            id="hol-date"
            label="Date *"
            value={newDate}
            onChange={setNewDate}
          />

          <div>
            <label htmlFor="hol-scope" className="field-label">
              Clubs concernés
            </label>
            <select
              id="hol-scope"
              value={role === 'club' && activeClubId ? activeClubId : newScopeClubId}
              disabled={role === 'club' && Boolean(activeClubId)}
              onChange={(e) => setNewScopeClubId(e.target.value)}
              className="field-select disabled:opacity-75 disabled:cursor-not-allowed"
            >
              {role === 'admin' && <option value="all">Tous les clubs du réseau</option>}
              {db.clubs
                .filter((c) => role === 'admin' || c.id === activeClubId)
                .map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
            </select>
          </div>

          <div>
            <label htmlFor="hol-notes" className="field-label">
              Note ou consigne (optionnel)
            </label>
            <input
              id="hol-notes"
              type="text"
              value={newNotes}
              onChange={(e) => setNewNotes(e.target.value)}
              placeholder="Ex: Horaires réduits ou maintenance bassin"
              className="field-input"
            />
          </div>

          <div className="flex flex-col-reverse sm:flex-row justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setShowAddModal(false)}
              className="min-h-[46px] rounded-xl border border-slate-300 px-5 text-sm font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-300 cursor-pointer"
            >
              Annuler
            </button>
            <button
              type="submit"
              className="btn-ghibli min-h-[46px] rounded-xl bg-petrol-800 px-6 text-sm font-semibold text-white hover:bg-petrol-700 cursor-pointer"
            >
              Enregistrer le jour férié
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
