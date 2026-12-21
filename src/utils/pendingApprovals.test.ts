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
    assert.equal(delegated.awaitingCount, 0); // Founder-only items are hidden from delegated admins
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

  it('deduplicates legacy pending clubRoleRequests and suppresses stale validated requests across Founder, Admin, and Club', () => {
    const db = makeBaseDb();
    // Duplicate pending clubRoleRequests for the same applicant and club (one with clubId, one with clubName only)
    db.clubRoleRequests = [
      {
        id: 'cr-dup-1',
        applicantName: 'Karim',
        email: 'karim@oran.dz',
        clubId: 'club-oran',
        clubName: 'PulseClub Oran',
        status: 'en_attente',
        requestedAt: '2026-12-20T10:00:00Z',
      },
      {
        id: 'cr-dup-2',
        applicantName: 'Karim',
        email: 'karim@oran.dz',
        clubName: 'PulseClub Oran',
        status: 'en_attente',
        requestedAt: '2026-12-20T10:05:00Z',
      },
      // Already validated club request + stale pending duplicate for same club
      {
        id: 'cr-val-1',
        applicantName: 'Sonia',
        email: 'sonia@marina.dz',
        clubId: 'club-b',
        clubName: 'PulseClub Marina',
        status: 'valide',
        requestedAt: '2026-12-18T10:00:00Z',
      },
      {
        id: 'cr-stale-1',
        applicantName: 'Sonia',
        email: 'sonia@marina.dz',
        clubId: 'club-b',
        clubName: 'PulseClub Marina',
        status: 'en_attente',
        requestedAt: '2026-12-19T10:00:00Z',
      },
    ];
    // Stale pending coach roleRequest where same user already has validated coach roleRequest
    db.roleRequests = [
      {
        id: 'rr-coach-val',
        applicantName: 'Lina',
        email: 'lina@dz.com',
        currentRole: 'visiteur',
        requestedRole: 'coach',
        status: 'valide',
        requestedAt: '2026-12-18T10:00:00Z',
      },
      {
        id: 'rr-coach-stale',
        applicantName: 'Lina',
        email: 'lina@dz.com',
        currentRole: 'visiteur',
        requestedRole: 'coach',
        status: 'en_attente',
        requestedAt: '2026-12-19T10:00:00Z',
      },
      // Linked club mirror should never be counted separately
      {
        id: 'rr-club-mirror',
        applicantName: 'Karim',
        email: 'karim@oran.dz',
        currentRole: 'visiteur',
        requestedRole: 'club',
        status: 'en_attente',
        requestedAt: '2026-12-20T10:00:00Z',
      },
    ];
    // Stale coach application for already validated coach-a
    db.coachApplications = [
      {
        id: 'ca-stale',
        coachName: 'Coach Karim',
        email: 'karim.coach@dz.com',
        phone: '0550111111',
        clubId: 'club-a',
        proposedDisciplines: ['Padel'],
        experienceYears: 5,
        hourlyRateDzd: 2500,
        message: '',
        dossierFiles: [],
        status: 'en_attente',
        createdAt: '2026-12-19T10:00:00Z',
      },
    ];
    // Stale enrollment for already validated member mb-1
    db.enrollments = [
      {
        id: 'enr-stale',
        referenceCode: 'INS-2026-0001',
        clubId: 'club-a',
        memberId: 'mb-1',
        fullName: 'Amine Benali',
        email: 'amine@dz.com',
        phone: '0550333333',
        birthDate: '1995-05-10',
        age: 31,
        gender: 'homme',
        emergencyContact: '0550333334',
        disciplines: ['Padel'],
        planType: 'mensuel',
        insuranceIncluded: true,
        insurancePlan: 'basique_rc',
        insurancePolicyNumber: 'POL-1',
        documents: [],
        privacyConsents: {
          dataProcessing: true,
          biometricSelfie: true,
          medicalInsurance: true,
          clubRules: true,
          acceptedAt: '2026-12-19T10:00:00Z',
        },
        status: 'en_attente',
        submittedAt: '2026-12-19T10:00:00Z',
      },
      // Validated enrollment for member still marked en_attente
      {
        id: 'enr-val',
        referenceCode: 'INS-2026-0002',
        clubId: 'club-a',
        memberId: 'mb-stale',
        fullName: 'Yasmine',
        email: 'yasmine@dz.com',
        phone: '0550999999',
        birthDate: '1996-08-20',
        age: 30,
        gender: 'femme',
        emergencyContact: '0550999998',
        disciplines: ['Padel'],
        planType: 'mensuel',
        insuranceIncluded: true,
        insurancePlan: 'basique_rc',
        insurancePolicyNumber: 'POL-2',
        documents: [],
        privacyConsents: {
          dataProcessing: true,
          biometricSelfie: true,
          medicalInsurance: true,
          clubRules: true,
          acceptedAt: '2026-12-18T10:00:00Z',
        },
        status: 'valide',
        submittedAt: '2026-12-18T10:00:00Z',
      },
    ];
    db.members.push({
      id: 'mb-stale',
      memberCode: 'MB-1003',
      fullName: 'Yasmine',
      email: 'yasmine@dz.com',
      phone: '0550999999',
      emergencyContact: '0550999998',
      clubId: 'club-a',
      disciplines: ['Padel'],
      planType: 'mensuel',
      startDate: '2026-12-01',
      endDate: '2027-01-01',
      status: 'en_attente',
      approvalStatus: 'en_attente',
      performanceScore: 70,
      sessionsGoalPerWeek: 2,
      createdAt: '2026-12-18',
    });

    const founder = buildPendingApprovalsSummary(db, {
      role: 'admin',
      isAdmin: true,
      isPrimaryAdmin: true,
    });
    assert.equal(founder.toValidateCount, 1); // only deduplicated Karim -> PulseClub Oran
    assert.equal(founder.toValidateItems[0].kind, 'club_role');

    const delegated = buildPendingApprovalsSummary(db, {
      role: 'admin',
      isAdmin: true,
      isPrimaryAdmin: false,
    });
    assert.equal(delegated.toValidateCount, 0);
    assert.equal(delegated.awaitingCount, 0); // Founder-only club_role is hidden from delegated admins

    const club = buildPendingApprovalsSummary(db, {
      role: 'club',
      activeClubId: 'club-a',
    });
    assert.equal(club.toValidateCount, 0);
  });

  it('does not double-count pending club moderationStatus together with its matching clubRoleRequest', () => {
    const db = makeBaseDb();
    db.clubs[0].moderationStatus = 'en_attente';
    db.clubRoleRequests = [
      {
        id: 'cr-own',
        applicantName: 'Ali',
        email: 'ali@centre.dz',
        clubId: 'club-a',
        clubName: 'PulseClub Centre',
        status: 'en_attente',
        requestedAt: '2026-12-20T10:00:00Z',
      },
    ];

    const clubSummary = buildPendingApprovalsSummary(db, {
      role: 'club',
      activeClubId: 'club-a',
      userEmail: 'ali@centre.dz',
    });
    assert.equal(clubSummary.awaitingCount, 1);
    assert.equal(clubSummary.awaitingItems[0].kind, 'my_club_pending');
  });

  it('strictly isolates extra ads, unlinked club/coach/client views, and mismatched userIds', () => {
    const db = makeBaseDb();
    db.ads = [
      {
        id: 'ad-other',
        referenceCode: 'ADS-9',
        title: 'Pub externe',
        subtitle: 'Sub',
        ctaLabel: 'Voir',
        targetUrl: 'https://example.com',
        advertiserName: 'Autre',
        advertiserType: 'partenaire',
        advertiserContact: 'other@dz.com',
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
    db.roleRequests = [
      {
        id: 'rr-uid',
        userId: 'uid-owner',
        applicantName: 'Owner',
        email: 'shared@dz.com',
        currentRole: 'visiteur',
        requestedRole: 'client',
        targetType: 'club',
        targetId: 'club-a',
        status: 'en_attente',
        requestedAt: '2026-12-20T10:00:00Z',
      },
    ];
    db.membershipCoachingRequests = [
      {
        id: 'mcr-club-a',
        applicantName: 'Nadia',
        email: 'nadia@dz.com',
        requestKind: 'club_slot',
        clubId: 'club-a',
        status: 'en_attente',
        createdAt: '2026-12-20T10:00:00Z',
      },
      {
        id: 'mcr-coach-a',
        applicantName: 'Yacine',
        email: 'yacine@dz.com',
        requestKind: 'direct_coach',
        requestedCoachId: 'coach-a',
        status: 'en_attente',
        createdAt: '2026-12-20T10:00:00Z',
      },
    ];

    const extraOther = buildPendingApprovalsSummary(db, {
      role: 'extra',
      userEmail: 'me@dz.com',
    });
    assert.equal(extraOther.awaitingCount, 0);

    const extraOwn = buildPendingApprovalsSummary(db, {
      role: 'extra',
      userEmail: 'other@dz.com',
    });
    assert.equal(extraOwn.awaitingCount, 1);

    const unlinkedClub = buildPendingApprovalsSummary(db, { role: 'club' });
    assert.equal(unlinkedClub.toValidateCount, 0);

    const unlinkedCoach = buildPendingApprovalsSummary(db, { role: 'coach' });
    assert.equal(unlinkedCoach.toValidateCount, 0);

    const collidingEmailUser = buildPendingApprovalsSummary(db, {
      role: 'visiteur',
      userId: 'uid-stranger',
      userEmail: 'shared@dz.com',
    });
    assert.equal(collidingEmailUser.awaitingCount, 0);

    const unlinkedClient = buildPendingApprovalsSummary(db, {
      role: 'client',
      userId: 'uid-new-client',
      userEmail: 'new@dz.com',
    });
    assert.equal(unlinkedClient.awaitingCount, 0);
  });
});
