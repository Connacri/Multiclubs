import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { Club, Member, ScheduleEvent } from '../types/pulseclub';
import {
  buildMasterclassAdCampaign,
  computeFreeSlotsForClubWeek,
  findMatchingClubsForDiscipline,
  findMatchingMembersForDiscipline,
  isValidAlgerianPhone,
  validateCoachApplication,
  validateMasterclassProposal,
} from './coachMarketplace';

const MOCK_CLUBS: Club[] = [
  {
    id: 'c1',
    name: 'PulseClub Alger',
    city: 'Alger',
    address: 'Rue Didouche',
    phone: '+213 21 63 18 20',
    capacity: 120,
    disciplines: ['CrossFit', 'Boxe & MMA'],
    openingHours: '07:00-22:00',
    imageUrl: '',
    managerName: 'Yacine',
    rating: 4.9,
  },
  {
    id: 'c2',
    name: 'PulseClub Oran',
    city: 'Oran',
    address: 'Front de mer',
    phone: '+213 41 20 11 10',
    capacity: 90,
    disciplines: ['Padel', 'Natation'],
    openingHours: '08:00-22:00',
    imageUrl: '',
    managerName: 'Nadia',
    rating: 4.8,
  },
];

const MOCK_MEMBERS: Member[] = [
  {
    id: 'm1',
    memberCode: 'PC-1',
    fullName: 'Karim',
    email: 'k@dz.com',
    phone: '0550112233',
    emergencyContact: '0550112234',
    clubId: 'c1',
    disciplines: ['CrossFit', 'Musculation'],
    planType: 'mensuel',
    startDate: '2026-01-01',
    endDate: '2026-12-31',
    status: 'actif',
    performanceScore: 80,
    sessionsGoalPerWeek: 3,
    createdAt: '2026-01-01',
  },
  {
    id: 'm2',
    memberCode: 'PC-2',
    fullName: 'Meriem',
    email: 'm@dz.com',
    phone: '0661112233',
    emergencyContact: '0661112234',
    clubId: 'c2',
    disciplines: ['Padel'],
    planType: 'mensuel',
    startDate: '2026-01-01',
    endDate: '2026-12-31',
    status: 'actif',
    performanceScore: 85,
    sessionsGoalPerWeek: 3,
    createdAt: '2026-01-01',
  },
];

describe('coachMarketplace helpers', () => {
  it('validates Algerian mobile phone numbers', () => {
    assert.equal(isValidAlgerianPhone('0550 12 34 56'), true);
    assert.equal(isValidAlgerianPhone('+213 661 22 33 44'), true);
    assert.equal(isValidAlgerianPhone('0770123456'), true);
    assert.equal(isValidAlgerianPhone('0123456789'), false);
  });

  it('matches clubs and adhérents sharing the exact discipline', () => {
    assert.deepEqual(
      findMatchingClubsForDiscipline(MOCK_CLUBS, 'CrossFit').map((c) => c.id),
      ['c1']
    );
    assert.deepEqual(
      findMatchingMembersForDiscipline(MOCK_MEMBERS, 'Padel').map((m) => m.id),
      ['m2']
    );
  });

  it('computes free hourly slots by excluding occupied club hours', () => {
    const events: ScheduleEvent[] = [
      {
        id: 'ev1',
        title: 'WOD',
        clubId: 'c1',
        discipline: 'CrossFit',
        kind: 'cours',
        coach: 'Amira',
        room: 'A',
        date: '2026-12-21',
        startTime: '09:00',
        endTime: '11:00',
        capacity: 12,
        registeredMemberIds: [],
        extraPrice: 1000,
        level: 'Tous niveaux',
      },
    ];
    const free = computeFreeSlotsForClubWeek(events, 'c1', ['2026-12-21']);
    assert.equal(free.some((s) => s.startTime === '09:00'), false);
    assert.equal(free.some((s) => s.startTime === '10:00'), false);
    assert.equal(free.some((s) => s.startTime === '08:00'), true);
    assert.equal(free.some((s) => s.startTime === '11:00'), true);
  });

  it('validates coach club applications and masterclass proposals', () => {
    assert.equal(
      validateCoachApplication({
        coachName: 'Sofiane Haddad',
        phone: '0550 22 33 44',
        clubId: 'c1',
        proposedDisciplines: ['Boxe & MMA'],
        hourlyRateDzd: 2500,
      }).ok,
      true
    );
    assert.equal(
      validateCoachApplication({
        coachName: 'S',
        phone: '0550223344',
        clubId: 'c1',
        proposedDisciplines: [],
        hourlyRateDzd: 2500,
      }).ok,
      false
    );
    assert.equal(
      validateMasterclassProposal({
        title: 'Masterclass Padel Smash',
        coachName: 'Rami',
        date: '2026-12-26',
        startTime: '15:00',
        endTime: '17:00',
        capacity: 12,
        priceDzd: 3500,
        phone: '0770 11 22 33',
      }).ok,
      true
    );
  });

  it('builds an active publicity campaign targeting clubs and adhérents', () => {
    const ad = buildMasterclassAdCampaign(
      {
        id: 'mc1',
        coachName: 'Rami',
        email: 'rami@dz.com',
        phone: '0770112233',
        title: 'Masterclass Padel Smash',
        discipline: 'Padel',
        format: 'masterclass',
        date: '2026-12-26',
        startTime: '15:00',
        endTime: '17:00',
        priceDzd: 3500,
        capacity: 12,
        locationNote: 'Alger / Club hôte recherché',
        description: 'Atelier tactique et smashs.',
        targetClubIds: ['c2'],
        interestedClubIds: [],
        interestedMemberIds: [],
        status: 'publiee',
        createdAt: '2026-12-20T00:00:00.000Z',
      },
      1,
      1
    );
    assert.equal(ad.status, 'active');
    assert.equal(ad.advertiserType, 'coach');
    assert.ok(ad.targetAudience.includes('club'));
    assert.ok(ad.targetAudience.includes('client'));
  });
});
