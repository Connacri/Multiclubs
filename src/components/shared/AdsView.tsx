import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  AlertCircle,
  ArrowUpRight,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  CreditCard,
  Eye,
  Image as ImageIcon,
  Layers,
  Maximize2,
  Megaphone,
  MousePointerClick,
  PanelTop,
  PauseCircle,
  Pencil,
  PlayCircle,
  Ruler,
  Search,
  ShieldCheck,
  SquareStack,
  Trash2,
  Upload,
  Wallet,
  XCircle,
} from 'lucide-react';
import type {
  AdAudience,
  AdCampaign,
  AdDisplayMode,
  AdPlacementId,
  AdStatus,
  AppRole,
  PaymentMethod,
  PulseClubDatabase,
} from '../../types/pulseclub';
import { uploadMediaWithFallback } from '../../lib/supabaseStorage';
import {
  AD_AUDIENCE_META,
  AD_PLACEMENTS,
  buildAdShareUrl,
  canRoleCreateAds,
  getAdPlacementSpec,
  getAdPrice,
  isValidExternalUrl,
} from '../../data/adsConfig';
import { THEME_ASSETS } from '../../data/themeAssets';
import { formatCurrency, formatDateShort } from '../../utils/logic';
import { ProfileHomeAds } from './AdSlotBanner';
import { TimedAdOverlay } from './TimedAdOverlay';
import { EASE_SMOOTH, Modal } from './UiPrimitives';

function AdPlacementIllustration({
  id,
  active,
}: {
  id: AdPlacementId;
  active: boolean;
}) {
  const frameCls = active
    ? 'border-white/25 bg-white/10'
    : 'border-petrol-200 bg-petrol-50/90 dark:border-white/15 dark:bg-white/5';
  const blockCls = active
    ? 'bg-white/20'
    : 'bg-petrol-200/80 dark:bg-white/15';
  const adCls = active ? 'bg-apricot-400' : 'bg-apricot-500';

  if (id === 'hero_banner') {
    return (
      <div
        aria-hidden="true"
        className={`relative flex h-12 w-16 shrink-0 flex-col gap-1 rounded-lg border p-1.5 ${frameCls}`}
      >
        <div className={`h-4 w-full rounded-[3px] ${adCls}`} />
        <div className="grid flex-1 grid-cols-2 gap-1">
          <div className={`rounded-[2px] ${blockCls}`} />
          <div className={`rounded-[2px] ${blockCls}`} />
        </div>
      </div>
    );
  }

  if (id === 'feed_card') {
    return (
      <div
        aria-hidden="true"
        className={`relative grid h-12 w-16 shrink-0 grid-cols-2 gap-1 rounded-lg border p-1.5 ${frameCls}`}
      >
        <div className={`h-4 rounded-[2px] ${blockCls}`} />
        <div className={`row-span-2 rounded-[3px] ${adCls}`} />
        <div className={`h-full rounded-[2px] ${blockCls}`} />
      </div>
    );
  }

  if (id === 'square_partner') {
    return (
      <div
        aria-hidden="true"
        className={`relative flex h-12 w-16 shrink-0 items-center justify-center gap-1 rounded-lg border p-1.5 ${frameCls}`}
      >
        <div className={`h-7 w-7 shrink-0 rounded-[3px] ${adCls}`} />
        <div className="flex flex-1 flex-col gap-1">
          <div className={`h-1.5 w-full rounded-full ${blockCls}`} />
          <div className={`h-1.5 w-4/5 rounded-full ${blockCls}`} />
          <div className={`h-1.5 w-3/5 rounded-full ${blockCls}`} />
        </div>
      </div>
    );
  }

  if (id === 'mobile_story') {
    return (
      <div
        aria-hidden="true"
        className={`relative flex h-12 w-16 shrink-0 items-center justify-center rounded-lg border p-1 ${frameCls}`}
      >
        <div
          className={`relative flex h-9 w-6 flex-col justify-between rounded-[5px] border p-0.5 ${
            active ? 'border-white/50 bg-apricot-400' : 'border-petrol-700/40 bg-apricot-500 dark:border-white/30'
          }`}
        >
          <div className="mx-auto h-0.5 w-2.5 rounded-full bg-white/80" />
          <div className="mx-auto h-1 w-3.5 rounded-full bg-white/85" />
        </div>
      </div>
    );
  }

  // schedule_strip (8:1)
  return (
    <div
      aria-hidden="true"
      className={`relative flex h-12 w-16 shrink-0 flex-col gap-1 rounded-lg border p-1.5 ${frameCls}`}
    >
      <div className={`h-1.5 w-full rounded-[2px] ${blockCls}`} />
      <div className={`h-1.5 w-full rounded-[2px] ${blockCls}`} />
      <div className={`h-2 w-full rounded-[2px] ${adCls}`} />
      <div className={`h-1.5 w-4/5 rounded-[2px] ${blockCls}`} />
    </div>
  );
}

export interface CreateAdPayload {
  title: string;
  subtitle: string;
  fullDescription?: string;
  promoCode?: string;
  locationNote?: string;
  ctaLabel: string;
  targetUrl: string;
  advertiserName: string;
  advertiserType: AdCampaign['advertiserType'];
  advertiserContact: string;
  placement: AdPlacementId;
  displayMode?: AdDisplayMode;
  displayDurationSec?: number;
  targetAudience: AdAudience[];
  clubId?: string;
  imageUrl?: string;
  imageWidth?: number;
  imageHeight?: number;
  imageSizeKb?: number;
  durationDays: 7 | 14 | 30;
  price: number;
  paymentMethod: PaymentMethod;
  prepaidCardId?: string;
}

export interface UpdateAdPayload {
  title: string;
  subtitle: string;
  fullDescription?: string;
  promoCode?: string;
  locationNote?: string;
  ctaLabel: string;
  targetUrl: string;
  advertiserName: string;
  advertiserContact: string;
  placement: AdPlacementId;
  displayMode?: AdDisplayMode;
  displayDurationSec?: number;
  targetAudience: AdAudience[];
  clubId?: string;
  imageUrl?: string;
  imageWidth?: number;
  imageHeight?: number;
  imageSizeKb?: number;
}

interface AdsViewProps {
  db: PulseClubDatabase;
  role: AppRole;
  defaultAdvertiserName: string;
  userEmail?: string | null;
  canPubliclyActivateAds?: boolean;
  initialEditAdId?: string | null;
  onConsumeInitialEdit?: () => void;
  onCreateAd: (payload: CreateAdPayload) => { ok: boolean; error?: string; createdAdId?: string };
  onUpdateAd?: (adId: string, patch: UpdateAdPayload) => { ok: boolean; error?: string };
  onDeleteAd?: (adId: string) => void;
  onModerateAd: (adId: string, status: AdStatus, reason?: string) => void;
  onClickAd: (adId: string) => void;
  onOpenAdDetail?: (adId: string) => void;
  onNotify?: (message: string, tone?: 'success' | 'info' | 'error') => void;
}

const STATUS_META: Record<AdStatus, { label: string; cls: string }> = {
  en_attente: { label: 'En attente', cls: 'bg-apricot-100 text-[#9A5B0B]' },
  active: { label: 'Active', cls: 'bg-emerald-100 text-emerald-800' },
  pause: { label: 'En pause', cls: 'bg-slate-200 text-slate-700' },
  refusee: { label: 'Refusée', cls: 'bg-rose-100 text-rose-800' },
  revoque: { label: 'Révoquée', cls: 'bg-rose-200 text-rose-900' },
};

const AUDIENCE_LIST: AdAudience[] = ['all', 'visiteur', 'club', 'coach', 'client', 'admin'];

const ROLE_TO_ADVERTISER_META: Record<
  AppRole,
  { type: AdCampaign['advertiserType']; label: string }
> = {
  admin: { type: 'club', label: 'Administrateur réseau' },
  club: { type: 'club', label: 'Club du réseau' },
  coach: { type: 'coach', label: 'Coach officiel' },
  extra: { type: 'partenaire', label: 'Utilisateur / Partenaire' },
  client: { type: 'membre', label: 'Adhérent' },
  visiteur: { type: 'partenaire', label: 'Visiteur' },
};

const DISPLAY_MODE_OPTIONS: {
  id: AdDisplayMode;
  label: string;
  shortLabel: string;
  desc: string;
  icon: typeof PanelTop;
}[] = [
  {
    id: 'banner_top',
    label: 'Bannière en haut',
    shortLabel: 'En haut',
    desc: 'Visible tout en haut de l’accueil des rôles ciblés.',
    icon: PanelTop,
  },
  {
    id: 'interstitial',
    label: 'Interstitiel',
    shortLabel: 'Interstitiel',
    desc: 'Carte flottante centrée avec minuterie et fermeture.',
    icon: SquareStack,
  },
  {
    id: 'fullscreen_timed',
    label: 'Plein écran minuté',
    shortLabel: 'Plein écran',
    desc: 'Prise d’écran complète avec compte à rebours.',
    icon: Maximize2,
  },
];

const DURATION_SEC_PRESETS = [5, 8, 10, 15] as const;

function getDisplayModeBadge(ad: Pick<AdCampaign, 'displayMode' | 'displayDurationSec'>): string {
  if (ad.displayMode === 'fullscreen_timed') {
    return `Plein écran · ${ad.displayDurationSec || 8}s`;
  }
  if (ad.displayMode === 'interstitial') {
    return `Interstitiel · ${ad.displayDurationSec || 8}s`;
  }
  return 'En haut';
}

function isAcceptedImageFile(file: File): boolean {
  if (['image/jpeg', 'image/pjpeg', 'image/jfif', 'image/png', 'image/webp'].includes(file.type)) {
    return true;
  }
  return /\.(jpe?g|jfif|png|webp)$/i.test(file.name);
}

/**
 * Renders the user-framed crop (offsetX/offsetY in 0..100, zoom >= 1) onto a canvas
 * at the placement's target resolution so slightly undersized or portrait images
 * (e.g. 736x1308 JFIF in a 1080x1080 square) export cleanly with the exact chosen framing.
 */
