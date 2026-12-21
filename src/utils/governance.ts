import type {
  AdCampaign,
  AppRole,
  Club,
  CoachProfile,
  Member,
  PulseClubDatabase,
  ScheduleEvent,
} from '../types/pulseclub';
import { isPrimaryAdminEmail } from './roleAccess';

export const PRIMARY_ADMIN_EMAIL = 'forslog@gmail.com';
export const MONTHLY_UPDATE_INTERVAL_DAYS = 30;
export const MONTHLY_WARNING_SOON_DAYS = 23;

export type GovernanceStatus =
  | 'en_attente'
  | 'valide'
  | 'active'
  | 'pause'
  | 'suspendu'
  | 'revoque'
  | 'refusee';

export type FreshnessLevel = 'fresh' | 'soon' | 'overdue' | 'never';

export interface FreshnessMeta {
  level: FreshnessLevel;
  daysAgo: number | null;
  label: string;
  shortLabel: string;
  badgeCls: string;
}

export function daysSinceIso(iso?: string | null, nowMs: number = Date.now()): number | null {
  if (!iso) return null;
  const parsed = new Date(iso.length === 10 ? `${iso}T12:00:00` : iso).getTime();
  if (Number.isNaN(parsed)) return null;
  const diff = nowMs - parsed;
  return Math.max(0, Math.floor(diff / (1000 * 60 * 60 * 24)));
}

export function isMonthlyUpdateOverdue(
  lastUpdatedAt?: string | null,
  thresholdDays: number = MONTHLY_UPDATE_INTERVAL_DAYS,
  nowMs: number = Date.now()
): boolean {
  const days = daysSinceIso(lastUpdatedAt, nowMs);
  if (days === null) return true;
  return days >= thresholdDays;
}

export function isMonthlyUpdateWarningSoon(
  lastUpdatedAt?: string | null,
  warnFromDays: number = MONTHLY_WARNING_SOON_DAYS,
  thresholdDays: number = MONTHLY_UPDATE_INTERVAL_DAYS,
  nowMs: number = Date.now()
): boolean {
  const days = daysSinceIso(lastUpdatedAt, nowMs);
  if (days === null) return false;
  return days >= warnFromDays && days < thresholdDays;
}

export function getFreshnessMeta(
  iso?: string | null,
  thresholdDays: number = MONTHLY_UPDATE_INTERVAL_DAYS,
  nowMs: number = Date.now()
): FreshnessMeta {
  const days = daysSinceIso(iso, nowMs);
  if (days === null) {
    return {
      level: 'never',
      daysAgo: null,
      label: 'Jamais mis à jour',
      shortLabel: 'À renseigner',
      badgeCls: 'bg-rose-100 text-rose-800 dark:bg-rose-500/20 dark:text-rose-200',
    };
  }
  if (days >= thresholdDays) {
    return {
      level: 'overdue',
      daysAgo: days,
      label: `Mise à jour requise (${days} j)`,
      shortLabel: `En retard (${days} j)`,
      badgeCls: 'bg-rose-100 text-rose-800 dark:bg-rose-500/20 dark:text-rose-200',
    };
  }
  const warnFrom = Math.max(1, thresholdDays - 7);
  if (days >= warnFrom) {
    return {
      level: 'soon',
      daysAgo: days,
      label: `À actualiser bientôt (${days} j)`,
      shortLabel: `Bientôt (${days} j)`,
      badgeCls: 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-200',
    };
  }
  return {
    level: 'fresh',
    daysAgo: days,
    label: days === 0 ? "À jour aujourd'hui" : `À jour (${days} j)`,
    shortLabel: days === 0 ? "Aujourd'hui" : `Il y a ${days} j`,
    badgeCls: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200',
  };
}

