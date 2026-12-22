import type { AdAudience, AdCampaign, AdPlacementId } from '../types/pulseclub';
import { THEME_ASSETS } from './themeAssets';

export { AD_CREATOR_ROLES, AD_FORBIDDEN_REASON, canRoleCreateAds } from '../utils/adsPermissions';

export interface AdPlacementSpec {
  id: AdPlacementId;
  label: string;
  shortLabel: string;
  width: number;
  height: number;
  aspectRatioLabel: string;
  aspectRatioValue: number;
  maxSizeKb: number;
  recommendedDpi: string;
  formats: string[];
  safeZoneNote: string;
  price7Days: number;
  price14Days: number;
  price30Days: number;
  locationDescription: string;
}

export const AD_AUDIENCE_META: Record<AdAudience, { label: string; shortLabel: string }> = {
  all: { label: 'Tous les profils', shortLabel: 'Tous' },
  visiteur: { label: 'Visiteurs', shortLabel: 'Visiteurs' },
  club: { label: 'Clubs & Managers', shortLabel: 'Clubs' },
  coach: { label: 'Coachs', shortLabel: 'Coachs' },
  client: { label: 'Adhérents', shortLabel: 'Adhérents' },
  admin: { label: 'Administrateurs', shortLabel: 'Admin' },
  extra: { label: 'Utilisateurs & Partenaires', shortLabel: 'Partenaires' },
};

export const AD_PLACEMENTS: AdPlacementSpec[] = [
  {
    id: 'hero_banner',
    label: 'Bannière Accueil (Hero)',
    shortLabel: 'Hero 3:1',
    width: 1200,
    height: 400,
    aspectRatioLabel: '3:1',
    aspectRatioValue: 3,
    maxSizeKb: 2048,
    recommendedDpi: '72–144 DPI (@2x Retina)',
    formats: ['WebP', 'JPG', 'PNG'],
    safeZoneNote: 'Gardez logo et texte dans la zone centrale 960 × 300 px (marge 120 px à gauche/droite).',
    price7Days: 6500,
    price14Days: 11500,
    price30Days: 21000,
    locationDescription: 'Affichée en haut du Tableau de bord et de l’Accueil des profils ciblés.',
  },
  {
    id: 'feed_card',
    label: 'Carte Flux & Groupes',
    shortLabel: 'Flux 4:3',
    width: 800,
    height: 600,
    aspectRatioLabel: '4:3',
    aspectRatioValue: 4 / 3,
    maxSizeKb: 1536,
    recommendedDpi: '72–144 DPI',
    formats: ['WebP', 'JPG', 'PNG'],
    safeZoneNote: 'Marge de sécurité de 48 px sur chaque bord pour éviter la découpe mobile.',
    price7Days: 4500,
    price14Days: 8000,
    price30Days: 14500,
    locationDescription: 'Intégrée entre les cartes des groupes, événements et pages d’accueil.',
  },
  {
    id: 'square_partner',
    label: 'Carré Partenaire & Tournoi',
    shortLabel: 'Carré 1:1',
    width: 1080,
    height: 1080,
    aspectRatioLabel: '1:1',
    aspectRatioValue: 1,
    maxSizeKb: 1536,
    recommendedDpi: '72–150 DPI',
    formats: ['WebP', 'JPG', 'PNG'],
    safeZoneNote: 'Centrez votre visuel dans le carré intérieur 900 × 900 px.',
    price7Days: 3800,
    price14Days: 6900,
    price30Days: 12500,
    locationDescription: 'Présent sur les tableaux de tournois et les accueils clubs.',
  },
  {
    id: 'mobile_story',
    label: 'Story Mobile Plein Écran',
    shortLabel: 'Story 9:16',
    width: 1080,
    height: 1920,
    aspectRatioLabel: '9:16',
    aspectRatioValue: 9 / 16,
    maxSizeKb: 3072,
    recommendedDpi: '144 DPI mobile',
    formats: ['WebP', 'JPG', 'PNG'],
    safeZoneNote: 'Laissez 250 px libres en haut et 320 px en bas pour les boutons et le titre.',
    price7Days: 5500,
    price14Days: 9800,
    price30Days: 17900,
    locationDescription: 'Format vertical immersif optimisé smartphone.',
  },
  {
    id: 'schedule_strip',
    label: 'Bandeau Planning & Listes',
    shortLabel: 'Bandeau 8:1',
    width: 728,
    height: 90,
    aspectRatioLabel: '8:1',
    aspectRatioValue: 728 / 90,
    maxSizeKb: 512,
    recommendedDpi: '72 DPI léger',
    formats: ['WebP', 'PNG', 'JPG'],
    safeZoneNote: 'Texte court très lisible, contraste ≥ 4.5:1 recommandé.',
    price7Days: 2900,
    price14Days: 5200,
    price30Days: 9500,
    locationDescription: 'Bandeau compact sous le calendrier infini.',
  },
];

