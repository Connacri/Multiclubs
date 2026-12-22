import React from 'react';
import { Check, Palette, RotateCcw, Sparkles } from 'lucide-react';
import { useAppearance } from '../../contexts/AppearanceContext';
import { useFirebase } from '../../contexts/FirebaseContext';
import {
  AD_APPEARANCE_PRESETS,
  CARD_APPEARANCE_PRESETS,
  PROFILE_APPEARANCE_PRESETS,
  type AdAppearanceId,
  type CardAppearanceId,
  type ProfileAppearanceId,
} from '../../utils/appearancePresets';
import { Modal } from './UiPrimitives';

function ProfileMiniPreview({ id }: { id: ProfileAppearanceId }) {
  if (id === 'split_blur') {
    return (
      <div className="h-14 w-full rounded-xl overflow-hidden grid grid-cols-12 border border-[#1E223D]/10 dark:border-[#E6D5B7]/12 bg-[#FFFDF9] dark:bg-[#171A30]">
        <div className="col-span-7 p-2 flex flex-col justify-between">
          <div className="h-3.5 w-3.5 rounded-full bg-[#1E223D] dark:bg-[#E6D5B7]" />
          <div className="space-y-1">
            <div className="h-1.5 w-10 rounded-full bg-[#1E223D]/80 dark:bg-[#E6D5B7]" />
            <div className="h-1 w-7 rounded-full bg-[#6A6D85]/45" />
          </div>
        </div>
        <div className="col-span-5 bg-gradient-to-br from-[#343B67] via-[#1E223D] to-[#F54F1B]/80 relative">
          <div className="absolute inset-0 bg-gradient-to-r from-[#FFFDF9] via-transparent to-transparent dark:from-[#171A30]" />
        </div>
      </div>
    );
  }
  if (id === 'framed_card') {
    return (
      <div className="h-14 w-full rounded-xl p-1.5 flex flex-col gap-1 border border-[#1E223D]/10 dark:border-[#E6D5B7]/12 bg-[#FFFDF9] dark:bg-[#171A30]">
        <div className="flex-1 rounded-lg bg-gradient-to-br from-[#1E223D] to-[#464F85]" />
        <div className="flex items-center justify-between px-0.5">
          <div className="h-1.5 w-10 rounded-full bg-[#1E223D] dark:bg-[#E6D5B7]" />
          <div className="h-2.5 w-6 rounded-full bg-[#F54F1B]" />
        </div>
      </div>
    );
  }
  if (id === 'glass_immersive') {
    return (
      <div className="h-14 w-full rounded-xl overflow-hidden relative bg-gradient-to-br from-[#1E223D] via-[#343B67] to-[#F54F1B]/75 flex items-end p-2 border border-[#E6D5B7]/20">
        <div className="w-full flex items-center justify-between gap-2 backdrop-blur-xs bg-[#14172B]/40 rounded-lg px-2 py-1">
          <div className="h-1.5 w-9 rounded-full bg-white" />
          <div className="h-2.5 w-6 rounded-full bg-[#E6D5B7]" />
        </div>
      </div>
    );
  }
  return (
    <div className="h-14 w-full rounded-xl overflow-hidden border border-[#1E223D]/10 dark:border-[#E6D5B7]/12 bg-[#FFFDF9] dark:bg-[#171A30] flex flex-col">
      <div className="h-7 bg-gradient-to-r from-[#1E223D] via-[#343B67] to-[#F54F1B]/75 relative">
        <div className="absolute inset-0 bg-gradient-to-t from-[#FFFDF9] via-transparent to-transparent dark:from-[#171A30]" />
      </div>
      <div className="px-2 -mt-2.5 flex items-end justify-between relative">
        <div className="h-4.5 w-4.5 rounded-full bg-[#F54F1B] ring-2 ring-[#FFFDF9] dark:ring-[#171A30]" />
        <div className="h-2.5 w-7 rounded-full bg-[#1E223D] dark:bg-[#E6D5B7]" />
      </div>
    </div>
  );
}

