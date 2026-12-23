import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  buildScopedSettingsPatch,
  buildStorageScopeKey,
  clubToUnifiedProfile,
  coachToUnifiedProfile,
  filterUnifiedRequestsForSession,
  memberToUnifiedProfile,
  normalizeEntityStatus,
  normalizeSessionRole,
  resolveUnifiedSessionScope,
  toUnifiedRoleRequests,
} from './identityModel';
import type { AppSettings, Club, CoachProfile, Member } from '../types/pulseclub';

const CLUBS: Club[] = [
  {
    id: 'club-a',
    ownerUid: 'uid-club-a',
    name: 'Club Alpha',
    city: 'Alger',
    address: 'Rue 1',
    phone: '0550000001',
    capacity: 100,
    disciplines: ['Fitness'],
    openingHours: '08h-22h',
    imageUrl: '',
    managerName: 'Amine',
    rating: 4.8,
    moderationStatus: 'valide',
    isPublic: true,
  },
  {
    id: 'club-b',
    ownerUid: 'uid-club-b',
    name: 'Club Beta',
    city: 'Oran',
    address: 'Rue 2',
    phone: '0550000002',
    capacity: 80,
    disciplines: ['Padel'],
    openingHours: '08h-22h',
    imageUrl: '',
    managerName: 'Sami',
    rating: 4.7,
    moderationStatus: 'en_attente',
    isPublic: false,
  },
];

const COACHES: CoachProfile[] = [
  {
    id: 'coach-a',
    ownerUid: 'uid-coach-a',
    name: 'Coach A',
    email: 'coacha@dz.com',
    phone: '0551',
    primaryClubId: 'club-a',
    specialties: ['Fitness'],
    weeklyHoursTarget: 20,
    status: 'valide',
    isPublic: true,
  },
  {
    id: 'coach-b',
    ownerUid: 'uid-coach-b',
    name: 'Coach B',
    email: 'coachb@dz.com',
    phone: '0552',
    primaryClubId: 'club-b',
    specialties: ['Padel'],
    weeklyHoursTarget: 18,
    status: 'en_attente',
    isPublic: false,
  },
];

const MEMBERS: Member[] = [
  {
    id: 'mem-a',
    ownerUid: 'uid-mem-a',
    memberCode: 'M-1',
    fullName: 'Adhérent A',
    email: 'mema@dz.com',
    phone: '0553',
    emergencyContact: '',
    clubId: 'club-a',
    disciplines: ['Fitness'],
    planType: 'mensuel',
    startDate: '2026-01-01',
    endDate: '2026-02-01',
    status: 'actif',
    performanceScore: 80,
    sessionsGoalPerWeek: 3,
    createdAt: '2026-01-01',
  },
  {
    id: 'mem-b',
    ownerUid: 'uid-mem-b',
    memberCode: 'M-2',
    fullName: 'Adhérent B',
    email: 'memb@dz.com',
    phone: '0554',
    emergencyContact: '',
    clubId: 'club-b',
    disciplines: ['Padel'],
    planType: 'annuel',
    startDate: '2026-01-01',
    endDate: '2027-01-01',
    status: 'suspendu',
    performanceScore: 60,
    sessionsGoalPerWeek: 2,
    createdAt: '2026-01-01',
  },
];

