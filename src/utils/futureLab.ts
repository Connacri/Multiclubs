import type {
  BodyZoneId,
  Discipline,
  FlashCourtSlot,
  Member,
  MutantTournamentRule,
  PulseClubDatabase,
} from '../types/pulseclub';

export interface DuoChemistryPair {
  id: string;
  memberA: Member;
  memberB: Member;
  chemistryScore: number;
  roleA: 'Attaquant' | 'Défenseur' | 'Polyvalent';
  roleB: 'Attaquant' | 'Défenseur' | 'Polyvalent';
  reason: string;
  sharedClub: boolean;
  discipline: Discipline;
}

export function inferPlayerRole(member: Member): 'Attaquant' | 'Défenseur' | 'Polyvalent' {
  const s = member.performanceScore;
  if (s >= 82 || member.disciplines.includes('Boxe & MMA') || member.disciplines.includes('CrossFit')) {
    return 'Attaquant';
  }
  if (member.disciplines.includes('Natation') || member.disciplines.includes('Yoga & Pilates')) {
    return 'Défenseur';
  }
  return 'Polyvalent';
}

export function computeDuoChemistry(
  db: PulseClubDatabase,
  focusMember?: Member
): DuoChemistryPair[] {
  const pool = db.members.filter(
    (m) =>
      m.disciplines.includes('Padel') ||
      m.disciplines.includes('Tennis') ||
      m.disciplines.includes('Musculation')
  );
  const candidates = pool.length >= 2 ? pool : db.members;
  const pairs: DuoChemistryPair[] = [];

  for (let i = 0; i < candidates.length; i += 1) {
    for (let j = i + 1; j < candidates.length; j += 1) {
      const a = candidates[i];
      const b = candidates[j];
      const roleA = inferPlayerRole(a);
      const roleB = inferPlayerRole(b);
      const sharedClub = a.clubId === b.clubId;
      const diff = Math.abs(a.performanceScore - b.performanceScore);
      const complementary =
        (roleA === 'Attaquant' && roleB === 'Défenseur') ||
        (roleA === 'Défenseur' && roleB === 'Attaquant');

      let score = 70;
      if (complementary) score += 16;
      else if (roleA !== roleB) score += 10;
      if (sharedClub) score += 7;
      if (diff <= 14) score += 6;
      else if (diff > 25) score -= 8;
      if (focusMember && (a.id === focusMember.id || b.id === focusMember.id)) score += 2;
      score = Math.max(52, Math.min(99, score));

      const discipline: Discipline =
        a.disciplines.includes('Padel') && b.disciplines.includes('Padel')
          ? 'Padel'
          : a.disciplines.includes('Tennis') && b.disciplines.includes('Tennis')
          ? 'Tennis'
          : 'Padel';

      const reason = complementary
        ? `Duo miroir ${roleA} + ${roleB}`
        : sharedClub
        ? 'Même club · rythme régulier compatible'
        : 'Écart de score serré · effet surprise';

      pairs.push({
        id: `${a.id}-${b.id}`,
        memberA: a,
        memberB: b,
        chemistryScore: score,
        roleA,
        roleB,
        reason,
        sharedClub,
        discipline,
      });
    }
  }

  return pairs.sort((x, y) => y.chemistryScore - x.chemistryScore).slice(0, 6);
}

export const BODY_ZONES: { id: BodyZoneId; label: string }[] = [
  { id: 'epaules', label: 'Épaules' },
  { id: 'torse', label: 'Torse / Pecs' },
  { id: 'bras', label: 'Bras' },
  { id: 'abdos', label: 'Sangle abdo' },
  { id: 'dos', label: 'Lombaires / Dos' },
  { id: 'cuisses', label: 'Cuisses' },
  { id: 'genoux', label: 'Genoux' },
  { id: 'mollets', label: 'Mollets' },
];

export function createEmptyZoneLevels(): Record<BodyZoneId, 0 | 1 | 2> {
  return {
    epaules: 0,
    bras: 0,
    torse: 0,
    abdos: 0,
    dos: 0,
    cuisses: 0,
    genoux: 0,
    mollets: 0,
  };
}

