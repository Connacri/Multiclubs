/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import {
  Activity,
  Bell,
  Building2,
  CalendarClock,
  CalendarDays,
  CreditCard,
  LayoutDashboard,
  Menu,
  Moon,
  Settings,
  Sun,
  Ticket,
  Users,
  X,
} from 'lucide-react';
import type {
  AdminView,
  AppNotification,
  AppRole,
  AppSettings,
  AttendanceStatus,
  ClientView,
  Club,
  Discipline,
  MembershipPlanType,
  PaymentMethod,
  PulseClubDatabase,
} from './types/pulseclub';
import { CLUB_IMAGES } from './data/seedData';
import {
  addDays,
  calculateCashChange,
  calculateExtraTotal,
  canRegisterForEvent,
  computeMemberStatus,
  countConsecutiveAbsences,
  detectScheduleConflicts,
  formatCurrency,
  generateCode,
  getPlanById,
  validatePrepaidDebit,
  validateTimeRange,
} from './utils/logic';
import {
  loadLocalDatabase,
  resetLocalDatabase,
  saveLocalDatabase,
} from './utils/localDb';
import {
  EASE_SMOOTH,
  OfflineBanner,
  SafeImage,
  ToastHost,
  type ToastMessage,
} from './components/shared/UiPrimitives';
import { DashboardView } from './components/admin/DashboardView';
import { MembersView, type NewMemberPayload } from './components/admin/MembersView';
import { ExtrasView, type NewExtraPayload } from './components/admin/ExtrasView';
import { ScheduleView, type NewEventPayload } from './components/admin/ScheduleView';
import { TrackingView } from './components/admin/TrackingView';
import { PaymentsView } from './components/admin/PaymentsView';
import { ClubsView } from './components/admin/ClubsView';
import {
  NotificationsView,
  SettingsView,
} from './components/admin/NotificationsSettingsViews';
import { ClientPortal } from './components/client/ClientPortal';
import {
  ScheduleOrganizerPanel,
  type SaveEventPayload,
} from './components/panels/ScheduleOrganizerPanel';

type WorkspaceView = AdminView | 'organizer';

const ADMIN_NAV: {
  id: WorkspaceView;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'dashboard', label: 'Tableau de bord', icon: LayoutDashboard },
  { id: 'organizer', label: 'Horaires & Coachs', icon: CalendarClock },
  { id: 'members', label: 'Adhérents', icon: Users },
  { id: 'extras', label: 'Extras & Séances', icon: Ticket },
  { id: 'schedule', label: 'Planning & Tournois', icon: CalendarDays },
  { id: 'tracking', label: 'Présences & Perf.', icon: Activity },
  { id: 'payments', label: 'Paiements & Cartes', icon: CreditCard },
  { id: 'clubs', label: 'Clubs & Salles', icon: Building2 },
  { id: 'notifications', label: 'Notifications', icon: Bell },
  { id: 'settings', label: 'Paramètres & Offline', icon: Settings },
];

const CLUB_NAV: {
  id: WorkspaceView;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'organizer', label: 'Horaires du club', icon: CalendarClock },
  { id: 'members', label: 'Adhérents', icon: Users },
  { id: 'extras', label: 'Extras & Séances', icon: Ticket },
  { id: 'tracking', label: 'Présences & Perf.', icon: Activity },
  { id: 'notifications', label: 'Notifications', icon: Bell },
];

const COACH_NAV: {
  id: WorkspaceView;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'organizer', label: 'Mes horaires', icon: CalendarClock },
  { id: 'tracking', label: 'Présences & Perf.', icon: Activity },
  { id: 'notifications', label: 'Notifications', icon: Bell },
];

