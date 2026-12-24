import type { AttendanceRecord, Club, Member } from '../types/pulseclub';

export interface GuerrillaSpot {
  id: string;
  location: string;
  zoneLabel: string;
  challengeTitle: string;
  challengePrompt: string;
  durationSec: number;
  hormone: 'dopamine' | 'ocytocine' | 'endorphine' | 'serotonine';
  secretReward: string;
}

export const GUERRILLA_SPOTS: GuerrillaSpot[] = [
  {
    id: 'stairs-lift',
    location: 'Escalier principal',
    zoneLabel: 'Alternative ascenseur',
    challengeTitle: 'Montée Éclair',
    challengePrompt: 'Monte un seul étage avec un pas léger ou 10 montées de genoux avant l’entrée.',
    durationSec: 30,
    hormone: 'endorphine',
    secretReward: 'Capsule « Énergie de poche » +1 geste collectif',
  },
  {
    id: 'water-fountain',
    location: 'Fontaine d’eau',
    zoneLabel: 'Zone hydratation',
    challengeTitle: 'Sourire Reflet',
    challengePrompt: 'Bois 3 gorgées lentement, relâche les épaules et adresse un signe à la personne la plus proche.',
    durationSec: 20,
    hormone: 'ocytocine',
    secretReward: 'Badge discret « Source calme » +1 geste collectif',
  },
  {
    id: 'locker-mirror',
    location: 'Entrée vestiaire',
    zoneLabel: 'Sas de transition',
    challengeTitle: 'Respire & Dépose',
    challengePrompt: 'Une grande expiration buccale pour laisser le stress du bureau dans le casier.',
    durationSec: 25,
    hormone: 'serotonine',
    secretReward: 'Mantra de séance personnalisé +1 geste collectif',
  },
  {
    id: 'coffee-corner',
    location: 'Coin café / terrasse',
    zoneLabel: 'Lieu de rencontre',
    challengeTitle: 'Écho Bienveillant',
    challengePrompt: 'Glisse un compliment sincère (ou un ping silencieux dans l’app) à un membre présent.',
    durationSec: 30,
    hormone: 'ocytocine',
    secretReward: 'Bon virtuel « Duo sourires » +2 gestes collectifs',
  },
  {
    id: 'park-bench',
    location: 'Banc extérieur / parc',
    zoneLabel: 'Plein air',
    challengeTitle: 'Pause Lumière',
    challengePrompt: 'Regarde le ciel 20 secondes sans écran et choisis l’allure joyeuse du jour.',
    durationSec: 20,
    hormone: 'serotonine',
    secretReward: 'Capsule lumière naturelle +1 geste collectif',
  },
  {
    id: 'padel-fence',
    location: 'Grille courts padel',
    zoneLabel: 'Bord de terrain',
    challengeTitle: 'Échauffement Rire',
    challengePrompt: '5 rotations d’épaules synchronisées avec ton partenaire en inventant un nom de duo.',
    durationSec: 30,
    hormone: 'dopamine',
    secretReward: 'Nom de duo enregistré +1 geste collectif',
  },
];

export type MomentumPrizeKind =
  | 'cafe'
  | 'bonus_court'
  | 'dj_pick'
  | 'ticket_jumeau'
  | 'capsule_secrete'
  | 'respiration';

export interface MomentumPrize {
  id: string;
  kind: MomentumPrizeKind;
  label: string;
  shortLabel: string;
  detail: string;
  hormone: string;
  color: string;
  shareableCode?: string;
}

