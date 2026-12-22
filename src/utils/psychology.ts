import type { Member, PulseClubDatabase } from '../types/pulseclub';
import { getPlanById } from './logic';

export type LifeState = 'normal' | 'busy' | 'recovery' | 'dignity_pause';

export interface LifeStateMeta {
  id: LifeState;
  label: string;
  shortLabel: string;
  description: string;
  toneClass: string;
}

export const LIFE_STATES: LifeStateMeta[] = [
  {
    id: 'normal',
    label: 'Rythme habituel',
    shortLabel: 'Normal',
    description: 'Rappels doux et encouragements adaptés à vos séances.',
    toneClass:
      'border-petrol-900/15 bg-white text-petrol-800 dark:border-white/15 dark:bg-petrol-900 dark:text-slate-100',
  },
  {
    id: 'busy',
    label: 'Semaine chargée',
    shortLabel: 'Chargé',
    description: 'Micro-objectifs légers (15 min suffisent), zéro pression.',
    toneClass:
      'border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-500/40 dark:bg-amber-500/15 dark:text-amber-200',
  },
  {
    id: 'recovery',
    label: 'Récupération',
    shortLabel: 'Récup.',
    description: 'Priorité à la mobilité, au souffle et à l’écoute du corps.',
    toneClass:
      'border-petrol-200 bg-petrol-50 text-petrol-900 dark:border-petrol-400/40 dark:bg-petrol-700/30 dark:text-apricot-300',
  },
  {
    id: 'dignity_pause',
    label: 'Pause Dignité',
    shortLabel: 'Pause',
    description: 'Relances suspendues, ton bienveillant garanti sans justificatif.',
    toneClass:
      'border-indigo-300 bg-indigo-50 text-indigo-900 dark:border-indigo-400/40 dark:bg-indigo-500/15 dark:text-indigo-200',
  },
];

export const LIFE_STATE_MAP: Record<LifeState, LifeStateMeta> = Object.fromEntries(
  LIFE_STATES.map((s) => [s.id, s])
) as Record<LifeState, LifeStateMeta>;

const LIFE_STATE_KEY = 'pulseclub_life_states_v1';
const VICTORIES_KEY = 'pulseclub_invisible_victories_v1';
const CALM_MODE_KEY = 'pulseclub_calm_mode_v1';

