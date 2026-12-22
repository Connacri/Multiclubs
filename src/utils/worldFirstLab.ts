import type { Club, Discipline, Member } from '../types/pulseclub';

/* ============================================================================
 * LABO FUTUR V2 — WORLD-FIRST INNOVATION ENGINE (localStorage persisted)
 * ========================================================================== */

const STORAGE_KEY = 'pulseclub_world_first_lab_v1';

/* 1. Bourse des Minutes Dormantes (Reverse Dutch Time Market) */
export interface MinuteOffer {
  id: string;
  sellerMemberId: string;
  sellerName: string;
  clubId: string;
  discipline: Discipline;
  minutes: number;
  baseValueDzd: number;
  /** Discount percentage currently active via reverse Dutch decay (0 - 65) */
  decayPct: number;
  expiresInHours: number;
  reason: 'Voyage' | 'Examens' | 'Récupération' | 'Imprévu';
  status: 'open' | 'claimed';
  claimedByName?: string;
  createdAt: string;
}

/* 2. Météo Biométrique Collective */
export type MoodVibe = 'fire' | 'calm' | 'tired' | 'curious' | 'team';

export interface MoodCheckIn {
  id: string;
  memberId: string;
  memberName: string;
  clubId: string;
  mood: MoodVibe;
  energyLevel: number; // 1 - 10
  timestamp: string;
}

export interface ClubMoodWeather {
  clubId: string;
  clubName: string;
  totalCheckIns: number;
  dominantMood: MoodVibe;
  weatherLabel: string;
  recommendedBpm: number;
  recommendedKelvin: number;
  ambientTip: string;
  synergyScore: number;
  silenceWindow: string;
  moodBreakdown: Record<MoodVibe, number>;
}

/* 3. Troc de Compétences Inter-Disciplines (Direct & Triangular A -> B -> C) */
export interface SkillBarterListing {
  id: string;
  memberId: string;
  memberName: string;
  clubId: string;
  offerDiscipline: Discipline;
  offerSkill: string;
  wantDiscipline: Discipline;
  durationMinutes: number;
  status: 'active' | 'matched';
  createdAt: string;
}

export interface TriangularSwapLoop {
  id: string;
  members: [SkillBarterListing, SkillBarterListing, SkillBarterListing];
  loopSummary: string;
  exchangeCode: string;
}

/* 4. Relais Fantôme Asynchrone */
export interface ShadowRun {
  id: string;
  memberId: string;
  memberName: string;
  clubId: string;
  discipline: Discipline;
  title: string;
  durationSeconds: number;
  /** 5 split checkpoints representing cumulative progress % (0..100) */
  paceCurve: number[];
  averageEffort: number; // 1..100
  createdAt: string;
}

/* 5. Moonshot Blueprints (Vote & Idées communautaires) */
export interface MoonshotIdea {
  id: string;
  title: string;
  tagline: string;
  category: 'Physique' | 'Social' | 'Énergie' | 'Santé' | 'IA & Capteurs';
  horizon: '6 mois' | '12 mois' | 'Vision 2030';
  votes: number;
  votedByMe: boolean;
  worldFirstReason: string;
}

export interface WorldFirstLabState {
  minuteOffers: MinuteOffer[];
  savedMinutesTotal: number;
  savedValueDzd: number;
  moodCheckIns: MoodCheckIn[];
  barterListings: SkillBarterListing[];
  validatedSwapCodes: string[];
  shadowRuns: ShadowRun[];
  moonshotIdeas: MoonshotIdea[];
}

export const MOOD_META: Record<
  MoodVibe,
  {
    label: string;
    weather: string;
    bpm: number;
    kelvin: number;
    tip: string;
    accentClass: string;
  }