export function computeRecommendedIntensity(zoneLevels: Record<BodyZoneId, 0 | 1 | 2>): {
  readiness: number;
  label: string;
  tone: 'emerald' | 'amber' | 'rose';
  advice: string;
  preferredDisciplines: Discipline[];
} {
  const values = Object.values(zoneLevels);
  const totalFatigue = values.reduce<number>((sum, v) => sum + v, 0);
  const readiness = Math.max(20, Math.min(100, Math.round(100 - (totalFatigue / 16) * 80)));
  if (totalFatigue <= 3) {
    return {
      readiness,
      label: 'Feu vert · Intensité max',
      tone: 'emerald',
      advice: 'Corps frais : idéal pour HIIT, Boxe, Padel compétitif ou record personnel.',
      preferredDisciplines: ['CrossFit', 'Boxe & MMA', 'Padel', 'Tennis'],
    };
  }
  if (totalFatigue <= 7) {
    return {
      readiness,
      label: 'Zone modérée · Travail technique',
      tone: 'amber',
      advice: 'Allégez la charge sur les zones ambre/rouge et privilégiez la technique.',
      preferredDisciplines: ['Musculation', 'Tennis', 'Natation', 'Padel'],
    };
  }
  return {
    readiness,
    label: 'Récupération active conseillée',
    tone: 'rose',
    advice: 'Protégez vos articulations : mobilité douce, yoga ou nage légère.',
    preferredDisciplines: ['Yoga & Pilates', 'Natation'],
  };
}

const MUTANT_RULE_TEMPLATES: Omit<MutantTournamentRule, 'id' | 'createdAt' | 'active'>[] = [
  {
    name: 'Point en Or Fantôme',
    tagline: 'À tout moment du set, le chrono déclenche un point qui compte triple.',
    formatLabel: 'Double express · 18 min',
    modifiers: [
      'Signal sonore aléatoire : le point suivant vaut 3 jeux',
      'Interdiction d’utiliser le coup droit pendant 1 jeu après un ace',
      'Bonus +25 pts fidélité si la manche se joue sans faute directe',
    ],
  },
  {
    name: 'Roulette des Partenaires',
    tagline: 'Personne ne garde le même binôme plus de 10 minutes.',
    formatLabel: 'Américain mutant · 4 rotations',
    modifiers: [
      'Changement de partenaire obligatoire à la fin de chaque set',
      'Les scores individuels s’additionnent sur un classement secret',
      'Tête de série associée d’office à un joueur débutant en finale',
    ],
  },
  {
    name: 'Équilibre Pro / Débutant',
    tagline: 'Un handicap dynamique donne une vraie chance à chaque duo.',
    formatLabel: 'Tableau à handicap · 8 équipes',
    modifiers: [
      'Chaque tranche de 15 pts d’écart offre +15 d’avance au démarrage du jeu',
      'Les favoris jouent avec une seule balle de service',
      'Victoire d’un outsider = trophée « Géant du Soir »',
    ],
  },
  {
    name: 'Zone Interdite',
    tagline: 'Une moitié du terrain rapporte double, une autre annule le point.',
    formatLabel: 'Défi arcade · 2 vs 2',
    modifiers: [
      'Zone fond de court côté gauche = double point',
      'Volée coupée réussie = droit de voler 1 point à l’adversaire',
      'Matchs courts en 7 points secs pour un rythme explosif',
    ],
  },
];

