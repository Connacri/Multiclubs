import type {
  AppRole,
  FeatureVisibilityConfig,
  FeatureVisibilityRole,
} from '../types/pulseclub';

export interface FeatureToggleDefinition {
  id: string;
  label: string;
  description: string;
  category: 'Pilotage & Accueil' | 'Planning & Communauté' | 'Boutique & Finance' | 'Outils & Aide';
  /** Cannot be locked out to avoid trapping users outside profile/governance essentials. */
  protected?: boolean;
}

export const VISIBILITY_ROLES: ReadonlyArray<{
  id: FeatureVisibilityRole;
  label: string;
  shortLabel: string;
  subtitle: string;
}> = [
  {
    id: 'club',
    label: 'Rôle Club',
    shortLabel: 'Club',
    subtitle: 'Onglets et modules visibles dans l’espace gérant de club',
  },
  {
    id: 'coach',
    label: 'Rôle Coach',
    shortLabel: 'Coach',
    subtitle: 'Onglets et modules visibles dans l’espace coach',
  },
  {
    id: 'client',
    label: 'Rôle Adhérent',
    shortLabel: 'Adhérent',
    subtitle: 'Hubs et sections visibles dans le portail adhérent / client',
  },
  {
    id: 'visiteur',
    label: 'Rôle Visiteur',
    shortLabel: 'Visiteur',
    subtitle: 'Onglets de l’espace visiteur public et connecté',
  },
  {
    id: 'admin',
    label: 'Admin délégué',
    shortLabel: 'Admin dél.',
    subtitle: 'Modules visibles pour les admins délégués (le Fondateur conserve toujours tout accès)',
  },
];

const CLUB_FEATURES: FeatureToggleDefinition[] = [
  { id: 'organizer', label: 'Horaires du club', description: 'Création et gestion des créneaux', category: 'Pilotage & Accueil' },
  { id: 'coach_hub', label: 'Recrutement & Stages', description: 'Recrutement coachs et masterclasses', category: 'Outils & Aide' },
  { id: 'kiosk', label: 'Mode Kiosque', description: 'Check-in QR plein écran', category: 'Pilotage & Accueil' },
  { id: 'cash_register', label: 'Caisse & Z du jour', description: 'Encaissements espèces et clôture', category: 'Boutique & Finance' },
  { id: 'enrollments', label: 'Inscriptions & Assur.', description: 'Dossiers d’inscription et assurances', category: 'Pilotage & Accueil' },
  { id: 'members', label: 'Adhérents', description: 'Liste et fiches adhérents', category: 'Pilotage & Accueil' },
  { id: 'clubs', label: 'Mon club & Carte', description: 'Infos du club et localisation', category: 'Pilotage & Accueil' },
  { id: 'groups', label: 'Groupes & Cercles', description: 'Communautés thématiques', category: 'Planning & Communauté' },
  { id: 'badges', label: 'Badges & Niveaux', description: 'Gamification et classements', category: 'Planning & Communauté' },
  { id: 'tournaments', label: 'Tournois & Brackets', description: 'Tournois et tableaux', category: 'Planning & Communauté' },
  { id: 'challenges', label: 'Défis inter-clubs', description: 'Challenges communautaires', category: 'Planning & Communauté' },
  { id: 'training', label: 'Carnet entraînement', description: 'Plans et exercices', category: 'Planning & Communauté' },
  { id: 'holidays', label: 'Jours fériés DZ', description: 'Calendrier des jours fériés', category: 'Planning & Communauté' },
  { id: 'ads', label: 'Publicités & Ads', description: 'Campagnes et offres sponsorisées', category: 'Boutique & Finance' },
  { id: 'extras', label: 'Extras & Séances', description: 'Pass et séances à l’unité', category: 'Boutique & Finance' },
  { id: 'catalog', label: 'Catalogue', description: 'Boutique et équipements', category: 'Boutique & Finance' },
  { id: 'prints', label: 'Listes imprimables', description: 'Exports et impressions PDF', category: 'Outils & Aide' },
  { id: 'tracking', label: 'Présences & Perf.', description: 'Suivi assiduité et performances', category: 'Outils & Aide' },
  { id: 'feedback', label: 'Feedbacks & Avis', description: 'Retours utilisateurs', category: 'Outils & Aide' },
  { id: 'notifications', label: 'Notifications', description: 'Alertes et messages', category: 'Outils & Aide', protected: true },
  { id: 'tutorial', label: 'Tutoriel complet', description: 'Guide d’utilisation', category: 'Outils & Aide' },
  { id: 'profile', label: 'Profil & Rôles', description: 'Gestion du compte et des demandes', category: 'Outils & Aide', protected: true },
  { id: 'about', label: 'À propos & Contact', description: 'Informations et support', category: 'Outils & Aide' },
];

