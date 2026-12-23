import type { AppSettings, PulseClubDatabase } from '../types/pulseclub';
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
import { isAutoDarkMode } from './theme';

const DB_NAME = 'pulseclub-local-db-v2';
const DB_VERSION = 1;
const STORE_NAME = 'snapshot';
const FALLBACK_KEY_PREFIX = 'pulseclub-snapshot-v2:';

const DB_VERSION_SCHEMA = 8;

let activeStorageScope = 'anon';

export function setActiveStorageScope(scopeKey: string): void {
  const clean = (scopeKey || '').trim().replace(/[^a-zA-Z0-9_-]/g, '');
  activeStorageScope = clean || 'anon';
}

export function getActiveStorageScope(): string {
  return activeStorageScope;
}

function resolveScopeKey(scopeKey?: string): string {
  if (!scopeKey) return activeStorageScope;
  const clean = scopeKey.trim().replace(/[^a-zA-Z0-9_-]/g, '');
  return clean || 'anon';
}

function migrateDatabase(raw: PulseClubDatabase): PulseClubDatabase {
  const ver = raw.version || 1;
  // Reset previously seeded demo data (clubs, coaches, members, offers) to zero once.
  if (ver < DB_VERSION_SCHEMA) {
    return createEmptyDatabase(raw.settings);
  }

  const isCleared = Boolean(raw.settings?.isClearedEmpty);
  if (isCleared) {
    return {
      ...raw,
      version: Math.max(ver, DB_VERSION_SCHEMA),
      clubs: Array.isArray(raw.clubs) ? raw.clubs : [],
      coaches: Array.isArray(raw.coaches) ? raw.coaches : [],
      plans: Array.isArray(raw.plans) ? raw.plans : [],
      members: Array.isArray(raw.members) ? raw.members : [],
      extras: Array.isArray(raw.extras) ? raw.extras : [],
      prepaidCards: Array.isArray(raw.prepaidCards) ? raw.prepaidCards : [],
      payments: Array.isArray(raw.payments) ? raw.payments : [],
      events: Array.isArray(raw.events) ? raw.events : [],
      tournaments: Array.isArray(raw.tournaments) ? raw.tournaments : [],
      holidays: Array.isArray(raw.holidays) ? raw.holidays : [],
      feedbacks: Array.isArray(raw.feedbacks) ? raw.feedbacks : [],
      groups: Array.isArray(raw.groups) ? raw.groups : [],
      enrollments: Array.isArray(raw.enrollments) ? raw.enrollments : [],
      coachApplications: Array.isArray(raw.coachApplications) ? raw.coachApplications : [],
      membershipCoachingRequests: Array.isArray(raw.membershipCoachingRequests)
        ? raw.membershipCoachingRequests
        : [],
      masterclasses: Array.isArray(raw.masterclasses) ? raw.masterclasses : [],
      ads: Array.isArray(raw.ads) ? raw.ads : [],
      attendance: Array.isArray(raw.attendance) ? raw.attendance : [],
      performances: Array.isArray(raw.performances) ? raw.performances : [],
      notifications: Array.isArray(raw.notifications) ? raw.notifications : [],
      catalog: Array.isArray(raw.catalog) ? raw.catalog : [],
      catalogOrders: Array.isArray(raw.catalogOrders) ? raw.catalogOrders : [],
      settings: {
        ...raw.settings,
        organizationName: raw.settings.organizationName || 'PulseClub',
        currency: raw.settings.currency || 'DZD',
        isClearedEmpty: true,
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
    coaches: Array.isArray(raw.coaches)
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
    tournaments: Array.isArray(raw.tournaments)
      ? raw.tournaments.map((t) => ({
          ...t,
          imageUrl:
            t.imageUrl?.startsWith('/src/assets/images/')
              ? CLUB_IMAGES.tournament
              : t.imageUrl,
        }))
      : createSeedTournaments(),
    holidays: Array.isArray(raw.holidays)
      ? raw.holidays
      : createDefaultAlgerianHolidays(),
    feedbacks: Array.isArray(raw.feedbacks)
      ? raw.feedbacks
      : createDefaultFeedbacks(),
    groups: Array.isArray(raw.groups)
      ? raw.groups
      : createDefaultGroups(),
    membershipCoachingRequests: Array.isArray(raw.membershipCoachingRequests)
      ? raw.membershipCoachingRequests
      : [],
    settings: {
      ...raw.settings,
      organizationName:
        !raw.settings.organizationName ||
        /pulseclub\s*(alg[eé]rie|dz)/i.test(raw.settings.organizationName.trim())
          ? 'PulseClub'
          : raw.settings.organizationName,
      currency: raw.settings.currency || 'DZD',
      activeRole: raw.settings.activeRole || 'visiteur',
      activeClubManagerId: raw.settings.activeClubManagerId || '',
      activeCoachId: raw.settings.activeCoachId || '',
      activeClientMemberId: raw.settings.activeClientMemberId || '',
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

export async function loadLocalDatabase(scopeKey?: string): Promise<PulseClubDatabase> {
  const scope = resolveScopeKey(scopeKey);
  const fallbackKey = `${FALLBACK_KEY_PREFIX}${scope}`;
  try {
    const db = await openIndexedDb();
    const record = await new Promise<unknown>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(scope);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    db.close();
    if (validateImportedDatabase(record)) {
      const migrated = migrateDatabase(record);
      if ((record.version || 1) < DB_VERSION_SCHEMA) {
        await saveLocalDatabase(migrated, scope);
      }
      return migrated;
    }
  } catch {
    // Fallback cleanly to localStorage below
  }

  try {
    const raw = window.localStorage.getItem(fallbackKey);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (validateImportedDatabase(parsed)) {
        const migrated = migrateDatabase(parsed);
        if ((parsed.version || 1) < DB_VERSION_SCHEMA) {
          await saveLocalDatabase(migrated, scope);
        }
        return migrated;
      }
    }
  } catch {
    // Ignore storage read errors
  }

  const empty = createEmptyDatabase();
  await saveLocalDatabase(empty, scope);
  return empty;
}

export async function saveLocalDatabase(
  data: PulseClubDatabase,
  scopeKey?: string
): Promise<void> {
  const scope = resolveScopeKey(scopeKey);
  const fallbackKey = `${FALLBACK_KEY_PREFIX}${scope}`;
  try {
    window.localStorage.setItem(fallbackKey, JSON.stringify(data));
  } catch {
    // Ignore quota errors on fallback mirror
  }

  try {
    const db = await openIndexedDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.put(data, scope);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
    db.close();
  } catch {
    // localStorage mirror already saved
  }
}

export function createEmptyDatabase(existing?: Partial<AppSettings>): PulseClubDatabase {
  return {
    version: DB_VERSION_SCHEMA,
    clubs: [],
    coaches: [],
    plans: [],
    members: [],
    extras: [],
    prepaidCards: [],
    payments: [],
    events: [],
    tournaments: [],
    holidays: [],
    feedbacks: [],
    groups: [],
    enrollments: [],
    coachApplications: [],
    membershipCoachingRequests: [],
    masterclasses: [],
    ads: [],
    attendance: [],
    performances: [],
    notifications: [],
    catalog: [],
    catalogOrders: [],
    loyaltyPoints: {},
    redeemedRewards: [],
    referredBy: {},
    waitlistByEvent: {},
    trainingPlans: [],
    personalRecords: [],
    coachNotes: [],
    claimedChallenges: {},
    familyMembers: [],
    dailyClosings: [],
    syncQueue: [],
    matchRequests: [],
    courtReservations: [],
    passportClaims: {},
    ecoWattsLogs: [],
    disciplinePacts: [],
    bodyRecovery: {},
    timeCapsules: [],
    mutantRules: [],
    flashCourtSlots: [],
    settings: {
      organizationName: existing?.organizationName || 'PulseClub',
      currency: existing?.currency || 'DZD',
      lowBalanceThreshold: existing?.lowBalanceThreshold ?? 2000,
      expiryAlertDays: existing?.expiryAlertDays ?? 7,
      darkMode: isAutoDarkMode(),
      defaultClubId: '',
      activeClientMemberId: '',
      activeRole: existing?.activeRole || 'visiteur',
      activeClubManagerId: '',
      activeCoachId: '',
      ghibliAtmosphere: existing?.ghibliAtmosphere ?? true,
      showCompanion: existing?.showCompanion ?? true,
      seasonTheme: existing?.seasonTheme || 'auto',
      isClearedEmpty: true,
    },
  };
}

export async function clearLocalDatabase(
  existingSettings?: Partial<AppSettings>,
  scopeKey?: string
): Promise<PulseClubDatabase> {
  const empty = createEmptyDatabase(existingSettings);
  await saveLocalDatabase(empty, scopeKey);
  return empty;
}

export async function resetLocalDatabase(scopeKey?: string): Promise<PulseClubDatabase> {
  const seeded = createSeedDatabase();
  const fresh: PulseClubDatabase = {
    ...seeded,
    version: DB_VERSION_SCHEMA,
    settings: {
      ...seeded.settings,
      isClearedEmpty: false,
    },
  };
  await saveLocalDatabase(fresh, scopeKey);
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
