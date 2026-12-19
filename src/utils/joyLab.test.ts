import assert from 'node:assert/strict';
import test from 'node:test';
import {
  MOMENTUM_WHEEL_PRIZES,
  buildTicketJumeauCode,
  computeOxytocinProgress,
  computeZeigarnikLoop,
  isFreshStartMoment,
  spinMomentumWheel,
} from './joyLab';

test('spinMomentumWheel returns valid positive prize and shareable code for Ticket Jumeau', () => {
  const first = spinMomentumWheel(0.0);
  assert.equal(first.index, 0);
  assert.equal(first.prize.kind, 'ticket_jumeau');
  assert.ok(first.prize.shareableCode?.startsWith('JUMEAU-'));
  const last = spinMomentumWheel(0.9999);
  assert.equal(last.index, MOMENTUM_WHEEL_PRIZES.length - 1);
});

test('buildTicketJumeauCode creates compact deterministic 4-char invite codes', () => {
  const c1 = buildTicketJumeauCode('demo-seed');
  const c2 = buildTicketJumeauCode('demo-seed');
  assert.equal(c1, c2);
  assert.match(c1, /^JUMEAU-[A-Z0-9]{4}$/);
});

test('isFreshStartMoment detects Monday, start of month, and birthday landmarks', () => {
  const monday = new Date('2026-12-21T08:00:00Z');
  assert.equal(isFreshStartMoment(monday).active, true);
  const firstOfMonth = new Date('2026-12-01T09:00:00Z');
  assert.equal(isFreshStartMoment(firstOfMonth).active, true);
  const birthday = new Date('2026-12-16T10:00:00Z');
  assert.equal(isFreshStartMoment(birthday, '1994-12-16').active, true);
  const normalWednesday = new Date('2026-12-16T10:00:00Z');
  assert.equal(isFreshStartMoment(normalWednesday).active, false);
});

test('computeZeigarnikLoop prioritizes daily wheel, then guerrilla cliffhanger, then season vote', () => {
  const wheelLoop = computeZeigarnikLoop({
    memberVisits: 4,
    unlockedSpotsCount: 2,
    hasVotedSeason: false,
    canSpinToday: true,
  });
  assert.equal(wheelLoop.ctaTarget, 'wheel');

  const guerrillaLoop = computeZeigarnikLoop({
    memberVisits: 4,
    unlockedSpotsCount: 3,
    hasVotedSeason: false,
    canSpinToday: false,
  });
  assert.equal(guerrillaLoop.ctaTarget, 'guerrilla');

  const voteLoop = computeZeigarnikLoop({
    memberVisits: 4,
    unlockedSpotsCount: 0,
    hasVotedSeason: false,
    canSpinToday: false,
  });
  assert.equal(voteLoop.ctaTarget, 'jukebox');
});

test('computeOxytocinProgress combines check-ins, karma/pings, and guerrilla unlocks safely', () => {
  const progress = computeOxytocinProgress({
    attendance: [
      {
        id: 'a1',
        clubId: 'c1',
        memberId: 'm1',
        discipline: 'Padel',
        date: '2026-12-18',
        checkInTime: '18:00',
        status: 'present',
      },
      {
        id: 'a2',
        clubId: 'c1',
        memberId: 'm2',
        discipline: 'Padel',
        date: '2026-12-18',
        checkInTime: '18:00',
        status: 'absent',
      },
    ],
    karmaAndPings: 12,
    guerrillaUnlocks: 3,
    goal: 20,
  });
  assert.equal(progress.current, 16);
  assert.equal(progress.remaining, 4);
  assert.equal(progress.percent, 80);
});
