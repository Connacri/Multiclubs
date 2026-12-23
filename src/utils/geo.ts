export interface LatLngPoint {
  lat: number;
  lng: number;
}

export const DEFAULT_MAP_CENTER: LatLngPoint = { lat: 36.7538, lng: 3.0588 };

const CLUB_DEFAULT_COORDS: Record<string, LatLngPoint> = {
  'club-centre': { lat: 36.7717, lng: 3.0588 },
  'club-marina': { lat: 36.7429, lng: 3.0894 },
  'club-parc': { lat: 36.7438, lng: 3.0252 },
};

export interface CityPreset {
  label: string;
  wilaya: string;
  point: LatLngPoint;
}

export const CITY_PRESETS: CityPreset[] = [
  { label: 'Alger Centre', wilaya: '16', point: { lat: 36.7717, lng: 3.0588 } },
  { label: 'Hydra', wilaya: '16', point: { lat: 36.7438, lng: 3.0252 } },
  { label: 'Bab Ezzouar', wilaya: '16', point: { lat: 36.7224, lng: 3.1829 } },
  { label: 'Oran', wilaya: '31', point: { lat: 35.6971, lng: -0.6308 } },
  { label: 'Constantine', wilaya: '25', point: { lat: 36.365, lng: 6.6147 } },
  { label: 'Annaba', wilaya: '23', point: { lat: 36.9009, lng: 7.7669 } },
  { label: 'Sétif', wilaya: '19', point: { lat: 36.1898, lng: 5.4108 } },
  { label: 'Tizi Ouzou', wilaya: '15', point: { lat: 36.7169, lng: 4.0497 } },
  { label: 'Béjaïa', wilaya: '06', point: { lat: 36.7509, lng: 5.0567 } },
];

export function isValidLatLng(point?: Partial<LatLngPoint> | null): point is LatLngPoint {
  return Boolean(
    point &&
      typeof point.lat === 'number' &&
      typeof point.lng === 'number' &&
      Number.isFinite(point.lat) &&
      Number.isFinite(point.lng) &&
      point.lat >= -90 &&
      point.lat <= 90 &&
      point.lng >= -180 &&
      point.lng <= 180
  );
}

export function clampLatLng(point: LatLngPoint): LatLngPoint {
  const lat = Math.max(-90, Math.min(90, Number.isFinite(point.lat) ? point.lat : DEFAULT_MAP_CENTER.lat));
  const lng = Math.max(-180, Math.min(180, Number.isFinite(point.lng) ? point.lng : DEFAULT_MAP_CENTER.lng));
  return {
    lat: Number(lat.toFixed(6)),
    lng: Number(lng.toFixed(6)),
  };
}

export function hasCustomCoords(entity: { lat?: number; lng?: number }): boolean {
  return isValidLatLng(entity);
}

export function getClubCoords(club: { id: string; lat?: number; lng?: number }): LatLngPoint {
  if (hasCustomCoords(club)) {
    return { lat: club.lat as number, lng: club.lng as number };
  }
  return CLUB_DEFAULT_COORDS[club.id] || DEFAULT_MAP_CENTER;
}

/**
 * Returns a coach's custom coordinates when set, or falls back to their primary club
 * (slightly offset if multiple coaches share the same club) or the default map center.
 */
export function getCoachCoords(
  coach: { id: string; lat?: number; lng?: number; primaryClubId?: string },
  clubs: Array<{ id: string; lat?: number; lng?: number }> = []
): LatLngPoint {
  if (hasCustomCoords(coach)) {
    return { lat: coach.lat as number, lng: coach.lng as number };
  }
  const linkedClub = coach.primaryClubId
    ? clubs.find((c) => c.id === coach.primaryClubId)
    : undefined;
  const base = linkedClub ? getClubCoords(linkedClub) : DEFAULT_MAP_CENTER;
  // Deterministic tiny offset so unlocated coach pins don't completely hide behind their club pin
  let hash = 0;
  for (let i = 0; i < coach.id.length; i += 1) {
    hash = (hash * 31 + coach.id.charCodeAt(i)) | 0;
  }
  const angle = ((Math.abs(hash) % 360) * Math.PI) / 180;
  const radius = 0.0022;
  return clampLatLng({
    lat: base.lat + Math.sin(angle) * radius,
    lng: base.lng + Math.cos(angle) * radius,
  });
}

