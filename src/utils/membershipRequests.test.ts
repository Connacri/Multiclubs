import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import type { MembershipCoachingRequest, PulseClubDatabase } from '../types/pulseclub';
import {
  applyClubSlotApproval,
  attachPersonalCoachToMember,
  filterRequestsForApplicant,
  filterRequestsForClub,
  filterRequestsForCoach,
  getSuggestedCoachesForClub,
  resolveClubReviewStatus,
} from './membershipRequests';

function makeBaseDb(): PulseClubDatabase {
  const db: PulseClubDatabase = {
    version: 8,
    clubs: [],
    coaches: [],
    plans: [],
    members: [],
    extras: [],
    prepaidCards: [],
    payments: [],
    events: [],
    attendance: [],
    performances: [],
    notifications: [],
    waitlistByEvent: {},
    membershipCoachingRequests: [],
    settings: {
      organizationName: 'PulseClub',
      currency: 'DZD',
      lowBalanceThreshold: 2000,
      expiryAlertDays: 7,
      darkMode: false,
      defaultClubId: 'club-a',
      activeClientMemberId: 'mb-1',
    },
  };
  db.clubs = [
    {
      id: 'club-a',
      name: 'PulseClub Oran',
      city: 'Oran',
      address: 'Bd Soummam',
      phone: '0550000001',
      managerName: 'Karim',
      openingHours: '08:00-22:00',
      disciplines: ['Padel', 'Fitness'],
      capacity: 120,
      rating: 4.8,
      imageUrl: '',
    },
  ];
  db.coaches = [
    {
      id: 'coach-1',
      name: 'Nadia Fitness',
      specialties: ['Fitness'],
      primaryClubId: 'club-a',
      weeklyHoursTarget: 20,
      phone: '0550000002',
      email: 'nadia@pulseclub.dz',
      worksOnHolidays: false,
    },
    {
      id: 'coach-2',
      name: 'Amine Padel',
      specialties: ['Padel'],
      primaryClubId: 'club-a',
      weeklyHoursTarget: 24,
      phone: '0550000003',
      email: 'amine@pulseclub.dz',
      worksOnHolidays: true,
    },
  ];
  db.events = [
    {
      id: 'ev-open',
      title: 'Session Padel Soir',
      kind: 'cours',
      discipline: 'Padel',
      clubId: 'club-a',
      coach: 'Amine Padel',
      date: '2026-12-22',
      startTime: '18:00',
      endTime: '19:30',
      room: 'Court 1',
      capacity: 2,
      registeredMemberIds: ['mb-1'],
      extraPrice: 1500,
      level: 'Tous niveaux',
    },
    {
      id: 'ev-full',
      title: 'Session Fitness Complete',
      kind: 'cours',
      discipline: 'Fitness',
      clubId: 'club-a',
      coach: 'Nadia Fitness',
      date: '2026-12-22',
      startTime: '20:00',
      endTime: '21:00',
      room: 'Salle A',
      capacity: 1,
      registeredMemberIds: ['mb-1'],
      extraPrice: 1000,
      level: 'Intermédiaire',
    },
  ];
  db.members = [
    {
      id: 'mb-1',
      memberCode: 'MB-0001',
      fullName: 'Yacine',
      email: 'yacine@mail.dz',
      phone: '0551000000',
      emergencyContact: '0551000001',
      clubId: 'club-a',
      disciplines: ['Fitness'],
      planType: 'mensuel',
      startDate: '2026-12-01',
      endDate: '2027-01-01',
      status: 'actif',
      performanceScore: 75,
      sessionsGoalPerWeek: 3,
      createdAt: '2026-12-01',
    },
  ];
  return db;
}