function CardMiniPreview({ id }: { id: CardAppearanceId }) {
  if (id === 'liquid_wave') {
    return (
      <div className="h-14 w-full rounded-xl overflow-hidden relative bg-[#14172B] border border-[#E6D5B7]/15">
        <div className="absolute inset-x-0 bottom-0 h-7 bg-[#F54F1B] rounded-t-[100%]" />
        <span className="absolute inset-0 flex items-center justify-center text-[10px] font-extrabold text-[#E6D5B7]">
          68%
        </span>
      </div>
    );
  }
  if (id === 'glass_soft') {
    return (
      <div className="h-14 w-full rounded-xl overflow-hidden relative bg-gradient-to-br from-[#F4EAD7] via-[#FFFDF9] to-[#F54F1B]/20 dark:from-[#1E223D] dark:via-[#272C4E] dark:to-[#F54F1B]/25 border border-[#1E223D]/10 dark:border-[#E6D5B7]/18 p-2 flex items-center justify-center">
        <div className="h-full w-full rounded-lg bg-white/60 dark:bg-white/10 backdrop-blur-sm flex items-center justify-center text-[10px] font-bold text-[#1E223D] dark:text-[#E6D5B7]">
          Halo
        </div>
      </div>
    );
  }
  if (id === 'minimal_flat') {
    return (
      <div className="h-14 w-full rounded-xl bg-[#FFFDF9] dark:bg-[#1E223D] border border-[#1E223D]/15 dark:border-[#E6D5B7]/18 p-2 flex flex-col justify-between">
        <div className="h-1.5 w-8 rounded-full bg-[#1E223D]/80 dark:bg-[#E6D5B7]/80" />
        <div className="h-2.5 w-full rounded-md bg-[#F4EAD7] dark:bg-white/10" />
      </div>
    );
  }
  return (
    <div className="h-14 w-full rounded-xl overflow-hidden relative bg-[#1E223D] pc-hatch-surface-dark border border-[#E6D5B7]/15 p-2 flex items-end">
      <svg viewBox="0 0 100 34" className="h-7 w-full">
        <path d="M0 28 C25 18, 42 26, 62 12 C80 2, 92 14, 100 8" fill="none" stroke="#F54F1B" strokeWidth="3" strokeLinecap="round" />
        <circle cx="62" cy="12" r="4" fill="#F54F1B" stroke="#E6D5B7" strokeWidth="2" />
      </svg>
    </div>
  );
}

function AdMiniPreview({ id }: { id: AdAppearanceId }) {
  if (id === 'ticket_split') {
    return (
      <div className="h-14 w-full rounded-xl overflow-hidden grid grid-cols-12 border border-[#1E223D]/10 dark:border-[#E6D5B7]/14 bg-[#FFFDF9] dark:bg-[#1E223D]">
        <div className="col-span-7 p-2 flex flex-col justify-between border-e border-[#1E223D]/10 dark:border-[#E6D5B7]/14">
          <div className="h-2 w-8 rounded-full bg-[#1E223D] dark:bg-[#E6D5B7]" />
          <div className="h-1 w-10 rounded-full bg-[#6A6D85]/50" />
        </div>
        <div className="col-span-5 relative bg-[#FAF5EB] dark:bg-[#14172B] flex items-end justify-end p-1.5">
          <div className="h-6 w-6 rounded-full bg-[#F54F1B] blur-[2px] opacity-85" />
        </div>
      </div>
    );
  }
  if (id === 'glass_overlay') {
    return (
      <div className="h-14 w-full rounded-xl overflow-hidden relative bg-gradient-to-br from-[#1E223D] to-[#464F85] flex items-end p-1.5 border border-[#E6D5B7]/16">
        <div className="w-full rounded-lg bg-[#14172B]/50 backdrop-blur-xs px-2 py-1 flex items-center justify-between">
          <div className="h-1.5 w-8 rounded-full bg-white" />
          <div className="h-2 w-5 rounded-full bg-[#E6D5B7]" />
        </div>
      </div>
    );
  }
  if (id === 'bold_orange') {
    return (
      <div className="h-14 w-full rounded-xl bg-gradient-to-r from-[#F54F1B] to-[#FF6C3D] p-2 flex items-center justify-between">
        <div className="h-2 w-10 rounded-full bg-[#111324]" />
        <div className="h-4 w-7 rounded-full bg-[#1E223D]" />
      </div>
    );
  }
  return (
    <div className="h-14 w-full rounded-xl overflow-hidden grid grid-cols-12 border border-[#1E223D]/10 dark:border-[#E6D5B7]/14 bg-[#FFFDF9] dark:bg-[#1E223D]">
      <div className="col-span-7 p-2 flex flex-col justify-between">
        <div className="h-1.5 w-9 rounded-full bg-[#1E223D] dark:bg-[#E6D5B7]" />
        <div className="h-2.5 w-7 rounded-full bg-[#F54F1B]" />
      </div>
      <div className="col-span-5 bg-[#343B67]" />
    </div>
  );
}

