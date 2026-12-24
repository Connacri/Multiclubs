import { useState } from 'react';
import { CalendarCheck2, Flame, HeartHandshake, Shield } from 'lucide-react';
import type { GraceDayEntry } from '../../../utils/futureLabV5';

interface GraceStreakPanelProps {
  graceTokensLeft: number;
  streakDays: GraceDayEntry[];
  onUseGraceToken: (reason: string) => void;
  onLogTodayTrained: () => void;
}

const REASONS = ['Repos actif', 'Famille', 'Voyage', 'Récupération'];

export function GraceStreakPanel({
  graceTokensLeft,
  streakDays,
  onUseGraceToken,
  onLogTodayTrained,
}: GraceStreakPanelProps) {
  const [reason, setReason] = useState(REASONS[0]);

  const activeStreak = streakDays.filter((d) => d.status !== 'rest').length;

  return (
    <div className="grid gap-5 lg:grid-cols-5">
      <div className="lg:col-span-2 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-[#073e46] space-y-4">
        <div>
          <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#F88324]">
            <HeartHandshake className="h-3.5 w-3.5" />
            Première mondiale · v5
          </p>
          <h3 className="font-display text-lg font-extrabold text-[#073E46] dark:text-white">
            Série avec Jours de Grâce
          </h3>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
            Zéro culpabilité : vos 2 jokers mensuels préservent votre série en cas de voyage, maladie ou fête familiale.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-2xl bg-[#073E46] p-4 text-white">
            <Flame className="h-4 w-4 text-[#F88324] mb-1" />
            <p className="font-display text-2xl font-extrabold tabular-nums text-[#F88324]">
              {activeStreak} j
            </p>
            <p className="text-[11px] text-white/75">Série protégée</p>
          </div>
          <div className="rounded-2xl bg-sky-500/10 p-4 text-sky-800 dark:text-sky-300">
            <Shield className="h-4 w-4 mb-1" />
            <p className="font-display text-2xl font-extrabold tabular-nums">{graceTokensLeft}</p>
            <p className="text-[11px]">Jokers restants</p>
          </div>
        </div>

        <div className="space-y-2">
          <p className="text-[11px] font-bold text-slate-600 dark:text-slate-300">
            Motif d’un jour de grâce
          </p>
          <div className="flex flex-wrap gap-1.5">
            {REASONS.map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setReason(r)}
                className={`rounded-full px-3 py-1 text-[11px] font-bold transition cursor-pointer ${
                  reason === r
                    ? 'bg-[#073E46] text-white'
                    : 'bg-slate-100 text-[#073E46] dark:bg-white/5 dark:text-slate-200'
                }`}
              >
                {r}
              </button>
            ))}
          </div>
        </div>

        <div className="grid gap-2 sm:grid-cols-2">
          <button
            type="button"
            onClick={onLogTodayTrained}
            className="inline-flex items-center justify-center gap-1.5 rounded-2xl bg-emerald-600 px-3 py-2.5 text-xs font-extrabold text-white hover:bg-emerald-500 cursor-pointer"
          >
            <CalendarCheck2 className="h-4 w-4" />
            Séance faite
          </button>
          <button
            type="button"
            disabled={graceTokensLeft <= 0}
            onClick={() => onUseGraceToken(reason)}
            className="inline-flex items-center justify-center gap-1.5 rounded-2xl bg-[#F88324] px-3 py-2.5 text-xs font-extrabold text-[#073E46] hover:bg-[#FA9D52] disabled:opacity-45 cursor-pointer"
          >
            <Shield className="h-4 w-4" />
            Activer grâce
          </button>
        </div>
      </div>

      <div className="lg:col-span-3 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-[#073e46] space-y-4">
        <h4 className="font-display text-base font-extrabold text-[#073E46] dark:text-white">
          Rythme bienveillant sur 14 jours
        </h4>

        <div className="grid grid-cols-7 gap-2">
          {streakDays.map((day, idx) => {
            const cls =
              day.status === 'trained'
                ? 'bg-emerald-500 text-white'
                : day.status === 'grace'
                ? 'bg-[#F88324] text-[#073E46]'
                : 'bg-slate-200 text-slate-600 dark:bg-white/10 dark:text-slate-300';
            return (
              <div
                key={idx}
                className={`rounded-2xl p-2.5 text-center flex flex-col items-center justify-center gap-1 ${cls}`}
                title={day.reason || day.status}
              >
                <span className="text-[11px] font-extrabold tabular-nums">{day.dayLabel}</span>
                <span className="text-[11px] font-bold">
                  {day.status === 'trained' ? '✓' : day.status === 'grace' ? '★' : '·'}
                </span>
              </div>
            );
          })}
        </div>

        <div className="flex flex-wrap gap-4 text-[11px] font-bold text-slate-600 dark:text-slate-300 pt-1">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
            Séance réalisée
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#F88324]" />
            Jour de grâce (série préservée)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-slate-300 dark:bg-white/20" />
            Repos libre
          </span>
        </div>
      </div>
    </div>
  );
}
