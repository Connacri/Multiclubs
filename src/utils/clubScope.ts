import type { PulseClubDatabase } from '../types/pulseclub';

/**
 * Vue en lecture seule de la base pour un espace Club : seules les données des
 * clubs possédés restent visibles. Ne jamais persister le résultat.
 */
export function scopeDatabaseForClub(
  db: PulseClubDatabase,
  ownedClubIds: ReadonlySet<string>
): PulseClubDatabase {
  const own = (id?: string | null) => Boolean(id && ownedClubIds.has(id));
  const inClub = (x: { clubId?: string; clubIds?: string[] }) =>
    own(x.clubId) || (x.clubIds || []).some((id) => own(id));
  const byClub = <T extends { clubId?: string }>(list?: T[]) => (list || []).filter((x) => own(x.clubId));

  const members = (db.members || []).filter(inClub);
  const memberIds = new Set(members.map((m) => m.id));
  const byMember = <T extends { memberId?: string }>(list?: T[]) =>
    (list || []).filter((x) => Boolean(x.memberId && memberIds.has(x.memberId)));

  return {
    ...db,
    clubs: (db.clubs || []).filter((c) => own(c.id)),
    coaches: (db.coaches || []).filter(
      (c) => own(c.primaryClubId) || (c.clubIds || []).some((id) => own(id))
    ),
    members,
    events: byClub(db.events),
    tournaments: byClub(db.tournaments),
    holidays: (db.holidays || []).filter((h) => !h.clubId || own(h.clubId)),
    enrollments: byClub(db.enrollments),
    coachApplications: byClub(db.coachApplications),
    membershipCoachingRequests: byClub(db.membershipCoachingRequests),
    payments: byClub(db.payments),
    attendance: byClub(db.attendance),
    groups: byClub(db.groups),
    catalogOrders: byClub(db.catalogOrders),
    extras: byClub(db.extras),
    prepaidCards: byMember(db.prepaidCards),
    performances: byMember(db.performances),
  };
}

/** La demande Club validée fait foi pour désigner le propriétaire. */
export function backfillClubOwners(db: PulseClubDatabase): PulseClubDatabase {
  const owners = new Map<string, string>();
  (db.clubRoleRequests || []).forEach((r) => {
    if (r.status === 'valide' && r.clubId && r.userId) owners.set(r.clubId, r.userId);
  });
  if (!(db.clubs || []).some((c) => owners.has(c.id) && c.ownerUid !== owners.get(c.id))) return db;
  return {
    ...db,
    clubs: db.clubs.map((c) => (owners.has(c.id) ? { ...c, ownerUid: owners.get(c.id) } : c)),
  };
}