/**
 * Computes great-circle distance in kilometers between two GPS points (Haversine formula).
 */
export function calculateDistanceKm(a: LatLngPoint, b: LatLngPoint): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const sinDLat = Math.sin(dLat / 2);
  const sinDLng = Math.sin(dLng / 2);
  const h =
    sinDLat * sinDLat +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * sinDLng * sinDLng;
  return R * (2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h)));
}

export function formatDistance(km: number): string {
  if (km < 1) {
    return `${Math.round(km * 1000)} m`;
  }
  return `${km.toFixed(1).replace('.', ',')} km`;
}

export function estimateTravelMinutes(distanceKm: number): {
  walkMin: number;
  driveMin: number;
  walkLabel: string;
  driveLabel: string;
} {
  const safeKm = Math.max(0.1, distanceKm);
  // Average urban walk ~4.8 km/h, urban car ~28 km/h (floor 2 min)
  const walkMin = Math.max(2, Math.round((safeKm / 4.8) * 60));
  const driveMin = Math.max(2, Math.round((safeKm / 28) * 60));
  const formatMin = (m: number) => {
    if (m < 60) return `${m} min`;
    const h = Math.floor(m / 60);
    const rem = m % 60;
    return rem > 0 ? `${h}h${String(rem).padStart(2, '0')}` : `${h}h`;
  };
  return {
    walkMin,
    driveMin,
    walkLabel: formatMin(walkMin),
    driveLabel: formatMin(driveMin),
  };
}

export function parseOpeningHours(
  hoursStr?: string
): { openMin: number; closeMin: number } | null {
  if (!hoursStr) return null;
  const matches = hoursStr.match(/(\d{1,2})[hH:](\d{2})/g);
  if (!matches || matches.length < 2) return null;
  const toMin = (token: string) => {
    const parts = token.split(/[hH:]/);
    const hh = Number(parts[0]);
    const mm = Number(parts[1]);
    if (!Number.isFinite(hh) || !Number.isFinite(mm)) return null;
    return hh * 60 + mm;
  };
  const openMin = toMin(matches[0]);
  const closeMin = toMin(matches[1]);
  if (openMin === null || closeMin === null) return null;
  return { openMin, closeMin };
}

export interface ClubLiveStatus {
  isOpen: boolean;
  state: 'open' | 'closing_soon' | 'closed';
  label: string;
  hours: string;
  isHoliday: boolean;
}

export function getClubLiveStatus(
  club: { openingHours: string; worksOnHolidays?: boolean; holidayHours?: string },
  holiday?: { title: string; scope: string } | null,
  now: Date = new Date()
): ClubLiveStatus {
  if (holiday && holiday.scope === 'club') {
    return {
      isOpen: false,
      state: 'closed',
      label: `Fermé (${holiday.title})`,
      hours: 'Fermé',
      isHoliday: true,
    };
  }
  const isHoliday = Boolean(holiday);
  if (isHoliday && club.worksOnHolidays === false) {
    return {
      isOpen: false,
      state: 'closed',
      label: 'Fermé (jour férié)',
      hours: 'Fermé',
      isHoliday: true,
    };
  }
  const hours = isHoliday ? club.holidayHours || '09h00 – 14h00' : club.openingHours;
  const range = parseOpeningHours(hours);
  if (!range) {
    return {
      isOpen: true,
      state: 'open',
      label: isHoliday ? 'Horaire férié' : 'Ouvert',
      hours,
      isHoliday,
    };
  }
  const nowMin = now.getHours() * 60 + now.getMinutes();
  const isOpen = nowMin >= range.openMin && nowMin < range.closeMin;
  if (!isOpen) {
    return {
      isOpen: false,
      state: 'closed',
      label: nowMin < range.openMin ? `Ouvre bientôt (${hours.split(/[–-]/)[0]?.trim() || ''})` : 'Fermé actuellement',
      hours,
      isHoliday,
    };
  }
  const minsLeft = range.closeMin - nowMin;
  if (minsLeft <= 60) {
    return {
      isOpen: true,
      state: 'closing_soon',
      label: `Ferme dans ${minsLeft} min`,
      hours,
      isHoliday,
    };
  }
  return {
    isOpen: true,
    state: 'open',
    label: isHoliday ? 'Ouvert (férié)' : 'Ouvert maintenant',
    hours,
    isHoliday,
  };
}

