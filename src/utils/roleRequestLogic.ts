import type {
  AppRole,
  Club,
  ClubRoleRequest,
  ClubVerificationDocKind,
  ClubVerificationDossier,
  CoachProfile,
  Member,
  ModerationStatus,
  PulseClubDatabase,
  RoleChangeRequest,
} from '../types/pulseclub';
import { mergeCoachClubIds, mergeMemberClubIds } from './affiliations';
import { PRIMARY_ADMIN_EMAIL } from './governance';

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
  clubId?: string;
  clubName?: string;
  city?: string;
  discipline?: string;
  message?: string;
  verificationDossier?: ClubVerificationDossier;
  logoUrl?: string;
  imageUrl?: string;
  nowIso: string;
}

export interface RoleRequestActor {
  userId?: string;
  email?: string | null;
  mode: AppRole;
  isAdmin: boolean;
  isPrimaryAdmin: boolean;
  activeClubId?: string;
  activeCoachId?: string;
}

export interface RoleModerationResult {
  ok: boolean;
  error?: string;
  next: PulseClubDatabase;
  grantedRole?: Exclude<AppRole, 'admin'>;
  targetUserId?: string;
  targetEmail?: string;
  targetName?: string;
  targetClubId?: string;
  createdNewClub?: boolean;
  linkedCoachId?: string;
  linkedMemberId?: string;
}

const DEFAULT_CLUB_IMAGE_URL =
  '/assets/aistudio/34962716c0fb2c9575010a46cccfc621_b77cab00.jpg';

export const REQUIRED_CLUB_DOSSIER_DOCS: ReadonlyArray<{
  kind: ClubVerificationDocKind;
  label: string;
}> = [
  { kind: 'registre_commerce', label: 'Registre de commerce (RC)' },
  { kind: 'agrement_sportif', label: 'Agrément / Autorisation sportive' },
  { kind: 'piece_identite', label: 'Pièce d’identité du gérant' },
  { kind: 'justificatif_adresse', label: 'Justificatif d’adresse / bail' },
];

export function isClubDossierComplete(dossier?: ClubVerificationDossier | null): boolean {
  if (!dossier) return false;
  const hasReg = Boolean(dossier.registrationNumber?.trim());
  const hasAddress = Boolean(dossier.address?.trim());
  const hasPhone = Boolean(dossier.phone?.trim());
  const attachedKinds = new Set((dossier.documents || []).map((doc) => doc.kind));
  const hasAllDocs = REQUIRED_CLUB_DOSSIER_DOCS.every((req) => attachedKinds.has(req.kind));
  return hasReg && hasAddress && hasPhone && hasAllDocs;
}