export default function App() {
  const [db, setDb] = useState<PulseClubDatabase | null>(null);
  const [mode, setMode] = useState<AppRole>('admin');
  const [adminView, setAdminView] = useState<WorkspaceView>('dashboard');
  const [clientView, setClientView] = useState<ClientView>('home');
  const [selectedClubId, setSelectedClubId] = useState<string>('all');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showNewMemberModal, setShowNewMemberModal] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const pushToast = useCallback((text: string, tone: ToastMessage['tone'] = 'success') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { id, text, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  // Load IndexedDB / localStorage offline database
  useEffect(() => {
    let active = true;
    loadLocalDatabase().then((loaded) => {
      if (active) {
        setDb(loaded);
        if (loaded.settings.activeRole) {
          setMode(loaded.settings.activeRole);
          if (loaded.settings.activeRole === 'club' || loaded.settings.activeRole === 'coach') {
            setAdminView('organizer');
          }
        }
      }
    });
    return () => {
      active = false;
    };
  }, []);

  // Sync dark class onto <html>
  useEffect(() => {
    const isDark = Boolean(db?.settings.darkMode);
    document.documentElement.classList.toggle('dark', isDark);
  }, [db?.settings.darkMode]);

  // Persist every state change atomically to IndexedDB + localStorage mirror
  const updateDb = useCallback((updater: (prev: PulseClubDatabase) => PulseClubDatabase) => {
    setDb((prev) => {
      if (!prev) return prev;
      const next = updater(prev);
      void saveLocalDatabase(next);
      return next;
    });
  }, []);

  const handleAddMember = (payload: NewMemberPayload): { ok: boolean; error?: string } => {
    if (!db) return { ok: false, error: 'Base locale indisponible.' };
    const plan = getPlanById(db.plans, payload.planType);
    if (!plan) return { ok: false, error: 'Formule introuvable.' };

    const today = new Date().toISOString().slice(0, 10);
    const nowIso = new Date().toISOString();
    const endDate = addDays(today, plan.durationDays);
    const memberId = `m-${Date.now()}`;
    const memberCode = generateCode('ADH', 100 + db.members.length + 1);
    const receiptNumber = generateCode('REC', 850 + db.payments.length + 1);

    let cardId: string | undefined;
    let changeGiven: number | undefined;

    if (payload.paymentMethod === 'carte_prepayee') {
      const card = db.prepaidCards.find((c) => c.id === payload.prepaidCardId);
      const debit = validatePrepaidDebit(card, plan.price);
      if (!debit.ok || !card) {
        return { ok: false, error: debit.reason || 'Carte prépayée invalide.' };
      }
      cardId = card.id;
    } else {
      const cashCheck = calculateCashChange(plan.price, payload.cashReceived ?? plan.price);
      if (!cashCheck.ok) {
        return { ok: false, error: cashCheck.error || 'Espèces insuffisantes.' };
      }
      changeGiven = cashCheck.change;
    }

    updateDb((prev) => ({
      ...prev,
      members: [
        {
          id: memberId,
          memberCode,
          fullName: payload.fullName,
          email: payload.email,
          phone: payload.phone,
          emergencyContact: payload.emergencyContact,
          clubId: payload.clubId,
          disciplines: payload.disciplines,
          planType: payload.planType,
          startDate: today,
          endDate,
          status: computeMemberStatus(endDate, prev.settings.expiryAlertDays, false, today),
          prepaidCardId: cardId,
          performanceScore: 70,
          sessionsGoalPerWeek: payload.sessionsGoalPerWeek,
          notes: payload.notes,
          createdAt: today,
        },
        ...prev.members,
      ],
      prepaidCards: cardId
        ? prev.prepaidCards.map((c) =>
            c.id === cardId
              ? { ...c, balance: Math.round((c.balance - plan.price) * 100) / 100, lastUsedAt: nowIso }
              : c
          )
        : prev.prepaidCards,
      payments: [
        {
          id: `pay-${Date.now()}`,
          receiptNumber,
          clubId: payload.clubId,
          payerName: payload.fullName,
          memberId,
          category: 'abonnement',
          description: `${plan.label} (${plan.durationDays} jours)`,
          amount: plan.price,
          method: payload.paymentMethod,
          prepaidCardId: cardId,
          cashReceived: payload.cashReceived,
          changeGiven,
          date: nowIso,
          operator: 'Claire Moreau',
        },
        ...prev.payments,
      ],
      notifications: [
        {
          id: `nt-${Date.now()}`,
          title: `Nouvel adhérent · ${payload.fullName}`,
          message: `Forfait ${plan.label} activé (${formatCurrency(plan.price, prev.settings.currency)} · ${payload.paymentMethod === 'cash' ? 'espèces' : 'carte prépayée'}).`,
          category: 'abonnement',
          severity: 'normal',
          createdAt: nowIso,
          read: false,
          targetMemberId: memberId,
          actionView: 'members',
        },
        ...prev.notifications,
      ],
    }));

    pushToast(`${payload.fullName} enregistré(e) · Reçu ${receiptNumber}`);
    return { ok: true };
  };

  const handleRenewMember = (
    memberId: string,
    planType: MembershipPlanType,
    method: PaymentMethod,
    cardId?: string,
    cashReceived?: number
  ): { ok: boolean; error?: string } => {
    if (!db) return { ok: false, error: 'Base locale indisponible.' };
    const member = db.members.find((m) => m.id === memberId);
    const plan = getPlanById(db.plans, planType);
    if (!member || !plan) return { ok: false, error: 'Adhérent ou formule introuvable.' };

    const nowIso = new Date().toISOString();
    const today = nowIso.slice(0, 10);
    const baseDate = member.endDate > today ? member.endDate : today;
    const nextEnd = addDays(baseDate, plan.durationDays);
    const receiptNumber = generateCode('REC', 850 + db.payments.length + 1);

    let usedCardId: string | undefined;
    let changeGiven: number | undefined;
    if (method === 'carte_prepayee') {
      const card = db.prepaidCards.find((c) => c.id === cardId);
      const debit = validatePrepaidDebit(card, plan.price);
      if (!debit.ok || !card) return { ok: false, error: debit.reason };
      usedCardId = card.id;
    } else {
      const check = calculateCashChange(plan.price, cashReceived ?? plan.price);
      if (!check.ok) return { ok: false, error: check.error };
      changeGiven = check.change;
    }

    updateDb((prev) => ({
      ...prev,
      members: prev.members.map((m) =>
        m.id === memberId
          ? {
              ...m,
              planType,
              endDate: nextEnd,
              status: computeMemberStatus(nextEnd, prev.settings.expiryAlertDays, false, today),
            }
          : m
      ),
      prepaidCards: usedCardId
        ? prev.prepaidCards.map((c) =>
            c.id === usedCardId
              ? { ...c, balance: Math.round((c.balance - plan.price) * 100) / 100, lastUsedAt: nowIso }
              : c
          )
        : prev.prepaidCards,
      payments: [
        {
          id: `pay-${Date.now()}`,
          receiptNumber,
          clubId: member.clubId,
          payerName: member.fullName,
          memberId: member.id,
          category: 'abonnement',
          description: `Renouvellement ${plan.label}`,
          amount: plan.price,
          method,
          prepaidCardId: usedCardId,
          cashReceived,
          changeGiven,
          date: nowIso,
          operator: 'Claire Moreau',
        },
        ...prev.payments,
      ],
    }));

    pushToast(`Abonnement de ${member.fullName} renouvelé (${receiptNumber}).`);
    return { ok: true };
  };

  const handleToggleSuspend = (memberId: string) => {
    updateDb((prev) => ({
      ...prev,
      members: prev.members.map((m) => {
        if (m.id !== memberId) return m;
        const nextSuspended = m.status !== 'suspendu';
        return {
          ...m,
          status: computeMemberStatus(m.endDate, prev.settings.expiryAlertDays, nextSuspended),
        };
      }),
    }));
    pushToast('Statut d’adhésion mis à jour.', 'info');
  };

  const handleAddExtra = (payload: NewExtraPayload): { ok: boolean; error?: string } => {
    if (!db) return { ok: false, error: 'Base locale indisponible.' };
    const totalPrice = calculateExtraTotal(payload.unitPrice, payload.quantity);
    const nowIso = new Date().toISOString();
    let cardCode: string | undefined;

    if (payload.paymentMethod === 'carte_prepayee') {
      const card = db.prepaidCards.find((c) => c.id === payload.prepaidCardId);
      const debit = validatePrepaidDebit(card, totalPrice);
      if (!debit.ok || !card) return { ok: false, error: debit.reason };
      cardCode = card.code;
    }

    const unitLabel = payload.unit === 'heure' ? 'heure(s)' : 'séance(s)';
    const receiptNumber = generateCode('REC', 850 + db.payments.length + 1);

    updateDb((prev) => ({
      ...prev,
      extras: [
        {
          id: `ex-${Date.now()}`,
          guestName: payload.guestName,
          phone: payload.phone,
          clubId: payload.clubId,
          discipline: payload.discipline,
          unit: payload.unit,
          quantity: payload.quantity,
          usedQuantity: 0,
          unitPrice: payload.unitPrice,
          totalPrice,
          paymentMethod: payload.paymentMethod,
          prepaidCardCode: cardCode,
          purchasedAt: nowIso,
          status: 'actif',
          notes: payload.notes,
        },
        ...prev.extras,
      ],
      prepaidCards:
        payload.paymentMethod === 'carte_prepayee' && payload.prepaidCardId
          ? prev.prepaidCards.map((c) =>
              c.id === payload.prepaidCardId
                ? { ...c, balance: Math.round((c.balance - totalPrice) * 100) / 100, lastUsedAt: nowIso }
                : c
            )
          : prev.prepaidCards,
      payments: [
        {
          id: `pay-${Date.now()}`,
          receiptNumber,
          clubId: payload.clubId,
          payerName: payload.guestName,
          category: 'extra',
          description: `Extra ${payload.discipline} · ${payload.quantity} ${unitLabel}`,
          amount: totalPrice,
          method: payload.paymentMethod,
          prepaidCardId: payload.prepaidCardId,
          date: nowIso,
          operator: 'Claire Moreau',
        },
        ...prev.payments,
      ],
    }));

    pushToast(`Pass extra créé pour ${payload.guestName} (${formatCurrency(totalPrice, db.settings.currency)}).`);
    return { ok: true };
  };

  const handleConsumeExtra = (extraId: string) => {
    updateDb((prev) => ({
      ...prev,
      extras: prev.extras.map((ex) => {
        if (ex.id !== extraId) return ex;
        const used = Math.min(ex.quantity, ex.usedQuantity + 1);
        return { ...ex, usedQuantity: used, status: used >= ex.quantity ? 'consomme' : 'actif' };
      }),
    }));
    pushToast('1 unité décomptée du pass extra.');
  };

  const handleSaveEvent = (payload: SaveEventPayload): { ok: boolean; error?: string } => {
    if (!db) return { ok: false, error: 'Base locale indisponible.' };
    const timeCheck = validateTimeRange(payload.startTime, payload.endTime);
    if (!timeCheck.ok) {
      return { ok: false, error: timeCheck.error };
    }
    const conflicts = detectScheduleConflicts(db.events, {
      id: payload.id,
      clubId: payload.clubId,
      room: payload.room,
      coach: payload.coach,
      date: payload.date,
      startTime: payload.startTime,
      endTime: payload.endTime,
    });
    if (conflicts.length > 0) {
      return { ok: false, error: conflicts[0].message };
    }

    const nowIso = new Date().toISOString();
    if (payload.id) {
      updateDb((prev) => ({
        ...prev,
        events: prev.events.map((ev) =>
          ev.id === payload.id ? { ...ev, ...payload } : ev
        ),
        notifications: [
          {
            id: `nt-${Date.now()}`,
            title: `Horaire modifié · ${payload.title}`,
            message: `Nouveau créneau : ${payload.date} de ${payload.startTime} à ${payload.endTime} (${payload.room} · Coach ${payload.coach}).`,
            category: 'info',
            severity: 'normal',
            createdAt: nowIso,
            read: false,
            actionView: 'schedule',
          },
          ...prev.notifications,
        ],
      }));
      pushToast(`Créneau « ${payload.title} » déplacé sans conflit.`);
    } else {
      const { id: _unusedId, ...eventFields } = payload;
      updateDb((prev) => ({
        ...prev,
        events: [
          {
            ...eventFields,
            id: `ev-${Date.now()}`,
            registeredMemberIds: [],
            imageUrl: payload.kind === 'tournoi' ? CLUB_IMAGES.tournament : undefined,
          },
          ...prev.events,
        ],
        notifications:
          payload.kind === 'tournoi'
            ? [
                {
                  id: `nt-${Date.now()}`,
                  title: `Nouveau tournoi · ${payload.title}`,
                  message: `${payload.discipline} ouvert aux inscriptions (${payload.capacity} places).`,
                  category: 'tournoi',
                  severity: 'normal',
                  createdAt: nowIso,
                  read: false,
                  actionView: 'schedule',
                },
                ...prev.notifications,
              ]
            : prev.notifications,
      }));
      pushToast(`${payload.title} ajouté au calendrier.`);
    }
    return { ok: true };
  };

  const handleCreateEvent = (payload: NewEventPayload): { ok: boolean; error?: string } => {
    return handleSaveEvent(payload);
  };

  const handleDeleteEvent = (eventId: string) => {
    if (!db) return;
    const ev = db.events.find((e) => e.id === eventId);
    updateDb((prev) => ({
      ...prev,
      events: prev.events.filter((e) => e.id !== eventId),
      notifications: ev
        ? [
            {
              id: `nt-${Date.now()}`,
              title: `Créneau annulé · ${ev.title}`,
              message: `La séance du ${ev.date} (${ev.startTime}–${ev.endTime}) a été retirée du planning.`,
              category: 'info',
              severity: 'warning',
              createdAt: new Date().toISOString(),
              read: false,
              actionView: 'schedule',
            },
            ...prev.notifications,
          ]
        : prev.notifications,
    }));
    pushToast('Créneau supprimé du planning.', 'info');
  };

  const handleToggleRegister = (eventId: string, memberId: string) => {
    if (!db) return;
    const ev = db.events.find((e) => e.id === eventId);
    const member = db.members.find((m) => m.id === memberId);
    if (!ev || !member) return;

    const already = ev.registeredMemberIds.includes(memberId);
    if (!already) {
      const check = canRegisterForEvent(ev, memberId);
      if (!check.ok) {
        pushToast(check.reason || 'Inscription impossible.', 'error');
        return;
      }
    }

    updateDb((prev) => ({
      ...prev,
      events: prev.events.map((item) => {
        if (item.id !== eventId) return item;
        return {
          ...item,
          registeredMemberIds: already
            ? item.registeredMemberIds.filter((id) => id !== memberId)
            : [...item.registeredMemberIds, memberId],
        };
      }),
    }));

    pushToast(
      already
        ? `${member.fullName} désinscrit(e) de ${ev.title}.`
        : `${member.fullName} inscrit(e) à ${ev.title}.`,
      already ? 'info' : 'success'
    );
  };

  const handleMarkAttendance = (
    memberId: string,
    discipline: Discipline,
    status: AttendanceStatus
  ) => {
    if (!db) return;
    const member = db.members.find((m) => m.id === memberId);
    if (!member) return;
    const now = new Date();
    const newRecord = {
      id: `att-${Date.now()}`,
      memberId,
      clubId: member.clubId,
      discipline,
      date: now.toISOString().slice(0, 10),
      checkInTime: now.toTimeString().slice(0, 5),
      status,
    };

    const nextAttendance = [newRecord, ...db.attendance];
    const streak = countConsecutiveAbsences(nextAttendance, memberId);

    updateDb((prev) => ({
      ...prev,
      attendance: [newRecord, ...prev.attendance],
      notifications:
        status === 'absent' && streak >= 2
          ? [
              {
                id: `nt-${Date.now()}`,
                title: `Absences consécutives · ${member.fullName}`,
                message: `${streak} absences enregistrées à la suite en ${discipline}. Relance conseillée.`,
                category: 'absence',
                severity: 'warning',
                createdAt: now.toISOString(),
                read: false,
                targetMemberId: memberId,
                actionView: 'tracking',
              },
              ...prev.notifications,
            ]
          : prev.notifications,
    }));

    pushToast(
      `${member.fullName} marqué(e) ${status === 'present' ? 'présent(e)' : status === 'absent' ? 'absent(e)' : 'excusé(e)'}.`
    );
  };

  const handleAddPerformance = (payload: {
    memberId: string;
    discipline: Discipline;
    metricName: string;
    value: number;
    unit: string;
    score: number;
    coachName: string;
    comment?: string;
  }) => {
    const today = new Date().toISOString().slice(0, 10);
    updateDb((prev) => ({
      ...prev,
      performances: [
        ...prev.performances,
        {
          id: `pf-${Date.now()}`,
          ...payload,
          date: today,
        },
      ],
      members: prev.members.map((m) =>
        m.id === payload.memberId ? { ...m, performanceScore: payload.score } : m
      ),
    }));
    pushToast('Évaluation de performance enregistrée.');
  };

  const handleCreateCard = (
    holderName: string,
    memberId: string | undefined,
    initialBalance: number
  ) => {
    if (!db) return;
    const today = new Date().toISOString().slice(0, 10);
    const nowIso = new Date().toISOString();
    const cardId = `card-${Date.now()}`;
    const code = generateCode('PC', 1400 + db.prepaidCards.length + 1);
    const receiptNumber = generateCode('REC', 850 + db.payments.length + 1);

    updateDb((prev) => ({
      ...prev,
      prepaidCards: [
        {
          id: cardId,
          code,
          holderName,
          memberId,
          balance: initialBalance,
          totalRecharged: initialBalance,
          status: 'active',
          issuedAt: today,
          expiresAt: addDays(today, 365),
        },
        ...prev.prepaidCards,
      ],
      members: memberId
        ? prev.members.map((m) => (m.id === memberId ? { ...m, prepaidCardId: cardId } : m))
        : prev.members,
      payments:
        initialBalance > 0
          ? [
              {
                id: `pay-${Date.now()}`,
                receiptNumber,
                clubId: prev.clubs[0]?.id || 'club-centre',
                payerName: holderName,
                memberId,
                category: 'recharge_carte',
                description: `Émission carte ${code}`,
                amount: initialBalance,
                method: 'cash',
                prepaidCardId: cardId,
                date: nowIso,
                operator: 'Claire Moreau',
              },
              ...prev.payments,
            ]
          : prev.payments,
    }));

    pushToast(`Carte prépayée ${code} créée.`);
  };

  const handleRechargeCard = (cardId: string, amount: number) => {
    if (!db) return;
    const card = db.prepaidCards.find((c) => c.id === cardId);
    if (!card) return;
    const nowIso = new Date().toISOString();
    const receiptNumber = generateCode('REC', 850 + db.payments.length + 1);

    updateDb((prev) => ({
      ...prev,
      prepaidCards: prev.prepaidCards.map((c) =>
        c.id === cardId
          ? {
              ...c,
              balance: Math.round((c.balance + amount) * 100) / 100,
              totalRecharged: Math.round((c.totalRecharged + amount) * 100) / 100,
              lastUsedAt: nowIso,
            }
          : c
      ),
      payments: [
        {
          id: `pay-${Date.now()}`,
          receiptNumber,
          clubId: prev.clubs[0]?.id || 'club-centre',
          payerName: card.holderName,
          memberId: card.memberId,
          category: 'recharge_carte',
          description: `Recharge ${card.code}`,
          amount,
          method: 'cash',
          prepaidCardId: card.id,
          date: nowIso,
          operator: 'Claire Moreau',
        },
        ...prev.payments,
      ],
    }));

    pushToast(`Carte ${card.code} créditée de ${formatCurrency(amount, db.settings.currency)}.`);
  };

  const handleToggleCardStatus = (cardId: string) => {
    updateDb((prev) => ({
      ...prev,
      prepaidCards: prev.prepaidCards.map((c) =>
        c.id === cardId ? { ...c, status: c.status === 'active' ? 'bloquee' : 'active' } : c
      ),
    }));
    pushToast('Statut de la carte prépayée mis à jour.', 'info');
  };

  const handleAddClub = (clubData: Omit<Club, 'id' | 'rating'>) => {
    updateDb((prev) => ({
      ...prev,
      clubs: [
        ...prev.clubs,
        {
          ...clubData,
          id: `club-${Date.now()}`,
          rating: 4.9,
        },
      ],
    }));
    pushToast(`Club ${clubData.name} ajouté au réseau.`);
  };

  const handleSendAnnouncement = (
    title: string,
    message: string,
    category: AppNotification['category']
  ) => {
    updateDb((prev) => ({
      ...prev,
      notifications: [
        {
          id: `nt-${Date.now()}`,
          title,
          message,
          category,
          severity: 'normal',
          createdAt: new Date().toISOString(),
          read: false,
        },
        ...prev.notifications,
      ],
    }));
    pushToast('Annonce publiée aux adhérents.');
  };

  const handleUpdateSettings = (patch: Partial<AppSettings>) => {
    updateDb((prev) => ({ ...prev, settings: { ...prev.settings, ...patch } }));
  };

  const handleReset = async () => {
    const fresh = await resetLocalDatabase();
    setDb(fresh);
    pushToast('Données de démonstration restaurées.', 'info');
  };

  if (!db) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F6F7F9] dark:bg-[#0B1120]">
        <div className="text-center space-y-2">
          <div className="h-8 w-8 mx-auto rounded-full border-2 border-teal-600 border-t-transparent animate-spin" />
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Chargement de la base locale PulseClub…
          </p>
        </div>
      </div>
    );
  }

  const unreadCount = db.notifications.filter((n) => !n.read).length;
  const activeNav = mode === 'club' ? CLUB_NAV : mode === 'coach' ? COACH_NAV : ADMIN_NAV;
  const roleLabel =
    mode === 'admin'
      ? 'Administration'
      : mode === 'club'
      ? 'Panel Club'
      : mode === 'coach'
      ? 'Panel Coach'
      : 'Espace Client';

  const handleRoleSwitch = (nextRole: AppRole) => {
    setMode(nextRole);
    handleUpdateSettings({ activeRole: nextRole });
    if (nextRole === 'club' || nextRole === 'coach') {
      setAdminView('organizer');
    } else if (nextRole === 'admin') {
      setAdminView('dashboard');
    } else {
      setClientView('home');
    }
    setMobileMenuOpen(false);
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen flex bg-[#F6F7F9] text-slate-900 dark:bg-[#0B1120] dark:text-slate-100 transition-colors">
        {/* Desktop Sidebar for Admin / Club / Coach */}
        {mode !== 'client' && (
          <aside className="hidden lg:flex lg:w-64 lg:shrink-0 lg:flex-col border-r border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 sticky top-0 h-screen">
            <div className="flex items-center gap-2.5 px-5 h-16 border-b border-slate-100 dark:border-slate-800 shrink-0">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-900 text-teal-400 dark:bg-teal-600 dark:text-white">
                <Activity className="h-4 w-4" />
              </div>
              <span className="font-display text-lg font-bold tracking-tight whitespace-nowrap">
                {db.settings.organizationName}
              </span>
            </div>

            <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1" aria-label="Navigation principale">
              {activeNav.map((item) => {
                const Icon = item.icon;
                const active = adminView === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setAdminView(item.id)}
                    className={`relative w-full flex items-center justify-between gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors cursor-pointer ${
                      active
                        ? 'text-teal-800 dark:text-teal-200'
                        : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/60 dark:hover:text-slate-100'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="admin-sidebar-active"
                        transition={{ duration: 0.22, ease: EASE_SMOOTH }}
                        className="absolute inset-0 rounded-xl bg-teal-50 dark:bg-teal-950/55"
                      />
                    )}
                    <span className="relative z-10 flex items-center gap-2.5 truncate">
                      <Icon className={`h-4 w-4 shrink-0 ${active ? 'text-teal-600 dark:text-teal-400' : ''}`} />
                      <span className="truncate">{item.label}</span>
                    </span>
                    {item.id === 'notifications' && unreadCount > 0 && (
                      <span className="relative z-10 font-mono text-xs tabular-nums font-semibold text-teal-700 dark:text-teal-300">
                        {unreadCount}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>

            <div className="p-4 border-t border-slate-100 dark:border-slate-800 flex items-center gap-3 shrink-0">
              <SafeImage
                src={CLUB_IMAGES.coachAvatar}
                alt="Claire Moreau"
                className="h-9 w-9 rounded-full object-cover shrink-0"
              />
              <div className="min-w-0">
                <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                  {mode === 'coach'
                    ? (db.coaches || []).find((c) => c.id === db.settings.activeCoachId)?.name || 'Coach'
                    : mode === 'club'
                    ? db.clubs.find((c) => c.id === db.settings.activeClubManagerId)?.managerName || 'Responsable Club'
                    : 'Claire Moreau'}
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                  {mode === 'coach'
                    ? 'Rôle : Coach'
                    : mode === 'club'
                    ? db.clubs.find((c) => c.id === db.settings.activeClubManagerId)?.name || 'Club'
                    : 'Rôle : Administrateur'}
                </p>
              </div>
            </div>
          </aside>
        )}

        {/* Mobile Drawer */}
        <AnimatePresence>
          {mode !== 'client' && mobileMenuOpen && (
            <div className="fixed inset-0 z-50 lg:hidden flex">
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setMobileMenuOpen(false)}
                className="fixed inset-0 bg-slate-950/50 backdrop-blur-sm"
              />
              <motion.aside
                initial={{ x: '-100%' }}
                animate={{ x: 0 }}
                exit={{ x: '-100%' }}
                transition={{ duration: 0.25, ease: EASE_SMOOTH }}
                className="relative z-10 w-72 max-w-[85vw] bg-white dark:bg-slate-900 h-full flex flex-col border-r border-slate-200 dark:border-slate-800"
              >
                <div className="flex items-center justify-between px-5 h-16 border-b border-slate-100 dark:border-slate-800">
                  <span className="font-display text-lg font-bold">{db.settings.organizationName}</span>
                  <button
                    type="button"
                    onClick={() => setMobileMenuOpen(false)}
                    aria-label="Fermer le menu"
                    className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>
                <nav className="flex-1 overflow-y-auto p-3 space-y-1">
                  {activeNav.map((item) => {
                    const Icon = item.icon;
                    const active = adminView === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          setAdminView(item.id);
                          setMobileMenuOpen(false);
                        }}
                        className={`w-full flex items-center justify-between rounded-xl px-3.5 py-3 text-sm font-medium ${
                          active
                            ? 'bg-teal-50 text-teal-800 dark:bg-teal-950/50 dark:text-teal-200'
                            : 'text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        <span className="flex items-center gap-3">
                          <Icon className="h-4 w-4" />
                          {item.label}
                        </span>
                        {item.id === 'notifications' && unreadCount > 0 && (
                          <span className="font-mono text-xs text-teal-600">{unreadCount}</span>
                        )}
                      </button>
                    );
                  })}
                </nav>
              </motion.aside>
            </div>
          )}
        </AnimatePresence>

        {/* Main Column */}
        <div className="flex-1 flex flex-col min-w-0">
          {/* Clean Top Bar (Single Row) */}
          <header className="sticky top-0 z-30 h-16 border-b border-slate-200 bg-white/90 backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/90 px-4 sm:px-6 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              {mode !== 'client' && (
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(true)}
                  aria-label="Ouvrir le menu"
                  className="lg:hidden flex h-10 w-10 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 shrink-0"
                >
                  <Menu className="h-5 w-5" />
                </button>
              )}
              {mode === 'client' ? (
                <div className="flex items-center gap-2 shrink-0">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-900 text-teal-400 dark:bg-teal-600 dark:text-white">
                    <Activity className="h-4 w-4" />
                  </div>
                  <span className="font-display text-lg font-bold tracking-tight whitespace-nowrap">
                    {db.settings.organizationName}
                  </span>
                </div>
              ) : (
                <span className="text-sm font-medium text-slate-500 dark:text-slate-400 truncate">
                  {roleLabel} / {activeNav.find((n) => n.id === adminView)?.label || ''}
                </span>
              )}
            </div>

            <div className="flex items-center gap-2 sm:gap-3 shrink-0">
              <button
                type="button"
                onClick={() => handleUpdateSettings({ darkMode: !db.settings.darkMode })}
                aria-label={db.settings.darkMode ? 'Activer le thème clair' : 'Activer le thème sombre'}
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
              >
                {db.settings.darkMode ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4" />}
              </button>

              <select
                value={mode}
                onChange={(e) => handleRoleSwitch(e.target.value as AppRole)}
                aria-label="Choisir le rôle utilisateur"
                className="rounded-lg bg-slate-900 px-3 py-2 text-xs font-medium text-white hover:bg-slate-800 dark:bg-teal-600 dark:hover:bg-teal-700 transition-colors cursor-pointer focus:outline-none shrink-0"
              >
                <option value="admin" className="bg-white text-slate-900">Rôle : Administrateur</option>
                <option value="club" className="bg-white text-slate-900">Rôle : Club</option>
                <option value="coach" className="bg-white text-slate-900">Rôle : Coach</option>
                <option value="client" className="bg-white text-slate-900">Rôle : Client</option>
              </select>
            </div>
          </header>

          {/* Main Content Viewport */}
          <main className="flex-1 w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6">
            <AnimatePresence mode="wait">
              {mode !== 'client' ? (
                <motion.div
                  key={`${mode}-${adminView}`}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.2, ease: EASE_SMOOTH }}
                >
                  {adminView === 'organizer' && (
                    <ScheduleOrganizerPanel
                      db={db}
                      scopeRole={mode}
                      scopedClubId={db.settings.activeClubManagerId || db.clubs[0]?.id}
                      scopedCoachId={db.settings.activeCoachId || db.coaches?.[0]?.id}
                      onChangeScopedClub={(clubId) => handleUpdateSettings({ activeClubManagerId: clubId })}
                      onChangeScopedCoach={(coachId) => handleUpdateSettings({ activeCoachId: coachId })}
                      onSaveEvent={handleSaveEvent}
                      onDeleteEvent={handleDeleteEvent}
                    />
                  )}
                  {adminView === 'dashboard' && mode === 'admin' && (
                    <DashboardView
                      db={db}
                      selectedClubId={selectedClubId}
                      onSelectClub={setSelectedClubId}
                      onNavigate={setAdminView}
                      onOpenNewMember={() => {
                        setAdminView('members');
                        setShowNewMemberModal(true);
                      }}
                    />
                  )}
                  {adminView === 'members' && (
                    <MembersView
                      db={db}
                      onAddMember={handleAddMember}
                      onRenewMember={handleRenewMember}
                      onToggleSuspend={handleToggleSuspend}
                      showNewModal={showNewMemberModal}
                      setShowNewModal={setShowNewMemberModal}
                    />
                  )}
                  {adminView === 'extras' && (
                    <ExtrasView
                      db={db}
                      onAddExtra={handleAddExtra}
                      onConsumeExtra={handleConsumeExtra}
                    />
                  )}
                  {adminView === 'schedule' && (
                    <ScheduleView
                      db={db}
                      onCreateEvent={handleCreateEvent}
                      onToggleRegister={handleToggleRegister}
                    />
                  )}
                  {adminView === 'tracking' && (
                    <TrackingView
                      db={db}
                      onMarkAttendance={handleMarkAttendance}
                      onAddPerformance={handleAddPerformance}
                    />
                  )}
                  {adminView === 'payments' && (
                    <PaymentsView
                      db={db}
                      onCreateCard={handleCreateCard}
                      onRechargeCard={handleRechargeCard}
                      onToggleCardStatus={handleToggleCardStatus}
                    />
                  )}
                  {adminView === 'clubs' && (
                    <ClubsView db={db} onAddClub={handleAddClub} />
                  )}
                  {adminView === 'notifications' && (
                    <NotificationsView
                      notifications={db.notifications}
                      onMarkAllRead={() =>
                        updateDb((prev) => ({
                          ...prev,
                          notifications: prev.notifications.map((n) => ({ ...n, read: true })),
                        }))
                      }
                      onMarkRead={(id) =>
                        updateDb((prev) => ({
                          ...prev,
                          notifications: prev.notifications.map((n) =>
                            n.id === id ? { ...n, read: true } : n
                          ),
                        }))
                      }
                      onSendAnnouncement={handleSendAnnouncement}
                    />
                  )}
                  {adminView === 'settings' && (
                    <SettingsView
                      db={db}
                      onUpdateSettings={handleUpdateSettings}
                      onImportDatabase={(next) => {
                        setDb(next);
                        void saveLocalDatabase(next);
                      }}
                      onResetDatabase={handleReset}
                      onNotify={pushToast}
                    />
                  )}
                </motion.div>
              ) : (
                <motion.div
                  key="client-portal"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.2, ease: EASE_SMOOTH }}
                >
                  <ClientPortal
                    db={db}
                    activeView={clientView}
                    onChangeView={setClientView}
                    onChangeClientMember={(memberId) =>
                      handleUpdateSettings({ activeClientMemberId: memberId })
                    }
                    onToggleRegister={handleToggleRegister}
                    onRechargeSelf={handleRechargeCard}
                    onMarkAllNotificationsRead={() =>
                      updateDb((prev) => ({
                        ...prev,
                        notifications: prev.notifications.map((n) => ({ ...n, read: true })),
                      }))
                    }
                  />
                </motion.div>
              )}
            </AnimatePresence>
          </main>
        </div>

        <OfflineBanner />
        <ToastHost
          toasts={toasts}
          onDismiss={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))}
        />
      </div>
    </MotionConfig>
  );
}