export function getModerationBadgeMeta(status?: string): { label: string; cls: string } {
  switch (status) {
    case 'en_attente':
      return {
        label: 'En attente de validation',
        cls: 'bg-apricot-100 text-[#9A5B0B] dark:bg-apricot-500/20 dark:text-apricot-200',
      };
    case 'pause':
      return {
        label: 'En pause',
        cls: 'bg-slate-200 text-slate-700 dark:bg-slate-700/60 dark:text-slate-200',
      };
    case 'suspendu':
      return {
        label: 'Suspendu',
        cls: 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-200',
      };
    case 'revoque':
      return {
        label: 'Révoqué',
        cls: 'bg-rose-200 text-rose-900 dark:bg-rose-500/25 dark:text-rose-200',
      };
    case 'refusee':
      return {
        label: 'Refusé',
        cls: 'bg-rose-100 text-rose-800 dark:bg-rose-500/20 dark:text-rose-200',
      };
    case 'active':
    case 'valide':
    case 'actif':
    default:
      return {
        label: 'Validé & Public',
        cls: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200',
      };
  }
}

export function canValidateClubOrAdPublicly(
  email?: string | null,
  emailVerified?: boolean
): boolean {
  if (!emailVerified) return false;
  return isPrimaryAdminEmail(email, PRIMARY_ADMIN_EMAIL);
}

export function canClubValidateTarget(
  actorRole: AppRole,
  targetClubId: string | undefined,
  actorClubId: string | undefined,
  isAdmin: boolean
): boolean {
  if (isAdmin && actorRole === 'admin') return true;
  if (actorRole !== 'club') return false;
  if (!targetClubId || !actorClubId) return false;
  return targetClubId === actorClubId;
}

export function isClubPubliclyVisible(club: Club): boolean {
  if (club.isPublic === false) return false;
  const st = club.moderationStatus;
  if (
    st === 'en_attente' ||
    st === 'pause' ||
    st === 'suspendu' ||
    st === 'revoque' ||
    st === 'refusee'
  ) {
    return false;
  }
  return true;
}

export function isCoachPubliclyVisible(coach: CoachProfile): boolean {
  if (coach.isPublic === false) return false;
  const st = coach.status;
  if (
    st === 'en_attente' ||
    st === 'pause' ||
    st === 'suspendu' ||
    st === 'revoque' ||
    st === 'refusee'
  ) {
    return false;
  }
  return true;
}

export function isAdPubliclyVisible(ad: AdCampaign): boolean {
  return ad.status === 'active';
}

export function isEventPubliclyVisible(event: ScheduleEvent, clubs?: Club[]): boolean {
  if (
    event.status === 'pause' ||
    event.status === 'suspendu' ||
    event.status === 'revoque'
  ) {
    return false;
  }
  if (clubs) {
    const club = clubs.find((c) => c.id === event.clubId);
    if (club && !isClubPubliclyVisible(club)) return false;
  }
  return true;
}

export function isMemberValidated(member: Member): boolean {
  if (member.status === 'en_attente' || member.status === 'revoque') return false;
  if (
    member.approvalStatus === 'en_attente' ||
    member.approvalStatus === 'pause' ||
    member.approvalStatus === 'suspendu' ||
    member.approvalStatus === 'revoque' ||
    member.approvalStatus === 'refusee'
  ) {
    return false;
  }
  return true;
}

export interface MonthlyFreshnessEntry {
  kind: 'club' | 'coach';
  id: string;
  name: string;
  clubId: string;
  lastUpdatedAt?: string;
  scheduleUpdatedAt?: string;
  dataFreshness: FreshnessMeta;
  scheduleFreshness: FreshnessMeta;
  isOverdue: boolean;
  isSoon: boolean;
  lastWarningAt?: string;
  warningCount: number;
}

export interface GovernanceSummary {
  pendingPrimaryAdminClubs: number;
  pendingPrimaryAdminClubRoles: number;
  pendingPrimaryAdminAds: number;
  pendingClubCoaches: number;
  pendingClubMembers: number;
  overdueClubs: MonthlyFreshnessEntry[];
  overdueCoaches: MonthlyFreshnessEntry[];
  allFreshness: MonthlyFreshnessEntry[];
  suspendedOrRevokedCount: number;
  totalAttentionCount: number;
}

