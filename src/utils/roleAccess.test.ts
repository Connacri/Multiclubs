import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  SELECTABLE_ROLES,
  canManageScheduleAndTournaments,
  canSwitchToRole,
  getSafeWorkspaceView,
  isPrimaryAdminEmail,
  isWorkspaceViewAllowed,
  resolveEffectiveRole,
} from './roleAccess';

describe('roleAccess — hidden admin & role panel curation', () => {
  it('never exposes admin inside SELECTABLE_ROLES', () => {
    assert.equal(SELECTABLE_ROLES.includes('admin'), false);
    assert.deepEqual([...SELECTABLE_ROLES], ['visiteur', 'client', 'coach', 'club', 'extra']);
  });

  it('matches primary admin email case-insensitively and ignores blanks', () => {
    assert.equal(isPrimaryAdminEmail('forslog@gmail.com', 'forslog@gmail.com'), true);
    assert.equal(isPrimaryAdminEmail('  Forslog@Gmail.COM ', 'forslog@gmail.com'), true);
    assert.equal(isPrimaryAdminEmail('other@gmail.com', 'forslog@gmail.com'), false);
    assert.equal(isPrimaryAdminEmail('ramzy.seattle@gmail.com', 'forslog@gmail.com'), false);
    assert.equal(isPrimaryAdminEmail('', 'forslog@gmail.com'), false);
    assert.equal(isPrimaryAdminEmail(null, 'forslog@gmail.com'), false);
  });

  it('blocks non-admins from switching to or resolving admin role', () => {
    assert.equal(canSwitchToRole('admin', false), false);
    assert.equal(canSwitchToRole('admin', true), true);
    assert.equal(canSwitchToRole('coach', false), true);
    assert.equal(canSwitchToRole('visiteur', false), true);
    assert.equal(resolveEffectiveRole('admin', false), 'visiteur');
    assert.equal(resolveEffectiveRole('admin', true), 'admin');
    assert.equal(resolveEffectiveRole('visiteur', false), 'visiteur');
    assert.equal(resolveEffectiveRole(undefined, true), 'admin');
    assert.equal(resolveEffectiveRole(undefined, false), 'visiteur');
  });

  it('curates allowed workspace views strictly per role', () => {
    assert.equal(isWorkspaceViewAllowed('admin', 'dashboard'), true);
    assert.equal(isWorkspaceViewAllowed('admin', 'settings'), true);
    assert.equal(isWorkspaceViewAllowed('club', 'settings'), false);
    assert.equal(isWorkspaceViewAllowed('club', 'map_discovery'), false);
    assert.equal(isWorkspaceViewAllowed('club', 'organizer'), true);
    assert.equal(isWorkspaceViewAllowed('club', 'cash_register'), true);
    assert.equal(isWorkspaceViewAllowed('coach', 'cash_register'), false);
    assert.equal(isWorkspaceViewAllowed('coach', 'kiosk'), false);
    assert.equal(isWorkspaceViewAllowed('coach', 'training'), true);
    assert.equal(isWorkspaceViewAllowed('extra', 'members'), false);
    assert.equal(isWorkspaceViewAllowed('extra', 'ads'), true);
    assert.equal(isWorkspaceViewAllowed('visiteur', 'schedule'), true);
    assert.equal(isWorkspaceViewAllowed('visiteur', 'feedback'), true);
    assert.equal(isWorkspaceViewAllowed('visiteur', 'clubs'), false);
    assert.equal(isWorkspaceViewAllowed('visiteur', 'ads'), true);
    assert.equal(isWorkspaceViewAllowed('visiteur', 'members'), false);
    assert.equal(isWorkspaceViewAllowed('visiteur', 'dashboard'), false);
    assert.equal(isWorkspaceViewAllowed('visiteur', 'cash_register'), false);
    assert.equal(isWorkspaceViewAllowed('visiteur', 'governance'), false);
    assert.equal(getSafeWorkspaceView('coach', 'settings'), 'organizer');
    assert.equal(getSafeWorkspaceView('extra', 'dashboard'), 'ads');
    assert.equal(getSafeWorkspaceView('club', 'map_discovery'), 'organizer');
    assert.equal(getSafeWorkspaceView('visiteur', 'members'), 'schedule');
  });

  it('blocks visiteur, client, and extra from creating or scheduling events and tournaments', () => {
    assert.equal(canManageScheduleAndTournaments('visiteur'), false);
    assert.equal(canManageScheduleAndTournaments('client'), false);
    assert.equal(canManageScheduleAndTournaments('extra'), false);
    assert.equal(canManageScheduleAndTournaments('coach'), true);
    assert.equal(canManageScheduleAndTournaments('club'), true);
    assert.equal(canManageScheduleAndTournaments('admin'), true);
  });
});
