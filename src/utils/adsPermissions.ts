import type { AppRole } from '../types/pulseclub';

/**
 * All authenticated workspace roles can subscribe to an ad offer and create campaigns.
 * Unauthenticated visitors must sign in first. Legacy 'extra' stays accepted for old records.
 */
export const AD_CREATOR_ROLES: ReadonlyArray<AppRole> = [
  'admin',
  'club',
  'coach',
  'client',
  'visiteur',
];

export function canRoleCreateAds(role?: AppRole | 'visitor' | null): boolean {
  if (!role || role === 'visitor') return false;
  return role === 'extra' || AD_CREATOR_ROLES.includes(role as AppRole);
}

export const AD_FORBIDDEN_REASON =
  'Création de publicité réservée aux utilisateurs connectés. Veuillez vous connecter pour annoncer.';
