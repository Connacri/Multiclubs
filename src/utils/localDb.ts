import type { PulseClubDatabase } from '../types/pulseclub';
import {
  CLUB_IMAGES,
  createDefaultAlgerianHolidays,
  createDefaultFeedbacks,
  createDefaultGroups,
  createSeedDatabase,
  createSeedTournaments,
  DEFAULT_COACHES,
  enrichMembersWithDemographics,
} from '../data/seedData';
import { validateImportedDatabase } from './logic';

const DB_NAME = 'pulseclub-local-db';
const DB_VERSION = 1;
const STORE_NAME = 'snapshot';
const RECORD_KEY = 'main';
const FALLBACK_KEY = 'pulseclub-snapshot-v1';

function migrateDatabase(raw: PulseClubDatabase): PulseClubDatabase {
  const ver = raw.version || 1;
  if (ver < 5) {
    const fresh = createSeedDatabase();
    return {
      ...fresh,
      settings: {
        ...fresh.settings,
        darkMode: raw.settings.darkMode,
        activeRole: raw.settings.activeRole || 'admin',
        activeClubManagerId: raw.settings.activeClubManagerId || fresh.clubs[0].id,
        activeCoachId: raw.settings.activeCoachId || DEFAULT_COACHES[0].id,
        ghibliAtmosphere: raw.settings.ghibliAtmosphere ?? true,
        showCompanion: raw.settings.showCompanion ?? true,
      },
    };
  }

  const defaultClubsById = Object.fromEntries(
    createSeedDatabase().clubs.map((c) => [c.id, c])
  );
  const defaultCoachesById = Object.fromEntries(
    DEFAULT_COACHES.map((c) => [c.id, c])
  );

  return {
    ...raw,
    version: Math.max(ver, 7),
    members: enrichMembersWithDemographics(raw.members),
    clubs: raw.clubs.map((c) => {
      const def = defaultClubsById[c.id];
      const legacyImg = !c.imageUrl || c.imageUrl.includes('ghibli_club_hero') || c.imageUrl.includes('ghibli_marina_pool') || c.imageUrl.includes('ghibli_parc_courts') || c.imageUrl.startsWith('/src/assets/images/');
      return {
        ...c,
        imageUrl: legacyImg
          ? c.id === 'club-marina'
            ? CLUB_IMAGES.marina
            : c.id === 'club-parc'
            ? CLUB_IMAGES.parc
            : CLUB_IMAGES.centre
          : c.imageUrl,
        worksOnHolidays:
          typeof c.worksOnHolidays === 'boolean'
            ? c.worksOnHolidays
            : def?.worksOnHolidays ?? true,
        holidayHours:
          c.holidayHours ?? def?.holidayHours ?? '09h00 – 14h00',
      };
    }),
    coaches:
      Array.isArray(raw.coaches) && raw.coaches.length > 0
        ? raw.coaches.map((ch) => ({
            ...ch,
            avatarUrl:
              ch.avatarUrl?.startsWith('/src/assets/images/')
                ? CLUB_IMAGES.coachAvatar
                : ch.avatarUrl,
            worksOnHolidays:
              typeof ch.worksOnHolidays === 'boolean'
                ? ch.worksOnHolidays
                : defaultCoachesById[ch.id]?.worksOnHolidays ?? false,
          }))
        : DEFAULT_COACHES,
    tournaments:
      Array.isArray(raw.tournaments) && raw.tournaments.length > 0
        ? raw.tournaments.map((t) => ({
            ...t,
            imageUrl:
              t.imageUrl?.startsWith('/src/assets/images/')
                ? CLUB_IMAGES.tournament
                : t.imageUrl,
          }))
        : createSeedTournaments(),
    holidays:
      Array.isArray(raw.holidays) && raw.holidays.length > 0
        ? raw.holidays
        : createDefaultAlgerianHolidays(),
    feedbacks:
      Array.isArray(raw.feedbacks) && raw.feedbacks.length > 0
        ? raw.feedbacks
        : createDefaultFeedbacks(),
    groups:
      Array.isArray(raw.groups) && raw.groups.length > 0
        ? raw.groups
        : createDefaultGroups(),
    settings: {
      ...raw.settings,
      organizationName:
        !raw.settings.organizationName ||
        /pulseclub\s*(alg[eé]rie|dz)/i.test(raw.settings.organizationName.trim())
          ? 'PulseClub'
          : raw.settings.organizationName,
      currency: raw.settings.currency || 'DZD',
      activeRole: raw.settings.activeRole || 'admin',
      activeClubManagerId: raw.settings.activeClubManagerId || raw.clubs[0]?.id || 'club-centre',
      activeCoachId: raw.settings.activeCoachId || DEFAULT_COACHES[0].id,
      ghibliAtmosphere: raw.settings.ghibliAtmosphere ?? true,
      showCompanion: raw.settings.showCompanion ?? true,
    },
  };
}

function openIndexedDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !('indexedDB' in window)) {
      reject(new Error('IndexedDB non disponible'));
      return;
    }
    const request = window.indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error('Erreur ouverture IndexedDB'));
  });
}

export async function loadLocalDatabase(): Promise<PulseClubDatabase> {
  try {
    const db = await openIndexedDb();
    const record = await new Promise<unknown>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(RECORD_KEY);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    db.close();
    if (validateImportedDatabase(record)) {
      return migrateDatabase(record);
    }
  } catch {
    // Fallback cleanly to localStorage below
  }

  try {
    const raw = window.localStorage.getItem(FALLBACK_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (validateImportedDatabase(parsed)) {
        return migrateDatabase(parsed);
      }
    }
  } catch {
    // Ignore storage read errors
  }

  const seeded = createSeedDatabase();
  await saveLocalDatabase(seeded);
  return seeded;
}

export async function saveLocalDatabase(data: PulseClubDatabase): Promise<void> {
  try {
    window.localStorage.setItem(FALLBACK_KEY, JSON.stringify(data));
  } catch {
    // Ignore quota errors on fallback mirror
  }

  try {
    const db = await openIndexedDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.put(data, RECORD_KEY);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
    db.close();
  } catch {
    // localStorage mirror already saved
  }
}

export async function resetLocalDatabase(): Promise<PulseClubDatabase> {
  const fresh = createSeedDatabase();
  await saveLocalDatabase(fresh);
  return fresh;
}

export function downloadTextFile(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