export const MOMENTUM_WHEEL_PRIZES: Omit<MomentumPrize, 'shareableCode'>[] = [
  {
    id: 'prize-ticket',
    kind: 'ticket_jumeau',
    label: 'Ticket Jumeau Ami',
    shortLabel: 'Ticket Jumeau',
    detail: '1 séance découverte offerte à partager avec un proche cette semaine.',
    hormone: 'Ocytocine',
    color: '#F88324',
  },
  {
    id: 'prize-cafe',
    kind: 'cafe',
    label: 'Pause Café Offerte',
    shortLabel: 'Café offert',
    detail: 'Un espresso ou thé menthe offert au bar du club sur présentation du ticket.',
    hormone: 'Dopamine',
    color: '#073E46',
  },
  {
    id: 'prize-dj',
    kind: 'dj_pick',
    label: 'DJ 15 Minutes',
    shortLabel: 'DJ 15 min',
    detail: 'Ton morceau ou ambiance choisie passe en priorité sur le Jukebox du club.',
    hormone: 'Endorphines',
    color: '#2A6B7D',
  },
  {
    id: 'prize-court',
    kind: 'bonus_court',
    label: '+10 min Bonus Terrain',
    shortLabel: '+10 min',
    detail: 'Dix minutes supplémentaires sur le prochain créneau calme ou fin de match.',
    hormone: 'Dopamine',
    color: '#E56F14',
  },
  {
    id: 'prize-capsule',
    kind: 'capsule_secrete',
    label: 'Capsule Saisonnière',
    shortLabel: 'Capsule',
    detail: 'Un message d’encouragement secret et une étincelle Kibo débloqués.',
    hormone: 'Sérotonine',
    color: '#1E5666',
  },
  {
    id: 'prize-breath',
    kind: 'respiration',
    label: 'Soin Calme 3 min',
    shortLabel: 'Pause calme',
    detail: 'Priorité sur la zone calme / récupération guidée après ta séance.',
    hormone: 'Sérotonine',
    color: '#3B7A8C',
  },
];

export function buildTicketJumeauCode(seed?: string): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const base = (seed || `${Date.now()}`).split('').reduce((acc, ch) => acc * 31 + ch.charCodeAt(0), 7);
  let out = '';
  let val = Math.abs(base);
  for (let i = 0; i < 4; i++) {
    out += alphabet[val % alphabet.length];
    val = Math.floor(val / alphabet.length) + i * 7 + 13;
  }
  return `JUMEAU-${out}`;
}

export function spinMomentumWheel(randomValue = Math.random()): {
  prize: MomentumPrize;
  index: number;
} {
  const clamped = Math.min(0.999999, Math.max(0, randomValue));
  const index = Math.floor(clamped * MOMENTUM_WHEEL_PRIZES.length);
  const template = MOMENTUM_WHEEL_PRIZES[index];
  const prize: MomentumPrize =
    template.kind === 'ticket_jumeau'
      ? { ...template, shareableCode: buildTicketJumeauCode(`${Date.now()}-${index}`) }
      : { ...template };
  return { prize, index };
}

export interface IntentionOption {
  id: string;
  label: string;
  sublabel: string;
  emoji: string;
}

export const FRESH_START_INTENTIONS: IntentionOption[] = [
  { id: 'joy', label: 'Bouger joyeusement', sublabel: 'Zéro chrono, juste du plaisir', emoji: '✨' },
  { id: 'social', label: 'Saluer une tête connue', sublabel: 'Un mot ou un duo léger', emoji: '🤝' },
  { id: 'breath', label: 'Respirer & relâcher', sublabel: 'Sortir plus léger qu’en entrant', emoji: '🌿' },
  { id: 'curious', label: 'Tester un nouveau coin', sublabel: 'Un cours, un appareil, une zone', emoji: '🧭' },
];

