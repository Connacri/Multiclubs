import type { Discipline, Member, PulseClubDatabase } from '../types/pulseclub';
import { calculateAttendanceRate, countConsecutiveAbsences, daysUntil } from './logic';

export interface MatchCandidate {
  member: Member;
  clubName: string;
  sharedDisciplines: Discipline[];
  levelGap: number;
  compatibilityScore: number;
  suggestedSlot: string;
}

export function computeMatchCandidates(
  db: PulseClubDatabase,
  activeMember: Member
): MatchCandidate[] {
  const clubMap = new Map(db.clubs.map((c) => [c.id, c.name]));
  const myDisciplines = new Set(activeMember.disciplines);
  const slotOptions = ['10:00', '14:30', '18:00', '19:30'];

  return db.members
    .filter((m) => m.id !== activeMember.id && m.status !== 'suspendu')
    .map((m, idx) => {
      const shared = m.disciplines.filter((d) => myDisciplines.has(d));
      const sameClub = m.clubId === activeMember.clubId;
      const levelGap = Math.abs((m.performanceScore || 70) - (activeMember.performanceScore || 70));
      const rawScore =
        55 +
        shared.length * 14 +
        (sameClub ? 12 : 0) +
        Math.max(0, 15 - Math.round(levelGap * 0.6));
      const compatibilityScore = Math.min(99, Math.max(58, rawScore));
      return {
        member: m,
        clubName: clubMap.get(m.clubId) || 'Club',
        sharedDisciplines: shared.length ? shared : m.disciplines.slice(0, 1),
        levelGap,
        compatibilityScore,
        suggestedSlot: slotOptions[idx % slotOptions.length],
      };
    })
    .sort((a, b) => b.compatibilityScore - a.compatibilityScore)
    .slice(0, 6);
}

export interface HeatmapCell {
  dayIndex: number;
  dayLabel: string;
  hour: number;
  hourLabel: string;
  percent: number;
  level: 'calme' | 'fluide' | 'charge' | 'sature';
}

const WEEK_DAYS = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'];
const HOURS = [7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21];

export function computeWeeklyHeatmap(
  db: PulseClubDatabase,
  clubId: string
): { days: string[]; hours: number[]; cells: HeatmapCell[]; calmestCount: number } {
  const hash = clubId.split('').reduce((s, ch) => s + ch.charCodeAt(0), 0);
  const eventsForClub = db.events.filter((e) => e.clubId === clubId).length;
  const cells: HeatmapCell[] = [];
  let calmestCount = 0;

  for (let d = 0; d < WEEK_DAYS.length; d++) {
    const isWeekend = d >= 5;
    for (const h of HOURS) {
      let base = 22;
      if (h >= 17 && h <= 20) base = isWeekend ? 62 : 84;
      else if (h >= 9 && h <= 11) base = isWeekend ? 74 : 52;
      else if (h >= 12 && h <= 13) base = 46;
      else if (h >= 14 && h <= 16) base = 28;
      else if (h === 7 || h === 21) base = 24;

      // Subtle club variation + event load
      const jitter = (((hash + d * 17 + h * 7) % 19) - 9) + Math.min(8, eventsForClub);
      const percent = Math.max(8, Math.min(98, base + jitter));
      let level: HeatmapCell['level'] = 'calme';
      if (percent >= 78) level = 'sature';
      else if (percent >= 56) level = 'charge';
      else if (percent >= 35) level = 'fluide';
      else calmestCount += 1;

      cells.push({
        dayIndex: d,
        dayLabel: WEEK_DAYS[d],
        hour: h,
        hourLabel: `${String(h).padStart(2, '0')}h`,
        percent,
        level,
      });
    }
  }

  return { days: WEEK_DAYS, hours: HOURS, cells, calmestCount };
}

export interface RetentionItem {
  member: Member;
  clubName: string;
  riskScore: number; // 0 (low) -> 100 (critical)
  tier: 'fidele' | 'a_surveiller' | 'risque_eleve';
  attendanceRate: number;
  consecutiveAbsences: number;
  daysLeft: number;
  cardBalance: number;
  recommendedAction: string;
}