export function rollMutantRule(): MutantTournamentRule {
  const tpl = MUTANT_RULE_TEMPLATES[Math.floor(Math.random() * MUTANT_RULE_TEMPLATES.length)];
  return {
    ...tpl,
    id: `mut-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    createdAt: new Date().toISOString(),
    active: false,
  };
}

export function buildFlashCourtSlots(db: PulseClubDatabase): FlashCourtSlot[] {
  const clubs = db.clubs;
  const now = new Date();
  const hh = now.getHours();
  const pad = (n: number) => String(n % 24).padStart(2, '0');

  const specs: {
    clubIdx: number;
    spaceName: string;
    discipline: Discipline;
    offsetMin: number;
    durationMin: number;
    distanceMeters: number;
    discountPercent: number;
  }[] = [
    {
      clubIdx: 0,
      spaceName: 'Padel #2 (Panoramique)',
      discipline: 'Padel',
      offsetMin: 15,
      durationMin: 60,
      distanceMeters: 180,
      discountPercent: 30,
    },
    {
      clubIdx: Math.min(1, clubs.length - 1),
      spaceName: 'Court Tennis Terre #1',
      discipline: 'Tennis',
      offsetMin: 25,
      durationMin: 60,
      distanceMeters: 420,
      discountPercent: 25,
    },
    {
      clubIdx: Math.min(2, clubs.length - 1),
      spaceName: 'Studio Boxe / Sacs',
      discipline: 'Boxe & MMA',
      offsetMin: 10,
      durationMin: 45,
      distanceMeters: 90,
      discountPercent: 35,
    },
  ];

  return specs.map((sp, i) => {
    const c = clubs[sp.clubIdx] || clubs[0];
    const targetMin = (now.getMinutes() + sp.offsetMin) % 60;
    const extraHr = Math.floor((now.getMinutes() + sp.offsetMin) / 60);
    return {
      id: `flash-${c?.id || 'c'}-${i}-${Date.now()}`,
      clubId: c?.id || 'club-centre',
      spaceName: sp.spaceName,
      discipline: sp.discipline,
      startTime: `${pad(hh + extraHr)}:${String(targetMin).padStart(2, '0')}`,
      durationMin: sp.durationMin,
      distanceMeters: sp.distanceMeters,
      discountPercent: sp.discountPercent,
      createdAt: now.toISOString(),
    };
  });
}

export type AudioCoachMode = 'hiit' | 'boxe' | 'respiration';

export class SpatialAudioCoach {
  private ctx: AudioContext | null = null;
  private timer: number | null = null;
  private step = 0;

  start(
    mode: AudioCoachMode,
    bpm: number,
    onTick?: (phase: 'gauche' | 'droite' | 'inspire' | 'expire', step: number) => void
  ) {
    this.stop();
    const AudioCtx =
      window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    this.ctx = new AudioCtx();
    this.step = 0;

    const intervalMs = mode === 'respiration' ? 1200 : Math.max(250, Math.round(60000 / bpm));

    const playPulse = () => {
      if (!this.ctx) return;
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const panner =
        typeof this.ctx.createStereoPanner === 'function'
          ? this.ctx.createStereoPanner()
          : null;

      const isLeft = this.step % 2 === 0;
      const isAccent = this.step % 4 === 0;

      if (mode === 'respiration') {
        const inhale = this.step % 4 < 2;
        osc.type = 'sine';
        osc.frequency.setValueAtTime(inhale ? 260 : 196, now);
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.exponentialRampToValueAtTime(0.11, now + 0.25);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.95);
        if (panner) panner.pan.setValueAtTime(0, now);
        onTick?.(inhale ? 'inspire' : 'expire', this.step);
      } else if (mode === 'boxe') {
        osc.type = isAccent ? 'triangle' : 'square';
        osc.frequency.setValueAtTime(isAccent ? 520 : isLeft ? 340 : 410, now);
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.exponentialRampToValueAtTime(isAccent ? 0.16 : 0.08, now + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
        if (panner) panner.pan.setValueAtTime(isLeft ? -0.85 : 0.85, now);
        onTick?.(isLeft ? 'gauche' : 'droite', this.step);
      } else {
        osc.type = isAccent ? 'sawtooth' : 'sine';
        osc.frequency.setValueAtTime(isAccent ? 440 : 220, now);
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.exponentialRampToValueAtTime(isAccent ? 0.12 : 0.07, now + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
        if (panner) panner.pan.setValueAtTime(isLeft ? -0.55 : 0.55, now);
        onTick?.(isLeft ? 'gauche' : 'droite', this.step);
      }

      if (panner) {
        osc.connect(gain);
        gain.connect(panner);
        panner.connect(this.ctx.destination);
      } else {
        osc.connect(gain);
        gain.connect(this.ctx.destination);
      }

      osc.start(now);
      osc.stop(now + (mode === 'respiration' ? 1.0 : 0.22));
      this.step += 1;
    };

    playPulse();
    this.timer = window.setInterval(playPulse, intervalMs);
  }

  stop() {
    if (this.timer !== null) {
      window.clearInterval(this.timer);
      this.timer = null;
    }
    if (this.ctx) {
      void this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}
