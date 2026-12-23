import type {
  ActiveSessionScopeState,
  AppRole,
  AppSettings,
  Club,
  ClubRoleRequest,
  CoachClubApplication,
  CoachProfile,
  Member,
  MembershipCoachingRequest,
  ModerationStatus,
  PulseClubDatabase,
  RoleChangeRequest,
  RoleProfileEntry,
  UnifiedProfileSummary,
  UnifiedRoleRequestRecord,
  UnifiedSessionScope,
  UserCloudProfile,
} from '../types/pulseclub';
import { getOwnedClubsForSession, resolveSafeManagedClubId } from './clubIsolation';
import { isMemberInClub } from './affiliations';
import { PRIMARY_ADMIN_EMAIL } from './governance';
import { isPrimaryAdminEmail, normalizeEmail } from './roleAccess';

/**
 * Canonical storage scope key separating offline snapshots per signed-in account.
 */
export function buildStorageScopeKey(userUid?: string | null): string {
  const clean = (userUid || '').trim().replace(/[^a-zA-Z0-9_-]/g, '');
  return clean ? `uid-${clean}` : 'anon';
}

/**
 * Maps legacy/domain status strings across Club, Coach, Member, RoleProfile, and Requests
 * into a single canonical ModerationStatus.
 */
export function normalizeEntityStatus(raw?: string | null): ModerationStatus {
  const s = (raw || '').trim().toLowerCase();
  if (s === 'actif' || s === 'active' || s === 'valide' || s === 'acceptee' || s === 'expire_bientot') {
    return 'valide';
  }
  if (s === 'en_attente' || s === 'en_attente_coach') {
    return 'en_attente';
  }
  if (s === 'pause') return 'pause';
  if (s === 'suspendu' || s === 'expire') return 'suspendu';
  if (s === 'revoque') return 'revoque';
  if (s === 'refusee') return 'refusee';
  return 'en_attente';
}

/**
 * Guarantees non-admin sessions can never assume `'admin'` and normalizes `'extra'` into `'visiteur'`
 * when requested, keeping role resolution deterministic.
 */
export function normalizeSessionRole(
  rawRole?: AppRole | null,
  isAdmin = false
): AppRole {
  const candidate = rawRole || 'visiteur';
  if (candidate === 'admin' && !isAdmin) {
    return 'visiteur';
  }
  return candidate;
}

/**
 * Single shared ownership matcher used across Club, Coach, Member, and RoleProfile entities.
 */
export function matchesUnifiedOwner(
  entity: { ownerUid?: string; email?: string },
  userUid?: string | null,
  userEmail?: string | null
): boolean {
  const cleanUid = (userUid || '').trim();
  const cleanEmail = normalizeEmail(userEmail);

  if (cleanUid && entity.ownerUid && entity.ownerUid.trim() === cleanUid) {
    return true;
  }
  if (cleanEmail && entity.email && normalizeEmail(entity.email) === cleanEmail) {
    return true;
  }
  return false;
}

export function clubToUnifiedProfile(
  club: Pick<
    Club,
    | 'id'
    | 'ownerUid'
    | 'name'
    | 'managerName'
    | 'logoUrl'
    | 'city'
    | 'moderationStatus'
    | 'isPublic'
  >
): UnifiedProfileSummary {
  return {
    id: club.id,
    entityType: 'club',
    role: 'club',
    ownerUid: club.ownerUid?.trim() || undefined,
    displayName: club.managerName || club.name || 'Responsable Club',
    subtitle: club.name || 'Club',
    avatarUrl: club.logoUrl || undefined,
    clubId: club.id,
    clubIds: [club.id],
    city: club.city || undefined,
    status: normalizeEntityStatus(
      club.moderationStatus || (club.isPublic === false ? 'en_attente' : 'valide')
    ),
    isPublic: club.isPublic !== false,
  };
}

