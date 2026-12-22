import { useState } from 'react';
import { Gift, Plus, Recycle, Wrench } from 'lucide-react';
import type { Club, Member } from '../../../types/pulseclub';
import type { GearItem, GearType } from '../../../utils/futureLabV5';
import { useSyncClubId } from '../../../hooks/useSyncClubId';

interface GearLifePanelProps {
  gear: GearItem[];
  savedKgWaste: number;
  clubs: Club[];
  activeMember?: Member;
  onAddGear: (payload: Omit<GearItem, 'id' | 'sessionsUsed' | 'donated'>) => void;
  onLogSession: (gearId: string) => void;
  onDonateGear: (gearId: string, target: NonNullable<GearItem['donationTarget']>) => void;
}

const GEAR_TYPE_LABELS: Record<GearType, string> = {
  chaussures: 'Chaussures',
  raquette: 'Raquette',
  gants: 'Gants',
  balles: 'Balles',
};

export function GearLifePanel({
  gear,
  savedKgWaste,
  clubs,
  activeMember,
  onAddGear,
  onLogSession,
  onDonateGear,
}: GearLifePanelProps) {
  const [name, setName] = useState('');
  const [type, setType] = useState<GearType>('chaussures');
  const [maxSessions, setMaxSessions] = useState(80);
  const [clubId, setClubId] = useState(clubs[0]?.id || '');
  useSyncClubId(clubs, clubId, setClubId);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onAddGear({
      name: name.trim(),
      type,
      maxSessions: Math.max(10, maxSessions),
      clubId: clubId || clubs[0]?.id || 'club-1',
      ownerName: activeMember?.fullName || 'Membre PulseClub',
    });
    setName('');
  };

  return (
    <div className="grid gap-5 lg:grid-cols-5">
      <form
        onSubmit={handleAdd}
        className="lg:col-span-2 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-[#1e223d] space-y-4"
      >
        <div>
          <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#F54F1B]">
            <Recycle className="h-3.5 w-3.5" />
            Première mondiale · v5
          </p>
          <h3 className="font-display text-lg font-extrabold text-[#1E223D] dark:text-white">
            Vie du Matériel &amp; Re-Sport
          </h3>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
            Suivez l’usure réelle de vos équipements et offrez-leur une seconde vie (don débutant, association ou recyclage).
          </p>
        </div>

        <div className="rounded-2xl bg-[#1E223D] p-4 text-white flex items-center justify-between">
          <div>
            <p className="text-[11px] uppercase tracking-wider text-white/70 font-bold">
              Déchets évités
            </p>
            <p className="font-display text-2xl font-extrabold tabular-nums text-[#F54F1B]">
              {savedKgWaste.toFixed(1)} kg
            </p>
          </div>
          <Recycle className="h-8 w-8 text-[#F54F1B]" />
        </div>

        <label className="block space-y-1">
          <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300">
            Équipement à suivre
          </span>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Ex: Chaussures CrossFit Nano"
            className="field-input text-sm"
            required
          />
        </label>

        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block space-y-1">
            <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300">Type</span>
            <select
              value={type}
              onChange={(e) => setType(e.target.value as GearType)}
              className="field-select text-sm"
            >
              {(Object.keys(GEAR_TYPE_LABELS) as GearType[]).map((t) => (
                <option key={t} value={t}>
                  {GEAR_TYPE_LABELS[t]}
                </option>
              ))}
            </select>
          </label>
          <label className="block space-y-1">
            <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300">
              Durée cible
            </span>
            <input
              type="number"
              min={10}
              max={500}
              value={maxSessions}
              onChange={(e) => setMaxSessions(Number(e.target.value))}
              className="field-input text-sm tabular-nums"
            />
          </label>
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

        <button
          type="submit"
          className="w-full inline-flex items-center justify-center gap-1.5 rounded-2xl bg-[#F54F1B] px-4 py-2.5 text-sm font-extrabold text-[#1E223D] hover:bg-[#F87447] cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          Suivre cet équipement
        </button>
      </form>

      <div className="lg:col-span-3 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-[#1e223d] space-y-4">
        <h4 className="font-display text-base font-extrabold text-[#1E223D] dark:text-white inline-flex items-center gap-2">
          <Wrench className="h-4 w-4 text-[#F54F1B]" />
          Jauges d’usure actives
        </h4>

        <div className="space-y-3">
          {gear.map((item) => {
            const pct = Math.min(100, Math.round((item.sessionsUsed / item.maxSessions) * 100));
            const barColor =
              pct >= 85 ? 'bg-rose-500' : pct >= 65 ? 'bg-amber-500' : 'bg-emerald-500';
            const stageLabel =
              item.donated
                ? 'Seconde vie offerte'
                : pct >= 85
                ? 'Prêt pour Re-Sport'
                : pct >= 65
                ? 'À surveiller'
                : 'Optimal';

            return (
              <div
                key={item.id}
                className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 dark:border-white/10 dark:bg-white/5 space-y-2.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-bold text-sm text-[#1E223D] dark:text-white">{item.name}</p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      {GEAR_TYPE_LABELS[item.type]} · {item.sessionsUsed}/{item.maxSessions} séances
                    </p>
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                      item.donated
                        ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                        : pct >= 85
                        ? 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
                        : 'bg-[#1E223D]/10 text-[#1E223D] dark:bg-white/10 dark:text-slate-200'
                    }`}
                  >
                    {stageLabel}
                  </span>
                </div>

                <div className="h-2 rounded-full bg-slate-200 dark:bg-white/10 overflow-hidden">
                  <div className={`h-full rounded-full transition-all ${barColor}`} style={{ width: `${pct}%` }} />
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-0.5">
                  {!item.donated ? (
                    <>
                      <button
                        type="button"
                        onClick={() => onLogSession(item.id)}
                        className="rounded-xl bg-[#1E223D] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#343B67] cursor-pointer"
                      >
                        +1 séance
                      </button>
                      {pct >= 70 && (
                        <button
                          type="button"
                          onClick={() => onDonateGear(item.id, 'Débutant')}
                          className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-500 cursor-pointer"
                        >
                          <Gift className="h-3.5 w-3.5" />
                          Offrir seconde vie
                        </button>
                      )}
                    </>
                  ) : (
                    <span className="text-xs font-bold text-emerald-700 dark:text-emerald-300">
                      Transmis : {item.donationTarget || 'Débutant'}
                    </span>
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
