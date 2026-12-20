import React, { useMemo, useState } from 'react';
import { ArrowUpRight, Megaphone, Play, Tag } from 'lucide-react';
import type { AdAudience, AdCampaign, AdPlacementId } from '../../types/pulseclub';
import {
  AD_AUDIENCE_META,
  getActiveAdsForProfile,
  getAdPlacementSpec,
} from '../../data/adsConfig';
import { Modal } from './UiPrimitives';

interface AdSlotBannerProps {
  ads?: AdCampaign[];
  placement: AdPlacementId;
  audience: AdAudience;
  clubId?: string;
  onClickAd?: (adId: string) => void;
  onOpenAdDetail?: (adId: string) => void;
  onOpenAdsSpace?: () => void;
}

/**
 * Clean, non-intrusive native sponsored placement matching the Petrol & Peach design language.
 * Supports all 5 placements: hero_banner, schedule_strip, feed_card, square_partner, and mobile_story.
 */
export function AdSlotBanner({
  ads = [],
  placement,
  audience,
  clubId,
  onClickAd,
  onOpenAdDetail,
  onOpenAdsSpace,
}: AdSlotBannerProps) {
  const [storyOpen, setStoryOpen] = useState(false);

  const ad = useMemo(
    () =>
      getActiveAdsForProfile(ads, audience, clubId).find(
        (a) => a.placement === placement && (!a.displayMode || a.displayMode === 'banner_top')
      ),
    [ads, audience, clubId, placement]
  );

  const openAd = (adId: string) => {
    onClickAd?.(adId);
    if (onOpenAdDetail) {
      onOpenAdDetail(adId);
    } else {
      onOpenAdsSpace?.();
    }
  };

  if (!ad) {
    if (!onOpenAdsSpace) return null;
    return (
      <button
        type="button"
        onClick={onOpenAdsSpace}
        className="w-full rounded-2xl border border-dashed border-petrol-200 bg-petrol-50/60 px-4 py-3 text-left flex items-center justify-between gap-3 hover:border-apricot-500 transition-colors cursor-pointer dark:border-white/15 dark:bg-white/5"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <Megaphone className="h-4 w-4 text-apricot-600 shrink-0" />
          <span className="text-xs font-semibold text-petrol-800 dark:text-slate-200 truncate">
            Espace publicitaire disponible · Publiez votre annonce partenaire
          </span>
        </div>
        <span className="text-xs font-bold text-apricot-600 shrink-0 whitespace-nowrap">
          Créer une ad
        </span>
      </button>
    );
  }

  if (placement === 'schedule_strip') {
    return (
      <div className="card-peach rounded-2xl px-4 py-2.5 flex items-center justify-between gap-3 min-w-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="text-[11px] font-bold uppercase tracking-wider text-apricot-600 shrink-0">
            Sponsorisé
          </span>
          <span className="text-xs font-bold text-petrol-900 dark:text-white truncate">
            {ad.title} — {ad.advertiserName}
          </span>
        </div>
        <button
          type="button"
          onClick={() => openAd(ad.id)}
          className="inline-flex shrink-0 items-center gap-1 rounded-full bg-petrol-800 px-3 py-1.5 text-[11px] font-bold text-white cursor-pointer hover:bg-petrol-700"
        >
          <span>{ad.ctaLabel}</span>
          <ArrowUpRight className="h-3 w-3 text-apricot-400" />
        </button>
      </div>
    );
  }

  if (placement === 'mobile_story') {
    return (
      <>
        <button
          type="button"
          onClick={() => {
            onClickAd?.(ad.id);
            setStoryOpen(true);
          }}
          className="w-full card-petrol overflow-hidden rounded-[24px] p-3.5 sm:p-4 flex items-center justify-between gap-3.5 text-left cursor-pointer hover:ring-2 hover:ring-apricot-400/70 transition-all min-w-0"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="relative h-14 w-10 shrink-0 overflow-hidden rounded-xl ring-2 ring-apricot-400">
              {ad.imageUrl && (
                <img
referrerPolicy="no-referrer"                   src={ad.imageUrl}
                  alt={ad.title}
                  className="h-full w-full object-cover"
                />
              )}
              <span className="absolute inset-0 flex items-center justify-center bg-petrol-950/35">
                <Play className="h-3.5 w-3.5 fill-apricot-400 text-apricot-400" />
              </span>
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-bold text-apricot-400 truncate">
                Story sponsorisée · {ad.advertiserName}
              </p>
              <p className="font-display text-sm font-bold text-white truncate">
                {ad.title}
              </p>
            </div>
          </div>
          <span className="shrink-0 rounded-full bg-apricot-500 px-3.5 py-1.5 text-xs font-bold text-petrol-950 whitespace-nowrap">
            Voir Story
          </span>
        </button>

        <Modal
          open={storyOpen}
          onClose={() => setStoryOpen(false)}
          title={ad.title}
          subtitle={`Story sponsorisée · ${ad.advertiserName}`}
          maxWidth="max-w-sm"
        >
          <div className="space-y-4">
            <div className="relative aspect-[9/14] w-full overflow-hidden rounded-3xl bg-petrol-950">
              {ad.imageUrl && (
                <img
referrerPolicy="no-referrer"                   src={ad.imageUrl}
                  alt={ad.title}
                  className="h-full w-full object-cover"
                />
              )}
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-petrol-950 via-petrol-950/75 to-transparent p-5 text-white space-y-2">
                <span className="inline-block rounded-full bg-apricot-500 px-2.5 py-0.5 text-[11px] font-bold text-petrol-950">
                  {ad.advertiserName}
                </span>
                <h3 className="font-display text-lg font-extrabold leading-snug">
                  {ad.title}
                </h3>
                <p className="text-xs text-white/85 leading-relaxed">{ad.subtitle}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setStoryOpen(false);
                openAd(ad.id);
              }}
              className="btn-amber w-full inline-flex min-h-[46px] items-center justify-center gap-2 rounded-full bg-apricot-500 px-5 text-sm font-bold text-petrol-950 cursor-pointer"
            >
              <span>Ouvrir la page dédiée</span>
              <ArrowUpRight className="h-4 w-4" />
            </button>
          </div>
        </Modal>
      </>
    );
  }

  if (placement === 'hero_banner') {
    return (
      <div className="card-peach overflow-hidden rounded-[26px] grid grid-cols-1 md:grid-cols-12 items-stretch min-w-0">
        <div className="md:col-span-7 p-4 sm:p-5 flex flex-col justify-between gap-3 min-w-0">
          <div className="space-y-1">
            <p className="text-[11px] font-semibold text-apricot-600 flex items-center gap-1.5">
              <Megaphone className="h-3.5 w-3.5 shrink-0" />
              <span>Sponsorisé · {ad.advertiserName}</span>
            </p>
            <h3 className="font-display text-base sm:text-lg font-extrabold text-petrol-900 dark:text-white leading-snug">
              {ad.title}
            </h3>
            <p className="text-xs text-petrol-700/85 dark:text-slate-300 line-clamp-2">
              {ad.subtitle}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => openAd(ad.id)}
              className="btn-amber inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-apricot-500 px-4 text-xs font-bold text-petrol-950 cursor-pointer"
            >
              <span>{ad.ctaLabel}</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
            {onOpenAdsSpace && (
              <button
                type="button"
                onClick={onOpenAdsSpace}
                className="text-xs font-semibold text-petrol-700 hover:underline dark:text-slate-300 cursor-pointer"
              >
                Annoncer ici
              </button>
            )}
          </div>
        </div>
        {ad.imageUrl && (
          <button
            type="button"
            onClick={() => openAd(ad.id)}
            className="md:col-span-5 relative min-h-[128px] md:min-h-0 cursor-pointer"
            aria-label={`Ouvrir ${ad.title}`}
          >
            <img
referrerPolicy="no-referrer"               src={ad.imageUrl}
              alt={ad.title}
              className="absolute inset-0 h-full w-full object-cover"
            />
          </button>
        )}
      </div>
    );
  }

  if (placement === 'square_partner') {
    return (
      <article className="card-peach overflow-hidden rounded-[26px] p-4 flex flex-col sm:flex-row sm:items-center gap-4 min-w-0">
        {ad.imageUrl && (
          <img
referrerPolicy="no-referrer"             src={ad.imageUrl}
            alt={ad.title}
            className="h-24 w-24 shrink-0 rounded-2xl object-cover shadow-xs"
          />
        )}
        <div className="min-w-0 flex-1 space-y-1">
          <p className="text-[11px] font-bold text-apricot-600">
            Partenaire officiel · {ad.advertiserName}
          </p>
          <h4 className="font-display text-sm sm:text-base font-bold text-petrol-900 dark:text-white leading-snug">
            {ad.title}
          </h4>
          <p className="text-xs text-petrol-700/85 dark:text-slate-300 line-clamp-2">
            {ad.subtitle}
          </p>
        </div>
        <button
          type="button"
          onClick={() => openAd(ad.id)}
          className="btn-amber inline-flex min-h-[40px] shrink-0 items-center justify-center gap-1.5 rounded-full bg-apricot-500 px-4 text-xs font-bold text-petrol-950 cursor-pointer"
        >
          <span>{ad.ctaLabel}</span>
          <ArrowUpRight className="h-3.5 w-3.5" />
        </button>
      </article>
    );
  }

  // feed_card
  return (
    <article className="card-porcelain overflow-hidden rounded-[24px] p-4 flex flex-col sm:flex-row sm:items-center gap-3.5 min-w-0">
      {ad.imageUrl && (
        <img
referrerPolicy="no-referrer"           src={ad.imageUrl}
          alt={ad.title}
          className="h-20 w-full sm:w-28 shrink-0 rounded-2xl object-cover"
        />
      )}
      <div className="min-w-0 flex-1 space-y-1">
        <p className="text-[11px] font-semibold text-apricot-600">
          Sponsorisé · {ad.advertiserName}
        </p>
        <h4 className="font-display text-sm font-bold text-petrol-900 dark:text-white truncate">
          {ad.title}
        </h4>
        <p className="text-xs text-petrol-700/80 dark:text-slate-300 line-clamp-2">
          {ad.subtitle}
        </p>
      </div>
      <button
        type="button"
        onClick={() => openAd(ad.id)}
        className="inline-flex min-h-[38px] shrink-0 items-center justify-center gap-1 rounded-full bg-petrol-800 px-4 text-xs font-bold text-white cursor-pointer hover:bg-petrol-700"
      >
        <span>{ad.ctaLabel}</span>
        <ArrowUpRight className="h-3.5 w-3.5 text-apricot-400" />
      </button>
    </article>
  );
}

