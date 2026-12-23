import type { AdminView, AppRole } from '../types/pulseclub';

/**
 * Publicly selectable roles across switchers, signup, and profile preferences.
 * The 'admin' role is intentionally excluded (hidden and auto-detected via Firebase).
 * The legacy 'extra' role is excluded because every connected user can advertise/partner.
 */
export const SELECTABLE_ROLES: ReadonlyArray<AppRole> = [
  'visiteur',
  'client',
  'coach',
  'club',
];

/**
 * Instant preview roles available exclusively to the Primary Founder (no validation required).
 */
export const FOUNDER_PREVIEW_ROLES: ReadonlyArray<{
  role: Exclude<AppRole, 'extra'>;
  shortLabel: string;
}> = [
  { role: 'admin', shortLabel: 'Admin' },
  { role: 'club', shortLabel: 'Club' },
  { role: 'coach', shortLabel: 'Coach' },
  { role: 'client', shortLabel: 'Adhérent' },
  { role: 'visiteur', shortLabel: 'Visiteur' },
];

/**
 * Instant preview roles available exclusively to the Primary Founder (no validation required).
 */
export const FOUNDER_PREVIEW_ROLES: ReadonlyArray<{
  role: Exclude<AppRole, 'extra'>;
  shortLabel: string;
}> = [
  { role: 'admin', shortLabel: 'Admin' },
  { role: 'club', shortLabel: 'Club' },
  { role: 'coach', shortLabel: 'Coach' },
  { role: 'client', shortLabel: 'Adhérent' },
  { role: 'visiteur', shortLabel: 'Visiteur' },
];

/**
 * Single canonical label source for all roles across the platform.
 * Legacy 'extra' records map to 'Utilisateur' to match 'visiteur' capabilities.
 */
export const ROLE_LABELS: Record<AppRole, string> = {
  admin: 'Administrateur',
  club: 'Club',
  coach: 'Coach',
  client: 'Adhérent',
  extra: 'Utilisateur',
  visiteur: 'Visiteur',
};

export function getRoleLabel(role?: AppRole | string | null): string {
  if (!role) return ROLE_LABELS.visiteur;
  if (role in ROLE_LABELS) return ROLE_LABELS[role as AppRole];
  return String(role);
}

/**
 * Normalizes legacy 'extra' role values into 'visiteur' (standard authenticated user).
 */
export function normalizeActiveRole(role?: AppRole | null): Exclude<AppRole, 'extra'> {
  if (!role || role === 'extra') return 'visiteur';
  return role;
}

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
    'feature_visibility',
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
    'clubs',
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
 * Enforces that non-admin users can only activate 'visiteur',
 * their Cloud-persisted preferredRole, or a role already approved ('valide').
 * Requesting an unapproved 'club', 'coach', or 'client' role requires validation first.
 */
export function canActivateRoleDirectly(
  target: AppRole,
  context: {
    isAdmin: boolean;
    isPrimaryAdmin?: boolean;
    approvedRole?: Exclude<AppRole, 'admin'> | null;
    cloudPreferredRole?: AppRole | null;
  }
): boolean {
  if (context.isAdmin || context.isPrimaryAdmin) return true;
  if (target === 'admin') return false;
  if (target === 'visiteur') return true;
  if (context.approvedRole && context.approvedRole === target) return true;
  if (context.cloudPreferredRole && context.cloudPreferredRole === target) return true;
  return false;
}

export interface NotificationFilterScope {
  activeClubId?: string;
  activeCoachId?: string;
  activeMemberId?: string;
  userId?: string;
  userEmail?: string | null;
}

/**
 * Strictly isolates notifications for the active role (even when an admin switches
 * into another role workspace). Explicit targetRoles take precedence, followed by
 * club/coach/member/user scoping and tight legacy fallbacks for untagged items.
 */
export function filterNotificationsForRole<
  T extends {
    actionView?: string;
    category?: string;
    title?: string;
    message?: string;
    targetRoles?: ReadonlyArray<AppRole>;
    targetMemberId?: string;
    targetClubId?: string;
    targetCoachId?: string;
    targetUserId?: string;
    targetEmail?: string;
  }