describe('membershipRequests', () => {
  it('filters applicant, club, and coach queues accurately', () => {
    const requests: MembershipCoachingRequest[] = [
      {
        id: 'r1',
        userId: 'u1',
        applicantName: 'Ali',
        email: 'ali@mail.dz',
        requestKind: 'club_slot',
        clubId: 'club-a',
        targetEventId: 'ev-open',
        status: 'en_attente',
        createdAt: '2026-12-21T00:00:00Z',
      },
      {
        id: 'r2',
        userId: 'u2',
        applicantName: 'Sara',
        email: 'sara@mail.dz',
        requestKind: 'direct_coach',
        requestedCoachId: 'coach-2',
        status: 'en_attente',
        createdAt: '2026-12-21T00:00:00Z',
      },
      {
        id: 'r3',
        userId: 'u1',
        applicantName: 'Ali',
        email: 'ali@mail.dz',
        requestKind: 'club_assigned_coach',
        clubId: 'club-a',
        assignedCoachId: 'coach-1',
        requireCoachConfirmation: true,
        status: 'en_attente_coach',
        createdAt: '2026-12-21T00:00:00Z',
      },
    ];

    assert.deepEqual(
      filterRequestsForApplicant(requests, { userId: 'u1' }).map((r) => r.id),
      ['r1', 'r3']
    );
    assert.deepEqual(
      filterRequestsForClub(requests, 'club-a').map((r) => r.id),
      ['r1', 'r3']
    );
    assert.deepEqual(
      filterRequestsForCoach(requests, 'coach-2').map((r) => r.id),
      ['r2']
    );
    assert.deepEqual(
      filterRequestsForCoach(requests, 'coach-1').map((r) => r.id),
      ['r3']
    );
    assert.deepEqual(filterRequestsForClub(requests, undefined), []);
    assert.deepEqual(filterRequestsForClub(requests, ''), []);
    assert.deepEqual(filterRequestsForCoach(requests, undefined), []);
    assert.deepEqual(filterRequestsForCoach(requests, ''), []);
  });

  it('handles double confirmation status transition for club_assigned_coach', () => {
    assert.equal(
      resolveClubReviewStatus('club_assigned_coach', 'valide', true),
      'en_attente_coach'
    );
    assert.equal(resolveClubReviewStatus('club_assigned_coach', 'valide', false), 'valide');
    assert.equal(resolveClubReviewStatus('club_slot', 'valide', true), 'valide');
    assert.equal(resolveClubReviewStatus('club_assigned_coach', 'refusee', true), 'refusee');
  });

  it('registers member on open slot and waitlists on full slot', () => {
    const base = makeBaseDb();
    const openReq: MembershipCoachingRequest = {
      id: 'req-open',
      applicantName: 'Lina',
      email: 'lina@mail.dz',
      requestKind: 'club_slot',
      clubId: 'club-a',
      targetEventId: 'ev-open',
      discipline: 'Padel',
      status: 'en_attente',
      createdAt: '2026-12-21T10:00:00Z',
    };
    base.membershipCoachingRequests = [openReq];

    const resOpen = applyClubSlotApproval(base, openReq, 'Karim', '2026-12-21T11:00:00Z');
    assert.equal(resOpen.outcome, 'registered');
    assert.ok(resOpen.memberId);
    assert.ok(
      resOpen.next.events.find((e) => e.id === 'ev-open')?.registeredMemberIds.includes(
        resOpen.memberId
      )
    );

    const fullReq: MembershipCoachingRequest = {
      id: 'req-full',
      applicantName: 'Omar',
      email: 'omar@mail.dz',
      requestKind: 'club_slot',
      clubId: 'club-a',
      targetEventId: 'ev-full',
      discipline: 'Fitness',
      status: 'en_attente',
      createdAt: '2026-12-21T10:00:00Z',
    };
    const resFull = applyClubSlotApproval(resOpen.next, fullReq, 'Karim', '2026-12-21T11:05:00Z');
    assert.equal(resFull.outcome, 'waitlisted');
    assert.ok(resFull.memberId);
    assert.ok(resFull.next.waitlistByEvent?.['ev-full']?.includes(resFull.memberId));
  });

  it('ranks coaches matching club and discipline first and attaches personalCoachId', () => {
    const base = makeBaseDb();
    const ranked = getSuggestedCoachesForClub(base.coaches || [], 'club-a', 'Padel');
    assert.equal(ranked[0]?.id, 'coach-2');

    const req: MembershipCoachingRequest = {
      id: 'req-coach',
      memberId: 'mb-1',
      applicantName: 'Yacine',
      email: 'yacine@mail.dz',
      requestKind: 'direct_coach',
      requestedCoachId: 'coach-2',
      discipline: 'Padel',
      status: 'en_attente',
      createdAt: '2026-12-21T10:00:00Z',
    };
    const attached = attachPersonalCoachToMember(
      base,
      req,
      'coach-2',
      'Amine Padel',
      '2026-12-21T12:00:00Z'
    );
    const updated = attached.nextMembers.find((m) => m.id === 'mb-1');
    assert.equal(updated?.personalCoachId, 'coach-2');
    assert.ok(updated?.disciplines.includes('Padel'));
  });
});
