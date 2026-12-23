import type { Club, Discipline, ScheduleEvent, SessionKind } from '../types/pulseclub';
import { hasCustomCoords, type LatLngPoint } from './geo';

export type ClubWizardStepId =
  | 'identity'
  | 'disciplines'
  | 'programs'
  | 'location'
  | 'preview';

export interface ClubWizardStepMeta {
  id: ClubWizardStepId;
  order: number;
  shortLabel: string;
  title: string;
  subtitle: string;
  tip: string;
}

export const CLUB_WIZARD_STEPS: ReadonlyArray<ClubWizardStepMeta> = [
  {
    id: 'identity',
    order: 1,
    shortLabel: 'Identité',
    title: 'Présentez votre club',
    subtitle: 'Donnez un nom clair, choisissez votre ville et une image d’accueil.',
    tip: 'Vous pourrez changer la photo et les informations à tout moment.',
  },
  {
    id: 'disciplines',
    order: 2,
    shortLabel: 'Disciplines',
    title: 'Que proposez-vous comme sports ?',
    subtitle: 'Touchez simplement les cartes correspondant à votre salle ou ajoutez les vôtres.',
    tip: 'Choisissez au moins une discipline pour aider les membres à vous trouver.',
  },
  {
    id: 'programs',
    order: 3,
    shortLabel: 'Programmes',
    title: 'Ajoutez vos premiers créneaux',
    subtitle: 'Activez des séances prêtes à l’emploi ou créez votre propre programme.',
    tip: 'Cette étape est optionnelle : vous pouvez compléter votre planning plus tard.',
  },
  {
    id: 'location',
    order: 4,
    shortLabel: 'Horaires & Carte',
    title: 'Quand et où vous trouver ?',
    subtitle: 'Choisissez vos horaires d’ouverture en un clic et placez votre repère.',
    tip: 'Un repère précis sur la carte attire plus de visiteurs de votre quartier.',
  },
  {
    id: 'preview',
    order: 5,
    shortLabel: 'Aperçu',
    title: 'Vérifiez et publiez',
    subtitle: 'Voici à quoi ressemblera la fiche de votre club pour les membres.',
    tip: 'Tout vous semble clair ? Cliquez sur le bouton principal pour enregistrer.',
  },
];

export type DisciplineIconKey =
  | 'dumbbell'
  | 'flame'
  | 'waves'
  | 'circle_dot'
  | 'trophy'
  | 'swords'
  | 'heart'
  | 'shield'
  | 'target'
  | 'users'
  | 'music'
  | 'sparkles';

export interface StarterDisciplineCard {
  name: string;
  description: string;
  iconKey: DisciplineIconKey;
  defaultRoom: string;
}

export const STARTER_DISCIPLINES: ReadonlyArray<StarterDisciplineCard> = [
  {
    name: 'Musculation',
    description: 'Machines guidées, poids libres et renforcement',
    iconKey: 'dumbbell',
    defaultRoom: 'Plateau Musculation',
  },
  {
    name: 'Fitness & Cardio',
    description: 'Remise en forme, vélo, tapis et circuits',
    iconKey: 'heart',
    defaultRoom: 'Studio Cardio',
  },
  {
    name: 'CrossFit',
    description: 'Séances intenses en petit groupe',
    iconKey: 'flame',
    defaultRoom: 'Box CrossFit',
  },
  {
    name: 'Natation',
    description: 'Bassin libre, cours enfants et aquagym',
    iconKey: 'waves',
    defaultRoom: 'Bassin Principal',
  },
  {
    name: 'Padel',
    description: 'Terrains doubles, matchs et tournois',
    iconKey: 'circle_dot',
    defaultRoom: 'Court Padel 1',
  },
  {
    name: 'Tennis',
    description: 'Cours individuels, collectifs et réservations',
    iconKey: 'trophy',
    defaultRoom: 'Court Tennis A',
  },
  {
    name: 'Boxe & MMA',
    description: 'Anglaise, kickboxing et préparation physique',
    iconKey: 'swords',
    defaultRoom: 'Salle Ring',
  },
  {
    name: 'Yoga & Pilates',
    description: 'Souplesse, posture, respiration et bien-être',
    iconKey: 'sparkles',
    defaultRoom: 'Studio Zen',
  },
  {
    name: 'Arts martiaux',
    description: 'Judo, karaté, taekwondo et self-défense',
    iconKey: 'shield',
    defaultRoom: 'Dojo',
  },
  {
    name: 'Basket-ball',
    description: 'Entraînements jeunes, adultes et matchs',
    iconKey: 'target',
    defaultRoom: 'Terrain Indoor',
  },
  {
    name: 'Football en salle',
    description: 'Five, ligues amicales et école de foot',
    iconKey: 'users',
    defaultRoom: 'Terrain Five',
  },
  {
    name: 'Danse & Zumba',
    description: 'Cours rythmés, cardio danse et énergie',
    iconKey: 'music',
    defaultRoom: 'Studio Danse',
  },
];

