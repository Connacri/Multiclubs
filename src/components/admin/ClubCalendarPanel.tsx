import React, { useState } from 'react';
import type { PulseClubDatabase } from '../../types/pulseclub';

export interface SessionChange {
  eventId: string;
  date?: string;
  startTime?: string;
  endTime?: string;
}

const FIELD = 'min-h-[38px] rounded-lg border border-slate-200 bg-white px-2 text-sm dark:border-slate-700 dark:bg-slate-900';
const BUTTON = 'min-h-[38px] rounded-lg bg-petrol-800 px-3 text-sm text-white disabled:opacity-40';

/** `db` doit déjà être limité au club (voir scopeDatabaseForClub). */
export function ClubCalendarPanel({
  db,
  clubId,
  today,
  onSaveSeason,
  onClose,
  onChangeSession,
}: {
  db: PulseClubDatabase;
  clubId: string;
  today: string;
  onSaveSeason: (start: string, end: string) => void;
  onClose: (from: string, to: string, reason: string) => void;
  onChangeSession: (change: SessionChange) => void;
}) {
  const season = db.settings.clubSeasons?.[clubId];
  const [start, setStart] = useState(season?.start || '');
  const [end, setEnd] = useState(season?.end || '');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [reason, setReason] = useState('');
  const [eventId, setEventId] = useState('');
  const [newDate, setNewDate] = useState('');
  const [newStart, setNewStart] = useState('');
  const [newEnd, setNewEnd] = useState('');

  const upcoming = db.events
    .filter((e) => e.clubId === clubId && e.date >= today && e.status !== 'suspendu')
    .sort((a, b) => `${a.date}${a.startTime}`.localeCompare(`${b.date}${b.startTime}`));

  const inSeason = (d: string) => !season || (d >= season.start && d <= season.end);
  const timeline = [
    ...db.events.filter((e) => e.clubId === clubId && e.kind !== undefined && e.status !== 'suspendu' && /stage|grade|compét|tournoi|masterclass/i.test(`${e.kind} ${e.title}`))
      .map((e) => ({ date: e.date, label: e.title, type: 'Événement' })),
    ...(db.tournaments || []).filter((t) => t.clubId === clubId).map((t) => ({ date: t.startDate, label: t.title, type: 'Compétition' })),
    ...(db.holidays || []).filter((h) => h.clubId === clubId).map((h) => ({ date: h.date, label: h.title, type: 'Fermeture' })),
  ]
    .filter((x) => inSeason(x.date))
    .sort((a, b) => a.date.localeCompare(b.date));

  return (
    <section className="space-y-5 rounded-2xl border border-slate-200 p-4 dark:border-slate-800">
      <div className="space-y-2">
        <h2 className="text-sm font-semibold">Année de travail</h2>
        <div className="flex flex-wrap gap-2">
          <input type="date" aria-label="Début de saison" className={FIELD} value={start} onChange={(e) => setStart(e.target.value)} />
          <input type="date" aria-label="Fin de saison" className={FIELD} value={end} onChange={(e) => setEnd(e.target.value)} />
          <button type="button" className={BUTTON} disabled={!start || !end || end < start} onClick={() => onSaveSeason(start, end)}>Enregistrer</button>
        </div>
      </div>

      <div className="space-y-2">
        <h2 className="text-sm font-semibold">Jours de fermeture</h2>
        <div className="flex flex-wrap gap-2">
          <input type="date" aria-label="Fermé du" className={FIELD} value={from} onChange={(e) => setFrom(e.target.value)} />
          <input type="date" aria-label="Fermé au" className={FIELD} value={to} onChange={(e) => setTo(e.target.value)} />
          <input aria-label="Motif" placeholder="Motif" className={FIELD} value={reason} onChange={(e) => setReason(e.target.value)} />
          <button type="button" className={BUTTON} disabled={!from || !reason.trim() || (Boolean(to) && to < from)} onClick={() => { onClose(from, to || from, reason.trim()); setFrom(''); setTo(''); setReason(''); }}>Fermer</button>
        </div>
        {Boolean(to && from && to < from) && (
          <p role="alert" className="text-xs text-red-600 dark:text-red-400">La date de fin doit être postérieure ou égale à la date de début.</p>
        )}
      </div>

      <div className="space-y-2">
        <h2 className="text-sm font-semibold">Annuler ou reporter une séance</h2>
        <div className="flex flex-wrap gap-2">
          <select aria-label="Séance" className={`${FIELD} max-w-full`} value={eventId} onChange={(e) => setEventId(e.target.value)}>
            <option value="">Choisir une séance</option>
            {upcoming.map((e) => (
              <option key={e.id} value={e.id}>{e.date} {e.startTime} · {e.title} · {e.coach}</option>
            ))}
          </select>
          <button type="button" className={BUTTON} disabled={!eventId} onClick={() => { onChangeSession({ eventId }); setEventId(''); }}>Annuler la séance</button>
        </div>
        <div className="flex flex-wrap gap-2">
          <input type="date" aria-label="Nouvelle date" className={FIELD} value={newDate} onChange={(e) => setNewDate(e.target.value)} />
          <input type="time" aria-label="Nouveau début" className={FIELD} value={newStart} onChange={(e) => setNewStart(e.target.value)} />
          <input type="time" aria-label="Nouvelle fin" className={FIELD} value={newEnd} onChange={(e) => setNewEnd(e.target.value)} />
          <button type="button" className={BUTTON} disabled={!eventId || !newDate || newDate < today || !newStart || !newEnd || newEnd <= newStart} onClick={() => { onChangeSession({ eventId, date: newDate, startTime: newStart, endTime: newEnd }); setEventId(''); setNewDate(''); setNewStart(''); setNewEnd(''); }}>Reporter</button>
        </div>
      </div>

      <div>
        <h2 className="mb-2 text-sm font-semibold">Chronologie de la saison</h2>
        <ol className="space-y-2 border-l border-slate-300 pl-4 dark:border-slate-700">
          {season && <li className="text-sm">{season.start} · Début de saison</li>}
          {timeline.map((x, i) => (
            <li key={`${x.date}-${i}`} className="text-sm">{x.date} · {x.type} · {x.label}</li>
          ))}
          {season && <li className="text-sm">{season.end} · Fin de saison</li>}
          {!season && !timeline.length && <li className="text-sm text-slate-500">Aucun événement pour le moment.</li>}
        </ol>
      </div>
    </section>
  );
}
