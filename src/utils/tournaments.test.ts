import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildKnockoutBracket,
  getTournamentProgress,
  recordMatchResult,
  suggestTournamentConfig,
} from './tournaments';
import type { Tournament, TournamentParticipant } from '../types/pulseclub';

function makeParticipants(n: number): TournamentParticipant[] {
  return Array.from({ length: n }, (_, i) => ({
    id: `p${i + 1}`,
    name: `Équipe ${i + 1}`,
    seed: i + 1,
  }));
}

test('suggestTournamentConfig recommends power-of-2 bracket and BYEs according to international standards', () => {
  const padel6 = suggestTournamentConfig('Padel', 6, true);
  assert.equal(padel6.standard.code, 'FIP');
  assert.equal(padel6.suggestedBracketSize, 8);
  assert.equal(padel6.byesCount, 2);
  assert.ok(padel6.stageLabels.includes('Quarts de finale'));
  assert.ok(padel6.stageLabels.includes('Demi-finales'));
  assert.ok(padel6.stageLabels.includes('Finale'));
  assert.ok(padel6.stageLabels.includes('Petite finale (3e place)'));

  const basket4 = suggestTournamentConfig('Basket-ball', 4, false);
  assert.equal(basket4.standard.code, 'FIBA 3x3');
  assert.equal(basket4.suggestedBracketSize, 4);
  assert.equal(basket4.byesCount, 0);
  assert.equal(basket4.estimatedTotalMatches, 3);
});

test('buildKnockoutBracket uses ITF/FIP protected seeding and auto-advances BYEs', () => {
  const bracket6 = buildKnockoutBracket(makeParticipants(6), 8, true, 't6');
  const r0 = bracket6.filter((m) => m.roundIndex === 0);
  assert.equal(r0.length, 4);

  // Seeds 1 and 2 have automatic BYEs when only 6 teams enter an 8-team bracket
  const byes = r0.filter((m) => m.isBye);
  assert.equal(byes.length, 2);
  assert.deepEqual(
    byes.map((m) => m.winnerId).sort(),
    ['p1', 'p2']
  );

  // Winners auto-populated into semi-finals
  const semis = bracket6.filter((m) => m.roundIndex === 1);
  assert.equal(semis[0].slotA?.id, 'p1');
  assert.equal(semis[1].slotB?.id, 'p2');
});

test('recordMatchResult advances winners QF -> SF -> Final, populates 3rd place, and crowns champion', () => {
  const participants = makeParticipants(8);
  const matches = buildKnockoutBracket(participants, 8, true, 't8');
  let tourney: Tournament = {
    id: 'tour-1',
    title: 'Open Test 8',
    clubId: 'club-parc',
    discipline: 'Padel',
    format: 'elimination_directe',
    bracketSize: 8,
    includeThirdPlace: true,
    standardRef: 'FIP',
    scoringRule: '2 sets gagnants',
    matchDurationLabel: '60 min',
    restMinutes: 45,
    prizePool: '50 000 DZD',
    entryFee: 2000,
    startDate: '2026-12-22',
    status: 'en_cours',
    participants,
    matches,
    createdAt: '2026-12-19',
  };

  // Ties rejected
  const tie = recordMatchResult(tourney, 't8-r0-m0', 1, 1);
  assert.equal(tie.ok, false);

  // Complete all 4 Quarter-finals (higher seed wins each)
  for (let i = 0; i < 4; i++) {
    const res = recordMatchResult(tourney, `t8-r0-m${i}`, 2, 0, '6-4, 6-3');
    assert.equal(res.ok, true);
    tourney = res.tournament!;
  }

  // Semis should now be ready with seeds 1v4 and 3v2
  const semi0 = tourney.matches.find((m) => m.id === 't8-r1-m0')!;
  const semi1 = tourney.matches.find((m) => m.id === 't8-r1-m1')!;
  assert.equal(semi0.status, 'pret');
  assert.equal(semi1.status, 'pret');
  assert.equal(semi0.slotA?.id, 'p1');
  assert.equal(semi0.slotB?.id, 'p4');
  assert.equal(semi1.slotA?.id, 'p3');
  assert.equal(semi1.slotB?.id, 'p2');

  // Play Semis: p1 beats p4, p2 beats p3
  tourney = recordMatchResult(tourney, 't8-r1-m0', 2, 1, '6-3, 4-6, 7-5').tournament!;
  tourney = recordMatchResult(tourney, 't8-r1-m1', 0, 2, '4-6, 3-6').tournament!;

  // Final has p1 vs p2, 3rd place has p4 vs p3
  const finalMatch = tourney.matches.find((m) => m.id === 't8-r2-m0')!;
  const thirdMatch = tourney.matches.find((m) => m.id === 't8-3rd')!;
  assert.equal(finalMatch.slotA?.id, 'p1');
  assert.equal(finalMatch.slotB?.id, 'p2');
  assert.equal(thirdMatch.slotA?.id, 'p4');
  assert.equal(thirdMatch.slotB?.id, 'p3');

  // Play Final & 3rd place
  tourney = recordMatchResult(tourney, 't8-r2-m0', 2, 0, '6-4, 7-6').tournament!;
  assert.equal(tourney.status, 'en_cours'); // 3rd place still pending
  tourney = recordMatchResult(tourney, 't8-3rd', 2, 1, '6-2, 5-7, 10-8').tournament!;

  assert.equal(tourney.status, 'termine');
  assert.equal(tourney.championId, 'p1');
  assert.equal(tourney.runnerUpId, 'p2');
  assert.equal(tourney.thirdPlaceId, 'p4');
  assert.equal(getTournamentProgress(tourney).percent, 100);
});

test('overturning an earlier match result safely resets stale downstream matches', () => {
  const participants = makeParticipants(4);
  let tourney: Tournament = {
    id: 'tour-4',
    title: 'Coupe 4',
    clubId: 'club-marina',
    discipline: 'Basket-ball',
    format: 'elimination_directe',
    bracketSize: 4,
    includeThirdPlace: false,
    standardRef: 'FIBA 3x3',
    scoringRule: '21 pts',
    matchDurationLabel: '15 min',
    restMinutes: 20,
    prizePool: 'Trophée',
    entryFee: 15,
    startDate: '2026-12-23',
    status: 'en_cours',
    participants,
    matches: buildKnockoutBracket(participants, 4, false, 'c4'),
    createdAt: '2026-12-19',
  };

  tourney = recordMatchResult(tourney, 'c4-r0-m0', 21, 14).tournament!;
  tourney = recordMatchResult(tourney, 'c4-r0-m1', 21, 18).tournament!;
  tourney = recordMatchResult(tourney, 'c4-r1-m0', 21, 19).tournament!;
  assert.equal(tourney.championId, 'p1');
  assert.equal(tourney.status, 'termine');

  // Flip Semi 0 winner from p1 to p4
  tourney = recordMatchResult(tourney, 'c4-r0-m0', 16, 21).tournament!;
  const finalMatch = tourney.matches.find((m) => m.id === 'c4-r1-m0')!;
  assert.equal(finalMatch.slotA?.id, 'p4');
  assert.equal(finalMatch.status, 'pret');
  assert.equal(finalMatch.winnerId, null);
  assert.equal(tourney.championId, null);
  assert.equal(tourney.status, 'en_cours');
});
