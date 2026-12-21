import test from 'node:test';
import assert from 'node:assert/strict';
import {
  appendAuditLogEntry,
  computeAuditStats,
  createAuditLogEntry,
  csvEscapeFormulaSafe,
  exportAuditLogsCsv,
  filterAuditLogs,
  mergeAuditLogs,
  sanitizeAuditMetadata,
} from './auditLog';
import type { PulseClubDatabase } from '../types/pulseclub';

test('sanitizeAuditMetadata strips sensitive keys and base64 blobs and bounds count', () => {
  const cleaned = sanitizeAuditMetadata({
    status: 'valide',
    password: 'super-secret-password',
    apiToken: 'abc-123',
    selfieDataUrl: 'data:image/png;base64,iVBORw0KGgo=',
    note: 'Validé après contrôle',
    rawBlob: 'data:image/jpeg;base64,/9j/4AAQ',
    count: 4,
    invalidNum: Number.NaN,
    list: ['club-1', 'club-2'],
  });
  assert.ok(cleaned);
  assert.equal(cleaned.status, 'valide');
  assert.equal(cleaned.note, 'Validé après contrôle');
  assert.equal(cleaned.count, 4);
  assert.equal(cleaned.list, 'club-1, club-2');
  assert.equal(cleaned.rawBlob, '[contenu média omis]');
  assert.equal('password' in cleaned, false);
  assert.equal('apiToken' in cleaned, false);
  assert.equal('selfieDataUrl' in cleaned, false);
  assert.equal('invalidNum' in cleaned, false);
});

test('appendAuditLogEntry deduplicates by id and enforces cap', () => {
  const baseDb = { auditLogs: [] } as unknown as PulseClubDatabase;
  const e1 = createAuditLogEntry({
    id: 'evt-1',
    category: 'club',
    action: 'Club créé',
    summary: 'Club Alpha ajouté',
    actorRole: 'admin',
    actorName: 'Founder',
  });
  let db = appendAuditLogEntry(baseDb, e1, 50);
  db = appendAuditLogEntry(db, e1, 50);
  assert.equal(db.auditLogs?.length, 1);

  for (let i = 0; i < 60; i += 1) {
    db = appendAuditLogEntry(
      db,
      createAuditLogEntry({
        id: `evt-bulk-${i}`,
        category: 'member',
        action: `Action ${i}`,
        summary: `Résumé ${i}`,
        actorRole: 'club',
        actorName: 'Manager',
      }),
      50
    );
  }
  assert.equal(db.auditLogs?.length, 50);
  assert.equal(db.auditLogs?.[0].id, 'evt-bulk-59');
});

test('mergeAuditLogs prioritizes cloud version on matching id and sorts descending', () => {
  const olderLocal = createAuditLogEntry({
    id: 'evt-a',
    timestamp: '2026-12-20T10:00:00.000Z',
    category: 'role',
    action: 'Demande de rôle',
    summary: 'Soumission locale',
    actorRole: 'visiteur',
    source: 'local',
  });
  const sameCloud = createAuditLogEntry({
    id: 'evt-a',
    timestamp: '2026-12-20T10:00:00.000Z',
    category: 'role',
    action: 'Demande de rôle',
    summary: 'Soumission cloud',
    actorRole: 'visiteur',
    source: 'cloud',
  });
  const newerLocal = createAuditLogEntry({
    id: 'evt-b',
    timestamp: '2026-12-21T09:00:00.000Z',
    category: 'ad',
    severity: 'warning',
    action: 'Publicité refusée',
    summary: 'Annonce refusée',
    reason: 'Contenu non conforme',
    actorRole: 'admin',
    actorEmail: 'forslog@gmail.com',
    source: 'local',
  });

  const merged = mergeAuditLogs([olderLocal, newerLocal], [sameCloud]);
  assert.equal(merged.length, 2);
  assert.equal(merged[0].id, 'evt-b');
  assert.equal(merged[1].id, 'evt-a');
  assert.equal(merged[1].source, 'cloud');
  assert.equal(merged[1].summary, 'Soumission cloud');
});

test('filterAuditLogs filters by text, reason, severity, category, club, and dates', () => {
  const e1 = createAuditLogEntry({
    id: 'evt-1',
    timestamp: '2026-12-19T12:00:00.000Z',
    category: 'club',
    severity: 'critical',
    action: 'Club suspendu',
    summary: 'Club Marina suspendu',
    reason: 'Non-respect du règlement',
    actorName: 'Founder',
    actorEmail: 'forslog@gmail.com',
    actorRole: 'admin',
    clubId: 'club-marina',
    clubName: 'Marina Club',
  });
  const e2 = createAuditLogEntry({
    id: 'evt-2',
    timestamp: '2026-12-21T08:00:00.000Z',
    category: 'payment',
    severity: 'info',
    action: 'Paiement reçu',
    summary: 'Abonnement annuel payé',
    actorName: 'Amina',
    actorEmail: 'amina@example.com',
    actorRole: 'club',
    clubId: 'club-centre',
    clubName: 'Centre Alger',
  });

  assert.equal(filterAuditLogs([e1, e2], { search: 'règlement' }).length, 1);
  assert.equal(filterAuditLogs([e1, e2], { category: 'payment' })[0].id, 'evt-2');
  assert.equal(filterAuditLogs([e1, e2], { severity: 'critical' })[0].id, 'evt-1');
  assert.equal(filterAuditLogs([e1, e2], { clubId: 'club-marina' })[0].id, 'evt-1');
  assert.equal(filterAuditLogs([e1, e2], { dateFrom: '2026-12-21' })[0].id, 'evt-2');

  const stats = computeAuditStats([e1, e2], new Date('2026-12-21T12:00:00.000Z'));
  assert.equal(stats.total, 2);
  assert.equal(stats.todayCount, 1);
  assert.equal(stats.criticalCount, 1);
  assert.equal(stats.uniqueActors, 2);
});

test('exportAuditLogsCsv neutralizes CSV formula injection', () => {
  assert.equal(csvEscapeFormulaSafe('=SUM(A1:A2)'), `"'=SUM(A1:A2)"`);
  assert.equal(csvEscapeFormulaSafe('+cmd'), `"'+cmd"`);
  const entry = createAuditLogEntry({
    id: 'evt-csv',
    category: 'security',
    action: '=ALERT()',
    summary: 'Test "quote"',
    reason: '@mention',
    actorRole: 'admin',
    actorName: 'Founder',
  });
  const csv = exportAuditLogsCsv([entry]);
  assert.ok(csv.startsWith('\uFEFF'));
  assert.ok(csv.includes(`"'=ALERT()"`));
  assert.ok(csv.includes(`"Test ""quote"""`));
  assert.ok(csv.includes(`"'@mention"`));
});
