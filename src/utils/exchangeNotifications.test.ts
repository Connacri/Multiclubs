import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mergeExchangeNotifications } from './exchangeNotifications';
import { backfillClubOwners } from './clubScope';

test('notifications cloud : bon destinataire, sans doublon', () => {
  const data: any = {
    stages: [{ id: 's1', creatorUid: 'org', title: 'T', format: 'stage', clubName: 'C', date: 'd', createdAt: 'c' }],
    applications: [{ id: 'a1', organizerUid: 'org', applicantUid: 'x', status: 'en_attente', stageTitle: 'T', applicantName: 'N', createdAt: 'c' }],
    notices: [],
  };
  const organizer = mergeExchangeNotifications({ notifications: [] } as any, 'org', data);
  assert.deepEqual(organizer.notifications.map((n) => n.id), ['ap:a1:new']);
  assert.equal(mergeExchangeNotifications(organizer, 'org', data), organizer);
});

test('la demande validée fait foi pour le propriétaire du club', () => {
  const db: any = { clubs: [{ id: 'c', ownerUid: 'admin' }], clubRoleRequests: [{ status: 'valide', clubId: 'c', userId: 'gerant' }] };
  assert.equal(backfillClubOwners(db).clubs[0].ownerUid, 'gerant');
});
