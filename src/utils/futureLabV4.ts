import type { Club, Member } from '../types/pulseclub';

export type SocialBeaconMode = 'zen_focus' | 'need_spotter' | 'open_duo' | 'mentor_ready';

export interface SocialBeacon {
  id: string;
  memberName: string;
  clubId: string;
  zone: string;
  mode: SocialBeaconMode;
  durationMin: 30 | 60 | 90;
  pings: number;
  createdAt: string;
}

export interface TrustLoanItem {
  id: string;
  itemName: string;
  category: 'Raquette / Balles' | 'Force / Grip' | 'Récupération' | 'Accessoire';
  ownerName: string;
  clubId: string;
  lockerCode: string;
  status: 'disponible' | 'emprunte' | 'rendu';
  borrowerName?: string;
  createdAt: string;
}

export type Chronotype = 'lark' | 'balanced' | 'owl';

export interface CircadianProfile {
  chronotype: Chronotype;
  wakeHour: number;
  sleepHour: number;
  caffeineCutoffHour: number;
  clubId: string;
  savedWeeklySlot?: string;
}

export interface LegacyNode {
  id: string;
  mentorName: string;
  rookieName: string;
  clubId: string;
  milestone: 'premiere_visite' | 'seance_duo' | 'badge_transmis';
  note: string;
  createdAt: string;
}

export interface FutureLabV4State {
  beacons: SocialBeacon[];
  trustItems: TrustLoanItem[];
  circadian: CircadianProfile;
  legacyNodes: LegacyNode[];
  trustScore: number;
}

const STORAGE_KEY = 'pulseclub_future_lab_v4_v1';

export function computeCircadianCurve(profile: CircadianProfile): {
  hour: number;
  readiness: number;
  crowd: number;
  label: string;
}[] {
  const offset =
    profile.chronotype === 'lark' ? -1.5 : profile.chronotype === 'owl' ? 2 : 0;
  const peak1 = profile.wakeHour + 3.5 + offset;
  const peak2 = profile.wakeHour + 10.5 + offset;

  return Array.from({ length: 18 }, (_, idx) => {
    const hour = 6 + idx; // 06:00 → 23:00
    const d1 = Math.abs(hour - peak1);
    const d2 = Math.abs(hour - peak2);
    const raw =
      52 +
      36 * Math.exp(-(d1 * d1) / 8) +
      44 * Math.exp(-(d2 * d2) / 10) -
      (hour >= profile.sleepHour - 1 ? 35 : 0);
    const readiness = Math.max(18, Math.min(99, Math.round(raw)));
    const crowd =
      hour >= 17 && hour <= 20
        ? 85
        : hour >= 12 && hour <= 13
        ? 58
        : hour >= 7 && hour <= 9
        ? 62
        : hour <= 10 || hour >= 21
        ? 30
        : 40;
    const label = `${String(hour).padStart(2, '0')}h`;
    return { hour, readiness, crowd, label };
  });
}

export function pickGoldenWindow(profile: CircadianProfile): {
  startHour: number;
  endHour: number;
  score: number;
  recoveryHour: number;
} {
  const curve = computeCircadianCurve(profile);
  let bestIdx = 0;
  let bestScore = -1;
  for (let i = 0; i < curve.length - 1; i++) {
    const avgReadiness = (curve[i].readiness + curve[i + 1].readiness) / 2;
    const avgCrowd = (curve[i].crowd + curve[i + 1].crowd) / 2;
    const score = Math.round(avgReadiness * 0.78 + (100 - avgCrowd) * 0.22);
    if (score > bestScore) {
      bestScore = score;
      bestIdx = i;
    }
  }
  const lowRecovery = curve
    .filter((pt) => pt.hour >= profile.wakeHour + 1 && pt.hour <= profile.sleepHour - 1)
    .reduce((acc, pt) => (pt.readiness < acc.readiness ? pt : acc), curve[0]);
  return {
    startHour: curve[bestIdx].hour,
    endHour: curve[bestIdx + 1].hour + 1,
    score: bestScore,
    recoveryHour: lowRecovery.hour,
  };
}

export function makeLockerCode(): string {
  return String(Math.floor(1000 + Math.random() * 9000));
}

function buildDefaultState(members: Member[], clubs: Club[]): FutureLabV4State {
  const c0 = clubs[0]?.id || 'club-1';
  const c1 = clubs[1]?.id || c0;
  const m0 = members[0]?.fullName || 'Yacine Benali';
  const m1 = members[1]?.fullName || 'Ines Mansouri';
  const m2 = members[2]?.fullName || 'Karim Boudiaf';
  const m3 = members[3]?.fullName || 'Nadia Haddad';
  const now = new Date().toISOString();

  return {
    beacons: [
      {
        id: 'bc-1',
        memberName: m0,
        clubId: c0,
        zone: 'Plateau Musculation',
        mode: 'need_spotter',
        durationMin: 60,
        pings: 2,
        createdAt: now,
      },
      {
        id: 'bc-2',
        memberName: m1,
        clubId: c1,
        zone: 'Court Padel 1',
        mode: 'open_duo',
        durationMin: 90,
        pings: 4,
        createdAt: now,
      },
      {
        id: 'bc-3',
        memberName: m2,
        clubId: c0,
        zone: 'Zone Cardio',
        mode: 'zen_focus',
        durationMin: 30,
        pings: 0,
        createdAt: now,
      },
      {
        id: 'bc-4',
        memberName: m3,
        clubId: c1,
        zone: 'Studio Yoga',
        mode: 'mentor_ready',
        durationMin: 60,
        pings: 3,
        createdAt: now,
      },
    ],
    trustItems: [
      {
        id: 'ti-1',
        itemName: 'Magnésie liquide 200ml',
        category: 'Force / Grip',
        ownerName: m0,
        clubId: c0,
        lockerCode: '4821',
        status: 'disponible',
        createdAt: now,
      },
      {
        id: 'ti-2',
        itemName: 'Tube de 3 balles Padel',
        category: 'Raquette / Balles',
        ownerName: m1,
        clubId: c1,
        lockerCode: '7390',
        status: 'disponible',
        createdAt: now,
      },
      {
        id: 'ti-3',
        itemName: 'Rouleau de massage (Foam Roller)',
        category: 'Récupération',
        ownerName: m3,
        clubId: c0,
        lockerCode: '1542',
        status: 'emprunte',
        borrowerName: m2,
        createdAt: now,
      },
    ],
    circadian: {
      chronotype: 'balanced',
      wakeHour: 7,
      sleepHour: 23,
      caffeineCutoffHour: 15,
      clubId: c0,
    },
    legacyNodes: [
      {
        id: 'lg-1',
        mentorName: m0,
        rookieName: m1,
        clubId: c0,
        milestone: 'badge_transmis',
        note: 'Premiers réglages squat + visite des salles et vestiaires.',
        createdAt: now,
      },
      {
        id: 'lg-2',
        mentorName: m1,
        rookieName: m2,
        clubId: c1,
        milestone: 'seance_duo',
        note: 'Match découverte Padel 1h en duo mixte.',
        createdAt: now,
      },
    ],
    trustScore: 94,
  };
}

export function loadFutureLabV4State(members: Member[], clubs: Club[]): FutureLabV4State {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as FutureLabV4State;
      if (parsed && Array.isArray(parsed.beacons) && Array.isArray(parsed.trustItems)) {
        return parsed;
      }
    }
  } catch {
    // ignore storage errors
  }
  return buildDefaultState(members, clubs);
}

export function saveFutureLabV4State(state: FutureLabV4State): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage errors
  }
}
