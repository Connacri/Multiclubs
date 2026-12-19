import type {
  AdminView,
  AppRole,
  ClientView,
  Member,
  PulseClubDatabase,
} from '../types/pulseclub';
import { computeClubOccupancy } from './clubInsights';
import { formatDateShort } from './logic';

export interface QuietSlotRecommendation {
  clubId: string;
  clubName: string;
  hourLabel: string;
  percent: number;
  discipline?: string;
}

export interface OperationalAlert {
  id: string;
  tone: 'amber' | 'rose' | 'sky';
  label: string;
  detail: string;
  adminTarget?: AdminView;
  clientTarget?: ClientView;
}

export interface OnboardingStep {
  id: string;
  label: string;
  description: string;
  done: boolean;
  actionLabel: string;
  adminTarget?: AdminView;
  clientTarget?: ClientView;
  triggerQr?: boolean;
}

export function getBestQuietSlotRecommendation(
  db: PulseClubDatabase,
  member?: Member
): QuietSlotRecommendation | null {
  if (!db.clubs.length) return null;

  const preferredDisciplines = new Set(member?.disciplines || []);
  const matchingClubs = db.clubs.filter(
    (c) =>
      preferredDisciplines.size === 0 ||
      c.disciplines.some((d) => preferredDisciplines.has(d))
  );
  const candidates = matchingClubs.length ? matchingClubs : db.clubs;

  let best: QuietSlotRecommendation | null = null;
  for (const club of candidates) {
    const occ = computeClubOccupancy(db, club.id);
    const quietestBar = occ.hourlyBars.reduce(
      (min, b) => (b.percent < min.percent ? b : min),
      occ.hourlyBars[0]
    );
    if (quietestBar && (!best || quietestBar.percent < best.percent)) {
      best = {
        clubId: club.id,
        clubName: club.name,
        hourLabel: quietestBar.hour,
        percent: quietestBar.percent,
        discipline: member?.disciplines[0] || club.disciplines[0],
      };
    }
  }
  return best;
}

export function computeOperationalAlerts(db: PulseClubDatabase): OperationalAlert[] {
  const alerts: OperationalAlert[] = [];

  const lowStockItems = (db.catalog || []).filter(
    (item) => typeof item.stock === 'number' && item.stock > 0 && item.stock <= 3
  );
  if (lowStockItems.length > 0) {
    alerts.push({
      id: 'alert-low-stock',
      tone: 'amber',
      label: `${lowStockItems.length} stock${lowStockItems.length > 1 ? 's' : ''} catalogue faible${lowStockItems.length > 1 ? 's' : ''}`,
      detail: lowStockItems.map((i) => `${i.title} (${i.stock})`).slice(0, 2).join(', '),
      adminTarget: 'catalog',
      clientTarget: 'catalog',
    });
  }

  const lowBalanceCards = db.prepaidCards.filter(
    (c) => c.status === 'active' && c.balance < 1000
  );
  if (lowBalanceCards.length > 0) {
    alerts.push({
      id: 'alert-low-balance',
      tone: 'amber',
      label: `${lowBalanceCards.length} carte${lowBalanceCards.length > 1 ? 's' : ''} < 1 000 ${db.settings.currency}`,
      detail: `Solde bas détecté sur ${lowBalanceCards[0].code}`,
      adminTarget: 'payments',
      clientTarget: 'card',
    });
  }

  const almostFullEvents = db.events.filter((ev) => {
    if (ev.capacity <= 0) return false;
    const ratio = ev.registeredMemberIds.length / ev.capacity;
    return ratio >= 0.85 && ev.registeredMemberIds.length < ev.capacity;
  });
  if (almostFullEvents.length > 0) {
    alerts.push({
      id: 'alert-almost-full',
      tone: 'sky',
      label: `${almostFullEvents.length} créneau${almostFullEvents.length > 1 ? 'x' : ''} presque complet${almostFullEvents.length > 1 ? 's' : ''}`,
      detail: almostFullEvents[0].title,
      adminTarget: 'schedule',
      clientTarget: 'schedule',
    });
  }

  const pendingCash = (db.catalogOrders || []).filter((o) => o.status === 'en_attente_cash');
  if (pendingCash.length > 0) {
    alerts.push({
      id: 'alert-pending-cash',
      tone: 'rose',
      label: `${pendingCash.length} commande${pendingCash.length > 1 ? 's' : ''} cash à encaisser`,
      detail: `Réf. ${pendingCash[0].receiptNumber}`,
      adminTarget: 'catalog',
      clientTarget: 'catalog',
    });
  }

  const expiringMembers = db.members.filter((m) => m.status === 'expire_bientot');
  if (expiringMembers.length > 0) {
    alerts.push({
      id: 'alert-expiring',
      tone: 'rose',
      label: `${expiringMembers.length} abonnement${expiringMembers.length > 1 ? 's expirent' : ' expire'} bientôt`,
      detail: expiringMembers.map((m) => m.fullName.split(' ')[0]).slice(0, 3).join(', '),
      adminTarget: 'members',
      clientTarget: 'card',
    });
  }

  return alerts;
}