export function computeRetentionRadar(db: PulseClubDatabase): RetentionItem[] {
  const clubMap = new Map(db.clubs.map((c) => [c.id, c.name]));

  return db.members
    .map((member) => {
      const rate = calculateAttendanceRate(db.attendance, member.id);
      const absences = countConsecutiveAbsences(db.attendance, member.id);
      const daysLeft = daysUntil(member.endDate);
      const card = db.prepaidCards.find(
        (c) => c.id === member.prepaidCardId || c.memberId === member.id
      );
      const cardBalance = card?.balance ?? 0;

      let risk = 10;
      if (member.status === 'expire') risk += 42;
      else if (member.status === 'expire_bientot') risk += 28;
      else if (member.status === 'suspendu') risk += 35;

      if (rate < 55) risk += 25;
      else if (rate < 75) risk += 12;

      if (absences >= 3) risk += 22;
      else if (absences === 2) risk += 12;

      if (cardBalance < 1000) risk += 10;
      const riskScore = Math.max(5, Math.min(99, risk));

      let tier: RetentionItem['tier'] = 'fidele';
      let recommendedAction = 'Remercier (+badge assiduité)';
      if (riskScore >= 60) {
        tier = 'risque_eleve';
        recommendedAction =
          member.status === 'expire' || member.status === 'expire_bientot'
            ? 'Prolonger +30 j & appel'
            : 'Offrir séance coaching';
      } else if (riskScore >= 32) {
        tier = 'a_surveiller';
        recommendedAction = 'Bonus fidélité +50 pts';
      }

      return {
        member,
        clubName: clubMap.get(member.clubId) || 'Club',
        riskScore,
        tier,
        attendanceRate: rate,
        consecutiveAbsences: absences,
        daysLeft,
        cardBalance,
        recommendedAction,
      };
    })
    .sort((a, b) => b.riskScore - a.riskScore);
}

export interface PassportStatus {
  visitedIds: string[];
  totalClubs: number;
  completionPercent: number;
  stamps: Array<{
    clubId: string;
    clubName: string;
    city: string;
    visited: boolean;
    visitsCount: number;
  }>;
  tiers: Array<{
    id: string;
    title: string;
    required: number;
    rewardPts: number;
    unlocked: boolean;
    claimed: boolean;
  }>;
}

export function computePassportProgress(
  db: PulseClubDatabase,
  member?: Member
): PassportStatus {
  const memberId = member?.id || db.members[0]?.id || 'guest';
  const claimedSet = new Set(db.passportClaims?.[memberId] || []);
  const visitsMap = new Map<string, number>();

  if (member?.clubId) {
    visitsMap.set(member.clubId, 1);
  }
  db.attendance
    .filter((a) => a.memberId === memberId && a.status === 'present')
    .forEach((a) => {
      visitsMap.set(a.clubId, (visitsMap.get(a.clubId) || 0) + 1);
    });

  const stamps = db.clubs.map((c) => {
    const count = visitsMap.get(c.id) || 0;
    return {
      clubId: c.id,
      clubName: c.name,
      city: c.city,
      visited: count > 0,
      visitsCount: count,
    };
  });

  const visitedIds = stamps.filter((s) => s.visited).map((s) => s.clubId);
  const totalClubs = Math.max(1, db.clubs.length);
  const completionPercent = Math.round((visitedIds.length / totalClubs) * 100);

  const tiers = [
    {
      id: 'pass-tier-1',
      title: 'Explorateur Local',
      required: 1,
      rewardPts: 40,
      unlocked: visitedIds.length >= 1,
      claimed: claimedSet.has('pass-tier-1'),
    },
    {
      id: 'pass-tier-2',
      title: 'Voyageur Multi-Clubs',
      required: Math.min(2, totalClubs),
      rewardPts: 100,
      unlocked: visitedIds.length >= Math.min(2, totalClubs),
      claimed: claimedSet.has('pass-tier-2'),
    },
    {
      id: 'pass-tier-3',
      title: 'Légende du Réseau',
      required: Math.min(3, totalClubs),
      rewardPts: 200,
      unlocked: visitedIds.length >= Math.min(3, totalClubs),
      claimed: claimedSet.has('pass-tier-3'),
    },
  ];

  return {
    visitedIds,
    totalClubs,
    completionPercent,
    stamps,
    tiers,
  };
}

export function playTimerBeep(kind: 'tick' | 'go' | 'rest' | 'done'): void {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);

    const cfg =
      kind === 'go'
        ? { freq: 880, dur: 0.18 }
        : kind === 'rest'
        ? { freq: 440, dur: 0.18 }
        : kind === 'done'
        ? { freq: 1046, dur: 0.35 }
        : { freq: 620, dur: 0.08 };

    osc.frequency.value = cfg.freq;
    osc.type = 'sine';
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + cfg.dur);
    osc.start();
    osc.stop(ctx.currentTime + cfg.dur);
    window.setTimeout(() => {
      void ctx.close().catch(() => {});
    }, 500);
  } catch {
    // Audio playback blocked or unavailable — fail silently
  }
}
