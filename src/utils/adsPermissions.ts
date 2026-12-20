import type { AppRole } from '../types/pulseclub';

/**
 * All authenticated workspace roles allowed to create advertising campaigns.
 * Excludes 'client' (adhérent) and unauthenticated visitors.
 */
export const AD_CREATOR_ROLES: ReadonlyArray<AppRole> = ['admin', 'club', 'coach', 'extra'];

export function canRoleCreateAds(role?: AppRole | 'visitor' | null): boolean {
  if (!role) return false;
  return AD_CREATOR_ROLES.includes(role as AppRole);
}

export const AD_FORBIDDEN_REASON =
  'Création de publicité refusée : seuls les rôles Admin, Club, Coach et Extra peuvent créer une annonce.';
