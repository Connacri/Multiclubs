import { useMemo } from 'react';
import { Check, Moon, Sun, Sunrise } from 'lucide-react';
import type { Club } from '../../../types/pulseclub';
import {
  computeCircadianCurve,
  pickGoldenWindow,
  type Chronotype,
  type CircadianProfile,
} from '../../../utils/futureLabV4';

interface GoldenWindowPanelProps {
  profile: CircadianProfile;
  clubs: Club[];
  onChangeProfile: (next: CircadianProfile) => void;
}

const CHRONO_META: Record<
  Chronotype,
  { label: string; desc: string; icon: React.ComponentType<{ className?: string }> }
> = {
  lark: { label: 'Alouette', desc: 'Pic d’énergie matinal', icon: Sunrise },
  balanced: { label: 'Équilibré', desc: 'Rythme solaire classique', icon: Sun },
  owl: { label: 'Hibou', desc: 'Perf. optimale en soirée', icon: Moon },
};

export function GoldenWindowPanel({ profile, clubs, onChangeProfile }: GoldenWindowPanelProps) {
  const curve = useMemo(() => computeCircadianCurve(profile), [profile]);
  const best = useMemo(() => pickGoldenWindow(profile), [profile]);
  const clubName = clubs.find((c) => c.id === profile.clubId)?.name || 'Club';

  const handleLockSlot = () => {
    const slotText = `${String(best.startHour).padStart(2, '0')}h00 – ${String(best.endHour).padStart(2, '0')}h00 · ${clubName}`;
    onChangeProfile({ ...profile, savedWeeklySlot: slotText });
  };

  return (
    <div className="grid gap-5 lg:grid-cols-5">
      <div className="lg:col-span-2 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-[#112831] space-y-4">
        <div>
          <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#F5AA46]">
            <Sun className="h-3.5 w-3.5" />
            Première mondiale · v4
          </p>
          <h3 className="font-display text-lg font-extrabold text-[#14404E] dark:text-white">
            Fenêtre d’Or Circadienne
          </h3>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
            Croisez votre horloge biologique et l’affluence réelle du club pour trouver votre créneau idéal de performance.
          </p>
        </div>

        <div className="grid grid-cols-3 gap-2">
          {(Object.keys(CHRONO_META) as Chronotype[]).map((c) => {
            const Icon = CHRONO_META[c].icon;
            const active = profile.chronotype === c;
            return (
              <button
                key={c}
                type="button"
                onClick={() => onChangeProfile({ ...profile, chronotype: c })}
                className={`rounded-2xl border p-2.5 text-center transition cursor-pointer ${
                  active
                    ? 'border-[#14404E] bg-[#14404E] text-white'
                    : 'border-slate-200 bg-slate-50 text-[#14404E] dark:border-white/10 dark:bg-white/5 dark:text-slate-100'
                }`}
              >
                <Icon className={`mx-auto h-4 w-4 mb-1 ${active ? 'text-[#F5AA46]' : ''}`} />
                <p className="text-[11px] font-extrabold">{CHRONO_META[c].label}</p>
              </button>
            );
          })}
        </div>

        <div className="space-y-3">
          <label className="block space-y-1">
            <div className="flex justify-between text-xs font-bold text-slate-600 dark:text-slate-300">
              <span>Heure de réveil</span>
              <span className="tabular-nums">{profile.wakeHour}h00</span>
            </div>
            <input
              type="range"
              min={4}
              max={11}
              value={profile.wakeHour}
              onChange={(e) => onChangeProfile({ ...profile, wakeHour: Number(e.target.value) })}
              className="w-full accent-[#F5AA46]"
            />
          </label>

          <label className="block space-y-1">
            <div className="flex justify-between text-xs font-bold text-slate-600 dark:text-slate-300">
              <span>Heure de coucher</span>
              <span className="tabular-nums">{profile.sleepHour}h00</span>
            </div>
            <input
              type="range"
              min={20}
              max={24}
              value={profile.sleepHour}
              onChange={(e) => onChangeProfile({ ...profile, sleepHour: Number(e.target.value) })}
              className="w-full accent-[#14404E]"
            />
          </label>

          <label className="block space-y-1">
            <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300">Club</span>
            <select
              value={profile.clubId}
              onChange={(e) => onChangeProfile({ ...profile, clubId: e.target.value })}
              className="field-select text-sm"
            >
              {clubs.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
        </div>

        <button
          type="button"
          onClick={handleLockSlot}
          className="w-full rounded-2xl bg-[#F5AA46] px-4 py-2.5 text-sm font-extrabold text-[#14404E] hover:bg-[#F7B762] transition cursor-pointer"
        >
          Verrouiller ma fenêtre d’or
        </button>

        {profile.savedWeeklySlot && (
          <p className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500/15 px-3 py-2 text-xs font-bold text-emerald-700 dark:text-emerald-300 w-full">
            <Check className="h-4 w-4 shrink-0" />
            <span>{profile.savedWeeklySlot}</span>
          </p>
        )}
      </div>

      <div className="lg:col-span-3 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-[#112831] space-y-5">
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="rounded-2xl bg-[#14404E] p-4 text-white">
            <p className="text-[11px] font-bold uppercase tracking-wider text-white/70">
              Fenêtre optimale
            </p>
            <p className="mt-1 font-display text-xl font-extrabold text-[#F5AA46] tabular-nums">
              {String(best.startHour).padStart(2, '0')}h–{String(best.endHour).padStart(2, '0')}h
            </p>
          </div>
          <div className="rounded-2xl bg-emerald-500/10 p-4">
            <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
              Score bio-affluence
            </p>
            <p className="mt-1 font-display text-xl font-extrabold text-emerald-700 dark:text-emerald-300 tabular-nums">
              {best.score}/100
            </p>
          </div>
          <div className="rounded-2xl bg-sky-500/10 p-4">
            <p className="text-[11px] font-bold uppercase tracking-wider text-sky-700 dark:text-sky-300">
              Créneau mobilité
            </p>
            <p className="mt-1 font-display text-xl font-extrabold text-sky-700 dark:text-sky-300 tabular-nums">
              {String(best.recoveryHour).padStart(2, '0')}h00
            </p>
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs font-bold text-slate-600 dark:text-slate-300">
            <span>Courbe biologique 06h–23h</span>
            <span className="inline-flex items-center gap-3 text-[11px]">
              <span className="inline-flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-[#F5AA46]" />
                Énergie
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-slate-300 dark:bg-white/25" />
                Affluence
              </span>
            </span>
          </div>

          <div className="flex items-end gap-1.5 h-44 rounded-2xl bg-slate-50 p-3 dark:bg-white/5 overflow-x-auto">
            {curve.map((pt) => {
              const isGolden = pt.hour >= best.startHour && pt.hour < best.endHour;
              return (
                <div key={pt.hour} className="flex flex-1 min-w-[18px] flex-col items-center gap-1 h-full justify-end">
                  <div className="flex items-end gap-0.5 h-full w-full justify-center">
                    <div
                      className={`w-2 rounded-t-md transition-all ${
                        isGolden ? 'bg-[#F5AA46]' : 'bg-[#14404E]/75 dark:bg-[#F5AA46]/55'
                      }`}
                      style={{ height: `${pt.readiness}%` }}
                      title={`${pt.label} · ${pt.readiness}%`}
                    />
                    <div
                      className="w-1.5 rounded-t-md bg-slate-300 dark:bg-white/20"
                      style={{ height: `${pt.crowd}%` }}
                      title={`${pt.label} · ${pt.crowd}%`}
                    />
                  </div>
                  <span className={`text-[11px] font-bold tabular-nums ${isGolden ? 'text-[#14404E] dark:text-[#F5AA46]' : 'text-slate-400'}`}>
                    {pt.hour}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
