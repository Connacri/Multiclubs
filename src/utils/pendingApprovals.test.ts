import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { PulseClubDatabase } from '../types/pulseclub';
import { buildPendingApprovalsSummary } from './pendingApprovals';

function makeBaseDb(): PulseClubDatabase {
  return {
    version: 1,
    clubs: [
      {
        id: 'club-a',
        name: 'PulseClub Centre',
        city: 'Alger',
        address: 'Rue Didouche',
        phone: '0550000001',
        disciplines: ['CrossFit'],
        managerName: 'Ali',
        rating: 4.8,
        openingHours: '07:00 - 22:00',
        capacity: 120,
        imageUrl: '',
        moderationStatus: 'valide',
      },
      {
        id: 'club-b',
        name: 'PulseClub Marina',
        city: 'Alger',
        address: 'Port Marina',
        phone: '0550000002',
        disciplines: ['Padel'],
        managerName: 'Sonia',
        rating: 4.9,
        openingHours: '08:00 - 23:00',
        capacity: 90,
        imageUrl: '',
        moderationStatus: 'valide',
      },
    ],
    coaches: [
      {
        id: 'coach-a',
        name: 'Coach Karim',
        email: 'karim.coach@dz.com',
        phone: '0550111111',
        primaryClubId: 'club-a',
        specialties: ['Padel'],
        weeklyHoursTarget: 20,
        bio: '',
        certifications: [],
        experienceYears: 5,
        status: 'valide',
      },
      {
        id: 'coach-b',
        name: 'Coach Lina',
        email: 'lina.coach@dz.com',
        phone: '0550222222',
        primaryClubId: 'club-b',
        specialties: ['CrossFit'],
        weeklyHoursTarget: 20,
        bio: '',
        certifications: [],
        experienceYears: 4,
        status: 'valide',
      },
    ],
    plans: [],
    members: [
      {
        id: 'mb-1',
        memberCode: 'MB-1001',
        fullName: 'Amine Benali',
        email: 'amine@dz.com',
        phone: '0550333333',
        emergencyContact: '0550333334',
        clubId: 'club-a',
        disciplines: ['Padel'],
        planType: 'mensuel',
        startDate: '2026-12-01',
        endDate: '2027-01-01',
        status: 'actif',
        approvalStatus: 'valide',
        performanceScore: 80,
        sessionsGoalPerWeek: 3,
        createdAt: '2026-12-01',
      },
      {
        id: 'mb-2',
        memberCode: 'MB-1002',
        fullName: 'Sara Haddad',
        email: 'sara@dz.com',
        phone: '0550444444',
        emergencyContact: '0550444445',
        clubId: 'club-a',
        disciplines: ['Padel'],
        planType: 'mensuel',
        startDate: '2026-12-01',
        endDate: '2027-01-01',
        status: 'actif',
        approvalStatus: 'valide',
        performanceScore: 82,
        sessionsGoalPerWeek: 3,
        createdAt: '2026-12-01',
      },
    ],
    extras: [],
    prepaidCards: [],
    payments: [],
    events: [],
    ads: [],
    attendance: [],
    performances: [],
    notifications: [],
    clubRoleRequests: [],
    roleRequests: [],
    coachApplications: [],
    enrollments: [],
    membershipCoachingRequests: [],
    catalogOrders: [],
    feedbacks: [],
    matchRequests: [],
    settings: {
      organizationName: 'PulseClub',
      currency: 'DZD',
      defaultClubId: 'club-a',
      darkMode: false,
      activeRole: 'visiteur',
      activeClientMemberId: 'mb-1',
      expiryAlertDays: 7,
      lowBalanceThreshold: 1000,
    },
  };
}