export function buildGovernanceSummary(
  db: PulseClubDatabase,
  thresholdDays: number = db.settings.monthlyWarningDaysThreshold || MONTHLY_UPDATE_INTERVAL_DAYS,
  nowMs: number = Date.now()
): GovernanceSummary {
  const clubs = db.clubs || [];
  const coaches = db.coaches || [];
  const members = db.members || [];
  const ads = db.ads || [];
  const roleRequests = db.clubRoleRequests || [];
  const enrollments = db.enrollments || [];
  const coachApps = db.coachApplications || [];

  const allFreshness: MonthlyFreshnessEntry[] = [
    ...clubs.map((club): MonthlyFreshnessEntry => {
      const dataFreshness = getFreshnessMeta(club.lastUpdatedAt, thresholdDays, nowMs);
      const scheduleFreshness = getFreshnessMeta(
        club.scheduleUpdatedAt || club.lastUpdatedAt,
        thresholdDays,
        nowMs
      );
      const isOverdue = dataFreshness.level === 'overdue' || dataFreshness.level === 'never' || scheduleFreshness.level === 'overdue' || scheduleFreshness.level === 'never';
      const isSoon = !isOverdue && (dataFreshness.level === 'soon' || scheduleFreshness.level === 'soon');
      return {
        kind: 'club',
        id: club.id,
        name: club.name,
        clubId: club.id,
        lastUpdatedAt: club.lastUpdatedAt,
        scheduleUpdatedAt: club.scheduleUpdatedAt,
        dataFreshness,
        scheduleFreshness,
        isOverdue,
        isSoon,
        lastWarningAt: club.lastWarningAt,
        warningCount: club.warningCount || 0,
      };
    }),
    ...coaches.map((coach): MonthlyFreshnessEntry => {
      const dataFreshness = getFreshnessMeta(coach.lastUpdatedAt, thresholdDays, nowMs);
      const scheduleFreshness = getFreshnessMeta(
        coach.scheduleUpdatedAt || coach.lastUpdatedAt,
        thresholdDays,
        nowMs
      );
      const isOverdue = dataFreshness.level === 'overdue' || dataFreshness.level === 'never' || scheduleFreshness.level === 'overdue' || scheduleFreshness.level === 'never';
      const isSoon = !isOverdue && (dataFreshness.level === 'soon' || scheduleFreshness.level === 'soon');
      return {
        kind: 'coach',
        id: coach.id,
        name: coach.name,
        clubId: coach.primaryClubId,
        lastUpdatedAt: coach.lastUpdatedAt,
        scheduleUpdatedAt: coach.scheduleUpdatedAt,
        dataFreshness,
        scheduleFreshness,
        isOverdue,
        isSoon,
        lastWarningAt: coach.lastWarningAt,
        warningCount: coach.warningCount || 0,
      };
    }),
  ];

  const overdueClubs = allFreshness.filter((x) => x.kind === 'club' && x.isOverdue);
  const overdueCoaches = allFreshness.filter((x) => x.kind === 'coach' && x.isOverdue);

  const norm = (val?: string | null) => (val || '').trim().toLowerCase();
  const clubRoleRequests = db.clubRoleRequests || [];
  const validatedClubRoleKeys = new Set<string>();
  for (const r of clubRoleRequests) {
    if (r.status !== 'valide') continue;
    const idKey = r.userId || norm(r.email);
    if (!idKey) continue;
    if (r.clubId) validatedClubRoleKeys.add(`${idKey}::id::${norm(r.clubId)}`);
    if (r.clubName) validatedClubRoleKeys.add(`${idKey}::name::${norm(r.clubName)}`);
  }
  const seenPendingClubRoleKeys = new Set<string>();
  const pendingPrimaryAdminClubRoles = roleRequests.filter((r) => {
    if (r.status !== 'en_attente') return false;
    const idKey = r.userId || norm(r.email);
    const idPair = idKey && r.clubId ? `${idKey}::id::${norm(r.clubId)}` : '';
    const namePair = idKey && r.clubName ? `${idKey}::name::${norm(r.clubName)}` : '';
    if ((idPair && validatedClubRoleKeys.has(idPair)) || (namePair && validatedClubRoleKeys.has(namePair))) {
      return false;
    }
    if ((idPair && seenPendingClubRoleKeys.has(idPair)) || (namePair && seenPendingClubRoleKeys.has(namePair))) {
      return false;
    }
    if (idPair) seenPendingClubRoleKeys.add(idPair);
    if (namePair) seenPendingClubRoleKeys.add(namePair);
    return true;
  }).length;

  const validatedCoachKeys = new Set<string>();
  for (const co of coaches) {
    if (co.status !== 'valide') continue;
    const email = norm(co.email);
    const name = norm(co.name);
    if (email) validatedCoachKeys.add(`${co.primaryClubId || '*'}::${email}`);
    if (name) validatedCoachKeys.add(`${co.primaryClubId || '*'}::${name}`);
  }
  const pendingClubCoaches =
    coaches.filter((c) => c.status === 'en_attente').length +
    coachApps.filter((a) => {
      if (a.status !== 'en_attente') return false;
      const email = norm(a.email);
      const name = norm(a.coachName);
      const cid = a.clubId || '*';
      return !(
        (email && (validatedCoachKeys.has(`${cid}::${email}`) || validatedCoachKeys.has(`*::${email}`))) ||
        (name && (validatedCoachKeys.has(`${cid}::${name}`) || validatedCoachKeys.has(`*::${name}`)))
      );
    }).length;

  const validatedMemberIds = new Set<string>();
  const validatedMemberKeys = new Set<string>();
  for (const m of members) {
    if (m.approvalStatus !== 'valide') continue;
    validatedMemberIds.add(m.id);
    const email = norm(m.email);
    if (email) validatedMemberKeys.add(`${m.clubId || '*'}::${email}`);
  }
  const validatedEnrollmentMemberIds = new Set<string>();
  const validatedEnrollmentKeys = new Set<string>();
  for (const e of enrollments) {
    if (e.status !== 'valide') continue;
    if (e.memberId) validatedEnrollmentMemberIds.add(e.memberId);
    const email = norm(e.email);
    if (email) validatedEnrollmentKeys.add(`${e.clubId || '*'}::${email}`);
  }
  const pendingClubMembers =
    members.filter((m) => {
      if (m.status !== 'en_attente' && m.approvalStatus !== 'en_attente') return false;
      if (validatedEnrollmentMemberIds.has(m.id)) return false;
      const email = norm(m.email);
      const cid = m.clubId || '*';
      return !(email && (validatedEnrollmentKeys.has(`${cid}::${email}`) || validatedEnrollmentKeys.has(`*::${email}`)));
    }).length +
    enrollments.filter((e) => {
      if (e.status !== 'en_attente' && e.status !== 'en_revue') return false;
      if (e.memberId && validatedMemberIds.has(e.memberId)) return false;
      const email = norm(e.email);
      const cid = e.clubId || '*';
      return !(email && (validatedMemberKeys.has(`${cid}::${email}`) || validatedMemberKeys.has(`*::${email}`)));
    }).length;

  const pendingPrimaryAdminClubs = clubs.filter((c) => c.moderationStatus === 'en_attente').length;
  const pendingPrimaryAdminAds = ads.filter((a) => a.status === 'en_attente').length;

  const suspendedOrRevokedCount =
    clubs.filter((c) => c.moderationStatus === 'pause' || c.moderationStatus === 'suspendu' || c.moderationStatus === 'revoque').length +
    coaches.filter((c) => c.status === 'pause' || c.status === 'suspendu' || c.status === 'revoque').length +
    members.filter((m) => m.status === 'suspendu' || m.status === 'revoque' || m.approvalStatus === 'pause' || m.approvalStatus === 'suspendu' || m.approvalStatus === 'revoque').length +
    ads.filter((a) => a.status === 'pause' || a.status === 'revoque').length;

  const totalAttentionCount =
    pendingPrimaryAdminClubs +
    pendingPrimaryAdminClubRoles +
    pendingPrimaryAdminAds +
    overdueClubs.length +
    overdueCoaches.length;

  return {
    pendingPrimaryAdminClubs,
    pendingPrimaryAdminClubRoles,
    pendingPrimaryAdminAds,
    pendingClubCoaches,
    pendingClubMembers,
    overdueClubs,
    overdueCoaches,
    allFreshness,
    suspendedOrRevokedCount,
    totalAttentionCount,
  };
}
