import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { THEME_ASSETS } from '../../data/themeAssets';
import {
  ArrowLeft,
  ArrowUpRight,
  Bookmark,
  BookmarkCheck,
  Building2,
  CalendarDays,
  Check,
  Clock,
  Copy,
  ExternalLink,
  Eye,
  Flag,
  Image as ImageIcon,
  Mail,
  MapPin,
  Megaphone,
  MousePointerClick,
  PauseCircle,
  Pencil,
  Phone,
  PlayCircle,
  Share2,
  ShieldCheck,
  Tag,
  Trash2,
  XCircle,
} from 'lucide-react';
import type { AdCampaign, AdStatus, AppRole, PulseClubDatabase } from '../../types/pulseclub';
import {
  AD_AUDIENCE_META,
  buildAdShareUrl,
  getAdDaysRemaining,
  getAdPlacementSpec,
  isValidExternalUrl,
} from '../../data/adsConfig';
import { formatCurrency, formatDateShort } from '../../utils/logic';
import { ROLE_LABELS } from '../../utils/roleAccess';
import { getClubLogo } from '../../utils/seasons';
import { EASE_SMOOTH, Modal } from './UiPrimitives';
import { ShareTicketModal, type ShareTicketPayload } from './ShareTicketModal';

interface AdDetailPageProps {
  ad: AdCampaign;
  db: PulseClubDatabase;
  role: AppRole;
  onBack: () => void;
  onOpenOtherAd: (adId: string) => void;
  onRecordClick: (adId: string) => void;
  onModerateAd?: (adId: string, status: AdStatus, reason?: string) => void;
  onEditAd?: (adId: string) => void;
  onDeleteAd?: (adId: string) => void;
  onReportAd?: (ad: AdCampaign, reason: string) => void;
  onNotify?: (message: string, tone?: 'success' | 'info' | 'error') => void;
}

const SAVED_ADS_KEY = 'pulseclub_saved_ads_v1';

const STATUS_META: Record<AdStatus, { label: string; cls: string }> = {
  en_attente: { label: 'En attente de validation', cls: 'bg-apricot-100 text-[#9A5B0B]' },
  active: { label: 'Publiée & Active', cls: 'bg-emerald-100 text-emerald-800' },
  pause: { label: 'En pause', cls: 'bg-slate-200 text-slate-700' },
  refusee: { label: 'Refusée', cls: 'bg-rose-100 text-rose-800' },
  revoque: { label: 'Révoquée', cls: 'bg-rose-200 text-rose-900' },
};

const ADVERTISER_TYPE_LABEL: Record<AdCampaign['advertiserType'], string> = {
  extra: `${ROLE_LABELS.extra} / Annonceur`,
  partenaire: 'Partenaire officiel',
  club: 'Club du réseau',
  coach: 'Coach certifié',
  membre: 'Adhérent PulseClub',
};