async function renderCroppedAdImage(
  src: string,
  targetWidth: number,
  targetHeight: number,
  offsetXPercent: number,
  offsetYPercent: number,
  zoom: number
): Promise<{ dataUrl: string; width: number; height: number; sizeKb: number } | null> {
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new window.Image();
      el.crossOrigin = 'anonymous';
      el.onload = () => resolve(el);
      el.onerror = reject;
      el.src = src;
    });
    const natW = img.naturalWidth;
    const natH = img.naturalHeight;
    if (!natW || !natH) return null;

    const canvas = document.createElement('canvas');
    canvas.width = targetWidth;
    canvas.height = targetHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    const targetRatio = targetWidth / targetHeight;
    const imgRatio = natW / natH;

    // Base cover crop dimensions in source pixels
    let baseCropW = natW;
    let baseCropH = natH;
    if (imgRatio > targetRatio) {
      baseCropW = natH * targetRatio;
    } else {
      baseCropH = natW / targetRatio;
    }

    const safeZoom = Math.max(1, Math.min(2.5, zoom));
    const cropW = baseCropW / safeZoom;
    const cropH = baseCropH / safeZoom;

    const maxX = Math.max(0, natW - cropW);
    const maxY = Math.max(0, natH - cropH);
    const sx = (Math.max(0, Math.min(100, offsetXPercent)) / 100) * maxX;
    const sy = (Math.max(0, Math.min(100, offsetYPercent)) / 100) * maxY;

    ctx.drawImage(img, sx, sy, cropW, cropH, 0, 0, targetWidth, targetHeight);
    let dataUrl = canvas.toDataURL('image/webp', 0.88);
    if (!dataUrl.startsWith('data:image/webp')) {
      dataUrl = canvas.toDataURL('image/jpeg', 0.88);
    }
    const approxBytes = Math.round(((dataUrl.length - (dataUrl.indexOf(',') + 1)) * 3) / 4);
    return {
      dataUrl,
      width: targetWidth,
      height: targetHeight,
      sizeKb: Math.max(1, Math.round(approxBytes / 1024)),
    };
  } catch {
    return null;
  }
}

function isSafeTargetUrlInput(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed || trimmed.startsWith('#')) return true;
  return isValidExternalUrl(trimmed);
}

