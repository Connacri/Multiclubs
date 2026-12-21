import type {
  CoachProfile,
  Discipline,
  Member,
  MembershipCoachingRequest,
  MembershipCoachingRequestKind,
  MembershipCoachingRequestStatus,
  PulseClubDatabase,
  ScheduleEvent,
} from '../types/pulseclub';
import { isCoachInClub, mergeMemberClubIds } from './affiliations';

export const REQUEST_KIND_META: Record<
  MembershipCoachingRequestKind,
  {
    label: string;
    shortLabel: string;
    description: string;
    validatorLabel: string;
  }
> = {
  club_slot: {
    label: 'Intégrer un créneau en club',
    shortLabel: 'Créneau club',
    description:
      'Choisissez un club et un créneau précis. Après validation, vous êtes rattaché au club et inscrit à la séance (ou en liste d’attente si complète).',
    validatorLabel: 'Validation Club',
  },
  direct_coach: {
    label: 'Choisir un coach personnel',
    shortLabel: 'Coach direct',
    description:
      'Adressez directement votre demande au coach de votre choix avec votre objectif et vos disponibilités.',
    validatorLabel: 'Validation Coach',
  },
  club_assigned_coach: {
    label: 'Demander un coach au club',
    shortLabel: 'Coach attribué',
    description:
      'Le club sélectionne le coach le plus adapté à votre discipline et à votre objectif (avec ou sans double confirmation du coach).',
    validatorLabel: 'Club → Coach',
  },
};

export const REQUEST_STATUS_META: Record<
  MembershipCoachingRequestStatus,
  { label: string; className: string }
> = {
  en_attente: {
    label: 'En attente',
    className:
      'bg-amber-100 text-amber-900 dark:bg-amber-500/20 dark:text-amber-200',
  },
  en_attente_coach: {
    label: 'Confirmation coach en attente',
    className:
      'bg-indigo-100 text-indigo-800 dark:bg-indigo-500/20 dark:text-indigo-200',
  },
  valide: {
    label: 'Validée',
    className:
      'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200',
  },
  refusee: {
    label: 'Refusée',
    className:
      'bg-rose-100 text-rose-800 dark:bg-rose-500/20 dark:text-rose-200',
  },
};

export function filterRequestsForApplicant(
  requests: MembershipCoachingRequest[],
  identity: { userId?: string; memberId?: string; email?: string }
): MembershipCoachingRequest[] {
  const email = (identity.email || '').trim().toLowerCase();
  return requests.filter((req) => {
    if (identity.userId && req.userId === identity.userId) return true;
    if (identity.memberId && req.memberId === identity.memberId) return true;
    if (email && req.email.trim().toLowerCase() === email) return true;
    return false;
  });
}

export function filterRequestsForClub(
  requests: MembershipCoachingRequest[],
  clubId?: string
): MembershipCoachingRequest[] {
  if (!clubId) return [];
  return requests.filter((req) => {
    if (req.requestKind !== 'club_slot' && req.requestKind !== 'club_assigned_coach') {
      return false;
    }
    return req.clubId === clubId;
  });
}

export function filterRequestsForCoach(
  requests: MembershipCoachingRequest[],
  coachId?: string
): MembershipCoachingRequest[] {
  if (!coachId) return [];
  return requests.filter((req) => {
    const isDirect = req.requestKind === 'direct_coach';
    const isAssignedAwaitingOrDone =
      req.requestKind === 'club_assigned_coach' &&
      Boolean(req.assignedCoachId) &&
      (req.status === 'en_attente_coach' ||
        req.coachReviewedAt ||
        (req.status === 'valide' && !req.requireCoachConfirmation));
    if (!isDirect && !isAssignedAwaitingOrDone) return false;
    const targetCoachId = req.assignedCoachId || req.requestedCoachId;
    return targetCoachId === coachId;
  });
}

export function getSuggestedCoachesForClub(
  coaches: CoachProfile[],
  clubId?: string,
  discipline?: Discipline
): CoachProfile[] {
  const normDisc = (discipline || '').trim().toLowerCase();
  return [...coaches].sort((a, b) => {
    const score = (coach: CoachProfile) => {
      let s = 0;
      if (clubId && isCoachInClub(coach, clubId)) s += 2;
      if (
        normDisc &&
        coach.specialties.some((sp) => sp.trim().toLowerCase() === normDisc)
      ) {
        s += 3;
      }
      return s;
    };
    return score(b) - score(a);
  });
}

export function resolveClubReviewStatus(
  requestKind: MembershipCoachingRequestKind,
  decision: 'valide' | 'refusee',
  requireCoachConfirmation?: boolean
): MembershipCoachingRequestStatus {
  if (decision === 'refusee') return 'refusee';
  if (requestKind === 'club_assigned_coach' && requireCoachConfirmation) {
    return 'en_attente_coach';
  }
  return 'valide';
}

export function findMatchingMemberForRequest(
  members: Member[],
  req: MembershipCoachingRequest
): Member | undefined {
  if (req.memberId) {
    const byId = members.find((m) => m.id === req.memberId);
    if (byId) return byId;
  }
  const email = req.email.trim().toLowerCase();
  if (email) {
    return members.find((m) => m.email.trim().toLowerCase() === email);
  }
  return undefined;
}

export function getRemainingSeats(event: ScheduleEvent): number {
  return Math.max(0, event.capacity - event.registeredMemberIds.length);
}

