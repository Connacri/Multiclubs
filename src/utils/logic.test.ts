import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateAttendanceRate,
  calculateCashChange,
  calculateExtraTotal,
  canRegisterForEvent,
  computeMemberStatus,
  countConsecutiveAbsences,
  detectScheduleConflicts,
  formatCurrency,
  suggestFreeSlots,
  timesOverlap,
  validateImportedDatabase,
  validatePrepaidDebit,
  validateTimeRange,
} from './logic';
import type { AttendanceRecord, PrepaidCard, ScheduleEvent } from '../types/pulseclub';

test('computeMemberStatus detects active, expiring soon, expired, and suspended', () => {
  assert.equal(computeMemberStatus('2026-12-31', 10, false, '2026-12-01'), 'actif');
  assert.equal(computeMemberStatus('2026-12-08', 10, false, '2026-12-01'), 'expire_bientot');
  assert.equal(computeMemberStatus('2026-11-30', 10, false, '2026-12-01'), 'expire');
  assert.equal(computeMemberStatus('2027-06-01', 10, true, '2026-12-01'), 'suspendu');
});

test('validatePrepaidDebit enforces balance and active status', () => {
  const activeCard: PrepaidCard = {
    id: 'c1',
    code: 'PC-DZ-0001',
    holderName: 'Karim Benali',
    balance: 120,
    totalRecharged: 200,
    status: 'active',
    issuedAt: '2026-01-10',
    expiresAt: '2027-01-10',
  };
  assert.deepEqual(validatePrepaidDebit(activeCard, 55), { ok: true, newBalance: 65 });
  assert.equal(validatePrepaidDebit(activeCard, 150).ok, false);
  assert.equal(validatePrepaidDebit({ ...activeCard, status: 'bloquee' }, 20).ok, false);
  assert.equal(validatePrepaidDebit(undefined, 20).ok, false);
});

test('calculateCashChange computes exact change or rejects underpayment', () => {
  assert.deepEqual(calculateCashChange(45, 50), { ok: true, change: 5 });
  assert.deepEqual(calculateCashChange(49.5, 100), { ok: true, change: 50.5 });
  assert.equal(calculateCashChange(60, 50).ok, false);
});

test('calculateExtraTotal handles sessions and hours cleanly', () => {
  assert.equal(calculateExtraTotal(15, 3), 45);
  assert.equal(calculateExtraTotal(22.5, 2), 45);
  assert.equal(calculateExtraTotal(-10, 2), 0);
});

test('calculateAttendanceRate and countConsecutiveAbsences ignore excused records', () => {
  const records: AttendanceRecord[] = [
    { id: '1', memberId: 'm1', clubId: 'cl1', discipline: 'Natation', date: '2026-12-10', checkInTime: '18:00', status: 'absent' },
    { id: '2', memberId: 'm1', clubId: 'cl1', discipline: 'Natation', date: '2026-12-08', checkInTime: '18:00', status: 'excuse' },
    { id: '3', memberId: 'm1', clubId: 'cl1', discipline: 'Natation', date: '2026-12-06', checkInTime: '18:00', status: 'absent' },
    { id: '4', memberId: 'm1', clubId: 'cl1', discipline: 'Natation', date: '2026-12-03', checkInTime: '18:00', status: 'present' },
  ];
  assert.equal(calculateAttendanceRate(records, 'm1'), 33);
  assert.equal(countConsecutiveAbsences(records, 'm1'), 2);
});

test('canRegisterForEvent blocks duplicates and full capacity', () => {
  const event: ScheduleEvent = {
    id: 'e1',
    title: 'Tournoi Padel',
    clubId: 'cl3',
    discipline: 'Padel',
    kind: 'tournoi',
    coach: 'Omar',
    room: 'Court 1',
    date: '2026-12-22',
    startTime: '10:00',
    endTime: '13:00',
    capacity: 2,
    registeredMemberIds: ['m1'],
    extraPrice: 25,
    level: 'Tous niveaux',
  };
  assert.equal(canRegisterForEvent(event, 'm2').ok, true);
  assert.equal(canRegisterForEvent(event, 'm1').ok, false);
  assert.equal(canRegisterForEvent({ ...event, registeredMemberIds: ['m1', 'm3'] }, 'm2').ok, false);
});

test('formatCurrency formats DZD, EUR and MAD properly', () => {
  const dzd = formatCurrency(4500, 'DZD');
  const eur = formatCurrency(120, 'EUR');
  const mad = formatCurrency(450, 'MAD');
  assert.ok(dzd.includes('DZD'));
  assert.ok(eur.includes('€'));
  assert.ok(mad.includes('MAD'));
});

test('validateImportedDatabase rejects malformed payloads', () => {
  assert.equal(validateImportedDatabase(null), false);
  assert.equal(validateImportedDatabase({ foo: 'bar' }), false);
  assert.equal(
    validateImportedDatabase({
      clubs: [],
      members: [],
      payments: [],
      events: [],
      prepaidCards: [],
      settings: {},
    }),
    true
  );
});

test('timesOverlap and validateTimeRange handle adjacent and invalid slots', () => {
  assert.equal(timesOverlap('09:00', '10:00', '10:00', '11:00'), false);
  assert.equal(timesOverlap('09:00', '10:30', '10:00', '11:00'), true);
  assert.equal(validateTimeRange('11:00', '10:00').ok, false);
  assert.equal(validateTimeRange('10:00', '10:15').ok, false);
  assert.equal(validateTimeRange('10:00', '11:30').durationMinutes, 90);
});

test('detectScheduleConflicts catches room overlap, cross-club coach overlap, and skips self edit', () => {
  const events: ScheduleEvent[] = [
    {
      id: 'ev-a',
      title: 'CrossFit Matin',
      clubId: 'club-centre',
      discipline: 'CrossFit',
      kind: 'cours',
      coach: 'Amira Benali',
      room: 'Zone Turf A',
      date: '2026-12-20',
      startTime: '08:00',
      endTime: '09:30',
      capacity: 12,
      registeredMemberIds: [],
      extraPrice: 18,
      level: 'Tous niveaux',
    },
  ];
  // Room clash in same club with different coach
  const roomClash = detectScheduleConflicts(events, {
    clubId: 'club-centre',
    room: 'Zone Turf A',
    coach: 'Nabil Ouali',
    date: '2026-12-20',
    startTime: '09:00',
    endTime: '10:00',
  });
  assert.equal(roomClash.length, 1);
  assert.equal(roomClash[0].type, 'salle');

  // Coach clash in ANOTHER club
  const coachClash = detectScheduleConflicts(events, {
    clubId: 'club-marina',
    room: 'Studio Lumière',
    coach: 'Amira Benali',
    date: '2026-12-20',
    startTime: '08:30',
    endTime: '09:15',
  });
  assert.equal(coachClash.length, 1);
  assert.equal(coachClash[0].type, 'coach');

  // Self edit excluded
  const selfEdit = detectScheduleConflicts(events, {
    id: 'ev-a',
    clubId: 'club-centre',
    room: 'Zone Turf A',
    coach: 'Amira Benali',
    date: '2026-12-20',
    startTime: '08:15',
    endTime: '09:30',
  });
  assert.equal(selfEdit.length, 0);

  // Free slot suggestions avoid 08:00–09:30
  const free = suggestFreeSlots(events, {
    clubId: 'club-centre',
    room: 'Zone Turf A',
    coach: 'Amira Benali',
    date: '2026-12-20',
    durationMinutes: 60,
  });
  assert.ok(free.length >= 2);
  assert.ok(free.every((s) => !timesOverlap(s.startTime, s.endTime, '08:00', '09:30')));
});