export function getIsoWeekKey(date = new Date()): string {
  const tmp = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = tmp.getUTCDay() || 7;
  tmp.setUTCDate(tmp.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(tmp.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((tmp.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${tmp.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

export function isFreshStartMoment(date = new Date(), birthDate?: string): {
  active: boolean;
  reason: string;
} {
  const dayOfWeek = date.getDay(); // 1 = Monday
  const dayOfMonth = date.getDate();
  const monthDay = `${String(date.getMonth() + 1).padStart(2, '0')}-${String(dayOfMonth).padStart(2, '0')}`;
  if (birthDate && birthDate.slice(5, 10) === monthDay) {
    return { active: true, reason: 'Joyeux anniversaire · Nouveau cycle' };
  }
  if (dayOfMonth <= 3) {
    return { active: true, reason: 'Nouveau mois · Ardoise vierge' };
  }
  if (dayOfWeek === 1) {
    return { active: true, reason: 'Lundi Fresh Start · Semaine neuve' };
  }
  return { active: false, reason: 'Intention douce de la semaine' };
}

export interface JukeboxOption {
  id: string;
  title: string;
  mood: string;
  bpm: string;
  baseVotes: number;
}

export const JUKEBOX_OPTIONS: JukeboxOption[] = [
  { id: 'jb-sunset', title: 'Sunset Groove Méditerranée', mood: 'Chaleureux & rythmé', bpm: '112 BPM', baseVotes: 14 },
  { id: 'jb-electro', title: 'Pulse Cardio Solaires', mood: 'Énergie positive', bpm: '126 BPM', baseVotes: 19 },
  { id: 'jb-calm', title: 'Lo-Fi Respiration & Étirements', mood: 'Calme & fluide', bpm: '84 BPM', baseVotes: 9 },
  { id: 'jb-rai-funk', title: 'Fusion Maghreb Funk', mood: 'Sourire collectif', bpm: '118 BPM', baseVotes: 23 },
];

export interface SeasonThemeOption {
  id: string;
  name: string;
  tagline: string;
  swatch: string;
  baseVotes: number;
}

export const SEASON_IDENTITY_OPTIONS: SeasonThemeOption[] = [
  {
    id: 'st-oranger',
    name: 'Mois des Orangers',
    tagline: 'Abricot lumineux, défis duo en extérieur & pause thé.',
    swatch: '#F88324',
    baseVotes: 17,
  },
  {
    id: 'st-marine',
    name: 'Saison Horizon Bleu',
    tagline: 'Élan aqua/calme, récupération guidée & soirées silence.',
    swatch: '#1E6D82',
    baseVotes: 21,
  },
  {
    id: 'st-olivier',
    name: 'Cycle Olivier & Force',
    tagline: 'Gestes éco-watts, entraide inter-niveaux & convivialité.',
    swatch: '#3D7A5A',
    baseVotes: 12,
  },
];

export interface JoyLabState {
  unlockedSpotIds: string[];
  lastSpinDate: string | null;
  lastPrize: MomentumPrize | null;
  spinCount: number;
  freshStartWeekKey: string | null;
  freshStartIntentionId: string | null;
  localJukeboxVoteId: string | null;
  localSeasonVoteId: string | null;
  localVotesDelta?: Record<string, number>;
}

const JOY_STORAGE_KEY = 'pulseclub.joyLab.v1';
export const JOY_STATE_EVENT = 'pulseclub:joylab-updated';

export function getDefaultJoyLabState(): JoyLabState {
  return {
    unlockedSpotIds: [],
    lastSpinDate: null,
    lastPrize: null,
    spinCount: 0,
    freshStartWeekKey: null,
    freshStartIntentionId: null,
    localJukeboxVoteId: null,
    localSeasonVoteId: null,
    localVotesDelta: {},
  };
}

export function loadJoyLabState(): JoyLabState {
  if (typeof window === 'undefined') return getDefaultJoyLabState();
  try {
    const raw = window.localStorage.getItem(JOY_STORAGE_KEY);
    if (!raw) return getDefaultJoyLabState();
    const parsed = JSON.parse(raw) as Partial<JoyLabState>;
    return {
      unlockedSpotIds: Array.isArray(parsed.unlockedSpotIds)
        ? parsed.unlockedSpotIds.filter((s): s is string => typeof s === 'string')
        : [],
      lastSpinDate: typeof parsed.lastSpinDate === 'string' ? parsed.lastSpinDate : null,
      lastPrize: parsed.lastPrize || null,
      spinCount: Number.isFinite(parsed.spinCount) ? Math.max(0, Number(parsed.spinCount)) : 0,
      freshStartWeekKey:
        typeof parsed.freshStartWeekKey === 'string' ? parsed.freshStartWeekKey : null,
      freshStartIntentionId:
        typeof parsed.freshStartIntentionId === 'string' ? parsed.freshStartIntentionId : null,
      localJukeboxVoteId:
        typeof parsed.localJukeboxVoteId === 'string' ? parsed.localJukeboxVoteId : null,
      localSeasonVoteId:
        typeof parsed.localSeasonVoteId === 'string' ? parsed.localSeasonVoteId : null,
      localVotesDelta:
        parsed.localVotesDelta && typeof parsed.localVotesDelta === 'object'
          ? parsed.localVotesDelta
          : {},
    };
  } catch {
    return getDefaultJoyLabState();
  }
}

export function saveJoyLabState(state: JoyLabState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(JOY_STORAGE_KEY, JSON.stringify(state));
    window.dispatchEvent(new CustomEvent(JOY_STATE_EVENT, { detail: state }));
  } catch {
    // Ignore storage quota errors
  }
}

export interface ZeigarnikLoop {
  title: string;
  remainingLabel: string;
  percent: number;
  ctaLabel: string;
  ctaTarget: 'wheel' | 'guerrilla' | 'jukebox' | 'checkin';
  hormoneHint: string;
}

export function computeZeigarnikLoop(params: {
  memberVisits: number;
  unlockedSpotsCount: number;
  hasVotedSeason: boolean;
  canSpinToday: boolean;
}): ZeigarnikLoop {
  const { memberVisits, unlockedSpotsCount, hasVotedSeason, canSpinToday } = params;
  const totalSpots = GUERRILLA_SPOTS.length;
  const spotRemaining = Math.max(0, totalSpots - unlockedSpotsCount);
  const nextMilestone = Math.ceil((memberVisits + 1) / 5) * 5;
  const visitsRemaining = Math.max(1, nextMilestone - memberVisits);

  if (canSpinToday) {
    return {
      title: 'Ta Roue d’Élan du jour est prête',
      remainingLabel: '1 tour gratuit · 100 % positif',
      percent: 92,
      ctaLabel: 'Lancer la roue',
      ctaTarget: 'wheel',
      hormoneHint: 'Anticipation · Dopamine',
    };
  }

  if (spotRemaining > 0 && unlockedSpotsCount >= 1) {
    return {
      title: 'Carte secrète QR Guerrilla presque complète',
      remainingLabel:
        spotRemaining === 1
          ? 'Plus qu’1 sticker à scanner pour révéler la capsule finale'
          : `Plus que ${spotRemaining} stickers à découvrir dans le club`,
      percent: Math.round((unlockedSpotsCount / totalSpots) * 100),
      ctaLabel: 'Voir les indices',
      ctaTarget: 'guerrilla',
      hormoneHint: 'Curiosité · Zeigarnik',
    };
  }

  if (!hasVotedSeason) {
    return {
      title: 'Choisis l’identité du mois prochain',
      remainingLabel: 'Ta voix compte dans le Jukebox & le nom de saison',
      percent: 78,
      ctaLabel: 'Co-créer en 1 tap',
      ctaTarget: 'jukebox',
      hormoneHint: 'Fierté · Effet IKEA',
    };
  }

  return {
    title: `Plus que ${visitsRemaining} séance${visitsRemaining > 1 ? 's' : ''} avant le palier ${nextMilestone}`,
    remainingLabel: `Tu es déjà à ${memberVisits} séances vécues — continue à ton rythme`,
    percent: Math.round(((memberVisits % 5) / 5) * 100) || 20,
    ctaLabel: 'Voir mon parcours',
    ctaTarget: 'checkin',
    hormoneHint: 'Sérotonine · Progression',
  };
}

export interface OxytocinProgress {
  clubName: string;
  current: number;
  goal: number;
  percent: number;
  remaining: number;
  rewardLabel: string;
  breakdown: {
    checkIns: number;
    karmaAndPings: number;
    guerrillaUnlocks: number;
  };
}

export function computeOxytocinProgress(params: {
  club?: Club;
  member?: Member;
  attendance: AttendanceRecord[];
  karmaAndPings: number;
  guerrillaUnlocks: number;
  goal?: number;
}): OxytocinProgress {
  const { club, attendance, karmaAndPings, guerrillaUnlocks, goal = 80 } = params;
  const checkIns = attendance.filter(
    (a) => a.status === 'present' && (!club || a.clubId === club.id)
  ).length;
  const current = checkIns + karmaAndPings + guerrillaUnlocks;
  const percent = Math.min(100, Math.round((current / goal) * 100));
  const remaining = Math.max(0, goal - current);
  return {
    clubName: club?.name || 'Communauté PulseClub',
    current,
    goal,
    percent,
    remaining,
    rewardLabel: 'Soirée tournoi éclair & panier de fruits frais offert au club',
    breakdown: {
      checkIns,
      karmaAndPings,
      guerrillaUnlocks,
    },
  };
}

export function playJoyChime(kind: 'sparkle' | 'spin' | 'unlock' = 'sparkle'): void {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      if (kind === 'unlock') navigator.vibrate([30, 40, 50]);
      else if (kind === 'spin') navigator.vibrate([25]);
      else navigator.vibrate([35]);
    }
  } catch {
    // Ignore haptic error
  }
  try {
    if (typeof window === 'undefined') return;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    const freqs =
      kind === 'unlock'
        ? [523.25, 659.25, 783.99]
        : kind === 'spin'
          ? [392.0, 523.25]
          : [587.33, 783.99];
    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now + idx * 0.085);
      gain.gain.setValueAtTime(0.001, now + idx * 0.085);
      gain.gain.exponentialRampToValueAtTime(0.07, now + idx * 0.085 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.085 + 0.25);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.085);
      osc.stop(now + idx * 0.085 + 0.27);
    });
    window.setTimeout(() => {
      void ctx.close().catch(() => {});
    }, 700);
  } catch {
    // Audio unavailable
  }
}