function buildClubIdFromRequest(sourceId: string): string {
  const safeSlug = sourceId
    .replace(/[^a-zA-Z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  return `club-${safeSlug || 'nouveau'}`;
}

function normEmail(email?: string | null): string {
  return (email || '').trim().toLowerCase();
}

function normText(val?: string | null): string {
  return (val || '').trim().toLowerCase();
}

export function matchesRoleRequestUser(
  req: { userId?: string; email?: string | null },
  identity: RoleRequestIdentity
): boolean {
  if (identity.userId && req.userId) {
    return req.userId === identity.userId;
  }
  const targetEmail = normEmail(identity.email);
  const reqEmail = normEmail(req.email);
  if (targetEmail && reqEmail && reqEmail === targetEmail) return true;
  return false;
}

export function findUserRoleRequest(
  requests: RoleChangeRequest[],
  identity: RoleRequestIdentity
): RoleChangeRequest | undefined {
  return requests.find((r) => matchesRoleRequestUser(r, identity));
}

export function findUserClubRoleRequest(
  requests: ClubRoleRequest[],
  identity: RoleRequestIdentity
): ClubRoleRequest | undefined {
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
  const existingClubReq = findUserClubRoleRequest(prevClubRoleRequests, identity);
  const isUpdate = Boolean(existing || existingClubReq);

  const safeRequestedRole: AppRole =
    input.requestedRole === 'admin' ? 'visiteur' : input.requestedRole;

  if (safeRequestedRole === 'visiteur') {
    const cleanedRoleRequests = prevRoleRequests.filter(
      (r) => !(r.requestedRole === 'visiteur' && matchesRoleRequestUser(r, identity))
    );
    const activeVisitor: RoleChangeRequest = {
      id: existing?.id || `rr-${Date.now()}`,
      userId: input.userId || existing?.userId,
      applicantName: input.applicantName,
      email: input.email,
      phone: input.phone,
      currentRole: input.currentRole,
      requestedRole: 'visiteur',
      targetType: undefined,
      targetId: undefined,
      targetName: undefined,
      discipline: undefined,
      message: input.message,
      status: 'valide',
      requestedAt: input.nowIso,
      reviewedAt: input.nowIso,
    };
    return {
      roleRequests: cleanedRoleRequests,
      clubRoleRequests: prevClubRoleRequests,
      request: activeVisitor,
      isUpdate,
    };
  }

  const request: RoleChangeRequest = existing
    ? {
        ...existing,
        userId: input.userId || existing.userId,
        applicantName: input.applicantName,
        email: input.email,
        phone: input.phone,
        currentRole: input.currentRole,
        requestedRole: safeRequestedRole,
        targetType: input.targetType,
        targetId: input.targetId,
        targetName: input.targetName,
        clubId: input.clubId ?? (input.targetType === 'club' ? input.targetId : undefined),
        clubName: input.clubName ?? (input.targetType === 'club' ? input.targetName : undefined),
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
        requestedRole: safeRequestedRole,
        targetType: input.targetType,
        targetId: input.targetId,
        targetName: input.targetName,
        clubId: input.clubId ?? (input.targetType === 'club' ? input.targetId : undefined),
        clubName: input.clubName ?? (input.targetType === 'club' ? input.targetName : undefined),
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

  const remainingClubReqs = prevClubRoleRequests.filter(
    (r) => !matchesRoleRequestUser(r, identity)
  );

  let clubRoleRequests: ClubRoleRequest[];
  if (safeRequestedRole === 'club') {
    const resolvedClubName =
      input.clubName?.trim() ||
      input.message?.trim().slice(0, 60) ||
      existingClubReq?.clubName ||
      'Nouveau Club';
    const normalizedDossier: ClubVerificationDossier | undefined = input.verificationDossier
      ? {
          ...input.verificationDossier,
          isComplete: isClubDossierComplete(input.verificationDossier),
          submittedAt: input.verificationDossier.submittedAt || input.nowIso,
        }
      : existingClubReq?.verificationDossier;
    const clubReq: ClubRoleRequest = existingClubReq
      ? {
          ...existingClubReq,
          userId: input.userId || existingClubReq.userId,
          applicantName: input.applicantName,
          email: input.email,
          phone: input.phone,
          clubId: input.clubId ?? existingClubReq.clubId,
          clubName: resolvedClubName,
          city: input.city ?? existingClubReq.city,
          message: input.message,
          logoUrl: input.logoUrl ?? existingClubReq.logoUrl,
          imageUrl: input.imageUrl ?? existingClubReq.imageUrl,
          verificationDossier: normalizedDossier,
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
          clubId: input.clubId,
          clubName: resolvedClubName,
          city: input.city,
          logoUrl: input.logoUrl,
          imageUrl: input.imageUrl,
          verificationDossier: normalizedDossier,
          status: 'en_attente',
          requestedAt: input.nowIso,
          message: input.message,
        };
    clubRoleRequests = [clubReq, ...remainingClubReqs];
  } else {
    // If the user switched their request away from 'club', drop their stale pending club request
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

/**
 * Single source of truth for who is allowed to validate or moderate a role request.
 */
export function canActorReviewRoleRequest(
  req: {
    requestedRole: AppRole;
    targetType?: 'admin' | 'club' | 'coach';
    targetId?: string;
    userId?: string;
    email?: string;
  },
  actor: RoleRequestActor,
  nextStatus: ModerationStatus
): { allowed: boolean; reason?: string } {
  if (req.requestedRole === 'admin') {
    return {
      allowed: false,
      reason: 'Le rôle administrateur ne peut pas être accordé via une demande de rôle.',
    };
  }

  if (req.requestedRole === 'visiteur') {
    return {
      allowed: false,
      reason: 'Le rôle visiteur est actif immédiatement et ne nécessite aucune approbation.',
    };
  }

  const isSelf = matchesRoleRequestUser(req, {
    userId: actor.userId,
    email: actor.email,
  });
  if (isSelf && !actor.isAdmin && nextStatus === 'valide') {
    return {
      allowed: false,
      reason: 'Vous ne pouvez pas auto-valider votre propre demande.',
    };
  }

  if (req.requestedRole === 'club') {
    if (nextStatus === 'valide' && !actor.isPrimaryAdmin) {
      return {
        allowed: false,
        reason: `Seul ${PRIMARY_ADMIN_EMAIL} peut valider un rôle Club.`,
      };
    }
    if (!actor.isAdmin) {
      return {
        allowed: false,
        reason: 'Seul un administrateur peut modérer une demande de rôle Club.',
      };
    }
    return { allowed: true };
  }

  if (req.requestedRole === 'extra') {
    if (!actor.isAdmin) {
      return {
        allowed: false,
        reason: 'Seul un administrateur peut modérer une demande Extra.',
      };
    }
    return { allowed: true };
  }

  if (req.requestedRole === 'coach') {
    if (actor.isAdmin) return { allowed: true };
    if (
      req.targetType === 'club' &&
      actor.mode === 'club' &&
      Boolean(req.targetId && req.targetId === actor.activeClubId)
    ) {
      return { allowed: true };
    }
    return {
      allowed: false,
      reason: 'Cette demande Coach doit être validée par le club ciblé ou un administrateur.',
    };
  }

  if (req.requestedRole === 'client') {
    if (actor.isAdmin) return { allowed: true };
    if (
      req.targetType === 'club' &&
      actor.mode === 'club' &&
      Boolean(req.targetId && req.targetId === actor.activeClubId)
    ) {
      return { allowed: true };
    }
    if (
      req.targetType === 'coach' &&
      actor.mode === 'coach' &&
      Boolean(req.targetId && req.targetId === actor.activeCoachId)
    ) {
      return { allowed: true };
    }
    return {
      allowed: false,
      reason: 'Cette demande Adhérent doit être validée par le club ou coach ciblé.',
    };
  }

  return actor.isAdmin
    ? { allowed: true }
    : { allowed: false, reason: 'Validation réservée à l’administrateur.' };
}

/**
 * Applies a moderation decision from EITHER `clubRoleRequests` OR `roleRequests`,
 * keeps both collections strictly synchronized, enforces authorization, and
 * creates/updates the matching domain entity (`Club`, `CoachProfile`, `Member`).
 */
export function applyRoleRequestModeration(
  prev: PulseClubDatabase,
  params: {
    source: 'club_role' | 'role_request';
    requestId: string;
    status: ModerationStatus;
    reason?: string;
    actor: RoleRequestActor;
    nowIso: string;
  }
): RoleModerationResult {
  const { source, requestId, status, reason, actor, nowIso } = params;
  const prevRoleReqs = prev.roleRequests || [];
  const prevClubReqs = prev.clubRoleRequests || [];

  const clubTarget =
    source === 'club_role' ? prevClubReqs.find((r) => r.id === requestId) : undefined;
  const roleTarget =
    source === 'role_request' ? prevRoleReqs.find((r) => r.id === requestId) : undefined;

  if (!clubTarget && !roleTarget) {
    return { ok: false, error: 'Demande introuvable.', next: prev };
  }

  const effectiveRole: AppRole = clubTarget ? 'club' : roleTarget!.requestedRole;
  if (effectiveRole === 'visiteur') {
    return {
      ok: false,
      error: 'Le rôle visiteur est actif immédiatement et ne nécessite aucune approbation.',
      next: prev,
    };
  }
  const identity: RoleRequestIdentity = {
    userId: clubTarget?.userId || roleTarget?.userId,
    email: clubTarget?.email || roleTarget?.email,
  };
  const applicantName =
    clubTarget?.applicantName || roleTarget?.applicantName || 'Utilisateur PulseClub';
  const applicantEmail =
    clubTarget?.email || roleTarget?.email || 'visiteur@pulseclub.dz';
  const applicantPhone = clubTarget?.phone || roleTarget?.phone || '';

  const authCheck = canActorReviewRoleRequest(
    {
      requestedRole: effectiveRole,
      targetType: clubTarget ? 'admin' : roleTarget?.targetType,
      targetId: clubTarget ? undefined : roleTarget?.targetId,
      userId: identity.userId ?? undefined,
      email: identity.email ?? undefined,
    },
    actor,
    status
  );
  if (!authCheck.allowed) {
    return { ok: false, error: authCheck.reason, next: prev };
  }

  const reviewerLabel =
    effectiveRole === 'club' && actor.isPrimaryAdmin
      ? PRIMARY_ADMIN_EMAIL
      : actor.email || actor.mode;
  const moderationReason = status === 'valide' ? undefined : reason;

  // 1. Synchronize clubRoleRequests
  let nextClubReqs = [...prevClubReqs];
  if (effectiveRole === 'club') {
    const hasMatchingClubReq =
      Boolean(clubTarget) ||
      nextClubReqs.some((r) => matchesRoleRequestUser(r, identity));
    if (hasMatchingClubReq) {
      nextClubReqs = nextClubReqs.map((r) =>
        (clubTarget && r.id === clubTarget.id) || matchesRoleRequestUser(r, identity)
          ? {
              ...r,
              status,
              reviewedAt: nowIso,
              reviewedBy: reviewerLabel,
              moderationReason,
            }
          : r
      );
    } else if (roleTarget) {
      nextClubReqs = [
        {
          id: `cr-${Date.now()}`,
          userId: roleTarget.userId,
          applicantName: roleTarget.applicantName,
          email: roleTarget.email,
          phone: roleTarget.phone,
          clubName: roleTarget.message?.slice(0, 60) || roleTarget.targetName || 'Nouveau Club',
          message: roleTarget.message,
          status,
          requestedAt: roleTarget.requestedAt,
          reviewedAt: nowIso,
          reviewedBy: reviewerLabel,
          moderationReason,
        },
        ...nextClubReqs,
      ];
    }
  }

  // 2. Synchronize roleRequests (guarantees the applicant ALWAYS sees the exact accepted role!)
  let nextRoleReqs = [...prevRoleReqs];
  const hasMatchingRoleReq =
    Boolean(roleTarget) ||
    nextRoleReqs.some(
      (r) =>
        matchesRoleRequestUser(r, identity) &&
        (effectiveRole !== 'club' || r.requestedRole === 'club')
    );

  if (hasMatchingRoleReq) {
    nextRoleReqs = nextRoleReqs.map((r) => {
      const isDirect = roleTarget && r.id === roleTarget.id;
      const isLinkedClub =
        effectiveRole === 'club' &&
        matchesRoleRequestUser(r, identity) &&
        (r.requestedRole === 'club' || !roleTarget);
      if (isDirect || isLinkedClub) {
        return {
          ...r,
          requestedRole: effectiveRole === 'club' ? 'club' : r.requestedRole,
          status,
          reviewedAt: nowIso,
          reviewedBy: reviewerLabel,
          moderationReason,
        };
      }
      return r;
    });
  } else if (clubTarget) {
    const mirror: RoleChangeRequest = {
      id: `rr-${Date.now()}`,
      userId: clubTarget.userId,
      applicantName: clubTarget.applicantName,
      email: clubTarget.email,
      phone: clubTarget.phone,
      currentRole: 'visiteur',
      requestedRole: 'club',
      targetType: 'admin',
      targetName: `Administration (${PRIMARY_ADMIN_EMAIL})`,
      message: clubTarget.message || clubTarget.clubName,
      status,
      requestedAt: clubTarget.requestedAt,
      reviewedAt: nowIso,
      reviewedBy: reviewerLabel,
      moderationReason,
    };
    // Keep strictly one roleRequest per user: replace any older request for this user
    nextRoleReqs = [
      mirror,
      ...nextRoleReqs.filter((r) => !matchesRoleRequestUser(r, identity)),
    ];
  }

  // 3. Apply domain side-effects on approval
  let nextClubs = prev.clubs;
  let nextCoaches = prev.coaches || [];
  let nextMembers = prev.members;
  let targetClubId = clubTarget?.clubId;
  let createdNewClub = false;
  let targetClubDisplayName: string | undefined;
  let linkedCoachId: string | undefined;
  let linkedMemberId: string | undefined;

  if (status === 'valide') {
    if (effectiveRole === 'club') {
      const linkedClubRequest = nextClubReqs.find((r) =>
        matchesRoleRequestUser(r, identity)
      );
      const requestedClubName =
        clubTarget?.clubName?.trim() ||
        linkedClubRequest?.clubName?.trim() ||
        (roleTarget?.targetName &&
        !/^administration\b/i.test(roleTarget.targetName.trim())
          ? roleTarget.targetName.trim()
          : '') ||
        roleTarget?.message?.trim().slice(0, 60) ||
        `${applicantName} Club`;
      const requestedClubId = clubTarget?.clubId || linkedClubRequest?.clubId;
      const targetClubNameNorm = normText(requestedClubName);
      const existingClub = prev.clubs.find((c) => {
        const matchesId = Boolean(requestedClubId && c.id === requestedClubId);
        const matchesName = Boolean(
          targetClubNameNorm && normText(c.name) === targetClubNameNorm
        );
        // Un homonyme appartenant à un autre compte n'est jamais repris.
        const foreign = Boolean(c.ownerUid && c.ownerUid !== identity.userId);
        return !foreign && (matchesId || matchesName);
      });

      targetClubDisplayName = requestedClubName;
      const effectiveDossier = clubTarget?.verificationDossier || linkedClubRequest?.verificationDossier;
      const dossierComplete = isClubDossierComplete(effectiveDossier);

      if (existingClub) {
        targetClubId = existingClub.id;
        nextClubs = prev.clubs.map((c) => {
          if (c.id !== existingClub.id) return c;
          const mergedDossier = effectiveDossier || c.verificationDossier;
          const finalVerified =
            effectiveDossier !== undefined
              ? dossierComplete
              : isClubDossierComplete(mergedDossier) || Boolean(c.isVerified);
          return {
            ...c,
            ownerUid: c.ownerUid || identity.userId || undefined,
            moderationStatus: 'valide',
            isPublic: true,
            isVerified: finalVerified,
            verificationStatus: finalVerified ? 'verifie' : 'non_verifie',
            verificationDossier: mergedDossier,
            validatedBy: PRIMARY_ADMIN_EMAIL,
            validatedAt: nowIso,
            moderationReason: undefined,
            lastUpdatedAt: nowIso,
          };
        });
      } else {
        // A role approval must also materialize the Club entity. Granting the
        // role without creating this record leaves the new Club invisible.
        const baseIdSource = clubTarget?.id || linkedClubRequest?.id || requestId;
        let nextClubId = requestedClubId || buildClubIdFromRequest(baseIdSource);
        if (prev.clubs.some((c) => c.id === nextClubId)) {
          nextClubId = `${nextClubId}-${prev.clubs.length + 1}`;
        }
        targetClubId = nextClubId;
        createdNewClub = true;
        const resolvedCity = clubTarget?.city || linkedClubRequest?.city || 'Alger';
        const createdClub: Club = {
          id: nextClubId,
          ownerUid: identity.userId || undefined,
          name: requestedClubName,
          city: resolvedCity,
          address: effectiveDossier?.address?.trim() || resolvedCity,
          phone: effectiveDossier?.phone?.trim() || applicantPhone || '+213 00 00 00 00',
          capacity: 120,
          disciplines: roleTarget?.discipline ? [roleTarget.discipline] : [],
          openingHours: '05h00 – 24h00',
          imageUrl: linkedClubRequest?.imageUrl || DEFAULT_CLUB_IMAGE_URL,
          logoUrl: linkedClubRequest?.logoUrl || undefined,
          managerName: effectiveDossier?.managerFullName?.trim() || applicantName,
          rating: 4.8,
          worksOnHolidays: true,
          holidayHours: '09h00 – 14h00',
          moderationStatus: 'valide',
          isPublic: true,
          isVerified: dossierComplete,
          verificationStatus: dossierComplete ? 'verifie' : 'non_verifie',
          verificationDossier: effectiveDossier,
          validatedBy: PRIMARY_ADMIN_EMAIL,
          validatedAt: nowIso,
          lastUpdatedAt: nowIso,
          scheduleUpdatedAt: nowIso,
        };
        nextClubs = [...prev.clubs, createdClub];
      }

      // Persist the generated club ID on the approved request so subsequent
      // moderation/reconciliation remains idempotent and traceable.
      nextClubReqs = nextClubReqs.map((r) =>
        matchesRoleRequestUser(r, identity)
          ? { ...r, clubId: targetClubId }
          : r
      );
    } else if (effectiveRole === 'coach') {
      const isClubCoach = roleTarget?.targetType === 'club' && Boolean(roleTarget.targetId);
      const resolvedClubId = isClubCoach ? roleTarget!.targetId! : '';
      const emailNorm = normEmail(applicantEmail);
      const nameNorm = normText(applicantName);
      const existingCoach = nextCoaches.find(
        (c) =>
          (emailNorm && normEmail(c.email) === emailNorm) ||
          (nameNorm && normText(c.name) === nameNorm)
      );
      if (existingCoach) {
        linkedCoachId = existingCoach.id;
        nextCoaches = nextCoaches.map((c) =>
          c.id === existingCoach.id
            ? {
                ...c,
                status: 'valide',
                isPublic: true,
                primaryClubId: isClubCoach ? resolvedClubId || c.primaryClubId : c.primaryClubId,
                clubIds: isClubCoach ? mergeCoachClubIds(c, resolvedClubId) : c.clubIds,
                affiliationType: isClubCoach ? 'club' : c.affiliationType || 'independant',
                specialties:
                  roleTarget?.discipline &&
                  !c.specialties.includes(roleTarget.discipline)
                    ? [...c.specialties, roleTarget.discipline]
                    : c.specialties,
                validatedByClubId: isClubCoach ? resolvedClubId : c.validatedByClubId,
                validatedBy: reviewerLabel,
                validatedAt: nowIso,
                moderationReason: undefined,
              }
            : c
        );
      } else {
        const newCoachId = `coach-${Date.now()}`;
        linkedCoachId = newCoachId;
        const createdCoach: CoachProfile = {
          id: newCoachId,
          name: applicantName,
          email: applicantEmail,
          phone: applicantPhone,
          primaryClubId: resolvedClubId,
          clubIds: isClubCoach && resolvedClubId ? [resolvedClubId] : [],
          affiliationType: isClubCoach ? 'club' : 'independant',
          specialties: roleTarget?.discipline ? [roleTarget.discipline] : [],
          weeklyHoursTarget: 16,
          bio:
            roleTarget?.message ||
            (isClubCoach
              ? 'Coach validé via demande de rôle PulseClub.'
              : 'Coach Indépendant validé via demande de rôle PulseClub.'),
          worksOnHolidays: false,
          acceptsNewClients: true,
          status: 'valide',
          isPublic: true,
          validatedByClubId: isClubCoach ? resolvedClubId : undefined,
          validatedBy: reviewerLabel,
          validatedAt: nowIso,
          lastUpdatedAt: nowIso,
          scheduleUpdatedAt: nowIso,
        };
        nextCoaches = [...nextCoaches, createdCoach];
      }
    } else if (effectiveRole === 'client') {
      const resolvedClubId =
        roleTarget?.targetType === 'club' && roleTarget.targetId
          ? roleTarget.targetId
          : roleTarget?.targetType === 'coach'
          ? ''
          : prev.clubs[0]?.id || '';
      const resolvedCoachId =
        roleTarget?.targetType === 'coach' ? roleTarget.targetId : undefined;
      const emailNorm = normEmail(applicantEmail);
      const existingMember = nextMembers.find(
        (m) => emailNorm && normEmail(m.email) === emailNorm
      );
      if (existingMember) {
        linkedMemberId = existingMember.id;
        const nextClubIds = resolvedClubId
          ? mergeMemberClubIds(existingMember, resolvedClubId)
          : existingMember.clubIds;
        nextMembers = nextMembers.map((m) =>
          m.id === existingMember.id
            ? {
                ...m,
                approvalStatus: 'valide',
                clubId: m.clubId || resolvedClubId,
                clubIds: nextClubIds,
                personalCoachId: resolvedCoachId || m.personalCoachId,
                disciplines:
                  roleTarget?.discipline &&
                  !m.disciplines.includes(roleTarget.discipline)
                    ? [...m.disciplines, roleTarget.discipline]
                    : m.disciplines,
                validatedByClubId:
                  roleTarget?.targetType === 'club'
                    ? resolvedClubId
                    : m.validatedByClubId,
                validatedBy: reviewerLabel,
                validatedAt: nowIso,
                moderationReason: undefined,
                updatedAt: nowIso,
              }
            : m
        );
      } else {
        const newMemberId = `mb-role-${Date.now()}`;
        linkedMemberId = newMemberId;
        const today = nowIso.slice(0, 10);
        const endDate = new Date(Date.now() + 30 * 86400000)
          .toISOString()
          .slice(0, 10);
        const createdMember: Member = {
          id: newMemberId,
          memberCode: `MB-${Math.floor(1000 + Math.random() * 8999)}`,
          fullName: applicantName,
          email: applicantEmail,
          phone: applicantPhone,
          emergencyContact: applicantPhone,
          clubId: resolvedClubId,
          clubIds: resolvedClubId ? [resolvedClubId] : [],
          personalCoachId: resolvedCoachId,
          disciplines: roleTarget?.discipline ? [roleTarget.discipline] : [],
          planType: prev.plans[0]?.id || 'mensuel',
          startDate: today,
          endDate,
          status: 'actif',
          performanceScore: 70,
          sessionsGoalPerWeek: 3,
          createdAt: nowIso,
          approvalStatus: 'valide',
          validatedByClubId:
            roleTarget?.targetType === 'club' ? resolvedClubId : undefined,
          validatedBy: reviewerLabel,
          validatedAt: nowIso,
          updatedAt: nowIso,
        };
        nextMembers = [createdMember, ...nextMembers];
      }
    }
  }

  return {
    ok: true,
    next: {
      ...prev,
      clubs: nextClubs,
      coaches: nextCoaches,
      members: nextMembers,
      roleRequests: nextRoleReqs,
      clubRoleRequests: nextClubReqs,
    },
    grantedRole:
      status === 'valide' && effectiveRole !== 'admin'
        ? (effectiveRole as Exclude<AppRole, 'admin'>)
        : undefined,
    targetUserId: identity.userId,
    targetEmail: applicantEmail,
    targetName: targetClubDisplayName || clubTarget?.clubName || applicantName,
    targetClubId,
    createdNewClub,
    linkedCoachId,
    linkedMemberId,
  };
}

/**
 * Deletes a role request AND its linked mirror record (clubRoleRequests ↔ roleRequests)
 * so no ghost pending badges remain.
 */
export function deleteLinkedRoleRequest(
  prev: PulseClubDatabase,
  params: { source: 'club_role' | 'role_request'; requestId: string }
): PulseClubDatabase {
  const prevRoleReqs = prev.roleRequests || [];
  const prevClubReqs = prev.clubRoleRequests || [];

  if (params.source === 'club_role') {
    const target = prevClubReqs.find((r) => r.id === params.requestId);
    return {
      ...prev,
      clubRoleRequests: prevClubReqs.filter((r) => r.id !== params.requestId),
      roleRequests: target
        ? prevRoleReqs.filter(
            (r) =>
              !(
                r.requestedRole === 'club' &&
                matchesRoleRequestUser(r, { userId: target.userId, email: target.email })
              )
          )
        : prevRoleReqs,
    };
  }

  const target = prevRoleReqs.find((r) => r.id === params.requestId);
  return {
    ...prev,
    roleRequests: prevRoleReqs.filter((r) => r.id !== params.requestId),
    clubRoleRequests:
      target && target.requestedRole === 'club'
        ? prevClubReqs.filter(
            (r) =>
              !matchesRoleRequestUser(r, { userId: target.userId, email: target.email })
          )
        : prevClubReqs,
  };
}

/**
 * Marks a matching pending role request as validated when approved via a domain
 * queue (e.g. Coach Application or Enrollment Dossier).
 */
export function markMatchingPendingRoleRequestValidated(
  roleRequests: RoleChangeRequest[],
  identity: RoleRequestIdentity,
  expectedRole: 'coach' | 'client',
  reviewedBy: string,
  nowIso: string
): RoleChangeRequest[] {
  return roleRequests.map((r) => {
    if (
      r.status === 'en_attente' &&
      r.requestedRole === expectedRole &&
      matchesRoleRequestUser(r, identity)
    ) {
      return {
        ...r,
        status: 'valide',
        reviewedAt: nowIso,
        reviewedBy,
        moderationReason: undefined,
      };
    }
    return r;
  });
}

/**
 * Resolves the latest validated role granted to a user across both `roleRequests`
 * and `clubRoleRequests`. Never returns `'admin'`.
 * Guarantees an approved `'club'` (or `'coach'`/`'extra'`) request is never
 * downgraded to `'client'` or `'visiteur'` when hydrating from stale cloud prefs.
 */
export function resolveApprovedRoleForUser(
  roleRequests: RoleChangeRequest[],
  clubRoleRequests: ClubRoleRequest[],
  identity: RoleRequestIdentity
): Exclude<AppRole, 'admin'> | null {
  let latestRole: Exclude<AppRole, 'admin'> | null = null;
  let latestTime = '';

  for (const r of roleRequests) {
    if (r.status !== 'valide') continue;
    if (r.requestedRole === 'admin') continue;
    if (!matchesRoleRequestUser(r, identity)) continue;
    const ts = r.reviewedAt || r.requestedAt || '';
    if (!latestRole || ts >= latestTime) {
      latestRole = r.requestedRole as Exclude<AppRole, 'admin'>;
      latestTime = ts;
    }
  }

  for (const cr of clubRoleRequests) {
    if (cr.status !== 'valide') continue;
    if (!matchesRoleRequestUser(cr, identity)) continue;
    const ts = cr.reviewedAt || cr.requestedAt || '';
    if (!latestRole || ts >= latestTime) {
      latestRole = 'club';
      latestTime = ts;
    }
  }

  return latestRole;
}
