import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  getCoachClubIds,
  getMemberClubIds,
  isCoachInClub,
  isMemberInClub,
  isMemberLinkedToCoach,
  mergeCoachClubIds,
  mergeMemberClubIds,
} from './affiliations';

describe('affiliations — multi-club members, multi-club coaches, freelance coach members', () => {
  it('supports members belonging to multiple clubs and legacy single clubId', () => {
    const legacy = { clubId: 'club-a' };
    assert.deepEqual(getMemberClubIds(legacy), ['club-a']);
    assert.equal(isMemberInClub(legacy, 'club-a'), true);
    assert.equal(isMemberInClub(legacy, 'club-b'), false);

    const merged = mergeMemberClubIds(legacy, 'club-b');
    assert.deepEqual(merged, ['club-a', 'club-b']);

    const multi = { clubId: 'club-a', clubIds: ['club-a', 'club-b', 'club-c'] };
    assert.deepEqual(getMemberClubIds(multi), ['club-a', 'club-b', 'club-c']);
    assert.equal(isMemberInClub(multi, 'club-c'), true);
    assert.deepEqual(mergeMemberClubIds(multi, 'club-b'), ['club-a', 'club-b', 'club-c']);
  });

  it('supports freelance-coach-only members without any club', () => {
    const soloMember = { clubId: '', clubIds: [], personalCoachId: 'coach-free' };
    assert.deepEqual(getMemberClubIds(soloMember), []);
    assert.equal(isMemberInClub(soloMember, 'club-a'), false);

    const freelanceCoach = {
      id: 'coach-free',
      primaryClubId: '',
      affiliationType: 'independant' as const,
    };
    const otherCoach = {
      id: 'coach-other',
      primaryClubId: 'club-a',
      affiliationType: 'club' as const,
    };
    assert.equal(isMemberLinkedToCoach(soloMember, freelanceCoach), true);
    assert.equal(isMemberLinkedToCoach(soloMember, otherCoach), false);
  });

  it('supports coaches attached to multiple clubs without losing previous clubs', () => {
    const coach = {
      id: 'coach-1',
      primaryClubId: 'club-a',
      clubIds: ['club-a', 'club-b'],
      affiliationType: 'club' as const,
    };
    assert.deepEqual(getCoachClubIds(coach), ['club-a', 'club-b']);
    assert.equal(isCoachInClub(coach, 'club-a'), true);
    assert.equal(isCoachInClub(coach, 'club-b'), true);
    assert.equal(isCoachInClub(coach, 'club-c'), false);
    assert.deepEqual(mergeCoachClubIds(coach, 'club-c'), ['club-a', 'club-b', 'club-c']);

    const memberInClubB = { clubId: 'club-b' };
    assert.equal(isMemberLinkedToCoach(memberInClubB, coach), true);
  });

  it('returns empty clubs for independant coach without clubIds', () => {
    const indep = {
      primaryClubId: 'club-stale',
      affiliationType: 'independant' as const,
    };
    assert.deepEqual(getCoachClubIds(indep), []);
  });
});