> = {
  fire: {
    label: 'Mode Feu',
    weather: 'Orage électrique positif',
    bpm: 138,
    kelvin: 5200,
    tip: 'Idéal pour fractionné HIIT, sparring Boxe et matchs Padel rythmés.',
    accentClass: 'bg-amber-500/15 text-amber-800 border-amber-400/50 dark:text-amber-300',
  },
  calm: {
    label: 'Calme / Flow',
    weather: 'Brise méditative',
    bpm: 84,
    kelvin: 3200,
    tip: 'Lumière chaude, coaching voix basse et mobilité longue amplitude.',
    accentClass: 'bg-petrol-100/80 text-petrol-900 border-petrol-300/60 dark:bg-petrol-700/35 dark:text-apricot-300',
  },
  tired: {
    label: 'Batterie basse',
    weather: 'Brume de récupération',
    bpm: 96,
    kelvin: 3600,
    tip: 'Privilégiez la récupération active, étirements et natation douce.',
    accentClass: 'bg-slate-500/15 text-slate-700 border-slate-400/50 dark:text-slate-300',
  },
  curious: {
    label: 'Curieux',
    weather: 'Éclaircie technique',
    bpm: 112,
    kelvin: 4400,
    tip: 'Parfait pour découvrir une nouvelle discipline ou un atelier technique.',
    accentClass: 'bg-sky-500/15 text-sky-800 border-sky-400/50 dark:text-sky-300',
  },
  team: {
    label: 'Esprit d’équipe',
    weather: 'Soleil collectif',
    bpm: 124,
    kelvin: 4700,
    tip: 'Lancez un duo Padel, un relais fantôme ou un pacte de discipline.',
    accentClass: 'bg-emerald-500/15 text-emerald-800 border-emerald-400/50 dark:text-emerald-300',
  },
};

