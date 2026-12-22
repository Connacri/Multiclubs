export type ProfileAppearanceId =
  | 'top_fade'
  | 'split_blur'
  | 'framed_card'
  | 'glass_immersive';

export type CardAppearanceId =
  | 'editorial_hatch'
  | 'liquid_wave'
  | 'glass_soft'
  | 'minimal_flat';

export type AdAppearanceId =
  | 'ticket_split'
  | 'glass_overlay'
  | 'bold_orange'
  | 'framed_media';

export interface AppearancePreferences {
  profileStyle: ProfileAppearanceId;
  cardStyle: CardAppearanceId;
  adStyle: AdAppearanceId;
  animatedBg: boolean;
  /** Optional per-club display style overrides keyed by clubId */
  clubStyles: Record<string, ProfileAppearanceId>;
  /** Optional per-ad display style overrides keyed by adId */
  adStyles: Record<string, AdAppearanceId>;
}

export interface AppearancePresetMeta<T extends string> {
  id: T;
  label: string;
  shortLabel: string;
  description: string;
}

export const PROFILE_APPEARANCE_PRESETS: readonly AppearancePresetMeta<ProfileAppearanceId>[] = [
  {
    id: 'top_fade',
    label: 'Bannière dégradée (Haut)',
    shortLabel: 'Haut fondu',
    description: 'Image panoramique en haut qui se fond vers les infos, avatar superposé et bouton pilule.',
  },
  {
    id: 'split_blur',
    label: 'Split éditorial (Droite)',
    shortLabel: 'Split droite',
    description: 'Infos nettes à gauche qui se fondent dans la photo plein format à droite.',
  },
  {
    id: 'framed_card',
    label: 'Portrait encadré',
    shortLabel: 'Encadré',
    description: 'Photo aux coins arrondis au-dessus d’un socle uni avec indicateurs alignés.',
  },
  {
    id: 'glass_immersive',
    label: 'Verre immersif',
    shortLabel: 'Verre flou',
    description: 'Photo plein cadre avec dégradé dépoli en bas et bouton d’action contrasté.',
  },
];

export const CARD_APPEARANCE_PRESETS: readonly AppearancePresetMeta<CardAppearanceId>[] = [
  {
    id: 'editorial_hatch',
    label: 'Graphique hachuré',
    shortLabel: 'Hachuré',
    description: 'Motifs diagonaux fins, courbes orange nettes et contrastes Space Cadet.',
  },
  {
    id: 'liquid_wave',
    label: 'Ondes animées',
    shortLabel: 'Ondes',
    description: 'Fonds liquides en mouvement doux reflétant la progression en temps réel.',
  },
  {
    id: 'glass_soft',
    label: 'Verre & Halo',
    shortLabel: 'Halo doux',
    description: 'Surfaces translucides dépolies avec halos ambre et indigo subtils.',
  },
  {
    id: 'minimal_flat',
    label: 'Épuré plat',
    shortLabel: 'Épuré',
    description: 'Cartes sobres sans motif animé pour une lecture rapide et zen.',
  },
];

export const AD_APPEARANCE_PRESETS: readonly AppearancePresetMeta<AdAppearanceId>[] = [
  {
    id: 'ticket_split',
    label: 'Billet éditorial',
    shortLabel: 'Billet',
    description: 'Mise en page scindée avec date/repère à gauche, orbe lumineux et bouton épuré.',
  },
  {
    id: 'glass_overlay',
    label: 'Verre immersif',
    shortLabel: 'Immersif',
    description: 'Visuel plein écran avec voile dépoli et appel à l’action haute visibilité.',
  },
  {
    id: 'bold_orange',
    label: 'Accent Orange',
    shortLabel: 'Orange',
    description: 'Carte énergique à gradient Orange & Gargoyle Gas pour capter l’attention.',
  },
  {
    id: 'framed_media',
    label: 'Cadre média',
    shortLabel: 'Cadre',
    description: 'Présentation classique équilibrée avec vignette média arrondie et fiche claire.',
  },
];

export const DEFAULT_APPEARANCE_PREFERENCES: AppearancePreferences = {
  profileStyle: 'top_fade',
  cardStyle: 'editorial_hatch',
  adStyle: 'ticket_split',
  animatedBg: true,
  clubStyles: {},
  adStyles: {},
};

export const APPEARANCE_STORAGE_KEY = 'pulseclub_appearance_v1';

const PROFILE_IDS = new Set<string>(PROFILE_APPEARANCE_PRESETS.map((p) => p.id));
const CARD_IDS = new Set<string>(CARD_APPEARANCE_PRESETS.map((p) => p.id));
const AD_IDS = new Set<string>(AD_APPEARANCE_PRESETS.map((p) => p.id));

export function isValidProfileAppearance(value: unknown): value is ProfileAppearanceId {
  return typeof value === 'string' && PROFILE_IDS.has(value);
}

export function isValidCardAppearance(value: unknown): value is CardAppearanceId {
  return typeof value === 'string' && CARD_IDS.has(value);
}

export function isValidAdAppearance(value: unknown): value is AdAppearanceId {
  return typeof value === 'string' && AD_IDS.has(value);
}

export function normalizeAppearancePreferences(raw: unknown): AppearancePreferences {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_APPEARANCE_PREFERENCES, clubStyles: {}, adStyles: {} };
  }
  const obj = raw as Record<string, unknown>;
  const clubStyles: Record<string, ProfileAppearanceId> = {};
  if (obj.clubStyles && typeof obj.clubStyles === 'object') {
    for (const [k, v] of Object.entries(obj.clubStyles as Record<string, unknown>)) {
      if (k && isValidProfileAppearance(v)) clubStyles[k] = v;
    }
  }
  const adStyles: Record<string, AdAppearanceId> = {};
  if (obj.adStyles && typeof obj.adStyles === 'object') {
    for (const [k, v] of Object.entries(obj.adStyles as Record<string, unknown>)) {
      if (k && isValidAdAppearance(v)) adStyles[k] = v;
    }
  }
  return {
    profileStyle: isValidProfileAppearance(obj.profileStyle)
      ? obj.profileStyle
      : DEFAULT_APPEARANCE_PREFERENCES.profileStyle,
    cardStyle: isValidCardAppearance(obj.cardStyle)
      ? obj.cardStyle
      : DEFAULT_APPEARANCE_PREFERENCES.cardStyle,
    adStyle: isValidAdAppearance(obj.adStyle)
      ? obj.adStyle
      : DEFAULT_APPEARANCE_PREFERENCES.adStyle,
    animatedBg: typeof obj.animatedBg === 'boolean' ? obj.animatedBg : true,
    clubStyles,
    adStyles,
  };
}

export function loadAppearancePreferences(): AppearancePreferences {
  if (typeof window === 'undefined') {
    return { ...DEFAULT_APPEARANCE_PREFERENCES, clubStyles: {}, adStyles: {} };
  }
  try {
    const raw = window.localStorage.getItem(APPEARANCE_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_APPEARANCE_PREFERENCES, clubStyles: {}, adStyles: {} };
    return normalizeAppearancePreferences(JSON.parse(raw));
  } catch {
    return { ...DEFAULT_APPEARANCE_PREFERENCES, clubStyles: {}, adStyles: {} };
  }
}

export function saveAppearancePreferences(prefs: AppearancePreferences): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(APPEARANCE_STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // ignore storage quota errors
  }
}