export function loadAllLifeStates(): Record<string, LifeState> {
  try {
    const raw = window.localStorage.getItem(LIFE_STATE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const out: Record<string, LifeState> = {};
    for (const [k, v] of Object.entries(parsed)) {
      if (v === 'normal' || v === 'busy' || v === 'recovery' || v === 'dignity_pause') {
        out[k] = v;
      }
    }
    return out;
  } catch {
    return {};
  }
}

export function getMemberLifeState(memberId?: string): LifeState {
  if (!memberId) return 'normal';
  return loadAllLifeStates()[memberId] || 'normal';
}

export function setMemberLifeState(memberId: string, state: LifeState): void {
  try {
    const all = loadAllLifeStates();
    all[memberId] = state;
    window.localStorage.setItem(LIFE_STATE_KEY, JSON.stringify(all));
  } catch {
    // ignore storage quota errors
  }
}

export interface InvisibleVictoryPreset {
  id: string;
  label: string;
  affirmation: string;
}

export const INVISIBLE_VICTORY_PRESETS: InvisibleVictoryPreset[] = [
  {
    id: 'came_tired',
    label: 'Je suis venu malgré la fatigue',
    affirmation: 'La régularité se construit les jours sans élan. Bravo.',
  },
  {
    id: 'listened_body',
    label: 'Je me suis écouté sans forcer',
    affirmation: 'Savoir doser son effort est une marque de maturité sportive.',
  },
  {
    id: 'helped_peer',
    label: 'J’ai encouragé ou aidé un pair',
    affirmation: 'Votre énergie rend le club plus accueillant pour tous.',
  },
  {
    id: 'first_try',
    label: 'J’ai osé essayer un nouveau format',
    affirmation: 'Sortir de sa routine nourrit le plaisir et la confiance.',
  },
  {
    id: 'just_breathed',
    label: 'J’ai bougé simplement pour souffler',
    affirmation: 'Une séance dédiée à votre calme compte autant qu’un record.',
  },
  {
    id: 'screen_free',
    label: 'Je me suis offert une pause sans écran',
    affirmation: 'Votre attention vous appartient à nouveau.',
  },
];

export interface InvisibleVictoryEntry {
  id: string;
  memberId: string;
  presetId: string;
  label: string;
  note?: string;
  createdAt: string;
}

export function loadInvisibleVictories(memberId?: string): InvisibleVictoryEntry[] {
  try {
    const raw = window.localStorage.getItem(VICTORIES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as InvisibleVictoryEntry[];
    if (!Array.isArray(parsed)) return [];
    return memberId ? parsed.filter((v) => v.memberId === memberId) : parsed;
  } catch {
    return [];
  }
}

export function addInvisibleVictory(
  memberId: string,
  presetId: string,
  label: string,
  note?: string
): InvisibleVictoryEntry {
  const entry: InvisibleVictoryEntry = {
    id: `vic-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    memberId,
    presetId,
    label,
    note: note?.trim() || undefined,
    createdAt: new Date().toISOString(),
  };
  try {
    const all = loadInvisibleVictories();
    const next = [entry, ...all].slice(0, 120);
    window.localStorage.setItem(VICTORIES_KEY, JSON.stringify(next));
  } catch {
    // ignore storage quota errors
  }
  return entry;
}

export function isCalmModeEnabled(): boolean {
  try {
    return window.localStorage.getItem(CALM_MODE_KEY) === '1';
  } catch {
    return false;
  }
}

export function setCalmModeEnabled(enabled: boolean): void {
  try {
    window.localStorage.setItem(CALM_MODE_KEY, enabled ? '1' : '0');
  } catch {
    // ignore storage errors
  }
  applyCalmModeClass(enabled);
}

export function applyCalmModeClass(enabled: boolean): void {
  if (typeof document === 'undefined') return;
  document.documentElement.classList.toggle('calm-mode', enabled);
}

export type KiboMood = 'rayonnant' | 'equilibre' | 'veille_sereine' | 'pause_douce';

export interface KiboPillarScore {
  id: 'mouvement' | 'social' | 'variete' | 'recuperation';
  label: string;
  value: number;
}

export interface KiboPillarSummary {
  mood: KiboMood;
  moodLabel: string;
  message: string;
  pillars: KiboPillarScore[];
}

export function computeKiboPillars(
  db: PulseClubDatabase,
  member?: Member
): KiboPillarSummary {
  if (!member) {
    return {
      mood: 'equilibre',
      moodLabel: 'À l’écoute du réseau',
      message: 'Kibo veille tranquillement sur l’équilibre des clubs.',
      pillars: [
        { id: 'mouvement', label: 'Mouvement', value: 72 },
        { id: 'social', label: 'Social', value: 68 },
        { id: 'variete', label: 'Variété', value: 64 },
        { id: 'recuperation', label: 'Récup.', value: 75 },
      ],
    };
  }

  const lifeState = getMemberLifeState(member.id);
  const memberAtt = db.attendance.filter((a) => a.memberId === member.id);
  const presentCount = memberAtt.filter((a) => a.status === 'present').length;
  const bookedCount = db.events.filter((ev) =>
    ev.registeredMemberIds.includes(member.id)
  ).length;
  const groupCount = (db.groups || []).filter((g) =>
    g.memberIds.includes(member.id)
  ).length;
  const victories = loadInvisibleVictories(member.id);

  const mouvement = Math.min(100, 28 + presentCount * 10 + bookedCount * 6);
  const social = Math.min(100, 24 + groupCount * 22 + Math.min(3, bookedCount) * 8);
  const disciplineSet = new Set(member.disciplines || []);
  const variete = Math.min(100, 25 + disciplineSet.size * 20 + victories.length * 4);
  const recuperation = Math.min(
    100,
    lifeState === 'recovery' || lifeState === 'dignity_pause'
      ? 88
      : 48 + victories.filter((v) => v.presetId === 'listened_body' || v.presetId === 'just_breathed').length * 14
  );

  const avg = Math.round((mouvement + social + variete + recuperation) / 4);

  let mood: KiboMood = 'veille_sereine';
  let moodLabel = 'Veille sereine';
  let message = 'Kibo vous attend tranquillement — aucune pression, même 15 min suffisent.';

  if (lifeState === 'dignity_pause') {
    mood = 'pause_douce';
    moodLabel = 'Pause douce';
    message = 'Pause Dignité active. Kibo garde la lumière allumée pour votre retour.';
  } else if (lifeState === 'recovery') {
    mood = 'veille_sereine';
    moodLabel = 'Mode récupération';
    message = 'Prendre soin de soi fait partie du rythme. Souffle et mobilité d’abord.';
  } else if (avg >= 76) {
    mood = 'rayonnant';
    moodLabel = 'Élan rayonnant';
    message = 'Bel équilibre entre énergie, lien social et récupération.';
  } else if (avg >= 55) {
    mood = 'equilibre';
    moodLabel = 'Équilibre calme';
    message = 'Votre rythme est sain et durable. Continuez à votre allure.';
  }

  return {
    mood,
    moodLabel,
    message,
    pillars: [
      { id: 'mouvement', label: 'Mouvement', value: mouvement },
      { id: 'social', label: 'Social', value: social },
      { id: 'variete', label: 'Variété', value: variete },
      { id: 'recuperation', label: 'Récup.', value: recuperation },
    ],
  };
}

export interface SerenityDividend {
  presentSessions: number;
  costPerSession: number | null;
  screenFreeHours: number;
  victoriesCount: number;
}

export function computeSerenityDividend(
  db: PulseClubDatabase,
  member: Member
): SerenityDividend {
  const presentSessions = db.attendance.filter(
    (a) => a.memberId === member.id && a.status === 'present'
  ).length;
  const plan = getPlanById(db.plans, member.planType);
  const pricePaid =
    db.payments
      .filter((p) => p.memberId === member.id)
      .reduce((sum, p) => sum + p.amount, 0) || plan?.price || 0;
  const costPerSession =
    presentSessions > 0 && pricePaid > 0
      ? Math.round(pricePaid / presentSessions)
      : null;
  const screenFreeHours = Number((presentSessions * 1.15).toFixed(1));
  const victoriesCount = loadInvisibleVictories(member.id).length;

  return {
    presentSessions,
    costPerSession,
    screenFreeHours,
    victoriesCount,
  };
}

export interface CoachBriefingSummary {
  totalActiveMembers: number;
  firstVisitCount: number;
  returningSoftlyCount: number;
  dignityPauseCount: number;
  busyOrRecoveryCount: number;
  energyHeadline: string;
}

function daysSinceIso(dateIso?: string): number {
  if (!dateIso) return 999;
  const ms = new Date(`${dateIso.slice(0, 10)}T00:00:00`).getTime();
  if (!Number.isFinite(ms)) return 999;
  return Math.max(0, Math.round((Date.now() - ms) / (24 * 60 * 60 * 1000)));
}

export function computeCoachBriefing(db: PulseClubDatabase): CoachBriefingSummary {
  const states = loadAllLifeStates();
  let firstVisitCount = 0;
  let returningSoftlyCount = 0;
  let dignityPauseCount = 0;
  let busyOrRecoveryCount = 0;

  for (const member of db.members) {
    const state = states[member.id] || 'normal';
    if (state === 'dignity_pause') dignityPauseCount += 1;
    if (state === 'busy' || state === 'recovery') busyOrRecoveryCount += 1;

    const presentDates = db.attendance
      .filter((a) => a.memberId === member.id && a.status === 'present')
      .map((a) => a.date)
      .sort();

    if (presentDates.length <= 1) {
      firstVisitCount += 1;
    } else {
      const last = presentDates[presentDates.length - 1];
      if (daysSinceIso(last) >= 14) {
        returningSoftlyCount += 1;
      }
    }
  }

  let energyHeadline = 'Ambiance fluide · échauffement progressif conseillé';
  if (dignityPauseCount + busyOrRecoveryCount >= Math.max(2, Math.round(db.members.length * 0.25))) {
    energyHeadline = 'Plusieurs profils en récupération · accueil doux & options légères';
  } else if (firstVisitCount >= 3) {
    energyHeadline = 'Nouveaux membres présents · repères simples dès les 5 premières minutes';
  } else if (returningSoftlyCount >= 2) {
    energyHeadline = 'Retours après pause · valoriser la présence avant l’intensité';
  }

  return {
    totalActiveMembers: db.members.length,
    firstVisitCount,
    returningSoftlyCount,
    dignityPauseCount,
    busyOrRecoveryCount,
    energyHeadline,
  };
}
