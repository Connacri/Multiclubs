import test from 'node:test';
import assert from 'node:assert/strict';
import {
  canClubManageRecord,
  canSyncClubRecordToCloud,
  checkClubOwnership,
  filterItemsByOwnedClubs,
  getOwnedClubsForSession,
  resolveSafeManagedClubId,
} from './clubIsolation';

const CLUBS = [
  { id: 'club-a', ownerUid: 'uid-a' },
  { id: 'club-b', ownerUid: 'uid-b' },
  { id: 'club-legacy', ownerUid: undefined },
];

test('getOwnedClubsForSession strictly locks signed-in club owner to own clubs', () => {
  const owned = getOwnedClubsForSession(CLUBS, {
    role: 'club',
    isAdmin: false,
    userUid: 'uid-a',
    activeClubId: 'club-b', // tampered activeClubManagerId
  });
  assert.deepEqual(
    owned.map((c) => c.id),
    ['club-a']
  );
});

test('getOwnedClubsForSession never exposes another owner club even with zero owned clubs', () => {
  const owned = getOwnedClubsForSession(CLUBS, {
    role: 'club',
    isAdmin: false,
    userUid: 'uid-c',
    activeClubId: 'club-a', // belongs to uid-a
  });
  assert.deepEqual(
    owned.map((c) => c.id),
    [] // cloisonnement strict : un club sans propriétaire n'est attribué à personne
  );

  const ownedOnlyOthers = getOwnedClubsForSession(
    [
      { id: 'club-a', ownerUid: 'uid-a' },
      { id: 'club-b', ownerUid: 'uid-b' },
    ],
    {
      role: 'club',
      isAdmin: false,
      userUid: 'uid-c',
      activeClubId: 'club-a',
    }
  );
  assert.equal(ownedOnlyOthers.length, 0);
});

test('resolveSafeManagedClubId ignores tampered club ID and falls back to own club', () => {
  const safeId = resolveSafeManagedClubId(CLUBS, {
    role: 'club',
    isAdmin: false,
    userUid: 'uid-a',
    activeClubId: 'club-b',
  });
  assert.equal(safeId, 'club-a');
});

test('checkClubOwnership allows own club and blocks other clubs or empty/global clubId', () => {
  const ctx = {
    role: 'club' as const,
    isAdmin: false,
    userUid: 'uid-a',
    activeClubId: 'club-a',
    clubs: CLUBS,
  };
  assert.equal(checkClubOwnership(ctx, 'club-a').ok, true);
  assert.equal(checkClubOwnership(ctx, 'club-b').ok, false);
  assert.equal(checkClubOwnership(ctx, '').ok, false);
  assert.equal(checkClubOwnership(ctx, undefined).ok, false);
  // Prevent stealing/moving an item from club-b into club-a
  assert.equal(checkClubOwnership(ctx, 'club-a', 'club-b').ok, false);
  // Prevent reassigning own item into club-b
  assert.equal(checkClubOwnership(ctx, 'club-b', 'club-a').ok, false);
  // Admin can act across all clubs
  assert.equal(
    checkClubOwnership({ ...ctx, role: 'admin', isAdmin: true }, 'club-b', 'club-a').ok,
    true
  );
});

test('checkClubOwnership allows immediate program creation on just-created club', () => {
  const ctx = {
    role: 'club' as const,
    isAdmin: false,
    userUid: 'uid-a',
    activeClubId: 'club-a',
    clubs: CLUBS,
    recentlyCreatedClubIds: new Set(['club-new-1']),
  };
  assert.equal(checkClubOwnership(ctx, 'club-new-1').ok, true);
  assert.equal(checkClubOwnership(ctx, 'club-b').ok, false);
});

test('canClubManageRecord blocks national holidays and other clubs', () => {
  const ctx = {
    role: 'club' as const,
    isAdmin: false,
    userUid: 'uid-a',
    activeClubId: 'club-a',
    clubs: CLUBS,
  };
  assert.equal(canClubManageRecord(ctx, 'club-a'), true);
  assert.equal(canClubManageRecord(ctx, 'club-b'), false);
  assert.equal(canClubManageRecord(ctx, 'club-a', { isNationalHoliday: true }), false);
  assert.equal(canClubManageRecord(ctx, undefined), false);
});

test('filterItemsByOwnedClubs and canSyncClubRecordToCloud respect tenant isolation', () => {
  const items = [
    { id: '1', clubId: 'club-a' },
    { id: '2', clubId: 'club-b' },
    { id: '3', clubId: '' },
  ];
  assert.deepEqual(
    filterItemsByOwnedClubs(items, new Set(['club-a'])).map((i) => i.id),
    ['1']
  );
  assert.deepEqual(
    filterItemsByOwnedClubs(items, new Set(['club-a']), { includeGlobalNational: true }).map(
      (i) => i.id
    ),
    ['1', '3']
  );

  assert.equal(
    canSyncClubRecordToCloud(
      {
        role: 'club',
        isAdmin: false,
        userUid: 'uid-a',
        emailVerified: true,
        activeClubId: 'club-a',
        clubs: CLUBS,
      },
      'club-a'
    ),
    true
  );
  assert.equal(
    canSyncClubRecordToCloud(
      {
        role: 'club',
        isAdmin: false,
        userUid: 'uid-a',
        emailVerified: true,
        activeClubId: 'club-a',
        clubs: CLUBS,
      },
      'club-b'
    ),
    false
  );
});
