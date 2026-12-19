import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { CheckCircle2, MapPin, Printer, QrCode, Sparkles } from 'lucide-react';
import { THEME_ASSETS } from '../../data/themeAssets';
import {
  GUERRILLA_SPOTS,
  playJoyChime,
  type GuerrillaSpot,
} from '../../utils/joyLab';

const HORMONE_LABEL: Record<GuerrillaSpot['hormone'], string> = {
  dopamine: 'Dopamine',
  ocytocine: 'Ocytocine',
  endorphine: 'Endorphines',
  serotonine: 'Sérotonine',
};

export function GuerrillaQrPanel({
  unlockedSpotIds,
  onUnlockSpot,
  isStaff = false,
}: {
  unlockedSpotIds: string[];
  onUnlockSpot: (spotId: string) => void;
  isStaff?: boolean;
}) {
  const [selectedSpot, setSelectedSpot] = useState<GuerrillaSpot>(GUERRILLA_SPOTS[0]);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');

  useEffect(() => {
    let active = true;
    const baseUrl =
      typeof window !== 'undefined' ? `${window.location.origin}${window.location.pathname}` : 'https://pulseclub.app/';
    const payload = `${baseUrl}?guerrilla=${encodeURIComponent(selectedSpot.id)}`;
    void QRCode.toDataURL(payload, { width: 220, margin: 1, color: { dark: '#14404E', light: '#FFFFFF' } })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {
        if (active) setQrDataUrl('');
      });
    return () => {
      active = false;
    };
  }, [selectedSpot.id]);

  const unlockedCount = unlockedSpotIds.length;
  const pct = Math.round((unlockedCount / GUERRILLA_SPOTS.length) * 100);

  const handleComplete = (spotId: string) => {
    if (unlockedSpotIds.includes(spotId)) return;
    playJoyChime('unlock');
    onUnlockSpot(spotId);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 dark:border-white/10 dark:bg-[#0D2E38]">
        <div className="flex items-center gap-3 min-w-0">
          <img
            src={THEME_ASSETS.joyGuerrilla}
            alt="Parcours découverte du club"
            referrerPolicy="no-referrer"
            className="hidden sm:block h-16 w-20 shrink-0 rounded-xl object-cover border border-slate-200/80 dark:border-white/10"
          />
          <div className="min-w-0">
          <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-apricot-700 dark:text-apricot-300">
            <QrCode className="h-3.5 w-3.5" />
            Guerrilla Marketing de Quartier
          </p>
          <h3 className="font-display text-lg font-extrabold text-petrol-950 dark:text-white">
            Stickers QR cachés dans le club ({unlockedCount}/{GUERRILLA_SPOTS.length})
          </h3>
          <p className="text-xs text-slate-600 dark:text-slate-300">
            Un scan aux endroits où l’inertie frappe = 30 s de défi joyeux + capsule secrète.
          </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="rounded-full bg-petrol-800 px-3 py-1.5 text-xs font-extrabold tabular-nums text-white">
            {pct}% exploré
          </span>
          {isStaff && (
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3.5 text-xs font-bold text-petrol-800 hover:bg-slate-100 cursor-pointer dark:border-white/15 dark:bg-white/10 dark:text-white"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>Imprimer</span>
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:col-span-7">
          {GUERRILLA_SPOTS.map((spot) => {
            const unlocked = unlockedSpotIds.includes(spot.id);
            const selected = selectedSpot.id === spot.id;
            return (
              <button
                key={spot.id}
                type="button"
                onClick={() => setSelectedSpot(spot)}
                className={`flex flex-col items-start gap-1 rounded-2xl border p-3.5 text-start transition cursor-pointer ${
                  selected
                    ? 'border-[#14404E] bg-[#14404E] text-white dark:border-[#F5AA46] dark:bg-[#F5AA46]/20'
                    : 'border-slate-200 bg-white text-petrol-950 hover:bg-slate-50 dark:border-white/10 dark:bg-white/5 dark:text-white'
                }`}
              >
                <div className="flex w-full items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold opacity-80">
                    <MapPin className="h-3 w-3" />
                    {spot.location}
                  </span>
                  {unlocked && (
                    <CheckCircle2
                      className={`h-4 w-4 shrink-0 ${selected ? 'text-[#F5AA46]' : 'text-emerald-600'}`}
                    />
                  )}
                </div>
                <span className="font-display text-sm font-extrabold">{spot.challengeTitle}</span>
                <span className="text-[11px] opacity-80">
                  {spot.durationSec}s · {HORMONE_LABEL[spot.hormone]}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-col items-center justify-between rounded-3xl border border-slate-200 bg-white p-5 text-center shadow-sm lg:col-span-5 dark:border-white/10 dark:bg-[#0D2E38]">
          <div>
            <span className="inline-flex items-center gap-1 rounded-full bg-apricot-100 px-3 py-1 text-[11px] font-bold text-apricot-800 dark:bg-apricot-500/20 dark:text-apricot-300">
              <Sparkles className="h-3 w-3" />
              {selectedSpot.zoneLabel}
            </span>
            <h4 className="mt-2 font-display text-lg font-extrabold text-petrol-950 dark:text-white">
              {selectedSpot.challengeTitle}
            </h4>
            <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              {selectedSpot.challengePrompt}
            </p>
          </div>

          {qrDataUrl && (
            <div className="my-4 rounded-2xl border-2 border-dashed border-petrol-200 bg-white p-2.5">
              <img
referrerPolicy="no-referrer"                 src={qrDataUrl}
                alt={`QR sticker ${selectedSpot.location}`}
                className="h-36 w-36 object-contain"
              />
            </div>
          )}

          <div className="w-full space-y-2">
            <p className="text-[11px] font-semibold text-petrol-700 dark:text-apricot-200">
              Récompense : {selectedSpot.secretReward}
            </p>
            <button
              type="button"
              onClick={() => handleComplete(selectedSpot.id)}
              disabled={unlockedSpotIds.includes(selectedSpot.id)}
              className="w-full min-h-[44px] rounded-full bg-[#14404E] px-5 text-xs font-extrabold text-white hover:bg-[#1E5666] disabled:bg-emerald-600 disabled:text-white transition cursor-pointer"
            >
              {unlockedSpotIds.includes(selectedSpot.id)
                ? 'Capsule débloquée ✓'
                : 'Simuler le scan & valider (30s)'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