export function coachToUnifiedProfile(
  coach: Pick<
    CoachProfile,
    | 'id'
    | 'ownerUid'
    | 'email'
    | 'name'
    | 'avatarUrl'
    | 'primaryClubId'
    | 'clubIds'
    | 'city'
    | 'status'
    | 'isPublic'
  >
): UnifiedProfileSummary {
  const clubs = new Set<string>();
  if (coach.primaryClubId && coach.primaryClubId !== 'independent') {
    clubs.add(coach.primaryClubId);
  }
  (coach.clubIds || []).forEach((id) => {
    if (id && id !== 'independent') clubs.add(id);
  });
  return {
    id: coach.id,
    entityType: 'coach',
    role: 'coach',
    ownerUid: coach.ownerUid?.trim() || undefined,
    email: coach.email || undefined,
    displayName: coach.name || 'Coach',
    subtitle: 'Rôle : Coach',
    avatarUrl: coach.avatarUrl || undefined,
    clubId:
      coach.primaryClubId && coach.primaryClubId !== 'independent'
        ? coach.primaryClubId
        : undefined,
    clubIds: Array.from(clubs),
    city: coach.city || undefined,
    status: normalizeEntityStatus(coach.status || 'valide'),
    isPublic: coach.isPublic !== false,
  };
}

export function memberToUnifiedProfile(
  member: Pick<
    Member,
    | 'id'
    | 'ownerUid'
    | 'email'
    | 'fullName'
    | 'avatarUrl'
    | 'clubId'
    | 'clubIds'
    | 'approvalStatus'
    | 'status'
  >
): UnifiedProfileSummary {
  const clubs = new Set<string>();
  if (member.clubId) clubs.add(member.clubId);
  (member.clubIds || []).forEach((id) => {
    if (id) clubs.add(id);
  });
  return {
    id: member.id,
    entityType: 'member',
    role: 'client',
    ownerUid: member.ownerUid?.trim() || undefined,
    email: member.email || undefined,
    displayName: member.fullName || 'Adhérent',
    subtitle: 'Rôle : Adhérent',
    avatarUrl: member.avatarUrl || undefined,
    clubId: member.clubId || undefined,
    clubIds: Array.from(clubs),
    status: normalizeEntityStatus(member.approvalStatus || member.status),
    isPublic: false,
  };
}

export function roleProfileToUnifiedProfile(
  entry: RoleProfileEntry
): UnifiedProfileSummary {
  return {
    id: entry.id,
    entityType: 'role_profile',
    role: entry.role,
    ownerUid: entry.ownerUid?.trim() || undefined,
    displayName: entry.displayName || 'Profil',
    subtitle: entry.title || `Rôle : ${entry.role}`,
    avatarUrl: entry.photoURL || undefined,
    clubId: entry.clubId || undefined,
    clubIds: entry.clubId ? [entry.clubId] : [],
    city: entry.city || undefined,
    status: normalizeEntityStatus(entry.status),
    isPublic: Boolean(entry.isPublic),
  };
}

export function userCloudToUnifiedProfile(
  profile: UserCloudProfile
): UnifiedProfileSummary {
  return {
    id: profile.uid,
    entityType: 'user',
    role: profile.preferredRole,
    ownerUid: profile.uid,
    email: profile.email || undefined,
    displayName: profile.displayName || profile.email || 'Utilisateur',
    subtitle: `Rôle : ${profile.preferredRole}`,
    avatarUrl: profile.photoURL || undefined,
    clubId: profile.clubId || undefined,
    clubIds: profile.clubId ? [profile.clubId] : [],
    city: profile.city || undefined,
    status: 'valide',
    isPublic: false,
  };
}

/**
 * Single authoritative session resolver unifying roles, ownership IDs, active identity chip,
 * and owned profile cards into one immutable contract.
 */
