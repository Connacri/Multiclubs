import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  SELECTABLE_ROLES,
  canActivateRoleDirectly,
  canManageScheduleAndTournaments,
  canSwitchToRole,
  filterNotificationsForRole,
  getCreatableDirectoryRoles,
  getSafeWorkspaceView,
  getVisibleDirectoryRoles,
  isPrimaryAdminEmail,
  isRoleProfileVisibleForScope,
  isWorkspaceViewAllowed,
  resolveEffectiveRole,
} from './roleAccess';

describe('roleAccess — hidden admin & role panel curation', () => {
  it('never exposes admin inside SELECTABLE_ROLES', () => {
    assert.equal(SELECTABLE_ROLES.includes('admin'), false);
    assert.equal(SELECTABLE_ROLES.includes('extra'), false);
    assert.deepEqual([...SELECTABLE_ROLES], ['visiteur', 'client', 'coach', 'club']);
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

  it('requires approval before non-admins can directly activate club, coach, or client', () => {
    assert.equal(canActivateRoleDirectly('visiteur', { isAdmin: false }), true);
    assert.equal(canActivateRoleDirectly('extra', { isAdmin: false }), false);
    assert.equal(canActivateRoleDirectly('club', { isAdmin: false }), false);
    assert.equal(canActivateRoleDirectly('coach', { isAdmin: false }), false);
    assert.equal(canActivateRoleDirectly('client', { isAdmin: false }), false);
    assert.equal(canActivateRoleDirectly('club', { isAdmin: false, approvedRole: 'club' }), true);
    assert.equal(
      canActivateRoleDirectly('coach', { isAdmin: false, cloudPreferredRole: 'coach' }),
      true
    );
    assert.equal(canActivateRoleDirectly('admin', { isAdmin: false, approvedRole: 'club' }), false);
    assert.equal(canActivateRoleDirectly('club', { isAdmin: true }), true);
  });

  it('filters admin/governance/caisse notifications out of non-admin feeds', () => {
    const sample = [
      { title: 'Demande de rôle Club · Marina', actionView: 'governance', category: 'info' },
      { title: 'Paiement reçu', actionView: 'payments', category: 'paiement' },
      { title: 'Absence répétée', actionView: 'members', category: 'absence' },
      { title: 'Nouveau tournoi Padel', actionView: 'tournaments', category: 'tournoi' },
    ];
    assert.equal(filterNotificationsForRole(sample, 'admin', true).length, 4);
    assert.deepEqual(
      filterNotificationsForRole(sample, 'visiteur', false).map((n) => n.title),
      ['Nouveau tournoi Padel']
    );
    assert.deepEqual(
      filterNotificationsForRole(sample, 'extra', false).map((n) => n.title),
      ['Nouveau tournoi Padel']
    );
    assert.deepEqual(
      filterNotificationsForRole(sample, 'coach', false).map((n) => n.title),
      ['Nouveau tournoi Padel']
    );
  });

  it('strictly isolates notifications per role, club, coach, member, and user even when isAdmin is true', () => {
    const sample = [
      { title: 'Admin only', targetRoles: ['admin' as const], actionView: 'governance', category: 'info' },
      { title: 'Club Centre', targetRoles: ['club' as const], targetClubId: 'club-centre', actionView: 'enrollments', category: 'abonnement' },
      { title: 'Club Marina', targetRoles: ['club' as const], targetClubId: 'club-marina', actionView: 'enrollments', category: 'abonnement' },
      { title: 'Coach Karim', targetRoles: ['coach' as const], targetCoachId: 'coach-1', actionView: 'coach_hub', category: 'info' },
      { title: 'Coach Lina', targetRoles: ['coach' as const], targetCoachId: 'coach-2', actionView: 'coach_hub', category: 'info' },
      { title: 'Member Amine', targetRoles: ['client' as const], targetMemberId: 'm-1', actionView: 'schedule', category: 'info' },
      { title: 'Member Sara', targetRoles: ['client' as const], targetMemberId: 'm-2', actionView: 'schedule', category: 'info' },
      { title: 'Personal User A', targetRoles: ['extra' as const], targetEmail: 'a@dz.com', actionView: 'profile', category: 'info' },
      { title: 'Personal User B', targetRoles: ['extra' as const], targetEmail: 'b@dz.com', actionView: 'profile', category: 'info' },
      { title: 'Public Tournament', targetRoles: ['admin' as const, 'club' as const, 'coach' as const, 'client' as const, 'extra' as const, 'visiteur' as const], actionView: 'tournaments', category: 'tournoi' },
      { title: 'Legacy member alert', targetMemberId: 'm-9', actionView: 'schedule', category: 'info' },
    ];

    // Non-admin cannot inspect admin channel
    assert.deepEqual(filterNotificationsForRole(sample, 'admin', false), []);

    // Admin sees only admin-targeted + untagged legacy items (not private club/coach/client/extra items)
    assert.deepEqual(
      filterNotificationsForRole(sample, 'admin', true).map((n) => n.title),
      ['Admin only', 'Public Tournament', 'Legacy member alert']
    );

    // Admin switched into Club Centre sees ONLY Club Centre + Public
    assert.deepEqual(
      filterNotificationsForRole(sample, 'club', true, { activeClubId: 'club-centre' }).map((n) => n.title),
      ['Club Centre', 'Public Tournament', 'Legacy member alert']
    );

    // Admin switched into Coach 1 sees ONLY Coach Karim + Public
    assert.deepEqual(
      filterNotificationsForRole(sample, 'coach', true, { activeCoachId: 'coach-1' }).map((n) => n.title),
      ['Coach Karim', 'Public Tournament', 'Legacy member alert']
    );

    // Client m-1 sees ONLY Member Amine + Public
    assert.deepEqual(
      filterNotificationsForRole(sample, 'client', true, { activeMemberId: 'm-1' }).map((n) => n.title),
      ['Member Amine', 'Public Tournament']
    );

    // Extra a@dz.com sees ONLY Personal User A + Public
    assert.deepEqual(
      filterNotificationsForRole(sample, 'extra', true, { userEmail: 'a@dz.com' }).map((n) => n.title),
      ['Personal User A', 'Public Tournament']
    );

    // Visiteur (even if admin switched to visiteur) sees ONLY Public Tournament
    assert.deepEqual(
      filterNotificationsForRole(sample, 'visiteur', true).map((n) => n.title),
      ['Public Tournament']
    );
  });

  it('scopes the club role directory strictly to linked admins and coaches', () => {
    assert.deepEqual([...getVisibleDirectoryRoles('club')], ['admin', 'coach']);
    assert.deepEqual([...getVisibleDirectoryRoles('admin')], [...SELECTABLE_ROLES]);
    assert.deepEqual([...getCreatableDirectoryRoles('club', false)], ['coach']);
    assert.deepEqual([...getCreatableDirectoryRoles('club', true)], ['admin', 'coach']);

    const entries = [
      { id: 'admin-global', role: 'admin' as const },
      { id: 'admin-centre', role: 'admin' as const, clubId: 'club-centre' },
      { id: 'admin-marina', role: 'admin' as const, clubId: 'club-marina' },
      { id: 'coach-centre', role: 'coach' as const, clubId: 'club-centre' },
      { id: 'coach-marina', role: 'coach' as const, clubId: 'club-marina' },
      { id: 'club-centre', role: 'club' as const, clubId: 'club-centre' },
      { id: 'client-centre', role: 'client' as const, clubId: 'club-centre' },
      { id: 'extra-centre', role: 'extra' as const, clubId: 'club-centre' },
      { id: 'visiteur', role: 'visiteur' as const, clubId: 'club-centre' },
    ];

    assert.deepEqual(
      entries
        .filter((e) => isRoleProfileVisibleForScope(e, 'club', 'club-centre'))
        .map((e) => e.id),
      ['admin-global', 'admin-centre', 'coach-centre']
    );
    assert.equal(
      entries.filter((e) => isRoleProfileVisibleForScope(e, 'admin', 'club-centre')).length,
      entries.length
    );
  });
});
