import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { AD_CREATOR_ROLES, canRoleCreateAds } from './adsPermissions';

describe('canRoleCreateAds', () => {
  it('allows all authenticated roles (admin, club, coach, client, visiteur) and legacy extra to create ads', () => {
    assert.deepEqual([...AD_CREATOR_ROLES], ['admin', 'club', 'coach', 'client', 'visiteur']);
    assert.equal(canRoleCreateAds('admin'), true);
    assert.equal(canRoleCreateAds('club'), true);
    assert.equal(canRoleCreateAds('coach'), true);
    assert.equal(canRoleCreateAds('client'), true);
    assert.equal(canRoleCreateAds('visiteur'), true);
    assert.equal(canRoleCreateAds('extra'), true);
  });

  it('forbids unauthenticated visitor and empty roles from creating ads', () => {
    assert.equal(canRoleCreateAds('visitor'), false);
    assert.equal(canRoleCreateAds(null), false);
    assert.equal(canRoleCreateAds(undefined), false);
  });
});
