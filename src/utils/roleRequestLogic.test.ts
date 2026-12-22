import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { PulseClubDatabase } from '../types/pulseclub';
import { PRIMARY_ADMIN_EMAIL } from './governance';
import {
  applyRoleRequestModeration,
  canActorReviewRoleRequest,
  deleteLinkedRoleRequest,
  markMatchingPendingRoleRequestValidated,
  resolveApprovedRoleForUser,
  upsertSingleRoleRequest,
} from './roleRequestLogic';

function makeDb(overrides: Partial<PulseClubDatabase> = {}): PulseClubDatabase {
  return {
    version: 1,
    clubs: [
      {
        id: 'club-1',
        name: 'Marina Club',
        city: 'Alger',
        address: 'Port',
        managerName: 'Karim',
        phone: '0550',
        openingHours: '08:00-22:00',
        capacity: 120,
        rating: 4.8,
        imageUrl: '',
        disciplines: ['Padel'],
        moderationStatus: 'en_attente',
        isPublic: false,
      },
    ],
    coaches: [],
    members: [],
    plans: [
      {
        id: 'mensuel',
        label: 'Mensuel',
        audience: 'Adultes',
        durationDays: 30,
        price: 4000,
        multiClub: false,
        includesClasses: true,
      },
    ],
    payments: [],
    prepaidCards: [],
    extras: [],
    events: [],
    attendance: [],
    performances: [],
    holidays: [],
    feedbacks: [],
    notifications: [],
    tournaments: [],
    groups: [],
    catalog: [],
    catalogOrders: [],
    ads: [],
    enrollments: [],
    coachApplications: [],
    membershipCoachingRequests: [],
    matchRequests: [],
    clubRoleRequests: [],
    roleRequests: [],
    syncQueue: [],
    settings: {
      organizationName: 'PulseClub',
      activeRole: 'visiteur',
      currency: 'DZD',
      expiryAlertDays: 7,
      lowBalanceThreshold: 1,
      defaultClubId: 'club-1',
      darkMode: false,
      activeClubManagerId: 'club-1',
      activeClientMemberId: '',
    },
    ...overrides,
  };
}

