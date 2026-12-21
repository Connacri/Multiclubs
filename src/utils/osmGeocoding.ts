export interface OsmPlaceResult {
  id: string;
  displayName: string;
  formattedAddress: string;
  location: { lat: number; lng: number };
}

interface NominatimResult {
  place_id: number;
  osm_type?: string;
  osm_id?: number;
  lat: string;
  lon: string;
  name?: string;
  display_name: string;
  type?: string;
}

const CACHE_KEY = 'pulseclub:osm:geocode:v1';
const CACHE_TTL_MS = 30 * 24 * 60 * 60 * 1000;
const MAX_CACHE_ENTRIES = 100;
const MIN_REQUEST_INTERVAL_MS = 1100;
let lastRequestAt = 0;
let requestQueue: Promise<void> = Promise.resolve();
const inFlight = new Map<string, Promise<OsmPlaceResult[]>>();

function normalizeQuery(value: string): string {
  return value.trim().normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase();
}

function readCache(): Record<string, { savedAt: number; results: OsmPlaceResult[] }> {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
      ? parsed as Record<string, { savedAt: number; results: OsmPlaceResult[] }>
      : {};
  } catch {
    return {};
  }
}

function writeCache(cache: Record<string, { savedAt: number; results: OsmPlaceResult[] }>): void {
  try {
    const entries = Object.entries(cache)
      .sort((a, b) => b[1].savedAt - a[1].savedAt)
      .slice(0, MAX_CACHE_ENTRIES);
    localStorage.setItem(CACHE_KEY, JSON.stringify(Object.fromEntries(entries)));
  } catch {
    // Geocoding cache is an optimization; storage quota/private mode must not break search.
  }
}

export function getCachedOsmPlaces(queryText: string, now = Date.now()): OsmPlaceResult[] | null {
  const key = normalizeQuery(queryText);
  if (!key) return null;
  const entry = readCache()[key];
  if (!entry || now - entry.savedAt > CACHE_TTL_MS || !Array.isArray(entry.results)) return null;
  return entry.results;
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

export async function searchOsmPlaces(queryText: string): Promise<OsmPlaceResult[]> {
  const key = normalizeQuery(queryText);
  if (key.length < 3) return [];
  const cached = getCachedOsmPlaces(key);
  if (cached) return cached;
  const existing = inFlight.get(key);
  if (existing) return existing;

  const request = (async () => {
    let releaseQueue!: () => void;
    const previousRequest = requestQueue;
    requestQueue = new Promise<void>((resolve) => { releaseQueue = resolve; });
    await previousRequest;
    const waitMs = Math.max(0, MIN_REQUEST_INTERVAL_MS - (Date.now() - lastRequestAt));
    if (waitMs) await delay(waitMs);
    lastRequestAt = Date.now();
    releaseQueue();

    const url = new URL('https://nominatim.openstreetmap.org/search');
    url.searchParams.set('format', 'jsonv2');
    url.searchParams.set('addressdetails', '1');
    url.searchParams.set('limit', '6');
    url.searchParams.set('q', queryText.trim());

    const response = await fetch(url.toString(), {
      headers: { Accept: 'application/json' },
      credentials: 'omit',
    });
    if (!response.ok) throw new Error(`OSM geocoding failed: HTTP ${response.status}`);
    const payload = await response.json() as NominatimResult[];
    const results = payload
      .filter((item) => Number.isFinite(Number(item.lat)) && Number.isFinite(Number(item.lon)))
      .map((item) => ({
        id: `${item.osm_type || 'place'}:${item.osm_id || item.place_id}`,
        displayName: item.name?.trim() || item.display_name.split(',')[0] || 'Lieu',
        formattedAddress: item.display_name,
        location: { lat: Number(item.lat), lng: Number(item.lon) },
      }));
    const cache = readCache();
    cache[key] = { savedAt: Date.now(), results };
    writeCache(cache);
    return results;
  })().finally(() => inFlight.delete(key));

  inFlight.set(key, request);
  return request;
}

export function clearOsmGeocodingCache(): void {
  try { localStorage.removeItem(CACHE_KEY); } catch { /* optional cache */ }
}
