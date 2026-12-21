import type { AdminView, AppRole } from '../types/pulseclub';

/**
 * Publicly selectable roles across switchers, signup, and profile preferences.
 * The 'admin' role is intentionally excluded (hidden and auto-detected via Firebase).
 */
export const SELECTABLE_ROLES: ReadonlyArray<AppRole> = [
  'visiteur',
  'client',
  'coach',
  'club',
  'extra',
];

export type WorkspaceView = AdminView | 'organizer';

export const ROLE_DEFAULT_VIEW: Record<Exclude<AppRole, 'client'>, WorkspaceView> = {
  admin: 'dashboard',
  club: 'organizer',
  coach: 'organizer',
  extra: 'ads',
  visiteur: 'schedule',
};

export const ROLE_ALLOWED_WORKSPACE_VIEWS: Record<
  Exclude<AppRole, 'client'>,
  ReadonlyArray<WorkspaceView>
> = {
  admin: [
    'dashboard',
    'organizer',
    'kiosk',
    'members',
    'enrollments',
    'clubs',
    'map_discovery',
    'payments',
    'cash_register',
    'catalog',
    'extras',
    'ads',
    'schedule',
    'tournaments',
    'groups',
    'tracking',
    'training',
    'challenges',
    'badges',
    'holidays',
    'prints',
    'feedback',
    'notifications',
    'innovation',
    'coach_hub',
    'public_preview',
    'profile',
    'governance',
    'founder_data',
    'settings',
    'tutorial',
    'about',
  ],
  club: [
    'organizer',
    'kiosk',
    'members',
    'enrollments',
    'clubs',
    'cash_register',
    'catalog',
    'extras',
    'ads',
    'tournaments',
    'groups',
    'tracking',
    'training',
    'challenges',
    'badges',
    'holidays',
    'prints',
    'feedback',
    'notifications',
    'coach_hub',
    'public_preview',
    'profile',
    'tutorial',
    'about',
  ],
  coach: [
    'organizer',
    'training',
    'tracking',
    'prints',
    'groups',
    'tournaments',
    'challenges',
    'badges',
    'holidays',
    'ads',
    'catalog',
    'feedback',
    'notifications',
    'coach_hub',
    'public_preview',
    'profile',
    'tutorial',
    'about',
  ],
  extra: [
    'ads',
    'extras',
    'schedule',
    'catalog',
    'groups',
    'tournaments',
    'challenges',
    'badges',
    'feedback',
    'notifications',
    'public_preview',
    'profile',
    'tutorial',
    'about',
  ],
  visiteur: [
    'schedule',
    'catalog',
    'tournaments',
    'ads',
    'feedback',
    'public_preview',
    'tutorial',
    'about',
    'profile',
    'notifications',
  ],
};

export function normalizeEmail(email?: string | null): string {
  return (email || '').trim().toLowerCase();
}

export function isPrimaryAdminEmail(
  email: string | null | undefined,
  primaryEmail: string
): boolean {
  const normalized = normalizeEmail(email);
  return normalized.length > 0 && normalized === normalizeEmail(primaryEmail);
}

/**
 * Only returns true when switching to 'admin' for verified admins.
 * Every other role is always selectable.
 */
export function canSwitchToRole(target: AppRole, isAdmin: boolean): boolean {
  if (target === 'admin') return Boolean(isAdmin);
  return SELECTABLE_ROLES.includes(target);
}

/**
 * Enforces that non-admin users can only activate 'visiteur', 'extra',
 * their Cloud-persisted preferredRole, or a role already approved ('valide').
 * Requesting an unapproved 'club', 'coach', or 'client' role requires validation first.
 */
export function canActivateRoleDirectly(
  target: AppRole,
  context: {
    isAdmin: boolean;
    approvedRole?: Exclude<AppRole, 'admin'> | null;
    cloudPreferredRole?: AppRole | null;
  }
): boolean {
  if (context.isAdmin) return true;
  if (target === 'admin') return false;
  if (target === 'visiteur' || target === 'extra') return true;
  if (context.approvedRole && context.approvedRole === target) return true;
  if (context.cloudPreferredRole && context.cloudPreferredRole === target) return true;
  return false;
}

/**
 * Filters notifications so non-admin roles never see internal Founder/governance alerts
 * or private admin actions intended for another role.
 */
export function filterNotificationsForRole<
  T extends { actionView?: string; category?: string; title?: string; message?: string }
