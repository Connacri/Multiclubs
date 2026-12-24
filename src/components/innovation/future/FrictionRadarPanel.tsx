import { useState } from 'react';
import { CheckCircle2, MapPin, ThumbsUp, Wrench } from 'lucide-react';
import type { Club } from '../../../types/pulseclub';
import type { FrictionPin } from '../../../utils/futureLabV5';
import { useSyncClubId } from '../../../hooks/useSyncClubId';

interface FrictionRadarPanelProps {
  frictions: FrictionPin[];
  clubs: Club[];
  canManage: boolean;
  onAddPin: (payload: Pick<FrictionPin, 'zone' | 'note' | 'clubId'>) => void;
  onUpvotePin: (pinId: string) => void;
  onCycleStatus: (pinId: string) => void;
}

const ZONES: FrictionPin['zone'][] = [
  'Tourniquet',
  'Vestiaires',
  'Douches',
  'Rack Haltères',
  'Ventilation',
  'Courts Padel',
  'Fontaine eau',
  'Parking',
];

const STATUS_META: Record<FrictionPin['status'], { label: string; cls: string }> = {
  signale: { label: 'Signalé', cls: 'bg-rose-500/15 text-rose-700 dark:text-rose-300' },
  en_cours: { label: 'Pris en charge', cls: 'bg-amber-500/15 text-amber-800 dark:text-amber-300' },
  corrige: { label: 'Corrigé', cls: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300' },
};

export function FrictionRadarPanel({
  frictions,
  clubs,
  canManage,
  onAddPin,
  onUpvotePin,
  onCycleStatus,
}: FrictionRadarPanelProps) {
  const [zone, setZone] = useState<FrictionPin['zone']>('Fontaine eau');
  const [clubId, setClubId] = useState(clubs[0]?.id || '');
  useSyncClubId(clubs, clubId, setClubId);
  const [note, setNote] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!note.trim()) return;
    onAddPin({ zone, clubId: clubId || clubs[0]?.id || 'club-1', note: note.trim() });
    setNote('');
  };

  const clubName = (id: string) => clubs.find((c) => c.id === id)?.name || 'Club';

  return (
    <div className="grid gap-5 lg:grid-cols-5">
      <form
        onSubmit={handleSubmit}
        className="lg:col-span-2 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-[#073e46] space-y-4"
      >
        <div>
          <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#F88324]">
            <MapPin className="h-3.5 w-3.5" />
            Première mondiale · v5
          </p>
          <h3 className="font-display text-lg font-extrabold text-[#073E46] dark:text-white">
            Radar des Frictions Terrain
          </h3>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
            Posez une épingle sur un détail gênant (fontaine, ventilation, rack…). L’équipe suit la résolution en direct.
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {ZONES.map((z) => (
            <button
              key={z}
              type="button"
              onClick={() => setZone(z)}
              className={`rounded-full px-3 py-1 text-[11px] font-bold transition cursor-pointer ${
                zone === z
                  ? 'bg-[#073E46] text-white'
                  : 'bg-slate-100 text-[#073E46] hover:bg-slate-200 dark:bg-white/5 dark:text-slate-200'
              }`}
            >
              {z}
            </button>
          ))}
        </div>

        <label className="block space-y-1">
          <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300">Club</span>
          <select
            value={clubId}
            onChange={(e) => setClubId(e.target.value)}
            className="field-select text-sm"
          >
            {clubs.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </label>

        <label className="block space-y-1">
          <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300">
            Micro-amélioration suggérée
          </span>
          <textarea
            rows={2}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Ex: Pression d’eau faible sur la douche 3..."
            className="field-input text-sm"
            required
          />
        </label>

        <button
          type="submit"
          className="w-full rounded-2xl bg-[#F88324] px-4 py-2.5 text-sm font-extrabold text-[#073E46] hover:bg-[#FA9D52] cursor-pointer"
        >
          Poser une épingle
        </button>
      </form>

      <div className="lg:col-span-3 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-[#073e46] space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h4 className="font-display text-base font-extrabold text-[#073E46] dark:text-white inline-flex items-center gap-2">
            <Wrench className="h-4 w-4 text-[#F88324]" />
            Suivi des zones signalées
          </h4>
          <span className="text-xs font-bold text-slate-500 dark:text-slate-400 tabular-nums">
            {frictions.filter((f) => f.status === 'corrige').length}/{frictions.length} corrigés
          </span>
        </div>

        <div className="space-y-3">
          {frictions.map((pin) => {
            const st = STATUS_META[pin.status];
            return (
              <div
                key={pin.id}
                className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 dark:border-white/10 dark:bg-white/5 space-y-2.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="rounded-lg bg-[#073E46] px-2.5 py-0.5 text-[11px] font-bold text-white">
                      {pin.zone}
                    </span>
                    <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${st.cls}`}>
                      {st.label}
                    </span>
                  </div>
                  <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    {clubName(pin.clubId)}
                  </span>
                </div>

                <p className="text-sm text-[#073E46] dark:text-slate-100">{pin.note}</p>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onUpvotePin(pin.id)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-[#073E46] hover:bg-slate-100 dark:border-white/10 dark:bg-white/5 dark:text-slate-100 cursor-pointer tabular-nums"
                  >
                    <ThumbsUp className="h-3.5 w-3.5 text-[#F88324]" />
                    {pin.upvotes}
                  </button>

                  {canManage && pin.status !== 'corrige' && (
                    <button
                      type="button"
                      onClick={() => onCycleStatus(pin.id)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-500 cursor-pointer"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Avancer statut
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