const COACH_FEATURES: FeatureToggleDefinition[] = [
  { id: 'organizer', label: 'Mes horaires', description: 'Créneaux et séances du coach', category: 'Pilotage & Accueil' },
  { id: 'clubs', label: 'Carte & Clubs', description: 'Localisation coach et carte interactive', category: 'Pilotage & Accueil' },
  { id: 'coach_hub', label: 'Intégrer club & Stages', description: 'Candidatures et masterclasses', category: 'Outils & Aide' },
  { id: 'training', label: 'Carnet entraînement', description: 'Programmes et séances', category: 'Planning & Communauté' },
  { id: 'challenges', label: 'Défis inter-clubs', description: 'Challenges communautaires', category: 'Planning & Communauté' },
  { id: 'groups', label: 'Groupes & Cercles', description: 'Communautés sportives', category: 'Planning & Communauté' },
  { id: 'badges', label: 'Badges & Niveaux', description: 'Progression et récompenses', category: 'Planning & Communauté' },
  { id: 'tournaments', label: 'Tournois & Brackets', description: 'Compétitions et tableaux', category: 'Planning & Communauté' },
  { id: 'holidays', label: 'Jours fériés DZ', description: 'Calendrier férié', category: 'Planning & Communauté' },
  { id: 'catalog', label: 'Catalogue', description: 'Produits et réservations', category: 'Boutique & Finance' },
  { id: 'ads', label: 'Publicités & Ads', description: 'Offres et annonces', category: 'Boutique & Finance' },
  { id: 'prints', label: 'Listes imprimables', description: 'Feuilles d’appel et exports', category: 'Outils & Aide' },
  { id: 'tracking', label: 'Présences & Perf.', description: 'Suivi élèves', category: 'Outils & Aide' },
  { id: 'feedback', label: 'Feedbacks & Avis', description: 'Retours et suggestions', category: 'Outils & Aide' },
  { id: 'notifications', label: 'Notifications', description: 'Alertes et messages', category: 'Outils & Aide', protected: true },
  { id: 'tutorial', label: 'Tutoriel complet', description: 'Guide d’utilisation', category: 'Outils & Aide' },
  { id: 'profile', label: 'Profil & Rôles', description: 'Gestion du compte', category: 'Outils & Aide', protected: true },
  { id: 'about', label: 'À propos & Contact', description: 'Informations et support', category: 'Outils & Aide' },
];

const CLIENT_FEATURES: FeatureToggleDefinition[] = [
  { id: 'home', label: 'Accueil', description: 'Tableau d’accueil adhérent', category: 'Pilotage & Accueil', protected: true },
  { id: 'schedule', label: 'Planning', description: 'Séances et réservations', category: 'Planning & Communauté' },
  { id: 'clubs_map', label: 'Carte Clubs', description: 'Annuaire et carte des clubs', category: 'Pilotage & Accueil' },
  { id: 'tournaments', label: 'Tournois', description: 'Compétitions ouvertes', category: 'Planning & Communauté' },
  { id: 'challenges', label: 'Défis', description: 'Challenges et classements', category: 'Planning & Communauté' },
  { id: 'catalog', label: 'Catalogue', description: 'Boutique et commandes', category: 'Boutique & Finance' },
  { id: 'groups', label: 'Groupes', description: 'Groupes et cercles', category: 'Planning & Communauté' },
  { id: 'innovation', label: 'Labo Innovation', description: 'Modules expérimentaux', category: 'Planning & Communauté' },
  { id: 'badges', label: 'Badges', description: 'Niveaux et distinctions', category: 'Planning & Communauté' },
  { id: 'ads', label: 'Annonces', description: 'Offres partenaires', category: 'Boutique & Finance' },
  { id: 'feedback', label: 'Avis', description: 'Feedbacks et votes', category: 'Outils & Aide' },
  { id: 'card', label: 'Ma Carte', description: 'Carte membre et QR', category: 'Pilotage & Accueil' },
  { id: 'training', label: 'Carnet', description: 'Suivi entraînement', category: 'Planning & Communauté' },
  { id: 'progress', label: 'Suivi', description: 'Performances et assiduité', category: 'Outils & Aide' },
  { id: 'enrollment', label: 'Dossier', description: 'Inscription et pièces', category: 'Pilotage & Accueil' },
  { id: 'public_preview', label: 'Vue publique', description: 'Aperçu profil public', category: 'Outils & Aide' },
  { id: 'notifications', label: 'Alertes', description: 'Centre de notifications', category: 'Outils & Aide', protected: true },
  { id: 'profile', label: 'Profil', description: 'Gestion du compte', category: 'Outils & Aide', protected: true },
  { id: 'tutorial', label: 'Aide & Tuto', description: 'Guide d’utilisation', category: 'Outils & Aide' },
  { id: 'about', label: 'Forslog & Contact', description: 'À propos et contact', category: 'Outils & Aide' },
];

