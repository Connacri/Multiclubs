import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { CheckCircle2, HeartHandshake, Play, Sparkles, Square, Wind } from 'lucide-react';
import type { Club, Member } from '../../../types/pulseclub';
import type { BreathContribution } from '../../../utils/futureLabV3';

type ProtocolKey = BreathContribution['protocol'];

const PROTOCOLS: Record<ProtocolKey, { inhale: number; hold: number; exhale: number; desc: string }> = {
  '5-5 Cohérence': { inhale: 5, hold: 0, exhale: 5, desc: 'Équilibre cardiaque idéal avant un match serré.' },
  '4-7-8 Anti-stress': { inhale: 4, hold: 7, exhale: 8, desc: 'Retombe vite en calme profond après un effort intense.' },
  '4-4-4-4 Box': { inhale: 4, hold: 4, exhale: 4, desc: 'Concentration mentale utilisée par les athlètes de haut niveau.' },
};

interface BreathBankPanelProps {
  logs: BreathContribution[];
  goalSeconds: number;
  clubs: Club[];
  activeMember?: Member;
  onLogBreath: (protocol: ProtocolKey, seconds: number, clubId: string) => void;
}

export function BreathBankPanel({
  logs,
  goalSeconds,
  clubs,
  activeMember,
  onLogBreath,
}: BreathBankPanelProps) {
  const [protocol, setProtocol] = useState<ProtocolKey>('5-5 Cohérence');
  const [running, setRunning] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [justLogged, setJustLogged] = useState(false);
  const timerRef = useRef<number | null>(null);

  const totalSeconds = logs.reduce((sum, l) => sum + l.seconds, 0);
  const pct = Math.min(100, Math.round((totalSeconds / Math.max(1, goalSeconds)) * 100));
  const spec = PROTOCOLS[protocol];
  const cycleLen = spec.inhale + spec.hold + spec.exhale;
  const pos = elapsed % cycleLen;

  const phase: 'Inspire' | 'Retiens' | 'Expire' =
    pos < spec.inhale ? 'Inspire' : pos < spec.inhale + spec.hold ? 'Retiens' : 'Expire';

  const circleScale = phase === 'Inspire' ? 1.24 : phase === 'Retiens' ? 1.24 : 0.86;

  useEffect(() => {
    if (!running) return;
    timerRef.current = window.setInterval(() => {
      setElapsed((s) => s + 1);
    }, 1000);
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
    };
  }, [running]);

  const stopAndBank = () => {
    setRunning(false);
    if (timerRef.current) window.clearInterval(timerRef.current);
    if (elapsed >= 5) {
      onLogBreath(protocol, elapsed, activeMember?.clubId || clubs[0]?.id || 'club-centre');
      setJustLogged(true);
      window.setTimeout(() => setJustLogged(false), 2600);
      try {
        if (navigator.vibrate) navigator.vibrate([40, 60, 40]);
      } catch {
        // ignore if unsupported
      }
    }
    setElapsed(0);
  };

  return (
    <div className="space-y-5">
      <div className="rounded-3xl bg-gradient-to-br from-[#0F3845] via-[#1E223D] to-[#1D6072] p-5 sm:p-6 text-white shadow-lg">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-1.5 max-w-2xl">
            <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest text-[#F54F1B]">
              <Sparkles className="h-3.5 w-3.5" />
              Inédit mondial · Cohérence cardiaque solidaire
            </p>
            <h3 className="font-display text-xl sm:text-2xl font-extrabold">
              Banque de Souffle Collective
            </h3>
            <p className="text-xs sm:text-sm text-white/80">
              Offre 30 à 60 secondes de respiration guidée avant ou après ta séance. Le réservoir
              collectif du club débloque automatiquement une heure « Silence d’Or » gratuite pour tous.
            </p>
          </div>
          <div className="rounded-2xl bg-white/10 p-4 min-w-[210px] space-y-1.5 backdrop-blur-sm">
            <div className="flex items-center justify-between text-xs font-bold">
              <span className="text-white/80">Réservoir calme</span>
              <span className="text-[#F54F1B] tabular-nums">{pct}%</span>
            </div>
            <div className="h-2.5 rounded-full bg-white/15 overflow-hidden">
              <div className="h-full rounded-full bg-[#F54F1B] transition-all duration-300" style={{ width: `${pct}%` }} />
            </div>
            <p className="text-[11px] text-white/80 tabular-nums">
              {Math.round(totalSeconds / 60)} min / {Math.round(goalSeconds / 60)} min
            </p>
          </div>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-12">
        {/* Interactive breathing ring */}
        <div className="lg:col-span-7 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-white/10 dark:bg-[#1e223d] flex flex-col items-center gap-6">
          <div className="flex flex-wrap justify-center gap-2">
            {(Object.keys(PROTOCOLS) as ProtocolKey[]).map((key) => (
              <button
                key={key}
                type="button"
                disabled={running}
                onClick={() => setProtocol(key)}
                className={`rounded-full px-3.5 py-2 text-xs font-bold transition cursor-pointer disabled:opacity-60 ${
                  protocol === key
                    ? 'bg-[#1E223D] text-white'
                    : 'bg-slate-100 text-[#1E223D] hover:bg-slate-200 dark:bg-white/5 dark:text-slate-200'
                }`}
              >
                {key}
              </button>
            ))}
          </div>

          <p className="text-xs text-center text-slate-500 dark:text-slate-400 max-w-sm">
            {spec.desc}
          </p>

          <div className="relative flex h-56 w-56 items-center justify-center">
            <motion.div
              animate={{ scale: running ? circleScale : 1 }}
              transition={{ duration: phase === 'Inspire' ? spec.inhale : spec.exhale, ease: 'easeInOut' }}
              className="absolute inset-6 rounded-full bg-gradient-to-br from-[#464F85]/25 to-[#F54F1B]/30 blur-md"
            />
            <motion.div
              animate={{ scale: running ? circleScale : 1 }}
              transition={{ duration: phase === 'Inspire' ? spec.inhale : spec.exhale, ease: 'easeInOut' }}
              className="relative flex h-40 w-40 flex-col items-center justify-center rounded-full border-4 border-[#1E223D]/15 bg-gradient-to-br from-[#1E223D] to-[#1D5F72] text-white shadow-xl"
            >
              <Wind className="h-6 w-6 text-[#F54F1B] mb-1" />
              <span className="font-display text-lg font-extrabold">
                {running ? phase : 'Prêt'}
              </span>
              <span className="font-mono text-xs text-white/80 tabular-nums">
                {elapsed}s
              </span>
            </motion.div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3">
            {!running ? (
              <button
                type="button"
                onClick={() => {
                  setElapsed(0);
                  setRunning(true);
                }}
                className="inline-flex min-h-[46px] items-center gap-2 rounded-2xl bg-[#1E223D] px-6 text-sm font-bold text-white hover:bg-[#343B67] cursor-pointer"
              >
                <Play className="h-4 w-4 text-[#F54F1B]" />
                Démarrer la respiration
              </button>
            ) : (
              <button
                type="button"
                onClick={stopAndBank}
                className="btn-amber inline-flex min-h-[46px] items-center gap-2 rounded-2xl bg-[#F54F1B] px-6 text-sm font-extrabold text-[#1E223D] cursor-pointer"
              >
                <Square className="h-4 w-4" />
                Verser {elapsed}s à la banque
              </button>
            )}
          </div>

          {justLogged && (
            <p className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-300">
              <CheckCircle2 className="h-4 w-4" />
              Contribution ajoutée au réservoir collectif !
            </p>
          )}
        </div>

        {/* Recent contributions */}
        <div className="lg:col-span-5 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-[#1e223d] space-y-3">
          <h4 className="inline-flex items-center gap-2 font-display text-base font-bold text-[#1E223D] dark:text-white">
            <HeartHandshake className="h-4 w-4 text-[#F54F1B]" />
            Derniers souffles offerts
          </h4>
          <div className="space-y-2.5">
            {logs.slice(0, 6).map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between gap-2 rounded-2xl bg-slate-50 px-3.5 py-2.5 dark:bg-white/5"
              >
                <div className="min-w-0">
                  <p className="text-xs font-bold text-[#1E223D] dark:text-white truncate">
                    {item.memberName}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    {item.protocol}
                  </p>
                </div>
                <span className="font-mono text-xs font-extrabold text-[#1E223D] dark:text-[#F54F1B] tabular-nums shrink-0">
                  +{item.seconds}s
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
