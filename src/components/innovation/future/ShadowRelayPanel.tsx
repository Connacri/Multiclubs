import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Flag,
  Ghost,
  Play,
  RotateCcw,
  Sparkles,
  Square,
  Trophy,
  Zap,
} from 'lucide-react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { Club, Discipline, Member } from '../../../types/pulseclub';
import type { ShadowRun } from '../../../utils/worldFirstLab';

interface ShadowRelayPanelProps {
  runs: ShadowRun[];
  clubs: Club[];
  activeMember?: Member;
  onSaveShadowRun: (run: Omit<ShadowRun, 'id' | 'createdAt'>) => void;
}

export function ShadowRelayPanel({
  runs,
  clubs,
  activeMember,
  onSaveShadowRun,
}: ShadowRelayPanelProps) {
  const [selectedId, setSelectedId] = useState(runs[0]?.id || '');
  const selectedShadow = runs.find((r) => r.id === selectedId) || runs[0];
  const [racing, setRacing] = useState(false);
  const [elapsed, setElapsed] = useState(0); // 0 .. 100%
  const [myProgress, setMyProgress] = useState(0);
  const [boostsUsed, setBoostsUsed] = useState(0);
  const [finishedResult, setFinishedResult] = useState<'win' | 'close' | null>(null);
  const [mySplits, setMySplits] = useState<number[]>([]);
  const timerRef = useRef<number | null>(null);

  const shadowProgress = useMemo(() => {
    if (!selectedShadow) return 0;
    const curve = selectedShadow.paceCurve;
    if (elapsed <= 0) return 0;
    if (elapsed >= 100) return 100;
    const idx = elapsed / 20;
    const lo = Math.max(0, Math.floor(idx) - 1);
    const prev = idx < 1 ? 0 : curve[lo] ?? 0;
    const next = curve[Math.min(curve.length - 1, Math.floor(idx))] ?? 100;
    const frac = idx - Math.floor(idx);
    return Math.min(100, prev + (next - prev) * frac);
  }, [elapsed, selectedShadow]);

  useEffect(() => {
    if (!racing) return;
    timerRef.current = window.setInterval(() => {
      setElapsed((prev) => {
        const next = Math.min(100, prev + 2.5);
        setMyProgress((mp) => {
          const step = 2.2 + Math.random() * 0.9;
          const updated = Math.min(100, mp + step);
          if (Math.floor(next / 20) > Math.floor(prev / 20)) {
            setMySplits((s) => [...s.slice(0, 4), Math.round(updated)]);
          }
          if (next >= 100) {
            setRacing(false);
            setFinishedResult(updated >= 98 ? 'win' : 'close');
          }
          return updated;
        });
        return next;
      });
    }, 180);
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
    };
  }, [racing]);

  const startRace = () => {
    setElapsed(0);
    setMyProgress(0);
    setBoostsUsed(0);
    setMySplits([]);
    setFinishedResult(null);
    setRacing(true);
  };

  const stopRace = () => {
    setRacing(false);
    if (timerRef.current) window.clearInterval(timerRef.current);
  };

  const triggerBoost = () => {
    if (!racing) return;
    setBoostsUsed((b) => b + 1);
    setMyProgress((p) => Math.min(100, p + 6.5));
  };

  const saveMyShadow = () => {
    if (!selectedShadow) return;
    const normalized =
      mySplits.length === 5 ? [...mySplits.slice(0, 4), 100] : [20, 42, 65, 84, 100];
    onSaveShadowRun({
      memberId: activeMember?.id || 'guest',
      memberName: activeMember ? activeMember.fullName : 'Moi',
      clubId: activeMember?.clubId || clubs[0]?.id || 'club-centre',
      discipline: selectedShadow.discipline as Discipline,
      title: `Relais vs ${selectedShadow.memberName.split(' ')[0]}`,
      durationSeconds: 30,
      paceCurve: normalized,
      averageEffort: Math.min(99, 80 + boostsUsed * 4),
    });
    setFinishedResult(null);
  };

  const chartData = useMemo(() => {
    const labels = ['20%', '40%', '60%', '80%', '100%'];
    return labels.map((label, i) => ({
      split: label,
      ombre: selectedShadow?.paceCurve[i] ?? (i + 1) * 20,
      moi: mySplits[i] ?? (elapsed >= (i + 1) * 20 ? Math.round(myProgress) : undefined),
    }));
  }, [selectedShadow, mySplits, elapsed, myProgress]);

  const delta = Math.round(myProgress - shadowProgress);

  return (
    <div className="space-y-5">
      <div className="rounded-3xl bg-gradient-to-br from-[#1E223D] via-[#1E223D] to-[#1E5B6D] p-5 sm:p-6 text-white shadow-lg">
        <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest text-[#F54F1B]">
          <Sparkles className="h-3.5 w-3.5" />
          Inédit mondial · Duels d’équipe en temps décalé
        </p>
        <h3 className="mt-1 font-display text-xl sm:text-2xl font-extrabold">
          Arène Fantôme &amp; Relais d’Ombre
        </h3>
        <p className="mt-1 text-xs sm:text-sm text-white/80 max-w-2xl">
          Affronte ou fais équipe avec la courbe d’effort réelle qu’un adhérent a laissée hier.
          Déclenche des impulsions « Sprint Boost » pour prendre l’avantage et déposer ta propre ombre.
        </p>
      </div>

      <div className="grid gap-5 lg:grid-cols-12">
        {/* Shadow selector */}
        <div className="lg:col-span-4 space-y-2.5">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 px-1">
            Choisir une ombre à défier
          </p>
          {runs.map((run) => {
            const active = selectedShadow?.id === run.id;
            return (
              <button
                key={run.id}
                type="button"
                onClick={() => {
                  stopRace();
                  setSelectedId(run.id);
                  setElapsed(0);
                  setMyProgress(0);
                  setFinishedResult(null);
                }}
                className={`w-full text-left rounded-2xl border p-4 transition cursor-pointer ${
                  active
                    ? 'border-[#1E223D] bg-[#1E223D] text-white shadow-md'
                    : 'border-slate-200 bg-white text-[#1E223D] hover:bg-slate-50 dark:border-white/10 dark:bg-[#1e223d] dark:text-white'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold">
                    <Ghost className={`h-4 w-4 ${active ? 'text-[#F54F1B]' : 'text-[#464F85] dark:text-[#E6D5B7]'}`} />
                    {run.memberName}
                  </span>
                  <span
                    className={`rounded-md px-2 py-0.5 text-[11px] font-bold ${
                      active ? 'bg-white/15 text-[#F54F1B]' : 'bg-slate-100 text-slate-600 dark:bg-white/10 dark:text-slate-300'
                    }`}
                  >
                    {run.discipline}
                  </span>
                </div>
                <p className={`mt-1 text-xs ${active ? 'text-white/80' : 'text-slate-500 dark:text-slate-400'}`}>
                  {run.title} · Effort moy. {run.averageEffort}%
                </p>
              </button>
            );
          })}
        </div>

        {/* Live race track + chart */}
        <div className="lg:col-span-8 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-[#1e223d] space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h4 className="font-display text-lg font-extrabold text-[#1E223D] dark:text-white">
                {selectedShadow?.title || 'Relais Fantôme'}
              </h4>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Écart en direct :{' '}
                <span
                  className={`font-bold tabular-nums ${
                    delta >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
                  }`}
                >
                  {delta >= 0 ? `+${delta}% d’avance` : `${delta}% de retard`}
                </span>
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {!racing ? (
                <button
                  type="button"
                  onClick={startRace}
                  className="inline-flex items-center gap-1.5 rounded-2xl bg-[#1E223D] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#343B67] cursor-pointer"
                >
                  <Play className="h-3.5 w-3.5 text-[#F54F1B]" />
                  {elapsed > 0 ? 'Relancer' : 'Lancer la course'}
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={triggerBoost}
                    className="inline-flex items-center gap-1.5 rounded-2xl bg-[#F54F1B] px-4 py-2.5 text-xs font-extrabold text-[#1E223D] hover:bg-[#F87447] cursor-pointer animate-pulse"
                  >
                    <Zap className="h-3.5 w-3.5" />
                    Sprint Boost ({boostsUsed})
                  </button>
                  <button
                    type="button"
                    onClick={stopRace}
                    className="inline-flex items-center gap-1.5 rounded-2xl border border-slate-200 px-3 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-100 dark:border-white/15 dark:text-slate-200 cursor-pointer"
                  >
                    <Square className="h-3.5 w-3.5" />
                    Pause
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={startRace}
                aria-label="Réinitialiser"
                className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-white/15 dark:text-slate-300 cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* Tracks */}
          <div className="space-y-3 rounded-2xl bg-slate-50 p-4 dark:bg-white/5">
            <div className="space-y-1">
              <div className="flex justify-between text-xs font-bold text-slate-600 dark:text-slate-300">
                <span className="inline-flex items-center gap-1">
                  <Ghost className="h-3.5 w-3.5 text-[#464F85] dark:text-[#E6D5B7]" />
                  Ombre · {selectedShadow?.memberName}
                </span>
                <span className="tabular-nums">{Math.round(shadowProgress)}%</span>
              </div>
              <div className="h-3 rounded-full bg-slate-200 overflow-hidden dark:bg-white/10">
                <div
                  className="h-full rounded-full bg-[#464F85]/80 dark:bg-[#E6D5B7]/80 transition-all duration-150"
                  style={{ width: `${shadowProgress}%` }}
                />
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex justify-between text-xs font-bold text-[#1E223D] dark:text-[#F54F1B]">
                <span className="inline-flex items-center gap-1">
                  <Flag className="h-3.5 w-3.5" />
                  Toi ({activeMember?.fullName.split(' ')[0] || 'Membre'})
                </span>
                <span className="tabular-nums">{Math.round(myProgress)}%</span>
              </div>
              <div className="h-3.5 rounded-full bg-slate-200 overflow-hidden dark:bg-white/10">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#1E223D] to-[#F54F1B] transition-all duration-150"
                  style={{ width: `${myProgress}%` }}
                />
              </div>
            </div>
          </div>

          {finishedResult && (
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between rounded-2xl border border-emerald-300/60 bg-emerald-50 p-4 dark:border-emerald-500/30 dark:bg-emerald-950/30">
              <div className="flex items-center gap-2.5 text-emerald-900 dark:text-emerald-200">
                <Trophy className="h-5 w-5 text-[#F54F1B] shrink-0" />
                <p className="text-xs sm:text-sm font-bold">
                  {finishedResult === 'win'
                    ? 'Bravo ! Tu as battu l’ombre et débloqué une nouvelle référence.'
                    : 'Arrivée serrée ! Publie ton ombre pour que le prochain membre te défie.'}
                </p>
              </div>
              <button
                type="button"
                onClick={saveMyShadow}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-700 cursor-pointer shrink-0"
              >
                Enregistrer mon ombre
              </button>
            </div>
          )}

          {/* Split curve chart */}
          <div className="h-44 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.25)" />
                <XAxis dataKey="split" tick={{ fontSize: 11 }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} unit="%" />
                <Tooltip />
                <Line
                  type="monotone"
                  dataKey="ombre"
                  name="Ombre"
                  stroke="#F54F1B"
                  strokeWidth={2.5}
                  strokeDasharray="5 4"
                  dot={{ r: 3 }}
                />
                <Line
                  type="monotone"
                  dataKey="moi"
                  name="Toi"
                  stroke="#F54F1B"
                  strokeWidth={3}
                  dot={{ r: 4 }}
                  connectNulls
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