describe('upsertSingleRoleRequest', () => {
  it('creates a single request for a new user and links clubRoleRequests when requesting club', () => {
    const res = upsertSingleRoleRequest([], [], {
      userId: 'u1',
      applicantName: 'Nadia',
      email: 'nadia@example.com',
      currentRole: 'visiteur',
      requestedRole: 'club',
      targetType: 'admin',
      targetName: `Administration (${PRIMARY_ADMIN_EMAIL})`,
      message: 'Ouverture Club Oran',
      nowIso: '2026-12-21T10:00:00.000Z',
    });
    assert.equal(res.isUpdate, false);
    assert.equal(res.roleRequests.length, 1);
    assert.equal(res.clubRoleRequests.length, 1);
    assert.equal(res.request.requestedRole, 'club');
    assert.equal(res.clubRoleRequests[0].status, 'en_attente');
  });

  it('updates the existing request in place, resets validation status, and deduplicates legacy entries', () => {
    const res = upsertSingleRoleRequest(
      [
        {
          id: 'rr-old',
          userId: 'u1',
          applicantName: 'Nadia',
          email: 'nadia@example.com',
          currentRole: 'client',
          requestedRole: 'coach',
          status: 'valide',
          requestedAt: '2026-12-01T00:00:00.000Z',
          reviewedAt: '2026-12-02T00:00:00.000Z',
          reviewedBy: 'admin',
        },
        {
          id: 'rr-dup',
          email: 'NADIA@example.com',
          applicantName: 'Nadia',
          currentRole: 'visiteur',
          requestedRole: 'client',
          status: 'refusee',
          requestedAt: '2026-11-01T00:00:00.000Z',
        },
      ],
      [],
      {
        userId: 'u1',
        applicantName: 'Nadia',
        email: 'nadia@example.com',
        currentRole: 'client',
        requestedRole: 'club',
        targetType: 'admin',
        clubName: 'Club Oran',
        message: 'Je souhaite ouvrir Club Oran',
        nowIso: '2026-12-21T12:00:00.000Z',
      }
    );
    assert.equal(res.isUpdate, true);
    assert.equal(res.roleRequests.length, 1);
    assert.equal(res.roleRequests[0].requestedRole, 'club');
    assert.equal(res.roleRequests[0].status, 'en_attente');
    assert.equal(res.roleRequests[0].reviewedAt, undefined);
    assert.equal(res.clubRoleRequests.length, 1);
    assert.equal(res.clubRoleRequests[0].clubName, 'Club Oran');
  });

  it('removes stale pending clubRoleRequest when user changes their request away from club', () => {
    const res = upsertSingleRoleRequest(
      [
        {
          id: 'rr-1',
          userId: 'u1',
          applicantName: 'Nadia',
          email: 'nadia@example.com',
          currentRole: 'visiteur',
          requestedRole: 'club',
          status: 'en_attente',
          requestedAt: '2026-12-20T00:00:00.000Z',
        },
      ],
      [
        {
          id: 'cr-1',
          userId: 'u1',
          applicantName: 'Nadia',
          email: 'nadia@example.com',
          clubName: 'Club Oran',
          status: 'en_attente',
          requestedAt: '2026-12-20T00:00:00.000Z',
        },
      ],
      {
        userId: 'u1',
        applicantName: 'Nadia',
        email: 'nadia@example.com',
        currentRole: 'visiteur',
        requestedRole: 'coach',
        targetType: 'club',
        targetId: 'club-1',
        nowIso: '2026-12-21T12:00:00.000Z',
      }
    );
    assert.equal(res.clubRoleRequests.length, 0);
    assert.equal(res.roleRequests[0].requestedRole, 'coach');
  });
});