/**
 * Interactive Appearance Customizer Panel — lets ANY user choose their Profile/Club layout,
 * Cards & Widgets design, Ad campaign presentation, and Animated Card Backgrounds.
 */
export function AppearanceSelectorPanel({
  scope = 'all',
  clubId,
  adId,
  compact = false,
}: {
  scope?: 'all' | 'profile' | 'club' | 'cards' | 'ads';
  clubId?: string;
  adId?: string;
  compact?: boolean;
}) {
  const { user } = useFirebase();
  const {
    prefs,
    setProfileStyle,
    setCardStyle,
    setAdStyle,
    setAnimatedBg,
    getClubStyle,
    setClubStyle,
    getAdCardStyle,
    setAdCardStyle,
    resetDefaults,
  } = useAppearance();

  const activeProfile: ProfileAppearanceId = clubId ? getClubStyle(clubId) : prefs.profileStyle;
  const activeAd: AdAppearanceId = adId ? getAdCardStyle(adId) : prefs.adStyle;

  const showProfile = scope === 'all' || scope === 'profile' || scope === 'club';
  const showCards = scope === 'all' || scope === 'cards';
  const showAds = scope === 'all' || scope === 'ads';

  if (!user) return null;

  return (
    <div className={`space-y-5 ${compact ? '' : 'card-porcelain rounded-[26px] p-4 sm:p-5'}`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#F4EAD7] text-[#1E223D] dark:bg-white/10 dark:text-[#E6D5B7]">
            <Palette className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <h3 className="font-display text-sm sm:text-base font-extrabold text-[#1E223D] dark:text-white truncate">
              {scope === 'club'
                ? 'Apparence de cette page club'
                : scope === 'ads'
                  ? 'Apparence des publicités'
                  : 'Apparence personnalisée'}
            </h3>
            <p className="text-xs text-[#6A6D85] dark:text-[#E6D5B7]/75 truncate">
              Choisissez le style des profils, cards, widgets et pubs — appliqué immédiatement.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={resetDefaults}
          className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-[#1E223D]/15 px-3 text-xs font-semibold text-[#1E223D] hover:bg-[#F4EAD7] dark:border-[#E6D5B7]/20 dark:text-[#E6D5B7] dark:hover:bg-white/10 cursor-pointer whitespace-nowrap"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>Réinitialiser</span>
        </button>
      </div>

      {showProfile && (
        <div className="space-y-2.5">
          <p className="text-xs font-bold text-[#1E223D] dark:text-[#E6D5B7]">
            {scope === 'club' ? 'Mise en page du club' : 'Style des profils & pages clubs'}
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {PROFILE_APPEARANCE_PRESETS.map((preset) => {
              const selected = activeProfile === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => {
                    if (clubId) setClubStyle(clubId, preset.id);
                    else setProfileStyle(preset.id);
                  }}
                  className={`rounded-2xl border p-2.5 text-start transition-all cursor-pointer space-y-2 ${
                    selected
                      ? 'border-[#F54F1B] bg-[#FAF5EB] ring-2 ring-[#F54F1B]/30 dark:bg-[#F54F1B]/12'
                      : 'border-[#1E223D]/10 bg-white hover:border-[#1E223D]/30 dark:border-[#E6D5B7]/12 dark:bg-[#171A30]'
                  }`}
                >
                  <ProfileMiniPreview id={preset.id} />
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-xs font-bold text-[#1E223D] dark:text-white truncate">
                      {preset.shortLabel}
                    </span>
                    {selected && <Check className="h-3.5 w-3.5 shrink-0 text-[#F54F1B]" />}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {showCards && (
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-bold text-[#1E223D] dark:text-[#E6D5B7]">
              Style des cards & widgets
            </p>
            <button
              type="button"
              role="switch"
              aria-checked={prefs.animatedBg}
              onClick={() => setAnimatedBg(!prefs.animatedBg)}
              className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-full px-3 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                prefs.animatedBg
                  ? 'bg-[#1E223D] text-[#E6D5B7] dark:bg-[#F54F1B] dark:text-[#111324]'
                  : 'bg-[#EFE5D3] text-[#1E223D] dark:bg-white/10 dark:text-[#E6D5B7]'
              }`}
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>Fonds animés {prefs.animatedBg ? 'actifs' : 'désactivés'}</span>
            </button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {CARD_APPEARANCE_PRESETS.map((preset) => {
              const selected = prefs.cardStyle === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => setCardStyle(preset.id)}
                  className={`rounded-2xl border p-2.5 text-start transition-all cursor-pointer space-y-2 ${
                    selected
                      ? 'border-[#F54F1B] bg-[#FAF5EB] ring-2 ring-[#F54F1B]/30 dark:bg-[#F54F1B]/12'
                      : 'border-[#1E223D]/10 bg-white hover:border-[#1E223D]/30 dark:border-[#E6D5B7]/12 dark:bg-[#171A30]'
                  }`}
                >
                  <CardMiniPreview id={preset.id} />
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-xs font-bold text-[#1E223D] dark:text-white truncate">
                      {preset.shortLabel}
                    </span>
                    {selected && <Check className="h-3.5 w-3.5 shrink-0 text-[#F54F1B]" />}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {showAds && (
        <div className="space-y-2.5">
          <p className="text-xs font-bold text-[#1E223D] dark:text-[#E6D5B7]">
            Style des publicités & annonces
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {AD_APPEARANCE_PRESETS.map((preset) => {
              const selected = activeAd === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => {
                    if (adId) setAdCardStyle(adId, preset.id);
                    else setAdStyle(preset.id);
                  }}
                  className={`rounded-2xl border p-2.5 text-start transition-all cursor-pointer space-y-2 ${
                    selected
                      ? 'border-[#F54F1B] bg-[#FAF5EB] ring-2 ring-[#F54F1B]/30 dark:bg-[#F54F1B]/12'
                      : 'border-[#1E223D]/10 bg-white hover:border-[#1E223D]/30 dark:border-[#E6D5B7]/12 dark:bg-[#171A30]'
                  }`}
                >
                  <AdMiniPreview id={preset.id} />
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-xs font-bold text-[#1E223D] dark:text-white truncate">
                      {preset.shortLabel}
                    </span>
                    {selected && <Check className="h-3.5 w-3.5 shrink-0 text-[#F54F1B]" />}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

export function AppearanceStudioModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { user } = useFirebase();
  if (!user) return null;
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Studio d’apparence"
      subtitle="Personnalisez vos profils, cards, widgets, publicités et animations de fond."
      maxWidth="max-w-2xl"
    >
      <AppearanceSelectorPanel scope="all" compact />
    </Modal>
  );
}
