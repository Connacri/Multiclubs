import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildProgramTemplatesForDisciplines,
  buildScheduleEventsFromDraft,
  getAvailableDisciplineCatalog,
  getClubCompletion,
  validateClubWizardStep,
} from './clubWizard';
import type { Club } from '../types/pulseclub';

test('getAvailableDisciplineCatalog stays populated even when cloud catalog is empty', () => {
  const cards = getAvailableDisciplineCatalog([], ['Pilates aérien']);
  assert.ok(cards.length >= 12);
  assert.ok(cards.some((c) => c.name === 'Padel'));
  assert.ok(cards.some((c) => c.name === 'Musculation'));
  assert.ok(cards.some((c) => c.name === 'Pilates aérien'));
});

test('getAvailableDisciplineCatalog deduplicates cloud and starter entries case-insensitively', () => {
  const cards = getAvailableDisciplineCatalog(['padel', 'Escalade'], ['PADEL']);
  const padelCount = cards.filter((c) => c.name.toLowerCase() === 'padel').length;
  assert.equal(padelCount, 1);
  assert.ok(cards.some((c) => c.name === 'Escalade'));
});

test('buildProgramTemplatesForDisciplines generates ready-to-toggle cards and preserves custom ones', () => {
  const custom = {
    templateId: 'custom-1',
    selected: true,
    title: 'Coaching privé',
    discipline: 'Boxe & MMA',
    kind: 'cours' as const,
    room: 'Ring',
    coach: 'Karim',
    startTime: '19:00',
    endTime: '20:00',
    capacity: 6,
    extraPrice: 2000,
    level: 'Intermédiaire' as const,
    dayOffset: 1,
  };
  const templates = buildProgramTemplatesForDisciplines(['Padel', 'Natation'], [custom]);
  assert.ok(templates.some((t) => t.discipline === 'Padel'));
  assert.ok(templates.some((t) => t.discipline === 'Natation'));
  assert.ok(templates.some((t) => t.kind === 'libre'));
  assert.ok(templates.some((t) => t.templateId === 'custom-1' && t.selected));
});

test('validateClubWizardStep catches missing name, city, discipline, or hours', () => {
  assert.equal(
    validateClubWizardStep('identity', {
      name: '',
      city: 'Alger',
      disciplines: ['Padel'],
      openingHours: '08h–22h',
    }).ok,
    false
  );
  assert.equal(
    validateClubWizardStep('identity', {
      name: 'Club Horizon',
      city: 'Oran (31)',
      disciplines: [],
      openingHours: '08h–22h',
    }).ok,
    true
  );
  assert.equal(
    validateClubWizardStep('disciplines', {
      name: 'Club Horizon',
      city: 'Oran (31)',
      disciplines: [],
      openingHours: '08h–22h',
    }).ok,
    false
  );
  assert.equal(
    validateClubWizardStep('location', {
      name: 'Club Horizon',
      city: 'Oran (31)',
      disciplines: ['Padel'],
      openingHours: '',
    }).ok,
    false
  );
});

test('buildScheduleEventsFromDraft exports only selected programs with computed ISO dates', () => {
  const events = buildScheduleEventsFromDraft(
    [
      {
        templateId: 't1',
        selected: true,
        title: 'Padel — Découverte',
        discipline: 'Padel',
        kind: 'cours',
        room: 'Court 1',
        coach: 'Sofiane',
        startTime: '10:00',
        endTime: '11:00',
        capacity: 12,
        extraPrice: 800,
        level: 'Débutant',
        dayOffset: 2,
      },
      {
        templateId: 't2',
        selected: false,
        title: 'Ignored',
        discipline: 'Tennis',
        kind: 'cours',
        room: 'Court A',
        coach: 'Nadia',
        startTime: '12:00',
        endTime: '13:00',
        capacity: 10,
        extraPrice: 800,
        level: 'Tous niveaux',
        dayOffset: 1,
      },
    ],
    'club-42',
    '2026-12-23'
  );
  assert.equal(events.length, 1);
  assert.equal(events[0].clubId, 'club-42');
  assert.equal(events[0].date, '2026-12-25');
  assert.equal(events[0].title, 'Padel — Découverte');
});

test('getClubCompletion tracks identity, disciplines, programs, location, and media', () => {
  const minimalClub: Club = {
    id: 'c1',
    name: 'Mon Club',
    city: 'Alger',
    address: 'Adresse principale',
    phone: '+213 21 00 00 00',
    capacity: 100,
    disciplines: ['Padel'],
    openingHours: '08h00 – 22h00',
    imageUrl: '',
    managerName: 'Ali',
    rating: 4.8,
  };
  const s1 = getClubCompletion(minimalClub, []);
  assert.equal(s1.doneCount, 1);
  assert.equal(s1.percent, 20);
  assert.equal(s1.isComplete, false);

  const fullClub: Club = {
    ...minimalClub,
    address: '12 Rue Didouche Mourad',
    phone: '+213 550 12 34 56',
    lat: 36.76,
    lng: 3.05,
    logoUrl: 'https://example.com/logo.png',
  };
  const s2 = getClubCompletion(fullClub, [{ clubId: 'c1' }]);
  assert.equal(s2.doneCount, 5);
  assert.equal(s2.percent, 100);
  assert.equal(s2.isComplete, true);
});