export interface CityPreset {
  label: string;
  wilaya: string;
  coords: LatLngPoint;
}

export const CITY_PRESETS: ReadonlyArray<CityPreset> = [
  { label: 'Alger Centre (16)', wilaya: '16', coords: { lat: 36.7538, lng: 3.0588 } },
  { label: 'Hydra, Alger (16)', wilaya: '16', coords: { lat: 36.7429, lng: 3.0427 } },
  { label: 'Oran (31)', wilaya: '31', coords: { lat: 35.6971, lng: -0.6308 } },
  { label: 'Constantine (25)', wilaya: '25', coords: { lat: 36.365, lng: 6.6147 } },
  { label: 'Annaba (23)', wilaya: '23', coords: { lat: 36.9, lng: 7.7667 } },
  { label: 'Sétif (19)', wilaya: '19', coords: { lat: 36.1911, lng: 5.4137 } },
  { label: 'Tizi Ouzou (15)', wilaya: '15', coords: { lat: 36.7169, lng: 4.0497 } },
  { label: 'Béjaïa (06)', wilaya: '06', coords: { lat: 36.7515, lng: 5.0557 } },
];

export interface CapacityPreset {
  id: string;
  label: string;
  value: number;
  detail: string;
}

export const CAPACITY_PRESETS: ReadonlyArray<CapacityPreset> = [
  { id: 'small', label: 'Petite salle', value: 40, detail: 'Jusqu’à 40 membres' },
  { id: 'medium', label: 'Club de quartier', value: 120, detail: 'Jusqu’à 120 membres' },
  { id: 'large', label: 'Centre sportif', value: 250, detail: 'Jusqu’à 250 membres' },
  { id: 'xlarge', label: 'Grand complexe', value: 500, detail: '500 membres et +' },
];

export interface HoursPreset {
  id: string;
  label: string;
  value: string;
  detail: string;
}

export const HOURS_PRESETS: ReadonlyArray<HoursPreset> = [
  { id: 'classic', label: 'Classique', value: '08h00 – 22h00', detail: 'Tous les jours' },
  { id: 'early', label: 'Matinal', value: '06h00 – 23h00', detail: 'Idéal fitness' },
  { id: 'wide', label: 'Amplitude large', value: '05h00 – 24h00', detail: 'Presque continu' },
  { id: 'evening', label: 'Soir & week-end', value: '10h00 – 22h00', detail: 'Ouverture douce' },
];

export interface DraftProgramItem {
  templateId: string;
  selected: boolean;
  title: string;
  discipline: Discipline;
  kind: SessionKind;
  room: string;
  coach: string;
  startTime: string;
  endTime: string;
  capacity: number;
  extraPrice: number;
  level: ScheduleEvent['level'];
  dayOffset: number; // 0 = today, 1 = tomorrow, ...
}

export interface ClubWizardDraft {
  name: string;
  city: string;
  address: string;
  phone: string;
  capacity: number;
  managerName: string;
  openingHours: string;
  worksOnHolidays: boolean;
  holidayHours: string;
  disciplines: Discipline[];
  coords: LatLngPoint;
  logoUrl: string;
  coverUrl: string;
  galleryUrls: string[];
  programs: DraftProgramItem[];
}

export interface ClubCompletionStep {
  id: ClubWizardStepId;
  label: string;
  done: boolean;
  detail: string;
}

export interface ClubCompletionSummary {
  doneCount: number;
  totalCount: number;
  percent: number;
  isComplete: boolean;
  steps: ClubCompletionStep[];
}

export function getDisciplineCardMeta(name: string): StarterDisciplineCard {
  const norm = name.trim().toLowerCase();
  const exact = STARTER_DISCIPLINES.find((item) => item.name.toLowerCase() === norm);
  if (exact) return exact;
  const fuzzy = STARTER_DISCIPLINES.find(
    (item) => norm.includes(item.name.toLowerCase()) || item.name.toLowerCase().includes(norm)
  );
  if (fuzzy) return { ...fuzzy, name: name.trim() };
  return {
    name: name.trim() || 'Discipline',
    description: 'Activité ajoutée pour votre club',
    iconKey: 'sparkles',
    defaultRoom: 'Salle principale',
  };
}