describe('identityModel — unified profiles, roles, and session scope', () => {
  it('normalizes legacy statuses and clamps unauthorized admin role switches', () => {
    assert.equal(normalizeEntityStatus('actif'), 'valide');
    assert.equal(normalizeEntityStatus('acceptee'), 'valide');
    assert.equal(normalizeEntityStatus('en_attente_coach'), 'en_attente');
    assert.equal(normalizeEntityStatus('expire'), 'suspendu');
    assert.equal(normalizeEntityStatus('refusee'), 'refusee');

    assert.equal(normalizeSessionRole('admin', false), 'visiteur');
    assert.equal(normalizeSessionRole('admin', true), 'admin');
    assert.equal(normalizeSessionRole('coach', false), 'coach');
    assert.equal(buildStorageScopeKey('uid 123/abc'), 'uid-uid123abc');
    assert.equal(buildStorageScopeKey(null), 'anon');
  });

  it('converts Club, CoachProfile, and Member into one uniform profile summary shape', () => {
    const c = clubToUnifiedProfile(CLUBS[0]);
    const co = coachToUnifiedProfile(COACHES[0]);
    const m = memberToUnifiedProfile(MEMBERS[0]);

    assert.equal(c.entityType, 'club');
    assert.equal(c.role, 'club');
    assert.equal(c.clubId, 'club-a');
    assert.equal(c.status, 'valide');

    assert.equal(co.entityType, 'coach');
    assert.equal(co.role, 'coach');
    assert.equal(co.ownerUid, 'uid-coach-a');
    assert.equal(co.clubId, 'club-a');

    assert.equal(m.entityType, 'member');
    assert.equal(m.role, 'client');
    assert.equal(m.ownerUid, 'uid-mem-a');
    assert.equal(m.status, 'valide');
  });

  it('isolates session scope per role and never leaks another user profile or club', () => {
    const coachScope = resolveUnifiedSessionScope({
      role: 'coach',
      isAdmin: false,
      userUid: 'uid-coach-a',
      userEmail: 'coacha@dz.com',
      clubs: CLUBS,
      coaches: COACHES,
      members: MEMBERS,
      preferredClubId: 'club-b',
      preferredCoachId: 'coach-b', // tampered
      preferredMemberId: 'mem-b', // tampered
    });

    assert.equal(coachScope.activeClubId, undefined);
    assert.equal(coachScope.activeCoachId, 'coach-a');
    assert.equal(coachScope.activeMemberId, undefined);
    assert.equal(coachScope.identity.displayName, 'Coach A');
    assert.deepEqual(
      coachScope.profiles.map((p) => `${p.entityType}:${p.id}`),
      ['coach:coach-a']
    );

    const visitorScope = resolveUnifiedSessionScope({
      role: 'visiteur',
      isAdmin: false,
      userUid: 'uid-new-visitor',
      userEmail: 'new@dz.com',
      userDisplayName: 'Nouveau Visiteur',
      clubs: CLUBS,
      coaches: COACHES,
      members: MEMBERS,
      preferredClubId: 'club-a',
      preferredCoachId: 'coach-a',
      preferredMemberId: 'mem-a',
    });

    assert.equal(visitorScope.activeClubId, undefined);
    assert.equal(visitorScope.activeCoachId, undefined);
    assert.equal(visitorScope.activeMemberId, undefined);
    assert.equal(visitorScope.identity.displayName, 'Nouveau Visiteur');
    assert.equal(visitorScope.profiles.length, 0);
  });

  it('clears stale foreign IDs atomically in buildScopedSettingsPatch on role switch', () => {
    const prev = {
      organizationName: 'PulseClub',
      currency: 'DZD',
      lowBalanceThreshold: 500,
      expiryAlertDays: 7,
      darkMode: false,
      defaultClubId: 'club-a',
      activeRole: 'club',
      activeClubManagerId: 'club-a',
      activeCoachId: 'coach-a',
      activeClientMemberId: 'mem-a',
    } as AppSettings;

    const toVisitor = buildScopedSettingsPatch(prev, 'visiteur');
    assert.equal(toVisitor.activeRole, 'visiteur');
    assert.equal(toVisitor.activeClubManagerId, '');
    assert.equal(toVisitor.activeCoachId, '');
    assert.equal(toVisitor.activeClientMemberId, '');
    assert.equal(toVisitor.activeScope?.clubId, undefined);

    const toCoach = buildScopedSettingsPatch(prev, 'coach', { coachId: 'coach-a' });
    assert.equal(toCoach.activeRole, 'coach');
    assert.equal(toCoach.activeCoachId, 'coach-a');
    assert.equal(toCoach.activeClubManagerId, '');
    assert.equal(toCoach.activeClientMemberId, '');
    assert.equal(toCoach.activeScope?.profileId, 'coach-a');
  });

  it('unifies all 4 role request models and filters them strictly per session scope', () => {
    const unified = toUnifiedRoleRequests({
      clubRoleRequests: [
        {
          id: 'cr-1',
          userId: 'uid-club-b',
          applicantName: 'Sami',
          email: 'sami@dz.com',
          clubId: 'club-b',
          clubName: 'Club Beta',
          status: 'en_attente',
          requestedAt: '2026-02-01T10:00:00Z',
        },
      ],
      roleRequests: [
        {
          id: 'rr-1',
          userId: 'uid-x',
          applicantName: 'Yacine',
          email: 'yacine@dz.com',
          currentRole: 'visiteur',
          requestedRole: 'coach',
          targetType: 'club',
          targetId: 'club-a',
          status: 'valide',
          requestedAt: '2026-02-02T10:00:00Z',
        },
      ],
      coachApplications: [
        {
          id: 'ca-1',
          coachName: 'Lina',
          email: 'lina@dz.com',
          phone: '0559',
          clubId: 'club-a',
          proposedDisciplines: ['Yoga'],
          experienceYears: 3,
          hourlyRateDzd: 2000,
          message: 'Bonjour',
          dossierFiles: [],
          status: 'acceptee',
          createdAt: '2026-02-03T10:00:00Z',
        },
      ],
      membershipCoachingRequests: [
        {
          id: 'mr-1',
          userId: 'uid-mem-b',
          applicantName: 'Adhérent B',
          email: 'memb@dz.com',
          requestKind: 'direct_coach',
          requestedCoachId: 'coach-b',
          status: 'en_attente_coach',
          createdAt: '2026-02-04T10:00:00Z',
        },
      ],
    });

    assert.equal(unified.length, 4);
    assert.equal(unified[0].id, 'mr-1');
    assert.equal(unified[0].status, 'en_attente');
    assert.equal(unified[1].id, 'ca-1');
    assert.equal(unified[1].status, 'valide');

    const clubAScope = resolveUnifiedSessionScope({
      role: 'club',
      isAdmin: false,
      userUid: 'uid-club-a',
      userEmail: 'amine@dz.com',
      clubs: CLUBS,
      coaches: COACHES,
      members: MEMBERS,
      preferredClubId: 'club-a',
    });

    assert.deepEqual(
      filterUnifiedRequestsForSession(unified, clubAScope).map((r) => r.id),
      ['ca-1', 'rr-1']
    );
  });
});
