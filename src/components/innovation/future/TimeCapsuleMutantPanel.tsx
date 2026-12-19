import { useState } from 'react';
import {
  Dices,
  Lock,
  LockOpen,
  Sparkles,
  TimerReset,
  Zap,
} from 'lucide-react';
import type {
  Member,
  MutantTournamentRule,
  PulseClubDatabase,
  TimeCapsule,
} from '../../../types/pulseclub';
import { formatDateShort } from '../../../utils/logic';

interface TimeCapsuleMutantPanelProps {
  db: PulseClubDatabase;
  activeMember?: Member;
  onSealCapsule: (message: string, targetGoal: string, lockDays: 90 | 180) => void;
  onOpenCapsule: (capsuleId: string) => void;
  onRollMutantRule: () => void;
  onActivateMutantRule: (ruleId: string) => void;
}

export function TimeCapsuleMutantPanel({
  db,
  activeMember,
  onSealCapsule,
  onOpenCapsule,
  onRollMutantRule,
  onActivateMutantRule,
}: TimeCapsuleMutantPanelProps) {
  const me = activeMember || db.members[0];
  const [message, setMessage] = useState('');
  const [targetGoal, setTargetGoal] = useState('');
  const [lockDays, setLockDays] = useState<90 | 180>(90);

  const capsules = (db.timeCapsules || []).filter((c) => !me || c.memberId === me.id);
  const mutantRules = db.mutantRules || [];
  const activeRule = mutantRules.find((r) => r.active);

  const currentPrCount = me
    ? (db.personalRecords || []).filter((p) => p.memberId === me.id).length
    : 0;
  const currentSessions = me
    ? db.attendance.filter((a) => a.memberId === me.id && a.status === 'present').length
    : 0;

  return (
    <div className="space-y-6">
      {/* Capsule temporelle sportive */}
      <section className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm space-y-5 dark:border-white/10 dark:bg-[#0F262F]">
        <div>
          <h3 className="font-display text-lg font-bold text-[#14404E] dark:text-white flex items-center gap-2">
            <TimerReset className="h-5 w-5 text-[#F5AA46]" />
            Capsule temporelle sportive (« Moi dans 6 mois »)
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Scellez un message et vos statistiques du jour pour découvrir votre duel Avant / Après à l’ouverture.
          </p>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!message.trim() || !targetGoal.trim()) return;
            onSealCapsule(message.trim(), targetGoal.trim(), lockDays);
            setMessage('');
            setTargetGoal('');
          }}
          className="rounded-2xl bg-slate-50 p-4 space-y-3 dark:bg-white/5"
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <input
              type="text"
              value={targetGoal}
              onChange={(e) => setTargetGoal(e.target.value)}
              placeholder="Objectif (ex : 100 kg squat, finale Padel…)"
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-[#14404E] outline-none dark:border-white/15 dark:bg-slate-900 dark:text-white"
            />
            <div className="flex items-center gap-2">
              {([90, 180] as const).map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setLockDays(d)}
                  className={`flex-1 rounded-xl py-2 text-xs font-bold cursor-pointer transition ${
                    lockDays === d
                      ? 'bg-[#14404E] text-white'
                      : 'border border-slate-200 bg-white text-[#14404E] dark:border-white/15 dark:bg-slate-900 dark:text-slate-200'
                  }`}
                >
                  Sceller {d} jours
                </button>
              ))}
            </div>
          </div>
          <textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            rows={2}
            placeholder="Lettre à votre futur vous…"
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-[#14404E] outline-none dark:border-white/15 dark:bg-slate-900 dark:text-white"
          />
          <button
            type="submit"
            className="inline-flex min-h-[40px] items-center gap-2 rounded-full bg-[#F5AA46] px-5 text-xs font-bold text-[#14404E] hover:bg-[#e59a35] cursor-pointer"
          >
            <Lock className="h-3.5 w-3.5" />
            <span>Sceller ma capsule</span>
          </button>
        </form>

        {capsules.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-slate-200 py-8 text-center text-xs text-slate-500 dark:border-white/15">
            Aucune capsule scellée pour {me?.fullName || 'ce membre'}.
          </p>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {capsules.map((cap: TimeCapsule) => {
              const isOpen = Boolean(cap.openedAt);
              const scoreDelta = (me?.performanceScore ?? cap.snapshotScore) - cap.snapshotScore;
              const sessDelta = currentSessions - cap.snapshotSessions;
              return (
                <div
                  key={cap.id}
                  className={`rounded-2xl border p-4 space-y-3 ${
                    isOpen
                      ? 'border-emerald-300 bg-emerald-50/50 dark:border-emerald-500/40 dark:bg-emerald-950/20'
                      : 'border-slate-200 bg-white dark:border-white/10 dark:bg-white/5'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-xs font-bold text-[#14404E] dark:text-white flex items-center gap-1.5">
                        {isOpen ? (
                          <LockOpen className="h-4 w-4 text-emerald-600" />
                        ) : (
                          <Lock className="h-4 w-4 text-[#F5AA46]" />
                        )}
                        {cap.targetGoal}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        Ouverture prévue : {formatDateShort(cap.unlockAt)} ({cap.lockDays} j)
                      </p>
                    </div>
                    {!isOpen && (
                      <button
                        type="button"
                        onClick={() => onOpenCapsule(cap.id)}
                        className="rounded-full bg-[#14404E] px-3 py-1 text-[11px] font-bold text-white hover:bg-[#1a5162] cursor-pointer shrink-0"
                      >
                        Ouvrir
                      </button>
                    )}
                  </div>

                  {isOpen ? (
                    <div className="space-y-2.5 text-xs">
                      <p className="italic text-slate-700 dark:text-slate-200">
                        « {cap.message} »
                      </p>
                      <div className="grid grid-cols-3 gap-2 text-center">
                        <div className="rounded-xl bg-white p-2 dark:bg-white/10">
                          <p className="text-[11px] text-slate-500">Score Perf.</p>
                          <p className="font-mono font-extrabold text-[#14404E] dark:text-white">
                            {cap.snapshotScore} → {me?.performanceScore ?? cap.snapshotScore}
                          </p>
                          <p className="text-[11px] font-bold text-emerald-600">
                            {scoreDelta >= 0 ? `+${scoreDelta}` : scoreDelta}
                          </p>
                        </div>
                        <div className="rounded-xl bg-white p-2 dark:bg-white/10">
                          <p className="text-[11px] text-slate-500">Séances</p>
                          <p className="font-mono font-extrabold text-[#14404E] dark:text-white">
                            {cap.snapshotSessions} → {currentSessions}
                          </p>
                          <p className="text-[11px] font-bold text-emerald-600">
                            {sessDelta >= 0 ? `+${sessDelta}` : sessDelta}
                          </p>
                        </div>
                        <div className="rounded-xl bg-white p-2 dark:bg-white/10">
                          <p className="text-[11px] text-slate-500">Records</p>
                          <p className="font-mono font-extrabold text-[#14404E] dark:text-white">
                            {cap.snapshotPrCount} → {currentPrCount}
                          </p>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <p className="text-xs text-slate-500">
                      Coffre scellé avec vos stats de départ : score {cap.snapshotScore}, {cap.snapshotSessions} présences, {cap.snapshotPrCount} PR.
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Tournoi Règles Mutantes */}
      <section className="rounded-3xl bg-[#14404E] p-6 text-white shadow-lg space-y-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-[#F5AA46]">
              <Dices className="h-4 w-4" />
              Générateur « Règles Mutantes »
            </p>
            <h3 className="mt-1 font-display text-2xl font-extrabold">
              Soirée arcade imprévisible chaque semaine
            </h3>
            <p className="text-xs text-white/75">
              Tirez un format inédit pour transformer une soirée Padel, Tennis ou Boxe en événement viral.
            </p>
          </div>
          <button
            type="button"
            onClick={onRollMutantRule}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full bg-[#F5AA46] px-5 text-xs font-extrabold text-[#14404E] hover:bg-[#e59a35] cursor-pointer shrink-0"
          >
            <Dices className="h-4 w-4" />
            <span>Tirer une règle mutante</span>
          </button>
        </div>

        {activeRule && (
          <div className="rounded-2xl border border-[#F5AA46]/60 bg-[#F5AA46]/15 p-4 space-y-1">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#F5AA46] flex items-center gap-1">
              <Zap className="h-3.5 w-3.5" />
              Règle active cette semaine
            </p>
            <p className="font-display text-lg font-extrabold">{activeRule.name}</p>
            <p className="text-xs text-white/85">{activeRule.tagline}</p>
          </div>
        )}

        {mutantRules.length === 0 ? (
          <div className="rounded-2xl bg-white/10 p-6 text-center text-xs text-white/75">
            Cliquez sur « Tirer une règle mutante » pour générer votre premier format arcade.
          </div>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {mutantRules.map((rule: MutantTournamentRule) => (
              <div
                key={rule.id}
                className={`rounded-2xl p-4 space-y-3 ${
                  rule.active ? 'bg-white text-[#14404E]' : 'bg-white/10 text-white'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-display text-base font-extrabold">{rule.name}</p>
                    <p className={`text-[11px] font-semibold ${rule.active ? 'text-[#F5AA46]' : 'text-[#F5AA46]'}`}>
                      {rule.formatLabel}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onActivateMutantRule(rule.id)}
                    className={`rounded-full px-3 py-1 text-[11px] font-bold cursor-pointer shrink-0 ${
                      rule.active
                        ? 'bg-[#14404E] text-white'
                        : 'bg-[#F5AA46] text-[#14404E] hover:bg-[#e59a35]'
                    }`}
                  >
                    {rule.active ? 'Active' : 'Activer'}
                  </button>
                </div>
                <ul className="space-y-1 text-xs opacity-90">
                  {rule.modifiers.map((mod, idx) => (
                    <li key={idx} className="flex items-start gap-1.5">
                      <Sparkles className="h-3.5 w-3.5 mt-0.5 shrink-0 text-[#F5AA46]" />
                      <span>{mod}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