const VISITOR_FEATURES: FeatureToggleDefinition[] = [
  { id: 'home', label: 'Accueil public', description: 'Vitrine d’accueil visiteur', category: 'Pilotage & Accueil', protected: true },
  { id: 'clubs', label: 'Clubs & Carte', description: 'Annuaire public et carte', category: 'Pilotage & Accueil' },
  { id: 'schedule', label: 'Planning public', description: 'Séances ouvertes au public', category: 'Planning & Communauté' },
  { id: 'tournaments', label: 'Tournois', description: 'Compétitions publiques', category: 'Planning & Communauté' },
  { id: 'catalog', label: 'Catalogue', description: 'Vitrine catalogue', category: 'Boutique & Finance' },
  { id: 'ads', label: 'Publicités & Offres', description: 'Annonces et offres actives', category: 'Boutique & Finance' },
  { id: 'feedback', label: 'Votes & Feedbacks', description: 'Avis et votes communautaires', category: 'Outils & Aide' },
  { id: 'notifications', label: 'Notifications', description: 'Messages et alertes', category: 'Outils & Aide', protected: true },
  { id: 'tutorial', label: 'Tutoriel complet', description: 'Guide visiteur', category: 'Outils & Aide' },
  { id: 'profile', label: 'Mon profil & Statut', description: 'Compte et demande de rôle', category: 'Outils & Aide', protected: true },
  { id: 'about', label: 'À propos & Contact', description: 'Informations et contact', category: 'Outils & Aide' },
];

const ADMIN_DELEGATED_FEATURES: FeatureToggleDefinition[] = [
  { id: 'dashboard', label: 'Tableau de bord', description: 'Vue synthétique multi-clubs', category: 'Pilotage & Accueil', protected: true },
  { id: 'governance', label: 'Gouvernance & Alertes', description: 'Modération déléguée', category: 'Pilotage & Accueil' },
  { id: 'organizer', label: 'Horaires & Coachs', description: 'Gestion globale des créneaux', category: 'Pilotage & Accueil' },
  { id: 'enrollments', label: 'Inscriptions & Assur.', description: 'Validation des dossiers', category: 'Pilotage & Accueil' },
  { id: 'members', label: 'Adhérents', description: 'Base adhérents', category: 'Pilotage & Accueil' },
  { id: 'clubs', label: 'Clubs & Salles', description: 'Annuaire des clubs', category: 'Pilotage & Accueil' },
  { id: 'map_discovery', label: 'Découverte OSM', description: 'Exploration carte OSM', category: 'Pilotage & Accueil' },
  { id: 'kiosk', label: 'Mode Kiosque', description: 'Check-in QR', category: 'Pilotage & Accueil' },
  { id: 'schedule', label: 'Planning & Tournois', description: 'Agenda global', category: 'Planning & Communauté' },
  { id: 'tournaments', label: 'Tournois & Brackets', description: 'Gestion tournois', category: 'Planning & Communauté' },
  { id: 'groups', label: 'Groupes & Cercles', description: 'Modération groupes', category: 'Planning & Communauté' },
  { id: 'badges', label: 'Badges & Niveaux', description: 'Classements globaux', category: 'Planning & Communauté' },
  { id: 'training', label: 'Carnet entraînement', description: 'Programmes sportifs', category: 'Planning & Communauté' },
  { id: 'challenges', label: 'Défis inter-clubs', description: 'Challenges', category: 'Planning & Communauté' },
  { id: 'innovation', label: 'Labo Innovation', description: 'Modules expérimentaux', category: 'Planning & Communauté' },
  { id: 'holidays', label: 'Jours fériés DZ', description: 'Calendrier férié', category: 'Planning & Communauté' },
  { id: 'payments', label: 'Paiements & Cartes', description: 'Transactions et cartes', category: 'Boutique & Finance' },
  { id: 'cash_register', label: 'Caisse & Z du jour', description: 'Clôtures de caisse', category: 'Boutique & Finance' },
  { id: 'catalog', label: 'Catalogue', description: 'Boutique globale', category: 'Boutique & Finance' },
  { id: 'extras', label: 'Extras & Séances', description: 'Pass unitaires', category: 'Boutique & Finance' },
  { id: 'ads', label: 'Publicités & Ads', description: 'Campagnes publicitaires', category: 'Boutique & Finance' },
  { id: 'coach_hub', label: 'Coachs & Stages', description: 'Validation coachs et stages', category: 'Outils & Aide' },
  { id: 'tracking', label: 'Présences & Perf.', description: 'Statistiques assiduité', category: 'Outils & Aide' },
  { id: 'prints', label: 'Listes imprimables', description: 'Exports imprimables', category: 'Outils & Aide' },
  { id: 'feedback', label: 'Feedbacks & Avis', description: 'Support et retours', category: 'Outils & Aide' },
  { id: 'notifications', label: 'Notifications', description: 'Alertes admin', category: 'Outils & Aide', protected: true },
  { id: 'tutorial', label: 'Tutoriel complet', description: 'Guide d’administration', category: 'Outils & Aide' },
  { id: 'profile', label: 'Profil & Admins', description: 'Compte admin', category: 'Outils & Aide', protected: true },
  { id: 'settings', label: 'Paramètres & Offline', description: 'Réglages globaux', category: 'Outils & Aide' },
  { id: 'about', label: 'À propos & Contact', description: 'Informations', category: 'Outils & Aide' },
];

