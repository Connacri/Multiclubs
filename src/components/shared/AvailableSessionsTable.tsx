import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Search,
  Trophy,
  Users,
} from 'lucide-react';
import type {
  Discipline,
  PulseClubDatabase,
  ScheduleEvent,
} from '../../types/pulseclub';
import { findMemberEventConflicts, formatCurrency, formatDateShort } from '../../utils/logic';
import { getDisciplineColor } from '../../utils/disciplineColors';
import { getCoachAvatar } from '../../utils/seasons';
import { EASE_SMOOTH } from './UiPrimitives';

import { useDisciplineCatalog } from '../../hooks/useDisciplineCatalog';
interface AvailableSessionsTableProps {
  db: PulseClubDatabase;
  mode: 'admin' | 'client' | 'readonly';
  activeMemberId?: string;
  onAction: (event: ScheduleEvent) => void;
  title?: string;
}

export function AvailableSessionsTable({
  db,
  mode,
  activeMemberId,
  onAction,
  title = 'Tableau des séances disponibles',
}: AvailableSessionsTableProps) {
  const disciplineOptions = useDisciplineCatalog();
  const [search, setSearch] = useState('');
  const [clubFilter, setClubFilter] = useState('all');
  const [discFilter, setDiscFilter] = useState<'all' | Discipline>('all');
  const [onlyAvailable, setOnlyAvailable] = useState(false);

  const currency = db.settings.currency;
  const clubMap = useMemo(
    () => Object.fromEntries(db.clubs.map((c) => [c.id, c.name])),
    [db.clubs]
  );

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return db.events
      .map((ev) => {
        const booked = ev.registeredMemberIds.length;
        const remaining = Math.max(0, ev.capacity - booked);
        const ratio = ev.capacity > 0 ? Math.min(100, Math.round((booked / ev.capacity) * 100)) : 100;
        const isFull = remaining === 0;
        const isLow = !isFull && remaining <= Math.max(2, Math.floor(ev.capacity * 0.25));
        const isMine = activeMemberId ? ev.registeredMemberIds.includes(activeMemberId) : false;
        const conflicts =
          mode === 'client' && activeMemberId && !isMine
            ? findMemberEventConflicts(db.events, activeMemberId, ev)
            : [];
        const conflictEvent = conflicts[0];
        return { ev, booked, remaining, ratio, isFull, isLow, isMine, conflictEvent };
      })
      .filter(({ ev, isFull }) => {
        if (onlyAvailable && isFull) return false;
        if (clubFilter !== 'all' && ev.clubId !== clubFilter) return false;
        if (discFilter !== 'all' && ev.discipline !== discFilter) return false;
        if (q) {
          const clubName = (clubMap[ev.clubId] || '').toLowerCase();
          const match =
            ev.title.toLowerCase().includes(q) ||
            ev.discipline.toLowerCase().includes(q) ||
            ev.coach.toLowerCase().includes(q) ||
            ev.room.toLowerCase().includes(q) ||
            clubName.includes(q);
          if (!match) return false;
        }
        return true;
      })
      .sort((a, b) => `${a.ev.date} ${a.ev.startTime}`.localeCompare(`${b.ev.date} ${b.ev.startTime}`));
  }, [db.events, onlyAvailable, clubFilter, discFilter, search, activeMemberId, clubMap]);

  const totalSeatsLeft = rows.reduce((sum, r) => sum + r.remaining, 0);
  const fullCount = rows.filter((r) => r.isFull).length;

  return (
    <section className="rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-xs dark:border-slate-800 dark:bg-slate-900">
      {/* Header & Summary */}
      <div className="p-5 sm:p-6 border-b border-slate-100 dark:border-slate-800 space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="font-display text-lg sm:text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
              {title}
            </h2>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Places restantes en temps réel, salle, coach et tarif extra en {currency}.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4 text-sm">
            <div>
              <span className="text-xs text-slate-500 dark:text-slate-400 block">Places libres</span>
              <span className="font-display font-bold tabular-nums text-petrol-800 dark:text-apricot-400">
                {totalSeatsLeft} place{totalSeatsLeft > 1 ? 's' : ''}
              </span>
            </div>
            <div className="h-7 w-px bg-slate-200 dark:bg-slate-700 hidden sm:block" />
            <div>
              <span className="text-xs text-slate-500 dark:text-slate-400 block">Séances complètes</span>
              <span className="font-display font-bold tabular-nums text-slate-800 dark:text-slate-200">
                {fullCount} / {rows.length}
              </span>
            </div>
          </div>
        </div>

        {/* Ergonomic Filter Controls */}
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12 items-center">
          <div className="relative md:col-span-4">
            <Search className="h-4.5 w-4.5 text-slate-400 pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Rechercher séance, coach, salle..."
              aria-label="Rechercher une séance disponible"
              className="field-input pl-10"
            />
          </div>

          <div className="md:col-span-3">
            <select
              value={clubFilter}
              onChange={(e) => setClubFilter(e.target.value)}
              aria-label="Filtrer les séances par club"
              className="field-select"
            >
              <option value="all">Tous les clubs</option>
              {db.clubs.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3">
            <select
              value={discFilter}
              onChange={(e) => setDiscFilter(e.target.value as 'all' | Discipline)}
              aria-label="Filtrer les séances par discipline"
              className="field-select"
            >
              <option value="all">Toutes disciplines</option>
              {disciplineOptions.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <button
              type="button"
              onClick={() => setOnlyAvailable((v) => !v)}
              aria-pressed={onlyAvailable}
              className={`w-full min-h-[46px] rounded-xl border px-3 text-sm font-semibold transition-colors cursor-pointer ${
                onlyAvailable
                  ? 'border-petrol-800 bg-petrol-800 text-white'
                  : 'border-slate-300 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200'
              }`}
            >
              {onlyAvailable ? 'Places dispo ✓' : 'Dispo seulement'}
            </button>
          </div>
        </div>
      </div>

      {/* Desktop Data Table */}
      {rows.length === 0 ? (
        <div className="py-12 px-6 text-center text-sm text-slate-500 dark:text-slate-400">
          Aucune séance ne correspond à vos critères de recherche.
        </div>
      ) : (
        <>
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/80 text-xs font-semibold text-slate-500 dark:border-slate-800 dark:bg-slate-800/50 dark:text-slate-400">
                  <th className="px-5 py-3.5">Date &amp; Horaire</th>
                  <th className="px-5 py-3.5">Séance &amp; Discipline</th>
                  <th className="px-5 py-3.5">Club &amp; Salle</th>
                  <th className="px-5 py-3.5">Coach</th>
                  <th className="px-5 py-3.5 min-w-[215px]">Places disponibles</th>
                  <th className="px-5 py-3.5 text-right">Tarif extra</th>
                  {mode !== 'readonly' && (
                    <th className="px-5 py-3.5 text-right">Action</th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                {rows.map(({ ev, booked, remaining, ratio, isFull, isLow, isMine, conflictEvent }) => (
                  <motion.tr
                    key={ev.id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ duration: 0.18, ease: EASE_SMOOTH }}
                    className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <td className="px-5 py-4 whitespace-nowrap">
                      <p className="font-semibold text-slate-900 dark:text-slate-100">
                        {formatDateShort(ev.date)}
                      </p>
                      <p className="font-mono text-xs tabular-nums text-petrol-800 dark:text-apricot-400 mt-0.5">
                        {ev.startTime} – {ev.endTime}
                      </p>
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex items-center gap-1.5 font-semibold text-slate-900 dark:text-slate-100">
                        {ev.kind === 'tournoi' && (
                          <Trophy className="h-4 w-4 text-amber-500 shrink-0" />
                        )}
                        <span>{ev.title}</span>
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${getDisciplineColor(ev.discipline).badgeClass}`}
                        >
                          <span className={`h-1.5 w-1.5 rounded-full ${getDisciplineColor(ev.discipline).dotClass}`} />
                          {ev.discipline}
                        </span>
                        <span>
                          {ev.kind === 'tournoi' ? 'Tournoi' : ev.kind === 'libre' ? 'Séance libre' : 'Cours collectif'} · {ev.level}
                        </span>
                      </div>
                    </td>

                    <td className="px-5 py-4">
                      <p className="text-slate-800 dark:text-slate-200 font-medium">
                        {(clubMap[ev.clubId] || '').replace('PulseClub ', '')}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{ev.room}</p>
                    </td>

                    <td className="px-5 py-4 text-slate-700 dark:text-slate-300 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <img
                          referrerPolicy="no-referrer"
                          src={getCoachAvatar(
                            (db.coaches || []).find((c) => c.name.toLowerCase() === ev.coach.toLowerCase())
                          )}
                          alt={ev.coach}
                          className="h-6 w-6 rounded-full object-cover ring-1 ring-slate-200 dark:ring-slate-700 shrink-0 bg-white"
                        />
                        <span>{ev.coach}</span>
                      </div>
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex items-center justify-between text-xs mb-1.5 gap-2">
                        <span
                          className={`inline-flex items-center gap-1 font-semibold whitespace-nowrap ${
                            isFull
                              ? 'text-red-600 dark:text-red-400'
                              : isLow
                              ? 'text-amber-700 dark:text-amber-400'
                              : 'text-petrol-800 dark:text-apricot-400'
                          }`}
                        >
                          {isFull ? (
                            <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                          ) : isLow ? (
                            <Clock className="h-3.5 w-3.5 shrink-0" />
                          ) : (
                            <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                          )}
                          {isFull ? 'Complet' : isLow ? 'Dernières places' : 'Disponible'}
                        </span>
                        <span className="font-mono font-bold tabular-nums text-slate-800 dark:text-slate-200 whitespace-nowrap shrink-0">
                          {remaining} / {ev.capacity}
                        </span>
                      </div>
                      <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${
                            isFull ? 'bg-red-500' : isLow ? 'bg-amber-500' : 'bg-petrol-800'
                          }`}
                          style={{ width: `${ratio}%` }}
                        />
                      </div>
                      <p className="text-[11px] text-slate-400 mt-1 tabular-nums">
                        {booked} inscrit{booked > 1 ? 's' : ''} sur {ev.capacity} places
                      </p>
                    </td>

                    <td className="px-5 py-4 text-right font-mono font-bold tabular-nums text-slate-900 dark:text-slate-100 whitespace-nowrap">
                      {formatCurrency(ev.extraPrice, currency)}
                    </td>

                    {mode !== 'readonly' && (
                    <td className="px-5 py-4 text-right whitespace-nowrap">
                      {mode === 'client' ? (
                        <div className="flex flex-col items-end gap-1">
                          <button
                            type="button"
                            disabled={!isMine && (isFull || Boolean(conflictEvent))}
                            onClick={() => onAction(ev)}
                            title={
                              conflictEvent
                                ? `Conflit avec ${conflictEvent.title} (${conflictEvent.startTime}–${conflictEvent.endTime})`
                                : undefined
                            }
                            className={`min-h-[40px] rounded-xl px-4 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                              isMine
                                ? 'border border-petrol-800 text-petrol-800 hover:bg-petrol-50 dark:text-apricot-300 dark:hover:bg-petrol-900/40'
                                : conflictEvent
                                ? 'bg-rose-100 text-rose-700'
                                : isFull
                                ? 'bg-slate-200 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                                : 'btn-ghibli bg-petrol-800 text-white hover:bg-petrol-700'
                            }`}
                          >
                            {isMine ? 'Annuler' : conflictEvent ? 'Conflit' : isFull ? 'Complet' : 'Réserver'}
                          </button>
                          {conflictEvent && (
                            <span className="text-[10px] font-semibold text-rose-600 dark:text-rose-400 whitespace-nowrap">
                              Chevauche {conflictEvent.startTime}–{conflictEvent.endTime}
                            </span>
                          )}
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onAction(ev)}
                          className="min-h-[40px] rounded-xl border border-slate-300 px-3.5 text-xs font-semibold text-slate-800 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer"
                        >
                          Gérer ({booked})
                        </button>
                      )}
                    </td>
                    )}
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile Responsive Cards (no horizontal clipping, >= 44px CTAs) */}
          <div className="md:hidden divide-y divide-slate-100 dark:divide-slate-800">
            {rows.map(({ ev, remaining, ratio, isFull, isLow, isMine, conflictEvent }) => {
              const discTheme = getDisciplineColor(ev.discipline);
              const coachObj = (db.coaches || []).find((c) => c.name.toLowerCase() === ev.coach.toLowerCase());
              return (
              <div key={ev.id} style={discTheme.borderLeftStyle} className="border-l-4 p-4 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-petrol-800 dark:text-apricot-400">
                      {formatDateShort(ev.date)} · {ev.startTime} – {ev.endTime}
                    </p>
                    <h3 className="mt-0.5 font-display text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                      {ev.kind === 'tournoi' && <Trophy className="h-4 w-4 text-amber-500 shrink-0" />}
                      <span className="truncate">{ev.title}</span>
                    </h3>
                    <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${discTheme.badgeClass}`}
                      >
                        <span className={`h-1.5 w-1.5 rounded-full ${discTheme.dotClass}`} />
                        {ev.discipline}
                      </span>
                      <span>{(clubMap[ev.clubId] || '').replace('PulseClub ', '')} · {ev.room}</span>
                    </div>
                    <div className="mt-1.5 flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                      <img
                        referrerPolicy="no-referrer"
                        src={getCoachAvatar(coachObj)}
                        alt={ev.coach}
                        className="h-5 w-5 rounded-full object-cover ring-1 ring-slate-200 dark:ring-slate-700 shrink-0 bg-white"
                      />
                      <span>Coach {ev.coach} · {ev.level}</span>
                    </div>
                  </div>
                  <span className="font-mono text-sm font-bold tabular-nums text-slate-900 dark:text-slate-100 shrink-0">
                    {formatCurrency(ev.extraPrice, currency)}
                  </span>
                </div>

                <div>
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span
                      className={`inline-flex items-center gap-1 font-semibold ${
                        isFull
                          ? 'text-red-600 dark:text-red-400'
                          : isLow
                          ? 'text-amber-700 dark:text-amber-400'
                          : 'text-petrol-800 dark:text-apricot-400'
                      }`}
                    >
                      <Users className="h-3.5 w-3.5" />
                      {isFull ? 'Complet' : `${remaining} place${remaining > 1 ? 's' : ''} dispo`}
                    </span>
                    <span className="font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                      {ev.registeredMemberIds.length}/{ev.capacity}
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        isFull ? 'bg-red-500' : isLow ? 'bg-amber-500' : 'bg-petrol-800'
                      }`}
                      style={{ width: `${ratio}%` }}
                    />
                  </div>
                </div>

                {conflictEvent && (
                  <p className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 text-[11px] font-semibold text-rose-800 dark:border-rose-800 dark:bg-rose-950/45 dark:text-rose-200">
                    Chevauchement avec « {conflictEvent.title} » ({conflictEvent.discipline}, {conflictEvent.startTime}–{conflictEvent.endTime})
                  </p>
                )}

                {mode !== 'readonly' && (
                  <button
                    type="button"
                    disabled={mode === 'client' && !isMine && (isFull || Boolean(conflictEvent))}
                    onClick={() => onAction(ev)}
                    className={`w-full min-h-[44px] rounded-xl text-sm font-semibold transition-colors cursor-pointer disabled:opacity-45 ${
                      mode === 'client'
                        ? isMine
                          ? 'border border-petrol-800 text-petrol-800 dark:text-apricot-300'
                          : conflictEvent
                          ? 'bg-rose-100 text-rose-700'
                          : isFull
                          ? 'bg-slate-200 text-slate-500 dark:bg-slate-800'
                          : 'btn-ghibli bg-petrol-800 text-white'
                        : 'border border-slate-300 text-slate-800 dark:border-slate-700 dark:text-slate-200'
                    }`}
                  >
                    {mode === 'client'
                      ? isMine
                        ? 'Annuler ma réservation'
                        : conflictEvent
                        ? 'Conflit horaire détecté'
                        : isFull
                        ? 'Séance complète'
                        : 'Réserver ma place'
                      : 'Gérer les inscrits'}
                  </button>
                )}
              </div>
              );
            })}
          </div>
        </>
      )}
    </section>
  );
}
