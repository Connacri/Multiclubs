import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowUpRight, Clock, Megaphone, Tag, X } from 'lucide-react';
import type { AdAudience, AdCampaign } from '../../types/pulseclub';
import { getActiveAdsForProfile } from '../../data/adsConfig';
import { EASE_SMOOTH } from './UiPrimitives';

interface TimedAdOverlayProps {
  ads?: AdCampaign[];
  audience: AdAudience;
  clubId?: string;
  /** Optional explicit ad to preview immediately (ignores sessionStorage dismissal). */
  previewAd?: AdCampaign | null;
  onClosePreview?: () => void;
  onClickAd?: (adId: string) => void;
  onOpenAdDetail?: (adId: string) => void;
}

const SEEN_PREFIX = 'pulseclub_timed_ad_seen_v1_';

function hasSeenAd(audience: AdAudience, adId: string): boolean {
  try {
    return window.sessionStorage.getItem(`${SEEN_PREFIX}${audience}_${adId}`) === '1';
  } catch {
    return false;
  }
}

function markSeenAd(audience: AdAudience, adId: string): void {
  try {
    window.sessionStorage.setItem(`${SEEN_PREFIX}${audience}_${adId}`, '1');
  } catch {
    // ignore storage errors
  }
}

/**
 * Displays active published ads configured as 'interstitial' or 'fullscreen_timed'
 * on the targeted role's homepage, complete with countdown timer, progress bar,
 * CTA action, and clean dismiss/auto-close.
 */
