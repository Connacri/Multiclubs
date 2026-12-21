import type {
  AdminView,
  AppRole,
  ClientView,
  PulseClubDatabase,
} from '../types/pulseclub';
import { PRIMARY_ADMIN_EMAIL } from './governance';

export type PendingApprovalKind =
  | 'new_club'
  | 'club_role'
  | 'role_change'
  | 'ad_moderation'
  | 'coach_application'
  | 'pending_coach'
  | 'pending_member'
  | 'enrollment'
  | 'membership_club_slot'
  | 'membership_coach'
  | 'cash_order'
  | 'feedback'
  | 'match_proposal'
  | 'my_club_pending'
  | 'my_ad_pending'
  | 'my_role_pending'
  | 'my_enrollment_pending'
  | 'my_membership_pending'
  | 'my_coach_app_pending';

export interface PendingApprovalItem {
  id: string;
  kind: PendingApprovalKind;
  title: string;
  description: string;
  count: number;
  severity: 'urgent' | 'action' | 'info';
  direction: 'to_validate' | 'awaiting_other';
  validatorLabel: string;
  previewNames: string[];
  targetAdminView?: AdminView;
  targetClientView?: ClientView;
  governanceTab?: 'validations' | 'freshness' | 'people' | 'content';
  coachHubManagerTab?: 'applications' | 'suggestions' | 'requests';
  coachHubCoachTab?: 'join' | 'profile' | 'slots' | 'masterclass' | 'requests';
  ctaLabel: string;
}

export interface PendingApprovalsContext {
  role: AppRole;
  isPrimaryAdmin?: boolean;
  isAdmin?: boolean;
  activeClubId?: string;
  activeCoachId?: string;
  activeMemberId?: string;
  userId?: string;
  userEmail?: string | null;
}

export interface PendingApprovalsSummary {
  items: PendingApprovalItem[];
  toValidateItems: PendingApprovalItem[];
  awaitingItems: PendingApprovalItem[];
  toValidateCount: number;
  awaitingCount: number;
  urgentCount: number;
  totalCount: number;
  byAdminView: Partial<Record<AdminView | 'organizer', number>>;
}

function normEmail(email?: string | null): string {
  return (email || '').trim().toLowerCase();
}

function takePreview(values: Array<string | undefined | null>, max = 3): string[] {
  return values
    .map((v) => (v || '').trim())
    .filter(Boolean)
    .slice(0, max);
}

function matchesIdentity(
  candidate: { userId?: string; email?: string; memberId?: string },
  ctx: { userId?: string; userEmail?: string | null; activeMemberId?: string }
): boolean {
  if (ctx.userId && candidate.userId) {
    return candidate.userId === ctx.userId;
  }
  const email = normEmail(ctx.userEmail);
  if (email && candidate.email && normEmail(candidate.email) === email) return true;
  if (ctx.activeMemberId && candidate.memberId && candidate.memberId === ctx.activeMemberId) {
    return true;
  }
  return false;
}

