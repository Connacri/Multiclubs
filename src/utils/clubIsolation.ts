import type { AppRole, Club } from '../types/pulseclub';

export const CLUB_ISOLATION_ERROR =
  'Action bloquée : chaque club ne peut créer, modifier ou supprimer que ses propres données (planning, programmes, tournois, groupes, jours fériés…).';

export interface ClubOwnershipContext {
  role: AppRole;
  isAdmin: boolean;
  userUid?: string | null;
  activeClubId?: string | null;
  clubs: ReadonlyArray<Pick<Club, 'id' | 'ownerUid'>>;
  /** Newly created club IDs from the current session (e.g. wizard immediate starter programs). */
  recentlyCreatedClubIds?: ReadonlySet<string>;
}

export interface ClubScopeCheckResult {
  ok: boolean;
  error?: string;
}

/**
 * Returns the clubs the current user is allowed to manage in their active workspace.
 * - Admin workspace (verified admin): all clubs.
 * - Club workspace:
 *   1. If the signed-in user owns one or more clubs (`club.ownerUid === userUid`), ONLY those clubs.
 *   2. Otherwise (offline/legacy seed club without `ownerUid`), ONLY the single active club
 *      provided it is NOT owned by another user.
 *   3. Clubs owned by a different `ownerUid` are never returned.
 */
export function getOwnedClubsForSession<T extends Pick<Club, 'id' | 'ownerUid'>>(
  clubs: ReadonlyArray<T>,
  context: {
    role: AppRole;
    isAdmin: boolean;
    userUid?: string | null;
    activeClubId?: string | null;
  }
): T[] {
  if (context.role === 'admin' && context.isAdmin) {
    return [...clubs];
  }
  if (context.role !== 'club') {
    return [...clubs];
  }

  const uid = (context.userUid || '').trim();
  if (uid) {
    const strictlyOwned = clubs.filter((c) => Boolean(c.ownerUid) && c.ownerUid === uid);
    if (strictlyOwned.length > 0) {
      return strictlyOwned;
    }
    // Fondateur en aperçu Club : il consulte le club sélectionné.
    const preview = context.isAdmin ? clubs.find((c) => c.id === context.activeClubId) : undefined;
    if (preview) return [preview];
    // Compte connecté : jamais de repli sur un club qu'il ne possède pas.
    return [];
  }

  const active = clubs.find((c) => c.id === context.activeClubId);
  if (active) return [active];
  return clubs.length > 0 ? [clubs[0]] : [];
}

/**
 * Resolves the single authoritative clubId a club manager is currently locked to.
 * Prevents localStorage tampering of `activeClubManagerId` from switching into another user's club.
 */
export function resolveSafeManagedClubId(
  clubs: ReadonlyArray<Pick<Club, 'id' | 'ownerUid'>>,
  context: {
    role: AppRole;
    isAdmin: boolean;
    userUid?: string | null;
    activeClubId?: string | null;
  }
): string | undefined {
  if (context.role === 'admin' && context.isAdmin) {
    return context.activeClubId || clubs[0]?.id;
  }
  const owned = getOwnedClubsForSession(clubs, context);
  if (owned.length === 0) return undefined;
  const preferred = owned.find((c) => c.id === context.activeClubId);
  return preferred ? preferred.id : owned[0].id;
}

/**
 * Verifies whether the current actor may create, update, or delete an item scoped to `targetClubId`.
 * If `existingClubId` is provided (for updates/deletes/moves), BOTH the existing and target club
 * must belong to the current club manager so items cannot be stolen from or moved into another club.
 */
export function checkClubOwnership(
  context: ClubOwnershipContext,
  targetClubId: string | undefined | null,
  existingClubId?: string | null
): ClubScopeCheckResult {
  if (context.role === 'admin' && context.isAdmin) {
    return { ok: true };
  }
  if (context.role !== 'club') {
    return { ok: true };
  }

  const ownedIds = new Set(
    getOwnedClubsForSession(context.clubs, context).map((c) => c.id)
  );
  context.recentlyCreatedClubIds?.forEach((id) => {
    if (id) ownedIds.add(id);
  });

  const cleanTarget = (targetClubId || '').trim();
  if (!cleanTarget || !ownedIds.has(cleanTarget)) {
    return { ok: false, error: CLUB_ISOLATION_ERROR };
  }

  if (existingClubId !== undefined) {
    const cleanExisting = (existingClubId || '').trim();
    if (!cleanExisting || !ownedIds.has(cleanExisting)) {
      return { ok: false, error: CLUB_ISOLATION_ERROR };
    }
  }

  return { ok: true };
}

/**
 * Filters a list of club-owned records (events, tournaments, groups, holidays, catalog items, etc.)
 * so a club workspace only receives items belonging to its own club(s).
 */
export function filterItemsByOwnedClubs<T extends { clubId?: string | null }>(
  items: ReadonlyArray<T>,
  ownedClubIds: ReadonlySet<string>,
  options?: { includeGlobalNational?: boolean }
): T[] {
  return items.filter((item) => {
    const cid = (item.clubId || '').trim();
    if (!cid) return Boolean(options?.includeGlobalNational);
    return ownedClubIds.has(cid);
  });
}

/**
 * Checks if a club workspace can manage (edit/delete) a specific club-scoped entity.
 */
export function canClubManageRecord(
  context: ClubOwnershipContext,
  recordClubId: string | undefined | null,
  options?: { isNationalHoliday?: boolean }
): boolean {
  if (context.role === 'admin' && context.isAdmin) return true;
  if (context.role !== 'club') return false;
  if (options?.isNationalHoliday) return false;
  return checkClubOwnership(context, recordClubId).ok;
}

/**
 * Returns true if the current actor is allowed to sync a club-owned record to Cloud Firestore.
 * Admin can always sync; club managers can sync records strictly belonging to their own club.
 */
export function canSyncClubRecordToCloud(
  context: ClubOwnershipContext & { emailVerified?: boolean },
  targetClubId: string | undefined | null,
  existingClubId?: string | null
): boolean {
  if (!context.userUid || !context.emailVerified) return false;
  if (context.isAdmin) return true;
  if (context.role !== 'club') return false;
  return checkClubOwnership(context, targetClubId, existingClubId).ok;
}