export function TimedAdOverlay({
  ads = [],
  audience,
  clubId,
  previewAd = null,
  onClosePreview,
  onClickAd,
  onOpenAdDetail,
}: TimedAdOverlayProps) {
  const [dismissedIds, setDismissedIds] = useState<string[]>([]);

  const autoCandidate = useMemo(() => {
    if (previewAd) return previewAd;
    const active = getActiveAdsForProfile(ads, audience, clubId);
    const timed = active.filter(
      (a) => a.displayMode === 'fullscreen_timed' || a.displayMode === 'interstitial'
    );
    // Prioritize fullscreen_timed first, then interstitial
    timed.sort((a, b) => {
      const rank = (m?: AdCampaign['displayMode']) => (m === 'fullscreen_timed' ? 0 : 1);
      return rank(a.displayMode) - rank(b.displayMode);
    });
    return timed.find(
      (a) => !dismissedIds.includes(a.id) && !hasSeenAd(audience, a.id)
    ) || null;
  }, [ads, audience, clubId, dismissedIds, previewAd]);

  const activeAd = previewAd || autoCandidate;
  const durationSec = Math.max(
    3,
    Math.min(30, Math.round(activeAd?.displayDurationSec || 6))
  );
  const [remainingSec, setRemainingSec] = useState<number>(durationSec);

  useEffect(() => {
    if (!activeAd) return;
    setRemainingSec(durationSec);
    const timer = window.setInterval(() => {
      setRemainingSec((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [activeAd?.id, durationSec]);

  const dismiss = () => {
    if (!activeAd) return;
    if (previewAd) {
      onClosePreview?.();
      return;
    }
    markSeenAd(audience, activeAd.id);
    setDismissedIds((prev) => (prev.includes(activeAd.id) ? prev : [...prev, activeAd.id]));
  };

  // Auto-close smoothly once countdown completes
  useEffect(() => {
    if (activeAd && remainingSec === 0) {
      const id = window.setTimeout(() => {
        dismiss();
      }, 350);
      return () => window.clearTimeout(id);
    }
    return undefined;
  }, [activeAd?.id, remainingSec]);

  const openTarget = () => {
    if (!activeAd) return;
    onClickAd?.(activeAd.id);
    dismiss();
    onOpenAdDetail?.(activeAd.id);
  };

  const progressPct = Math.max(
    0,
    Math.min(100, ((durationSec - remainingSec) / Math.max(1, durationSec)) * 100)
  );
  const isFullscreen = activeAd?.displayMode === 'fullscreen_timed';

  if (typeof document === 'undefined') return null;

  return createPortal(
    <AnimatePresence>
      {activeAd && (
        <motion.div
          key={activeAd.id}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25, ease: EASE_SMOOTH }}
          role="dialog"
          aria-modal="true"
          aria-label={`Annonce sponsorisée : ${activeAd.title}`}
          className={
            isFullscreen
              ? 'fixed inset-0 z-[120] flex flex-col justify-between bg-petrol-950 text-white overflow-hidden'
              : 'fixed inset-0 z-[120] flex items-center justify-center p-4 bg-petrol-950/70 backdrop-blur-md'
          }
        >
          {isFullscreen ? (
            <>
              {/* Fullscreen background artwork */}
              {activeAd.imageUrl && (
                <img
                  referrerPolicy="no-referrer"
                  src={activeAd.imageUrl}
                  alt={activeAd.title}
                  className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-55"
                />
              )}
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-petrol-950 via-petrol-950/55 to-petrol-950/75" />

              {/* Progress bar */}
              <div className="relative z-10 h-1.5 w-full bg-white/15">
                <div
                  className="h-full bg-apricot-400 transition-all duration-1000 ease-linear"
                  style={{ width: `${progressPct}%` }}
                />
              </div>

              {/* Top controls */}
              <div className="relative z-10 flex items-center justify-between gap-3 px-4 sm:px-8 pt-4">
                <div className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3.5 py-1.5 text-xs font-bold text-white backdrop-blur-md">
                  <Megaphone className="h-3.5 w-3.5 text-apricot-400" />
                  <span>Sponsorisé · {activeAd.advertiserName}</span>
                </div>

                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-petrol-950/80 border border-white/20 px-3 py-1.5 font-mono text-xs font-bold text-apricot-300 tabular-nums">
                    <Clock className="h-3.5 w-3.5" />
                    {remainingSec > 0 ? `${remainingSec}s` : 'Fin'}
                  </span>
                  <button
                    type="button"
                    onClick={dismiss}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-white px-4 text-xs font-bold text-petrol-950 hover:bg-apricot-300 cursor-pointer transition-colors"
                  >
                    <span>Passer</span>
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {/* Fullscreen center/bottom content */}
              <div className="relative z-10 max-w-2xl mx-auto w-full px-5 sm:px-8 pb-10 sm:pb-14 space-y-4">
                {activeAd.promoCode && (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-apricot-500 px-3.5 py-1 font-mono text-xs font-extrabold text-petrol-950">
                    <Tag className="h-3.5 w-3.5" />
                    Code promo : {activeAd.promoCode}
                  </span>
                )}
                <h2 className="font-display text-2xl sm:text-4xl font-extrabold leading-tight [text-wrap:balance]">
                  {activeAd.title}
                </h2>
                <p className="text-sm sm:text-base text-white/90 leading-relaxed max-w-xl">
                  {activeAd.subtitle}
                </p>
                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={openTarget}
                    className="btn-amber inline-flex min-h-[48px] items-center gap-2 rounded-full bg-apricot-500 px-7 text-sm font-extrabold text-petrol-950 hover:bg-apricot-400 cursor-pointer"
                  >
                    <span>{activeAd.ctaLabel || 'Découvrir l’offre'}</span>
                    <ArrowUpRight className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={dismiss}
                    className="inline-flex min-h-[48px] items-center rounded-full border border-white/30 bg-white/10 px-6 text-sm font-bold text-white hover:bg-white/20 cursor-pointer"
                  >
                    Fermer ({remainingSec}s)
                  </button>
                </div>
              </div>
            </>
          ) : (
            /* Interstitial centered modal card */
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              transition={{ duration: 0.24, ease: EASE_SMOOTH }}
              className="relative w-full max-w-lg overflow-hidden rounded-[28px] bg-white shadow-2xl dark:bg-[#0F262F] border border-petrol-900/10 dark:border-white/15"
            >
              {/* Auto-close timer bar */}
              <div className="h-1.5 w-full bg-petrol-100 dark:bg-white/10">
                <div
                  className="h-full bg-apricot-500 transition-all duration-1000 ease-linear"
                  style={{ width: `${progressPct}%` }}
                />
              </div>

              <div className="relative aspect-[16/10] w-full bg-petrol-950 overflow-hidden">
                {activeAd.imageUrl && (
                  <img
                    referrerPolicy="no-referrer"
                    src={activeAd.imageUrl}
                    alt={activeAd.title}
                    className="h-full w-full object-cover"
                  />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-petrol-950/75 via-transparent to-petrol-950/35" />
                <span className="absolute top-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-petrol-950/80 px-3 py-1 text-[11px] font-bold text-apricot-300 backdrop-blur-sm">
                  <Megaphone className="h-3 w-3" />
                  Interstitiel · {activeAd.advertiserName}
                </span>
                <div className="absolute top-3 right-3 flex items-center gap-1.5">
                  <span className="inline-flex items-center gap-1 rounded-full bg-petrol-950/80 px-2.5 py-1 font-mono text-[11px] font-bold text-white tabular-nums">
                    <Clock className="h-3 w-3 text-apricot-400" />
                    {remainingSec}s
                  </span>
                  <button
                    type="button"
                    onClick={dismiss}
                    aria-label="Fermer l’annonce"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white text-petrol-950 hover:bg-apricot-300 cursor-pointer shadow-sm"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="p-5 space-y-3">
                {activeAd.promoCode && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-apricot-100 px-2.5 py-0.5 font-mono text-[11px] font-bold text-petrol-950">
                    <Tag className="h-3 w-3 text-apricot-600" />
                    Code : {activeAd.promoCode}
                  </span>
                )}
                <h3 className="font-display text-lg font-extrabold text-petrol-950 dark:text-white leading-snug">
                  {activeAd.title}
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed line-clamp-3">
                  {activeAd.subtitle}
                </p>
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <button
                    type="button"
                    onClick={openTarget}
                    className="btn-amber flex-1 min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-full bg-apricot-500 px-5 text-xs sm:text-sm font-bold text-petrol-950 hover:bg-apricot-400 cursor-pointer"
                  >
                    <span>{activeAd.ctaLabel || 'Voir l’offre'}</span>
                    <ArrowUpRight className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={dismiss}
                    className="min-h-[44px] rounded-full border border-petrol-200 px-4 text-xs font-bold text-petrol-800 hover:bg-petrol-50 dark:border-white/15 dark:text-slate-200 cursor-pointer"
                  >
                    Fermer
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}