export function getAdPlacementSpec(id: AdPlacementId): AdPlacementSpec {
  return AD_PLACEMENTS.find((p) => p.id === id) || AD_PLACEMENTS[0];
}

export function getAdPrice(placementId: AdPlacementId, durationDays: 7 | 14 | 30): number {
  const spec = getAdPlacementSpec(placementId);
  if (durationDays === 30) return spec.price30Days;
  if (durationDays === 14) return spec.price14Days;
  return spec.price7Days;
}

/**
 * Strictly validates that an external URL uses http:// or https:// protocol only.
 * Rejects javascript:, data:, empty strings, and internal placeholder anchors (#...).
 */
export function isValidExternalUrl(url?: string): boolean {
  if (!url) return false;
  const trimmed = url.trim();
  if (!trimmed || trimmed.startsWith('#')) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

/**
 * Builds a shareable deep-link URL that opens the dedicated page for an ad.
 */
export function buildAdShareUrl(referenceCode: string): string {
  if (typeof window === 'undefined') {
    return `?ad=${encodeURIComponent(referenceCode)}`;
  }
  const url = new URL(window.location.href);
  url.searchParams.set('ad', referenceCode);
  return url.toString();
}

/**
 * Returns remaining active days for an ad (0 if ending today or expired).
 */
export function getAdDaysRemaining(endsAt: string): number {
  const todayStr = new Date().toISOString().slice(0, 10);
  const start = new Date(`${todayStr}T00:00:00Z`).getTime();
  const end = new Date(`${endsAt.slice(0, 10)}T00:00:00Z`).getTime();
  if (Number.isNaN(end)) return 0;
  return Math.max(0, Math.round((end - start) / 86400000));
}

/**
 * Returns all currently active, in-date ads targeting the given profile audience (and optional club).
 */
export function getActiveAdsForProfile(
  ads: AdCampaign[] | undefined,
  audience: AdAudience,
  clubId?: string
): AdCampaign[] {
  if (!ads || ads.length === 0) return [];
  const today = new Date().toISOString().slice(0, 10);
  return ads.filter((ad) => {
    if (ad.status !== 'active') return false;
    const start = ad.startsAt ? ad.startsAt.slice(0, 10) : '';
    const end = ad.endsAt ? ad.endsAt.slice(0, 10) : '';
    if (start && today < start) return false;
    if (end && today > end) return false;
    const matchesAudience =
      audience === 'all' ||
      ad.targetAudience.includes('all') ||
      ad.targetAudience.includes(audience);
    if (!matchesAudience) return false;
    if (clubId && clubId !== 'all' && ad.clubId && ad.clubId !== 'all' && ad.clubId !== clubId) {
      return false;
    }
    return true;
  });
}

export function buildDefaultAds(): AdCampaign[] {
  const now = new Date();
  const isoToday = now.toISOString().slice(0, 10);
  const plusDays = (d: number) => {
    const dt = new Date(now.getTime() + d * 86400000);
    return dt.toISOString().slice(0, 10);
  };

  return [
    {
      id: 'ad-seed-1',
      referenceCode: 'ADS-2026-001',
      title: 'Open Padel & Nutrition Naturelle',
      subtitle: 'Pack récupération offert à tous les adhérents PulseClub inscrits cette saison.',
      fullDescription:
        'Profitez de notre partenariat officiel avec Atlas Sport Nutrition : pour chaque inscription ou renouvellement trimestriel dans l’un des clubs du réseau, recevez un pack hydratation électrolytes + barre protéinée naturelle. Conseils nutritionnels offerts le samedi matin à l’accueil.',
      promoCode: 'PULSE2026',
      locationNote: 'Disponible dans les 3 clubs PulseClub (Alger)',
      ctaLabel: 'Découvrir l’offre',
      targetUrl: '#partenaire-nutrition',
      advertiserName: 'Atlas Sport Nutrition',
      advertiserType: 'partenaire',
      advertiserContact: '+213 555 21 88 40',
      placement: 'hero_banner',
      targetAudience: ['all'],
      imageUrl: THEME_ASSETS.seasonBanner,
      imageWidth: 1200,
      imageHeight: 400,
      imageSizeKb: 420,
      durationDays: 30,
      price: 21000,
      paymentMethod: 'carte_prepayee',
      paymentReceipt: 'REC-PUB-901',
      status: 'active',
      impressions: 1842,
      clicks: 164,
      createdAt: now.toISOString(),
      startsAt: isoToday,
      endsAt: plusDays(30),
    },
    {
      id: 'ad-seed-2',
      referenceCode: 'ADS-2026-002',
      title: 'Équipements Raquettes & Grip Pro',
      subtitle: 'Remise partenaire -15% sur présentation du badge circulaire club.',
      fullDescription:
        'Boutique spécialisée padel, tennis et préparation physique : raquettes carbone, surgrips haute adhérence, chaussures terre battue/moquette et sacs techniques. Remise immédiate de 15% réservée aux adhérents et coachs munis de leur profil actif PulseClub.',
      promoCode: 'PADEL15',
      locationNote: 'Showroom Hydra · Livraison 48 wilayas',
      ctaLabel: 'Voir le catalogue',
      targetUrl: '#partenaire-padel',
      advertiserName: 'Maghreb Padel Store',
      advertiserType: 'partenaire',
      advertiserContact: 'contact@padelstore.dz',
      placement: 'feed_card',
      targetAudience: ['client', 'coach'],
      imageUrl: THEME_ASSETS.groups,
      imageWidth: 800,
      imageHeight: 600,
      imageSizeKb: 310,
      durationDays: 14,
      price: 8000,
      paymentMethod: 'cash',
      paymentReceipt: 'REC-PUB-902',
      status: 'active',
      impressions: 924,
      clicks: 87,
      createdAt: now.toISOString(),
      startsAt: isoToday,
      endsAt: plusDays(14),
    },
    {
      id: 'ad-seed-3',
      referenceCode: 'ADS-2026-003',
      title: 'Stage Kiné & Récupération Sportive',
      subtitle: 'Bilans mobilité personnalisés le week-end sur réservation.',
      fullDescription:
        'Séances individuelles de récupération active, pressothérapie et bilan postural réalisés par nos kinésithérapeutes du sport. Créneaux réservables chaque vendredi et samedi sur rendez-vous.',
      promoCode: 'KINE10',
      locationNote: 'Cabinet Santé Horizon · Ben Aknoun',
      ctaLabel: 'Réserver un bilan',
      targetUrl: '#partenaire-kine',
      advertiserName: 'Cabinet Santé Horizon',
      advertiserType: 'partenaire',
      advertiserContact: '+213 661 40 12 90',
      placement: 'square_partner',
      targetAudience: ['client', 'club', 'coach'],
      imageUrl: THEME_ASSETS.analytics,
      imageWidth: 1080,
      imageHeight: 1080,
      imageSizeKb: 290,
      durationDays: 7,
      price: 3800,
      paymentMethod: 'cash',
      status: 'en_attente',
      impressions: 0,
      clicks: 0,
      createdAt: now.toISOString(),
      startsAt: isoToday,
      endsAt: plusDays(7),
    },
    {
      id: 'ad-seed-4',
      referenceCode: 'ADS-2026-004',
      title: 'Nuit du Tournoi & Live DJ Set',
      subtitle: 'Accès privilégié pour les clubs, coachs, adhérents et partenaires.',
      fullDescription:
        'Ne manquez pas la soirée inter-clubs de fin de mois : matchs exhibition, stands partenaires, rafraîchissements offerts aux détenteurs de la carte prépayée PulseClub et remise des trophées saisonniers.',
      locationNote: 'PulseClub Marina · À partir de 19h30',
      ctaLabel: 'Voir les détails',
      targetUrl: '#evenement-nuit-tournoi',
      advertiserName: 'PulseClub Events',
      advertiserType: 'club',
      advertiserContact: '+213 550 18 42 77',
      placement: 'mobile_story',
      targetAudience: ['client', 'club', 'coach', 'visiteur'],
      imageUrl: THEME_ASSETS.tournament,
      imageWidth: 1080,
      imageHeight: 1920,
      imageSizeKb: 480,
      durationDays: 14,
      price: 9800,
      paymentMethod: 'carte_prepayee',
      paymentReceipt: 'REC-PUB-904',
      status: 'active',
      impressions: 612,
      clicks: 59,
      createdAt: now.toISOString(),
      startsAt: isoToday,
      endsAt: plusDays(14),
    },
  ];
}