export function resolveUnifiedSessionScope(params: {
  role: AppRole;
  isAdmin: boolean;
  userUid?: string | null;
  userEmail?: string | null;
  userDisplayName?: string | null;
  userPhotoUrl?: string | null;
  clubs: ReadonlyArray<Club>;
  coaches: ReadonlyArray<CoachProfile>;
  members: ReadonlyArray<Member>;
  roleProfiles?: ReadonlyArray<RoleProfileEntry>;
  preferredClubId?: string | null;
  preferredCoachId?: string | null;
  preferredMemberId?: string | null;
}): UnifiedSessionScope {
  const safeRole = normalizeSessionRole(params.role, params.isAdmin);
  const isVerifiedAdmin = Boolean(params.isAdmin);
  const isPrimaryAdmin =
    isVerifiedAdmin && isPrimaryAdminEmail(params.userEmail, PRIMARY_ADMIN_EMAIL);
  const cleanUid = (params.userUid || '').trim() || undefined;
  const cleanEmail = (params.userEmail || '').trim() || undefined;
  const hasIdentity = Boolean(cleanUid || normalizeEmail(cleanEmail));

  const ownedClubs =
    safeRole === 'admin' && isVerifiedAdmin
      ? [...params.clubs]
      : safeRole === 'club'
      ? getOwnedClubsForSession(params.clubs, {
          role: safeRole,
          isAdmin: isVerifiedAdmin,
          userUid: cleanUid,
          activeClubId: params.preferredClubId,
        })
      : [];

  const activeClubId =
    safeRole === 'admin' && isVerifiedAdmin
      ? params.preferredClubId || params.clubs[0]?.id
      : safeRole === 'club'
      ? resolveSafeManagedClubId(params.clubs, {
          role: safeRole,
          isAdmin: isVerifiedAdmin,
          userUid: cleanUid,
          activeClubId: params.preferredClubId,
        })
      : undefined;

  const ownedCoaches =
    safeRole === 'admin' && isVerifiedAdmin
      ? [...params.coaches]
      : hasIdentity
      ? params.coaches.filter((c) => matchesUnifiedOwner(c, cleanUid, cleanEmail))
      : [];

  const activeCoachId =
    safeRole === 'admin' && isVerifiedAdmin
      ? params.preferredCoachId || params.coaches[0]?.id
      : safeRole === 'coach'
      ? ownedCoaches.find((c) => c.id === params.preferredCoachId)?.id || ownedCoaches[0]?.id
      : undefined;

  const ownedMembers =
    safeRole === 'admin' && isVerifiedAdmin
      ? [...params.members]
      : safeRole === 'club'
      ? activeClubId
        ? params.members.filter((m) => isMemberInClub(m, activeClubId))
        : []
      : hasIdentity
      ? params.members.filter((m) => matchesUnifiedOwner(m, cleanUid, cleanEmail))
      : [];

  const activeMemberId =
    safeRole === 'admin' && isVerifiedAdmin
      ? params.preferredMemberId || params.members[0]?.id
      : safeRole === 'client'
      ? ownedMembers.find((m) => m.id === params.preferredMemberId)?.id || ownedMembers[0]?.id
      : undefined;

  const ownedClub = activeClubId
    ? ownedClubs.find((c) => c.id === activeClubId)
    : undefined;
  const ownedCoach = activeCoachId
    ? ownedCoaches.find((c) => c.id === activeCoachId)
    : undefined;
  const ownedMember = activeMemberId
    ? ownedMembers.find((m) => m.id === activeMemberId)
    : undefined;

  const userName = (params.userDisplayName || '').trim();
  const userAvatar = (params.userPhotoUrl || '').trim() || undefined;

  let identity: UnifiedProfileSummary;
  if (safeRole === 'admin') {
    identity = {
      id: cleanUid || 'admin',
      entityType: 'user',
      role: 'admin',
      ownerUid: cleanUid,
      email: cleanEmail,
      displayName: userName || cleanEmail || 'Administrateur',
      subtitle: 'Rôle : Administrateur',
      avatarUrl: userAvatar,
      status: 'valide',
      isPublic: false,
    };
  } else if (safeRole === 'club') {
    identity = ownedClub
      ? clubToUnifiedProfile(ownedClub)
      : {
          id: cleanUid || 'club-pending',
          entityType: 'club',
          role: 'club',
          ownerUid: cleanUid,
          email: cleanEmail,
          displayName: userName || 'Responsable Club',
          subtitle: 'Club (à créer)',
          avatarUrl: userAvatar,
          status: 'en_attente',
          isPublic: false,
        };
  } else if (safeRole === 'coach') {
    identity = ownedCoach
      ? coachToUnifiedProfile(ownedCoach)
      : {
          id: cleanUid || 'coach-pending',
          entityType: 'coach',
          role: 'coach',
          ownerUid: cleanUid,
          email: cleanEmail,
          displayName: userName || 'Coach',
          subtitle: 'Rôle : Coach',
          avatarUrl: userAvatar,
          status: 'en_attente',
          isPublic: false,
        };
  } else if (safeRole === 'client') {
    identity = ownedMember
      ? memberToUnifiedProfile(ownedMember)
      : {
          id: cleanUid || 'client-pending',
          entityType: 'member',
          role: 'client',
          ownerUid: cleanUid,
          email: cleanEmail,
          displayName: userName || 'Adhérent',
          subtitle: 'Rôle : Adhérent',
          avatarUrl: userAvatar,
          status: 'en_attente',
          isPublic: false,
        };
  } else {
    identity = {
      id: cleanUid || 'anon',
      entityType: 'user',
      role: safeRole,
      ownerUid: cleanUid,
      email: cleanEmail,
      displayName: userName || 'Visiteur',
      subtitle: 'Rôle : Visiteur',
      avatarUrl: userAvatar,
      status: 'valide',
      isPublic: false,
    };
  }

  const unifiedProfiles: UnifiedProfileSummary[] = [];
  const seenKey = new Set<string>();
  const pushProfile = (p: UnifiedProfileSummary) => {
    const key = `${p.entityType}:${p.id}`;
    if (!seenKey.has(key)) {
      seenKey.add(key);
      unifiedProfiles.push(p);
    }
  };

  ownedClubs.forEach((c) => pushProfile(clubToUnifiedProfile(c)));
  ownedCoaches.forEach((c) => pushProfile(coachToUnifiedProfile(c)));
  ownedMembers.forEach((m) => pushProfile(memberToUnifiedProfile(m)));
  (params.roleProfiles || [])
    .filter((rp) => (safeRole === 'admin' && isVerifiedAdmin) || matchesUnifiedOwner(rp, cleanUid, cleanEmail))
    .forEach((rp) => pushProfile(roleProfileToUnifiedProfile(rp)));

  return {
    role: safeRole,
    isAdmin: isVerifiedAdmin,
    isPrimaryAdmin,
    userUid: cleanUid,
    userEmail: cleanEmail,
    storageScopeKey: buildStorageScopeKey(cleanUid),
    activeClubId,
    activeCoachId,
    activeMemberId,
    ownedClubIds: new Set(ownedClubs.map((c) => c.id)),
    ownedCoachIds: new Set(ownedCoaches.map((c) => c.id)),
    ownedMemberIds: new Set(ownedMembers.map((m) => m.id)),
    identity,
    profiles: unifiedProfiles,
  };
}