>(notifications: ReadonlyArray<T>, role: AppRole, isAdmin: boolean): T[] {
  if (isAdmin || role === 'admin') return [...notifications];
  const adminOnlyViews = new Set(['governance', 'founder_data', 'settings', 'payments', 'map_discovery', 'innovation']);
  return notifications.filter((n) => {
    const view = n.actionView || '';
    const title = (n.title || '').toLowerCase();
    if (adminOnlyViews.has(view)) return false;
    if (
      title.includes('demande de rôle club') ||
      title.includes('gouvernance') ||
      title.includes('validation fondateur')
    ) {
      return false;
    }
    if (role === 'visiteur') {
      if (view === 'members' || view === 'cash_register' || view === 'enrollments' || view === 'coach_hub' || view === 'kiosk') {
        return false;
      }
      if (n.category === 'paiement' || n.category === 'absence' || n.category === 'abonnement') {
        return false;
      }
    }
    if (role === 'extra') {
      if (view === 'members' || view === 'cash_register' || view === 'enrollments' || view === 'coach_hub' || view === 'kiosk') {
        return false;
      }
      if (n.category === 'absence' || n.category === 'paiement') {
        return false;
      }
    }
    if (role === 'coach') {
      if (view === 'cash_register' || view === 'members' || view === 'kiosk') {
        return false;
      }
      if (n.category === 'paiement') {
        return false;
      }
    }
    if (role === 'client') {
      if (view === 'cash_register' || view === 'members' || view === 'enrollments' || view === 'coach_hub' || view === 'kiosk') {
        return false;
      }
      if (n.category === 'absence') {
        return false;
      }
    }
    return true;
  });
}

/**
 * Only admin, club, and coach roles may create, edit, or schedule events and tournaments.
 * Visiteur, adhérent (client), and extra are strictly read-only.
 */
export function canManageScheduleAndTournaments(role: AppRole): boolean {
  return role === 'admin' || role === 'club' || role === 'coach';
}

/**
 * Ensures non-admin sessions can never land on or stay on the hidden 'admin' role.
 */
export function resolveEffectiveRole(
  requested: AppRole | undefined | null,
  isAdmin: boolean
): AppRole {
  if (requested === 'admin') {
    return isAdmin ? 'admin' : 'visiteur';
  }
  if (requested && SELECTABLE_ROLES.includes(requested)) {
    return requested;
  }
  return isAdmin ? 'admin' : 'visiteur';
}

export function isWorkspaceViewAllowed(
  role: Exclude<AppRole, 'client'>,
  view: WorkspaceView
): boolean {
  return ROLE_ALLOWED_WORKSPACE_VIEWS[role].includes(view);
}

export function getSafeWorkspaceView(
  role: Exclude<AppRole, 'client'>,
  requested: WorkspaceView
): WorkspaceView {
  return isWorkspaceViewAllowed(role, requested) ? requested : ROLE_DEFAULT_VIEW[role];
}

export function getSelectableRoleOptions(): ReadonlyArray<{ value: AppRole; label: string }> {
  return [
    { value: 'visiteur', label: 'Rôle : Visiteur' },
    { value: 'client', label: 'Rôle : Adhérent' },
    { value: 'coach', label: 'Rôle : Coach' },
    { value: 'club', label: 'Rôle : Club' },
    { value: 'extra', label: 'Rôle : Extra / Annonceur' },
  ];
}

/**
 * Roles shown inside the profile directory when operating in the 'club' workspace.
 * A club only sees the admins and coaches linked to it.
 */
export const CLUB_DIRECTORY_VISIBLE_ROLES: ReadonlyArray<AppRole> = ['admin', 'coach'];

export function getVisibleDirectoryRoles(currentRole: AppRole): ReadonlyArray<AppRole> {
  return currentRole === 'club' ? CLUB_DIRECTORY_VISIBLE_ROLES : SELECTABLE_ROLES;
}

export function getCreatableDirectoryRoles(
  currentRole: AppRole,
  isAdmin: boolean
): ReadonlyArray<AppRole> {
  if (currentRole === 'club') {
    return isAdmin ? ['admin', 'coach'] : ['coach'];
  }
  return SELECTABLE_ROLES;
}

export function isRoleProfileVisibleForScope(
  entry: { role: AppRole; clubId?: string },
  currentRole: AppRole,
  scopedClubId?: string
): boolean {
  if (currentRole !== 'club') return true;
  if (!CLUB_DIRECTORY_VISIBLE_ROLES.includes(entry.role)) return false;
  if (!scopedClubId) return true;
  if (entry.role === 'admin') {
    return !entry.clubId || entry.clubId === 'all' || entry.clubId === scopedClubId;
  }
  return entry.clubId === scopedClubId;
}