/**
 * Merges cloud catalog disciplines, built-in starter cards, and currently selected
 * values so non-technical users always see visual cards even offline.
 */
export function getAvailableDisciplineCatalog(
  cloudDisciplines: ReadonlyArray<string> = [],
  selectedDisciplines: ReadonlyArray<string> = []
): StarterDisciplineCard[] {
  const byKey = new Map<string, StarterDisciplineCard>();

  for (const starter of STARTER_DISCIPLINES) {
    byKey.set(starter.name.toLowerCase(), starter);
  }
  for (const raw of [...cloudDisciplines, ...selectedDisciplines]) {
    const clean = (raw || '').trim();
    if (!clean) continue;
    const key = clean.toLowerCase();
    if (!byKey.has(key)) {
      byKey.set(key, getDisciplineCardMeta(clean));
    }
  }
  return Array.from(byKey.values());
}

/**
 * Builds ready-to-use program template cards matching the club's chosen disciplines.
 */
export function buildProgramTemplatesForDisciplines(
  disciplines: ReadonlyArray<string>,
  existingDrafts: ReadonlyArray<DraftProgramItem> = []
): DraftProgramItem[] {
  const existingById = new Map(existingDrafts.map((item) => [item.templateId, item]));
  const keptCustom = existingDrafts.filter((item) => item.templateId.startsWith('custom-'));

  const slotPresets: ReadonlyArray<{
    suffix: string;
    startTime: string;
    endTime: string;
    kind: SessionKind;
    level: ScheduleEvent['level'];
    capacity: number;
    extraPrice: number;
    titleLabel: (d: string) => string;
    dayOffset: number;
  }> = [
    {
      suffix: 'decouverte',
      startTime: '10:00',
      endTime: '11:00',
      kind: 'cours',
      level: 'Débutant',
      capacity: 15,
      extraPrice: 800,
      titleLabel: (d) => `${d} — Découverte`,
      dayOffset: 1,
    },
    {
      suffix: 'groupe',
      startTime: '18:00',
      endTime: '19:15',
      kind: 'cours',
      level: 'Tous niveaux',
      capacity: 20,
      extraPrice: 1000,
      titleLabel: (d) => `${d} — Séance du soir`,
      dayOffset: 2,
    },
  ];

  const generated: DraftProgramItem[] = [];
  const activeList = disciplines.slice(0, 6);
  activeList.forEach((discipline, idx) => {
    const meta = getDisciplineCardMeta(discipline);
    const preset = slotPresets[idx % slotPresets.length];
    const templateId = `tpl-${discipline.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${preset.suffix}`;
    const prev = existingById.get(templateId);
    if (prev) {
      generated.push(prev);
    } else {
      generated.push({
        templateId,
        selected: false,
        title: preset.titleLabel(discipline),
        discipline,
        kind: preset.kind,
        room: meta.defaultRoom,
        coach: 'Équipe du club',
        startTime: preset.startTime,
        endTime: preset.endTime,
        capacity: preset.capacity,
        extraPrice: preset.extraPrice,
        level: preset.level,
        dayOffset: preset.dayOffset + (idx % 3),
      });
    }
  });

  // Always offer one open-access session if at least 1 discipline exists
  if (activeList.length > 0) {
    const first = activeList[0];
    const meta = getDisciplineCardMeta(first);
    const openId = `tpl-acces-libre-${first.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
    const prevOpen = existingById.get(openId);
    generated.push(
      prevOpen || {
        templateId: openId,
        selected: false,
        title: `Accès libre — ${first}`,
        discipline: first,
        kind: 'libre',
        room: meta.defaultRoom,
        coach: 'Équipe du club',
        startTime: '14:00',
        endTime: '16:00',
        capacity: 30,
        extraPrice: 600,
        level: 'Tous niveaux',
        dayOffset: 3,
      }
    );
  }

  return [...generated, ...keptCustom];
}

export function validateClubWizardStep(
  step: ClubWizardStepId,
  draft: Pick<ClubWizardDraft, 'name' | 'city' | 'disciplines' | 'openingHours'>
): { ok: boolean; error?: string } {
  if (step === 'identity') {
    if (!draft.name.trim()) {
      return { ok: false, error: 'Donnez un nom à votre club pour continuer.' };
    }
    if (!draft.city.trim()) {
      return { ok: false, error: 'Choisissez une ville ou un quartier.' };
    }
    return { ok: true };
  }
  if (step === 'disciplines') {
    if (!draft.disciplines || draft.disciplines.length === 0) {
      return { ok: false, error: 'Sélectionnez au moins une discipline sportive.' };
    }
    return { ok: true };
  }
  if (step === 'location') {
    if (!draft.openingHours.trim()) {
      return { ok: false, error: 'Indiquez vos horaires d’ouverture.' };
    }
    return { ok: true };
  }
  return { ok: true };
}

export function addDaysToIso(baseIso: string, days: number): string {
  const [y, m, d] = baseIso.split('-').map(Number);
  const dt = new Date(Date.UTC(y || 2026, (m || 1) - 1, d || 1));
  dt.setUTCDate(dt.getUTCDate() + Math.max(0, Math.round(days)));
  const yy = dt.getUTCFullYear();
  const mm = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(dt.getUTCDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

export function buildScheduleEventsFromDraft(
  programs: ReadonlyArray<DraftProgramItem>,
  clubId: string,
  baseIsoDate: string,
  fallbackCoach = 'Équipe du club'
): Array<Omit<ScheduleEvent, 'id' | 'registeredMemberIds'>> {
  return programs
    .filter((p) => p.selected && p.title.trim() && p.discipline.trim())
    .map((p) => ({
      title: p.title.trim(),
      clubId,
      discipline: p.discipline.trim(),
      kind: p.kind,
      coach: p.coach.trim() || fallbackCoach,
      room: p.room.trim() || 'Salle principale',
      date: addDaysToIso(baseIsoDate, p.dayOffset),
      startTime: p.startTime || '18:00',
      endTime: p.endTime || '19:00',
      capacity: Math.max(4, Number(p.capacity) || 15),
      extraPrice: Math.max(0, Number(p.extraPrice) || 0),
      level: p.level || 'Tous niveaux',
    }));
}

export function getClubCompletion(
  club: Club,
  events: ReadonlyArray<Pick<ScheduleEvent, 'clubId'>> = []
): ClubCompletionSummary {
  const clubEventsCount = events.filter((e) => e.clubId === club.id).length;
  const hasIdentity = Boolean(
    club.name.trim() &&
      club.city.trim() &&
      club.phone.trim() &&
      club.phone.trim() !== '+213 21 00 00 00'
  );
  const hasDisciplines = Boolean(club.disciplines && club.disciplines.length > 0);
  const hasPrograms = clubEventsCount > 0;
  const hasLocation = Boolean(
    hasCustomCoords(club) &&
      club.address.trim() &&
      club.address.trim().toLowerCase() !== 'adresse principale'
  );
  const hasMedia = Boolean(club.logoUrl || (club.galleryUrls && club.galleryUrls.length > 0));

  const steps: ClubCompletionStep[] = [
    {
      id: 'identity',
      label: 'Identité & contact',
      done: hasIdentity,
      detail: hasIdentity ? club.city : 'Ajoutez téléphone et nom du club',
    },
    {
      id: 'disciplines',
      label: 'Disciplines',
      done: hasDisciplines,
      detail: hasDisciplines
        ? `${club.disciplines.length} sport${club.disciplines.length > 1 ? 's' : ''}`
        : 'Choisissez au moins 1 sport',
    },
    {
      id: 'programs',
      label: 'Programmes',
      done: hasPrograms,
      detail: hasPrograms
        ? `${clubEventsCount} séance${clubEventsCount > 1 ? 's' : ''}`
        : 'Ajoutez vos 1ers créneaux',
    },
    {
      id: 'location',
      label: 'Horaires & carte',
      done: hasLocation,
      detail: hasLocation ? club.openingHours : 'Placez le repère exact',
    },
    {
      id: 'preview',
      label: 'Photos & logo',
      done: hasMedia,
      detail: hasMedia ? 'Visuels personnalisés' : 'Importez logo ou photos',
    },
  ];

  const doneCount = steps.filter((s) => s.done).length;
  const totalCount = steps.length;
  return {
    doneCount,
    totalCount,
    percent: Math.round((doneCount / totalCount) * 100),
    isComplete: doneCount === totalCount,
    steps,
  };
}