/**
 * Atomically updates `AppSettings` when switching roles or selecting a scoped entity.
 * Clears unrelated role IDs so stale club/coach/member selections never bleed into another role.
 */
export function buildScopedSettingsPatch(
  prevSettings: AppSettings,
  targetRole: AppRole,
  options?: {
    isAdmin?: boolean;
    clubId?: string;
    coachId?: string;
    memberId?: string;
  }
): Partial<AppSettings> {
  const safeRole = normalizeSessionRole(targetRole, Boolean(options?.isAdmin));
  const nextClubId =
    safeRole === 'club' || safeRole === 'admin'
      ? options?.clubId ?? (safeRole === prevSettings.activeRole ? prevSettings.activeClubManagerId : undefined)
      : undefined;
  const nextCoachId =
    safeRole === 'coach' || safeRole === 'admin'
      ? options?.coachId ?? (safeRole === prevSettings.activeRole ? prevSettings.activeCoachId : undefined)
      : undefined;
  const nextMemberId =
    safeRole === 'client' || safeRole === 'admin'
      ? options?.memberId ?? (safeRole === prevSettings.activeRole ? prevSettings.activeClientMemberId : '')
      : '';

  const activeScope: ActiveSessionScopeState = {
    role: safeRole,
    profileId:
      safeRole === 'club'
        ? nextClubId
        : safeRole === 'coach'
        ? nextCoachId
        : safeRole === 'client'
        ? nextMemberId || undefined
        : undefined,
    clubId: nextClubId || undefined,
    coachId: nextCoachId || undefined,
    memberId: nextMemberId || undefined,
  };

  return {
    activeRole: safeRole,
    activeClubManagerId: nextClubId || '',
    activeCoachId: nextCoachId || '',
    activeClientMemberId: nextMemberId || '',
    activeScope,
  };
}

function clubRoleReqToUnified(req: ClubRoleRequest): UnifiedRoleRequestRecord {
  return {
    id: req.id,
    source: 'club_role',
    ownerUid: req.userId || undefined,
    applicantName: req.applicantName,
    email: req.email,
    requestedRole: 'club',
    targetType: 'admin',
    targetId: req.clubId || undefined,
    targetName: req.clubName || undefined,
    clubId: req.clubId || undefined,
    status: normalizeEntityStatus(req.status),
    rawStatus: req.status,
    requestedAt: req.requestedAt,
    reviewedAt: req.reviewedAt,
    reviewedBy: req.reviewedBy,
    reason: req.moderationReason,
  };
}

