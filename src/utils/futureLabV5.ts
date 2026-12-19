import type { Club, Member } from '../types/pulseclub';

export type GearType = 'chaussures' | 'raquette' | 'gants' | 'balles';

export interface GearItem {
  id: string;
  name: string;
  type: GearType;
  sessionsUsed: number;
  maxSessions: number;
  clubId: string;
  ownerName: string;
  donated: boolean;
  donationTarget?: 'Débutant' | 'Association' | 'Recyclage';
}

export interface FrictionPin {
  id: string;
  zone:
    | 'Tourniquet'
    | 'Vestiaires'
    | 'Douches'
    | 'Rack Haltères'
    | 'Ventilation'
    | 'Courts Padel'
    | 'Fontaine eau'
    | 'Parking';
  note: string;
  clubId: string;
  status: 'signale' | 'en_cours' | 'corrige';
  upvotes: number;
  createdAt: string;
}

export type GraceDayStatus = 'trained' | 'grace' | 'rest';

export interface GraceDayEntry {
  dayLabel: string;
  status: GraceDayStatus;
  reason?: string;
}

export interface FutureLabV5State {
  gear: GearItem[];
  savedKgWaste: number;
  frictions: FrictionPin[];
  graceTokensLeft: number;
  streakDays: GraceDayEntry[];
  sensoryResetsDone: number;
}

const STORAGE_KEY = 'pulseclub_future_lab_v5_v1';

export function computeHydrationMl(
  intensity: 'douce' | 'intense' | 'competition' | 'tardive',
  minutes: number
): number {
  const ratePerMin =
    intensity === 'competition'
      ? 14
      : intensity === 'intense'
      ? 12
      : intensity === 'tardive'
      ? 8
      : 7;
  return Math.round((minutes * ratePerMin) / 50) * 50;
}

function buildDefaultState(members: Member[], clubs: Club[]): FutureLabV5State {
  const c0 = clubs[0]?.id || 'club-1';
  const c1 = clubs[1]?.id || c0;
  const owner = members[0]?.fullName || 'Yacine Benali';
  const now = new Date().toISOString();

  const streakDays: GraceDayEntry[] = Array.from({ length: 14 }, (_, i) => {
    const label = `J-${13 - i}`;
    if (i === 4) return { dayLabel: label, status: 'grace', reason: 'Voyage' };
    if (i === 6 || i === 10) return { dayLabel: label, status: 'rest' };
    return { dayLabel: i === 13 ? 'Auj.' : label, status: 'trained' };
  });

  return {
    gear: [
      {
        id: 'gr-1',
        name: 'Chaussures Running Tempo',
        type: 'chaussures',
        sessionsUsed: 74,
        maxSessions: 100,
        clubId: c0,
        ownerName: owner,
        donated: false,
      },
      {
        id: 'gr-2',
        name: 'Cordage Raquette Padel Pro',
        type: 'raquette',
        sessionsUsed: 48,
        maxSessions: 60,
        clubId: c1,
        ownerName: owner,
        donated: false,
      },
      {
        id: 'gr-3',
        name: 'Gants Boxe 12oz',
        type: 'gants',
        sessionsUsed: 86,
        maxSessions: 90,
        clubId: c0,
        ownerName: owner,
        donated: false,
      },
    ],
    savedKgWaste: 4.2,
    frictions: [
      {
        id: 'fr-1',
        zone: 'Fontaine eau',
        note: 'Débit légèrement faible en heure de pointe 18h.',
        clubId: c0,
        status: 'en_cours',
        upvotes: 6,
        createdAt: now,
      },
      {
        id: 'fr-2',
        zone: 'Rack Haltères',
        note: 'Manque de rangement marqué pour les paires 12 kg.',
        clubId: c0,
        status: 'signale',
        upvotes: 4,
        createdAt: now,
      },
      {
        id: 'fr-3',
        zone: 'Courts Padel',
        note: 'Filet retendu et éclairage LED ajusté sur le court 2.',
        clubId: c1,
        status: 'corrige',
        upvotes: 9,
        createdAt: now,
      },
    ],
    graceTokensLeft: 2,
    streakDays,
    sensoryResetsDone: 5,
  };
}

export function loadFutureLabV5State(members: Member[], clubs: Club[]): FutureLabV5State {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as FutureLabV5State;
      if (parsed && Array.isArray(parsed.gear) && Array.isArray(parsed.frictions)) {
        return parsed;
      }
    }
  } catch {
    // ignore storage errors
  }
  return buildDefaultState(members, clubs);
}

export function saveFutureLabV5State(state: FutureLabV5State): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage errors
  }
}
