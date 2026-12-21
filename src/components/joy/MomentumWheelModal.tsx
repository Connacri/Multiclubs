import { useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, Copy, Gift, Sparkles, X } from 'lucide-react';
import {
  MOMENTUM_WHEEL_PRIZES,
  playJoyChime,
  spinMomentumWheel,
  type MomentumPrize,
} from '../../utils/joyLab';

export function MomentumWheelModal({
  open,
  onClose,
  canSpinToday,
  lastPrize,
  onPrizeWon,
}: {
  open: boolean;
  onClose: () => void;
  canSpinToday: boolean;
  lastPrize: MomentumPrize | null;
  onPrizeWon: (prize: MomentumPrize) => void;
}) {
  const [spinning, setSpinning] = useState(false);
  const [rotation, setRotation] = useState(0);
  const [wonPrize, setWonPrize] = useState<MomentumPrize | null>(null);
  const [copied, setCopied] = useState(false);

  if (!open) return null;

  const displayedPrize = wonPrize || (!canSpinToday ? lastPrize : null);
  const sliceDeg = 360 / MOMENTUM_WHEEL_PRIZES.length;

  const handleSpin = () => {
    if (spinning || !canSpinToday) return;
    setSpinning(true);
    setWonPrize(null);
    playJoyChime('spin');
    const { prize, index } = spinMomentumWheel();
    const targetSliceCenter = index * sliceDeg + sliceDeg / 2;
    const nextRotation = rotation + 360 * 5 + (360 - targetSliceCenter);
    setRotation(nextRotation);
    window.setTimeout(() => {
      setSpinning(false);
      setWonPrize(prize);
      playJoyChime('unlock');
      onPrizeWon(prize);
    }, 2400);
  };

  const handleCopyInvite = (code: string) => {
    if (navigator.clipboard?.writeText) {
      void navigator.clipboard.writeText(code).catch(() => {});
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };

  const conicGradient = MOMENTUM_WHEEL_PRIZES.map(
    (p, i) => `${p.color} ${i * sliceDeg}deg ${(i + 1) * sliceDeg}deg`
  ).join(', ');

  if (typeof document === 'undefined') return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center overflow-y-auto bg-petrol-950/70 p-4 backdrop-blur-sm [padding-bottom:max(1rem,env(safe-area-inset-bottom))]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="momentum-wheel-title"
      onClick={onClose}
    >
      <div
        className="relative my-auto w-full max-w-md max-h-[calc(100dvh-2rem)] overflow-y-auto rounded-3xl bg-white p-6 text-petrol-950 shadow-2xl dark:bg-[#0D2E38] dark:text-white"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Fermer la Roue d’Élan"
          className="absolute end-4 top-4 flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 text-petrol-800 hover:bg-slate-200 dark:bg-white/10 dark:text-white cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-apricot-100 px-3 py-1 text-[11px] font-bold text-apricot-800 dark:bg-apricot-500/20 dark:text-apricot-300">
            <Sparkles className="h-3.5 w-3.5" />
            100 % positif · Zéro perdant
          </span>
          <h2 id="momentum-wheel-title" className="mt-2 font-display text-2xl font-extrabold">
            Roue d’Élan du Bon Moment
          </h2>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
            Une surprise bienveillante par jour pour célébrer ta présence (dopamine éthique).
          </p>
        </div>

        {/* Wheel */}
        <div className="relative mx-auto mt-6 h-56 w-56">
          <div
            aria-hidden="true"
            className="absolute left-1/2 -top-2 z-20 -translate-x-1/2 border-x-[10px] border-t-[18px] border-x-transparent border-t-[#14404E] dark:border-t-[#F5AA46]"
          />
          <div
            className="relative h-full w-full rounded-full border-4 border-white shadow-xl transition-transform duration-[2300ms] ease-out dark:border-white/20"
            style={{
              background: `conic-gradient(${conicGradient})`,
              transform: `rotate(${rotation}deg)`,
            }}
          >
            {MOMENTUM_WHEEL_PRIZES.map((p, idx) => {
              const angle = idx * sliceDeg + sliceDeg / 2;
              return (
                <span
                  key={p.id}
                  className="pointer-events-none absolute left-1/2 top-1/2 w-24 origin-left text-end text-[11px] font-extrabold text-white drop-shadow-sm"
                  style={{
                    transform: `translateY(-50%) rotate(${angle - 90}deg) translateX(12px)`,
                  }}
                >
                  {p.shortLabel}
                </span>
              );
            })}
          </div>
          <div className="absolute left-1/2 top-1/2 z-10 flex h-12 w-12 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-4 border-white bg-[#14404E] text-[#F5AA46] shadow-md">
            <Gift className="h-5 w-5" />
          </div>
        </div>

        {/* Result or CTA */}
        <div className="mt-6">
          {displayedPrize ? (
            <div className="rounded-2xl border border-apricot-200 bg-apricot-50 p-4 text-center dark:border-apricot-400/30 dark:bg-apricot-500/10">
              <p className="text-[11px] font-bold uppercase tracking-wider text-apricot-700 dark:text-apricot-300">
                {displayedPrize.hormone} · Cadeau du jour
              </p>
              <h3 className="mt-1 font-display text-lg font-extrabold text-petrol-950 dark:text-white">
                {displayedPrize.label}
              </h3>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                {displayedPrize.detail}
              </p>
              {displayedPrize.shareableCode && (
                <button
                  type="button"
                  onClick={() => handleCopyInvite(displayedPrize.shareableCode!)}
                  className="mt-3 inline-flex min-h-[40px] items-center gap-2 rounded-full bg-petrol-800 px-4 text-xs font-extrabold text-white hover:bg-petrol-700 cursor-pointer"
                >
                  {copied ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-apricot-300" />
                      <span>Code copié : {displayedPrize.shareableCode}</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5 text-apricot-300" />
                      <span>Partager {displayedPrize.shareableCode}</span>
                    </>
                  )}
                </button>
              )}
            </div>
          ) : (
            <button
              type="button"
              disabled={spinning}
              onClick={handleSpin}
              className="w-full min-h-[48px] rounded-full bg-[#F5AA46] px-6 text-sm font-extrabold text-[#0B242C] shadow-md hover:bg-[#F7BA66] disabled:opacity-60 transition cursor-pointer"
            >
              {spinning ? 'La roue tourne…' : 'Lancer ma Roue d’Élan'}
            </button>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}