export const FEATURE_CATALOG_BY_ROLE: Record<FeatureVisibilityRole, FeatureToggleDefinition[]> = {
  club: CLUB_FEATURES,
  coach: COACH_FEATURES,
  client: CLIENT_FEATURES,
  visiteur: VISITOR_FEATURES,
  admin: ADMIN_DELEGATED_FEATURES,
};

const VALID_IDS_BY_ROLE: Record<FeatureVisibilityRole, Set<string>> = {
  club: new Set(CLUB_FEATURES.map((f) => f.id)),
  coach: new Set(COACH_FEATURES.map((f) => f.id)),
  client: new Set(CLIENT_FEATURES.map((f) => f.id)),
  visiteur: new Set(VISITOR_FEATURES.map((f) => f.id)),
  admin: new Set(ADMIN_DELEGATED_FEATURES.map((f) => f.id)),
};

const PROTECTED_IDS_BY_ROLE: Record<FeatureVisibilityRole, Set<string>> = {
  club: new Set(CLUB_FEATURES.filter((f) => f.protected).map((f) => f.id)),
  coach: new Set(COACH_FEATURES.filter((f) => f.protected).map((f) => f.id)),
  client: new Set(CLIENT_FEATURES.filter((f) => f.protected).map((f) => f.id)),
  visiteur: new Set(VISITOR_FEATURES.filter((f) => f.protected).map((f) => f.id)),
  admin: new Set(ADMIN_DELEGATED_FEATURES.filter((f) => f.protected).map((f) => f.id)),
};

export function createEmptyFeatureVisibility(): FeatureVisibilityConfig {
  return { hiddenByRole: {} };
}

export function normalizeRoleForVisibility(role: AppRole): FeatureVisibilityRole {
  if (role === 'extra') return 'visiteur';
  return role;
}

/**
 * Cleans arbitrary local/cloud payloads, keeping only known non-protected IDs (bounded).
 */