export function AdsView({
  db,
  role,
  defaultAdvertiserName,
  userEmail,
  canPubliclyActivateAds = false,
  initialEditAdId,
  onConsumeInitialEdit,
  onCreateAd,
  onUpdateAd,
  onDeleteAd,
  onModerateAd,
  onClickAd,
  onOpenAdDetail,
  onNotify,
}: AdsViewProps) {
  const isStaff = role === 'admin' || role === 'club';
  const canCreateAds = canRoleCreateAds(role);
  const normEmail = (userEmail || '').trim().toLowerCase();
  const normAdv = defaultAdvertiserName.trim().toLowerCase();
  const ads = useMemo(() => {
    const all = db.ads || [];
    if (canPubliclyActivateAds && role === 'admin') return all;
    return all.filter((ad) => {
      if (ad.status === 'active') return true;
      const contact = (ad.advertiserContact || '').trim().toLowerCase();
      if (normEmail && contact && contact === normEmail) return true;
      if (role !== 'visiteur' && role !== 'client' && normAdv && ad.advertiserName.trim().toLowerCase() === normAdv) {
        return true;
      }
      return false;
    });
  }, [db.ads, canPubliclyActivateAds, role, normEmail, normAdv]);
  const activeCards = db.prepaidCards.filter((c) => c.status === 'active');

  const [tab, setTab] = useState<'gallery' | 'create' | 'guide' | 'moderation'>('gallery');

  // Gallery filters
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | AdStatus>('all');
  const [audienceFilter, setAudienceFilter] = useState<'all_filter' | AdAudience>('all_filter');
  const [placementFilter, setPlacementFilter] = useState<'all' | AdPlacementId>('all');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Create form state
  const [placement, setPlacement] = useState<AdPlacementId>('hero_banner');
  const [displayMode, setDisplayMode] = useState<AdDisplayMode>('banner_top');
  const [displayDurationSec, setDisplayDurationSec] = useState<number>(8);
  const [durationDays, setDurationDays] = useState<7 | 14 | 30>(14);
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [fullDescription, setFullDescription] = useState('');
  const [promoCode, setPromoCode] = useState('');
  const [locationNote, setLocationNote] = useState('');
  const [ctaLabel, setCtaLabel] = useState('Découvrir l’offre');
  const [targetUrl, setTargetUrl] = useState('');
  const [advertiserName, setAdvertiserName] = useState(defaultAdvertiserName);
  const [advertiserEdited, setAdvertiserEdited] = useState(false);
  const prevRoleRef = React.useRef(role);
  const derivedAdvertiserMeta = ROLE_TO_ADVERTISER_META[role] || ROLE_TO_ADVERTISER_META.extra;
  const advertiserType = derivedAdvertiserMeta.type;
  const [advertiserContact, setAdvertiserContact] = useState('');
  const [targetAudience, setTargetAudience] = useState<AdAudience[]>(['all']);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cash');
  const [prepaidCardId, setPrepaidCardId] = useState<string>(activeCards[0]?.id || '');
  const [termsAccepted, setTermsAccepted] = useState(false);

  // Image + dimension inspector & draggable crop state
  const [imageUrl, setImageUrl] = useState<string>(THEME_ASSETS.seasonBanner);
  const [imageWidth, setImageWidth] = useState<number>(1200);
  const [imageHeight, setImageHeight] = useState<number>(400);
  const [imageSizeKb, setImageSizeKb] = useState<number>(380);
  const [uploadedFileName, setUploadedFileName] = useState<string>('');
  const [showSafeZone, setShowSafeZone] = useState(true);
  const [cropX, setCropX] = useState<number>(50);
  const [cropY, setCropY] = useState<number>(50);
  const [cropZoom, setCropZoom] = useState<number>(1);
  const [isDraggingCrop, setIsDraggingCrop] = useState<boolean>(false);
  const dragStartRef = React.useRef<{ clientX: number; clientY: number; startX: number; startY: number } | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  // Edit modal state
  const [editingAd, setEditingAd] = useState<AdCampaign | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editSubtitle, setEditSubtitle] = useState('');
  const [editFullDesc, setEditFullDesc] = useState('');
  const [editPromoCode, setEditPromoCode] = useState('');
  const [editLocationNote, setEditLocationNote] = useState('');
  const [editCtaLabel, setEditCtaLabel] = useState('');
  const [editTargetUrl, setEditTargetUrl] = useState('');
  const [editAdvertiserName, setEditAdvertiserName] = useState('');
  const [editAdvertiserContact, setEditAdvertiserContact] = useState('');
  const [editPlacement, setEditPlacement] = useState<AdPlacementId>('hero_banner');
  const [editDisplayMode, setEditDisplayMode] = useState<AdDisplayMode>('banner_top');
  const [editDisplayDurationSec, setEditDisplayDurationSec] = useState<number>(8);
  const [editAudience, setEditAudience] = useState<AdAudience[]>(['all']);
  const [editImageUrl, setEditImageUrl] = useState<string | undefined>(undefined);
  const [editImageWidth, setEditImageWidth] = useState<number | undefined>(undefined);
  const [editImageHeight, setEditImageHeight] = useState<number | undefined>(undefined);
  const [editImageSizeKb, setEditImageSizeKb] = useState<number | undefined>(undefined);
  const [editCropX, setEditCropX] = useState<number>(50);
  const [editCropY, setEditCropY] = useState<number>(50);
  const [editCropZoom, setEditCropZoom] = useState<number>(1);
  const [isDraggingEditCrop, setIsDraggingEditCrop] = useState<boolean>(false);
  const editDragStartRef = React.useRef<{ clientX: number; clientY: number; startX: number; startY: number } | null>(null);
  const [editError, setEditError] = useState('');
  const [isSavingEdit, setIsSavingEdit] = useState(false);

  // Live overlay preview (interstitial / fullscreen_timed)
  const [previewOverlayAd, setPreviewOverlayAd] = useState<AdCampaign | null>(null);

  // Delete confirm modal
  const [deletingAd, setDeletingAd] = useState<AdCampaign | null>(null);

  const openEditModal = (ad: AdCampaign) => {
    setEditingAd(ad);
    setEditTitle(ad.title);
    setEditSubtitle(ad.subtitle);
    setEditFullDesc(ad.fullDescription || '');
    setEditPromoCode(ad.promoCode || '');
    setEditLocationNote(ad.locationNote || '');
    setEditCtaLabel(ad.ctaLabel);
    setEditTargetUrl(ad.targetUrl === '#' ? '' : ad.targetUrl);
    setEditAdvertiserName(ad.advertiserName);
    setEditAdvertiserContact(ad.advertiserContact);
    setEditPlacement(ad.placement);
    setEditDisplayMode(ad.displayMode || 'banner_top');
    setEditDisplayDurationSec(ad.displayDurationSec || 8);
    setEditAudience(ad.targetAudience.filter((a) => a !== 'extra').length > 0 ? ad.targetAudience.filter((a) => a !== 'extra') : ['all']);
    setEditImageUrl(ad.imageUrl);
    setEditImageWidth(ad.imageWidth);
    setEditImageHeight(ad.imageHeight);
    setEditImageSizeKb(ad.imageSizeKb);
    setEditCropX(50);
    setEditCropY(50);
    setEditCropZoom(1);
    setEditError('');
  };

  useEffect(() => {
    if (prevRoleRef.current !== role) {
      prevRoleRef.current = role;
      setAdvertiserEdited(false);
      setAdvertiserName(defaultAdvertiserName);
      return;
    }
    if (!advertiserEdited) {
      setAdvertiserName(defaultAdvertiserName);
    }
  }, [defaultAdvertiserName, role, advertiserEdited]);

  useEffect(() => {
    if (!canCreateAds && tab === 'create') {
      setTab('gallery');
    }
  }, [canCreateAds, tab]);

  useEffect(() => {
    if (!initialEditAdId) return;
    const found = ads.find((a) => a.id === initialEditAdId);
    if (found) {
      openEditModal(found);
    }
    onConsumeInitialEdit?.();
  }, [initialEditAdId, ads, onConsumeInitialEdit]);

  const spec = useMemo(() => getAdPlacementSpec(placement), [placement]);
  const price = useMemo(() => getAdPrice(placement, durationDays), [placement, durationDays]);

  const ratioDiff = useMemo(() => {
    if (!imageHeight) return 99;
    const actual = imageWidth / imageHeight;
    return Math.abs(actual - spec.aspectRatioValue) / spec.aspectRatioValue;
  }, [imageWidth, imageHeight, spec]);

  const sizeOk = imageSizeKb <= spec.maxSizeKb;
  const minHardW = Math.max(240, Math.round(spec.width * 0.4));
  const minHardH = Math.max(240, Math.round(spec.height * 0.4));
  const resHardBlocked = imageWidth < minHardW || imageHeight < minHardH;
  const resOptimal =
    imageWidth >= Math.round(spec.width * 0.85) &&
    imageHeight >= Math.round(spec.height * 0.85);
  const resAutoOptimized = !resHardBlocked && !resOptimal;
  const ratioOk = ratioDiff <= 0.2;

  const filteredAds = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return ads.filter((ad) => {
      if (statusFilter !== 'all' && ad.status !== statusFilter) return false;
      if (placementFilter !== 'all' && ad.placement !== placementFilter) return false;
      if (
        audienceFilter !== 'all_filter' &&
        !ad.targetAudience.includes('all') &&
        !ad.targetAudience.includes(audienceFilter)
      ) {
        return false;
      }
      if (q) {
        const hay = `${ad.title} ${ad.subtitle} ${ad.advertiserName} ${ad.referenceCode} ${ad.promoCode || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [ads, searchQuery, statusFilter, audienceFilter, placementFilter]);

  const handleImagePick = (
    e: React.ChangeEvent<HTMLInputElement>,
    target: 'create' | 'edit'
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (target === 'create') setFormError('');
    else setEditError('');

    if (!isAcceptedImageFile(file)) {
      const msg = 'Format non pris en charge. Utilisez JPG, JFIF, PNG ou WebP.';
      if (target === 'create') setFormError(msg);
      else setEditError(msg);
      return;
    }
    const kb = Math.max(1, Math.round(file.size / 1024));
    void uploadMediaWithFallback(file, 'ads', {
      ownerId: 'advertiser',
      maxFallbackBytes: 2 * 1024 * 1024,
    })
      .then((uploaded) => {
        const finalUrl = uploaded.url;
        if (!finalUrl) {
          const msg = 'Image trop volumineuse sans Supabase configuré.';
          if (target === 'create') setFormError(msg);
          else setEditError(msg);
          return;
        }
        const img = new window.Image();
        img.onload = () => {
          if (target === 'create') {
            setImageUrl(finalUrl);
            setImageWidth(img.naturalWidth);
            setImageHeight(img.naturalHeight);
            setImageSizeKb(kb);
            setUploadedFileName(file.name);
            setCropX(50);
            setCropY(50);
            setCropZoom(1);
          } else {
            setEditImageUrl(finalUrl);
            setEditImageWidth(img.naturalWidth);
            setEditImageHeight(img.naturalHeight);
            setEditImageSizeKb(kb);
            setEditCropX(50);
            setEditCropY(50);
            setEditCropZoom(1);
          }
        };
        img.onerror = () => {
          const msg = 'Impossible de lire ce fichier image. Essayez de le réenregistrer en JPG, PNG ou WebP.';
          if (target === 'create') setFormError(msg);
          else setEditError(msg);
        };
        img.src = finalUrl;
      })
      .catch((err) => {
        const msg = err instanceof Error ? err.message : 'Échec de l’envoi de l’image.';
        if (target === 'create') setFormError(msg);
        else setEditError(msg);
      });
  };

  const handleCropPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    setIsDraggingCrop(true);
    dragStartRef.current = {
      clientX: e.clientX,
      clientY: e.clientY,
      startX: cropX,
      startY: cropY,
    };
  };

  const handleCropPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDraggingCrop || !dragStartRef.current) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const dx = e.clientX - dragStartRef.current.clientX;
    const dy = e.clientY - dragStartRef.current.clientY;
    // Invert movement so dragging down reveals higher part of photo (natural grab feel)
    const sensitivity = 100 / Math.max(120, Math.min(rect.width, rect.height));
    const nextX = Math.max(0, Math.min(100, dragStartRef.current.startX - dx * sensitivity));
    const nextY = Math.max(0, Math.min(100, dragStartRef.current.startY - dy * sensitivity));
    setCropX(Math.round(nextX * 10) / 10);
    setCropY(Math.round(nextY * 10) / 10);
  };

  const handleCropPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isDraggingCrop) {
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // ignore
      }
      setIsDraggingCrop(false);
      dragStartRef.current = null;
    }
  };

  const toggleAudienceValue = (
    list: AdAudience[],
    aud: AdAudience
  ): AdAudience[] => {
    if (aud === 'all') return ['all'];
    const cleaned = list.filter((x) => x !== 'all');
    const next = cleaned.includes(aud)
      ? cleaned.filter((x) => x !== aud)
      : [...cleaned, aud];
    return next.length === 0 ? ['all'] : next;
  };

  const handleCopyLink = async (ad: AdCampaign) => {
    const url = buildAdShareUrl(ad.referenceCode);
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(ad.id);
      onNotify?.(`Lien dédié de ${ad.referenceCode} copié !`, 'success');
      window.setTimeout(() => setCopiedId((curr) => (curr === ad.id ? null : curr)), 2000);
    } catch {
      onNotify?.(url, 'info');
    }
  };

  const handleOpenDedicated = (adId: string) => {
    onClickAd(adId);
    onOpenAdDetail?.(adId);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    if (!canCreateAds) {
      setFormError('Les adhérents et visiteurs ne peuvent pas créer de publicités.');
      return;
    }
    if (!title.trim() || !advertiserName.trim()) {
      setFormError('Veuillez renseigner le titre de l’annonce et le nom de l’annonceur.');
      return;
    }
    if (!isSafeTargetUrlInput(targetUrl)) {
      setFormError('Le lien de destination doit commencer par https:// ou http:// (ou rester vide).');
      return;
    }
    if (!sizeOk) {
      setFormError(
        `Le visuel dépasse le poids maximal autorisé (${imageSizeKb} Ko > ${spec.maxSizeKb} Ko). Compressez-le avant le paiement.`
      );
      return;
    }
    if (resHardBlocked) {
      setFormError(
        `Image trop petite (${imageWidth}×${imageHeight} px). Minimum absolu : ${minHardW}×${minHardH} px.`
      );
      return;
    }
    if (!termsAccepted) {
      setFormError('Veuillez accepter les conditions de diffusion et de confidentialité.');
      return;
    }

    setIsSubmitting(true);
    let finalImageUrl = imageUrl;
    let finalW = imageWidth;
    let finalH = imageHeight;
    let finalKb = imageSizeKb;

    // Apply user's drag-to-reposition crop & smooth upscale when ratio differs, zoomed, or slightly undersized
    if (!ratioOk || resAutoOptimized || cropZoom > 1 || cropX !== 50 || cropY !== 50) {
      const exported = await renderCroppedAdImage(
        imageUrl,
        spec.width,
        spec.height,
        cropX,
        cropY,
        cropZoom
      );
      if (exported) {
        finalImageUrl = exported.dataUrl;
        finalW = exported.width;
        finalH = exported.height;
        finalKb = exported.sizeKb;
      }
    }
    setIsSubmitting(false);

    const res = onCreateAd({
      title: title.trim(),
      subtitle: subtitle.trim() || 'Annonce partenaire publiée sur le réseau PulseClub.',
      fullDescription: fullDescription.trim() || undefined,
      promoCode: promoCode.trim().toUpperCase() || undefined,
      locationNote: locationNote.trim() || undefined,
      ctaLabel: ctaLabel.trim() || 'En savoir plus',
      targetUrl: targetUrl.trim() || '#',
      advertiserName: advertiserName.trim(),
      advertiserType,
      advertiserContact: advertiserContact.trim() || 'Non précisé',
      placement,
      displayMode,
      displayDurationSec: displayMode !== 'banner_top' ? displayDurationSec : undefined,
      targetAudience: targetAudience.filter((a) => a !== 'extra').length > 0 ? targetAudience.filter((a) => a !== 'extra') : ['all'],
      clubId: undefined,
      imageUrl: finalImageUrl,
      imageWidth: finalW,
      imageHeight: finalH,
      imageSizeKb: finalKb,
      durationDays,
      price,
      paymentMethod,
      prepaidCardId: paymentMethod === 'carte_prepayee' ? prepaidCardId : undefined,
    });
    if (!res.ok) {
      setFormError(res.error || 'Paiement refusé.');
      return;
    }
    setTitle('');
    setSubtitle('');
    setFullDescription('');
    setPromoCode('');
    setLocationNote('');
    setTargetUrl('');
    setDisplayMode('banner_top');
    setDisplayDurationSec(8);
    setCropX(50);
    setCropY(50);
    setCropZoom(1);
    setUploadedFileName('');
    setTermsAccepted(false);
    setTab('gallery');
  };

  const handleEditCropPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    setIsDraggingEditCrop(true);
    editDragStartRef.current = {
      clientX: e.clientX,
      clientY: e.clientY,
      startX: editCropX,
      startY: editCropY,
    };
  };

  const handleEditCropPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDraggingEditCrop || !editDragStartRef.current) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const dx = e.clientX - editDragStartRef.current.clientX;
    const dy = e.clientY - editDragStartRef.current.clientY;
    const sensitivity = 100 / Math.max(120, Math.min(rect.width, rect.height));
    setEditCropX(Math.round(Math.max(0, Math.min(100, editDragStartRef.current.startX - dx * sensitivity)) * 10) / 10);
    setEditCropY(Math.round(Math.max(0, Math.min(100, editDragStartRef.current.startY - dy * sensitivity)) * 10) / 10);
  };

  const handleEditCropPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isDraggingEditCrop) {
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // ignore
      }
      setIsDraggingEditCrop(false);
      editDragStartRef.current = null;
    }
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingAd || !onUpdateAd) return;
    setEditError('');
    if (!editTitle.trim() || !editAdvertiserName.trim()) {
      setEditError('Le titre et le nom de l’annonceur sont obligatoires.');
      return;
    }
    if (!isSafeTargetUrlInput(editTargetUrl)) {
      setEditError('Le lien externe doit commencer par https:// ou http://.');
      return;
    }
    const editSpec = getAdPlacementSpec(editPlacement);
    if (editImageSizeKb && editImageSizeKb > editSpec.maxSizeKb) {
      setEditError(`Le visuel dépasse ${editSpec.maxSizeKb} Ko.`);
      return;
    }

    let finalEditUrl = editImageUrl;
    let finalEditW = editImageWidth;
    let finalEditH = editImageHeight;
    let finalEditKb = editImageSizeKb;

    if (editImageUrl && (editCropZoom > 1 || editCropX !== 50 || editCropY !== 50)) {
      setIsSavingEdit(true);
      const exported = await renderCroppedAdImage(
        editImageUrl,
        editSpec.width,
        editSpec.height,
        editCropX,
        editCropY,
        editCropZoom
      );
      setIsSavingEdit(false);
      if (exported) {
        finalEditUrl = exported.dataUrl;
        finalEditW = exported.width;
        finalEditH = exported.height;
        finalEditKb = exported.sizeKb;
      }
    }

    const res = onUpdateAd(editingAd.id, {
      title: editTitle.trim(),
      subtitle: editSubtitle.trim() || 'Annonce partenaire PulseClub.',
      fullDescription: editFullDesc.trim() || undefined,
      promoCode: editPromoCode.trim().toUpperCase() || undefined,
      locationNote: editLocationNote.trim() || undefined,
      ctaLabel: editCtaLabel.trim() || 'Découvrir',
      targetUrl: editTargetUrl.trim() || '#',
      advertiserName: editAdvertiserName.trim(),
      advertiserContact: editAdvertiserContact.trim() || 'Non précisé',
      placement: editPlacement,
      displayMode: editDisplayMode,
      displayDurationSec: editDisplayMode !== 'banner_top' ? editDisplayDurationSec : undefined,
      targetAudience: editAudience.filter((a) => a !== 'extra').length > 0 ? editAudience.filter((a) => a !== 'extra') : ['all'],
      clubId: undefined,
      imageUrl: finalEditUrl,
      imageWidth: finalEditW,
      imageHeight: finalEditH,
      imageSizeKb: finalEditKb,
    });
    if (!res.ok) {
      setEditError(res.error || 'Impossible de modifier cette annonce.');
      return;
    }
    setEditingAd(null);
  };

  const totalImpressions = ads.reduce((acc, a) => acc + a.impressions, 0);
  const totalClicks = ads.reduce((acc, a) => acc + a.clicks, 0);
  const pendingCount = ads.filter((a) => a.status === 'en_attente').length;

  return (
    <div className="space-y-6 w-full min-w-0">
      {/* Hero Banner */}
      <div className="card-petrol rounded-[28px] p-5 sm:p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="space-y-2 min-w-0">
            <p className="text-xs font-semibold text-apricot-400">
              {canCreateAds
                ? 'Régie publicitaire · Validation admin obligatoire avant affichage public'
                : 'Offres partenaires actives · Consultation ouverte aux adhérents & visiteurs'}
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-white leading-tight [text-wrap:balance]">
              Espace Publicités &amp; <span className="text-apricot-400">Sponsoring</span>
            </h1>
            <p className="text-sm text-white/80 max-w-2xl">
              {canCreateAds
                ? 'Chaque annonce dispose de sa page dédiée partageable et cible directement les profils sélectionnés. Tout utilisateur connecté peut soumettre une annonce après paiement ; elle reste en attente jusqu’à validation de l’administrateur.'
                : 'Découvrez les annonces et avantages partenaires validés sur le réseau. Connectez-vous pour souscrire une offre publicitaire et publier votre annonce.'}
            </p>
          </div>
          <div className="grid grid-cols-3 gap-2.5 shrink-0 text-center">
            <div className="rounded-2xl bg-white/10 px-3.5 py-2.5">
              <p className="text-[11px] font-semibold text-white/75">Vues</p>
              <p className="font-display text-base sm:text-lg font-extrabold tabular-nums text-white">
                {totalImpressions.toLocaleString('fr-FR')}
              </p>
            </div>
            <div className="rounded-2xl bg-white/10 px-3.5 py-2.5">
              <p className="text-[11px] font-semibold text-white/75">Clics</p>
              <p className="font-display text-base sm:text-lg font-extrabold tabular-nums text-apricot-400">
                {totalClicks}
              </p>
            </div>
            <div className="rounded-2xl bg-white/10 px-3.5 py-2.5">
              <p className="text-[11px] font-semibold text-white/75">Actives</p>
              <p className="font-display text-base sm:text-lg font-extrabold tabular-nums text-white">
                {ads.filter((a) => a.status === 'active').length}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Extra Profile Homepage Showcase */}
      {role === 'extra' && tab === 'gallery' && (
        <ProfileHomeAds
          ads={ads}
          audience="extra"
          heading="Annonces actives affichées sur votre accueil Extra"
          onClickAd={onClickAd}
          onOpenAdDetail={onOpenAdDetail}
        />
      )}

      {/* Navigation Tabs */}
      <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
        {[
          { id: 'gallery' as const, label: `Campagnes (${ads.length})`, icon: Megaphone },
          ...(canCreateAds
            ? [{ id: 'create' as const, label: 'Créer & payer une ad', icon: CreditCard }]
            : []),
          { id: 'guide' as const, label: 'Guide dimensions & résolutions', icon: Ruler },
          ...(isStaff
            ? [{ id: 'moderation' as const, label: `Modération (${pendingCount})`, icon: ShieldCheck }]
            : []),
        ].map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`inline-flex min-h-[42px] shrink-0 items-center gap-2 rounded-full px-4 text-xs font-bold whitespace-nowrap cursor-pointer transition-colors ${
                active
                  ? 'bg-petrol-800 text-white'
                  : 'bg-white border border-petrol-200 text-petrol-800 hover:bg-petrol-50 dark:bg-petrol-900 dark:text-slate-200 dark:border-white/10'
              }`}
            >
              <Icon className={`h-4 w-4 ${active ? 'text-apricot-400' : ''}`} />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* GALLERY */}
      {tab === 'gallery' && (
        <div className="space-y-4 min-w-0">
          {/* Search & Filters */}
          <div className="card-porcelain rounded-[22px] p-3.5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            <div className="relative">
              <Search className="h-4 w-4 text-petrol-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Rechercher titre, code, annonceur…"
                className="field-input pl-9 min-h-[40px]"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'all' | AdStatus)}
              aria-label="Filtrer par statut"
              className="field-select min-h-[40px]"
            >
              <option value="all">Tous les statuts</option>
              <option value="active">Actives</option>
              <option value="en_attente">En attente</option>
              <option value="pause">En pause</option>
              <option value="refusee">Refusées</option>
            </select>
            <select
              value={audienceFilter}
              onChange={(e) =>
                setAudienceFilter(e.target.value as 'all_filter' | AdAudience)
              }
              aria-label="Filtrer par profil cible"
              className="field-select min-h-[40px]"
            >
              <option value="all_filter">Tous les profils cibles</option>
              {AUDIENCE_LIST.filter((a) => a !== 'all').map((aud) => (
                <option key={aud} value={aud}>
                  Cible : {AD_AUDIENCE_META[aud].label}
                </option>
              ))}
            </select>
            <select
              value={placementFilter}
              onChange={(e) =>
                setPlacementFilter(e.target.value as 'all' | AdPlacementId)
              }
              aria-label="Filtrer par format"
              className="field-select min-h-[40px]"
            >
              <option value="all">Tous les formats</option>
              {AD_PLACEMENTS.map((pl) => (
                <option key={pl.id} value={pl.id}>
                  {pl.label}
                </option>
              ))}
            </select>
          </div>

          {filteredAds.length === 0 ? (
            <div className="card-porcelain rounded-[26px] p-10 text-center space-y-2">
              <p className="font-display text-base font-bold text-petrol-900 dark:text-white">
                Aucune annonce ne correspond à vos filtres
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setStatusFilter('all');
                  setAudienceFilter('all_filter');
                  setPlacementFilter('all');
                }}
                className="text-xs font-bold text-apricot-600 hover:underline cursor-pointer"
              >
                Réinitialiser les filtres
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 min-w-0">
              {filteredAds.map((ad, idx) => {
                const st = STATUS_META[ad.status];
                const pl = getAdPlacementSpec(ad.placement);
                const ctr =
                  ad.impressions > 0
                    ? ((ad.clicks / ad.impressions) * 100).toFixed(1)
                    : '0.0';
                const copied = copiedId === ad.id;
                return (
                  <motion.article
                    key={ad.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.22, delay: Math.min(idx * 0.04, 0.2), ease: EASE_SMOOTH }}
                    className="card-porcelain rounded-[26px] overflow-hidden flex flex-col min-w-0"
                  >
                    <button
                      type="button"
                      onClick={() => handleOpenDedicated(ad.id)}
                      className="relative h-36 bg-[#FFF0DF] text-left cursor-pointer"
                      aria-label={`Ouvrir la page dédiée de ${ad.title}`}
                    >
                      {ad.imageUrl && (
                        <img
referrerPolicy="no-referrer"                           src={ad.imageUrl}
                          alt={ad.title}
                          className="h-full w-full object-cover"
                        />
                      )}
                      <span className={`absolute top-3 right-3 rounded-full px-2.5 py-1 text-[11px] font-bold ${st.cls}`}>
                        {st.label}
                      </span>
                      <span className="absolute bottom-2.5 left-3 rounded-full bg-petrol-900/85 px-2.5 py-0.5 text-[11px] font-bold text-apricot-400">
                        {pl.shortLabel}
                      </span>
                    </button>

                    <div className="p-4 flex-1 flex flex-col gap-3 min-w-0">
                      <div className="min-w-0">
                        <p className="text-[11px] font-semibold text-apricot-600 truncate">
                          {ad.advertiserName} · {ad.referenceCode}
                        </p>
                        <h3 className="font-display text-base font-bold text-petrol-900 dark:text-white leading-snug mt-0.5">
                          {ad.title}
                        </h3>
                        <p className="text-xs text-petrol-700/80 dark:text-slate-300 mt-1 line-clamp-2">
                          {ad.subtitle}
                        </p>
                        <div className="flex flex-wrap gap-1 mt-2">
                          <span className="inline-flex items-center gap-1 rounded-full bg-apricot-100 px-2 py-0.5 text-[11px] font-bold text-petrol-950">
                            {ad.displayMode === 'fullscreen_timed' ? (
                              <Maximize2 className="h-3 w-3 text-apricot-700" />
                            ) : ad.displayMode === 'interstitial' ? (
                              <SquareStack className="h-3 w-3 text-apricot-700" />
                            ) : (
                              <PanelTop className="h-3 w-3 text-apricot-700" />
                            )}
                            {getDisplayModeBadge(ad)}
                          </span>
                          {ad.targetAudience.map((aud) => (
                            <span
                              key={aud}
                              className="rounded-full bg-petrol-50 px-2 py-0.5 text-[11px] font-bold text-petrol-700 dark:bg-white/10 dark:text-slate-300"
                            >
                              {AD_AUDIENCE_META[aud]?.shortLabel || aud}
                            </span>
                          ))}
                        </div>
                      </div>

                      <div className="mt-auto space-y-2.5">
                        <div className="grid grid-cols-3 gap-2 rounded-xl bg-petrol-50 p-2 text-center text-[11px] dark:bg-white/5 tabular-nums">
                          <div>
                            <Eye className="h-3.5 w-3.5 mx-auto text-petrol-600" />
                            <span className="font-bold">{ad.impressions}</span>
                          </div>
                          <div>
                            <MousePointerClick className="h-3.5 w-3.5 mx-auto text-apricot-600" />
                            <span className="font-bold">{ad.clicks}</span>
                          </div>
                          <div>
                            <span className="text-[11px] text-petrol-600 block">CTR</span>
                            <span className="font-bold">{ctr}%</span>
                          </div>
                        </div>

                        <div className="flex items-center justify-between gap-2 text-[11px] text-petrol-600 dark:text-slate-400">
                          <span className="font-mono font-bold text-petrol-900 dark:text-apricot-400">
                            {formatCurrency(ad.price, db.settings.currency)}
                          </span>
                          <span>Jusqu’au {formatDateShort(ad.endsAt)}</span>
                        </div>

                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleOpenDedicated(ad.id)}
                            className="flex-1 min-h-[38px] inline-flex items-center justify-center gap-1.5 rounded-full bg-petrol-800 px-3 text-xs font-bold text-white hover:bg-petrol-700 cursor-pointer"
                          >
                            <span>Page dédiée</span>
                            <ArrowUpRight className="h-3.5 w-3.5 text-apricot-400" />
                          </button>
                          {(ad.displayMode === 'interstitial' || ad.displayMode === 'fullscreen_timed') && (
                            <button
                              type="button"
                              onClick={() => setPreviewOverlayAd(ad)}
                              title="Aperçu interstitiel / plein écran"
                              aria-label="Aperçu écran"
                              className="inline-flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-full border border-apricot-300 bg-apricot-50 text-petrol-950 hover:bg-apricot-200 cursor-pointer"
                            >
                              <Maximize2 className="h-4 w-4" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleCopyLink(ad)}
                            title="Copier le lien dédié"
                            aria-label="Copier le lien dédié"
                            className="inline-flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-full border border-petrol-200 bg-white text-petrol-800 hover:border-apricot-500 cursor-pointer dark:bg-petrol-900 dark:border-white/15 dark:text-slate-200"
                          >
                            {copied ? (
                              <Check className="h-4 w-4 text-emerald-600" />
                            ) : (
                              <Copy className="h-4 w-4" />
                            )}
                          </button>
                          {isStaff && onUpdateAd && (
                            <button
                              type="button"
                              onClick={() => openEditModal(ad)}
                              title="Modifier l’annonce"
                              aria-label="Modifier l’annonce"
                              className="inline-flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-full border border-petrol-200 bg-white text-petrol-800 hover:border-apricot-500 cursor-pointer dark:bg-petrol-900 dark:border-white/15 dark:text-slate-200"
                            >
                              <Pencil className="h-4 w-4" />
                            </button>
                          )}
                          {isStaff && onDeleteAd && (
                            <button
                              type="button"
                              onClick={() => setDeletingAd(ad)}
                              title="Supprimer l’annonce"
                              aria-label="Supprimer l’annonce"
                              className="inline-flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-full border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 cursor-pointer dark:bg-rose-950/30 dark:border-rose-500/30 dark:text-rose-300"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </motion.article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* CREATE & PAY AD */}
      {tab === 'create' && canCreateAds && (
        <form onSubmit={handleSubmit} className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start min-w-0">
          {/* Left Form Column */}
          <div className="xl:col-span-7 card-porcelain rounded-[28px] p-4 sm:p-6 space-y-5 min-w-0">
            <div>
              <h2 className="font-display text-lg font-bold text-petrol-900 dark:text-white">
                1. Choisissez votre emplacement &amp; format
              </h2>
              <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {AD_PLACEMENTS.map((pl) => {
                  const active = placement === pl.id;
                  return (
                    <button
                      key={pl.id}
                      type="button"
                      onClick={() => setPlacement(pl.id)}
                      className={`flex items-center gap-3 rounded-2xl border p-3 text-left transition-all cursor-pointer ${
                        active
                          ? 'border-petrol-800 bg-petrol-800 text-white'
                          : 'border-petrol-200 bg-white text-petrol-900 hover:border-apricot-500 dark:bg-petrol-950 dark:text-white dark:border-white/15'
                      }`}
                    >
                      <AdPlacementIllustration id={pl.id} active={active} />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-display text-sm font-bold leading-tight">{pl.label}</span>
                          <span className={`font-mono text-[11px] font-bold shrink-0 ${active ? 'text-apricot-400' : 'text-apricot-600'}`}>
                            {pl.width}×{pl.height}
                          </span>
                        </div>
                        <p className={`text-[11px] mt-1 leading-snug ${active ? 'text-white/75' : 'text-petrol-600 dark:text-slate-300'}`}>
                          Ratio {pl.aspectRatioLabel} · Max {Math.round(pl.maxSizeKb / 1024 * 10) / 10} Mo · Dès {formatCurrency(pl.price7Days, db.settings.currency)}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="mt-4 space-y-2.5">
                <label className="field-label">
                  Mode d’affichage sur l’accueil des rôles ciblés
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {DISPLAY_MODE_OPTIONS.map((opt) => {
                    const Icon = opt.icon;
                    const active = displayMode === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setDisplayMode(opt.id)}
                        className={`rounded-2xl border p-3 text-left transition-all cursor-pointer ${
                          active
                            ? 'border-apricot-500 bg-apricot-50 text-petrol-950 dark:bg-apricot-500/20 dark:text-white'
                            : 'border-petrol-200 bg-white text-petrol-900 hover:border-apricot-400 dark:bg-petrol-950 dark:text-white dark:border-white/15'
                        }`}
                      >
                        <div className="flex items-center gap-2 font-display text-xs font-bold">
                          <Icon className={`h-4 w-4 shrink-0 ${active ? 'text-apricot-600' : 'text-petrol-500'}`} />
                          <span>{opt.label}</span>
                        </div>
                        <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-1 leading-snug">
                          {opt.desc}
                        </p>
                      </button>
                    );
                  })}
                </div>

                {displayMode !== 'banner_top' && (
                  <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-2xl bg-petrol-50 px-3.5 py-2.5 dark:bg-white/5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-petrol-900 dark:text-white">
                        <Clock className="h-3.5 w-3.5 text-apricot-600" />
                        Durée d’affichage :
                      </span>
                      {DURATION_SEC_PRESETS.map((sec) => (
                        <button
                          key={sec}
                          type="button"
                          onClick={() => setDisplayDurationSec(sec)}
                          className={`min-h-[32px] rounded-full px-3 text-xs font-bold cursor-pointer ${
                            displayDurationSec === sec
                              ? 'bg-petrol-800 text-white'
                              : 'bg-white text-petrol-800 border border-petrol-200 dark:bg-petrol-900 dark:text-slate-200 dark:border-white/15'
                          }`}
                        >
                          {sec} s
                        </button>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setPreviewOverlayAd({
                          id: 'preview-draft',
                          referenceCode: 'APERÇU',
                          title: title.trim() || 'Titre de votre publicité',
                          subtitle: subtitle.trim() || 'Aperçu du rendu avec compte à rebours sur l’accueil ciblé.',
                          ctaLabel: ctaLabel.trim() || 'Découvrir l’offre',
                          promoCode: promoCode.trim().toUpperCase() || undefined,
                          targetUrl: targetUrl.trim() || '#',
                          advertiserName: advertiserName.trim() || 'Annonceur',
                          advertiserType,
                          advertiserContact: advertiserContact.trim() || '',
                          placement,
                          displayMode,
                          displayDurationSec,
                          targetAudience,
                          imageUrl,
                          durationDays,
                          price,
                          paymentMethod,
                          status: 'active',
                          impressions: 0,
                          clicks: 0,
                          createdAt: new Date().toISOString(),
                          startsAt: new Date().toISOString().slice(0, 10),
                          endsAt: new Date().toISOString().slice(0, 10),
                        })
                      }
                      className="inline-flex min-h-[32px] items-center gap-1.5 rounded-full bg-apricot-500 px-3 text-xs font-bold text-petrol-950 hover:bg-apricot-400 cursor-pointer"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      <span>Tester l’aperçu</span>
                    </button>
                  </div>
                )}
              </div>
            </div>

            <div className="space-y-3">
              <h2 className="font-display text-lg font-bold text-petrol-900 dark:text-white">
                2. Contenu de la page dédiée &amp; ciblage
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="field-label">Nom de l’annonceur *</label>
                  <input
                    type="text"
                    required
                    value={advertiserName}
                    onChange={(e) => {
                      setAdvertiserEdited(true);
                      setAdvertiserName(e.target.value);
                    }}
                    className="field-input"
                  />
                  <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                    Prérempli depuis votre profil — modifiable librement.
                  </p>
                </div>
                <div>
                  <span className="field-label">Type de compte (automatique)</span>
                  <div className="flex min-h-[44px] items-center gap-2 rounded-xl border border-petrol-200 bg-petrol-50/80 px-3 text-xs font-bold text-petrol-900 dark:border-white/15 dark:bg-white/5 dark:text-white">
                    <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                    <span className="truncate">{derivedAdvertiserMeta.label}</span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="field-label">Titre de la publicité *</label>
                  <input
                    type="text"
                    required
                    maxLength={70}
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Ex. Pack Nutrition & Récupération -20%"
                    className="field-input"
                  />
                </div>
                <div>
                  <label className="field-label">Bouton d’action (CTA)</label>
                  <input
                    type="text"
                    maxLength={32}
                    value={ctaLabel}
                    onChange={(e) => setCtaLabel(e.target.value)}
                    className="field-input"
                  />
                </div>
              </div>

              <div>
                <label className="field-label">Accroche courte (affichée sur l’accueil)</label>
                <textarea
                  rows={2}
                  maxLength={150}
                  value={subtitle}
                  onChange={(e) => setSubtitle(e.target.value)}
                  placeholder="Résumez votre offre en 1–2 phrases…"
                  className="field-input min-h-[68px]"
                />
              </div>

              <div>
                <label className="field-label">Description complète (page dédiée)</label>
                <textarea
                  rows={3}
                  maxLength={1200}
                  value={fullDescription}
                  onChange={(e) => setFullDescription(e.target.value)}
                  placeholder="Détails de l’offre, conditions, horaires, avantages adhérents PulseClub…"
                  className="field-input min-h-[88px]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="field-label">Code promo (optionnel)</label>
                  <input
                    type="text"
                    maxLength={20}
                    value={promoCode}
                    onChange={(e) => setPromoCode(e.target.value.toUpperCase())}
                    placeholder="Ex. PULSE20"
                    className="field-input font-mono uppercase"
                  />
                </div>
                <div>
                  <label className="field-label">Lieu / disponibilité (optionnel)</label>
                  <input
                    type="text"
                    maxLength={80}
                    value={locationNote}
                    onChange={(e) => setLocationNote(e.target.value)}
                    placeholder="Ex. Hydra, Alger · Livraison 48 wilayas"
                    className="field-input"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="field-label">Lien externe (https://...)</label>
                  <input
                    type="text"
                    value={targetUrl}
                    onChange={(e) => setTargetUrl(e.target.value)}
                    placeholder="https://monsite.dz"
                    className="field-input"
                  />
                </div>
                <div>
                  <label className="field-label">Contact (tél. ou email)</label>
                  <input
                    type="text"
                    value={advertiserContact}
                    onChange={(e) => setAdvertiserContact(e.target.value)}
                    placeholder="+213 550... ou mail"
                    className="field-input"
                  />
                </div>
              </div>

              <div>
                <label className="field-label">
                  Pages d’accueil ciblées (l’annonce s’affichera sur chaque profil sélectionné)
                </label>
                <div className="flex flex-wrap gap-2">
                  {AUDIENCE_LIST.map((aud) => {
                    const active = targetAudience.includes(aud);
                    return (
                      <button
                        key={aud}
                        type="button"
                        onClick={() =>
                          setTargetAudience((prev) => toggleAudienceValue(prev, aud))
                        }
                        className={`min-h-[36px] rounded-full px-3.5 text-xs font-bold cursor-pointer ${
                          active
                            ? 'bg-petrol-800 text-white'
                            : 'bg-petrol-50 text-petrol-800 dark:bg-white/10 dark:text-slate-200'
                        }`}
                      >
                        {AD_AUDIENCE_META[aud].label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Duration & Payment */}
            <div className="rounded-3xl bg-[#FFF0DF] p-4 sm:p-5 space-y-4 dark:bg-apricot-500/12">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-display text-base font-bold text-petrol-900 dark:text-white flex items-center gap-2">
                  <Wallet className="h-4 w-4 text-apricot-600" />
                  <span>3. Durée &amp; Règlement</span>
                </h3>
                <span className="font-mono text-lg font-extrabold tabular-nums text-petrol-900 dark:text-apricot-400">
                  {formatCurrency(price, db.settings.currency)}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2">
                {([7, 14, 30] as const).map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setDurationDays(d)}
                    className={`min-h-[44px] rounded-2xl text-xs font-bold cursor-pointer transition-colors ${
                      durationDays === d
                        ? 'bg-petrol-800 text-white'
                        : 'bg-white text-petrol-900 dark:bg-petrol-900 dark:text-white'
                    }`}
                  >
                    {d} jours
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                  aria-label="Mode de paiement publicité"
                  className="field-select"
                >
                  <option value="cash">Espèces / Virement guichet</option>
                  <option value="carte_prepayee">Carte prépayée PulseClub</option>
                </select>

                {paymentMethod === 'carte_prepayee' && (
                  <select
                    value={prepaidCardId}
                    onChange={(e) => setPrepaidCardId(e.target.value)}
                    aria-label="Choisir carte prépayée"
                    className="field-select"
                  >
                    {activeCards.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.code} · {formatCurrency(c.balance, db.settings.currency)}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              <label className="flex items-start gap-2.5 text-xs text-petrol-900 dark:text-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={termsAccepted}
                  onChange={(e) => setTermsAccepted(e.target.checked)}
                  className="mt-0.5 h-4 w-4 shrink-0 accent-[#14404E]"
                />
                <span>
                  J’accepte la charte publicitaire et les clauses de confidentialité (Loi 18-07) : aucun contenu trompeur, respect des mineurs et validation préalable par la direction du club.
                </span>
              </label>

              {formError && (
                <p className="rounded-xl bg-rose-100 px-3 py-2 text-xs font-semibold text-rose-800">
                  {formError}
                </p>
              )}

              <button
                type="submit"
                disabled={isSubmitting}
                className="btn-amber w-full min-h-[48px] inline-flex items-center justify-center gap-2 rounded-full bg-apricot-500 px-6 text-sm font-bold text-petrol-950 hover:bg-apricot-400 cursor-pointer disabled:opacity-60"
              >
                <CreditCard className="h-4 w-4" />
                <span>
                  {isSubmitting
                    ? 'Préparation du visuel…'
                    : canPubliclyActivateAds
                    ? `Publier & activer (${formatCurrency(price, db.settings.currency)})`
                    : `Payer ${formatCurrency(price, db.settings.currency)} & soumettre (validation admin)`}
                </span>
              </button>
            </div>
          </div>

          {/* Right Live Visual Inspector & Safe Zone Preview */}
          <div className="xl:col-span-5 space-y-4 min-w-0 xl:sticky xl:top-20">
            <div className="card-porcelain rounded-[28px] p-4 sm:p-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display text-sm font-bold text-petrol-900 dark:text-white flex items-center gap-2">
                  <ImageIcon className="h-4 w-4 text-apricot-600" />
                  <span>Visuel &amp; contrôle résolution</span>
                </h3>
                <button
                  type="button"
                  onClick={() => setShowSafeZone((s) => !s)}
                  className="inline-flex items-center gap-1 rounded-full bg-petrol-50 px-3 py-1 text-[11px] font-bold text-petrol-800 cursor-pointer dark:bg-white/10 dark:text-slate-200"
                >
                  <Layers className="h-3 w-3" />
                  {showSafeZone ? 'Masquer zone sûre' : 'Zone sûre'}
                </button>
              </div>

              <label className="flex flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-petrol-200 bg-petrol-50/50 p-4 text-center cursor-pointer hover:border-apricot-500 transition-colors dark:border-white/15 dark:bg-white/5">
                <Upload className="h-5 w-5 text-apricot-600" />
                <span className="text-xs font-bold text-petrol-900 dark:text-white">
                  Importer votre créative ({spec.width} × {spec.height} px)
                </span>
                <span className="text-[11px] text-petrol-600 dark:text-slate-300">
                  {spec.formats.join(' / ')} / JFIF · Max {Math.round(spec.maxSizeKb / 1024 * 10) / 10} Mo · {spec.recommendedDpi}
                </span>
                {uploadedFileName && (
                  <span className="max-w-full truncate rounded-full bg-petrol-800/10 px-2.5 py-0.5 text-[11px] font-semibold text-petrol-900 dark:bg-white/10 dark:text-apricot-300">
                    {uploadedFileName}
                  </span>
                )}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,.jfif,.jpg,.jpeg"
                  onChange={(e) => handleImagePick(e, 'create')}
                  className="sr-only"
                />
              </label>

              <div
                onPointerDown={handleCropPointerDown}
                onPointerMove={handleCropPointerMove}
                onPointerUp={handleCropPointerUp}
                onPointerCancel={handleCropPointerUp}
                className={`relative w-full overflow-hidden rounded-2xl bg-petrol-950 select-none touch-none ${
                  isDraggingCrop ? 'cursor-grabbing' : 'cursor-grab'
                }`}
                style={{
                  aspectRatio:
                    spec.id === 'mobile_story'
                      ? '9 / 12'
                      : spec.id === 'schedule_strip'
                      ? '6 / 1'
                      : String(spec.aspectRatioValue),
                }}
              >
                <img
                  referrerPolicy="no-referrer"
                  src={imageUrl}
                  alt="Prévisualisation publicité"
                  draggable={false}
                  style={{
                    objectPosition: `${cropX}% ${cropY}%`,
                    transform: cropZoom > 1 ? `scale(${cropZoom})` : undefined,
                    transformOrigin: `${cropX}% ${cropY}%`,
                  }}
                  className="h-full w-full object-cover pointer-events-none"
                />
                {showSafeZone && (
                  <div className="pointer-events-none absolute inset-[10%] rounded-lg border-2 border-dashed border-apricot-400 bg-apricot-500/10 flex items-end justify-center pb-1">
                    <span className="rounded bg-petrol-950/85 px-2 py-0.5 text-[11px] font-bold text-apricot-400">
                      Zone sûre texte &amp; logo
                    </span>
                  </div>
                )}
                <span className="pointer-events-none absolute top-2 left-2 rounded-full bg-petrol-950/80 px-2.5 py-1 text-[10px] font-bold text-white/95 backdrop-blur-sm">
                  Glissez pour recadrer
                </span>
              </div>

              {/* Interactive Crop Controls */}
              <div className="flex flex-wrap items-center gap-3 rounded-xl bg-petrol-50 px-3 py-2 text-xs dark:bg-white/5">
                <label className="flex flex-1 min-w-[140px] items-center gap-2 text-petrol-800 dark:text-slate-200 font-semibold">
                  <span className="shrink-0">Zoom</span>
                  <input
                    type="range"
                    min={1}
                    max={2.2}
                    step={0.05}
                    value={cropZoom}
                    onChange={(e) => setCropZoom(Number(e.target.value))}
                    className="w-full accent-[#14404E]"
                  />
                  <span className="font-mono text-[11px] tabular-nums w-8 text-right">
                    {cropZoom.toFixed(1)}×
                  </span>
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setCropX(50);
                    setCropY(50);
                    setCropZoom(1);
                  }}
                  className="rounded-full border border-petrol-200 bg-white px-2.5 py-1 text-[11px] font-bold text-petrol-800 hover:bg-petrol-100 cursor-pointer dark:border-white/15 dark:bg-petrol-900 dark:text-slate-200"
                >
                  Recentrer
                </button>
              </div>

              <div className="space-y-2 text-xs">
                <div className="flex items-center justify-between rounded-xl bg-petrol-50 px-3 py-2 dark:bg-white/5">
                  <span className="text-petrol-700 dark:text-slate-300">Dimensions détectées</span>
                  <span className={`font-mono font-bold inline-flex items-center gap-1 ${
                    resOptimal
                      ? 'text-emerald-700 dark:text-emerald-300'
                      : resHardBlocked
                      ? 'text-rose-700 dark:text-rose-300'
                      : 'text-amber-700 dark:text-amber-300'
                  }`}>
                    {resOptimal ? <CheckCircle2 className="h-3.5 w-3.5" /> : <AlertCircle className="h-3.5 w-3.5" />}
                    {imageWidth} × {imageHeight} px
                    {resAutoOptimized && <span className="font-sans text-[10px]">· Optimisé auto</span>}
                  </span>
                </div>
                <div className="flex items-center justify-between rounded-xl bg-petrol-50 px-3 py-2 dark:bg-white/5">
                  <span className="text-petrol-700 dark:text-slate-300">Poids fichier</span>
                  <span className={`font-mono font-bold inline-flex items-center gap-1 ${sizeOk ? 'text-emerald-700 dark:text-emerald-300' : 'text-rose-700 dark:text-rose-300'}`}>
                    {sizeOk ? <CheckCircle2 className="h-3.5 w-3.5" /> : <AlertCircle className="h-3.5 w-3.5" />}
                    {imageSizeKb} Ko / {spec.maxSizeKb} Ko
                  </span>
                </div>
                <div className="flex items-center justify-between rounded-xl bg-petrol-50 px-3 py-2 dark:bg-white/5">
                  <span className="text-petrol-700 dark:text-slate-300">Conformité ratio ({spec.aspectRatioLabel})</span>
                  <span className={`font-bold inline-flex items-center gap-1 ${ratioOk ? 'text-emerald-700 dark:text-emerald-300' : 'text-amber-700 dark:text-amber-300'}`}>
                    {ratioOk ? <CheckCircle2 className="h-3.5 w-3.5" /> : <AlertCircle className="h-3.5 w-3.5" />}
                    {ratioOk ? 'Optimal' : `Recadrage auto (${Math.round(cropX)}%, ${Math.round(cropY)}%)`}
                  </span>
                </div>
                {resAutoOptimized && (
                  <p className="rounded-xl bg-amber-50 border border-amber-200 px-3 py-2 text-[11px] leading-relaxed text-amber-900 dark:bg-amber-950/30 dark:border-amber-500/30 dark:text-amber-100">
                    <strong>Arrangement auto actif :</strong> votre image est légèrement sous la résolution idéale ({spec.width}×{spec.height} px), mais sera automatiquement recadrée selon votre cadrage et redimensionnée proprement à l’envoi.
                  </p>
                )}
                <p className="text-[11px] leading-relaxed text-petrol-700/80 dark:text-slate-300 pt-1">
                  <strong>Conseil :</strong> {spec.safeZoneNote}
                </p>
              </div>
            </div>
          </div>
        </form>
      )}

      {/* DIMENSION & RESOLUTION GUIDE */}
      {tab === 'guide' && (
        <div className="card-porcelain rounded-[28px] overflow-hidden min-w-0">
          <div className="p-5 sm:p-6 border-b border-petrol-900/8 dark:border-white/10">
            <h2 className="font-display text-lg font-bold text-petrol-900 dark:text-white">
              Guide officiel des dimensions, résolutions &amp; tarifs publicitaires
            </h2>
            <p className="text-xs sm:text-sm text-petrol-700/80 dark:text-slate-300 mt-1">
              Respectez ces spécifications techniques pour garantir un rendu net sur mobile, tablette et écran desktop (création réservée aux profils Admin, Club, Coach et Extra).
            </p>
          </div>
          <div className="overflow-x-auto p-4 sm:p-6">
            <table className="w-full min-w-[700px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b-2 border-petrol-900/15 text-[11px] font-bold uppercase tracking-wider text-petrol-900 dark:text-apricot-400">
                  <th className="px-3 py-2.5">Emplacement</th>
                  <th className="px-3 py-2.5">Dimensions (px)</th>
                  <th className="px-3 py-2.5">Ratio</th>
                  <th className="px-3 py-2.5">DPI / Poids max</th>
                  <th className="px-3 py-2.5">Formats</th>
                  <th className="px-3 py-2.5">Tarif 7j / 14j / 30j</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-petrol-900/8 dark:divide-white/10">
                {AD_PLACEMENTS.map((pl) => (
                  <tr key={pl.id} className="align-top">
                    <td className="px-3 py-3.5">
                      <p className="font-bold text-petrol-900 dark:text-white">{pl.label}</p>
                      <p className="text-[11px] text-petrol-600 dark:text-slate-400 mt-0.5 max-w-[240px]">
                        {pl.locationDescription}
                      </p>
                    </td>
                    <td className="px-3 py-3.5 font-mono font-bold tabular-nums whitespace-nowrap">
                      {pl.width} × {pl.height} px
                    </td>
                    <td className="px-3 py-3.5 font-mono font-bold text-apricot-600 whitespace-nowrap">
                      {pl.aspectRatioLabel}
                    </td>
                    <td className="px-3 py-3.5 whitespace-nowrap">
                      <p>{pl.recommendedDpi}</p>
                      <p className="text-petrol-600 dark:text-slate-400">Max {Math.round(pl.maxSizeKb / 1024 * 10) / 10} Mo</p>
                    </td>
                    <td className="px-3 py-3.5 font-medium whitespace-nowrap">
                      {pl.formats.join(', ')}
                    </td>
                    <td className="px-3 py-3.5 font-mono tabular-nums whitespace-nowrap font-semibold">
                      {pl.price7Days.toLocaleString('fr-FR')} / {pl.price14Days.toLocaleString('fr-FR')} / {pl.price30Days.toLocaleString('fr-FR')} {db.settings.currency}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* MODERATION QUEUE (ADMIN / CLUB) */}
      {tab === 'moderation' && isStaff && (
        <div className="space-y-3 min-w-0">
          {ads.map((ad) => {
            const st = STATUS_META[ad.status];
            return (
              <div
                key={ad.id}
                className="card-porcelain rounded-[24px] p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4 min-w-0"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  {ad.imageUrl && (
                    <button
                      type="button"
                      onClick={() => handleOpenDedicated(ad.id)}
                      className="h-16 w-20 shrink-0 rounded-2xl overflow-hidden cursor-pointer"
                    >
                      <img
referrerPolicy="no-referrer"                         src={ad.imageUrl}
                        alt={ad.title}
                        className="h-full w-full object-cover"
                      />
                    </button>
                  )}
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${st.cls}`}>
                        {st.label}
                      </span>
                      <span className="font-mono text-[11px] text-petrol-600">
                        {ad.referenceCode} · {ad.paymentReceipt || 'Paiement déclaré'}
                      </span>
                    </div>
                    <h3 className="font-display text-sm sm:text-base font-bold text-petrol-900 dark:text-white truncate mt-0.5">
                      {ad.title}
                    </h3>
                    <p className="text-xs text-petrol-600 dark:text-slate-300 truncate">
                      {ad.advertiserName} · {getDisplayModeBadge(ad)} · Cibles :{' '}
                      {ad.targetAudience.map((a) => AD_AUDIENCE_META[a]?.shortLabel || a).join(', ')} ·{' '}
                      {formatCurrency(ad.price, db.settings.currency)}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {(ad.displayMode === 'interstitial' || ad.displayMode === 'fullscreen_timed') && (
                    <button
                      type="button"
                      onClick={() => setPreviewOverlayAd(ad)}
                      className="inline-flex min-h-[38px] items-center gap-1 rounded-full border border-apricot-300 bg-apricot-50 px-3 text-xs font-bold text-petrol-950 hover:bg-apricot-200 cursor-pointer"
                    >
                      <Maximize2 className="h-3.5 w-3.5" />
                      <span>Aperçu</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => handleOpenDedicated(ad.id)}
                    className="inline-flex min-h-[38px] items-center gap-1 rounded-full border border-petrol-200 bg-white px-3 text-xs font-bold text-petrol-900 hover:border-apricot-500 cursor-pointer dark:bg-petrol-900 dark:text-white dark:border-white/15"
                  >
                    <span>Voir</span>
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </button>
                  {onUpdateAd && (
                    <button
                      type="button"
                      onClick={() => openEditModal(ad)}
                      className="inline-flex min-h-[38px] items-center gap-1 rounded-full border border-petrol-200 bg-white px-3 text-xs font-bold text-petrol-900 hover:border-apricot-500 cursor-pointer dark:bg-petrol-900 dark:text-white dark:border-white/15"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      <span>Éditer</span>
                    </button>
                  )}
                  {ad.status !== 'active' && (
                    <button
                      type="button"
                      disabled={!canPubliclyActivateAds}
                      title={
                        canPubliclyActivateAds
                          ? 'Valider et rendre publique'
                          : 'Validation publique réservée à forslog@gmail.com'
                      }
                      onClick={() => onModerateAd(ad.id, 'active')}
                      className="btn-amber inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-apricot-500 px-3.5 text-xs font-bold text-petrol-950 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
                    >
                      <PlayCircle className="h-3.5 w-3.5" />
                      <span>{canPubliclyActivateAds ? 'Activer' : 'Validation admin'}</span>
                    </button>
                  )}
                  {ad.status === 'active' && (
                    <button
                      type="button"
                      onClick={() => onModerateAd(ad.id, 'pause')}
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-petrol-100 px-3.5 text-xs font-bold text-petrol-900 cursor-pointer"
                    >
                      <PauseCircle className="h-3.5 w-3.5" />
                      <span>Pause</span>
                    </button>
                  )}
                  {ad.status !== 'refusee' && (
                    <button
                      type="button"
                      onClick={() =>
                        onModerateAd(ad.id, 'refusee', 'Créative non conforme à la charte.')
                      }
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-rose-50 px-3.5 text-xs font-bold text-rose-700 cursor-pointer"
                    >
                      <XCircle className="h-3.5 w-3.5" />
                      <span>Refuser</span>
                    </button>
                  )}
                  {onDeleteAd && (
                    <button
                      type="button"
                      onClick={() => setDeletingAd(ad)}
                      aria-label="Supprimer"
                      className="inline-flex h-[38px] w-[38px] items-center justify-center rounded-full border border-rose-200 bg-rose-50 text-rose-700 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* EDIT AD MODAL */}
      <Modal
        open={Boolean(editingAd)}
        onClose={() => setEditingAd(null)}
        title="Modifier la campagne publicitaire"
        subtitle={editingAd ? `${editingAd.referenceCode} · ${editingAd.advertiserName}` : undefined}
        maxWidth="max-w-2xl"
      >
        <form onSubmit={handleSaveEdit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="field-label">Titre *</label>
              <input
                type="text"
                required
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
                className="field-input"
              />
            </div>
            <div>
              <label className="field-label">Annonceur *</label>
              <input
                type="text"
                required
                value={editAdvertiserName}
                onChange={(e) => setEditAdvertiserName(e.target.value)}
                className="field-input"
              />
            </div>
          </div>

          <div>
            <label className="field-label">Accroche courte</label>
            <textarea
              rows={2}
              value={editSubtitle}
              onChange={(e) => setEditSubtitle(e.target.value)}
              className="field-input min-h-[64px]"
            />
          </div>

          <div>
            <label className="field-label">Description complète (page dédiée)</label>
            <textarea
              rows={3}
              value={editFullDesc}
              onChange={(e) => setEditFullDesc(e.target.value)}
              className="field-input min-h-[84px]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="field-label">Bouton CTA</label>
              <input
                type="text"
                value={editCtaLabel}
                onChange={(e) => setEditCtaLabel(e.target.value)}
                className="field-input"
              />
            </div>
            <div>
              <label className="field-label">Code promo</label>
              <input
                type="text"
                value={editPromoCode}
                onChange={(e) => setEditPromoCode(e.target.value.toUpperCase())}
                className="field-input font-mono uppercase"
              />
            </div>
            <div>
              <label className="field-label">Lieu / disponibilité</label>
              <input
                type="text"
                value={editLocationNote}
                onChange={(e) => setEditLocationNote(e.target.value)}
                className="field-input"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="field-label">Lien externe (https://)</label>
              <input
                type="text"
                value={editTargetUrl}
                onChange={(e) => setEditTargetUrl(e.target.value)}
                placeholder="https://..."
                className="field-input"
              />
            </div>
            <div>
              <label className="field-label">Contact</label>
              <input
                type="text"
                value={editAdvertiserContact}
                onChange={(e) => setEditAdvertiserContact(e.target.value)}
                className="field-input"
              />
            </div>
            <div>
              <label className="field-label">Format</label>
              <select
                value={editPlacement}
                onChange={(e) => setEditPlacement(e.target.value as AdPlacementId)}
                className="field-select"
              >
                {AD_PLACEMENTS.map((pl) => (
                  <option key={pl.id} value={pl.id}>
                    {pl.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-2">
            <label className="field-label">Mode d’affichage sur l’accueil des rôles ciblés</label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {DISPLAY_MODE_OPTIONS.map((opt) => {
                const Icon = opt.icon;
                const active = editDisplayMode === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setEditDisplayMode(opt.id)}
                    className={`rounded-xl border p-2.5 text-left transition-all cursor-pointer ${
                      active
                        ? 'border-apricot-500 bg-apricot-50 text-petrol-950 dark:bg-apricot-500/20 dark:text-white'
                        : 'border-petrol-200 bg-white text-petrol-900 dark:bg-petrol-950 dark:text-white dark:border-white/15'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 text-xs font-bold">
                      <Icon className={`h-3.5 w-3.5 shrink-0 ${active ? 'text-apricot-600' : 'text-petrol-500'}`} />
                      <span>{opt.label}</span>
                    </div>
                  </button>
                );
              })}
            </div>
            {editDisplayMode !== 'banner_top' && (
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <span className="inline-flex items-center gap-1 text-xs font-bold text-petrol-800 dark:text-slate-200">
                  <Clock className="h-3.5 w-3.5 text-apricot-600" />
                  Durée :
                </span>
                {DURATION_SEC_PRESETS.map((sec) => (
                  <button
                    key={sec}
                    type="button"
                    onClick={() => setEditDisplayDurationSec(sec)}
                    className={`min-h-[30px] rounded-full px-3 text-xs font-bold cursor-pointer ${
                      editDisplayDurationSec === sec
                        ? 'bg-petrol-800 text-white'
                        : 'bg-petrol-50 text-petrol-800 dark:bg-white/10 dark:text-slate-200'
                    }`}
                  >
                    {sec} s
                  </button>
                ))}
              </div>
            )}
          </div>

          <div>
            <label className="field-label">Pages d’accueil ciblées (affiché sur chaque profil sélectionné)</label>
            <div className="flex flex-wrap gap-2">
              {AUDIENCE_LIST.map((aud) => {
                const active = editAudience.includes(aud);
                return (
                  <button
                    key={aud}
                    type="button"
                    onClick={() =>
                      setEditAudience((prev) => toggleAudienceValue(prev, aud))
                    }
                    className={`min-h-[34px] rounded-full px-3 text-xs font-bold cursor-pointer ${
                      active
                        ? 'bg-petrol-800 text-white'
                        : 'bg-petrol-50 text-petrol-800 dark:bg-white/10 dark:text-slate-200'
                    }`}
                  >
                    {AD_AUDIENCE_META[aud].label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="rounded-2xl bg-petrol-50 p-3 space-y-2.5 dark:bg-white/5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-petrol-700 dark:text-slate-300 truncate">
                {editImageWidth && editImageHeight
                  ? `${editImageWidth}×${editImageHeight} px · ${editImageSizeKb || 0} Ko`
                  : 'Visuel actuel'}
              </span>
              <label className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full bg-white border border-petrol-200 px-3.5 text-xs font-bold text-petrol-900 cursor-pointer dark:bg-petrol-900 dark:text-white dark:border-white/15">
                <Upload className="h-3.5 w-3.5" />
                <span>Changer l’image</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,.jfif,.jpg,.jpeg"
                  onChange={(e) => handleImagePick(e, 'edit')}
                  className="sr-only"
                />
              </label>
            </div>
            {editImageUrl && (
              <>
                <div
                  onPointerDown={handleEditCropPointerDown}
                  onPointerMove={handleEditCropPointerMove}
                  onPointerUp={handleEditCropPointerUp}
                  onPointerCancel={handleEditCropPointerUp}
                  className={`relative w-full max-h-[240px] overflow-hidden rounded-xl bg-petrol-950 select-none touch-none ${
                    isDraggingEditCrop ? 'cursor-grabbing' : 'cursor-grab'
                  }`}
                  style={{
                    aspectRatio: String(getAdPlacementSpec(editPlacement).aspectRatioValue),
                  }}
                >
                  <img
                    referrerPolicy="no-referrer"
                    src={editImageUrl}
                    alt="Recadrage"
                    draggable={false}
                    style={{
                      objectPosition: `${editCropX}% ${editCropY}%`,
                      transform: editCropZoom > 1 ? `scale(${editCropZoom})` : undefined,
                      transformOrigin: `${editCropX}% ${editCropY}%`,
                    }}
                    className="h-full w-full object-cover pointer-events-none"
                  />
                  <span className="pointer-events-none absolute top-2 left-2 rounded-full bg-petrol-950/80 px-2.5 py-0.5 text-[10px] font-bold text-white">
                    Glissez pour recadrer
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-3 text-xs">
                  <label className="flex flex-1 min-w-[140px] items-center gap-2 font-semibold text-petrol-800 dark:text-slate-200">
                    <span>Zoom</span>
                    <input
                      type="range"
                      min={1}
                      max={2.2}
                      step={0.05}
                      value={editCropZoom}
                      onChange={(e) => setEditCropZoom(Number(e.target.value))}
                      className="w-full accent-[#14404E]"
                    />
                    <span className="font-mono text-[11px] w-8 text-right">{editCropZoom.toFixed(1)}×</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setEditCropX(50);
                      setEditCropY(50);
                      setEditCropZoom(1);
                    }}
                    className="rounded-full border border-petrol-200 bg-white px-2.5 py-1 text-[11px] font-bold text-petrol-800 cursor-pointer dark:border-white/15 dark:bg-petrol-900 dark:text-slate-200"
                  >
                    Recentrer
                  </button>
                </div>
              </>
            )}
          </div>

          {editError && (
            <p className="rounded-xl bg-rose-100 px-3 py-2 text-xs font-semibold text-rose-800">
              {editError}
            </p>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setEditingAd(null)}
              className="min-h-[42px] rounded-full border border-petrol-200 px-4 text-xs font-bold text-petrol-800 cursor-pointer dark:border-white/15 dark:text-slate-200"
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={isSavingEdit}
              className="btn-amber min-h-[42px] rounded-full bg-apricot-500 px-5 text-xs font-bold text-petrol-950 cursor-pointer disabled:opacity-60"
            >
              {isSavingEdit ? 'Enregistrement…' : 'Enregistrer les modifications'}
            </button>
          </div>
        </form>
      </Modal>

      {/* DELETE CONFIRM MODAL */}
      <Modal
        open={Boolean(deletingAd)}
        onClose={() => setDeletingAd(null)}
        title="Supprimer cette annonce ?"
        subtitle={deletingAd ? `${deletingAd.referenceCode} · ${deletingAd.title}` : undefined}
        maxWidth="max-w-sm"
      >
        <div className="space-y-4">
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
            Elle sera immédiatement retirée de toutes les pages d’accueil des profils sélectionnés.
          </p>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setDeletingAd(null)}
              className="min-h-[42px] rounded-full border border-petrol-200 px-4 text-xs font-bold text-petrol-800 cursor-pointer dark:border-white/15 dark:text-slate-200"
            >
              Annuler
            </button>
            <button
              type="button"
              onClick={() => {
                if (deletingAd && onDeleteAd) {
                  onDeleteAd(deletingAd.id);
                }
                setDeletingAd(null);
              }}
              className="min-h-[42px] rounded-full bg-rose-600 px-5 text-xs font-bold text-white cursor-pointer"
            >
              Supprimer
            </button>
          </div>
        </div>
      </Modal>

      {/* Preview-only Timed / Interstitial Overlay (auto-disabled here so App root owns live display) */}
      <TimedAdOverlay
        ads={[]}
        audience={role}
        previewAd={previewOverlayAd}
        onClosePreview={() => setPreviewOverlayAd(null)}
        onClickAd={(adId) => {
          if (adId !== 'preview-draft') onClickAd(adId);
        }}
        onOpenAdDetail={(adId) => {
          if (adId !== 'preview-draft') onOpenAdDetail?.(adId);
        }}
      />
    </div>
  );
}