interface ProfileHomeAdsProps {
  ads?: AdCampaign[];
  audience: AdAudience;
  clubId?: string;
  heading?: string;
  onClickAd?: (adId: string) => void;
  onOpenAdDetail?: (adId: string) => void;
  onOpenAdsSpace?: () => void;
}

const PLACEMENT_PRIORITY: Record<AdPlacementId, number> = {
  hero_banner: 0,
  mobile_story: 1,
  square_partner: 2,
  feed_card: 3,
  schedule_strip: 4,
};

/**
 * Displays ALL active published ads matching a specific profile's homepage audience (and optional club).
 * Every card links straight to that ad's dedicated landing page.
 */
export function ProfileHomeAds({
  ads = [],
  audience,
  clubId,
  heading,
  onClickAd,
  onOpenAdDetail,
  onOpenAdsSpace,
}: ProfileHomeAdsProps) {
  const matchingAds = useMemo(() => {
    const list = getActiveAdsForProfile(ads, audience, clubId).filter(
      (a) => !a.displayMode || a.displayMode === 'banner_top'
    );
    return [...list].sort(
      (a, b) => PLACEMENT_PRIORITY[a.placement] - PLACEMENT_PRIORITY[b.placement]
    );
  }, [ads, audience, clubId]);

  const openAd = (adId: string) => {
    onClickAd?.(adId);
    if (onOpenAdDetail) {
      onOpenAdDetail(adId);
    } else {
      onOpenAdsSpace?.();
    }
  };

  if (matchingAds.length === 0) {
    if (!onOpenAdsSpace) return null;
    return (
      <button
        type="button"
        onClick={onOpenAdsSpace}
        className="w-full rounded-2xl border border-dashed border-petrol-200 bg-petrol-50/60 px-4 py-3 text-left flex items-center justify-between gap-3 hover:border-apricot-500 transition-colors cursor-pointer dark:border-white/15 dark:bg-white/5"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <Megaphone className="h-4 w-4 text-apricot-600 shrink-0" />
          <span className="text-xs font-semibold text-petrol-800 dark:text-slate-200 truncate">
            Aucune publicité active pour le profil {AD_AUDIENCE_META[audience].shortLabel} · Publiez une campagne
          </span>
        </div>
        <span className="text-xs font-bold text-apricot-600 shrink-0 whitespace-nowrap">
          Annoncer ici
        </span>
      </button>
    );
  }

  const featured = matchingAds[0];
  const secondary = matchingAds.slice(1);

  return (
    <section className="space-y-3.5 min-w-0">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <Megaphone className="h-4 w-4 text-apricot-600 shrink-0" />
          <h2 className="font-display text-sm sm:text-base font-bold text-petrol-900 dark:text-white truncate">
            {heading || `Partenaires & Annonces (${matchingAds.length})`}
          </h2>
        </div>
        {onOpenAdsSpace && (
          <button
            type="button"
            onClick={onOpenAdsSpace}
            className="text-xs font-bold text-apricot-600 hover:underline cursor-pointer whitespace-nowrap"
          >
            Créer ou gérer une ad
          </button>
        )}
      </div>

      {/* Featured Matching Ad */}
      <article className="card-peach overflow-hidden rounded-[26px] grid grid-cols-1 md:grid-cols-12 items-stretch min-w-0">
        <div className="md:col-span-7 p-4 sm:p-5 flex flex-col justify-between gap-3 min-w-0">
          <div className="space-y-1.5 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-apricot-600">
                Sponsorisé · {getAdPlacementSpec(featured.placement).shortLabel}
              </span>
              {featured.promoCode && (
                <span className="inline-flex items-center gap-1 rounded-full bg-petrol-900 px-2.5 py-0.5 font-mono text-[11px] font-bold text-apricot-400">
                  <Tag className="h-3 w-3" />
                  {featured.promoCode}
                </span>
              )}
            </div>
            <h3 className="font-display text-base sm:text-lg font-extrabold text-petrol-900 dark:text-white leading-snug">
              {featured.title}
            </h3>
            <p className="text-xs text-petrol-700/85 dark:text-slate-300 line-clamp-2">
              {featured.subtitle}
            </p>
            <p className="text-[11px] font-semibold text-petrol-600 dark:text-slate-400">
              {featured.advertiserName}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => openAd(featured.id)}
              className="btn-amber inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-apricot-500 px-4 text-xs font-bold text-petrol-950 cursor-pointer"
            >
              <span>{featured.ctaLabel}</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => openAd(featured.id)}
              className="text-xs font-semibold text-petrol-800 hover:underline dark:text-slate-200 cursor-pointer"
            >
              Page dédiée
            </button>
          </div>
        </div>
        {featured.imageUrl && (
          <button
            type="button"
            onClick={() => openAd(featured.id)}
            className="md:col-span-5 relative min-h-[140px] md:min-h-0 cursor-pointer bg-petrol-950"
            aria-label={`Ouvrir ${featured.title}`}
          >
            <img
referrerPolicy="no-referrer"               src={featured.imageUrl}
              alt={featured.title}
              className="absolute inset-0 h-full w-full object-cover"
            />
          </button>
        )}
      </article>

      {/* All Additional Matching Active Ads */}
      {secondary.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 min-w-0">
          {secondary.map((ad) => (
            <button
              key={ad.id}
              type="button"
              onClick={() => openAd(ad.id)}
              className="card-porcelain overflow-hidden rounded-[22px] p-3 flex items-center gap-3 text-left hover:ring-2 hover:ring-apricot-400 transition-all cursor-pointer min-w-0"
            >
              <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-[#FFF0DF]">
                {ad.imageUrl && (
                  <img
referrerPolicy="no-referrer"                     src={ad.imageUrl}
                    alt={ad.title}
                    className="h-full w-full object-cover"
                  />
                )}
              </div>
              <div className="min-w-0 flex-1 space-y-0.5">
                <p className="text-[11px] font-bold text-apricot-600 truncate">
                  {getAdPlacementSpec(ad.placement).shortLabel} · {ad.advertiserName}
                </p>
                <p className="font-display text-xs sm:text-sm font-bold text-petrol-900 dark:text-white line-clamp-1">
                  {ad.title}
                </p>
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-petrol-700 dark:text-apricot-400">
                  <span>{ad.promoCode ? `Code ${ad.promoCode}` : 'Voir la page dédiée'}</span>
                  <ArrowUpRight className="h-3 w-3 shrink-0" />
                </span>
              </div>
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