export function sanitizeFeatureVisibility(
  raw: unknown
): FeatureVisibilityConfig {
  if (!raw || typeof raw !== 'object') return createEmptyFeatureVisibility();
  const obj = raw as {
    hiddenByRole?: Record<string, unknown>;
    updatedAt?: unknown;
    updatedBy?: unknown;
  };
  const srcMap =
    obj.hiddenByRole && typeof obj.hiddenByRole === 'object' ? obj.hiddenByRole : {};
  const hiddenByRole: Partial<Record<FeatureVisibilityRole, string[]>> = {};

  (Object.keys(FEATURE_CATALOG_BY_ROLE) as FeatureVisibilityRole[]).forEach((role) => {
    const rawList = srcMap[role];
    if (!Array.isArray(rawList)) return;
    const valid = VALID_IDS_BY_ROLE[role];
    const protectedSet = PROTECTED_IDS_BY_ROLE[role];
    const unique = Array.from(
      new Set(
        rawList
          .filter((item): item is string => typeof item === 'string')
          .map((item) => item.trim())
          .filter((id) => valid.has(id) && !protectedSet.has(id))
      )
    ).slice(0, 60);
    if (unique.length > 0) {
      hiddenByRole[role] = unique;
    }
  });

  return {
    hiddenByRole,
    updatedAt: typeof obj.updatedAt === 'string' ? obj.updatedAt.slice(0, 40) : undefined,
    updatedBy: typeof obj.updatedBy === 'string' ? obj.updatedBy.slice(0, 200) : undefined,
  };
}

/**
 * Single source of truth for whether a tab/feature is visible to a role.
 * The primary Founder always retains full access to every view.
 */
export function isFeatureVisibleForRole(
  config: FeatureVisibilityConfig | undefined | null,
  role: AppRole,
  featureId: string,
  options?: { isPrimaryAdmin?: boolean }
): boolean {
  if (options?.isPrimaryAdmin) return true;
  if (!config?.hiddenByRole) return true;
  const key = normalizeRoleForVisibility(role);
  if (PROTECTED_IDS_BY_ROLE[key].has(featureId)) return true;
  const hidden = config.hiddenByRole[key];
  if (!Array.isArray(hidden) || hidden.length === 0) return true;
  return !hidden.includes(featureId);
}

export function toggleFeatureForRole(
  config: FeatureVisibilityConfig | undefined | null,
  role: FeatureVisibilityRole,
  featureId: string,
  visible: boolean,
  meta?: { updatedAt?: string; updatedBy?: string }
): FeatureVisibilityConfig {
  const clean = sanitizeFeatureVisibility(config);
  if (!VALID_IDS_BY_ROLE[role].has(featureId)) return clean;
  if (PROTECTED_IDS_BY_ROLE[role].has(featureId)) return clean;

  const current = new Set(clean.hiddenByRole[role] || []);
  if (visible) {
    current.delete(featureId);
  } else {
    current.add(featureId);
  }
  const nextByRole: Partial<Record<FeatureVisibilityRole, string[]>> = {
    ...clean.hiddenByRole,
  };
  if (current.size > 0) {
    nextByRole[role] = Array.from(current);
  } else {
    delete nextByRole[role];
  }
  return {
    hiddenByRole: nextByRole,
    updatedAt: meta?.updatedAt || new Date().toISOString(),
    updatedBy: meta?.updatedBy || clean.updatedBy,
  };
}

export function setAllFeaturesForRole(
  config: FeatureVisibilityConfig | undefined | null,
  role: FeatureVisibilityRole,
  visible: boolean,
  meta?: { updatedAt?: string; updatedBy?: string }
): FeatureVisibilityConfig {
  const clean = sanitizeFeatureVisibility(config);
  const nextByRole: Partial<Record<FeatureVisibilityRole, string[]>> = {
    ...clean.hiddenByRole,
  };
  if (visible) {
    delete nextByRole[role];
  } else {
    const hideable = FEATURE_CATALOG_BY_ROLE[role]
      .filter((f) => !f.protected)
      .map((f) => f.id);
    if (hideable.length > 0) {
      nextByRole[role] = hideable;
    } else {
      delete nextByRole[role];
    }
  }
  return {
    hiddenByRole: nextByRole,
    updatedAt: meta?.updatedAt || new Date().toISOString(),
    updatedBy: meta?.updatedBy || clean.updatedBy,
  };
}

export function countHiddenFeaturesForRole(
  config: FeatureVisibilityConfig | undefined | null,
  role: FeatureVisibilityRole
): number {
  const clean = sanitizeFeatureVisibility(config);
  return clean.hiddenByRole[role]?.length || 0;
}

export function countTotalHiddenFeatures(
  config: FeatureVisibilityConfig | undefined | null
): number {
  const clean = sanitizeFeatureVisibility(config);
  return (Object.keys(FEATURE_CATALOG_BY_ROLE) as FeatureVisibilityRole[]).reduce(
    (sum, role) => sum + (clean.hiddenByRole[role]?.length || 0),
    0
  );
}