describe('buildPendingApprovalsSummary', () => {
  it('flags new clubs, club role requests (deduplicated), and ads as urgent/to_validate for Founder', () => {
    const db = makeBaseDb();
    db.clubs.push({
      ...db.clubs[0],
      id: 'club-new',
      name: 'PulseClub Oran',
      moderationStatus: 'en_attente',
      isPublic: false,
    });
    db.clubRoleRequests = [
      {
        id: 'cr-1',
        applicantName: 'Karim',
        email: 'karim@oran.dz',
        clubName: 'PulseClub Oran',
        status: 'en_attente',
        requestedAt: '2026-12-20T10:00:00Z',
      },
    ];
    db.roleRequests = [
      {
        id: 'rr-1',
        applicantName: 'Karim',
        email: 'karim@oran.dz',
        currentRole: 'visiteur',
        requestedRole: 'club',
        status: 'en_attente',
        requestedAt: '2026-12-20T10:00:00Z',
      },
      {
        id: 'rr-2',
        applicantName: 'Lina',
        email: 'lina@dz.com',
        currentRole: 'visiteur',
        requestedRole: 'coach',
        status: 'en_attente',
        requestedAt: '2026-12-20T11:00:00Z',
      },
    ];
    db.ads = [
      {
        id: 'ad-1',
        referenceCode: 'ADS-1',
        title: 'Promo Hydra',
        subtitle: 'Sub',
        ctaLabel: 'Voir',
        targetUrl: 'https://example.com',
        advertiserName: 'Hydra',
        advertiserType: 'partenaire',
        advertiserContact: 'a@b.dz',
        placement: 'hero_banner',
        targetAudience: ['all'],
        durationDays: 7,
        price: 5000,
        paymentMethod: 'cash',
        status: 'en_attente',
        impressions: 0,
        clicks: 0,
        createdAt: '2026-12-20T10:00:00Z',
        startsAt: '2026-12-20',
        endsAt: '2026-12-27',
      },
    ];

    const founder = buildPendingApprovalsSummary(db, {
      role: 'admin',
      isAdmin: true,
      isPrimaryAdmin: true,
    });
    assert.equal(founder.byAdminView.governance, 4); // 1 club + 1 club_role (deduped) + 1 coach role + 1 ad
    assert.equal(founder.urgentCount, 2); // new_club + club_role
    assert.equal(founder.awaitingCount, 0);

    const delegated = buildPendingApprovalsSummary(db, {
      role: 'admin',
      isAdmin: true,
      isPrimaryAdmin: false,
    });
    assert.equal(delegated.toValidateCount, 1); // only rr-2
    assert.equal(delegated.awaitingCount, 3); // new_club + club_role + ad reserved to Founder
    assert.equal(delegated.urgentCount, 0);
  });

  it('scopes club manager notifications to their club and shows awaiting Founder status', () => {
    const db = makeBaseDb();
    db.clubs[0].moderationStatus = 'en_attente';
    db.membershipCoachingRequests = [
      {
        id: 'mcr-a',
        applicantName: 'Nadia',
        email: 'nadia@dz.com',
        requestKind: 'club_slot',
        clubId: 'club-a',
        status: 'en_attente',
        createdAt: '2026-12-20T10:00:00Z',
      },
      {
        id: 'mcr-b',
        applicantName: 'Sami',
        email: 'sami@dz.com',
        requestKind: 'club_slot',
        clubId: 'club-b',
        status: 'en_attente',
        createdAt: '2026-12-20T10:00:00Z',
      },
    ];

    const clubSummary = buildPendingApprovalsSummary(db, {
      role: 'club',
      activeClubId: 'club-a',
    });
    assert.equal(clubSummary.toValidateCount, 1);
    assert.deepEqual(clubSummary.toValidateItems[0].previewNames, ['Nadia']);
    assert.equal(clubSummary.awaitingCount, 1);
    assert.equal(clubSummary.awaitingItems[0].kind, 'my_club_pending');
  });

  it('shows direct and assigned requests to the targeted coach only', () => {
    const db = makeBaseDb();
    db.membershipCoachingRequests = [
      {
        id: 'mcr-1',
        applicantName: 'Yacine',
        email: 'y@dz.com',
        requestKind: 'direct_coach',
        requestedCoachId: 'coach-a',
        status: 'en_attente',
        createdAt: '2026-12-20T10:00:00Z',
      },
      {
        id: 'mcr-2',
        applicantName: 'Meriem',
        email: 'm@dz.com',
        requestKind: 'club_assigned_coach',
        assignedCoachId: 'coach-a',
        requireCoachConfirmation: true,
        status: 'en_attente_coach',
        createdAt: '2026-12-20T10:00:00Z',
      },
      {
        id: 'mcr-3',
        applicantName: 'Other',
        email: 'o@dz.com',
        requestKind: 'direct_coach',
        requestedCoachId: 'coach-b',
        status: 'en_attente',
        createdAt: '2026-12-20T10:00:00Z',
      },
    ];

    const coachSummary = buildPendingApprovalsSummary(db, {
      role: 'coach',
      activeCoachId: 'coach-a',
    });
    assert.equal(coachSummary.toValidateCount, 2);
    assert.equal(coachSummary.urgentCount, 2);
  });

  it('surfaces incoming match proposals and own pending requests for clients', () => {
    const db = makeBaseDb();
    db.matchRequests = [
      {
        id: 'mt-1',
        clubId: 'club-a',
        discipline: 'Padel',
        creatorMemberId: 'mb-2',
        creatorName: 'Sara Haddad',
        partnerMemberId: 'mb-1',
        partnerName: 'Amine Benali',
        date: '2026-12-22',
        timeSlot: '18:00',
        compatibilityScore: 92,
        status: 'propose',
        createdAt: '2026-12-20T10:00:00Z',
      },
    ];
    db.membershipCoachingRequests = [
      {
        id: 'mcr-c',
        memberId: 'mb-1',
        applicantName: 'Amine Benali',
        email: 'amine@dz.com',
        requestKind: 'club_slot',
        clubId: 'club-a',
        status: 'en_attente',
        createdAt: '2026-12-20T10:00:00Z',
      },
    ];

    const clientSummary = buildPendingApprovalsSummary(db, {
      role: 'client',
      activeMemberId: 'mb-1',
      userEmail: 'amine@dz.com',
    });
    assert.equal(clientSummary.toValidateCount, 1);
    assert.equal(clientSummary.awaitingCount, 1);
    assert.equal(clientSummary.toValidateItems[0].kind, 'match_proposal');
  });
});
