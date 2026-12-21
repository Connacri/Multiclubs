import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import type { CoachProfile } from '../types/pulseclub';
import {
  formatCoachServiceFormat,
  getCoachAffiliationLabel,
  getCoachAffiliationType,
  getCoachStartingPrice,
  isCoachIndependant,
  parseCommaList,
} from './coachProfile';

const clubs = [{ id: 'club-oran', name: 'PulseClub Oran' }];

function baseCoach(overrides: Partial<CoachProfile> = {}): CoachProfile {
  return {
    id: 'coach-1',
    name: 'Amine Benali',
    email: 'amine@pulseclub.dz',
    phone: '0550112233',
    primaryClubId: 'club-oran',
    specialties: ['Padel'],
    weeklyHoursTarget: 20,
    ...overrides,
  };
}

describe('coachProfile helpers', () => {
  it('distinguishes affiliated club coach vs independent freelance coach', () => {
    const clubCoach = baseCoach({ affiliationType: 'club', primaryClubId: 'club-oran' });
    assert.equal(getCoachAffiliationType(clubCoach, clubs), 'club');
    assert.equal(isCoachIndependant(clubCoach, clubs), false);
    assert.equal(getCoachAffiliationLabel(clubCoach, clubs), 'PulseClub Oran');

    const freelanceExplicit = baseCoach({ affiliationType: 'independant', primaryClubId: 'club-oran' });
    assert.equal(getCoachAffiliationType(freelanceExplicit, clubs), 'independant');
    assert.equal(isCoachIndependant(freelanceExplicit, clubs), true);
    assert.equal(getCoachAffiliationLabel(freelanceExplicit, clubs), 'Indépendant · Free-lance');

    const unlinkedCoach = baseCoach({ affiliationType: undefined, primaryClubId: '' });
    assert.equal(getCoachAffiliationType(unlinkedCoach, clubs), 'independant');
    assert.equal(getCoachAffiliationLabel(unlinkedCoach, clubs), 'Indépendant · Free-lance');
  });

  it('computes starting price from detailed service offers or falls back to hourlyRateDzd', () => {
    const withServices = baseCoach({
      hourlyRateDzd: 3000,
      services: [
        {
          id: 's1',
          title: 'Coaching individuel',
          format: 'individuel',
          durationMinutes: 60,
          priceDzd: 2500,
          description: 'Travail technique complet',
        },
        {
          id: 's2',
          title: 'Petit groupe',
          format: 'petit_groupe',
          durationMinutes: 90,
          priceDzd: 1200,
          description: 'Session de 4 personnes',
        },
      ],
    });
    assert.equal(getCoachStartingPrice(withServices), 1200);
    assert.equal(getCoachStartingPrice(baseCoach({ hourlyRateDzd: 2800 })), 2800);
    assert.equal(getCoachStartingPrice(baseCoach()), null);
  });

  it('parses comma/semicolon lists and formats service labels cleanly', () => {
    assert.deepEqual(parseCommaList('BPJEPS, FIP Niveau 1; Secourisme\n '), [
      'BPJEPS',
      'FIP Niveau 1',
      'Secourisme',
    ]);
    assert.equal(formatCoachServiceFormat('domicile'), 'À domicile / Extérieur');
    assert.equal(formatCoachServiceFormat('en_ligne'), 'En ligne / À distance');
  });
});
