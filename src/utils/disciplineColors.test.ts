import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  computeMovedSlot,
  getAllDisciplineColorEntries,
  getDisciplineColor,
  getWeekDates,
  shiftIsoDate,
} from './disciplineColors';

const STANDARD_DISCIPLINES = [
  'Musculation',
  'CrossFit',
  'Natation',
  'Padel',
  'Tennis',
  'Boxe & MMA',
  'Yoga & Pilates',
  'Basket-ball',
];

describe('disciplineColors & weekly timetable helpers', () => {
  it('assigns a distinct color hex to every standard discipline', () => {
    const hexes = STANDARD_DISCIPLINES.map((d) => getDisciplineColor(d).hex);
    assert.equal(new Set(hexes).size, STANDARD_DISCIPLINES.length);
    assert.equal(getAllDisciplineColorEntries().length, STANDARD_DISCIPLINES.length);
  });

  it('returns deterministic fallback colors for custom disciplines', () => {
    assert.equal(
      getDisciplineColor('Escalade').hex,
      getDisciplineColor('escalade').hex
    );
  });

  it('builds a Monday-to-Sunday 7-day week around any anchor date', () => {
    // 2026-12-20 is a Sunday
    const week = getWeekDates('2026-12-20');
    assert.equal(week.length, 7);
    assert.equal(week[0], '2026-12-14');
    assert.equal(week[6], '2026-12-20');
    assert.equal(shiftIsoDate(week[0], 7), '2026-12-21');
  });

  it('preserves event duration when moving to a new time slot', () => {
    assert.deepEqual(computeMovedSlot('09:00', '10:30', '14:00'), {
      startTime: '14:00',
      endTime: '15:30',
    });
  });
});
