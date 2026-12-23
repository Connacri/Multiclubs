import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  getOwnedCoachesForSession,
  getOwnedMembersForSession,
  getStorageScopeKey,
  resolveActiveProfileIdentity,
  resolveSafeActiveCoachId,
  resolveSafeActiveMemberId,
} from './profileIsolation';

describe('profileIsolation — strict user/role/profile isolation', () => {
  const coaches = [
    { id: 'c-1', ownerUid: 'uid-a', email: 'a@coach.dz', primaryClubId: 'club-1' },
    { id: 'c-2', ownerUid: 'uid-b', email: 'b@coach.dz', primaryClubId: 'club-2' },
    { id: 'c-3', email: 'legacy@coach.dz', primaryClubId: 'club-1' },
  ];

  const members = [
    { id: 'm-1', ownerUid: 'uid-m1', email: 'm1@dz.com', clubId: 'club-1' },
    { id: 'm-2', ownerUid: 'uid-m2', email: 'm2@dz.com', clubId: 'club-2' },
    { id: 'm-3', email: 'm3@dz.com', clubId: 'club-1' },
  ];

  it('builds isolated per-account storage scope keys', () => {
    assert.equal(getStorageScopeKey(null), 'anon');
    assert.equal(getStorageScopeKey(''), 'anon');
    assert.equal(getStorageScopeKey('  '), 'anon');
    assert.equal(getStorageScopeKey('abc_123-XYZ'), 'uid-abc_123-XYZ');
    assert.equal(getStorageScopeKey('uid/with:bad?chars'), 'uid-uidwithbadchars');
  });

  it('never leaks another coach profile when signed in as coach or visitor', () => {
    assert.deepEqual(
      getOwnedCoachesForSession(coaches, {
        role: 'coach',
        isAdmin: false,
        userUid: 'uid-a',
        userEmail: 'a@coach.dz',
      }).map((c) => c.id),
      ['c-1']
    );

    assert.equal(
      resolveSafeActiveCoachId(coaches, {
        role: 'coach',
        isAdmin: false,
        userUid: 'uid-a',
        userEmail: 'a@coach.dz',
        activeCoachId: 'c-2', // tampered to another coach
      }),
      'c-1'
    );

    // User with no coach profile gets undefined (never falls back to c-1)
    assert.equal(
      resolveSafeActiveCoachId(coaches, {
        role: 'coach',
        isAdmin: false,
        userUid: 'uid-new',
        userEmail: 'new@coach.dz',
        activeCoachId: 'c-1',
      }),
      undefined
    );

    // Matches legacy coach by email when ownerUid is absent
    assert.equal(
      resolveSafeActiveCoachId(coaches, {
        role: 'coach',
        isAdmin: false,
        userUid: 'uid-legacy',
        userEmail: 'LEGACY@coach.dz',
      }),
      'c-3'
    );
  });

  it('never leaks another member profile to a client session', () => {
    assert.deepEqual(
      getOwnedMembersForSession(members, {
        role: 'client',
        isAdmin: false,
        userUid: 'uid-m2',
        userEmail: 'm2@dz.com',
      }).map((m) => m.id),
      ['m-2']
    );

    assert.equal(
      resolveSafeActiveMemberId(members, {
        role: 'client',
        isAdmin: false,
        userUid: 'uid-m2',
        userEmail: 'm2@dz.com',
        activeMemberId: 'm-1', // tampered to another member
      }),
      'm-2'
    );

    // Brand-new client gets undefined, never members[0]
    assert.equal(
      resolveSafeActiveMemberId(members, {
        role: 'client',
        isAdmin: false,
        userUid: 'uid-nobody',
        userEmail: 'nobody@dz.com',
        activeMemberId: 'm-1',
      }),
      undefined
    );

    // Club manager only sees members in its own active club
    assert.deepEqual(
      getOwnedMembersForSession(members, {
        role: 'club',
        isAdmin: false,
        activeClubId: 'club-2',
      }).map((m) => m.id),
      ['m-2']
    );

    // Club manager with no club sees no members
    assert.deepEqual(
      getOwnedMembersForSession(members, {
        role: 'club',
        isAdmin: false,
        activeClubId: undefined,
      }),
      []
    );
  });

  it('gives verified admin access to manage all coaches and members in admin mode only', () => {
    assert.equal(
      getOwnedCoachesForSession(coaches, { role: 'admin', isAdmin: true }).length,
      3
    );
    assert.equal(
      getOwnedMembersForSession(members, { role: 'admin', isAdmin: true }).length,
      3
    );
    // Even an admin switched into client mode only acts as their own member (not m-1)
    assert.equal(
      resolveSafeActiveMemberId(members, {
        role: 'client',
        isAdmin: true,
        userUid: 'uid-admin',
        userEmail: 'forslog@gmail.com',
      }),
      undefined
    );
  });

  it('keeps active identity chips strictly isolated per role', () => {
    assert.deepEqual(
      resolveActiveProfileIdentity({
        role: 'admin',
        userDisplayName: 'Fondateur',
        userEmail: 'forslog@gmail.com',
        userPhotoUrl: 'https://example.com/admin.png',
        ownedCoach: { name: 'Wrong Coach', avatarUrl: 'https://example.com/coach.png' },
      }),
      {
        displayName: 'Fondateur',
        subtitle: 'Rôle : Administrateur',
        avatarUrl: 'https://example.com/admin.png',
      }
    );

    assert.deepEqual(
      resolveActiveProfileIdentity({
        role: 'visiteur',
        userDisplayName: 'Amine',
        userPhotoUrl: undefined,
        ownedCoach: { name: 'Wrong Coach', avatarUrl: 'https://example.com/coach.png' },
      }),
      {
        displayName: 'Amine',
        subtitle: 'Rôle : Visiteur',
        avatarUrl: undefined,
      }
    );

    assert.deepEqual(
      resolveActiveProfileIdentity({
        role: 'club',
        userDisplayName: 'Owner',
        ownedClub: undefined,
      }),
      {
        displayName: 'Owner',
        subtitle: 'Club (à créer)',
        avatarUrl: undefined,
      }
    );
  });
});
