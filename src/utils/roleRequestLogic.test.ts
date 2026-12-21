import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { ClubRoleRequest, RoleChangeRequest } from '../types/pulseclub';
import { findUserRoleRequest, upsertSingleRoleRequest } from './roleRequestLogic';

describe('upsertSingleRoleRequest', () => {
  it('creates a single request for a new user and links clubRoleRequests when requesting club', () => {
    const res = upsertSingleRoleRequest([], [], {
      userId: 'u-1',
      applicantName: 'Nadia',
      email: 'nadia@dz.com',
      currentRole: 'visiteur',
      requestedRole: 'club',
      targetType: 'admin',
      message: 'PulseClub Tipaza',
      nowIso: '2026-12-21T10:00:00Z',
    });

    assert.equal(res.isUpdate, false);
    assert.equal(res.roleRequests.length, 1);
    assert.equal(res.clubRoleRequests.length, 1);
    assert.equal(res.request.status, 'en_attente');
  });

  it('updates the existing request in place, resets validation status, and deduplicates legacy entries', () => {
    const prevRoles: RoleChangeRequest[] = [
      {
        id: 'rr-old',
        userId: 'u-1',
        applicantName: 'Nadia',
        email: 'nadia@dz.com',
        currentRole: 'visiteur',
        requestedRole: 'club',
        status: 'refusee',
        reviewedAt: '2026-12-19T10:00:00Z',
        reviewedBy: 'forslog@gmail.com',
        moderationReason: 'Manque de détails',
        requestedAt: '2026-12-18T10:00:00Z',
      },
      {
        id: 'rr-dup',
        applicantName: 'Nadia',
        email: 'NADIA@dz.com',
        currentRole: 'visiteur',
        requestedRole: 'coach',
        status: 'en_attente',
        requestedAt: '2026-12-17T10:00:00Z',
      },
      {
        id: 'rr-other',
        userId: 'u-2',
        applicantName: 'Karim',
        email: 'karim@dz.com',
        currentRole: 'visiteur',
        requestedRole: 'coach',
        status: 'en_attente',
        requestedAt: '2026-12-18T10:00:00Z',
      },
    ];
    const prevClubReqs: ClubRoleRequest[] = [
      {
        id: 'cr-old',
        userId: 'u-1',
        applicantName: 'Nadia',
        email: 'nadia@dz.com',
        clubName: 'Old Name',
        status: 'refusee',
        requestedAt: '2026-12-18T10:00:00Z',
      },
    ];

    const res = upsertSingleRoleRequest(prevRoles, prevClubReqs, {
      userId: 'u-1',
      applicantName: 'Nadia B.',
      email: 'nadia@dz.com',
      currentRole: 'visiteur',
      requestedRole: 'club',
      targetType: 'admin',
      message: 'Nouveau Club Tipaza complet',
      nowIso: '2026-12-21T12:00:00Z',
    });

    assert.equal(res.isUpdate, true);
    assert.equal(res.request.id, 'rr-old');
    assert.equal(res.request.status, 'en_attente');
    assert.equal(res.request.moderationReason, undefined);
    assert.equal(res.request.reviewedAt, undefined);
    assert.equal(res.roleRequests.length, 2); // u-1 (deduped) + u-2
    assert.equal(res.clubRoleRequests.length, 1);
    assert.equal(res.clubRoleRequests[0].id, 'cr-old');
    assert.equal(res.clubRoleRequests[0].status, 'en_attente');
  });

  it('removes stale pending clubRoleRequest when user changes their request away from club', () => {
    const prevRoles: RoleChangeRequest[] = [
      {
        id: 'rr-1',
        userId: 'u-1',
        applicantName: 'Ali',
        email: 'ali@dz.com',
        currentRole: 'visiteur',
        requestedRole: 'club',
        status: 'en_attente',
        requestedAt: '2026-12-20T10:00:00Z',
      },
    ];
    const prevClubReqs: ClubRoleRequest[] = [
      {
        id: 'cr-1',
        userId: 'u-1',
        applicantName: 'Ali',
        email: 'ali@dz.com',
        clubName: 'Ali Club',
        status: 'en_attente',
        requestedAt: '2026-12-20T10:00:00Z',
      },
    ];

    const res = upsertSingleRoleRequest(prevRoles, prevClubReqs, {
      userId: 'u-1',
      applicantName: 'Ali',
      email: 'ali@dz.com',
      currentRole: 'visiteur',
      requestedRole: 'coach',
      targetType: 'club',
      targetId: 'club-a',
      targetName: 'PulseClub Centre',
      nowIso: '2026-12-21T14:00:00Z',
    });

    assert.equal(res.isUpdate, true);
    assert.equal(res.roleRequests.length, 1);
    assert.equal(res.roleRequests[0].requestedRole, 'coach');
    assert.equal(res.clubRoleRequests.length, 0);
    assert.equal(findUserRoleRequest(res.roleRequests, { userId: 'u-1' })?.targetName, 'PulseClub Centre');
  });
});