describe('applyRoleRequestModeration & authorization', () => {
  it('Founder approving a clubRoleRequest syncs roleRequests to club, validates the Club, and never turns applicant into client', () => {
    const db = makeDb({
      clubRoleRequests: [
        {
          id: 'cr-1',
          userId: 'u-club',
          applicantName: 'Samir',
          email: 'samir@club.dz',
          clubId: 'club-1',
          clubName: 'Marina Club',
          status: 'en_attente',
          requestedAt: '2026-12-20T10:00:00.000Z',
        },
      ],
      roleRequests: [
        {
          id: 'rr-1',
          userId: 'u-club',
          applicantName: 'Samir',
          email: 'samir@club.dz',
          currentRole: 'client',
          requestedRole: 'club',
          targetType: 'admin',
          status: 'en_attente',
          requestedAt: '2026-12-20T10:00:00.000Z',
        },
      ],
    });

    const result = applyRoleRequestModeration(db, {
      source: 'club_role',
      requestId: 'cr-1',
      status: 'valide',
      actor: {
        userId: 'founder-uid',
        email: PRIMARY_ADMIN_EMAIL,
        mode: 'admin',
        isAdmin: true,
        isPrimaryAdmin: true,
      },
      nowIso: '2026-12-21T12:00:00.000Z',
    });

    assert.equal(result.ok, true);
    assert.equal(result.grantedRole, 'club');
    assert.equal(result.targetUserId, 'u-club');
    assert.equal(result.next.clubRoleRequests?.[0].status, 'valide');
    assert.equal(result.next.roleRequests?.[0].status, 'valide');
    assert.equal(result.next.roleRequests?.[0].requestedRole, 'club');
    assert.equal(result.next.clubs[0].moderationStatus, 'valide');
    assert.equal(result.next.clubs[0].isPublic, true);

    const resolved = resolveApprovedRoleForUser(
      result.next.roleRequests || [],
      result.next.clubRoleRequests || [],
      { userId: 'u-club', email: 'samir@club.dz' }
    );
    assert.equal(resolved, 'club');
  });

  it('creates and publishes a new Club when Founder approves a request without an existing club record', () => {
    const db = makeDb({
      clubRoleRequests: [
        {
          id: 'cr-new',
          userId: 'u-new-club',
          applicantName: 'Samir',
          email: 'samir@atlas.dz',
          phone: '0555123456',
          clubName: 'Atlas Oran',
          city: 'Oran',
          message: 'Salle multisports',
          status: 'en_attente',
          requestedAt: '2026-12-20T10:00:00.000Z',
        },
      ],
      roleRequests: [
        {
          id: 'rr-new',
          userId: 'u-new-club',
          applicantName: 'Samir',
          email: 'samir@atlas.dz',
          currentRole: 'visiteur',
          requestedRole: 'club',
          targetType: 'admin',
          status: 'en_attente',
          requestedAt: '2026-12-20T10:00:00.000Z',
        },
      ],
    });

    const result = applyRoleRequestModeration(db, {
      source: 'club_role',
      requestId: 'cr-new',
      status: 'valide',
      actor: {
        userId: 'founder-uid',
        email: PRIMARY_ADMIN_EMAIL,
        mode: 'admin',
        isAdmin: true,
        isPrimaryAdmin: true,
      },
      nowIso: '2026-12-21T12:00:00.000Z',
    });

    assert.equal(result.ok, true);
    assert.equal(result.grantedRole, 'club');
    assert.ok(result.targetClubId);
    const created = result.next.clubs.find((club) => club.id === result.targetClubId);
    assert.ok(created);
    assert.equal(created.name, 'Atlas Oran');
    assert.equal(created.city, 'Oran');
    assert.equal(created.managerName, 'Samir');
    assert.equal(created.moderationStatus, 'valide');
    assert.equal(created.isPublic, true);
    assert.equal(result.next.clubRoleRequests?.[0].clubId, created.id);
    assert.equal(result.next.clubRoleRequests?.[0].status, 'valide');
    assert.equal(result.next.roleRequests?.[0].status, 'valide');

    const repeated = applyRoleRequestModeration(result.next, {
      source: 'club_role',
      requestId: 'cr-new',
      status: 'valide',
      actor: {
        userId: 'founder-uid',
        email: PRIMARY_ADMIN_EMAIL,
        mode: 'admin',
        isAdmin: true,
        isPrimaryAdmin: true,
      },
      nowIso: '2026-12-21T13:00:00.000Z',
    });
    assert.equal(repeated.ok, true);
    assert.equal(repeated.next.clubs.length, result.next.clubs.length);
  });

  it('blocks delegated admin from approving a club role request', () => {
    const check = canActorReviewRoleRequest(
      { requestedRole: 'club', targetType: 'admin', userId: 'u-club', email: 'samir@club.dz' },
      {
        userId: 'delegate-uid',
        email: 'delegate@pulseclub.dz',
        mode: 'admin',
        isAdmin: true,
        isPrimaryAdmin: false,
      },
      'valide'
    );
    assert.equal(check.allowed, false);
  });

  it('creates a validated CoachProfile when a club approves a coach request targeted at that club', () => {
    const db = makeDb({
      roleRequests: [
        {
          id: 'rr-coach',
          userId: 'u-coach',
          applicantName: 'Yacine Coach',
          email: 'yacine@coach.dz',
          phone: '0551',
          currentRole: 'visiteur',
          requestedRole: 'coach',
          targetType: 'club',
          targetId: 'club-1',
          discipline: 'Padel',
          status: 'en_attente',
          requestedAt: '2026-12-20T09:00:00.000Z',
        },
      ],
    });

    const wrongClub = applyRoleRequestModeration(db, {
      source: 'role_request',
      requestId: 'rr-coach',
      status: 'valide',
      actor: {
        userId: 'mgr-2',
        email: 'other@club.dz',
        mode: 'club',
        isAdmin: false,
        isPrimaryAdmin: false,
        activeClubId: 'club-other',
      },
      nowIso: '2026-12-21T12:00:00.000Z',
    });
    assert.equal(wrongClub.ok, false);

    const rightClub = applyRoleRequestModeration(db, {
      source: 'role_request',
      requestId: 'rr-coach',
      status: 'valide',
      actor: {
        userId: 'mgr-1',
        email: 'karim@club.dz',
        mode: 'club',
        isAdmin: false,
        isPrimaryAdmin: false,
        activeClubId: 'club-1',
      },
      nowIso: '2026-12-21T12:00:00.000Z',
    });
    assert.equal(rightClub.ok, true);
    assert.equal(rightClub.grantedRole, 'coach');
    assert.equal(rightClub.next.coaches?.length, 1);
    assert.equal(rightClub.next.coaches?.[0].status, 'valide');
    assert.equal(rightClub.next.coaches?.[0].primaryClubId, 'club-1');
    assert.deepEqual(rightClub.next.coaches?.[0].specialties, ['Padel']);
  });

  it('creates an unaffiliated Coach Indépendant profile when admin approves a coach request without club', () => {
    const db = makeDb({
      roleRequests: [
        {
          id: 'rr-indep-coach',
          userId: 'u-indep',
          applicantName: 'Nassim Free',
          email: 'nassim@coach.dz',
          phone: '0559',
          currentRole: 'visiteur',
          requestedRole: 'coach',
          targetType: 'admin',
          targetName: 'Coach Indépendant · Validation Admin',
          discipline: 'CrossFit',
          status: 'en_attente',
          requestedAt: '2026-12-20T09:00:00.000Z',
        },
      ],
    });

    const clubAttempt = applyRoleRequestModeration(db, {
      source: 'role_request',
      requestId: 'rr-indep-coach',
      status: 'valide',
      actor: {
        userId: 'mgr-1',
        email: 'karim@club.dz',
        mode: 'club',
        isAdmin: false,
        isPrimaryAdmin: false,
        activeClubId: 'club-1',
      },
      nowIso: '2026-12-21T12:00:00.000Z',
    });
    assert.equal(clubAttempt.ok, false);

    const adminApproved = applyRoleRequestModeration(db, {
      source: 'role_request',
      requestId: 'rr-indep-coach',
      status: 'valide',
      actor: {
        userId: 'admin-1',
        email: PRIMARY_ADMIN_EMAIL,
        mode: 'admin',
        isAdmin: true,
        isPrimaryAdmin: true,
      },
      nowIso: '2026-12-21T12:00:00.000Z',
    });
    assert.equal(adminApproved.ok, true);
    assert.equal(adminApproved.grantedRole, 'coach');
    assert.equal(adminApproved.next.coaches?.length, 1);
    assert.equal(adminApproved.next.coaches?.[0].affiliationType, 'independant');
    assert.equal(adminApproved.next.coaches?.[0].primaryClubId, '');
    assert.equal(adminApproved.next.coaches?.[0].validatedByClubId, undefined);
  });

  it('creates a validated Member with personalCoachId when a coach approves a direct client request', () => {
    const db = makeDb({
      roleRequests: [
        {
          id: 'rr-client',
          userId: 'u-client',
          applicantName: 'Meriem',
          email: 'meriem@user.dz',
          phone: '0552',
          currentRole: 'visiteur',
          requestedRole: 'client',
          targetType: 'coach',
          targetId: 'coach-7',
          discipline: 'Tennis',
          status: 'en_attente',
          requestedAt: '2026-12-20T08:00:00.000Z',
        },
      ],
    });

    const result = applyRoleRequestModeration(db, {
      source: 'role_request',
      requestId: 'rr-client',
      status: 'valide',
      actor: {
        userId: 'c-7',
        email: 'coach7@pulseclub.dz',
        mode: 'coach',
        isAdmin: false,
        isPrimaryAdmin: false,
        activeCoachId: 'coach-7',
      },
      nowIso: '2026-12-21T12:00:00.000Z',
    });
    assert.equal(result.ok, true);
    assert.equal(result.grantedRole, 'client');
    assert.equal(result.next.members.length, 1);
    assert.equal(result.next.members[0].approvalStatus, 'valide');
    assert.equal(result.next.members[0].personalCoachId, 'coach-7');
    assert.equal(result.next.members[0].clubId, '');
    assert.deepEqual(result.next.members[0].clubIds, []);
  });

  it('deletes linked mirror entry across clubRoleRequests and roleRequests and syncs domain approvals', () => {
    const db = makeDb({
      clubRoleRequests: [
        {
          id: 'cr-1',
          userId: 'u1',
          applicantName: 'Samir',
          email: 'samir@club.dz',
          clubName: 'Marina Club',
          status: 'en_attente',
          requestedAt: '2026-12-20T10:00:00.000Z',
        },
      ],
      roleRequests: [
        {
          id: 'rr-1',
          userId: 'u1',
          applicantName: 'Samir',
          email: 'samir@club.dz',
          currentRole: 'visiteur',
          requestedRole: 'club',
          status: 'en_attente',
          requestedAt: '2026-12-20T10:00:00.000Z',
        },
      ],
    });
    const afterDelete = deleteLinkedRoleRequest(db, { source: 'club_role', requestId: 'cr-1' });
    assert.equal(afterDelete.clubRoleRequests?.length, 0);
    assert.equal(afterDelete.roleRequests?.length, 0);

    const synced = markMatchingPendingRoleRequestValidated(
      [
        {
          id: 'rr-2',
          userId: 'u2',
          applicantName: 'Lina',
          email: 'lina@example.com',
          currentRole: 'visiteur',
          requestedRole: 'coach',
          status: 'en_attente',
          requestedAt: '2026-12-20T10:00:00.000Z',
        },
      ],
      { email: 'LINA@example.com' },
      'coach',
      'club-1',
      '2026-12-21T12:00:00.000Z'
    );
    assert.equal(synced[0].status, 'valide');
  });

  it('never creates a pending approval request or requires moderation for the visiteur role', () => {
    const res = upsertSingleRoleRequest([], [], {
      userId: 'u-vis',
      applicantName: 'Nadia',
      email: 'nadia@pulseclub.dz',
      currentRole: 'client',
      requestedRole: 'visiteur',
      nowIso: '2026-12-21T12:00:00.000Z',
    });
    assert.equal(res.roleRequests.length, 0);
    assert.equal(res.request.status, 'valide');
    assert.equal(res.request.requestedRole, 'visiteur');

    const db = makeDb({
      roleRequests: [
        {
          id: 'rr-vis-legacy',
          userId: 'u-vis',
          applicantName: 'Nadia',
          email: 'nadia@pulseclub.dz',
          currentRole: 'client',
          requestedRole: 'visiteur',
          status: 'en_attente',
          requestedAt: '2026-12-20T10:00:00.000Z',
        },
      ],
    });
    const mod = applyRoleRequestModeration(db, {
      source: 'role_request',
      requestId: 'rr-vis-legacy',
      status: 'valide',
      actor: {
        userId: 'admin-1',
        email: PRIMARY_ADMIN_EMAIL,
        mode: 'admin',
        isAdmin: true,
        isPrimaryAdmin: true,
      },
      nowIso: '2026-12-21T12:00:00.000Z',
    });
    assert.equal(mod.ok, false);
  });

  it('creates a brand-new publicly visible Club and links clubId when Founder approves a club_role request for a new club', () => {
    const db = makeDb({
      clubs: [],
      clubRoleRequests: [
        {
          id: 'cr-new-42',
          userId: 'u-new-club',
          applicantName: 'Amine',
          email: 'amine@atlasgym.dz',
          phone: '0555112233',
          clubName: 'Atlas Gym',
          city: 'Oran',
          status: 'en_attente',
          requestedAt: '2026-12-21T10:00:00.000Z',
        },
      ],
    });

    const first = applyRoleRequestModeration(db, {
      source: 'club_role',
      requestId: 'cr-new-42',
      status: 'valide',
      actor: {
        userId: 'founder-uid',
        email: PRIMARY_ADMIN_EMAIL,
        mode: 'admin',
        isAdmin: true,
        isPrimaryAdmin: true,
      },
      nowIso: '2026-12-21T12:00:00.000Z',
    });
    const second = applyRoleRequestModeration(db, {
      source: 'club_role',
      requestId: 'cr-new-42',
      status: 'valide',
      actor: {
        userId: 'founder-uid',
        email: PRIMARY_ADMIN_EMAIL,
        mode: 'admin',
        isAdmin: true,
        isPrimaryAdmin: true,
      },
      nowIso: '2026-12-21T12:00:01.000Z',
    });

    assert.equal(first.ok, true);
    assert.equal(first.createdNewClub, true);
    assert.ok(first.targetClubId);
    assert.equal(first.targetClubId, second.targetClubId);
    assert.equal(first.next.clubs.length, 1);
    assert.equal(first.next.clubs[0].id, first.targetClubId);
    assert.equal(first.next.clubs[0].name, 'Atlas Gym');
    assert.equal(first.next.clubs[0].city, 'Oran');
    assert.equal(first.next.clubs[0].managerName, 'Amine');
    assert.equal(first.next.clubs[0].isPublic, true);
    assert.equal(first.next.clubs[0].moderationStatus, 'valide');
    assert.equal(first.next.clubRoleRequests?.[0].clubId, first.targetClubId);
  });

  it('creates a publicly visible Club when Founder approves from role_request source without naming it Administration', () => {
    const db = makeDb({
      clubs: [],
      roleRequests: [
        {
          id: 'rr-club-99',
          userId: 'u-r99',
          applicantName: 'Salim',
          email: 'salim@horizon.dz',
          currentRole: 'visiteur',
          requestedRole: 'club',
          targetType: 'admin',
          targetName: `Administration (${PRIMARY_ADMIN_EMAIL})`,
          message: 'Horizon Fit Alger',
          status: 'en_attente',
          requestedAt: '2026-12-21T09:00:00.000Z',
        },
      ],
    });

    const result = applyRoleRequestModeration(db, {
      source: 'role_request',
      requestId: 'rr-club-99',
      status: 'valide',
      actor: {
        userId: 'founder-uid',
        email: PRIMARY_ADMIN_EMAIL,
        mode: 'admin',
        isAdmin: true,
        isPrimaryAdmin: true,
      },
      nowIso: '2026-12-21T12:00:00.000Z',
    });

    assert.equal(result.ok, true);
    assert.equal(result.createdNewClub, true);
    assert.equal(result.next.clubs.length, 1);
    assert.equal(result.next.clubs[0].name, 'Horizon Fit Alger');
    assert.equal(result.next.clubs[0].isPublic, true);
    assert.equal(result.next.clubs[0].moderationStatus, 'valide');
    assert.equal(result.next.clubRoleRequests?.[0].clubId, result.targetClubId);
  });

  it('publishes an existing club even if its previous moderationStatus was pause instead of en_attente', () => {
    const db = makeDb({
      clubs: [
        {
          id: 'club-1',
          name: 'Marina Club',
          city: 'Alger',
          address: 'Port',
          managerName: 'Karim',
          phone: '0550',
          openingHours: '08:00-22:00',
          capacity: 120,
          rating: 4.8,
          imageUrl: '',
          disciplines: ['Padel'],
          moderationStatus: 'pause',
          isPublic: false,
        },
      ],
      clubRoleRequests: [
        {
          id: 'cr-paused',
          userId: 'u-paused',
          applicantName: 'Karim',
          email: 'karim@marina.dz',
          clubId: 'club-1',
          clubName: 'Marina Club',
          status: 'en_attente',
          requestedAt: '2026-12-20T10:00:00.000Z',
        },
      ],
    });

    const result = applyRoleRequestModeration(db, {
      source: 'club_role',
      requestId: 'cr-paused',
      status: 'valide',
      actor: {
        userId: 'founder-uid',
        email: PRIMARY_ADMIN_EMAIL,
        mode: 'admin',
        isAdmin: true,
        isPrimaryAdmin: true,
      },
      nowIso: '2026-12-21T12:00:00.000Z',
    });

    assert.equal(result.ok, true);
    assert.equal(result.createdNewClub, false);
    assert.equal(result.targetClubId, 'club-1');
    assert.equal(result.next.clubs[0].isPublic, true);
    assert.equal(result.next.clubs[0].moderationStatus, 'valide');
  });

  it('marks an approved club as Non vérifié when no complete dossier is attached, and Vérifié when the full dossier is submitted', () => {
    const baseWithoutDossier = makeDb({
      clubs: [],
      clubRoleRequests: [
        {
          id: 'cr-unverified',
          userId: 'u-uv',
          applicantName: 'Nabil',
          email: 'nabil@gym.dz',
          clubName: 'Nabil Fit',
          city: 'Oran',
          status: 'en_attente',
          requestedAt: '2026-12-22T08:00:00.000Z',
        },
      ],
    });
    const unverifiedRes = applyRoleRequestModeration(baseWithoutDossier, {
      source: 'club_role',
      requestId: 'cr-unverified',
      status: 'valide',
      actor: {
        userId: 'founder-uid',
        email: PRIMARY_ADMIN_EMAIL,
        mode: 'admin',
        isAdmin: true,
        isPrimaryAdmin: true,
      },
      nowIso: '2026-12-22T09:00:00.000Z',
    });
    assert.equal(unverifiedRes.ok, true);
    assert.equal(unverifiedRes.next.clubs[0].isVerified, false);
    assert.equal(unverifiedRes.next.clubs[0].verificationStatus, 'non_verifie');

    const baseWithCompleteDossier = makeDb({
      clubs: [],
      clubRoleRequests: [
        {
          id: 'cr-verified',
          userId: 'u-ver',
          applicantName: 'Yamina',
          email: 'yamina@zen.dz',
          clubName: 'Zen Studio',
          city: 'Alger',
          status: 'en_attente',
          requestedAt: '2026-12-22T08:00:00.000Z',
          verificationDossier: {
            registrationNumber: '16/00-9988776B24',
            address: '12 Rue Didouche Mourad, Alger',
            phone: '+213550112233',
            isComplete: true,
            documents: [
              { kind: 'registre_commerce', label: 'RC', fileName: 'rc.pdf', fileSizeKb: 120, mimeType: 'application/pdf', uploadedAt: '2026-12-22T08:00:00.000Z' },
              { kind: 'agrement_sportif', label: 'Agrément', fileName: 'agr.pdf', fileSizeKb: 95, mimeType: 'application/pdf', uploadedAt: '2026-12-22T08:00:00.000Z' },
              { kind: 'piece_identite', label: 'ID', fileName: 'id.jpg', fileSizeKb: 210, mimeType: 'image/jpeg', uploadedAt: '2026-12-22T08:00:00.000Z' },
              { kind: 'justificatif_adresse', label: 'Bail', fileName: 'bail.pdf', fileSizeKb: 180, mimeType: 'application/pdf', uploadedAt: '2026-12-22T08:00:00.000Z' },
            ],
          },
        },
      ],
    });
    const verifiedRes = applyRoleRequestModeration(baseWithCompleteDossier, {
      source: 'club_role',
      requestId: 'cr-verified',
      status: 'valide',
      actor: {
        userId: 'founder-uid',
        email: PRIMARY_ADMIN_EMAIL,
        mode: 'admin',
        isAdmin: true,
        isPrimaryAdmin: true,
      },
      nowIso: '2026-12-22T09:00:00.000Z',
    });
    assert.equal(verifiedRes.ok, true);
    assert.equal(verifiedRes.next.clubs[0].isVerified, true);
    assert.equal(verifiedRes.next.clubs[0].verificationStatus, 'verifie');
  });
});