export function buildPendingApprovalsSummary(
  db: PulseClubDatabase,
  ctx: PendingApprovalsContext
): PendingApprovalsSummary {
  const clubs = db.clubs || [];
  const coaches = db.coaches || [];
  const members = db.members || [];
  const ads = db.ads || [];
  const clubRoleRequests = db.clubRoleRequests || [];
  const roleRequests = db.roleRequests || [];
  const coachApps = db.coachApplications || [];
  const enrollments = db.enrollments || [];
  const membershipRequests = db.membershipCoachingRequests || [];
  const catalogOrders = db.catalogOrders || [];
  const feedbacks = db.feedbacks || [];
  const matchRequests = db.matchRequests || [];

  const clubMap = new Map(clubs.map((c) => [c.id, c.name]));
  const coachMap = new Map(coaches.map((c) => [c.id, c.name]));
  const items: PendingApprovalItem[] = [];

  const primaryFounderLabel = `Fondateur (${PRIMARY_ADMIN_EMAIL})`;
  const clubLabel = (clubId?: string) =>
    (clubId && clubMap.get(clubId)) || 'Direction du club';

  const isClubScoped = (targetClubId?: string) => {
    if (!ctx.activeClubId || !targetClubId) return false;
    return targetClubId === ctx.activeClubId;
  };

  const normText = (val?: string | null) => (val || '').trim().toLowerCase();

  // Deduplicate legacy pending clubRoleRequests (by applicant + clubId or clubName)
  const seenPendingClubReqKeys = new Set<string>();
  const dedupedPendingClubRoles = clubRoleRequests.filter((r) => {
    if (r.status !== 'en_attente') return false;
    const idKey = r.userId || normEmail(r.email);
    const idPair = idKey && r.clubId ? `${idKey}::id::${normText(r.clubId)}` : '';
    const namePair = idKey && r.clubName ? `${idKey}::name::${normText(r.clubName)}` : '';
    if ((idPair && seenPendingClubReqKeys.has(idPair)) || (namePair && seenPendingClubReqKeys.has(namePair))) {
      return false;
    }
    if (idPair) seenPendingClubReqKeys.add(idPair);
    if (namePair) seenPendingClubReqKeys.add(namePair);
    return true;
  });

  // Track already-validated role approvals so stale duplicate pending requests never resurface
  const validatedRoleKeys = new Set<string>();
  const validatedClubRoleKeys = new Set<string>();
  for (const r of roleRequests) {
    if (r.status !== 'valide') continue;
    const idKey = r.userId || normEmail(r.email);
    if (idKey) validatedRoleKeys.add(`${idKey}::${r.requestedRole}`);
  }
  for (const cr of clubRoleRequests) {
    if (cr.status !== 'valide') continue;
    const idKey = cr.userId || normEmail(cr.email);
    if (!idKey) continue;
    if (cr.clubId) validatedClubRoleKeys.add(`${idKey}::id::${normText(cr.clubId)}`);
    if (cr.clubName) validatedClubRoleKeys.add(`${idKey}::name::${normText(cr.clubName)}`);
  }

  const isClubRoleRequestStale = (r: {
    userId?: string;
    email?: string;
    clubId?: string;
    clubName?: string;
  }) => {
    const idKey = r.userId || normEmail(r.email);
    if (!idKey) return false;
    const idPair = r.clubId ? `${idKey}::id::${normText(r.clubId)}` : '';
    const namePair = r.clubName ? `${idKey}::name::${normText(r.clubName)}` : '';
    return Boolean(
      (idPair && validatedClubRoleKeys.has(idPair)) ||
        (namePair && validatedClubRoleKeys.has(namePair))
    );
  };

  // Track already-validated coaches and members to suppress stale duplicate applications/enrollments
  const validatedCoachKeys = new Set<string>();
  for (const co of coaches) {
    if (co.status !== 'valide') continue;
    const email = normEmail(co.email);
    const name = normText(co.name);
    if (email) validatedCoachKeys.add(`${co.primaryClubId || '*'}::${email}`);
    if (name) validatedCoachKeys.add(`${co.primaryClubId || '*'}::${name}`);
  }
  const validatedMemberIds = new Set<string>();
  const validatedMemberKeys = new Set<string>();
  for (const m of members) {
    if (m.approvalStatus !== 'valide') continue;
    validatedMemberIds.add(m.id);
    const email = normEmail(m.email);
    if (email) validatedMemberKeys.add(`${m.clubId || '*'}::${email}`);
  }
  const validatedEnrollmentMemberIds = new Set<string>();
  const validatedEnrollmentKeys = new Set<string>();
  for (const e of enrollments) {
    if (e.status !== 'valide') continue;
    if (e.memberId) validatedEnrollmentMemberIds.add(e.memberId);
    const email = normEmail(e.email);
    if (email) validatedEnrollmentKeys.add(`${e.clubId || '*'}::${email}`);
  }

  const isCoachAppAlreadyValidated = (a: { clubId?: string; email?: string; coachName?: string }) => {
    const email = normEmail(a.email);
    const name = normText(a.coachName);
    const cid = a.clubId || '*';
    return Boolean(
      (email && (validatedCoachKeys.has(`${cid}::${email}`) || validatedCoachKeys.has(`*::${email}`))) ||
        (name && (validatedCoachKeys.has(`${cid}::${name}`) || validatedCoachKeys.has(`*::${name}`)))
    );
  };

  const isEnrollmentAlreadyValidated = (e: { memberId?: string; clubId?: string; email?: string }) => {
    if (e.memberId && validatedMemberIds.has(e.memberId)) return true;
    const email = normEmail(e.email);
    const cid = e.clubId || '*';
    return Boolean(
      email && (validatedMemberKeys.has(`${cid}::${email}`) || validatedMemberKeys.has(`*::${email}`))
    );
  };

  const isMemberAlreadyValidatedViaEnrollment = (m: { id: string; clubId?: string; email?: string }) => {
    if (validatedEnrollmentMemberIds.has(m.id)) return true;
    const email = normEmail(m.email);
    const cid = m.clubId || '*';
    return Boolean(
      email && (validatedEnrollmentKeys.has(`${cid}::${email}`) || validatedEnrollmentKeys.has(`*::${email}`))
    );
  };

  const isRoleRequestStale = (r: { userId?: string; email?: string; requestedRole: AppRole }) => {
    const idKey = r.userId || normEmail(r.email);
    return Boolean(idKey && validatedRoleKeys.has(`${idKey}::${r.requestedRole}`));
  };

  if (ctx.role === 'admin') {
    const canFounderApprove = Boolean(ctx.isPrimaryAdmin);
    const founderDirection: PendingApprovalItem['direction'] = canFounderApprove
      ? 'to_validate'
      : 'awaiting_other';
    const founderSeverity: PendingApprovalItem['severity'] = canFounderApprove
      ? 'urgent'
      : 'info';
    const founderValidator = canFounderApprove
      ? 'Vous (Fondateur)'
      : primaryFounderLabel;

    // 1. New clubs awaiting public validation (Founder only)
    if (canFounderApprove) {
      const pendingClubs = clubs.filter((c) => c.moderationStatus === 'en_attente');
      if (pendingClubs.length > 0) {
        items.push({
          id: 'new_club',
          kind: 'new_club',
          title:
            pendingClubs.length > 1
              ? 'Nouveaux clubs à valider'
              : 'Nouveau club à valider',
          description: 'Validation publique requise avant affichage dans l’annuaire.',
          count: pendingClubs.length,
          severity: founderSeverity,
          direction: founderDirection,
          validatorLabel: founderValidator,
          previewNames: takePreview(pendingClubs.map((c) => c.name)),
          targetAdminView: 'governance',
          governanceTab: 'validations',
          ctaLabel: 'Valider',
        });
      }

      // 2. Club role requests (Founder only, deduplicated against duplicate entries & already-validated records)
      const pendingClubRoles = dedupedPendingClubRoles.filter(
        (r) => !isClubRoleRequestStale(r)
      );
      if (pendingClubRoles.length > 0) {
        items.push({
          id: 'club_role',
          kind: 'club_role',
          title:
            pendingClubRoles.length > 1
              ? 'Demandes d’accès Club'
              : 'Demande d’accès Club',
          description: 'Nouveaux responsables demandant la gestion d’un club.',
          count: pendingClubRoles.length,
          severity: founderSeverity,
          direction: founderDirection,
          validatorLabel: founderValidator,
          previewNames: takePreview(
            pendingClubRoles.map((r) => `${r.applicantName} · ${r.clubName}`)
          ),
          targetAdminView: 'governance',
          governanceTab: 'validations',
          ctaLabel: 'Examiner',
        });
      }
    }

    // 3. Other role change requests (deduplicated against clubRoleRequests & already-validated roles)
    const pendingOtherRoles = roleRequests.filter(
      (r) =>
        r.status === 'en_attente' &&
        r.requestedRole !== 'club' &&
        r.requestedRole !== 'visiteur' &&
        r.requestedRole !== 'admin' &&
        !isRoleRequestStale(r)
    );
    if (pendingOtherRoles.length > 0) {
      items.push({
        id: 'role_change',
        kind: 'role_change',
        title:
          pendingOtherRoles.length > 1
            ? 'Demandes de changement de rôle'
            : 'Demande de changement de rôle',
        description: 'Passage vers Coach, Adhérent ou Extra à valider.',
        count: pendingOtherRoles.length,
        severity: 'action',
        direction: 'to_validate',
        validatorLabel: canFounderApprove ? 'Vous / Admin' : 'Équipe Admin',
        previewNames: takePreview(
          pendingOtherRoles.map((r) => `${r.applicantName} → ${r.requestedRole}`)
        ),
        targetAdminView: 'governance',
        governanceTab: 'validations',
        ctaLabel: 'Traiter',
      });
    }

    // 4. Ads awaiting moderation (Founder only)
    if (canFounderApprove) {
      const pendingAds = ads.filter((a) => a.status === 'en_attente');
      if (pendingAds.length > 0) {
        items.push({
          id: 'ad_moderation',
          kind: 'ad_moderation',
          title:
            pendingAds.length > 1
              ? 'Publicités à modérer'
              : 'Publicité à modérer',
          description: 'Campagnes soumises avant diffusion sur les accueils.',
          count: pendingAds.length,
          severity: 'action',
          direction: founderDirection,
          validatorLabel: founderValidator,
          previewNames: takePreview(pendingAds.map((a) => a.title)),
          targetAdminView: 'governance',
          governanceTab: 'validations',
          ctaLabel: 'Modérer',
        });
      }
    }

    // 5. Coach applications (skip if matching coach profile is already validated)
    const pendingCoachApps = coachApps.filter(
      (a) => a.status === 'en_attente' && !isCoachAppAlreadyValidated(a)
    );
    if (pendingCoachApps.length > 0) {
      items.push({
        id: 'coach_application',
        kind: 'coach_application',
        title:
          pendingCoachApps.length > 1
            ? 'Candidatures coachs en attente'
            : 'Candidature coach en attente',
        description: 'Dossiers soumis aux clubs pour validation.',
        count: pendingCoachApps.length,
        severity: 'action',
        direction: 'to_validate',
        validatorLabel: 'Club / Admin',
        previewNames: takePreview(pendingCoachApps.map((a) => a.coachName)),
        targetAdminView: 'coach_hub',
        coachHubManagerTab: 'applications',
        ctaLabel: 'Examiner',
      });
    }

    // 6. Coach profiles awaiting validation
    const pendingCoaches = coaches.filter((c) => c.status === 'en_attente');
    if (pendingCoaches.length > 0) {
      items.push({
        id: 'pending_coach',
        kind: 'pending_coach',
        title:
          pendingCoaches.length > 1
            ? 'Profils coachs à activer'
            : 'Profil coach à activer',
        description: 'Activation requise avant visibilité publique.',
        count: pendingCoaches.length,
        severity: 'action',
        direction: 'to_validate',
        validatorLabel: 'Club / Admin',
        previewNames: takePreview(pendingCoaches.map((c) => c.name)),
        targetAdminView: 'governance',
        governanceTab: 'people',
        ctaLabel: 'Valider',
      });
    }

    // 7. Enrollments awaiting review (skip if matching member is already validated)
    const pendingEnrollments = enrollments.filter(
      (e) => (e.status === 'en_attente' || e.status === 'en_revue') && !isEnrollmentAlreadyValidated(e)
    );
    if (pendingEnrollments.length > 0) {
      items.push({
        id: 'enrollment',
        kind: 'enrollment',
        title:
          pendingEnrollments.length > 1
            ? 'Inscriptions & dossiers à vérifier'
            : 'Inscription / dossier à vérifier',
        description: 'Pièces justificatives et assurances en attente.',
        count: pendingEnrollments.length,
        severity: 'action',
        direction: 'to_validate',
        validatorLabel: 'Club / Admin',
        previewNames: takePreview(pendingEnrollments.map((e) => e.fullName)),
        targetAdminView: 'enrollments',
        ctaLabel: 'Vérifier',
      });
    }

    // 8. Members awaiting approval (skip if matching enrollment is already validated)
    const pendingMembers = members.filter(
      (m) =>
        (m.status === 'en_attente' || m.approvalStatus === 'en_attente') &&
        !isMemberAlreadyValidatedViaEnrollment(m)
    );
    if (pendingMembers.length > 0) {
      items.push({
        id: 'pending_member',
        kind: 'pending_member',
        title:
          pendingMembers.length > 1
            ? 'Adhérents en attente'
            : 'Adhérent en attente',
        description: 'Comptes adhérents à approuver.',
        count: pendingMembers.length,
        severity: 'action',
        direction: 'to_validate',
        validatorLabel: 'Club / Admin',
        previewNames: takePreview(pendingMembers.map((m) => m.fullName)),
        targetAdminView: 'governance',
        governanceTab: 'people',
        ctaLabel: 'Approuver',
      });
    }

    // 9. Membership / club-slot requests awaiting club decision
    const pendingClubSlotReqs = membershipRequests.filter(
      (r) =>
        r.status === 'en_attente' &&
        (r.requestKind === 'club_slot' || r.requestKind === 'club_assigned_coach')
    );
    if (pendingClubSlotReqs.length > 0) {
      items.push({
        id: 'membership_club_slot',
        kind: 'membership_club_slot',
        title:
          pendingClubSlotReqs.length > 1
            ? 'Demandes créneau / coach attribué'
            : 'Demande créneau / coach attribué',
        description: 'Demandes d’adhérents en attente de validation club.',
        count: pendingClubSlotReqs.length,
        severity: 'action',
        direction: 'to_validate',
        validatorLabel: 'Club / Admin',
        previewNames: takePreview(pendingClubSlotReqs.map((r) => r.applicantName)),
        targetAdminView: 'enrollments',
        ctaLabel: 'Traiter',
      });
    }

    // 10. Direct/assigned coach requests awaiting coach acceptance
    const pendingCoachReqs = membershipRequests.filter(
      (r) =>
        (r.requestKind === 'direct_coach' && r.status === 'en_attente') ||
        r.status === 'en_attente_coach'
    );
    if (pendingCoachReqs.length > 0) {
      items.push({
        id: 'membership_coach',
        kind: 'membership_coach',
        title:
          pendingCoachReqs.length > 1
            ? 'Demandes en attente de coach'
            : 'Demande en attente de coach',
        description: 'Confirmation attendue par les coachs concernés.',
        count: pendingCoachReqs.length,
        severity: 'info',
        direction: 'awaiting_other',
        validatorLabel: 'Coachs concernés',
        previewNames: takePreview(pendingCoachReqs.map((r) => r.applicantName)),
        targetAdminView: 'coach_hub',
        coachHubManagerTab: 'requests',
        ctaLabel: 'Suivre',
      });
    }

    // 11. Cash catalog orders awaiting confirmation
    const pendingCashOrders = catalogOrders.filter((o) => o.status === 'en_attente_cash');
    if (pendingCashOrders.length > 0) {
      items.push({
        id: 'cash_order',
        kind: 'cash_order',
        title:
          pendingCashOrders.length > 1
            ? 'Commandes cash à encaisser'
            : 'Commande cash à encaisser',
        description: 'Paiements boutique à confirmer au comptoir.',
        count: pendingCashOrders.length,
        severity: 'action',
        direction: 'to_validate',
        validatorLabel: 'Admin / Caisse',
        previewNames: takePreview(pendingCashOrders.map((o) => o.itemTitle)),
        targetAdminView: 'catalog',
        ctaLabel: 'Encaisser',
      });
    }

    // 12. New feedbacks / reports
    const newFeedbacks = feedbacks.filter((f) => f.status === 'nouveau');
    if (newFeedbacks.length > 0) {
      items.push({
        id: 'feedback',
        kind: 'feedback',
        title:
          newFeedbacks.length > 1
            ? 'Nouveaux signalements & avis'
            : 'Nouveau signalement / avis',
        description: 'Retours utilisateurs non traités.',
        count: newFeedbacks.length,
        severity: 'info',
        direction: 'to_validate',
        validatorLabel: 'Équipe Admin',
        previewNames: takePreview(newFeedbacks.map((f) => f.title)),
        targetAdminView: 'feedback',
        ctaLabel: 'Lire',
      });
    }
  } else if (ctx.role === 'club') {
    const activeClub = ctx.activeClubId
      ? clubs.find((c) => c.id === ctx.activeClubId)
      : undefined;
    const activeClubLabel = activeClub?.name || 'Votre club';

    // Club's own items to validate (deduplicated against already-validated profiles)
    const clubCoachApps = coachApps.filter(
      (a) =>
        a.status === 'en_attente' &&
        isClubScoped(a.clubId) &&
        !isCoachAppAlreadyValidated(a)
    );
    if (clubCoachApps.length > 0) {
      items.push({
        id: 'coach_application',
        kind: 'coach_application',
        title:
          clubCoachApps.length > 1
            ? 'Candidatures coachs reçues'
            : 'Candidature coach reçue',
        description: `Dossiers à accepter ou refuser pour ${activeClubLabel}.`,
        count: clubCoachApps.length,
        severity: 'urgent',
        direction: 'to_validate',
        validatorLabel: `Vous (${activeClubLabel})`,
        previewNames: takePreview(clubCoachApps.map((a) => a.coachName)),
        targetAdminView: 'coach_hub',
        coachHubManagerTab: 'applications',
        ctaLabel: 'Examiner',
      });
    }

    const clubMembershipReqs = membershipRequests.filter(
      (r) =>
        r.status === 'en_attente' &&
        (r.requestKind === 'club_slot' || r.requestKind === 'club_assigned_coach') &&
        isClubScoped(r.clubId)
    );
    if (clubMembershipReqs.length > 0) {
      items.push({
        id: 'membership_club_slot',
        kind: 'membership_club_slot',
        title:
          clubMembershipReqs.length > 1
            ? 'Demandes créneau & coaching'
            : 'Demande créneau / coaching',
        description: 'À valider ou attribuer à un coach du club.',
        count: clubMembershipReqs.length,
        severity: 'urgent',
        direction: 'to_validate',
        validatorLabel: `Vous (${activeClubLabel})`,
        previewNames: takePreview(clubMembershipReqs.map((r) => r.applicantName)),
        targetAdminView: 'coach_hub',
        coachHubManagerTab: 'requests',
        ctaLabel: 'Valider',
      });
    }

    const clubEnrollments = enrollments.filter(
      (e) =>
        (e.status === 'en_attente' || e.status === 'en_revue') &&
        isClubScoped(e.clubId) &&
        !isEnrollmentAlreadyValidated(e)
    );
    if (clubEnrollments.length > 0) {
      items.push({
        id: 'enrollment',
        kind: 'enrollment',
        title:
          clubEnrollments.length > 1
            ? 'Dossiers d’inscription à valider'
            : 'Dossier d’inscription à valider',
        description: 'Justificatifs et assurances des futurs adhérents.',
        count: clubEnrollments.length,
        severity: 'action',
        direction: 'to_validate',
        validatorLabel: `Vous (${activeClubLabel})`,
        previewNames: takePreview(clubEnrollments.map((e) => e.fullName)),
        targetAdminView: 'enrollments',
        ctaLabel: 'Vérifier',
      });
    }

    const clubPendingMembers = members.filter(
      (m) =>
        (m.status === 'en_attente' || m.approvalStatus === 'en_attente') &&
        isClubScoped(m.clubId) &&
        !isMemberAlreadyValidatedViaEnrollment(m)
    );
    if (clubPendingMembers.length > 0) {
      items.push({
        id: 'pending_member',
        kind: 'pending_member',
        title:
          clubPendingMembers.length > 1
            ? 'Adhérents en attente d’accord'
            : 'Adhérent en attente d’accord',
        description: 'Membres inscrits en attente de validation du club.',
        count: clubPendingMembers.length,
        severity: 'action',
        direction: 'to_validate',
        validatorLabel: `Vous (${activeClubLabel})`,
        previewNames: takePreview(clubPendingMembers.map((m) => m.fullName)),
        targetAdminView: 'members',
        ctaLabel: 'Approuver',
      });
    }

    const clubPendingCoaches = coaches.filter(
      (c) => c.status === 'en_attente' && isClubScoped(c.primaryClubId)
    );
    if (clubPendingCoaches.length > 0) {
      items.push({
        id: 'pending_coach',
        kind: 'pending_coach',
        title:
          clubPendingCoaches.length > 1
            ? 'Coachs en attente d’activation'
            : 'Coach en attente d’activation',
        description: 'Rattachement au club à confirmer.',
        count: clubPendingCoaches.length,
        severity: 'action',
        direction: 'to_validate',
        validatorLabel: `Vous (${activeClubLabel})`,
        previewNames: takePreview(clubPendingCoaches.map((c) => c.name)),
        targetAdminView: 'coach_hub',
        coachHubManagerTab: 'applications',
        ctaLabel: 'Examiner',
      });
    }

    const clubRoleChangeReqs = roleRequests.filter(
      (r) =>
        r.status === 'en_attente' &&
        r.requestedRole !== 'club' &&
        r.requestedRole !== 'visiteur' &&
        r.requestedRole !== 'admin' &&
        !isRoleRequestStale(r) &&
        r.targetType === 'club' &&
        Boolean(ctx.activeClubId && r.targetId === ctx.activeClubId)
    );
    if (clubRoleChangeReqs.length > 0) {
      items.push({
        id: 'role_change',
        kind: 'role_change',
        title:
          clubRoleChangeReqs.length > 1
            ? 'Demandes de rôle vers votre club'
            : 'Demande de rôle vers votre club',
        description: 'Membres ou coachs demandant un rattachement.',
        count: clubRoleChangeReqs.length,
        severity: 'action',
        direction: 'to_validate',
        validatorLabel: `Vous (${activeClubLabel})`,
        previewNames: takePreview(
          clubRoleChangeReqs.map((r) => `${r.applicantName} → ${r.requestedRole}`)
        ),
        targetAdminView: 'notifications',
        ctaLabel: 'Voir',
      });
    }

    const clubCashOrders = catalogOrders.filter(
      (o) => o.status === 'en_attente_cash' && isClubScoped(o.clubId)
    );
    if (clubCashOrders.length > 0) {
      items.push({
        id: 'cash_order',
        kind: 'cash_order',
        title:
          clubCashOrders.length > 1
            ? 'Commandes cash à encaisser'
            : 'Commande cash à encaisser',
        description: 'Retraits boutique à encaisser à l’accueil.',
        count: clubCashOrders.length,
        severity: 'action',
        direction: 'to_validate',
        validatorLabel: `Accueil ${activeClubLabel}`,
        previewNames: takePreview(clubCashOrders.map((o) => o.itemTitle)),
        targetAdminView: 'catalog',
        ctaLabel: 'Encaisser',
      });
    }

    // Club items awaiting Founder validation (do NOT double-count club + matching clubRoleRequest)
    const myPendingClubRoleReqs = dedupedPendingClubRoles.filter(
      (r) => matchesIdentity(r, ctx) && !isClubRoleRequestStale(r)
    );
    const activeClubPending = activeClub?.moderationStatus === 'en_attente';
    const hasMatchingClubReqForActive =
      Boolean(activeClub) &&
      myPendingClubRoleReqs.some(
        (r) =>
          r.clubId === activeClub?.id ||
          (activeClub?.name && r.clubName.trim().toLowerCase() === activeClub.name.trim().toLowerCase())
      );
    const awaitingFounderClub =
      myPendingClubRoleReqs.length + (activeClubPending && !hasMatchingClubReqForActive ? 1 : 0);
    if (awaitingFounderClub > 0) {
      items.push({
        id: 'my_club_pending',
        kind: 'my_club_pending',
        title: 'Validation publique de votre club',
        description: 'Votre demande de club est en cours de vérification.',
        count: awaitingFounderClub,
        severity: 'info',
        direction: 'awaiting_other',
        validatorLabel: primaryFounderLabel,
        previewNames: takePreview([activeClub?.name]),
        targetAdminView: 'clubs',
        ctaLabel: 'Suivre',
      });
    }

    const clubPendingAds = ads.filter(
      (a) => a.status === 'en_attente' && isClubScoped(a.clubId)
    );
    if (clubPendingAds.length > 0) {
      items.push({
        id: 'my_ad_pending',
        kind: 'my_ad_pending',
        title:
          clubPendingAds.length > 1
            ? 'Publicités en attente de modération'
            : 'Publicité en attente de modération',
        description: 'En attente de publication par le Fondateur.',
        count: clubPendingAds.length,
        severity: 'info',
        direction: 'awaiting_other',
        validatorLabel: primaryFounderLabel,
        previewNames: takePreview(clubPendingAds.map((a) => a.title)),
        targetAdminView: 'ads',
        ctaLabel: 'Voir',
      });
    }
  } else if (ctx.role === 'coach') {
    const activeCoach = ctx.activeCoachId
      ? coaches.find((c) => c.id === ctx.activeCoachId)
      : undefined;
    const activeCoachLabel = activeCoach?.name || 'Vous (Coach)';

    // Coach items to accept (strictly assigned to this coach)
    const myCoachReqs = membershipRequests.filter((r) => {
      const targetCoachId = r.assignedCoachId || r.requestedCoachId;
      const matchesCoach = Boolean(
        ctx.activeCoachId && targetCoachId && targetCoachId === ctx.activeCoachId
      );
      if (!matchesCoach) return false;
      return (
        (r.requestKind === 'direct_coach' && r.status === 'en_attente') ||
        r.status === 'en_attente_coach'
      );
    });
    if (myCoachReqs.length > 0) {
      items.push({
        id: 'membership_coach',
        kind: 'membership_coach',
        title:
          myCoachReqs.length > 1
            ? 'Demandes de coaching à accepter'
            : 'Demande de coaching à accepter',
        description: 'Adhérents en attente de votre confirmation.',
        count: myCoachReqs.length,
        severity: 'urgent',
        direction: 'to_validate',
        validatorLabel: activeCoachLabel,
        previewNames: takePreview(myCoachReqs.map((r) => r.applicantName)),
        targetAdminView: 'coach_hub',
        coachHubCoachTab: 'requests',
        ctaLabel: 'Répondre',
      });
    }

    // Coach's own submitted applications awaiting club validation
    const myPendingApps = coachApps.filter((a) => {
      if (a.status !== 'en_attente' || isCoachAppAlreadyValidated(a)) return false;
      const sameEmail = normEmail(ctx.userEmail) && normEmail(a.email) === normEmail(ctx.userEmail);
      const sameName = activeCoach?.name && a.coachName === activeCoach.name;
      return Boolean(sameEmail || sameName);
    });
    if (myPendingApps.length > 0) {
      const targetClubNames = myPendingApps.map((a) => clubLabel(a.clubId));
      items.push({
        id: 'my_coach_app_pending',
        kind: 'my_coach_app_pending',
        title:
          myPendingApps.length > 1
            ? 'Candidatures clubs en attente'
            : 'Candidature club en attente',
        description: 'En cours d’examen par la direction du club ciblé.',
        count: myPendingApps.length,
        severity: 'info',
        direction: 'awaiting_other',
        validatorLabel: takePreview(targetClubNames, 2).join(', ') || 'Direction du club',
        previewNames: takePreview(targetClubNames),
        targetAdminView: 'coach_hub',
        coachHubCoachTab: 'join',
        ctaLabel: 'Suivre',
      });
    }

    if (activeCoach?.status === 'en_attente') {
      items.push({
        id: 'my_role_pending',
        kind: 'my_role_pending',
        title: 'Profil coach en attente de validation',
        description: 'Activation requise avant affichage public.',
        count: 1,
        severity: 'info',
        direction: 'awaiting_other',
        validatorLabel: clubLabel(activeCoach.primaryClubId),
        previewNames: [activeCoach.name],
        targetAdminView: 'profile',
        ctaLabel: 'Voir',
      });
    }
  } else if (ctx.role === 'client') {
    const activeMember = ctx.activeMemberId
      ? members.find((m) => m.id === ctx.activeMemberId)
      : undefined;
    const memberIdentity = {
      userId: ctx.userId,
      userEmail: ctx.userEmail || activeMember?.email,
      activeMemberId: activeMember?.id,
    };

    // Match proposals awaiting this member's acceptance
    const incomingMatches = matchRequests.filter(
      (m) => m.status === 'propose' && activeMember && m.partnerMemberId === activeMember.id
    );
    if (incomingMatches.length > 0) {
      items.push({
        id: 'match_proposal',
        kind: 'match_proposal',
        title:
          incomingMatches.length > 1
            ? 'Propositions de match à accepter'
            : 'Proposition de match à accepter',
        description: 'Des partenaires vous invitent à jouer.',
        count: incomingMatches.length,
        severity: 'urgent',
        direction: 'to_validate',
        validatorLabel: 'Vous (Adhérent)',
        previewNames: takePreview(incomingMatches.map((m) => m.creatorName)),
        targetClientView: 'innovation',
        ctaLabel: 'Accepter',
      });
    }

    // Member's own pending coaching/slot requests
    const myPendingMemberships = membershipRequests.filter(
      (r) =>
        (r.status === 'en_attente' || r.status === 'en_attente_coach') &&
        matchesIdentity(r, memberIdentity)
    );
    if (myPendingMemberships.length > 0) {
      const first = myPendingMemberships[0];
      const validator =
        first.status === 'en_attente_coach' || first.requestKind === 'direct_coach'
          ? coachMap.get(first.assignedCoachId || first.requestedCoachId || '') || 'Coach demandé'
          : clubLabel(first.clubId);
      items.push({
        id: 'my_membership_pending',
        kind: 'my_membership_pending',
        title:
          myPendingMemberships.length > 1
            ? 'Vos demandes d’adhésion / coaching'
            : 'Votre demande d’adhésion / coaching',
        description: 'En attente de réponse.',
        count: myPendingMemberships.length,
        severity: 'info',
        direction: 'awaiting_other',
        validatorLabel: validator,
        previewNames: takePreview(
          myPendingMemberships.map((r) =>
            r.requestKind === 'club_slot' ? clubLabel(r.clubId) : r.discipline || 'Coaching'
          )
        ),
        targetClientView: 'enrollment',
        ctaLabel: 'Suivre',
      });
    }

    // Member's own pending enrollment dossier
    const myPendingEnrollments = enrollments.filter(
      (e) =>
        (e.status === 'en_attente' || e.status === 'en_revue') &&
        !isEnrollmentAlreadyValidated(e) &&
        matchesIdentity({ email: e.email, memberId: e.memberId }, memberIdentity)
    );
    if (myPendingEnrollments.length > 0) {
      items.push({
        id: 'my_enrollment_pending',
        kind: 'my_enrollment_pending',
        title: 'Dossier d’inscription en cours d’examen',
        description: 'Validation de vos justificatifs et assurance.',
        count: myPendingEnrollments.length,
        severity: 'info',
        direction: 'awaiting_other',
        validatorLabel: clubLabel(myPendingEnrollments[0].clubId),
        previewNames: takePreview(myPendingEnrollments.map((e) => e.referenceCode)),
        targetClientView: 'enrollment',
        ctaLabel: 'Voir',
      });
    }

    // Pending role/club requests by this user
    const myPendingClubRoles = dedupedPendingClubRoles.filter(
      (r) => !isClubRoleRequestStale(r) && matchesIdentity(r, memberIdentity)
    );
    const myPendingOtherRoles = roleRequests.filter(
      (r) =>
        r.status === 'en_attente' &&
        r.requestedRole !== 'club' &&
        r.requestedRole !== 'visiteur' &&
        r.requestedRole !== 'admin' &&
        !isRoleRequestStale(r) &&
        matchesIdentity(r, memberIdentity)
    );
    if (myPendingClubRoles.length > 0) {
      items.push({
        id: 'my_club_pending',
        kind: 'my_club_pending',
        title: 'Demande de création / rôle Club envoyée',
        description: 'En attente de validation du Fondateur.',
        count: myPendingClubRoles.length,
        severity: 'info',
        direction: 'awaiting_other',
        validatorLabel: primaryFounderLabel,
        previewNames: takePreview(myPendingClubRoles.map((r) => r.clubName)),
        targetClientView: 'profile',
        ctaLabel: 'Suivre',
      });
    }
    if (myPendingOtherRoles.length > 0) {
      items.push({
        id: 'my_role_pending',
        kind: 'my_role_pending',
        title: 'Demande de changement de rôle en attente',
        description: 'Votre demande est en cours de validation.',
        count: myPendingOtherRoles.length,
        severity: 'info',
        direction: 'awaiting_other',
        validatorLabel: 'Équipe Admin / Club',
        previewNames: takePreview(myPendingOtherRoles.map((r) => r.requestedRole)),
        targetClientView: 'profile',
        ctaLabel: 'Suivre',
      });
    }
  } else {
    // 'extra' or 'visiteur'
    const myPendingClubRoles = dedupedPendingClubRoles.filter(
      (r) => !isClubRoleRequestStale(r) && matchesIdentity(r, ctx)
    );
    if (myPendingClubRoles.length > 0) {
      items.push({
        id: 'my_club_pending',
        kind: 'my_club_pending',
        title: 'Demande de rôle Club en attente',
        description: 'Votre demande sera traitée par le Fondateur.',
        count: myPendingClubRoles.length,
        severity: 'info',
        direction: 'awaiting_other',
        validatorLabel: primaryFounderLabel,
        previewNames: takePreview(myPendingClubRoles.map((r) => r.clubName)),
        targetAdminView: 'profile',
        ctaLabel: 'Suivre',
      });
    }

    const myPendingOtherRoles = roleRequests.filter(
      (r) =>
        r.status === 'en_attente' &&
        r.requestedRole !== 'club' &&
        r.requestedRole !== 'visiteur' &&
        r.requestedRole !== 'admin' &&
        !isRoleRequestStale(r) &&
        matchesIdentity(r, ctx)
    );
    if (myPendingOtherRoles.length > 0) {
      items.push({
        id: 'my_role_pending',
        kind: 'my_role_pending',
        title: 'Demande de rôle en attente',
        description: 'Validation attendue avant activation du nouveau statut.',
        count: myPendingOtherRoles.length,
        severity: 'info',
        direction: 'awaiting_other',
        validatorLabel: 'Équipe Admin / Club',
        previewNames: takePreview(myPendingOtherRoles.map((r) => r.requestedRole)),
        targetAdminView: 'profile',
        ctaLabel: 'Suivre',
      });
    }

    const myPendingAds = ads.filter((a) => {
      if (a.status !== 'en_attente') return false;
      const email = normEmail(ctx.userEmail);
      return Boolean(email && normEmail(a.advertiserContact) === email);
    });
    if (myPendingAds.length > 0) {
      items.push({
        id: 'my_ad_pending',
        kind: 'my_ad_pending',
        title:
          myPendingAds.length > 1
            ? 'Campagnes en attente de modération'
            : 'Campagne en attente de modération',
        description: 'Diffusion activée dès validation du Fondateur.',
        count: myPendingAds.length,
        severity: 'info',
        direction: 'awaiting_other',
        validatorLabel: primaryFounderLabel,
        previewNames: takePreview(myPendingAds.map((a) => a.title)),
        targetAdminView: 'ads',
        ctaLabel: 'Voir',
      });
    }

    const myPendingEnrollments = enrollments.filter(
      (e) =>
        (e.status === 'en_attente' || e.status === 'en_revue') &&
        !isEnrollmentAlreadyValidated(e) &&
        matchesIdentity({ email: e.email, memberId: e.memberId }, ctx)
    );
    if (myPendingEnrollments.length > 0) {
      items.push({
        id: 'my_enrollment_pending',
        kind: 'my_enrollment_pending',
        title: 'Dossier d’inscription en cours d’examen',
        description: 'Validation de vos justificatifs et assurance.',
        count: myPendingEnrollments.length,
        severity: 'info',
        direction: 'awaiting_other',
        validatorLabel: clubLabel(myPendingEnrollments[0].clubId),
        previewNames: takePreview(myPendingEnrollments.map((e) => e.referenceCode)),
        targetAdminView: 'notifications',
        ctaLabel: 'Voir',
      });
    }

    const myPendingMemberships = membershipRequests.filter(
      (r) =>
        (r.status === 'en_attente' || r.status === 'en_attente_coach') &&
        matchesIdentity(r, ctx)
    );
    if (myPendingMemberships.length > 0) {
      const first = myPendingMemberships[0];
      items.push({
        id: 'my_membership_pending',
        kind: 'my_membership_pending',
        title: 'Votre demande d’adhésion / coaching',
        description: 'En attente de validation.',
        count: myPendingMemberships.length,
        severity: 'info',
        direction: 'awaiting_other',
        validatorLabel:
          first.status === 'en_attente_coach' || first.requestKind === 'direct_coach'
            ? coachMap.get(first.assignedCoachId || first.requestedCoachId || '') || 'Coach demandé'
            : clubLabel(first.clubId),
        previewNames: takePreview(myPendingMemberships.map((r) => r.discipline || 'Adhésion')),
        targetAdminView: 'notifications',
        ctaLabel: 'Suivre',
      });
    }
  }

  const toValidateItems = items.filter((i) => i.direction === 'to_validate');
  const awaitingItems = items.filter((i) => i.direction === 'awaiting_other');
  const toValidateCount = toValidateItems.reduce((sum, i) => sum + i.count, 0);
  const awaitingCount = awaitingItems.reduce((sum, i) => sum + i.count, 0);
  const urgentCount = items
    .filter((i) => i.severity === 'urgent' && i.direction === 'to_validate')
    .reduce((sum, i) => sum + i.count, 0);

  const byAdminView: Partial<Record<AdminView | 'organizer', number>> = {};
  for (const item of toValidateItems) {
    if (item.targetAdminView) {
      byAdminView[item.targetAdminView] = (byAdminView[item.targetAdminView] || 0) + item.count;
    }
  }

  return {
    items,
    toValidateItems,
    awaitingItems,
    toValidateCount,
    awaitingCount,
    urgentCount,
    totalCount: toValidateCount + awaitingCount,
    byAdminView,
  };
}
