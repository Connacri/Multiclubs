import type { AppRole, ClubRoleRequest, RoleChangeRequest } from '../types/pulseclub';

export interface RoleRequestIdentity {
  userId?: string;
  email?: string | null;
}

export interface UpsertRoleRequestInput {
  userId?: string;
  applicantName: string;
  email: string;
  phone?: string;
  currentRole: AppRole;
  requestedRole: AppRole;
  targetType?: 'admin' | 'club' | 'coach';
  targetId?: string;
  targetName?: string;
  discipline?: string;
  message?: string;
  nowIso: string;
}

function normEmail(email?: string | null): string {
  return (email || '').trim().toLowerCase();
}

export function matchesRoleRequestUser(
  req: { userId?: string; email: string },
  identity: RoleRequestIdentity
): boolean {
  if (identity.userId && req.userId && req.userId === identity.userId) return true;
  const targetEmail = normEmail(identity.email);
  if (targetEmail && normEmail(req.email) === targetEmail) return true;
  return false;
}

export function findUserRoleRequest(
  requests: RoleChangeRequest[],
  identity: RoleRequestIdentity
): RoleChangeRequest | undefined {
  return requests.find((r) => matchesRoleRequestUser(r, identity));
}

/**
 * Ensures each user has at most ONE role-change request.
 * Editing or submitting again updates the existing request in place and resets
 * it to `en_attente` so the concerned validator(s) always re-validate the change.
 * Linked `clubRoleRequests` entries stay strictly synchronized without duplicates.
 */
export function upsertSingleRoleRequest(
  prevRoleRequests: RoleChangeRequest[],
  prevClubRoleRequests: ClubRoleRequest[],
  input: UpsertRoleRequestInput
): {
  roleRequests: RoleChangeRequest[];
  clubRoleRequests: ClubRoleRequest[];
  request: RoleChangeRequest;
  isUpdate: boolean;
} {
  const identity: RoleRequestIdentity = { userId: input.userId, email: input.email };
  const existing = findUserRoleRequest(prevRoleRequests, identity);
  const isUpdate = Boolean(existing);

  const request: RoleChangeRequest = existing
    ? {
        ...existing,
        userId: input.userId || existing.userId,
        applicantName: input.applicantName,
        email: input.email,
        phone: input.phone,
        currentRole: input.currentRole,
        requestedRole: input.requestedRole,
        targetType: input.targetType,
        targetId: input.targetId,
        targetName: input.targetName,
        discipline: input.discipline,
        message: input.message,
        status: 'en_attente',
        requestedAt: input.nowIso,
        reviewedAt: undefined,
        reviewedBy: undefined,
        moderationReason: undefined,
      }
    : {
        id: `rr-${Date.now()}`,
        userId: input.userId,
        applicantName: input.applicantName,
        email: input.email,
        phone: input.phone,
        currentRole: input.currentRole,
        requestedRole: input.requestedRole,
        targetType: input.targetType,
        targetId: input.targetId,
        targetName: input.targetName,
        discipline: input.discipline,
        message: input.message,
        status: 'en_attente',
        requestedAt: input.nowIso,
      };

  // Deduplicate any legacy multiple entries for the same user while putting updated request first
  const remainingRoleRequests = prevRoleRequests.filter(
    (r) => !matchesRoleRequestUser(r, identity) && r.id !== request.id
  );
  const roleRequests = [request, ...remainingRoleRequests];

  const existingClubReq = prevClubRoleRequests.find((r) =>
    matchesRoleRequestUser(r, identity)
  );
  const remainingClubReqs = prevClubRoleRequests.filter(
    (r) => !matchesRoleRequestUser(r, identity)
  );

  let clubRoleRequests: ClubRoleRequest[];
  if (input.requestedRole === 'club') {
    const clubReq: ClubRoleRequest = existingClubReq
      ? {
          ...existingClubReq,
          userId: input.userId || existingClubReq.userId,
          applicantName: input.applicantName,
          email: input.email,
          phone: input.phone,
          clubName: input.message?.slice(0, 60) || existingClubReq.clubName || 'Nouveau Club',
          message: input.message,
          status: 'en_attente',
          requestedAt: input.nowIso,
          reviewedAt: undefined,
          reviewedBy: undefined,
          moderationReason: undefined,
        }
      : {
          id: `cr-${Date.now()}`,
          userId: input.userId,
          applicantName: input.applicantName,
          email: input.email,
          phone: input.phone,
          clubName: input.message?.slice(0, 60) || 'Nouveau Club',
          status: 'en_attente',
          requestedAt: input.nowIso,
          message: input.message,
        };
    clubRoleRequests = [clubReq, ...remainingClubReqs];
  } else {
    // If the user switched their pending request away from 'club', drop their stale pending club request
    const nonPendingOwned = prevClubRoleRequests.filter(
      (r) => matchesRoleRequestUser(r, identity) && r.status !== 'en_attente'
    );
    clubRoleRequests = [...nonPendingOwned, ...remainingClubReqs];
  }

  return {
    roleRequests,
    clubRoleRequests,
    request,
    isUpdate,
  };
}
