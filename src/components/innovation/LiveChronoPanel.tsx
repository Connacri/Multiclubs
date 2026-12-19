import { useEffect, useState } from 'react';
import { CheckCircle2, Pause, Play, RotateCcw, Timer, Volume2 } from 'lucide-react';
import { playTimerBeep } from '../../utils/innovationInsights';

interface TimerPreset {
  id: string;
  label: string;
  workSec: number;
  restSec: number;
  rounds: number;
}

const PRESETS: TimerPreset[] = [
  { id: 'tabata', label: 'Tabata Express', workSec: 20, restSec: 10, rounds: 8 },
  { id: 'hiit', label: 'HIIT Intense', workSec: 40, restSec: 20, rounds: 6 },
  { id: 'boxe', label: 'Rounds Boxe', workSec: 180, restSec: 60, rounds: 3 },
  { id: 'gainage', label: 'Circuit Gainage', workSec: 45, restSec: 15, rounds: 5 },
];

interface LiveChronoPanelProps {
  onCompleteSession: (title: string, durationMinutes: number) => void;
}

export function LiveChronoPanel({ onCompleteSession }: LiveChronoPanelProps) {
  const [preset, setPreset] = useState<TimerPreset>(PRESETS[0]);
  const [phase, setPhase] = useState<'ready' | 'work' | 'rest' | 'done'>('ready');
  const [round, setRound] = useState(1);
  const [secondsLeft, setSecondsLeft] = useState(PRESETS[0].workSec);
  const [running, setRunning] = useState(false);

  const selectPreset = (p: TimerPreset) => {
    setPreset(p);
    setRunning(false);
    setPhase('ready');
    setRound(1);
    setSecondsLeft(p.workSec);
  };

  useEffect(() => {
    if (!running || phase === 'done') return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev > 1) {
          if (prev <= 4) playTimerBeep('tick');
          return prev - 1;
        }
        if (phase === 'work') {
          if (round >= preset.rounds) {
            setRunning(false);
            setPhase('done');
            playTimerBeep('done');
            return 0;
          }
          setPhase('rest');
          playTimerBeep('rest');
          return preset.restSec;
        }
        setRound((r) => r + 1);
        setPhase('work');
        playTimerBeep('go');
        return preset.workSec;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running, phase, round, preset]);

  const totalSec = Math.max(1, (preset.workSec + preset.restSec) * preset.rounds);
  const formatTime = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const bgClass =
    phase === 'work'
      ? 'from-emerald-700 to-[#14404E]'
      : phase === 'rest'
      ? 'from-amber-500 to-orange-600'
      : phase === 'done'
      ? 'from-[#14404E] to-emerald-800'
      : 'from-[#0D2B35] to-[#14404E]';

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-2">
        {PRESETS.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => selectPreset(p)}
            className={`rounded-full px-4 py-2 text-xs font-bold cursor-pointer transition ${
              preset.id === p.id
                ? 'bg-[#14404E] text-white'
                : 'border border-slate-200 bg-white text-[#14404E] hover:bg-slate-50'
            }`}
          >
            {p.label} ({p.workSec}s/{p.restSec}s × {p.rounds})
          </button>
        ))}
      </div>

      <div
        className={`rounded-[32px] bg-gradient-to-br ${bgClass} p-8 text-white shadow-xl text-center space-y-6 transition-all`}
      >
        <div className="inline-flex items-center gap-2 rounded-full bg-white/15 px-4 py-1 text-xs font-bold uppercase tracking-widest">
          <Timer className="h-4 w-4 text-[#F5AA46]" />
          {phase === 'ready'
            ? 'Prêt à démarrer'
            : phase === 'work'
            ? 'Effort maximal'
            : phase === 'rest'
            ? 'Récupération'
            : 'Séance terminée !'}
        </div>

        <div className="font-mono text-7xl sm:text-8xl font-extrabold tracking-tight tabular-nums">
          {formatTime(secondsLeft)}
        </div>

        <div className="text-sm font-semibold text-white/85 flex items-center justify-center gap-4">
          <span>
            Round {round} / {preset.rounds}
          </span>
          <span className="inline-flex items-center gap-1">
            <Volume2 className="h-4 w-4 text-[#F5AA46]" />
            Bips sonores actifs
          </span>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={() => {
              if (phase === 'ready') {
                setPhase('work');
                setSecondsLeft(preset.workSec);
                playTimerBeep('go');
              }
              if (phase === 'done') {
                selectPreset(preset);
                setPhase('work');
                setRunning(true);
                playTimerBeep('go');
                return;
              }
              setRunning((r) => !r);
            }}
            className="btn-amber inline-flex min-h-[50px] items-center gap-2 rounded-full bg-[#F5AA46] px-8 text-sm font-extrabold text-[#14404E] hover:bg-[#e59a34] cursor-pointer"
          >
            {running ? <Pause className="h-5 w-5" /> : <Play className="h-5 w-5" />}
            <span>{running ? 'Pause' : phase === 'done' ? 'Recommencer' : 'Démarrer'}</span>
          </button>

          <button
            type="button"
            onClick={() => selectPreset(preset)}
            className="inline-flex min-h-[50px] items-center gap-2 rounded-full border border-white/25 bg-white/10 px-6 text-sm font-bold text-white hover:bg-white/20 cursor-pointer"
          >
            <RotateCcw className="h-4 w-4" />
            Réinitialiser
          </button>

          <button
            type="button"
            onClick={() =>
              onCompleteSession(
                `${preset.label} (${preset.rounds} rounds)`,
                Math.max(1, Math.round(totalSec / 60))
              )
            }
            className="inline-flex min-h-[50px] items-center gap-2 rounded-full bg-emerald-500 px-6 text-sm font-bold text-white hover:bg-emerald-600 cursor-pointer"
          >
            <CheckCircle2 className="h-4 w-4" />
            Enregistrer dans mon carnet
          </button>
        </div>
      </div>
    </div>
  );
}
