import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { AD_CREATOR_ROLES, canRoleCreateAds } from './adsPermissions';

describe('canRoleCreateAds', () => {
  it('allows admin, club, coach, and extra roles to create ads', () => {
    assert.deepEqual([...AD_CREATOR_ROLES], ['admin', 'club', 'coach', 'extra']);
    assert.equal(canRoleCreateAds('admin'), true);
    assert.equal(canRoleCreateAds('club'), true);
    assert.equal(canRoleCreateAds('coach'), true);
    assert.equal(canRoleCreateAds('extra'), true);
  });

  it('forbids client (adhérent) and visitor / empty roles from creating ads', () => {
    assert.equal(canRoleCreateAds('client'), false);
    assert.equal(canRoleCreateAds('visitor'), false);
    assert.equal(canRoleCreateAds(null), false);
    assert.equal(canRoleCreateAds(undefined), false);
  });
});
