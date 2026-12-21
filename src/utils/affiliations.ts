import type { CoachProfile, Member } from '../types/pulseclub';

export type MemberClubRef = Pick<Member, 'clubId' | 'clubIds'>;
export type CoachClubRef = Pick<CoachProfile, 'primaryClubId' | 'clubIds' | 'affiliationType'>;

function dedupeIds(values: Array<string | undefined | null>): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of values) {
    const id = (raw || '').trim();
    if (!id || seen.has(id)) continue;
    seen.add(id);
    out.push(id);
  }
  return out;
}

/**
 * Returns all club IDs a member belongs to (backward compatible with legacy single `clubId`).
 * Returns [] for freelance-coach-only members with no club affiliation.
 */
export function getMemberClubIds(member?: MemberClubRef | null): string[] {
  if (!member) return [];
  return dedupeIds([...(member.clubIds || []), member.clubId]);
}

export function isMemberInClub(
  member: MemberClubRef | null | undefined,
  clubId?: string | null
): boolean {
  const target = (clubId || '').trim();
  if (!target || !member) return false;
  return getMemberClubIds(member).includes(target);
}

/**
 * Appends a club ID to a member's clubs without removing any existing club.
 */
export function mergeMemberClubIds(
  member: MemberClubRef,
  newClubId?: string | null
): string[] {
  return dedupeIds([...getMemberClubIds(member), newClubId]);
}

/**
 * Returns all club IDs a coach is attached to (backward compatible with legacy `primaryClubId`).
 * Returns [] for freelance (indépendant) coaches without club attachments.
 */
export function getCoachClubIds(coach?: CoachClubRef | null): string[] {
  if (!coach) return [];
  if (coach.affiliationType === 'independant' && (!coach.clubIds || coach.clubIds.length === 0)) {
    return [];
  }
  return dedupeIds([...(coach.clubIds || []), coach.primaryClubId]);
}

export function isCoachInClub(
  coach: CoachClubRef | null | undefined,
  clubId?: string | null
): boolean {
  const target = (clubId || '').trim();
  if (!target || !coach) return false;
  return getCoachClubIds(coach).includes(target);
}

/**
 * Appends a club ID to a coach's attached clubs without removing any existing club.
 */
export function mergeCoachClubIds(
  coach: CoachClubRef,
  newClubId?: string | null
): string[] {
  return dedupeIds([...getCoachClubIds(coach), newClubId]);
}

/**
 * True when the member is directly coached by this coach (including freelance coaches
 * with no club) OR shares at least one club with the coach.
 */
export function isMemberLinkedToCoach(
  member: (MemberClubRef & Pick<Member, 'personalCoachId'>) | null | undefined,
  coach: (CoachClubRef & Pick<CoachProfile, 'id'>) | null | undefined
): boolean {
  if (!member || !coach) return false;
  if (member.personalCoachId && member.personalCoachId === coach.id) return true;
  const coachClubs = getCoachClubIds(coach);
  if (coachClubs.length === 0) return false;
  const memberClubs = getMemberClubIds(member);
  return memberClubs.some((cid) => coachClubs.includes(cid));
}
