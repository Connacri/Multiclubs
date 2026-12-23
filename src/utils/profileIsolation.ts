import type {
  AppRole,
  Club,
  CoachProfile,
  Member,
} from '../types/pulseclub';
import { isMemberInClub } from './affiliations';
import {
  buildStorageScopeKey,
  matchesUnifiedOwner,
} from './identityModel';
import { normalizeEmail } from './roleAccess';

export interface ProfileOwnershipContext {
  role: AppRole;
  isAdmin: boolean;
  userUid?: string | null;
  userEmail?: string | null;
  activeClubId?: string | null;
  activeCoachId?: string | null;
  activeMemberId?: string | null;
}

export interface ActiveProfileIdentity {
  displayName: string;
  subtitle: string;
  avatarUrl?: string;
}

/**
 * Produces a deterministic, filesystem/storage-safe scope key so each signed-in account
 * (and anonymous visitors) keeps its own strictly isolated offline snapshot.
 */
export function getStorageScopeKey(userUid?: string | null): string {
  return buildStorageScopeKey(userUid);
}

const matchesEntityOwner = matchesUnifiedOwner;

/**
 * Returns the coach profiles the current session is authorized to act as or switch between.
 * - Verified admin in admin mode: all coaches.
 * - Club mode: only coaches linked to the managed club (read/manage view).
 * - Coach mode (or non-admin): strictly coaches owned by the signed-in user (ownerUid or email).
 *   Never falls back to another user's coach profile.
 */
export function getOwnedCoachesForSession<
  T extends Pick<CoachProfile, 'id' | 'ownerUid' | 'email' | 'primaryClubId' | 'clubIds'>
>(coaches: ReadonlyArray<T>, ctx: ProfileOwnershipContext): T[] {
  if (ctx.role === 'admin' && ctx.isAdmin) {
    return [...coaches];
  }
  const hasIdentity = Boolean((ctx.userUid || '').trim() || normalizeEmail(ctx.userEmail));
  if (!hasIdentity) {
    return [];
  }
  return coaches.filter((c) => matchesEntityOwner(c, ctx.userUid, ctx.userEmail));
}

/**
 * Resolves the safe active coach ID for the current session.
 * Never falls back to `coaches[0]` if the user does not own any coach profile.
 */
export function resolveSafeActiveCoachId(
  coaches: ReadonlyArray<Pick<CoachProfile, 'id' | 'ownerUid' | 'email' | 'primaryClubId' | 'clubIds'>>,
  ctx: ProfileOwnershipContext
): string | undefined {
  if (ctx.role === 'admin' && ctx.isAdmin) {
    return ctx.activeCoachId || coaches[0]?.id;
  }
  const owned = getOwnedCoachesForSession(coaches, ctx);
  if (owned.length === 0) return undefined;
  const preferred = owned.find((c) => c.id === ctx.activeCoachId);
  return preferred ? preferred.id : owned[0].id;
}

/**
 * Returns the member (adhérent) profiles the current session is authorized to act as.
 * - Verified admin in admin mode: all members.
 * - Club mode: members belonging to `ctx.activeClubId` only.
 * - Client / visitor / extra mode: strictly members owned by the signed-in user (ownerUid or email).
 *   Never falls back to `members[0]`.
 */
export function getOwnedMembersForSession<
  T extends Pick<Member, 'id' | 'ownerUid' | 'email' | 'clubId' | 'clubIds'>
>(members: ReadonlyArray<T>, ctx: ProfileOwnershipContext): T[] {
  if (ctx.role === 'admin' && ctx.isAdmin) {
    return [...members];
  }
  if (ctx.role === 'club') {
    if (!ctx.activeClubId) return [];
    return members.filter((m) => isMemberInClub(m, ctx.activeClubId!));
  }
  const hasIdentity = Boolean((ctx.userUid || '').trim() || normalizeEmail(ctx.userEmail));
  if (!hasIdentity) {
    return [];
  }
  return members.filter((m) => matchesEntityOwner(m, ctx.userUid, ctx.userEmail));
}

/**
 * Resolves the safe active member (adhérent) ID for the current session.
 * Never leaks another member's profile, prepaid card, or QR pass.
 */
export function resolveSafeActiveMemberId(
  members: ReadonlyArray<Pick<Member, 'id' | 'ownerUid' | 'email' | 'clubId' | 'clubIds'>>,
  ctx: ProfileOwnershipContext
): string | undefined {
  if (ctx.role === 'admin' && ctx.isAdmin) {
    return ctx.activeMemberId || members[0]?.id;
  }
  if (ctx.role !== 'client') {
    return undefined;
  }
  const owned = getOwnedMembersForSession(members, ctx);
  if (owned.length === 0) return undefined;
  const preferred = owned.find((m) => m.id === ctx.activeMemberId);
  return preferred ? preferred.id : owned[0].id;
}

/**
 * Builds the strictly isolated sidebar/header identity chip for the current active session.
 * Prevents admin, visitor, club, coach, or client sessions from displaying another role's avatar or name.
 */
export function resolveActiveProfileIdentity(params: {
  role: AppRole;
  userDisplayName?: string | null;
  userEmail?: string | null;
  userPhotoUrl?: string | null;
  ownedClub?: Pick<Club, 'name' | 'managerName' | 'logoUrl'>;
  ownedCoach?: Pick<CoachProfile, 'name' | 'avatarUrl'>;
  ownedMember?: Pick<Member, 'fullName' | 'avatarUrl'>;
}): ActiveProfileIdentity {
  const userName = (params.userDisplayName || '').trim();
  const userEmail = (params.userEmail || '').trim();
  const userAvatar = (params.userPhotoUrl || '').trim() || undefined;

  if (params.role === 'admin') {
    return {
      displayName: userName || userEmail || 'Administrateur',
      subtitle: 'Rôle : Administrateur',
      avatarUrl: userAvatar,
    };
  }

  if (params.role === 'club') {
    return {
      displayName: params.ownedClub?.managerName || userName || 'Responsable Club',
      subtitle: params.ownedClub?.name || 'Club (à créer)',
      avatarUrl: params.ownedClub?.logoUrl || userAvatar,
    };
  }

  if (params.role === 'coach') {
    return {
      displayName: params.ownedCoach?.name || userName || 'Coach',
      subtitle: 'Rôle : Coach',
      avatarUrl: params.ownedCoach?.avatarUrl || userAvatar,
    };
  }

  if (params.role === 'client') {
    return {
      displayName: params.ownedMember?.fullName || userName || 'Adhérent',
      subtitle: 'Rôle : Adhérent',
      avatarUrl: params.ownedMember?.avatarUrl || userAvatar,
    };
  }

  return {
    displayName: userName || 'Visiteur',
    subtitle: 'Rôle : Visiteur',
    avatarUrl: userAvatar,
  };
}
