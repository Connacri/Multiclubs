import test from 'node:test';
import assert from 'node:assert/strict';
import type { FeedbackItem, InterestGroup, Member } from '../types/pulseclub';
import {
  assembleMembersByDemographics,
  buildDateRange,
  canMemberJoinGroup,
  filterFeedbacks,
  suggestMembersForGroup,
} from './community';

const members: Member[] = [
  {
    id: 'm1',
    memberCode: 'ADH-1',
    fullName: 'Amine Benali',
    email: 'a@mail.dz',
    phone: '0550 10 10 10',
    emergencyContact: '0550 00 00 00',
    clubId: 'club-centre',
    disciplines: ['CrossFit', 'Padel'],
    planType: 'mensuel',
    startDate: '2026-12-01',
    endDate: '2027-01-01',
    status: 'actif',
    performanceScore: 88,
    sessionsGoalPerWeek: 4,
    age: 27,
    gender: 'homme',
    interests: ['compétition', 'cardio'],
    createdAt: '2026-12-01',
  },
  {
    id: 'm2',
    memberCode: 'ADH-2',
    fullName: 'Lina Khelifi',
    email: 'l@mail.dz',
    phone: '0661 20 20 20',
    emergencyContact: '0661 00 00 00',
    clubId: 'club-centre',
    disciplines: ['Yoga & Pilates', 'Natation'],
    planType: 'mensuel',
    startDate: '2026-12-01',
    endDate: '2027-01-01',
    status: 'actif',
    performanceScore: 91,
    sessionsGoalPerWeek: 3,
    age: 29,
    gender: 'femme',
    interests: ['bien-être', 'matin'],
    createdAt: '2026-12-01',
  },
];

const womenGroup: InterestGroup = {
  id: 'g1',
  name: 'Yoga Matinal Femmes',
  description: 'Séance douce',
  clubId: 'club-centre',
  disciplines: ['Yoga & Pilates'],
  interests: ['bien-être'],
  genderPolicy: 'femmes',
  minAge: 20,
  maxAge: 40,
  maxCapacity: 2,
  memberIds: [],
  level: 'Tous niveaux',
  scheduleNote: 'Mar 08h30',
  createdBy: 'Admin',
  createdAt: '2026-12-01',
};

test('canMemberJoinGroup enforces gender policy, age range, and capacity', () => {
  assert.equal(canMemberJoinGroup(members[1], womenGroup).ok, true);
  assert.equal(canMemberJoinGroup(members[0], womenGroup).ok, false);
  assert.equal(
    canMemberJoinGroup(members[1], { ...womenGroup, memberIds: ['x', 'y'] }).ok,
    false
  );
  assert.equal(
    canMemberJoinGroup(members[1], { ...womenGroup, maxAge: 25 }).ok,
    false
  );
});

test('suggestMembersForGroup ranks matching gender, age, discipline, and interests', () => {
  const matches = suggestMembersForGroup(members, {
    clubId: 'club-centre',
    genderPolicy: 'femmes',
    minAge: 20,
    maxAge: 40,
    disciplines: ['Yoga & Pilates'],
    interests: ['bien-être'],
  });
  assert.equal(matches.length, 1);
  assert.equal(matches[0].member.id, 'm2');
  assert.ok(matches[0].score >= 80);
});

test('assembleMembersByDemographics groups by age bucket and gender', () => {
  const buckets = assembleMembersByDemographics(members);
  assert.equal(buckets.length, 2);
  assert.ok(buckets.every((b) => b.ageBucket === '26–35 ans'));
});

test('filterFeedbacks filters by kind, status, role, and search query', () => {
  const items: FeedbackItem[] = [
    {
      id: 'f1',
      authorName: 'Amine',
      authorRole: 'client',
      kind: 'signalement',
      priority: 'haute',
      title: 'Douche froide vestiaire',
      message: 'Problème eau chaude',
      status: 'nouveau',
      createdAt: '2026-12-18T10:00:00Z',
    },
    {
      id: 'f2',
      authorName: 'Amira',
      authorRole: 'coach',
      kind: 'suggestion',
      priority: 'normale',
      title: 'Nouveau créneau Padel',
      message: 'Ajouter 19h',
      status: 'resolu',
      createdAt: '2026-12-19T10:00:00Z',
    },
  ];
  assert.equal(filterFeedbacks(items, { kind: 'signalement' }).length, 1);
  assert.equal(filterFeedbacks(items, { role: 'coach' })[0].id, 'f2');
  assert.equal(filterFeedbacks(items, { search: 'padel' }).length, 1);
});

test('buildDateRange produces continuous ISO dates for infinite lazy scrolling', () => {
  const days = buildDateRange('2026-12-30', 4);
  assert.deepEqual(days, ['2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02']);
});
