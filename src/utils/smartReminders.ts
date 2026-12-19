import type { AppNotification, PulseClubDatabase } from '../types/pulseclub';
import { formatCurrency } from './logic';

function daysBetweenIso(fromIso: string, toIso: string): number {
  const a = new Date(`${fromIso.slice(0, 10)}T00:00:00`).getTime();
  const b = new Date(`${toIso.slice(0, 10)}T00:00:00`).getTime();
  return Math.round((b - a) / (24 * 60 * 60 * 1000));
}

export function getTodayIsoLocal(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Computes deduplicated smart reminders (3-day expiry, upcoming booked sessions,
 * open tournaments in member city, low prepaid card balance).
 */
export function generateSmartReminders(
  db: PulseClubDatabase,
  targetMemberId?: string
): AppNotification[] {
  const today = getTodayIsoLocal();
  const existingIds = new Set(db.notifications.map((n) => n.id));
  const created: AppNotification[] = [];
  const nowIso = new Date().toISOString();

  const membersToScan = targetMemberId
    ? db.members.filter((m) => m.id === targetMemberId)
    : db.members;

  // 1. Subscriptions expiring in <= 3 days
  for (const m of membersToScan) {
    const daysLeft = daysBetweenIso(today, m.endDate);
    if (daysLeft >= 0 && daysLeft <= 3) {
      const id = `smart-exp-${m.id}-${m.endDate}`;
      if (!existingIds.has(id)) {
        created.push({
          id,
          title:
            daysLeft === 0
              ? `Abonnement expirant aujourd’hui — ${m.fullName}`
              : `Rappel J-${daysLeft} : renouvellement bientôt dû`,
          message: `L’abonnement de ${m.fullName} arrive à échéance le ${m.endDate}. Pensez à renouveler pour conserver l’accès multi-clubs.`,
          category: 'abonnement',
          severity: daysLeft <= 1 ? 'urgent' : 'warning',
          createdAt: nowIso,
          read: false,
          targetMemberId: m.id,
          actionView: 'members',
        });
      }
    }
  }

  // 2. Booked sessions within the next 48 hours
  for (const ev of db.events) {
    const diff = daysBetweenIso(today, ev.date);
    if (diff < 0 || diff > 2) continue;
    const isBooked = targetMemberId
      ? ev.registeredMemberIds.includes(targetMemberId)
      : ev.registeredMemberIds.length > 0;
    if (!isBooked) continue;
    const id = `smart-ev-${ev.id}-${ev.date}`;
    if (!existingIds.has(id)) {
      created.push({
        id,
        title: `Cours à venir (${diff === 0 ? 'Aujourd’hui' : diff === 1 ? 'Demain' : `J+${diff}`}) : ${ev.title}`,
        message: `Rendez-vous de ${ev.startTime} à ${ev.endTime} (${ev.room}) avec ${ev.coach}.`,
        category: 'info',
        severity: diff === 0 ? 'warning' : 'normal',
        createdAt: nowIso,
        read: false,
        targetMemberId,
        actionView: 'schedule',
      });
    }
  }

  // 3. Open tournaments in the member's city / club
  const memberCitySet = new Set(
    membersToScan
      .map((m) => db.clubs.find((c) => c.id === m.clubId)?.city.toLowerCase().split(',')[0].trim())
      .filter(Boolean)
  );
  for (const t of db.tournaments || []) {
    if (t.status !== 'inscription') continue;
    const tClub = db.clubs.find((c) => c.id === t.clubId);
    const tCity = tClub?.city.toLowerCase().split(',')[0].trim() || '';
    const matchesCity = memberCitySet.size === 0 || (tCity && memberCitySet.has(tCity));
    if (!matchesCity) continue;
    const id = `smart-trn-${t.id}`;
    if (!existingIds.has(id)) {
      created.push({
        id,
        title: `Tournoi ouvert dans votre ville : ${t.title}`,
        message: `${t.discipline} au ${tClub?.name || 'club'} · Début le ${t.startDate} · Récompense : ${t.prizePool}.`,
        category: 'tournoi',
        severity: 'normal',
        createdAt: nowIso,
        read: false,
        actionView: 'tournaments',
      });
    }
  }

  // 4. Low prepaid card balance
  const threshold = db.settings.lowBalanceThreshold || 1500;
  for (const card of db.prepaidCards) {
    if (targetMemberId && card.memberId !== targetMemberId) continue;
    if (card.status !== 'active' || card.balance > threshold) continue;
    const id = `smart-card-${card.id}-${Math.floor(card.balance / 100)}`;
    if (!existingIds.has(id)) {
      created.push({
        id,
        title: `Solde faible sur la carte ${card.code}`,
        message: `Il reste ${formatCurrency(card.balance, db.settings.currency)} sur la carte de ${card.holderName}. Rechargez pour vos extras et achats catalogue.`,
        category: 'carte',
        severity: 'warning',
        createdAt: nowIso,
        read: false,
        targetMemberId: card.memberId,
        actionView: 'card',
      });
    }
  }

  return created.slice(0, 8);
}

export function getNotificationPermissionState(): NotificationPermission | 'unsupported' {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  return window.Notification.permission;
}

export async function requestBrowserNotificationPermission(): Promise<
  NotificationPermission | 'unsupported'
> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  try {
    return await window.Notification.requestPermission();
  } catch {
    return window.Notification.permission;
  }
}

export function sendBrowserNotification(title: string, body: string): boolean {
  if (
    typeof window === 'undefined' ||
    !('Notification' in window) ||
    window.Notification.permission !== 'granted'
  ) {
    return false;
  }
  try {
    new window.Notification(title, {
      body,
      icon: '/pwa-192x192.png',
    });
    return true;
  } catch {
    return false;
  }
}