export function createSeedWorldFirstState(
  members: Member[],
  clubs: Club[]
): WorldFirstLabState {
  const m0 = members[0];
  const m1 = members[1] || m0;
  const m2 = members[2] || m0;
  const m3 = members[3] || m1;
  const c0 = clubs[0]?.id || 'club-centre';
  const c1 = clubs[1]?.id || c0;
  const c2 = clubs[2]?.id || c0;
  const now = new Date().toISOString();

  return {
    minuteOffers: [
      {
        id: 'min-1',
        sellerMemberId: m1?.id || 'seed-1',
        sellerName: m1 ? m1.fullName : 'Yasmine B.',
        clubId: c0,
        discipline: 'Padel',
        minutes: 60,
        baseValueDzd: 1400,
        decayPct: 25,
        expiresInHours: 4,
        reason: 'Voyage',
        status: 'open',
        createdAt: now,
      },
      {
        id: 'min-2',
        sellerMemberId: m2?.id || 'seed-2',
        sellerName: m2 ? m2.fullName : 'Karim M.',
        clubId: c1,
        discipline: 'Natation',
        minutes: 45,
        baseValueDzd: 950,
        decayPct: 40,
        expiresInHours: 2,
        reason: 'Examens',
        status: 'open',
        createdAt: now,
      },
      {
        id: 'min-3',
        sellerMemberId: m3?.id || 'seed-3',
        sellerName: m3 ? m3.fullName : 'Amine K.',
        clubId: c2,
        discipline: 'CrossFit',
        minutes: 50,
        baseValueDzd: 1100,
        decayPct: 15,
        expiresInHours: 9,
        reason: 'Récupération',
        status: 'open',
        createdAt: now,
      },
    ],
    savedMinutesTotal: 420,
    savedValueDzd: 8650,
    moodCheckIns: [
      { id: 'mc-1', memberId: m0?.id || 'm0', memberName: m0?.fullName.split(' ')[0] || 'Amina', clubId: c0, mood: 'fire', energyLevel: 9, timestamp: now },
      { id: 'mc-2', memberId: m1?.id || 'm1', memberName: m1?.fullName.split(' ')[0] || 'Riyad', clubId: c0, mood: 'team', energyLevel: 8, timestamp: now },
      { id: 'mc-3', memberId: m2?.id || 'm2', memberName: m2?.fullName.split(' ')[0] || 'Lina', clubId: c1, mood: 'calm', energyLevel: 6, timestamp: now },
      { id: 'mc-4', memberId: m3?.id || 'm3', memberName: m3?.fullName.split(' ')[0] || 'Sofiane', clubId: c2, mood: 'curious', energyLevel: 7, timestamp: now },
    ],
    // Includes a real triangular loop: Padel -> Yoga -> Natation -> Padel!
    barterListings: [
      {
        id: 'bar-1',
        memberId: m0?.id || 'm0',
        memberName: m0 ? m0.fullName : 'Ines D.',
        clubId: c0,
        offerDiscipline: 'Padel',
        offerSkill: 'Smash & positionnement au filet',
        wantDiscipline: 'Yoga & Pilates',
        durationMinutes: 30,
        status: 'active',
        createdAt: now,
      },
      {
        id: 'bar-2',
        memberId: m1?.id || 'm1',
        memberName: m1 ? m1.fullName : 'Sami R.',
        clubId: c0,
        offerDiscipline: 'Yoga & Pilates',
        offerSkill: 'Souplesse hanches & respiration profonde',
        wantDiscipline: 'Natation',
        durationMinutes: 30,
        status: 'active',
        createdAt: now,
      },
      {
        id: 'bar-3',
        memberId: m2?.id || 'm2',
        memberName: m2 ? m2.fullName : 'Nadia T.',
        clubId: c1,
        offerDiscipline: 'Natation',
        offerSkill: 'Correction crawl & virage culbute',
        wantDiscipline: 'Padel',
        durationMinutes: 30,
        status: 'active',
        createdAt: now,
      },
      {
        id: 'bar-4',
        memberId: m3?.id || 'm3',
        memberName: m3 ? m3.fullName : 'Mehdi L.',
        clubId: c2,
        offerDiscipline: 'Boxe & MMA',
        offerSkill: 'Jeu de jambes & esquives',
        wantDiscipline: 'Musculation',
        durationMinutes: 45,
        status: 'active',
        createdAt: now,
      },
    ],
    validatedSwapCodes: [],
    shadowRuns: [
      {
        id: 'sh-1',
        memberId: m1?.id || 'm1',
        memberName: m1 ? m1.fullName : 'Riyad B.',
        clubId: c0,
        discipline: 'CrossFit',
        title: 'Sprint Métabolique 60s',
        durationSeconds: 30,
        paceCurve: [18, 39, 61, 80, 100],
        averageEffort: 88,
        createdAt: now,
      },
      {
        id: 'sh-2',
        memberId: m2?.id || 'm2',
        memberName: m2 ? m2.fullName : 'Lina M.',
        clubId: c1,
        discipline: 'Natation',
        title: 'Relais Endurance Régulier',
        durationSeconds: 30,
        paceCurve: [22, 43, 62, 82, 100],
        averageEffort: 82,
        createdAt: now,
      },
      {
        id: 'sh-3',
        memberId: m3?.id || 'm3',
        memberName: m3 ? m3.fullName : 'Karim H.',
        clubId: c2,
        discipline: 'Boxe & MMA',
        title: 'Finish explosif sac lourd',
        durationSeconds: 30,
        paceCurve: [14, 34, 58, 86, 100],
        averageEffort: 91,
        createdAt: now,
      },
    ],
    moonshotIdeas: [
      {
        id: 'moon-1',
        title: 'Vestiaire Circulaire NFC',
        tagline: 'Prêtez vos raquettes, ceintures ou gants inutilisés entre membres contre des crédits d’entretien.',
        category: 'Énergie',
        horizon: '6 mois',
        votes: 48,
        votedByMe: false,
        worldFirstReason: 'Premier système d’économie circulaire d’équipements directement intégré à la carte d’accès du club.',
      },
      {
        id: 'moon-2',
        title: 'Coach Haptique Respiration Silencieuse',
        tagline: 'Votre téléphone vibre en motif 4-7-8 dans votre poche pour calmer le rythme cardiaque entre 2 sets.',
        category: 'Santé',
        horizon: '6 mois',
        votes: 37,
        votedByMe: false,
        worldFirstReason: 'Guidage 100% silencieux sans écran ni casque pendant les pauses de match.',
      },
      {
        id: 'moon-3',
        title: 'Séances « Ordonnance Anti-Burnout »',
        tagline: 'Dès qu’un membre signale une semaine chargée, le club verrouille automatiquement 2 bulles zen garanties.',
        category: 'Santé',
        horizon: '12 mois',
        votes: 62,
        votedByMe: false,
        worldFirstReason: 'Un abonnement qui protège aussi la charge mentale, pas uniquement la masse musculaire.',
      },
      {
        id: 'moon-4',
        title: 'Terrains Photoluminescents « Nuit Solaire »',
        tagline: 'Lignes peintes aux pigments solaires permettant 2h de Padel nocturne sans projecteurs énergivores.',
        category: 'Énergie',
        horizon: 'Vision 2030',
        votes: 54,
        votedByMe: false,
        worldFirstReason: 'Des matchs nocturnes sous les étoiles avec 90% de consommation électrique en moins.',
      },
      {
        id: 'moon-5',
        title: 'Passeport Inter-Pays Maghreb / Europe',
        tagline: 'Vos crédits et niveaux de badges restent valides dans les clubs partenaires lors de vos déplacements.',
        category: 'Social',
        horizon: '12 mois',
        votes: 41,
        votedByMe: false,
        worldFirstReason: 'Interopérabilité instantanée de la réputation sportive entre continents.',
      },
      {
        id: 'moon-6',
        title: 'Défis Familiaux Multi-Générations',
        tagline: 'Additionnez les pas du grand-parent, le cardio de la maman et le padel de l’ado vers un objectif commun.',
        category: 'Social',
        horizon: '6 mois',
        votes: 44,
        votedByMe: false,
        worldFirstReason: 'Équilibrage mathématique automatique pour que chaque génération pèse autant dans le score.',
      },
    ],
  };
}

