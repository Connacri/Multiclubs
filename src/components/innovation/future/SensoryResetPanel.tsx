import { useEffect, useState } from 'react';
import { CheckCircle2, Droplets, MoonStar, Play, RotateCcw, Sparkles } from 'lucide-react';
import { computeHydrationMl } from '../../../utils/futureLabV5';

interface SensoryResetPanelProps {
  completedCount: number;
  onCompleteReset: () => void;
}

type Intensity = 'douce' | 'intense' | 'competition' | 'tardive';

const INTENSITY_META: Record<Intensity, { label: string; showerTip: string; lightTip: string }> = {
  douce: {
    label: 'Douce',
    showerTip: 'Douche tiède 3 min pour relâcher les épaules',
    lightTip: 'Lumière naturelle douce et 3 respirations lentes',
  },
  intense: {
    label: 'Intense',
    showerTip: 'Contraste tiède 2 min / frais 30 s sur les jambes',
    lightTip: 'Pause au calme sans écran pendant 5 min',
  },
  competition: {
    label: 'Compétition',
    showerTip: 'Eau fraîche progressive sur mollets et avant-bras',
    lightTip: 'Silence vestiaire + relaxation nuque et mâchoire',
  },
  tardive: {
    label: 'Tardive',
    showerTip: 'Douche tiède courte (évite l’eau glacée avant le sommeil)',
    lightTip: 'Éclairage tamisé et mode nuit activé immédiatement',
  },
};

export function SensoryResetPanel({ completedCount, onCompleteReset }: SensoryResetPanelProps) {
  const [intensity, setIntensity] = useState<Intensity>('intense');
  const [minutes, setMinutes] = useState(60);
  const [running, setRunning] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(180);
  const [checks, setChecks] = useState<boolean[]>([false, false, false]);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setRunning(false);
          onCompleteReset();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running, onCompleteReset]);

  const hydrationMl = computeHydrationMl(intensity, minutes);
  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const ss = String(secondsLeft % 60).padStart(2, '0');
  const meta = INTENSITY_META[intensity];

  const steps = [
    meta.lightTip,
    meta.showerTip,
    `Réhydrater ${hydrationMl} ml d’eau minérale + pincée d’électrolytes`,
  ];

  const toggleCheck = (idx: number) => {
    setChecks((prev) => prev.map((v, i) => (i === idx ? !v : v)));
  };

  const resetTimer = () => {
    setRunning(false);
    setSecondsLeft(180);
    setChecks([false, false, false]);
  };

  return (
    <div className="grid gap-5 lg:grid-cols-5">
      <div className="lg:col-span-2 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-[#1e223d] space-y-4">
        <div>
          <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#F54F1B]">
            <MoonStar className="h-3.5 w-3.5" />
            Première mondiale · v5
          </p>
          <h3 className="font-display text-lg font-extrabold text-[#1E223D] dark:text-white">
            Sas Sensoriel Post-Séance
          </h3>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
            Transition guidée de 3 minutes après l’effort : lumière, douche contrastée et hydratation calibrée.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2">
          {(Object.keys(INTENSITY_META) as Intensity[]).map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => setIntensity(k)}
              className={`rounded-2xl border px-3 py-2.5 text-xs font-extrabold transition cursor-pointer ${
                intensity === k
                  ? 'border-[#1E223D] bg-[#1E223D] text-white'
                  : 'border-slate-200 bg-slate-50 text-[#1E223D] dark:border-white/10 dark:bg-white/5 dark:text-slate-200'
              }`}
            >
              {INTENSITY_META[k].label}
            </button>
          ))}
        </div>

        <label className="block space-y-1">
          <div className="flex justify-between text-xs font-bold text-slate-600 dark:text-slate-300">
            <span>Durée d’effort</span>
            <span className="tabular-nums">{minutes} min</span>
          </div>
          <input
            type="range"
            min={20}
            max={120}
            step={5}
            value={minutes}
            onChange={(e) => setMinutes(Number(e.target.value))}
            className="w-full accent-[#F54F1B]"
          />
        </label>

        <div className="rounded-2xl bg-[#1E223D] p-4 text-white flex items-center justify-between">
          <div>
            <p className="text-[11px] uppercase tracking-wider text-white/70 font-bold">
              Hydratation cible
            </p>
            <p className="font-display text-2xl font-extrabold text-[#F54F1B] tabular-nums">
              {hydrationMl} ml
            </p>
          </div>
          <Droplets className="h-8 w-8 text-[#F54F1B]" />
        </div>

        <div className="flex items-center justify-between text-xs font-bold text-slate-600 dark:text-slate-300">
          <span>Sas complétés</span>
          <span className="tabular-nums text-[#1E223D] dark:text-[#F54F1B]">{completedCount}</span>
        </div>
      </div>

      <div className="lg:col-span-3 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-[#1e223d] space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-slate-50 p-5 dark:bg-white/5">
          <div>
            <p className="text-xs font-bold text-slate-500 dark:text-slate-400">
              Chronomètre de décompression
            </p>
            <p className="font-display text-4xl font-extrabold text-[#1E223D] dark:text-[#F54F1B] tabular-nums">
              {mm}:{ss}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setRunning((r) => !r)}
              className="inline-flex items-center gap-1.5 rounded-2xl bg-[#1E223D] px-4 py-2.5 text-xs font-extrabold text-white hover:bg-[#343B67] cursor-pointer"
            >
              <Play className="h-4 w-4" />
              {running ? 'Pause' : 'Démarrer 3 min'}
            </button>
            <button
              type="button"
              onClick={resetTimer}
              aria-label="Réinitialiser"
              className="rounded-2xl border border-slate-200 bg-white p-2.5 text-slate-600 hover:bg-slate-100 dark:border-white/10 dark:bg-white/5 dark:text-slate-200 cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="space-y-2.5">
          {steps.map((label, idx) => {
            const done = checks[idx];
            return (
              <button
                key={idx}
                type="button"
                onClick={() => toggleCheck(idx)}
                className={`w-full flex items-center gap-3 rounded-2xl border p-4 text-left transition cursor-pointer ${
                  done
                    ? 'border-emerald-300 bg-emerald-50/70 dark:border-emerald-500/40 dark:bg-emerald-500/10'
                    : 'border-slate-200 bg-white hover:bg-slate-50 dark:border-white/10 dark:bg-white/5'
                }`}
              >
                <CheckCircle2
                  className={`h-5 w-5 shrink-0 ${
                    done ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-300 dark:text-white/25'
                  }`}
                />
                <span
                  className={`text-sm font-semibold ${
                    done
                      ? 'text-emerald-800 dark:text-emerald-200 line-through'
                      : 'text-[#1E223D] dark:text-slate-100'
                  }`}
                >
                  {label}
                </span>
              </button>
            );
          })}
        </div>

        {checks.every(Boolean) && (
          <button
            type="button"
            onClick={() => {
              onCompleteReset();
              resetTimer();
            }}
            className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-4 py-2.5 text-sm font-extrabold text-white hover:bg-emerald-500 cursor-pointer"
          >
            <Sparkles className="h-4 w-4" />
            Valider mon retour au calme
          </button>
        )}
      </div>
    </div>
  );
}