export function applyClubSlotApproval(
  prev: PulseClubDatabase,
  req: MembershipCoachingRequest,
  reviewerName: string,
  nowIso: string
): {
  next: PulseClubDatabase;
  outcome: 'registered' | 'waitlisted' | 'attached_only';
  memberId?: string;
} {
  const existingMember = findMatchingMemberForRequest(prev.members, req);
  const clubId = req.clubId || existingMember?.clubId || prev.clubs[0]?.id || '';
  const today = nowIso.slice(0, 10);

  let resolvedMemberId = existingMember?.id;
  let nextMembers = prev.members;

  if (existingMember) {
    nextMembers = prev.members.map((m) =>
      m.id === existingMember.id
        ? {
            ...m,
            clubId: m.clubId || clubId,
            clubIds: mergeMemberClubIds(m, clubId),
            disciplines:
              req.discipline && !m.disciplines.includes(req.discipline)
                ? [...m.disciplines, req.discipline]
                : m.disciplines,
            approvalStatus: 'valide',
            validatedByClubId: clubId || m.validatedByClubId,
            validatedBy: reviewerName,
            validatedAt: nowIso,
            updatedAt: nowIso,
          }
        : m
    );
  } else {
    const newId = `mb-req-${Date.now()}`;
    resolvedMemberId = newId;
    const defaultPlanId = prev.plans[0]?.id || 'mensuel';
    const nextEnd = new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10);
    const created: Member = {
      id: newId,
      memberCode: `MB-${Math.floor(1000 + Math.random() * 8999)}`,
      fullName: req.applicantName,
      email: req.email,
      phone: req.phone || '',
      emergencyContact: req.phone || '',
      clubId,
      clubIds: clubId ? [clubId] : [],
      disciplines: req.discipline ? [req.discipline] : [],
      planType: defaultPlanId,
      startDate: today,
      endDate: nextEnd,
      status: 'actif',
      performanceScore: 60,
      sessionsGoalPerWeek: 2,
      createdAt: today,
      approvalStatus: 'valide',
      validatedByClubId: clubId,
      validatedBy: reviewerName,
      validatedAt: nowIso,
      updatedAt: nowIso,
    };
    nextMembers = [created, ...prev.members];
  }

  let outcome: 'registered' | 'waitlisted' | 'attached_only' = 'attached_only';
  let nextEvents = prev.events;
  let nextWaitlist = prev.waitlistByEvent || {};

  if (req.targetEventId && resolvedMemberId) {
    const ev = prev.events.find((e) => e.id === req.targetEventId);
    if (ev) {
      if (ev.registeredMemberIds.includes(resolvedMemberId)) {
        outcome = 'registered';
      } else if (ev.registeredMemberIds.length < ev.capacity) {
        outcome = 'registered';
        nextEvents = prev.events.map((e) =>
          e.id === ev.id
            ? { ...e, registeredMemberIds: [...e.registeredMemberIds, resolvedMemberId!] }
            : e
        );
      } else {
        outcome = 'waitlisted';
        const wl = nextWaitlist[ev.id] || [];
        if (!wl.includes(resolvedMemberId)) {
          nextWaitlist = {
            ...nextWaitlist,
            [ev.id]: [...wl, resolvedMemberId],
          };
        }
      }
    }
  }

  return {
    outcome,
    memberId: resolvedMemberId,
    next: {
      ...prev,
      members: nextMembers,
      events: nextEvents,
      waitlistByEvent: nextWaitlist,
      membershipCoachingRequests: (prev.membershipCoachingRequests || []).map((item) =>
        item.id === req.id
          ? {
              ...item,
              memberId: resolvedMemberId,
              status: 'valide',
              reviewedAt: nowIso,
              reviewedBy: reviewerName,
              rejectionReason: undefined,
            }
          : item
      ),
    },
  };
}

export function attachPersonalCoachToMember(
  prev: PulseClubDatabase,
  req: MembershipCoachingRequest,
  coachId: string,
  reviewerName: string,
  nowIso: string
): { nextMembers: Member[]; memberId?: string } {
  const existing = findMatchingMemberForRequest(prev.members, req);
  if (existing) {
    return {
      memberId: existing.id,
      nextMembers: prev.members.map((m) =>
        m.id === existing.id
          ? {
              ...m,
              personalCoachId: coachId,
              clubId: req.clubId || m.clubId,
              disciplines:
                req.discipline && !m.disciplines.includes(req.discipline)
                  ? [...m.disciplines, req.discipline]
                  : m.disciplines,
              updatedAt: nowIso,
            }
          : m
      ),
    };
  }
  const newId = `mb-coach-${Date.now()}`;
  const today = nowIso.slice(0, 10);
  const nextEnd = new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10);
  const created: Member = {
    id: newId,
    memberCode: `MB-${Math.floor(1000 + Math.random() * 8999)}`,
    fullName: req.applicantName,
    email: req.email,
    phone: req.phone || '',
    emergencyContact: req.phone || '',
    clubId: req.clubId || prev.clubs[0]?.id || '',
    personalCoachId: coachId,
    disciplines: req.discipline ? [req.discipline] : [],
    planType: prev.plans[0]?.id || 'mensuel',
    startDate: today,
    endDate: nextEnd,
    status: 'actif',
    performanceScore: 60,
    sessionsGoalPerWeek: 2,
    createdAt: today,
    approvalStatus: 'valide',
    validatedBy: reviewerName,
    validatedAt: nowIso,
    updatedAt: nowIso,
  };
  return {
    memberId: newId,
    nextMembers: [created, ...prev.members],
  };
}
