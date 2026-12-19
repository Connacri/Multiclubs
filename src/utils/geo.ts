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

export function getClubCoords(club: { id: string; lat?: number; lng?: number }): LatLngPoint {
  if (typeof club.lat === 'number' && typeof club.lng === 'number') {
    return { lat: club.lat, lng: club.lng };
  }
  return CLUB_DEFAULT_COORDS[club.id] || DEFAULT_MAP_CENTER;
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

export function isMapsQuotaError(err: unknown): boolean {
  const msg = String(err || '');
  return (
    msg.includes('RESOURCE_EXHAUSTED') ||
    msg.includes('OVER_QUERY_LIMIT') ||
    msg.includes('QuotaExceededError') ||
    msg.includes('OverQuotaMapError') ||
    msg.includes('429')
  );
}
