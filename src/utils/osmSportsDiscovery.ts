import { calculateDistanceKm, type LatLngPoint } from './geo';

export type OsmSportsCategory = 'gyms_clubs' | 'complexes' | 'courses' | 'associations';

export interface OsmSportsPlace {
  id: string;
  name: string;
  address: string;
  location: LatLngPoint;
  distanceKm: number;
  primaryType?: string;
  website?: string;
}

interface OverpassElement {
  type: string;
  id: number;
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
  tags?: Record<string, string>;
}

const CACHE_KEY = 'pulseclub:osm:sports-discovery:v1';
const CACHE_TTL = 7 * 24 * 60 * 60 * 1000;
const MAX_CACHE = 30;
const MIN_INTERVAL = 2000;
let lastRequest = 0;
let requestQueue: Promise<void> = Promise.resolve();
const pending = new Map<string, Promise<OsmSportsPlace[]>>();

const CATEGORY_FILTERS: Record<OsmSportsCategory, { leisure: string; clubSport: boolean }> = {
  gyms_clubs: { leisure: 'fitness_centre|sports_centre|sports_hall|stadium|pitch', clubSport: true },
  complexes: { leisure: 'sports_centre|sports_hall|stadium|swimming_pool|pitch', clubSport: false },
  courses: { leisure: 'fitness_centre|sports_centre|dance|yoga', clubSport: false },
  associations: { leisure: 'sports_centre|pitch', clubSport: true },
};

function readCache(): Record<string, { savedAt: number; items: OsmSportsPlace[] }> {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(CACHE_KEY) || '{}');
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
      ? parsed as Record<string, { savedAt: number; items: OsmSportsPlace[] }>
      : {};
  } catch {
    return {};
  }
}

function writeCache(cache: Record<string, { savedAt: number; items: OsmSportsPlace[] }>) {
  try {
    const entries = Object.entries(cache).sort((a, b) => b[1].savedAt - a[1].savedAt).slice(0, MAX_CACHE);
    localStorage.setItem(CACHE_KEY, JSON.stringify(Object.fromEntries(entries)));
  } catch {
    // Optional cache; never fail the discovery view because browser storage is full.
  }
}

function addressFromTags(tags: Record<string, string>): string {
  const street = [tags['addr:housenumber'], tags['addr:street']].filter(Boolean).join(' ');
  return [
    street,
    tags['addr:suburb'] || tags['addr:neighbourhood'],
    tags['addr:city'] || tags['addr:town'] || tags['addr:village'],
    tags['addr:postcode'],
  ].filter(Boolean).join(', ') || tags['addr:full'] || 'Adresse non renseignée dans OpenStreetMap';
}

function buildQuery(center: LatLngPoint, radiusMeters: number, category: OsmSportsCategory): string {
  const filter = CATEGORY_FILTERS[category];
  const around = `around:${Math.round(radiusMeters)},${center.lat},${center.lng}`;
  const selectors = ['node', 'way', 'relation'].flatMap((kind) => {
    const entries = [`${kind}(${around})["leisure"~"^(${filter.leisure})$"]`];
    if (filter.clubSport) entries.push(`${kind}(${around})["club"="sport"]`);
    return entries;
  });
  return `[out:json][timeout:25];(${selectors.join(';')};);out center tags 80;`;
}

export async function searchOsmSportsPlaces(
  center: LatLngPoint,
  radiusMeters: number,
  category: OsmSportsCategory,
  customQuery = ''
): Promise<OsmSportsPlace[]> {
  const radius = Math.min(50000, Math.max(500, Math.round(radiusMeters)));
  const key = [
    center.lat.toFixed(3), center.lng.toFixed(3), radius, category,
    customQuery.trim().toLocaleLowerCase(),
  ].join('|');
  const cached = readCache()[key];
  if (cached && Date.now() - cached.savedAt <= CACHE_TTL) return cached.items;
  const existing = pending.get(key);
  if (existing) return existing;

  const request = (async () => {
    let releaseQueue!: () => void;
    const previousRequest = requestQueue;
    requestQueue = new Promise<void>((resolve) => { releaseQueue = resolve; });
    await previousRequest;
    const wait = Math.max(0, MIN_INTERVAL - (Date.now() - lastRequest));
    if (wait) await new Promise((resolve) => window.setTimeout(resolve, wait));
    lastRequest = Date.now();
    releaseQueue();

    const body = new URLSearchParams({ data: buildQuery(center, radius, category) });
    const response = await fetch('https://overpass-api.de/api/interpreter', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8', Accept: 'application/json' },
      body,
      credentials: 'omit',
    });
    if (!response.ok) throw new Error(`OpenStreetMap Overpass error: HTTP ${response.status}`);
    const payload = await response.json() as { elements?: OverpassElement[] };
    const needle = customQuery.trim().toLocaleLowerCase();
    const items = (payload.elements || [])
      .map((element) => {
        const tags = element.tags || {};
        const point = element.center || (typeof element.lat === 'number' && typeof element.lon === 'number'
          ? { lat: element.lat, lon: element.lon } : null);
        if (!point) return null;
        const name = tags.name || tags['name:fr'] || tags.operator || tags.brand;
        if (!name) return null;
        const distanceKm = calculateDistanceKm(center, { lat: point.lat, lng: point.lon });
        if (distanceKm > radius / 1000) return null;
        if (needle && ![`${name} ${Object.values(tags).join(' ')}`.toLocaleLowerCase().includes(needle)) return null;
        return {
          id: `osm:${element.type}:${element.id}`,
          name,
          address: addressFromTags(tags),
          location: { lat: point.lat, lng: point.lon },
          distanceKm,
          primaryType: tags.sport || tags.leisure || tags.club || 'Équipement sportif',
          website: tags.website,
        } satisfies OsmSportsPlace;
      })
      .filter((item): item is OsmSportsPlace => item !== null)
      .sort((a, b) => a.distanceKm - b.distanceKm);

    const cache = readCache();
    cache[key] = { savedAt: Date.now(), items };
    writeCache(cache);
    return items;
  })().finally(() => pending.delete(key));

  pending.set(key, request);
  return request;
}
