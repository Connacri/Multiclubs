import { isMemberInClub } from './affiliations';
import type {
  AttendanceRecord,
  CurrencyCode,
  Discipline,
  Member,
  MemberStatus,
  PlanDefinition,
  PrepaidCard,
  PulseClubDatabase,
  ScheduleConflict,
  ScheduleEvent,
} from '../types/pulseclub';

const CURRENCY_META: Record<CurrencyCode, { symbol: string; locale: string; suffix: boolean }> = {
  DZD: { symbol: 'DZD', locale: 'fr-FR', suffix: true },
  EUR: { symbol: '€', locale: 'fr-FR', suffix: true },
  MAD: { symbol: 'MAD', locale: 'fr-FR', suffix: true },
  CHF: { symbol: 'CHF', locale: 'fr-CH', suffix: true },
  CAD: { symbol: '$ CA', locale: 'fr-CA', suffix: true },
};

export function formatCurrency(amount: number, currency: CurrencyCode = 'DZD'): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  const meta = CURRENCY_META[currency] || CURRENCY_META.DZD;
  const formatted = new Intl.NumberFormat(meta.locale, {
    minimumFractionDigits: safe % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(safe);
  return `${formatted} ${meta.symbol}`;
}

function getActiveDateLocale(): string {
  if (typeof document === 'undefined') return 'fr-FR';
  const lang = document.documentElement.lang || 'fr';
  if (lang.startsWith('ar')) return 'ar-DZ';
  if (lang.startsWith('en')) return 'en-US';
  if (lang.startsWith('es')) return 'es-ES';
  if (lang.startsWith('zh')) return 'zh-CN';
  return 'fr-FR';
}

export function formatDateShort(isoDate: string): string {
  if (!isoDate) return '—';
  const d = new Date(isoDate.length === 10 ? `${isoDate}T12:00:00` : isoDate);
  if (Number.isNaN(d.getTime())) return isoDate;
  return new Intl.DateTimeFormat(getActiveDateLocale(), {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(d);
}

export function formatDateTime(isoDate: string): string {
  if (!isoDate) return '—';
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) return isoDate;
  return new Intl.DateTimeFormat(getActiveDateLocale(), {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(d);
}

export function addDays(isoDate: string, days: number): string {
  const d = new Date(isoDate.length === 10 ? `${isoDate}T12:00:00` : isoDate);
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

export function daysUntil(targetIsoDate: string, referenceIsoDate?: string): number {
  const ref = referenceIsoDate
    ? new Date(`${referenceIsoDate.slice(0, 10)}T12:00:00`)
    : new Date();
  const refMid = new Date(ref.getFullYear(), ref.getMonth(), ref.getDate());
  const tgt = new Date(`${targetIsoDate.slice(0, 10)}T12:00:00`);
  const tgtMid = new Date(tgt.getFullYear(), tgt.getMonth(), tgt.getDate());
  return Math.round((tgtMid.getTime() - refMid.getTime()) / (1000 * 60 * 60 * 24));
}

export function computeMemberStatus(
  endDate: string,
  expiryAlertDays = 10,
  suspended = false,
  referenceIsoDate?: string,
  overrideStatus?: 'en_attente' | 'revoque'
): MemberStatus {
  if (overrideStatus === 'revoque') return 'revoque';
  if (overrideStatus === 'en_attente') return 'en_attente';
  if (suspended) return 'suspendu';
  const remaining = daysUntil(endDate, referenceIsoDate);
  if (remaining < 0) return 'expire';
  if (remaining <= expiryAlertDays) return 'expire_bientot';
  return 'actif';
}

export function calculateAttendanceRate(records: AttendanceRecord[], memberId?: string): number {
  const filtered = memberId ? records.filter((r) => r.memberId === memberId) : records;
  const counted = filtered.filter((r) => r.status === 'present' || r.status === 'absent');
  if (counted.length === 0) return 0;
  const presents = counted.filter((r) => r.status === 'present').length;
  return Math.round((presents / counted.length) * 100);
}

export function countConsecutiveAbsences(records: AttendanceRecord[], memberId: string): number {
  const sorted = records
    .filter((r) => r.memberId === memberId && r.status !== 'excuse')
    .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
  let streak = 0;
  for (const r of sorted) {
    if (r.status === 'absent') {
      streak += 1;
    } else {
      break;
    }
  }
  return streak;
}

export interface DebitValidationResult {
  ok: boolean;
  reason?: string;
  newBalance?: number;
}

export function validatePrepaidDebit(
  card: PrepaidCard | undefined,
  amount: number
): DebitValidationResult {
  if (!card) {
    return { ok: false, reason: 'Carte prépayée introuvable.' };
  }
  if (card.status === 'bloquee') {
    return { ok: false, reason: `La carte ${card.code} est actuellement bloquée.` };
  }
  if (!Number.isFinite(amount) || amount <= 0) {
    return { ok: false, reason: 'Le montant doit être supérieur à zéro.' };
  }
  if (card.balance < amount) {
    return {
      ok: false,
      reason: `Solde insuffisant (${card.balance.toFixed(2)} disponible pour ${amount.toFixed(2)} requis).`,
    };
  }
  return { ok: true, newBalance: Math.round((card.balance - amount) * 100) / 100 };
}

export function calculateCashChange(amountDue: number, cashReceived: number): {
  ok: boolean;
  change: number;
  error?: string;
} {
  if (!Number.isFinite(amountDue) || amountDue <= 0) {
    return { ok: false, change: 0, error: 'Montant dû invalide.' };
  }
  if (!Number.isFinite(cashReceived) || cashReceived < amountDue) {
    return { ok: false, change: 0, error: 'Montant reçu insuffisant.' };
  }
  return { ok: true, change: Math.round((cashReceived - amountDue) * 100) / 100 };
}

export function calculateExtraTotal(unitPrice: number, quantity: number): number {
  const safePrice = Number.isFinite(unitPrice) && unitPrice > 0 ? unitPrice : 0;
  const safeQty = Number.isFinite(quantity) && quantity > 0 ? Math.floor(quantity) : 0;
  return Math.round(safePrice * safeQty * 100) / 100;
}

export function findMemberEventConflicts(
  events: ScheduleEvent[],
  memberId: string,
  candidate: Pick<ScheduleEvent, 'id' | 'date' | 'startTime' | 'endTime'>
): ScheduleEvent[] {
  return events.filter((ev) => {
    if (ev.id === candidate.id) return false;
    if (!ev.registeredMemberIds.includes(memberId)) return false;
    if (ev.date !== candidate.date) return false;
    return timesOverlap(candidate.startTime, candidate.endTime, ev.startTime, ev.endTime);
  });
}

export function canRegisterForEvent(
  event: ScheduleEvent,
  memberId: string,
  allEvents?: ScheduleEvent[]
): { ok: boolean; reason?: string; conflictEvent?: ScheduleEvent } {
  if (event.registeredMemberIds.includes(memberId)) {
    return { ok: false, reason: 'Déjà inscrit à ce créneau.' };
  }
  if (allEvents && allEvents.length > 0) {
    const conflicts = findMemberEventConflicts(allEvents, memberId, event);
    if (conflicts.length > 0) {
      const c = conflicts[0];
      return {
        ok: false,
        conflictEvent: c,
        reason: `Chevauchement horaire avec « ${c.title} » (${c.discipline}, ${c.startTime}–${c.endTime}).`,
      };
    }
  }
  if (event.registeredMemberIds.length >= event.capacity) {
    return { ok: false, reason: 'Créneau complet.' };
  }
  return { ok: true };
}

export function generateCode(prefix: string, seedNumber?: number): string {
  const year = new Date().getFullYear();
  const num =
    seedNumber !== undefined
      ? String(seedNumber).padStart(4, '0')
      : String(Math.floor(1000 + Math.random() * 9000));
  return `${prefix}-${year}-${num}`;
}

export function getPlanById(plans: PlanDefinition[], id: string): PlanDefinition | undefined {
  return plans.find((p) => p.id === id);
}

export interface DashboardMetrics {
  totalMembers: number;
  activeMembers: number;
  expiringSoonCount: number;
  expiredCount: number;
  totalRevenue: number;
  cashRevenue: number;
  prepaidRevenue: number;
  extrasRevenue: number;
  extrasCount: number;
  totalPrepaidFloat: number;
  attendanceRate: number;
  upcomingTournaments: number;
  unreadNotifications: number;
  revenueByClub: { clubId: string; name: string; cash: number; prepaid: number; total: number }[];
  membersByDiscipline: { discipline: Discipline; count: number }[];
  revenueByCategory: { name: string; value: number }[];
  monthlyTrend: { month: string; revenus: number; adhesions: number }[];
}

export function computeDashboardMetrics(
  db: PulseClubDatabase,
  clubFilterId: string = 'all'
): DashboardMetrics {
  const members =
    clubFilterId === 'all' ? db.members : db.members.filter((m) => isMemberInClub(m, clubFilterId));
  const payments =
    clubFilterId === 'all' ? db.payments : db.payments.filter((p) => p.clubId === clubFilterId);
  const extras =
    clubFilterId === 'all' ? db.extras : db.extras.filter((e) => e.clubId === clubFilterId);
  const attendance =
    clubFilterId === 'all' ? db.attendance : db.attendance.filter((a) => a.clubId === clubFilterId);
  const events =
    clubFilterId === 'all' ? db.events : db.events.filter((ev) => ev.clubId === clubFilterId);

  const activeMembers = members.filter((m) => m.status === 'actif' || m.status === 'expire_bientot').length;
  const expiringSoonCount = members.filter((m) => m.status === 'expire_bientot').length;
  const expiredCount = members.filter((m) => m.status === 'expire').length;

  const cashRevenue = payments
    .filter((p) => p.method === 'cash')
    .reduce((sum, p) => sum + p.amount, 0);
  const prepaidRevenue = payments
    .filter((p) => p.method === 'carte_prepayee')
    .reduce((sum, p) => sum + p.amount, 0);
  const extrasRevenue = extras.reduce((sum, e) => sum + e.totalPrice, 0);
  const totalRevenue = cashRevenue + prepaidRevenue;

  const totalPrepaidFloat = db.prepaidCards
    .filter((c) => c.status === 'active')
    .reduce((sum, c) => sum + c.balance, 0);

  const attendanceRate = calculateAttendanceRate(attendance);
  const upcomingTournaments = events.filter((e) => e.kind === 'tournoi').length;
  const unreadNotifications = db.notifications.filter((n) => !n.read).length;

  const revenueByClub = db.clubs.map((club) => {
    const cPayments = db.payments.filter((p) => p.clubId === club.id);
    const cash = cPayments.filter((p) => p.method === 'cash').reduce((s, p) => s + p.amount, 0);
    const prepaid = cPayments
      .filter((p) => p.method === 'carte_prepayee')
      .reduce((s, p) => s + p.amount, 0);
    return {
      clubId: club.id,
      name: club.name.replace('PulseClub ', ''),
      cash,
      prepaid,
      total: cash + prepaid,
    };
  });

  const disciplineCounts = new Map<Discipline, number>();
  for (const m of members) {
    for (const d of m.disciplines) {
      disciplineCounts.set(d, (disciplineCounts.get(d) || 0) + 1);
    }
  }
  const membersByDiscipline = Array.from(disciplineCounts.entries())
    .map(([discipline, count]) => ({ discipline, count }))
    .sort((a, b) => b.count - a.count);

  const categoryTotals: Record<string, number> = {
    Abonnements: 0,
    'Extras & Séances': 0,
    'Recharges cartes': 0,
    Tournois: 0,
  };
  for (const p of payments) {
    if (p.category === 'abonnement') categoryTotals.Abonnements += p.amount;
    if (p.category === 'extra') categoryTotals['Extras & Séances'] += p.amount;
    if (p.category === 'recharge_carte') categoryTotals['Recharges cartes'] += p.amount;
    if (p.category === 'tournoi') categoryTotals.Tournois += p.amount;
  }
  const revenueByCategory = Object.entries(categoryTotals).map(([name, value]) => ({ name, value }));

  // Historical baseline scaled smoothly to live totalRevenue so charts react immediately
  const scale = totalRevenue > 0 ? totalRevenue / 2600 : 1;
  const monthlyTrend = [
    { month: 'Juil', revenus: Math.round(1820 * scale), adhesions: Math.max(4, Math.round(members.length * 0.55)) },
    { month: 'Août', revenus: Math.round(1960 * scale), adhesions: Math.max(5, Math.round(members.length * 0.62)) },
    { month: 'Sept', revenus: Math.round(2340 * scale), adhesions: Math.max(6, Math.round(members.length * 0.78)) },
    { month: 'Oct', revenus: Math.round(2480 * scale), adhesions: Math.max(7, Math.round(members.length * 0.86)) },
    { month: 'Nov', revenus: Math.round(2560 * scale), adhesions: Math.max(8, Math.round(members.length * 0.93)) },
    { month: 'Déc', revenus: Math.round(totalRevenue), adhesions: members.length },
  ];

  return {
    totalMembers: members.length,
    activeMembers,
    expiringSoonCount,
    expiredCount,
    totalRevenue,
    cashRevenue,
    prepaidRevenue,
    extrasRevenue,
    extrasCount: extras.length,
    totalPrepaidFloat,
    attendanceRate,
    upcomingTournaments,
    unreadNotifications,
    revenueByClub,
    membersByDiscipline,
    revenueByCategory,
    monthlyTrend,
  };
}

export function buildMembersCsv(members: Member[], clubNames: Record<string, string>): string {
  const header = ['Code', 'Nom complet', 'Email', 'Téléphone', 'Club', 'Formule', 'Fin abonnement', 'Statut', 'Score Perf.', 'Disciplines'];
  const escape = (val: string | number) => `"${String(val).replace(/"/g, '""')}"`;
  const rows = members.map((m) =>
    [
      m.memberCode,
      m.fullName,
      m.email,
      m.phone,
      clubNames[m.clubId] || m.clubId,
      m.planType,
      m.endDate,
      m.status,
      m.performanceScore,
      m.disciplines.join(' | '),
    ]
      .map(escape)
      .join(';')
  );
  return [header.join(';'), ...rows].join('\n');
}

export function validateImportedDatabase(raw: unknown): raw is PulseClubDatabase {
  if (!raw || typeof raw !== 'object') return false;
  const obj = raw as Record<string, unknown>;
  return (
    Array.isArray(obj.clubs) &&
    Array.isArray(obj.members) &&
    Array.isArray(obj.payments) &&
    Array.isArray(obj.events) &&
    Array.isArray(obj.prepaidCards) &&
    typeof obj.settings === 'object' &&
    obj.settings !== null
  );
}

export function parseTimeToMinutes(hhmm: string): number {
  const parts = hhmm.trim().split(':');
  if (parts.length !== 2) return NaN;
  const h = Number(parts[0]);
  const m = Number(parts[1]);
  if (h === 24 && m === 0) return 24 * 60;
  if (!Number.isInteger(h) || !Number.isInteger(m) || h < 0 || h > 23 || m < 0 || m > 59) {
    return NaN;
  }
  return h * 60 + m;
}

export function formatMinutesToTime(totalMinutes: number): string {
  const clamped = Math.max(0, Math.min(24 * 60, Math.round(totalMinutes)));
  if (clamped === 24 * 60) return '24:00';
  const h = Math.floor(clamped / 60);
  const m = clamped % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function computeEndTimeAfterStart(
  startTime: string,
  durationMinutes = 60
): string {
  const start = parseTimeToMinutes(startTime);
  if (Number.isNaN(start)) return startTime;
  const step = Number.isFinite(durationMinutes) && durationMinutes > 0 ? durationMinutes : 60;
  return formatMinutesToTime(Math.min(24 * 60, start + step));
}

export function validateTimeRange(
  startTime: string,
  endTime: string
): { ok: boolean; durationMinutes?: number; error?: string } {
  const start = parseTimeToMinutes(startTime);
  const end = parseTimeToMinutes(endTime);
  if (Number.isNaN(start) || Number.isNaN(end)) {
    return { ok: false, error: 'Format d’heure invalide (HH:MM requis).' };
  }
  if (end <= start) {
    return { ok: false, error: 'L’heure de fin doit être postérieure à l’heure de début.' };
  }
  if (end - start < 30) {
    return { ok: false, error: 'Un créneau doit durer au moins 30 minutes.' };
  }
  return { ok: true, durationMinutes: end - start };
}

export function timesOverlap(
  startA: string,
  endA: string,
  startB: string,
  endB: string
): boolean {
  const a1 = parseTimeToMinutes(startA);
  const a2 = parseTimeToMinutes(endA);
  const b1 = parseTimeToMinutes(startB);
  const b2 = parseTimeToMinutes(endB);
  if ([a1, a2, b1, b2].some((v) => Number.isNaN(v))) return false;
  return a1 < b2 && b1 < a2;
}

export interface ScheduleCandidate {
  id?: string;
  clubId: string;
  room: string;
  coach: string;
  date: string;
  startTime: string;
  endTime: string;
}

/** Detects overlapping bookings for the same room (in the same club) OR the same coach (across all clubs). */
export function detectScheduleConflicts(
  events: ScheduleEvent[],
  candidate: ScheduleCandidate
): ScheduleConflict[] {
  const normRoom = candidate.room.trim().toLowerCase();
  const normCoach = candidate.coach.trim().toLowerCase();
  const conflicts: ScheduleConflict[] = [];

  for (const ev of events) {
    if (candidate.id && ev.id === candidate.id) continue;
    if (ev.date !== candidate.date) continue;
    if (!timesOverlap(candidate.startTime, candidate.endTime, ev.startTime, ev.endTime)) continue;

    if (ev.clubId === candidate.clubId && ev.room.trim().toLowerCase() === normRoom) {
      conflicts.push({
        type: 'salle',
        event: ev,
        message: `Salle « ${ev.room} » déjà occupée par « ${ev.title} » (${ev.startTime}–${ev.endTime}).`,
      });
    } else if (ev.coach.trim().toLowerCase() === normCoach) {
      conflicts.push({
        type: 'coach',
        event: ev,
        message: `Coach ${ev.coach} déjà planifié(e) sur « ${ev.title} » (${ev.startTime}–${ev.endTime}).`,
      });
    }
  }

  return conflicts;
}

/** Returns up to 4 conflict-free alternative slots on the same day. */
export function suggestFreeSlots(
  events: ScheduleEvent[],
  base: {
    id?: string;
    clubId: string;
    room: string;
    coach: string;
    date: string;
    durationMinutes: number;
  },
  limit = 4
): { startTime: string; endTime: string }[] {
  const duration = Math.max(30, base.durationMinutes);
  const suggestions: { startTime: string; endTime: string }[] = [];
  for (let start = 5 * 60; start + duration <= 24 * 60; start += 30) {
    const startTime = formatMinutesToTime(start);
    const endTime = formatMinutesToTime(start + duration);
    const conflicts = detectScheduleConflicts(events, {
      id: base.id,
      clubId: base.clubId,
      room: base.room,
      coach: base.coach,
      date: base.date,
      startTime,
      endTime,
    });
    if (conflicts.length === 0) {
      suggestions.push({ startTime, endTime });
      if (suggestions.length >= limit) break;
    }
  }
  return suggestions;
}

export function computeEventHours(startTime: string, endTime: string): number {
  const check = validateTimeRange(startTime, endTime);
  if (!check.ok || !check.durationMinutes) return 0;
  return Math.round((check.durationMinutes / 60) * 100) / 100;
}

export interface ConflictFreePlanResult {
  recommended: ScheduleEvent[];
  skippedConflicts: { event: ScheduleEvent; conflictsWith: ScheduleEvent }[];
}

/**
 * Picks non-overlapping available sessions across all disciplines chosen by an adhérent,
 * taking into account both already-booked sessions and earlier picks.
 */
export function buildConflictFreeMultiDisciplinePlan(
  events: ScheduleEvent[],
  memberId: string,
  selectedDisciplines: Discipline[]
): ConflictFreePlanResult {
  const discSet = new Set(selectedDisciplines.map((d) => d.toLowerCase()));
  const booked: ScheduleEvent[] = events.filter((e) =>
    e.registeredMemberIds.includes(memberId)
  );
  const candidates = events
    .filter(
      (e) =>
        discSet.has(e.discipline.toLowerCase()) &&
        !e.registeredMemberIds.includes(memberId) &&
        e.registeredMemberIds.length < e.capacity
    )
    .sort((a, b) => `${a.date} ${a.startTime}`.localeCompare(`${b.date} ${b.startTime}`));

  const recommended: ScheduleEvent[] = [];
  const skippedConflicts: { event: ScheduleEvent; conflictsWith: ScheduleEvent }[] = [];

  for (const ev of candidates) {
    const clash = [...booked, ...recommended].find(
      (other) =>
        other.date === ev.date &&
        timesOverlap(other.startTime, other.endTime, ev.startTime, ev.endTime)
    );
    if (clash) {
      skippedConflicts.push({ event: ev, conflictsWith: clash });
    } else {
      recommended.push(ev);
    }
  }
  return { recommended, skippedConflicts };
}
