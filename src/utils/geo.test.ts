import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  clampLatLng,
  DEFAULT_MAP_CENTER,
  getClubCoords,
  getCoachCoords,
  hasCustomCoords,
  isValidLatLng,
} from './geo';

describe('geo helpers', () => {
  it('validates coordinates strictly within world bounds', () => {
    assert.equal(isValidLatLng({ lat: 36.75, lng: 3.05 }), true);
    assert.equal(isValidLatLng({ lat: 95, lng: 3.05 }), false);
    assert.equal(isValidLatLng({ lat: 36.75, lng: -181 }), false);
    assert.equal(isValidLatLng({ lat: Number.NaN, lng: 3 }), false);
    assert.equal(isValidLatLng(null), false);
    assert.equal(hasCustomCoords({ lat: 35.69, lng: -0.63 }), true);
    assert.equal(hasCustomCoords({}), false);
  });

  it('clamps and rounds coordinates to 6 decimals', () => {
    assert.deepEqual(clampLatLng({ lat: 120, lng: -200 }), { lat: 90, lng: -180 });
    assert.deepEqual(clampLatLng({ lat: 36.75381234, lng: 3.05889876 }), {
      lat: 36.753812,
      lng: 3.058899,
    });
  });

  it('returns custom coords for clubs and falls back cleanly', () => {
    assert.deepEqual(getClubCoords({ id: 'club-x', lat: 35.7, lng: -0.6 }), {
      lat: 35.7,
      lng: -0.6,
    });
    assert.deepEqual(getClubCoords({ id: 'unknown-club' }), DEFAULT_MAP_CENTER);
  });

  it('returns custom coords for coaches or offsets near their primary club', () => {
    assert.deepEqual(
      getCoachCoords(
        { id: 'coach-1', lat: 36.72, lng: 3.18, primaryClubId: 'club-x' },
        [{ id: 'club-x', lat: 35.7, lng: -0.6 }]
      ),
      { lat: 36.72, lng: 3.18 }
    );

    const clubPt = { lat: 36.77, lng: 3.05 };
    const fallback = getCoachCoords(
      { id: 'coach-2', primaryClubId: 'club-a' },
      [{ id: 'club-a', ...clubPt }]
    );
    assert.equal(isValidLatLng(fallback), true);
    assert.notDeepEqual(fallback, clubPt);
    assert.ok(Math.abs(fallback.lat - clubPt.lat) < 0.01);
    assert.ok(Math.abs(fallback.lng - clubPt.lng) < 0.01);
  });
});
