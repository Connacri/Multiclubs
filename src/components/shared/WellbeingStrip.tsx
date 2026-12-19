import { useEffect, useMemo, useState } from 'react';
import { Clock, EyeOff, HeartHandshake, Sparkles, Trophy, Wind } from 'lucide-react';
import type { Member, PulseClubDatabase } from '../../types/pulseclub';
import { formatCurrency } from '../../utils/logic';
import {
  LIFE_STATES,
  computeSerenityDividend,
  getMemberLifeState,
  isCalmModeEnabled,
  setCalmModeEnabled,
  setMemberLifeState,
  type LifeState,
} from '../../utils/psychology';
import { PeakEndModal } from './PeakEndModal';

interface WellbeingStripProps {
  db: PulseClubDatabase;
  member: Member;
  onNotify?: (text: string, tone?: 'success' | 'error' | 'info') => void;
}

/**
 * Calm, guilt-free member wellbeing card uniting:
 * - Dividende Sérénité (degressive cost/session + screen-free hours reclaimed)
 * - Pause Dignité / Life State selector (adjusts reminder tone immediately)
 * - Peak-End 5s closing ritual trigger
 * - Mode Interface Douce (neuro-inclusive visual calm toggle)
 */
export function WellbeingStrip({ db, member, onNotify }: WellbeingStripProps) {
  const [lifeState, setLifeState] = useState<LifeState>(() =>
    getMemberLifeState(member.id)
  );
  const [calmMode, setCalmMode] = useState<boolean>(() => isCalmModeEnabled());
  const [peakOpen, setPeakOpen] = useState(false);
  const [victoryTick, setVictoryTick] = useState(0);

  useEffect(() => {
    setLifeState(getMemberLifeState(member.id));
  }, [member.id]);

  const dividend = useMemo(
    () => computeSerenityDividend(db, member),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [db, member, victoryTick]
  );

  const handleLifeState = (next: LifeState) => {
    setLifeState(next);
    setMemberLifeState(member.id, next);
    const meta = LIFE_STATES.find((s) => s.id === next);
    onNotify?.(
      next === 'dignity_pause'
        ? 'Pause Dignité activée — vos relances sont suspendues en douceur.'
        : `État mis à jour : ${meta?.label || next}.`,
      'info'
    );
  };

  const toggleCalmMode = () => {
    const next = !calmMode;
    setCalmMode(next);
    setCalmModeEnabled(next);
    onNotify?.(
      next
        ? 'Interface douce activée — animations apaisées.'
        : 'Mode visuel standard rétabli.',
      'info'
    );
  };

  const currentMeta = LIFE_STATES.find((s) => s.id === lifeState) || LIFE_STATES[0];

  return (
    <section
      aria-label="Mon équilibre et sérénité"
      className="card-porcelain rounded-3xl p-4 sm:p-5 space-y-4"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-0.5 min-w-0">
          <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-apricot-600 dark:text-apricot-400">
            <HeartHandshake className="size-4 shrink-0" />
            <span>Dividende Sérénité</span>
          </p>
          <p className="text-sm text-petrol-700 dark:text-slate-300">
            Ce que vos présences vous rapportent concrètement — zéro culpabilité.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={toggleCalmMode}
            aria-pressed={calmMode}
            className={`inline-flex min-h-[44px] items-center gap-2 rounded-full border px-3.5 text-xs font-semibold transition-colors cursor-pointer ${
              calmMode
                ? 'border-petrol-800 bg-petrol-800 text-white dark:border-apricot-400 dark:bg-apricot-500/20 dark:text-white'
                : 'border-petrol-900/12 bg-white text-petrol-800 hover:bg-petrol-50 dark:border-white/15 dark:bg-white/5 dark:text-slate-200 dark:hover:bg-white/10'
            }`}
          >
            <EyeOff className="size-4 shrink-0" />
            <span>{calmMode ? 'Interface douce : active' : 'Interface douce'}</span>
          </button>

          <button
            type="button"
            onClick={() => setPeakOpen(true)}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-apricot-500 px-4 text-xs sm:text-sm font-bold text-petrol-950 hover:bg-apricot-400 transition-colors cursor-pointer"
          >
            <Wind className="size-4 shrink-0" />
            <span>Rituel de fin (5s)</span>
          </button>
        </div>
      </div>

      {/* 3 guilt-free positive metrics */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-petrol-900/8 bg-petrol-50/70 px-4 py-3 dark:border-white/10 dark:bg-white/5">
          <div className="flex items-center gap-2 text-xs font-semibold text-petrol-700 dark:text-slate-300">
            <Sparkles className="size-4 text-apricot-600 dark:text-apricot-400 shrink-0" />
            <span>Coût réel par séance</span>
          </div>
          <p className="mt-1 font-display text-lg font-bold text-petrol-900 dark:text-white tabular-nums">
            {dividend.costPerSession !== null
              ? formatCurrency(dividend.costPerSession, db.settings.currency)
              : 'À calculer'}
          </p>
          <p className="text-xs text-petrol-600 dark:text-slate-400 tabular-nums">
            {dividend.presentSessions} présence{dividend.presentSessions > 1 ? 's' : ''} validée{dividend.presentSessions > 1 ? 's' : ''}
          </p>
        </div>

        <div className="rounded-2xl border border-petrol-900/8 bg-petrol-50/70 px-4 py-3 dark:border-white/10 dark:bg-white/5">
          <div className="flex items-center gap-2 text-xs font-semibold text-petrol-700 dark:text-slate-300">
            <Clock className="size-4 text-apricot-600 dark:text-apricot-400 shrink-0" />
            <span>Temps loin des écrans</span>
          </div>
          <p className="mt-1 font-display text-lg font-bold text-petrol-900 dark:text-white tabular-nums">
            {dividend.screenFreeHours} h
          </p>
          <p className="text-xs text-petrol-600 dark:text-slate-400">
            Offertes à votre esprit et votre corps
          </p>
        </div>

        <div className="rounded-2xl border border-petrol-900/8 bg-petrol-50/70 px-4 py-3 dark:border-white/10 dark:bg-white/5">
          <div className="flex items-center gap-2 text-xs font-semibold text-petrol-700 dark:text-slate-300">
            <Trophy className="size-4 text-apricot-600 dark:text-apricot-400 shrink-0" />
            <span>Victoires invisibles</span>
          </div>
          <p className="mt-1 font-display text-lg font-bold text-petrol-900 dark:text-white tabular-nums">
            {dividend.victoriesCount}
          </p>
          <p className="text-xs text-petrol-600 dark:text-slate-400">
            Votre carnet privé anti-comparaison
          </p>
        </div>
      </div>

      {/* Pause Dignité / Life State */}
      <div className="space-y-2 pt-1">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-semibold text-petrol-800 dark:text-slate-200">
            Mon état du moment (adapte le ton des rappels)
          </span>
          <span className="text-xs text-petrol-600 dark:text-slate-400">
            {currentMeta.description}
          </span>
        </div>
        <div className="flex flex-wrap gap-2">
          {LIFE_STATES.map((state) => {
            const active = lifeState === state.id;
            return (
              <button
                key={state.id}
                type="button"
                aria-pressed={active}
                onClick={() => handleLifeState(state.id)}
                className={`min-h-[40px] rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'border-petrol-800 bg-petrol-800 text-white dark:border-apricot-400 dark:bg-apricot-500 dark:text-petrol-950'
                    : state.toneClass
                }`}
              >
                {state.shortLabel}
              </button>
            );
          })}
        </div>
      </div>

      <PeakEndModal
        open={peakOpen}
        onClose={() => setPeakOpen(false)}
        memberId={member.id}
        onSaved={(entry) => {
          setVictoryTick((t) => t + 1);
          onNotify?.(`Victoire enregistrée : « ${entry.label} »`, 'success');
        }}
      />
    </section>
  );
}
