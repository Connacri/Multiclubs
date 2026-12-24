import { useState } from 'react';
import { Calendar, CheckCircle2, MapPin } from 'lucide-react';
import type { CourtReservation, Member, PulseClubDatabase } from '../../types/pulseclub';
import { useSyncClubId } from '../../hooks/useSyncClubId';

interface FloorSpace {
  id: string;
  name: string;
  category: 'Padel' | 'Natation' | 'Studio' | 'Musculation';
  capacityLabel: string;
}

const SPACES: FloorSpace[] = [
  { id: 'padel-1', name: 'Terrain Padel #1', category: 'Padel', capacityLabel: '4 joueurs' },
  { id: 'padel-2', name: 'Terrain Padel #2', category: 'Padel', capacityLabel: '4 joueurs' },
  { id: 'padel-3', name: 'Terrain Padel #3 (Indoor)', category: 'Padel', capacityLabel: '4 joueurs' },
  { id: 'pool-1', name: 'Couloir Nage #1', category: 'Natation', capacityLabel: '2 nageurs' },
  { id: 'pool-2', name: 'Couloir Nage #2', category: 'Natation', capacityLabel: '2 nageurs' },
  { id: 'studio-boxe', name: 'Studio Boxe & Ring', category: 'Studio', capacityLabel: '8 pers.' },
  { id: 'studio-yoga', name: 'Studio Yoga & Pilates', category: 'Studio', capacityLabel: '12 pers.' },
  { id: 'rack-force', name: 'Cage Force / Squat Rack', category: 'Musculation', capacityLabel: '1–2 pers.' },
];

const HOURS = ['05:00', '08:00', '11:00', '14:00', '17:00', '20:00', '23:00'];

interface CourtMapPanelProps {
  db: PulseClubDatabase;
  activeMember?: Member;
  onToggleReservation: (payload: Omit<CourtReservation, 'id' | 'createdAt'>) => void;
}

export function CourtMapPanel({
  db,
  activeMember,
  onToggleReservation,
}: CourtMapPanelProps) {
  const me = activeMember || db.members[0];
  const [clubId, setClubId] = useState(me?.clubId || db.clubs[0]?.id || '');
  useSyncClubId(db.clubs, clubId, setClubId, me?.clubId);
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [hourSlot, setHourSlot] = useState('18:00');

  const reservations = (db.courtReservations || []).filter(
    (r) => r.clubId === clubId && r.date === date && r.hourSlot === hourSlot
  );

  if (!me) return null;

  return (
    <div className="space-y-5">
      <div className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={clubId}
            onChange={(e) => setClubId(e.target.value)}
            className="rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold text-[#073E46] outline-none focus:border-[#073E46]"
          >
            {db.clubs.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          <label className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-sm">
            <Calendar className="h-4 w-4 text-[#F88324]" />
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="outline-none text-[#073E46]"
            />
          </label>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {HOURS.map((h) => (
            <button
              key={h}
              type="button"
              onClick={() => setHourSlot(h)}
              className={`rounded-full px-3 py-1.5 font-mono text-xs font-bold cursor-pointer ${
                hourSlot === h
                  ? 'bg-[#073E46] text-white'
                  : 'bg-slate-100 text-[#073E46] hover:bg-slate-200'
              }`}
            >
              {h}
            </button>
          ))}
        </div>
      </div>

      {/* Visual Floorplan Grid */}
      <div className="rounded-3xl bg-[#0E2F3A] p-5 sm:p-6 text-white shadow-lg space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-display text-lg font-bold flex items-center gap-2">
            <MapPin className="h-5 w-5 text-[#F88324]" />
            Plan interactif des espaces · {hourSlot}
          </h3>
          <div className="flex items-center gap-3 text-[11px] font-semibold text-white/80">
            <span className="inline-flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" /> Libre
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-full bg-[#F88324]" /> Ma réservation
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-full bg-rose-400" /> Occupé
            </span>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {SPACES.map((space, idx) => {
            const res = reservations.find((r) => r.spaceId === space.id);
            const mine = res?.memberId === me.id;
            // Deterministic subtle baseline occupancy for realistic floorplan feel
            const preOccupied =
              !res && (clubId.length + idx + Number(hourSlot.slice(0, 2))) % 5 === 0;
            const state = mine ? 'mine' : res || preOccupied ? 'busy' : 'free';

            return (
              <button
                key={space.id}
                type="button"
                disabled={state === 'busy'}
                onClick={() =>
                  onToggleReservation({
                    clubId,
                    spaceId: space.id,
                    spaceName: space.name,
                    date,
                    hourSlot,
                    memberId: me.id,
                    memberName: me.fullName,
                  })
                }
                className={`rounded-2xl border-2 p-4 text-left transition cursor-pointer disabled:cursor-not-allowed ${
                  state === 'mine'
                    ? 'border-[#F88324] bg-[#F88324]/20 text-white'
                    : state === 'busy'
                    ? 'border-rose-400/50 bg-rose-950/40 text-white/60'
                    : 'border-emerald-400/60 bg-emerald-950/35 text-white hover:bg-emerald-900/45'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-white/70">
                    {space.category}
                  </span>
                  {state === 'mine' && <CheckCircle2 className="h-4 w-4 text-[#F88324]" />}
                </div>
                <p className="mt-2 font-display text-sm font-bold">{space.name}</p>
                <p className="mt-1 text-[11px] text-white/75">{space.capacityLabel}</p>
                <p className="mt-3 text-[11px] font-bold">
                  {state === 'mine'
                    ? 'Réservé par vous (cliquer pour libérer)'
                    : state === 'busy'
                    ? res
                      ? `Occupé · ${res.memberName.split(' ')[0]}`
                      : 'Occupé (cours / groupe)'
                    : 'Libre — cliquer pour réserver'}
                </p>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
