import { test } from 'node:test';
import assert from 'node:assert/strict';
import { scopeDatabaseForClub } from './clubScope';
import { dedupeImport, parseMemberList } from './memberImport';
import { reconcileRoleNotifications } from './roleNotifications';
import { expandDateRange } from './clubCalendar';
import { getOwnedClubsForSession } from './clubIsolation';

test('un club ne voit que ses données', () => {
  const db: any = {
    clubs: [{ id: 'a' }, { id: 'b' }],
    members: [{ id: 'm1', clubId: 'a' }, { id: 'm2', clubId: 'b' }],
    prepaidCards: [{ memberId: 'm1' }, { memberId: 'm2' }],
  };
  const view = scopeDatabaseForClub(db, new Set(['a']));
  assert.deepEqual(view.clubs.map((c) => c.id), ['a']);
  assert.equal(view.members.length, 1);
  assert.equal(view.prepaidCards.length, 1);
  assert.equal(scopeDatabaseForClub(db, new Set()).clubs.length, 0);
});

test('un compte connecté sans club ne récupère pas un club sans propriétaire', () => {
  const clubs = [{ id: 'seed' }, { id: 'b', ownerUid: 'u2' }];
  assert.deepEqual(getOwnedClubsForSession(clubs, { role: 'club', isAdmin: false, userUid: 'u1' }), []);
});

test('import : en-tête, guillemets, doublons, fratrie', () => {
  const rows = parseMemberList('Nom;Téléphone;Email\n"Ali; B";0550;A@x.dz\nSara;0550;\nSara;0550;');
  assert.equal(rows[0].fullName, 'Ali; B');
  assert.equal(dedupeImport(rows, []).length, 2);
});

test('notifications de rôle : stables, sans doublon, soldées après décision', () => {
  const req: any = { id: 'r1', applicantName: 'N', email: 'n@x.dz', requestedRole: 'coach', targetType: 'club', targetId: 'a', status: 'en_attente', requestedAt: '2026-01-01' };
  const first = reconcileRoleNotifications({ roleRequests: [req], notifications: [] } as any);
  assert.equal(first.notifications.length, 2);
  assert.equal(reconcileRoleNotifications(first), first);
  const done = reconcileRoleNotifications({ ...first, roleRequests: [{ ...req, status: 'valide', reviewedAt: '2026-01-02' }] });
  assert.ok(done.notifications.find((n) => n.id.endsWith(':reviewer'))!.read);
});

test('import : email partagé autorisé pour noms différents, doublon exact bloqué', () => {
  const existing = [{ fullName: 'Ali Ben', phone: '0550111222', email: 'parent@x.dz' }];
  const rows = [
    { fullName: 'Ali Ben', phone: '0660000000', email: 'parent@x.dz', discipline: '' },
    { fullName: 'Sara Ben', phone: '0550111222', email: 'parent@x.dz', discipline: '' },
  ];
  assert.deepEqual(dedupeImport(rows, existing).map((r) => r.fullName), ['Sara Ben']);
});

test('import : plafond à 500 lignes', () => {
  const csv = ['Nom;Téléphone;Email', ...Array.from({ length: 520 }, (_, i) => `Membre ${i};0550${i};`)].join('\n');
  assert.equal(parseMemberList(csv).length, 500);
});

test('plage de fermeture', () => {
  assert.equal(expandDateRange('2026-12-30', '2027-01-02').length, 4);
  assert.equal(expandDateRange('2027-01-02', '2027-01-01').length, 0);
});
