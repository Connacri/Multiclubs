import test from 'node:test';
import assert from 'node:assert/strict';
import type { Club, CoachProfile, Holiday } from '../types/pulseclub';
import {
  getClubHolidayStatus,
  getCoachHolidayStatus,
  getHolidayForDate,
  getMonthDaysMatrix,
  getUpcomingHolidays,
} from './holidays';

const baseClubOpen: Club = {
  id: 'club-centre',
  name: 'PulseClub Alger Centre',
  city: 'Alger Centre (16)',
  address: '42 Rue Didouche Mourad',
  phone: '+213 21 63 18 20',
  capacity: 180,
  disciplines: ['CrossFit'],
  openingHours: '06h30 – 22h30',
  imageUrl: '',
  managerName: 'Amira Benali',
  rating: 4.9,
  worksOnHolidays: true,
  holidayHours: '09h00 – 14h00',
};

const baseClubClosed: Club = {
  ...baseClubOpen,
  id: 'club-marina',
  name: 'PulseClub Baie',
  worksOnHolidays: false,
};

const coachWorks: CoachProfile = {
  id: 'c1',
  name: 'Amira Benali',
  email: 'amira@pulseclub.dz',
  phone: '0550 10 22 44',
  primaryClubId: 'club-centre',
  specialties: ['CrossFit'],
  weeklyHoursTarget: 24,
  worksOnHolidays: true,
};

const coachOff: CoachProfile = {
  ...coachWorks,
  id: 'c2',
  name: 'Sofiane Haddad',
  primaryClubId: 'club-marina',
  worksOnHolidays: false,
};

const sampleHolidays: Holiday[] = [
  { id: 'h1', date: '2027-01-12', title: 'Yennayer', scope: 'national' },
  { id: 'h2', date: '2026-12-23', title: 'Fermeture inventaire', scope: 'club', clubId: 'club-marina' },
  { id: 'h3', date: '2026-11-01', title: 'Révolution', scope: 'national' },
];

test('getHolidayForDate prefers club-specific holiday and respects global holidays', () => {
  assert.equal(getHolidayForDate(sampleHolidays, '2027-01-12', 'club-centre')?.title, 'Yennayer');
  assert.equal(getHolidayForDate(sampleHolidays, '2026-12-23', 'club-marina')?.title, 'Fermeture inventaire');
  assert.equal(getHolidayForDate(sampleHolidays, '2026-12-23', 'club-centre'), undefined);
  assert.equal(getHolidayForDate(sampleHolidays, '2026-12-23')?.title, 'Fermeture inventaire');
});

test('getClubHolidayStatus distinguishes open reduced hours vs closed club', () => {
  const yennayer = sampleHolidays[0];
  const open = getClubHolidayStatus(baseClubOpen, yennayer);
  const closed = getClubHolidayStatus(baseClubClosed, yennayer);
  assert.equal(open.open, true);
  assert.equal(open.hours, '09h00 – 14h00');
  assert.equal(closed.open, false);

  const clubClosure = sampleHolidays[1];
  assert.equal(getClubHolidayStatus(baseClubClosed, clubClosure).open, false);
  assert.equal(getClubHolidayStatus(baseClubOpen, clubClosure).open, true);
  assert.equal(getClubHolidayStatus(baseClubOpen, clubClosure).hours, baseClubOpen.openingHours);
});

test('getCoachHolidayStatus respects coach holiday flag and club closure', () => {
  const yennayer = sampleHolidays[0];
  assert.equal(getCoachHolidayStatus(coachWorks, baseClubOpen, yennayer).working, true);
  assert.equal(getCoachHolidayStatus(coachOff, baseClubOpen, yennayer).working, false);
  assert.equal(getCoachHolidayStatus(coachWorks, baseClubClosed, yennayer).working, false);
});

test('getUpcomingHolidays filters and sorts chronologically', () => {
  const upcoming = getUpcomingHolidays(sampleHolidays, '2026-12-01');
  assert.deepEqual(
    upcoming.map((h) => h.id),
    ['h2', 'h1']
  );
});

test('getMonthDaysMatrix generates Monday-first grid with exact day count', () => {
  const dec2026 = getMonthDaysMatrix(2026, 11);
  // Dec 1, 2026 is a Tuesday -> 1 leading null (Monday)
  assert.equal(dec2026[0], null);
  assert.equal(dec2026[1], '2026-12-01');
  assert.equal(dec2026[dec2026.length - 1], '2026-12-31');
});
