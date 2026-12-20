import assert from 'node:assert/strict';
import test from 'node:test';
import {
  PRIMARY_ADMIN_EMAIL,
  canClubValidateTarget,
  canValidateClubOrAdPublicly,
  getFreshnessMeta,
  isClubPubliclyVisible,
  isCoachPubliclyVisible,
  isEventPubliclyVisible,
  isMemberValidated,
  isMonthlyUpdateOverdue,
} from './governance';
import type { Club, CoachProfile, Member, ScheduleEvent } from '../types/pulseclub';

test('only verified forslog@gmail.com can validate clubs and ads publicly', () => {
  assert.equal(canValidateClubOrAdPublicly(PRIMARY_ADMIN_EMAIL, true), true);
  assert.equal(canValidateClubOrAdPublicly('FORSLOG@GMAIL.COM', true), true);
  assert.equal(canValidateClubOrAdPublicly(PRIMARY_ADMIN_EMAIL, false), false);
  assert.equal(canValidateClubOrAdPublicly('other-admin@example.com', true), false);
  assert.equal(canValidateClubOrAdPublicly(null, true), false);
});

test('clubs can validate their own coaches and members; admins can override', () => {
  assert.equal(canClubValidateTarget('club', 'club-1', 'club-1', false), true);
  assert.equal(canClubValidateTarget('club', 'club-2', 'club-1', false), false);
  assert.equal(canClubValidateTarget('coach', 'club-1', 'club-1', false), false);
  assert.equal(canClubValidateTarget('admin', 'club-2', undefined, true), true);
});

test('monthly freshness classification flags overdue and soon updates', () => {
  const now = new Date('2026-06-15T12:00:00Z').getTime();
  assert.equal(getFreshnessMeta('2026-06-10T12:00:00Z', 30, now).level, 'fresh');
  assert.equal(getFreshnessMeta('2026-05-20T12:00:00Z', 30, now).level, 'soon');
  assert.equal(getFreshnessMeta('2026-05-01T12:00:00Z', 30, now).level, 'overdue');
  assert.equal(getFreshnessMeta(undefined, 30, now).level, 'never');
  assert.equal(isMonthlyUpdateOverdue('2026-05-01T12:00:00Z', 30, now), true);
  assert.equal(isMonthlyUpdateOverdue('2026-06-10T12:00:00Z', 30, now), false);
});

test('public visibility hides pending, paused, suspended, and revoked entities', () => {
  const baseClub: Club = {
    id: 'c1',
    name: 'Test Club',
    city: 'Alger',
    address: 'Rue Test',
    phone: '0550',
    capacity: 100,
    disciplines: ['Musculation'],
    openingHours: '07h-22h',
    imageUrl: '',
    managerName: 'Boss',
    rating: 4.8,
  };
  assert.equal(isClubPubliclyVisible(baseClub), true);
  assert.equal(isClubPubliclyVisible({ ...baseClub, moderationStatus: 'en_attente', isPublic: false }), false);
  assert.equal(isClubPubliclyVisible({ ...baseClub, moderationStatus: 'pause' }), false);
  assert.equal(isClubPubliclyVisible({ ...baseClub, moderationStatus: 'suspendu' }), false);
  assert.equal(isClubPubliclyVisible({ ...baseClub, moderationStatus: 'revoque' }), false);

  const baseCoach: CoachProfile = {
    id: 'co1',
    name: 'Coach A',
    email: 'a@b.dz',
    phone: '0550',
    primaryClubId: 'c1',
    specialties: ['CrossFit'],
    weeklyHoursTarget: 20,
  };
  assert.equal(isCoachPubliclyVisible(baseCoach), true);
  assert.equal(isCoachPubliclyVisible({ ...baseCoach, status: 'en_attente' }), false);
  assert.equal(isCoachPubliclyVisible({ ...baseCoach, status: 'revoque' }), false);

  const baseEvent: ScheduleEvent = {
    id: 'e1',
    title: 'WOD',
    clubId: 'c1',
    discipline: 'CrossFit',
    kind: 'cours',
    coach: 'Coach A',
    room: 'Box',
    date: '2026-06-20',
    startTime: '18:00',
    endTime: '19:00',
    capacity: 12,
    registeredMemberIds: [],
    extraPrice: 500,
    level: 'Tous niveaux',
  };
  assert.equal(isEventPubliclyVisible(baseEvent, [baseClub]), true);
  assert.equal(isEventPubliclyVisible({ ...baseEvent, status: 'pause' }, [baseClub]), false);
  assert.equal(isEventPubliclyVisible(baseEvent, [{ ...baseClub, moderationStatus: 'revoque' }]), false);

  const baseMember: Member = {
    id: 'm1',
    memberCode: 'PC-1',
    fullName: 'Ali',
    email: 'ali@dz',
    phone: '0550',
    emergencyContact: '0661',
    clubId: 'c1',
    disciplines: ['CrossFit'],
    planType: 'mensuel',
    startDate: '2026-06-01',
    endDate: '2026-07-01',
    status: 'actif',
    performanceScore: 80,
    sessionsGoalPerWeek: 3,
    createdAt: '2026-06-01',
  };
  assert.equal(isMemberValidated(baseMember), true);
  assert.equal(isMemberValidated({ ...baseMember, status: 'en_attente' }), false);
  assert.equal(isMemberValidated({ ...baseMember, status: 'revoque' }), false);
});
