import type { Club, Member } from '../types/pulseclub';

/* ============================================================================
 * LABO FUTUR V3 — 4 BRAND-NEW WORLD-FIRST MODULES (localStorage persisted)
 * ========================================================================== */

const STORAGE_KEY_V3 = 'pulseclub_future_lab_v3';

export interface BreathContribution {
  id: string;
  memberName: string;
  clubId: string;
  protocol: '5-5 Cohérence' | '4-7-8 Anti-stress' | '4-4-4-4 Box';
  seconds: number;
  createdAt: string;
}

export interface MentorSessionLog {
  id: string;
  mentorName: string;
  clubId: string;
  partnerType: 'Débutant' | 'Senior' | 'Étudiant' | 'Duo mixte';
  discountEarnedPct: number;
  savingsDzd: number;
  createdAt: string;
}

export interface KarmaTokenGift {
  id: string;
  fromName: string;
  toMemberId: string;
  toName: string;
  clubId: string;
  reason: 'Prêt matériel' | 'Encouragement' | 'Fair-Play exemplaire' | 'Rangement salle';
  note: string;
  createdAt: string;
}

export interface SavedSoundSignature {
  id: string;
  title: string;
  preset: 'zen' | 'focus' | 'cardio';
  bpm: number;
  baseHz: number;
  clubName: string;
  createdAt: string;
}

export interface FutureLabV3State {
  breathLogs: BreathContribution[];
  clubBreathGoalSeconds: number;
  mentorLogs: MentorSessionLog[];
  karmaGifts: KarmaTokenGift[];
  weeklyKarmaLeft: number;
  savedSignatures: SavedSoundSignature[];
}

export function createSeedFutureLabV3(
  members: Member[],
  clubs: Club[]
): FutureLabV3State {
  const m0 = members[0];
  const m1 = members[1] || m0;
  const m2 = members[2] || m0;
  const c0 = clubs[0]?.id || 'club-centre';
  const c1 = clubs[1]?.id || c0;
  const now = new Date().toISOString();

  return {
    breathLogs: [
      { id: 'br-1', memberName: m0?.fullName || 'Amina B.', clubId: c0, protocol: '5-5 Cohérence', seconds: 180, createdAt: now },
      { id: 'br-2', memberName: m1?.fullName || 'Riyad K.', clubId: c1, protocol: '4-7-8 Anti-stress', seconds: 120, createdAt: now },
      { id: 'br-3', memberName: m2?.fullName || 'Lina M.', clubId: c0, protocol: '4-4-4-4 Box', seconds: 240, createdAt: now },
    ],
    clubBreathGoalSeconds: 1800,
    mentorLogs: [
      { id: 'ml-1', mentorName: m1?.fullName || 'Riyad K.', clubId: c0, partnerType: 'Débutant', discountEarnedPct: 25, savingsDzd: 350, createdAt: now },
      { id: 'ml-2', mentorName: m0?.fullName || 'Amina B.', clubId: c1, partnerType: 'Senior', discountEarnedPct: 30, savingsDzd: 420, createdAt: now },
    ],
    karmaGifts: [
      {
        id: 'kg-1',
        fromName: m0?.fullName || 'Amina B.',
        toMemberId: m1?.id || 'm1',
        toName: m1?.fullName || 'Riyad K.',
        clubId: c0,
        reason: 'Prêt matériel',
        note: 'A prêté sa raquette Padel quand mon grip a cassé.',
        createdAt: now,
      },
      {
        id: 'kg-2',
        fromName: m2?.fullName || 'Lina M.',
        toMemberId: m0?.id || 'm0',
        toName: m0?.fullName || 'Amina B.',
        clubId: c1,
        reason: 'Encouragement',
        note: 'A accompagné un nouveau membre pendant toute sa première séance.',
        createdAt: now,
      },
      {
        id: 'kg-3',
        fromName: m1?.fullName || 'Riyad K.',
        toMemberId: m2?.id || 'm2',
        toName: m2?.fullName || 'Lina M.',
        clubId: c0,
        reason: 'Fair-Play exemplaire',
        note: 'A rejoué un point litigieux en finale amicale.',
        createdAt: now,
      },
    ],
    weeklyKarmaLeft: 3,
    savedSignatures: [
      {
        id: 'sig-1',
        title: 'Nappe Matinale Centre',
        preset: 'focus',
        bpm: 96,
        baseHz: 220,
        clubName: clubs[0]?.name || 'PulseClub Centre',
        createdAt: now,
      },
    ],
  };
}

export function loadFutureLabV3State(
  members: Member[],
  clubs: Club[]
): FutureLabV3State {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY_V3);
    if (raw) {
      const parsed = JSON.parse(raw) as FutureLabV3State;
      if (parsed && Array.isArray(parsed.breathLogs) && Array.isArray(parsed.karmaGifts)) {
        return parsed;
      }
    }
  } catch {
    // ignore storage errors
  }
  return createSeedFutureLabV3(members, clubs);
}

export function saveFutureLabV3State(state: FutureLabV3State): void {
  try {
    window.localStorage.setItem(STORAGE_KEY_V3, JSON.stringify(state));
  } catch {
    // ignore storage errors
  }
}

export function computeFairPriceDiscount(params: {
  offPeak: boolean;
  partnerType: MentorSessionLog['partnerType'];
  studentOrSenior: boolean;
  basePriceDzd: number;
}): { pct: number; finalPriceDzd: number; savingsDzd: number; reasons: string[] } {
  let pct = 0;
  const reasons: string[] = [];
  if (params.offPeak) {
    pct += 15;
    reasons.push('Créneau solidaire heures creuses (-15%)');
  }
  if (params.partnerType === 'Débutant') {
    pct += 15;
    reasons.push('Accompagnement débutant (-15%)');
  } else if (params.partnerType === 'Senior') {
    pct += 20;
    reasons.push('Séance inter-générations senior (-20%)');
  } else if (params.partnerType === 'Étudiant') {
    pct += 10;
    reasons.push('Binôme étudiant (-10%)');
  } else {
    pct += 10;
    reasons.push('Duo mixte inclusif (-10%)');
  }
  if (params.studentOrSenior) {
    pct += 10;
    reasons.push('Statut préférentiel (-10%)');
  }
  pct = Math.min(45, pct);
  const savingsDzd = Math.round((params.basePriceDzd * pct) / 100);
  return {
    pct,
    finalPriceDzd: Math.max(0, params.basePriceDzd - savingsDzd),
    savingsDzd,
    reasons,
  };
}
