import type { AppNotification, Member } from '../types/pulseclub';
import { isMemberInClub } from './affiliations';

export const MAX_CLOSURE_DAYS = 62;

/** Jours ISO de `from` à `to` inclus ; vide si la plage est invalide ou trop longue. */
export function expandDateRange(from: string, to: string): string[] {
  const start = Date.parse(`${from}T00:00:00Z`);
  const end = Date.parse(`${to || from}T00:00:00Z`);
  if (Number.isNaN(start) || Number.isNaN(end) || end < start) return [];
  const count = Math.round((end - start) / 86400000) + 1;
  if (count > MAX_CLOSURE_DAYS) return [];
  return Array.from({ length: count }, (_, i) => new Date(start + i * 86400000).toISOString().slice(0, 10));
}

/** Une notification par adhérent du club : jamais diffusée aux autres clubs. */
export function buildMemberNotices(
  members: ReadonlyArray<Member>,
  clubId: string,
  key: string,
  title: string,
  message: string,
  nowIso: string
): AppNotification[] {
  return members
    .filter((m) => isMemberInClub(m, clubId))
    .map((m) => ({
      id: `cal:${key}:${m.id}`,
      title,
      message,
      category: 'info',
      severity: 'warning',
      createdAt: nowIso,
      read: false,
      targetRoles: ['client'],
      targetClubId: clubId,
      targetMemberId: m.id,
    }));
}
