import type { AppNotification, PulseClubDatabase } from '../types/pulseclub';
import { formatCurrency } from './logic';
import { getMemberLifeState } from './psychology';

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

  // 1. Subscriptions expiring in <= 3 days (tone adapted to LifeState)
  for (const m of membersToScan) {
    const lifeState = getMemberLifeState(m.id);
    if (lifeState === 'dignity_pause') {
      const pauseId = `smart-pause-${m.id}`;
      if (!existingIds.has(pauseId)) {
        created.push({
          id: pauseId,
          title: `Pause Dignité active — prenez soin de vous`,
          message: `Aucune relance ni pression pendant votre pause, ${m.fullName.split(' ')[0]}. La porte reste grande ouverte dès que vous le souhaiterez.`,
          category: 'info',
          severity: 'normal',
          createdAt: nowIso,
          read: false,
          targetRoles: ['client'],
          targetMemberId: m.id,
          targetClubId: m.clubId,
          actionView: 'home',
        });
      }
      continue;
    }

    const daysLeft = daysBetweenIso(today, m.endDate);
    if (daysLeft >= 0 && daysLeft <= 3) {
      const id = `smart-exp-${m.id}-${m.endDate}`;
      if (!existingIds.has(id)) {
        const gentle = lifeState === 'busy' || lifeState === 'recovery';
        created.push({
          id,
          title: gentle
            ? `Échéance douce le ${m.endDate} — aucune urgence`
            : daysLeft === 0
            ? `Abonnement expirant aujourd’hui — ${m.fullName}`
            : `Rappel J-${daysLeft} : renouvellement bientôt dû`,
          message: gentle
            ? `Quand le moment sera calme pour vous, ${m.fullName.split(' ')[0]}, vous pourrez prolonger votre accès en un geste.`
            : `L’abonnement de ${m.fullName} arrive à échéance le ${m.endDate}. Pensez à renouveler pour conserver l’accès multi-clubs.`,
          category: 'abonnement',
          severity: gentle ? 'normal' : daysLeft <= 1 ? 'urgent' : 'warning',
          createdAt: nowIso,
          read: false,
          targetRoles: gentle ? ['client'] : ['client', 'club', 'admin'],
          targetMemberId: m.id,
          targetClubId: m.clubId,
          actionView: 'members',
        });
      }
    }

    // Gentle comeback bridge after 14+ days without check-in
    const presentDates = db.attendance
      .filter((a) => a.memberId === m.id && a.status === 'present')
      .map((a) => a.date)
      .sort();
    if (presentDates.length > 0) {
      const lastVisit = presentDates[presentDates.length - 1];
      const gap = daysBetweenIso(lastVisit, today);
      if (gap >= 14) {
        const comebackId = `smart-comeback-${m.id}-${lastVisit}`;
        if (!existingIds.has(comebackId)) {
          created.push({
            id: comebackId,
            title: `15 min suffisent pour reprendre en douceur`,
            message: `Pas besoin de rattraper le temps passé, ${m.fullName.split(' ')[0]}. Une séance calme de respiration ou mobilité est déjà une victoire.`,
            category: 'info',
            severity: 'normal',
            createdAt: nowIso,
            read: false,
            targetRoles: ['client'],
            targetMemberId: m.id,
            targetClubId: m.clubId,
            actionView: 'schedule',
          });
        }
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
        targetRoles: targetMemberId ? ['client'] : ['club', 'coach', 'admin'],
        targetMemberId,
        targetClubId: ev.clubId,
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
        targetRoles: ['admin', 'club', 'coach', 'client', 'extra', 'visiteur'],
        targetClubId: t.clubId,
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
        targetRoles: ['client'],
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