export function computeOnboardingChecklist(
  db: PulseClubDatabase,
  role: AppRole,
  member?: Member
): OnboardingStep[] {
  if (role === 'client') {
    const hasBooking = Boolean(
      member && db.events.some((ev) => ev.registeredMemberIds.includes(member.id))
    );
    const hasTraining = Boolean(
      member && (db.trainingPlans || []).some((tp) => tp.memberId === member.id)
    );
    const hasNotifAck = db.notifications.some((n) => n.read);
    return [
      {
        id: 'ob-club',
        label: 'Repérer mon club le plus proche',
        description: 'Consultez la carte, les horaires live et l’affluence.',
        done: Boolean(member?.clubId),
        actionLabel: 'Ouvrir la carte',
        clientTarget: 'clubs_map',
      },
      {
        id: 'ob-qr',
        label: 'Afficher mon Pass QR tourniquet',
        description: 'Testez l’ouverture plein écran pour l’entrée rapide.',
        done: false,
        actionLabel: 'Voir le Pass QR',
        triggerQr: true,
      },
      {
        id: 'ob-book',
        label: 'Réserver ma première séance',
        description: 'Choisissez un créneau ou rejoignez une liste d’attente.',
        done: hasBooking,
        actionLabel: 'Voir le planning',
        clientTarget: 'schedule',
      },
      {
        id: 'ob-train',
        label: 'Planifier un exercice ou PR',
        description: 'Lancez votre carnet d’entraînement partagé coach.',
        done: hasTraining || hasNotifAck,
        actionLabel: 'Mon carnet',
        clientTarget: 'training',
      },
    ];
  }

  const hasClosedToday = (db.dailyClosings || []).some(
    (c) => c.date === new Date().toISOString().slice(0, 10)
  );
  const hasCatalog = (db.catalog || []).length > 0;
  const hasClubGeo = db.clubs.some((c) => typeof c.lat === 'number' && typeof c.lng === 'number');

  return [
    {
      id: 'ob-geo',
      label: 'Vérifier les clubs sur la carte',
      description: 'Assurez-vous que chaque salle dispose d’un point GPS précis.',
      done: hasClubGeo,
      actionLabel: 'Carte clubs',
      adminTarget: 'map_discovery',
    },
    {
      id: 'ob-kiosk',
      label: 'Tester le mode Kiosque tablette',
      description: 'Validez un badgeage QR ou caméra à l’accueil.',
      done: db.attendance.some((a) => a.note?.toLowerCase().includes('kiosque')),
      actionLabel: 'Mode Kiosque',
      adminTarget: 'kiosk',
    },
    {
      id: 'ob-cat',
      label: 'Publier une offre catalogue',
      description: 'Packs séances, coaching ou location d’équipement.',
      done: hasCatalog,
      actionLabel: 'Catalogue',
      adminTarget: 'catalog',
    },
    {
      id: 'ob-cash',
      label: 'Clôturer la caisse du jour',
      description: 'Exportez le CSV et archivez le Z de caisse.',
      done: hasClosedToday,
      actionLabel: 'Caisse & Z',
      adminTarget: 'cash_register',
    },
  ];
}

export function buildRenewalMessage(
  member: Member,
  clubName: string,
  kind: 'expiring' | 'absence'
): string {
  const firstName = member.fullName.split(' ')[0] || member.fullName;
  if (kind === 'absence') {
    return `Bonjour ${firstName}, toute l'équipe de ${clubName} espère que vous allez bien ! Nous avons remarqué votre absence récente. Passez quand vous voulez profiter des heures creuses ou réservez votre prochain créneau depuis votre espace PulseClub.`;
  }
  return `Bonjour ${firstName}, votre abonnement à ${clubName} arrive à échéance le ${formatDateShort(
    member.endDate
  )}. Pour éviter toute interruption d'accès à votre Pass QR, passez à l'accueil ou répondez à ce message afin que nous prolongions votre formule (+30 jours). À très vite !`;
}