export function loadWorldFirstLabState(
  members: Member[],
  clubs: Club[]
): WorldFirstLabState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as WorldFirstLabState;
      if (parsed && Array.isArray(parsed.minuteOffers) && Array.isArray(parsed.moonshotIdeas)) {
        return parsed;
      }
    }
  } catch {
    // Fallback to seed below
  }
  return createSeedWorldFirstState(members, clubs);
}

export function saveWorldFirstLabState(state: WorldFirstLabState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

export function computeClubWeather(
  clubs: Club[],
  checkIns: MoodCheckIn[]
): ClubMoodWeather[] {
  return clubs.map((club) => {
    const list = checkIns.filter((c) => c.clubId === club.id);
    const moodBreakdown: Record<MoodVibe, number> = {
      fire: 0,
      calm: 0,
      tired: 0,
      curious: 0,
      team: 0,
    };
    list.forEach((c) => {
      moodBreakdown[c.mood] += 1;
    });

    const entries = Object.entries(moodBreakdown) as [MoodVibe, number][];
    const top = entries.sort((a, b) => b[1] - a[1])[0];
    const dominantMood: MoodVibe = top && top[1] > 0 ? top[0] : 'team';
    const meta = MOOD_META[dominantMood];
    const avgEnergy =
      list.length > 0
        ? list.reduce((sum, c) => sum + c.energyLevel, 0) / list.length
        : 7.4;

    return {
      clubId: club.id,
      clubName: club.name,
      totalCheckIns: list.length,
      dominantMood,
      weatherLabel: meta.weather,
      recommendedBpm: Math.round(meta.bpm + (avgEnergy - 7) * 2),
      recommendedKelvin: meta.kelvin,
      ambientTip: meta.tip,
      synergyScore: Math.min(99, Math.round(68 + avgEnergy * 3 + Math.min(list.length, 4))),
      silenceWindow:
        dominantMood === 'calm' || dominantMood === 'tired'
          ? 'Actif maintenant · 14h–16h30'
          : 'Prochaine bulle zen · 14h30–16h00',
      moodBreakdown,
    };
  });
}

export function detectTriangularSwapLoops(
  listings: SkillBarterListing[]
): TriangularSwapLoop[] {
  const active = listings.filter((l) => l.status === 'active');
  const loops: TriangularSwapLoop[] = [];
  const seen = new Set<string>();

  for (let i = 0; i < active.length; i += 1) {
    const a = active[i];
    for (let j = 0; j < active.length; j += 1) {
      if (i === j) continue;
      const b = active[j];
      if (b.offerDiscipline !== a.wantDiscipline) continue;
      for (let k = 0; k < active.length; k += 1) {
        if (k === i || k === j) continue;
        const c = active[k];
        if (c.offerDiscipline !== b.wantDiscipline) continue;
        if (c.wantDiscipline !== a.offerDiscipline) continue;

        const key = [a.id, b.id, c.id].sort().join('|');
        if (seen.has(key)) continue;
        seen.add(key);

        loops.push({
          id: `loop-${key}`,
          members: [a, b, c],
          loopSummary: `${a.memberName} (${a.offerDiscipline}) → ${c.memberName} (${c.offerDiscipline}) → ${b.memberName} (${b.offerDiscipline})`,
          exchangeCode: `TROC-${String(Math.abs(a.id.charCodeAt(0) * 31 + b.id.charCodeAt(0) * 17 + c.id.charCodeAt(0))).slice(0, 3).padStart(3, '0')}`,
        });
      }
    }
  }
  return loops;
}

export function computeDirectBarterMatches(
  listings: SkillBarterListing[]
): Array<[SkillBarterListing, SkillBarterListing]> {
  const active = listings.filter((l) => l.status === 'active');
  const pairs: Array<[SkillBarterListing, SkillBarterListing]> = [];
  const seen = new Set<string>();
  for (let i = 0; i < active.length; i += 1) {
    for (let j = i + 1; j < active.length; j += 1) {
      const a = active[i];
      const b = active[j];
      if (a.offerDiscipline === b.wantDiscipline && b.offerDiscipline === a.wantDiscipline) {
        const key = [a.id, b.id].sort().join('|');
        if (!seen.has(key)) {
          seen.add(key);
          pairs.push([a, b]);
        }
      }
    }
  }
  return pairs;
}