function roleChangeReqToUnified(req: RoleChangeRequest): UnifiedRoleRequestRecord {
  return {
    id: req.id,
    source: 'role_change',
    ownerUid: req.userId || undefined,
    applicantName: req.applicantName,
    email: req.email,
    requestedRole: req.requestedRole,
    targetType: req.targetType || 'admin',
    targetId: req.targetId || undefined,
    targetName: req.targetName || undefined,
    clubId: req.targetType === 'club' ? req.targetId : undefined,
    status: normalizeEntityStatus(req.status),
    rawStatus: req.status,
    requestedAt: req.requestedAt,
    reviewedAt: req.reviewedAt,
    reviewedBy: req.reviewedBy,
    reason: req.moderationReason,
  };
}

function coachAppToUnified(app: CoachClubApplication): UnifiedRoleRequestRecord {
  return {
    id: app.id,
    source: 'coach_application',
    applicantName: app.coachName,
    email: app.email,
    requestedRole: 'coach',
    targetType: app.clubId ? 'club' : 'admin',
    targetId: app.clubId || undefined,
    clubId: app.clubId || undefined,
    status: normalizeEntityStatus(app.status),
    rawStatus: app.status,
    requestedAt: app.createdAt,
    reviewedAt: app.reviewedAt,
    reason: app.reviewNote,
  };
}

function membershipReqToUnified(req: MembershipCoachingRequest): UnifiedRoleRequestRecord {
  const targetType =
    req.requestKind === 'direct_coach' ? 'coach' : req.clubId ? 'club' : 'admin';
  const targetId =
    req.requestKind === 'direct_coach'
      ? req.requestedCoachId || req.assignedCoachId
      : req.clubId;
  return {
    id: req.id,
    source: 'membership_coaching',
    ownerUid: req.userId || undefined,
    applicantName: req.applicantName,
    email: req.email,
    requestedRole: 'client',
    targetType,
    targetId: targetId || undefined,
    clubId: req.clubId || undefined,
    status: normalizeEntityStatus(req.status),
    rawStatus: req.status,
    requestedAt: req.createdAt,
    reviewedAt: req.reviewedAt || req.coachReviewedAt,
    reviewedBy: req.reviewedBy || req.coachReviewedBy,
    reason: req.rejectionReason,
  };
}

/**
 * Normalizes all 4 legacy request collections into one unified chronological view model.
 */
export function toUnifiedRoleRequests(
  db: Pick<
    PulseClubDatabase,
    'clubRoleRequests' | 'roleRequests' | 'coachApplications' | 'membershipCoachingRequests'
  >
): UnifiedRoleRequestRecord[] {
  const unified: UnifiedRoleRequestRecord[] = [
    ...(db.clubRoleRequests || []).map(clubRoleReqToUnified),
    ...(db.roleRequests || []).map(roleChangeReqToUnified),
    ...(db.coachApplications || []).map(coachAppToUnified),
    ...(db.membershipCoachingRequests || []).map(membershipReqToUnified),
  ];
  return unified.sort((a, b) => (b.requestedAt || '').localeCompare(a.requestedAt || ''));
}

/**
 * Filters a list of unified role requests strictly to what the active session is allowed to see.
 */
export function filterUnifiedRequestsForSession(
  requests: ReadonlyArray<UnifiedRoleRequestRecord>,
  scope: UnifiedSessionScope
): UnifiedRoleRequestRecord[] {
  if (scope.role === 'admin' && scope.isAdmin) {
    return [...requests];
  }
  const cleanEmail = normalizeEmail(scope.userEmail);
  return requests.filter((req) => {
    const isApplicant =
      Boolean(scope.userUid && req.ownerUid && req.ownerUid === scope.userUid) ||
      Boolean(cleanEmail && normalizeEmail(req.email) === cleanEmail);
    if (isApplicant) return true;
    if (
      scope.role === 'club' &&
      scope.activeClubId &&
      req.clubId &&
      req.clubId === scope.activeClubId
    ) {
      return true;
    }
    if (
      scope.role === 'coach' &&
      scope.activeCoachId &&
      req.targetType === 'coach' &&
      req.targetId === scope.activeCoachId
    ) {
      return true;
    }
    return false;
  });
}
