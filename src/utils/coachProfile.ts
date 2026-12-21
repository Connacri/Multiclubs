import type {
  Club,
  CoachAffiliationType,
  CoachProfile,
  CoachServiceFormat,
} from '../types/pulseclub';

export const COACH_SERVICE_FORMAT_LABELS: Record<CoachServiceFormat, string> = {
  individuel: 'Individuel (1-to-1)',
  duo: 'Duo',
  petit_groupe: 'Petit groupe',
  en_ligne: 'En ligne / À distance',
  domicile: 'À domicile / Extérieur',
  club: 'En club',
};

export function getCoachAffiliationType(
  coach: Pick<CoachProfile, 'affiliationType' | 'primaryClubId'>,
  clubs: Pick<Club, 'id'>[]
): CoachAffiliationType {
  if (coach.affiliationType === 'independant') return 'independant';
  if (!coach.primaryClubId) return 'independant';
  if (clubs.length > 0 && !clubs.some((c) => c.id === coach.primaryClubId)) {
    return 'independant';
  }
  return 'club';
}

export function isCoachIndependant(
  coach: Pick<CoachProfile, 'affiliationType' | 'primaryClubId'>,
  clubs: Pick<Club, 'id'>[]
): boolean {
  return getCoachAffiliationType(coach, clubs) === 'independant';
}

export function getCoachAffiliationLabel(
  coach: Pick<CoachProfile, 'affiliationType' | 'primaryClubId'>,
  clubs: Pick<Club, 'id' | 'name'>[]
): string {
  if (isCoachIndependant(coach, clubs)) {
    return 'Indépendant · Free-lance';
  }
  const club = clubs.find((c) => c.id === coach.primaryClubId);
  return club ? club.name : 'Indépendant · Free-lance';
}

export function parseCommaList(raw: string): string[] {
  return raw
    .split(/[,;\n]/)
    .map((item) => item.trim())
    .filter((item) => item.length > 0);
}

export function getCoachStartingPrice(coach: CoachProfile): number | null {
  const servicePrices = (coach.services || [])
    .map((s) => Number(s.priceDzd))
    .filter((p) => Number.isFinite(p) && p > 0);
  if (servicePrices.length > 0) return Math.min(...servicePrices);
  if (typeof coach.hourlyRateDzd === 'number' && coach.hourlyRateDzd > 0) {
    return coach.hourlyRateDzd;
  }
  return null;
}

export function formatCoachServiceFormat(format: CoachServiceFormat): string {
  return COACH_SERVICE_FORMAT_LABELS[format] || format;
}