>(
  notifications: ReadonlyArray<T>,
  role: AppRole,
  isAdmin: boolean,
  scope?: NotificationFilterScope
): T[] {
  // Non-admins can never read the admin notification channel
  if (role === 'admin' && !isAdmin) return [];

  const adminOnlyViews = new Set([
    'governance',
    'feature_visibility',
    'founder_data',
    'settings',
    'payments',
    'map_discovery',
    'innovation',
  ]);
  const publicVisitorViews = new Set(['', 'schedule', 'tournaments', 'ads', 'catalog', 'holidays']);
  const userEmailNorm = normalizeEmail(scope?.userEmail);

  const matchesPersonalIdentity = (n: T): boolean => {
    if (!n.targetUserId && !n.targetEmail) return true;
    if (n.targetUserId && scope?.userId && n.targetUserId === scope.userId) return true;
    if (n.targetEmail && userEmailNorm && normalizeEmail(n.targetEmail) === userEmailNorm) {
      return true;
    }
    return false;
  };

  return notifications.filter((n) => {
    const view = n.actionView || '';
    const title = (n.title || '').toLowerCase();
    const hasPersonalTarget = Boolean(n.targetUserId || n.targetEmail);

    // 1. Admin mode: only notifications intended for 'admin' (or untagged legacy admin/ops items)
    if (role === 'admin') {
      if (n.targetRoles && n.targetRoles.length > 0) {
        if (!n.targetRoles.includes('admin')) return false;
      }
      if (hasPersonalTarget && !matchesPersonalIdentity(n)) return false;
      return true;
    }

    // 2. Non-admin active role: NEVER leak admin/governance views or founder-only titles
    if (adminOnlyViews.has(view)) return false;
    if (
      title.includes('demande de rôle club') ||
      title.includes('gouvernance') ||
      title.includes('validation fondateur')
    ) {
      return false;
    }

    // 3. Explicit targetRoles must include the active role
    const hasExplicitRoles = Boolean(n.targetRoles && n.targetRoles.length > 0);
    if (hasExplicitRoles && !n.targetRoles!.includes(role)) {
      return false;
    }

    // 4. Personal identity isolation (if targeted to a specific user/email)
    if (hasPersonalTarget) {
      if (!matchesPersonalIdentity(n)) return false;
    }

    // 5. Entity scoping per role (applies to both tagged and untagged notifications)
    if (role === 'club') {
      if (n.targetClubId && scope?.activeClubId && n.targetClubId !== scope.activeClubId) {
        return false;
      }
      if (!hasExplicitRoles) {
        if (view === 'card') return false;
        if (n.category === 'carte' && n.targetMemberId) return false;
      }
      return true;
    }

    if (role === 'coach') {
      if (n.targetCoachId && scope?.activeCoachId && n.targetCoachId !== scope.activeCoachId) {
        return false;
      }
      if (n.targetClubId && scope?.activeClubId && n.targetClubId !== scope.activeClubId) {
        return false;
      }
      if (!hasExplicitRoles) {
        if (view === 'cash_register' || view === 'members' || view === 'kiosk' || view === 'enrollments') {
          return false;
        }
        if (n.category === 'paiement' || n.category === 'carte' || n.category === 'abonnement') {
          return false;
        }
      }
      return true;
    }

    if (role === 'client') {
      if (n.targetMemberId && scope?.activeMemberId && n.targetMemberId !== scope.activeMemberId) {
        return false;
      }
      if (!hasExplicitRoles) {
        if (
          view === 'cash_register' ||
          view === 'members' ||
          view === 'enrollments' ||
          view === 'coach_hub' ||
          view === 'kiosk' ||
          view === 'tracking'
        ) {
          return false;
        }
        if (n.category === 'absence') {
          return false;
        }
      }
      return true;
    }

    if (role === 'extra') {
      if (!hasExplicitRoles) {
        if (
          view === 'members' ||
          view === 'cash_register' ||
          view === 'enrollments' ||
          view === 'coach_hub' ||
          view === 'kiosk' ||
          view === 'tracking' ||
          view === 'training' ||
          view === 'card'
        ) {
          return false;
        }
        if (
          !hasPersonalTarget &&
          (n.category === 'absence' || n.category === 'paiement' || n.category === 'carte' || n.category === 'abonnement')
        ) {
          return false;
        }
        if (n.targetMemberId && !hasPersonalTarget) return false;
        if (n.targetCoachId && !hasPersonalTarget) return false;
      }
      return true;
    }

    // 'visiteur'
    if (!hasExplicitRoles) {
      if (n.targetMemberId || n.targetCoachId) return false;
      if (!publicVisitorViews.has(view) && !(hasPersonalTarget && view === 'profile')) {
        return false;
      }
      if (!hasPersonalTarget && n.category !== 'tournoi' && n.category !== 'info') {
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