function readSavedAdIds(): string[] {
  try {
    const raw = window.localStorage.getItem(SAVED_ADS_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function AdDetailPage({
  ad,
  db,
  role,
  onBack,
  onOpenOtherAd,
  onRecordClick,
  onModerateAd,
  onEditAd,
  onDeleteAd,
  onReportAd,
  onNotify,
}: AdDetailPageProps) {
  const isStaff = role === 'admin' || role === 'club';
  const spec = useMemo(() => getAdPlacementSpec(ad.placement), [ad.placement]);
  const statusMeta = STATUS_META[ad.status];
  const daysRemaining = getAdDaysRemaining(ad.endsAt);
  const ctr = ad.impressions > 0 ? ((ad.clicks / ad.impressions) * 100).toFixed(1) : '0.0';
  const hasExternalUrl = isValidExternalUrl(ad.targetUrl);
  const shareUrl = useMemo(() => buildAdShareUrl(ad.referenceCode), [ad.referenceCode]);
  const targetClub = ad.clubId ? db.clubs.find((c) => c.id === ad.clubId) : undefined;

  const [savedIds, setSavedIds] = useState<string[]>(() =>
    typeof window === 'undefined' ? [] : readSavedAdIds()
  );
  const isSaved = savedIds.includes(ad.id);

  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedPromo, setCopiedPromo] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState('');
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [ticketModal, setTicketModal] = useState<ShareTicketPayload | null>(null);

  const openShareTicket = () => {
    setTicketModal({
      kindLabel: 'Annonce publiée',
      title: ad.title,
      subtitle: ad.subtitle,
      metaLine: `${ad.advertiserName} · ${targetClub ? targetClub.name : 'Tout le réseau'}`,
      badgeText: daysRemaining > 0 ? `Active · ${daysRemaining} j` : 'Publiée',
      promoCode: ad.promoCode || undefined,
      code: ad.referenceCode,
      imageUrl: ad.imageUrl || undefined,
      shareUrl,
    });
  };

  const contactTrimmed = ad.advertiserContact.trim();
  const isEmailContact = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactTrimmed);
  const isPhoneContact = /^\+?[0-9\s().-]{6,}$/.test(contactTrimmed);

  const relatedAds = useMemo(
    () =>
      (db.ads || [])
        .filter((other) => other.id !== ad.id && other.status === 'active')
        .slice(0, 3),
    [db.ads, ad.id]
  );

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [ad.id]);

  const toggleSave = () => {
    setSavedIds((prev) => {
      const exists = prev.includes(ad.id);
      const next = exists ? prev.filter((id) => id !== ad.id) : [...prev, ad.id];
      try {
        window.localStorage.setItem(SAVED_ADS_KEY, JSON.stringify(next));
      } catch {
        // ignore storage quota errors
      }
      onNotify?.(
        exists ? 'Annonce retirée de vos favoris.' : 'Annonce enregistrée dans vos favoris.',
        'info'
      );
      return next;
    });
  };

  const handleCopyShareLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      onNotify?.('Lien dédié de l’annonce copié !', 'success');
      window.setTimeout(() => setCopiedLink(false), 2200);
    } catch {
      onNotify?.('Copiez manuellement le lien affiché.', 'info');
    }
  };

  const handleCopyPromo = async () => {
    if (!ad.promoCode) return;
    try {
      await navigator.clipboard.writeText(ad.promoCode);
      setCopiedPromo(true);
      onNotify?.(`Code promo ${ad.promoCode} copié !`, 'success');
      window.setTimeout(() => setCopiedPromo(false), 2200);
    } catch {
      onNotify?.(`Code promo : ${ad.promoCode}`, 'info');
    }
  };

  const handleSubmitReport = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = reportReason.trim();
    if (!cleaned) return;
    onReportAd?.(ad, cleaned);
    setReportReason('');
    setReportOpen(false);
  };

  const advertiserInitials = ad.advertiserName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('');

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.24, ease: EASE_SMOOTH }}
      className="space-y-6 w-full min-w-0 max-w-5xl mx-auto"
    >
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex min-h-[42px] items-center gap-2 rounded-full border border-petrol-200 bg-white px-4 text-xs sm:text-sm font-bold text-petrol-900 hover:bg-petrol-50 transition-colors cursor-pointer dark:border-white/15 dark:bg-petrol-900 dark:text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Retour</span>
        </button>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={toggleSave}
            className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-full px-3.5 text-xs font-bold transition-colors cursor-pointer ${
              isSaved
                ? 'bg-apricot-500 text-petrol-950'
                : 'border border-petrol-200 bg-white text-petrol-800 hover:bg-petrol-50 dark:border-white/15 dark:bg-petrol-900 dark:text-slate-200'
            }`}
          >
            {isSaved ? <BookmarkCheck className="h-4 w-4" /> : <Bookmark className="h-4 w-4" />}
            <span>{isSaved ? 'Enregistrée' : 'Sauvegarder'}</span>
          </button>

          <button
            type="button"
            onClick={openShareTicket}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-petrol-800 px-3.5 text-xs font-bold text-white hover:bg-petrol-700 transition-colors cursor-pointer"
          >
            <Share2 className="h-4 w-4 text-apricot-400" />
            <span>Partager le ticket</span>
          </button>

          {onReportAd && (
            <button
              type="button"
              onClick={() => setReportOpen(true)}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-rose-200 bg-rose-50 px-3.5 text-xs font-bold text-rose-700 hover:bg-rose-100 transition-colors cursor-pointer dark:border-rose-500/30 dark:bg-rose-950/30 dark:text-rose-200"
            >
              <Flag className="h-3.5 w-3.5" />
              <span>Signaler</span>
            </button>
          )}
        </div>
      </div>

      {/* Main Dedicated Hero Showcase */}
      <article className="card-porcelain overflow-hidden rounded-[30px] border border-petrol-900/10 dark:border-white/10">
        <div className="relative h-56 sm:h-72 md:h-80 w-full bg-petrol-950">
          <img
            src={ad.imageUrl || THEME_ASSETS.catalogDefault}
            alt={ad.title}
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-petrol-950/90 via-petrol-950/35 to-petrol-950/15" />

          <div className="absolute top-4 left-4 right-4 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-apricot-500 px-3 py-1 text-[11px] font-bold text-petrol-950">
                <Megaphone className="h-3.5 w-3.5" />
                <span>Sponsorisé · {spec.shortLabel}</span>
              </span>
              <span className={`rounded-full px-3 py-1 text-[11px] font-bold ${statusMeta.cls}`}>
                {statusMeta.label}
              </span>
            </div>
            <span className="rounded-full bg-petrol-950/80 px-3 py-1 font-mono text-[11px] font-semibold text-white/90">
              {ad.referenceCode}
            </span>
          </div>

          <div className="absolute bottom-5 left-5 right-5 text-white space-y-2">
            <p className="text-xs font-semibold text-apricot-400">
              {ad.advertiserName} · {ADVERTISER_TYPE_LABEL[ad.advertiserType]}
            </p>
            <h1 className="font-display text-2xl sm:text-3xl md:text-4xl font-extrabold leading-tight [text-wrap:balance]">
              {ad.title}
            </h1>
            <p className="text-sm sm:text-base text-white/85 max-w-3xl leading-relaxed">
              {ad.subtitle}
            </p>
          </div>
        </div>

        {/* Dedicated Page Content Grid */}
        <div className="p-5 sm:p-7 grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Rich Details */}
          <div className="lg:col-span-8 space-y-6 min-w-0">
            {/* Full Description */}
            <section className="space-y-2.5">
              <h2 className="font-display text-lg font-bold text-petrol-900 dark:text-white">
                Présentation détaillée de l’offre
              </h2>
              <p className="text-sm leading-relaxed text-petrol-800/90 dark:text-slate-200 whitespace-pre-line">
                {ad.fullDescription?.trim() || ad.subtitle}
              </p>
            </section>

            {/* Optional Promo Code Box */}
            {ad.promoCode && (
              <div className="card-peach rounded-3xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="min-w-0 space-y-1">
                  <p className="text-xs font-bold uppercase tracking-wider text-apricot-600 flex items-center gap-1.5">
                    <Tag className="h-3.5 w-3.5" />
                    <span>Code avantage partenaire</span>
                  </p>
                  <p className="font-mono text-xl sm:text-2xl font-extrabold tracking-widest text-petrol-900 dark:text-white">
                    {ad.promoCode}
                  </p>
                  <p className="text-xs text-petrol-700/80 dark:text-slate-300">
                    Présentez ou saisissez ce code lors de votre visite ou commande.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleCopyPromo}
                  className="btn-amber inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-full bg-apricot-500 px-5 text-xs sm:text-sm font-bold text-petrol-950 cursor-pointer"
                >
                  {copiedPromo ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                  <span>{copiedPromo ? 'Copié !' : 'Copier le code'}</span>
                </button>
              </div>
            )}

            {/* Target Profiles & Club Coverage */}
            <section className="space-y-3">
              <h2 className="font-display text-base font-bold text-petrol-900 dark:text-white">
                Diffusion &amp; profils ciblés
              </h2>
              <div className="flex flex-wrap gap-2">
                {ad.targetAudience.map((aud) => (
                  <span
                    key={aud}
                    className="inline-flex items-center rounded-full bg-petrol-100 px-3.5 py-1.5 text-xs font-bold text-petrol-900 dark:bg-white/10 dark:text-apricot-300"
                  >
                    {AD_AUDIENCE_META[aud]?.label || aud}
                  </span>
                ))}
                {targetClub ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-petrol-200 bg-white px-3 py-1 text-xs font-semibold text-petrol-800 dark:border-white/15 dark:bg-petrol-950 dark:text-slate-200">
                    <img
referrerPolicy="no-referrer"                       src={getClubLogo(targetClub)}
                      alt=""
                      className="h-4 w-4 rounded-full object-cover bg-white"
                    />
                    <span>{targetClub.name}</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-petrol-200 bg-white px-3.5 py-1 text-xs font-semibold text-petrol-800 dark:border-white/15 dark:bg-petrol-950 dark:text-slate-200">
                    <Building2 className="h-3.5 w-3.5 text-apricot-600" />
                    <span>Tous les clubs du réseau</span>
                  </span>
                )}
              </div>

              {ad.locationNote && (
                <p className="text-xs sm:text-sm text-petrol-700 dark:text-slate-300 flex items-center gap-2 pt-1">
                  <MapPin className="h-4 w-4 text-apricot-600 shrink-0" />
                  <span>{ad.locationNote}</span>
                </p>
              )}
            </section>

            {/* Shareable Direct URL Preview */}
            <div className="rounded-2xl border border-petrol-900/10 bg-petrol-50/70 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 dark:border-white/10 dark:bg-white/5">
              <div className="min-w-0">
                <p className="text-[11px] font-bold uppercase tracking-wider text-petrol-600 dark:text-apricot-400">
                  Lien direct de cette page dédiée
                </p>
                <p className="font-mono text-xs text-petrol-900 dark:text-slate-200 truncate">
                  {shareUrl}
                </p>
              </div>
              <button
                type="button"
                onClick={handleCopyShareLink}
                className="inline-flex min-h-[36px] shrink-0 items-center justify-center gap-1.5 rounded-full bg-white px-3.5 text-xs font-bold text-petrol-900 border border-petrol-200 hover:border-apricot-500 cursor-pointer dark:bg-petrol-900 dark:text-white dark:border-white/15"
              >
                <Copy className="h-3.5 w-3.5" />
                <span>{copiedLink ? 'Copié' : 'Copier'}</span>
              </button>
            </div>
          </div>

          {/* Right Sidebar: Advertiser, CTA, Validity, Stats */}
          <aside className="lg:col-span-4 space-y-4 min-w-0">
            {/* Advertiser Card */}
            <div className="rounded-3xl bg-petrol-900 p-5 text-white space-y-4">
              <div className="flex items-center gap-3 min-w-0">
                <div className="h-12 w-12 shrink-0 rounded-full bg-apricot-500 text-petrol-950 font-display text-base font-extrabold flex items-center justify-center">
                  {advertiserInitials || 'PC'}
                </div>
                <div className="min-w-0">
                  <p className="font-display text-sm font-bold truncate flex items-center gap-1.5">
                    <span className="truncate">{ad.advertiserName}</span>
                    <ShieldCheck className="h-4 w-4 text-apricot-400 shrink-0" />
                  </p>
                  <p className="text-[11px] text-white/75 truncate">
                    {ADVERTISER_TYPE_LABEL[ad.advertiserType]}
                  </p>
                </div>
              </div>

              <div className="space-y-2 text-xs text-white/85">
                {isPhoneContact ? (
                  <a
                    href={`tel:${contactTrimmed.replace(/\s+/g, '')}`}
                    className="flex items-center gap-2 rounded-xl bg-white/10 px-3 py-2.5 hover:bg-white/15 transition-colors"
                  >
                    <Phone className="h-4 w-4 text-apricot-400 shrink-0" />
                    <span className="font-semibold truncate">{contactTrimmed}</span>
                  </a>
                ) : isEmailContact ? (
                  <a
                    href={`mailto:${contactTrimmed}`}
                    className="flex items-center gap-2 rounded-xl bg-white/10 px-3 py-2.5 hover:bg-white/15 transition-colors"
                  >
                    <Mail className="h-4 w-4 text-apricot-400 shrink-0" />
                    <span className="font-semibold truncate">{contactTrimmed}</span>
                  </a>
                ) : (
                  <div className="flex items-center gap-2 rounded-xl bg-white/10 px-3 py-2.5">
                    <Phone className="h-4 w-4 text-apricot-400 shrink-0" />
                    <span className="truncate">{ad.advertiserContact}</span>
                  </div>
                )}

                <div className="flex items-center gap-2 rounded-xl bg-white/10 px-3 py-2.5">
                  <CalendarDays className="h-4 w-4 text-apricot-400 shrink-0" />
                  <span>
                    Du {formatDateShort(ad.startsAt)} au {formatDateShort(ad.endsAt)}
                  </span>
                </div>

                <div className="flex items-center gap-2 rounded-xl bg-white/10 px-3 py-2.5">
                  <Clock className="h-4 w-4 text-apricot-400 shrink-0" />
                  <span className="font-semibold">
                    {ad.status === 'active'
                      ? daysRemaining > 0
                        ? `${daysRemaining} jour(s) restant(s)`
                        : 'Dernier jour de diffusion'
                      : `Durée : ${ad.durationDays} jours`}
                  </span>
                </div>
              </div>

              {hasExternalUrl ? (
                <a
                  href={ad.targetUrl.trim()}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => onRecordClick(ad.id)}
                  className="btn-amber w-full min-h-[46px] inline-flex items-center justify-center gap-2 rounded-full bg-apricot-500 px-5 text-sm font-bold text-petrol-950 hover:bg-apricot-400 transition-colors"
                >
                  <span>{ad.ctaLabel}</span>
                  <ExternalLink className="h-4 w-4" />
                </a>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    onRecordClick(ad.id);
                    onNotify?.(
                      isPhoneContact
                        ? `Contactez directement : ${contactTrimmed}`
                        : isEmailContact
                        ? `Écrivez à : ${contactTrimmed}`
                        : 'Offre consultable sur cette page dédiée.',
                      'info'
                    );
                  }}
                  className="btn-amber w-full min-h-[46px] inline-flex items-center justify-center gap-2 rounded-full bg-apricot-500 px-5 text-sm font-bold text-petrol-950 hover:bg-apricot-400 transition-colors cursor-pointer"
                >
                  <span>{ad.ctaLabel}</span>
                  <ArrowUpRight className="h-4 w-4" />
                </button>
              )}
            </div>

            {/* Live Analytics */}
            <div className="rounded-3xl border border-petrol-900/10 bg-white p-4 space-y-3 dark:border-white/10 dark:bg-petrol-900">
              <p className="text-xs font-bold uppercase tracking-wider text-petrol-600 dark:text-apricot-400">
                Performances en direct
              </p>
              <div className="grid grid-cols-3 gap-2 text-center tabular-nums">
                <div className="rounded-2xl bg-petrol-50 p-2.5 dark:bg-white/5">
                  <Eye className="h-4 w-4 mx-auto text-petrol-700 dark:text-slate-300" />
                  <p className="mt-1 font-display text-sm font-extrabold text-petrol-900 dark:text-white">
                    {ad.impressions.toLocaleString('fr-FR')}
                  </p>
                  <p className="text-[11px] text-petrol-600 dark:text-slate-400">Vues</p>
                </div>
                <div className="rounded-2xl bg-petrol-50 p-2.5 dark:bg-white/5">
                  <MousePointerClick className="h-4 w-4 mx-auto text-apricot-600" />
                  <p className="mt-1 font-display text-sm font-extrabold text-petrol-900 dark:text-white">
                    {ad.clicks}
                  </p>
                  <p className="text-[11px] text-petrol-600 dark:text-slate-400">Clics</p>
                </div>
                <div className="rounded-2xl bg-petrol-50 p-2.5 dark:bg-white/5">
                  <span className="text-[11px] font-bold text-apricot-600 block">CTR</span>
                  <p className="mt-1 font-display text-sm font-extrabold text-petrol-900 dark:text-white">
                    {ctr}%
                  </p>
                  <p className="text-[11px] text-petrol-600 dark:text-slate-400">Taux</p>
                </div>
              </div>

              <div className="text-[11px] text-petrol-700/85 dark:text-slate-300 space-y-1 pt-1 border-t border-petrol-900/8 dark:border-white/10">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1">
                    <ImageIcon className="h-3.5 w-3.5" />
                    Dimensions
                  </span>
                  <span className="font-mono font-semibold">
                    {ad.imageWidth || spec.width} × {ad.imageHeight || spec.height} px
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span>Poids / Tarif</span>
                  <span className="font-mono font-semibold">
                    {ad.imageSizeKb || 320} Ko · {formatCurrency(ad.price, db.settings.currency)}
                  </span>
                </div>
                {ad.paymentReceipt && (
                  <div className="flex items-center justify-between">
                    <span>Reçu paiement</span>
                    <span className="font-mono font-semibold">{ad.paymentReceipt}</span>
                  </div>
                )}
              </div>
            </div>

            {/* Rejection notice if any */}
            {ad.status === 'refusee' && ad.rejectionReason && (
              <div className="rounded-2xl bg-rose-50 border border-rose-200 p-3.5 text-xs text-rose-800 dark:bg-rose-950/30 dark:border-rose-500/30 dark:text-rose-200">
                <p className="font-bold">Motif de refus :</p>
                <p className="mt-0.5">{ad.rejectionReason}</p>
              </div>
            )}

            {/* Staff / Owner Management Actions */}
            {isStaff && (
              <div className="rounded-3xl border border-petrol-900/10 bg-petrol-50/70 p-4 space-y-2.5 dark:border-white/10 dark:bg-white/5">
                <p className="text-xs font-bold uppercase tracking-wider text-petrol-700 dark:text-apricot-400">
                  Gestion de la campagne
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {onEditAd && (
                    <button
                      type="button"
                      onClick={() => onEditAd(ad.id)}
                      className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-full bg-white border border-petrol-200 px-3 text-xs font-bold text-petrol-900 hover:border-apricot-500 cursor-pointer dark:bg-petrol-900 dark:text-white dark:border-white/15"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      <span>Modifier</span>
                    </button>
                  )}
                  {onModerateAd && ad.status !== 'active' && (
                    <button
                      type="button"
                      onClick={() => onModerateAd(ad.id, 'active')}
                      className="btn-amber inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-full bg-apricot-500 px-3 text-xs font-bold text-petrol-950 cursor-pointer"
                    >
                      <PlayCircle className="h-3.5 w-3.5" />
                      <span>Activer</span>
                    </button>
                  )}
                  {onModerateAd && ad.status === 'active' && (
                    <button
                      type="button"
                      onClick={() => onModerateAd(ad.id, 'pause')}
                      className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-full bg-petrol-800 px-3 text-xs font-bold text-white cursor-pointer"
                    >
                      <PauseCircle className="h-3.5 w-3.5" />
                      <span>Pause</span>
                    </button>
                  )}
                  {onModerateAd && ad.status !== 'refusee' && (
                    <button
                      type="button"
                      onClick={() =>
                        onModerateAd(ad.id, 'refusee', 'Créative non conforme à la charte éditoriale.')
                      }
                      className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-full bg-rose-50 px-3 text-xs font-bold text-rose-700 hover:bg-rose-100 cursor-pointer"
                    >
                      <XCircle className="h-3.5 w-3.5" />
                      <span>Refuser</span>
                    </button>
                  )}
                  {onDeleteAd && (
                    <button
                      type="button"
                      onClick={() => setDeleteOpen(true)}
                      className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-full border border-rose-200 bg-white px-3 text-xs font-bold text-rose-700 hover:bg-rose-50 cursor-pointer dark:bg-petrol-900 dark:border-rose-500/30 dark:text-rose-300"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>Supprimer</span>
                    </button>
                  )}
                </div>
              </div>
            )}
          </aside>
        </div>
      </article>

      {/* Related Active Ads */}
      {relatedAds.length > 0 && (
        <section className="space-y-3">
          <h2 className="font-display text-lg font-bold text-petrol-900 dark:text-white">
            Autres annonces actives du réseau
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {relatedAds.map((other) => (
              <button
                key={other.id}
                type="button"
                onClick={() => onOpenOtherAd(other.id)}
                className="card-porcelain rounded-[24px] overflow-hidden text-left flex flex-col hover:ring-2 hover:ring-apricot-400 transition-all cursor-pointer min-w-0"
              >
                <div className="h-28 w-full bg-[#FFF0DF] overflow-hidden">
                  <img
                    src={other.imageUrl || THEME_ASSETS.catalogDefault}
                    alt={other.title}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="p-3.5 space-y-1 min-w-0">
                  <p className="text-[11px] font-bold text-apricot-600 truncate">
                    {other.advertiserName}
                  </p>
                  <p className="font-display text-sm font-bold text-petrol-900 dark:text-white line-clamp-1">
                    {other.title}
                  </p>
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-petrol-700 dark:text-apricot-400">
                    Voir la page dédiée
                    <ArrowUpRight className="h-3 w-3" />
                  </span>
                </div>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Report Modal */}
      <Modal
        open={reportOpen}
        onClose={() => setReportOpen(false)}
        title="Signaler cette annonce"
        subtitle={`Référence ${ad.referenceCode} · ${ad.title}`}
        maxWidth="max-w-md"
      >
        <form onSubmit={handleSubmitReport} className="space-y-4">
          <p className="text-xs text-slate-600 dark:text-slate-300">
            Votre signalement est transmis directement à l’équipe de modération via le système de feedback sécurisé (Loi 18-07).
          </p>
          <div>
            <label className="field-label">Motif du signalement *</label>
            <textarea
              required
              rows={3}
              value={reportReason}
              onChange={(e) => setReportReason(e.target.value)}
              placeholder="Ex. Lien invalide, offre expirée, information trompeuse…"
              className="field-input min-h-[88px]"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setReportOpen(false)}
              className="min-h-[42px] rounded-full border border-petrol-200 px-4 text-xs font-bold text-petrol-800 cursor-pointer dark:border-white/15 dark:text-slate-200"
            >
              Annuler
            </button>
            <button
              type="submit"
              className="min-h-[42px] rounded-full bg-rose-600 px-5 text-xs font-bold text-white hover:bg-rose-700 cursor-pointer"
            >
              Envoyer le signalement
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        title="Supprimer cette campagne ?"
        subtitle={`${ad.referenceCode} · ${ad.title}`}
        maxWidth="max-w-sm"
      >
        <div className="space-y-4">
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
            Cette action est irréversible. L’annonce sera retirée de toutes les pages d’accueil ciblées.
          </p>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setDeleteOpen(false)}
              className="min-h-[42px] rounded-full border border-petrol-200 px-4 text-xs font-bold text-petrol-800 cursor-pointer dark:border-white/15 dark:text-slate-200"
            >
              Annuler
            </button>
            <button
              type="button"
              onClick={() => {
                setDeleteOpen(false);
                onDeleteAd?.(ad.id);
              }}
              className="min-h-[42px] rounded-full bg-rose-600 px-5 text-xs font-bold text-white hover:bg-rose-700 cursor-pointer"
            >
              Supprimer définitivement
            </button>
          </div>
        </div>
      </Modal>

      <ShareTicketModal
        ticket={ticketModal}
        onClose={() => setTicketModal(null)}
        onToast={onNotify}
      />
    </motion.div>
  );
}
