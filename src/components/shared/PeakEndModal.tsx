import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { CheckCircle2, Heart, Sparkles, Wind } from 'lucide-react';
import { Modal } from './UiPrimitives';
import {
  INVISIBLE_VICTORY_PRESETS,
  addInvisibleVictory,
  loadInvisibleVictories,
  type InvisibleVictoryEntry,
} from '../../utils/psychology';

interface PeakEndModalProps {
  open: boolean;
  onClose: () => void;
  memberId: string;
  sessionLabel?: string;
  onSaved?: (entry: InvisibleVictoryEntry) => void;
}

/**
 * Peak-End Rule closing ritual (5 seconds):
 * 1) A gentle visual breathing pause to close the session calmly.
 * 2) One-tap selection of an "invisible victory" to reinforce intrinsic motivation.
 */
export function PeakEndModal({
  open,
  onClose,
  memberId,
  sessionLabel,
  onSaved,
}: PeakEndModalProps) {
  const [step, setStep] = useState<'breathe' | 'victory' | 'done'>('breathe');
  const [breathPhase, setBreathPhase] = useState<'in' | 'out'>('in');
  const [selectedPreset, setSelectedPreset] = useState(INVISIBLE_VICTORY_PRESETS[0].id);
  const [note, setNote] = useState('');
  const [affirmation, setAffirmation] = useState('');
  const [recentCount, setRecentCount] = useState(0);

  useEffect(() => {
    if (!open) return;
    setStep('breathe');
    setBreathPhase('in');
    setNote('');
    setRecentCount(loadInvisibleVictories(memberId).length);
    const t1 = window.setTimeout(() => setBreathPhase('out'), 2500);
    const t2 = window.setTimeout(() => setStep('victory'), 5000);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [open, memberId]);

  const handleSave = () => {
    const preset =
      INVISIBLE_VICTORY_PRESETS.find((p) => p.id === selectedPreset) ||
      INVISIBLE_VICTORY_PRESETS[0];
    const entry = addInvisibleVictory(memberId, preset.id, preset.label, note);
    setAffirmation(preset.affirmation);
    setRecentCount((c) => c + 1);
    setStep('done');
    onSaved?.(entry);
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Clôture de séance · 5 secondes"
      subtitle={sessionLabel || 'Ancrer ce moment avant de repartir'}
      maxWidth="max-w-md"
    >
      {step === 'breathe' && (
        <div className="flex flex-col items-center text-center py-6 space-y-5">
          <div className="relative flex size-32 items-center justify-center">
            <motion.span
              animate={{ scale: breathPhase === 'in' ? 1.18 : 0.84, opacity: breathPhase === 'in' ? 0.38 : 0.16 }}
              transition={{ duration: 2.4, ease: [0.22, 1, 0.36, 1] }}
              className="absolute inset-0 rounded-full bg-apricot-400"
            />
            <motion.div
              animate={{ scale: breathPhase === 'in' ? 1.08 : 0.9 }}
              transition={{ duration: 2.4, ease: [0.22, 1, 0.36, 1] }}
              className="relative flex size-20 items-center justify-center rounded-full bg-petrol-800 text-apricot-400 shadow-lg"
            >
              <Wind className="size-8" />
            </motion.div>
          </div>
          <div className="space-y-1">
            <p className="font-display text-lg font-bold text-petrol-900 dark:text-white">
              {breathPhase === 'in' ? 'Inspirez doucement…' : 'Expirez et relâchez…'}
            </p>
            <p className="text-sm text-petrol-600 dark:text-slate-300">
              Votre séance s’est achevée. Prenez un instant pour la laisser s’ancrer.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setStep('victory')}
            className="min-h-[44px] rounded-full border border-petrol-900/15 px-5 py-2 text-sm font-semibold text-petrol-800 hover:bg-petrol-50 dark:border-white/15 dark:text-slate-200 dark:hover:bg-white/10 cursor-pointer"
          >
            Passer à ma victoire
          </button>
        </div>
      )}

      {step === 'victory' && (
        <div className="space-y-4">
          <div className="space-y-1">
            <p className="font-display text-base font-bold text-petrol-900 dark:text-white">
              Quelle est votre victoire invisible aujourd’hui ?
            </p>
            <p className="text-xs sm:text-sm text-petrol-600 dark:text-slate-300">
              Visible uniquement par vous · aucune comparaison, aucun classement.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-2">
            {INVISIBLE_VICTORY_PRESETS.map((preset) => {
              const selected = selectedPreset === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => setSelectedPreset(preset.id)}
                  aria-pressed={selected}
                  className={`flex min-h-[46px] items-center justify-between gap-3 rounded-2xl border px-4 py-2.5 text-start text-sm font-medium transition-colors cursor-pointer ${
                    selected
                      ? 'border-petrol-800 bg-petrol-800 text-white dark:border-apricot-400 dark:bg-apricot-500/20 dark:text-white'
                      : 'border-petrol-900/10 bg-white text-petrol-900 hover:bg-petrol-50 dark:border-white/10 dark:bg-white/5 dark:text-slate-200 dark:hover:bg-white/10'
                  }`}
                >
                  <span>{preset.label}</span>
                  {selected && (
                    <CheckCircle2 className="size-4 shrink-0 text-apricot-400" />
                  )}
                </button>
              );
            })}
          </div>

          <div>
            <label htmlFor="peak-end-note" className="field-label">
              Un mot pour votre moi futur (optionnel)
            </label>
            <input
              id="peak-end-note"
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Ex. J’avais la tête lourde, je repars léger."
              maxLength={140}
              className="field-input"
            />
          </div>

          <div className="flex flex-wrap justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] rounded-full border border-petrol-900/15 px-4 text-sm font-semibold text-petrol-800 hover:bg-petrol-50 dark:border-white/15 dark:text-slate-200 cursor-pointer"
            >
              Plus tard
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-petrol-800 px-5 text-sm font-bold text-white hover:bg-petrol-700 cursor-pointer"
            >
              <Sparkles className="size-4 text-apricot-400" />
              <span>Enregistrer</span>
            </button>
          </div>
        </div>
      )}

      {step === 'done' && (
        <div className="flex flex-col items-center text-center py-6 space-y-4">
          <div className="flex size-16 items-center justify-center rounded-full bg-apricot-100 text-apricot-600 dark:bg-apricot-500/20 dark:text-apricot-400">
            <Heart className="size-8" />
          </div>
          <div className="space-y-1.5">
            <p className="font-display text-lg font-bold text-petrol-900 dark:text-white">
              C’est gravé dans votre journal
            </p>
            <p className="max-w-xs text-sm text-petrol-700 dark:text-slate-300">
              {affirmation}
            </p>
            <p className="text-xs font-semibold text-petrol-600 dark:text-apricot-300 tabular-nums pt-1">
              {recentCount} victoire{recentCount > 1 ? 's' : ''} invisible{recentCount > 1 ? 's' : ''} accumulée{recentCount > 1 ? 's' : ''}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] rounded-full bg-petrol-800 px-6 text-sm font-bold text-white hover:bg-petrol-700 cursor-pointer"
          >
            Terminer
          </button>
        </div>
      )}
    </Modal>
  );
}
