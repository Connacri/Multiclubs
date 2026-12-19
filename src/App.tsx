/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import {
  Activity,
  Award,
  Bell,
  Building2,
  CalendarClock,
  CalendarDays,
  Cloud,
  CloudSun,
  Compass,
  CreditCard,
  Flag,
  LayoutDashboard,
  Lock,
  LogIn,
  LogOut,
  Megaphone,
  Menu,
  MessageSquarePlus,
  Moon,
  Printer,
  Settings,
  ShieldCheck,
  Sun,
  Ticket,
  Trophy,
  Users,
  UsersRound,
  X,
} from 'lucide-react';
import type {
  AdCampaign,
  AdStatus,
  AdminView,
  AppNotification,
  AppRole,
  AppSettings,
  AttendanceStatus,
  ClientView,
  Club,
  Discipline,
  EnrollmentApplication,
  FeedbackItem,
  Holiday,
  InterestGroup,
  MembershipPlanType,
  PaymentMethod,
  PulseClubDatabase,
  SeasonEventTheme,
  Tournament,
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
  Modal,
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
import { APIProvider } from '@vis.gl/react-google-maps';
import { ClubsView, type PrefillClubCoords } from './components/admin/ClubsView';
import { AdminPlacesDiscoveryView } from './components/admin/AdminPlacesDiscoveryView';
import {
  NotificationsView,
  SettingsView,
} from './components/admin/NotificationsSettingsViews';
import { ClientPortal } from './components/client/ClientPortal';
import {
  ScheduleOrganizerPanel,
  type SaveEventPayload,
} from './components/panels/ScheduleOrganizerPanel';
import { TournamentsView } from './components/admin/TournamentsView';
import { GhibliBackdrop } from './components/shared/GhibliBackdrop';
import { Companion3D } from './components/shared/Companion3D';
import { HolidaysView } from './components/admin/HolidaysView';
import { MobileDock } from './components/shared/MobileDock';
import { FeedbackView } from './components/shared/FeedbackView';
import { GroupsView } from './components/shared/GroupsView';
import { EnrollmentView } from './components/shared/EnrollmentView';
import { BadgesView } from './components/shared/BadgesView';
import { AdsView, type CreateAdPayload, type UpdateAdPayload } from './components/shared/AdsView';
import { AdDetailPage } from './components/shared/AdDetailPage';
import { PrintableListsView } from './components/admin/PrintableListsView';
import { PRIVACY_CLAUSES, buildDefaultEnrollments } from './data/privacyClauses';
import { buildDefaultAds } from './data/adsConfig';
import { getClubLogo, getCoachAvatar } from './utils/seasons';
import { recordMatchResult } from './utils/tournaments';
import { useFirebase } from './contexts/FirebaseContext';
import { isQuotaExceededError } from './lib/firebase';
import {
  deleteClubFromCloud,
  saveAdToCloud,
  saveClubToCloud,
  saveEnrollmentMetadataToCloud,
  saveFeedbackToCloud,
  saveGroupToCloud,
  seedClubsCatalogOnce,
} from './lib/firestoreSync';

type WorkspaceView = AdminView | 'organizer';

const ADMIN_NAV: {
  id: WorkspaceView;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'dashboard', label: 'Tableau de bord', icon: LayoutDashboard },
  { id: 'organizer', label: 'Horaires & Coachs', icon: CalendarClock },
  { id: 'enrollments', label: 'Inscriptions & Assur.', icon: ShieldCheck },
  { id: 'groups', label: 'Groupes & Cercles', icon: UsersRound },
  { id: 'badges', label: 'Badges & Niveaux', icon: Award },
  { id: 'tournaments', label: 'Tournois & Brackets', icon: Trophy },
  { id: 'members', label: 'Adhérents', icon: Users },
  { id: 'prints', label: 'Listes imprimables', icon: Printer },
  { id: 'extras', label: 'Extras & Séances', icon: Ticket },
  { id: 'ads', label: 'Publicités & Ads', icon: Megaphone },
  { id: 'schedule', label: 'Planning & Tournois', icon: CalendarDays },
  { id: 'tracking', label: 'Présences & Perf.', icon: Activity },
  { id: 'payments', label: 'Paiements & Cartes', icon: CreditCard },
  { id: 'clubs', label: 'Clubs & Salles', icon: Building2 },
  { id: 'map_discovery', label: 'Découverte Carte', icon: Compass },
  { id: 'holidays', label: 'Jours fériés DZ', icon: Flag },
  { id: 'feedback', label: 'Feedbacks & Avis', icon: MessageSquarePlus },
  { id: 'notifications', label: 'Notifications', icon: Bell },
  { id: 'settings', label: 'Paramètres & Offline', icon: Settings },
];

const CLUB_NAV: {
  id: WorkspaceView;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'organizer', label: 'Horaires du club', icon: CalendarClock },
  { id: 'enrollments', label: 'Inscriptions & Assur.', icon: ShieldCheck },
  { id: 'groups', label: 'Groupes & Cercles', icon: UsersRound },
  { id: 'badges', label: 'Badges & Niveaux', icon: Award },
  { id: 'ads', label: 'Publicités & Ads', icon: Megaphone },
  { id: 'prints', label: 'Listes imprimables', icon: Printer },
  { id: 'tournaments', label: 'Tournois & Brackets', icon: Trophy },
  { id: 'holidays', label: 'Jours fériés DZ', icon: Flag },
  { id: 'members', label: 'Adhérents', icon: Users },
  { id: 'extras', label: 'Extras & Séances', icon: Ticket },
  { id: 'tracking', label: 'Présences & Perf.', icon: Activity },
  { id: 'clubs', label: 'Mon club & Carte', icon: Building2 },
  { id: 'feedback', label: 'Feedbacks & Avis', icon: MessageSquarePlus },
  { id: 'notifications', label: 'Notifications', icon: Bell },
];

const COACH_NAV: {
  id: WorkspaceView;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'organizer', label: 'Mes horaires', icon: CalendarClock },
  { id: 'groups', label: 'Groupes & Cercles', icon: UsersRound },
  { id: 'badges', label: 'Badges & Niveaux', icon: Award },
  { id: 'ads', label: 'Publicités & Ads', icon: Megaphone },
  { id: 'prints', label: 'Listes imprimables', icon: Printer },
  { id: 'tournaments', label: 'Tournois & Brackets', icon: Trophy },
  { id: 'holidays', label: 'Jours fériés DZ', icon: Flag },
  { id: 'tracking', label: 'Présences & Perf.', icon: Activity },
  { id: 'feedback', label: 'Feedbacks & Avis', icon: MessageSquarePlus },
  { id: 'notifications', label: 'Notifications', icon: Bell },
];

const EXTRA_NAV: {
  id: WorkspaceView;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'ads', label: 'Publicités & Ads', icon: Megaphone },
  { id: 'extras', label: 'Extras & Séances', icon: Ticket },
  { id: 'schedule', label: 'Planning & Places', icon: CalendarDays },
  { id: 'groups', label: 'Groupes & Cercles', icon: UsersRound },
  { id: 'tournaments', label: 'Tournois', icon: Trophy },
  { id: 'badges', label: 'Badges & Niveaux', icon: Award },
  { id: 'feedback', label: 'Feedbacks & Avis', icon: MessageSquarePlus },
  { id: 'notifications', label: 'Notifications', icon: Bell },
];

export default function App() {
  const { user, isAdmin, signingIn, authError, signInWithGoogle, signOutUser } = useFirebase();
  const [accountModalOpen, setAccountModalOpen] = useState(false);
  const [syncingSeed, setSyncingSeed] = useState(false);
  const [db, setDb] = useState<PulseClubDatabase | null>(null);
  const [mode, setMode] = useState<AppRole>('admin');
  const [adminView, setAdminView] = useState<WorkspaceView>('dashboard');
  const [clientView, setClientView] = useState<ClientView>('home');
  const [selectedClubId, setSelectedClubId] = useState<string>('all');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showNewMemberModal, setShowNewMemberModal] = useState(false);
  const [privacyModalOpen, setPrivacyModalOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [celebrationTrigger, setCelebrationTrigger] = useState(0);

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
        const hydrated: PulseClubDatabase = {
          ...loaded,
          enrollments:
            loaded.enrollments && loaded.enrollments.length > 0
              ? loaded.enrollments
              : buildDefaultEnrollments(loaded.members),
          ads:
            loaded.ads && loaded.ads.length > 0
              ? loaded.ads
              : buildDefaultAds(),
        };
        setDb(hydrated);
        if (hydrated.settings.activeRole) {
          setMode(hydrated.settings.activeRole);
          if (hydrated.settings.activeRole === 'club' || hydrated.settings.activeRole === 'coach') {
            setAdminView('organizer');
          } else if (hydrated.settings.activeRole === 'extra') {
            setAdminView('ads');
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

  const [selectedAdId, setSelectedAdId] = useState<string | null>(null);
  const [pendingEditAdId, setPendingEditAdId] = useState<string | null>(null);
  const [deepLinkChecked, setDeepLinkChecked] = useState(false);
  const [mapsQuotaExceeded, setMapsQuotaExceeded] = useState(false);
  const [pendingClubCoords, setPendingClubCoords] = useState<PrefillClubCoords | null>(null);

  // Listen for Google Maps Platform quota / auth failures dispatched from main.tsx or components
  useEffect(() => {
    const onQuotaExceeded = () => setMapsQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', onQuotaExceeded);
    return () => window.removeEventListener('gmp-quota-exceeded', onQuotaExceeded);
  }, []);

  // Resolve shareable deep-link (?ad=ADS-2026-XXX) once database is hydrated
  useEffect(() => {
    if (!db || deepLinkChecked) return;
    setDeepLinkChecked(true);
    if (typeof window === 'undefined') return;
    const param = new URLSearchParams(window.location.search).get('ad');
    if (!param) return;
    const found = (db.ads || []).find(
      (a) => a.referenceCode.toLowerCase() === param.toLowerCase() || a.id === param
    );
    if (found) {
      setSelectedAdId(found.id);
    }
  }, [db, deepLinkChecked]);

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
          operator: 'Amira Benali',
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
          operator: 'Amira Benali',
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
          operator: 'Amira Benali',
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
                operator: 'Amira Benali',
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
          operator: 'Amira Benali',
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
    const newClub: Club = {
      ...clubData,
      id: `club-${Date.now()}`,
      rating: 4.9,
    };
    updateDb((prev) => ({
      ...prev,
      clubs: [...prev.clubs, newClub],
    }));
    if (user && isAdmin) {
      void saveClubToCloud(user, newClub, true).catch((err) => {
        if (isQuotaExceededError(err)) {
          pushToast('Quota Cloud Firestore atteint pour aujourd’hui.', 'error');
        }
      });
    }
    pushToast(`Club ${clubData.name} ajouté au réseau.`);
  };

  const handleUpdateClub = (clubId: string, patch: Partial<Omit<Club, 'id'>>) => {
    if (!db) return;
    const existingClub = db.clubs.find((c) => c.id === clubId);
    if (!existingClub) return;
    const updatedClub: Club = { ...existingClub, ...patch };
    updateDb((prev) => ({
      ...prev,
      clubs: prev.clubs.map((c) => (c.id === clubId ? updatedClub : c)),
    }));
    if (user && isAdmin) {
      void saveClubToCloud(user, updatedClub, false).catch((err) => {
        if (isQuotaExceededError(err)) {
          pushToast('Quota Cloud Firestore atteint pour aujourd’hui.', 'error');
        }
      });
    }
    pushToast(`Club ${updatedClub.name} mis à jour.`);
  };

  const handleDeleteClub = (clubId: string) => {
    if (!db || db.clubs.length <= 1) {
      pushToast('Impossible de supprimer le dernier club du réseau.', 'error');
      return;
    }
    const target = db.clubs.find((c) => c.id === clubId);
    updateDb((prev) => ({
      ...prev,
      clubs: prev.clubs.filter((c) => c.id !== clubId),
    }));
    if (selectedClubId === clubId) setSelectedClubId('all');
    if (user && isAdmin) {
      void deleteClubFromCloud(clubId).catch(() => {
        pushToast('Suppression Cloud impossible (vérifiez vos droits).', 'error');
      });
    }
    pushToast(`Club ${target?.name || ''} retiré du réseau.`, 'info');
  };

  const handleUpdateClubLocation = (
    clubId: string,
    lat: number,
    lng: number,
    googlePlaceId?: string
  ) => {
    handleUpdateClub(clubId, { lat, lng, googlePlaceId });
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

  const handleCreateTournament = (tournament: Tournament) => {
    updateDb((prev) => ({
      ...prev,
      tournaments: [tournament, ...(prev.tournaments || [])],
      notifications: [
        {
          id: `nt-${Date.now()}`,
          title: `Tournoi créé · ${tournament.title}`,
          message: `Tableau ${tournament.bracketSize} places (${tournament.standardRef}) généré automatiquement avec ${tournament.participants.length} inscrits.`,
          category: 'tournoi',
          severity: 'normal',
          createdAt: new Date().toISOString(),
          read: false,
          actionView: 'tournaments',
        },
        ...prev.notifications,
      ],
    }));
    setCelebrationTrigger((c) => c + 1);
    pushToast(`Tournoi « ${tournament.title} » créé selon la norme ${tournament.standardRef}.`);
  };

  const handleRecordTournamentResult = (
    tournamentId: string,
    matchId: string,
    scoreA: number,
    scoreB: number,
    detail?: string
  ): { ok: boolean; error?: string } => {
    if (!db) return { ok: false, error: 'Base locale indisponible.' };
    const existing = (db.tournaments || []).find((t) => t.id === tournamentId);
    if (!existing) return { ok: false, error: 'Tournoi introuvable.' };

    const res = recordMatchResult(existing, matchId, scoreA, scoreB, detail);
    if (!res.ok || !res.tournament) return { ok: false, error: res.error };

    const updated = res.tournament;
    const crownedNow = !existing.championId && Boolean(updated.championId);
    const champName = updated.participants.find((p) => p.id === updated.championId)?.name;

    updateDb((prev) => ({
      ...prev,
      tournaments: (prev.tournaments || []).map((t) => (t.id === tournamentId ? updated : t)),
      notifications:
        crownedNow && champName
          ? [
              {
                id: `nt-${Date.now()}`,
                title: `Champion couronné · ${updated.title}`,
                message: `Victoire finale de ${champName} ! Le podium officiel est disponible.`,
                category: 'tournoi',
                severity: 'normal',
                createdAt: new Date().toISOString(),
                read: false,
                actionView: 'tournaments',
              },
              ...prev.notifications,
            ]
          : prev.notifications,
    }));
    setCelebrationTrigger((c) => c + 1);
    pushToast(
      crownedNow && champName
        ? `Champion couronné : ${champName} !`
        : 'Score enregistré — vainqueur qualifié au tour suivant.'
    );
    return { ok: true };
  };

  const handleDeleteTournament = (tournamentId: string) => {
    updateDb((prev) => ({
      ...prev,
      tournaments: (prev.tournaments || []).filter((t) => t.id !== tournamentId),
    }));
    pushToast('Tournoi supprimé.', 'info');
  };

  const handleAddHoliday = (holiday: Omit<Holiday, 'id'>) => {
    const newItem: Holiday = {
      ...holiday,
      id: `hol-${Date.now()}`,
    };
    updateDb((prev) => ({
      ...prev,
      holidays: [newItem, ...(prev.holidays || [])],
      notifications: [
        {
          id: `nt-${Date.now()}`,
          title: `Jour férié ajouté · ${holiday.title}`,
          message: `Date : ${holiday.date}${holiday.clubId ? '' : ' (tous les clubs)'}.`,
          category: 'info',
          severity: 'normal',
          createdAt: new Date().toISOString(),
          read: false,
          actionView: 'holidays',
        },
        ...prev.notifications,
      ],
    }));
    pushToast(`Jour férié « ${holiday.title} » ajouté au calendrier.`);
  };

  const handleDeleteHoliday = (holidayId: string) => {
    updateDb((prev) => ({
      ...prev,
      holidays: (prev.holidays || []).filter((h) => h.id !== holidayId),
    }));
    pushToast('Jour férié retiré.', 'info');
  };

  const handleUpdateClubHoliday = (
    clubId: string,
    worksOnHolidays: boolean,
    holidayHours: string
  ) => {
    updateDb((prev) => ({
      ...prev,
      clubs: prev.clubs.map((c) =>
        c.id === clubId ? { ...c, worksOnHolidays, holidayHours } : c
      ),
    }));
    pushToast('Disponibilité du club mise à jour.');
  };

  const handleToggleCoachHoliday = (coachId: string, worksOnHolidays: boolean) => {
    updateDb((prev) => ({
      ...prev,
      coaches: (prev.coaches || []).map((ch) =>
        ch.id === coachId ? { ...ch, worksOnHolidays } : ch
      ),
    }));
    pushToast('Disponibilité du coach mise à jour.');
  };

  const handleAddFeedback = (item: Omit<FeedbackItem, 'id' | 'createdAt' | 'status'>) => {
    const entry: FeedbackItem = {
      ...item,
      id: `fb-${Date.now()}`,
      status: 'nouveau',
      createdAt: new Date().toISOString(),
    };
    updateDb((prev) => ({
      ...prev,
      feedbacks: [entry, ...(prev.feedbacks || [])],
      notifications: [
        {
          id: `nt-${Date.now()}`,
          title: `${item.kind === 'signalement' ? 'Signalement' : 'Retour'} · ${item.authorName}`,
          message: item.title,
          category: 'info',
          severity: item.kind === 'signalement' && item.priority === 'haute' ? 'urgent' : 'normal',
          createdAt: new Date().toISOString(),
          read: false,
          actionView: 'feedback',
        },
        ...prev.notifications,
      ],
    }));
    if (user && user.emailVerified) {
      void saveFeedbackToCloud(user, entry).catch(() => {
        // Offline local DB remains source of truth if club isn't published in cloud yet
      });
    }
    pushToast('Merci ! Votre retour a bien été enregistré.');
  };

  const handleUpdateFeedback = (id: string, patch: Partial<FeedbackItem>) => {
    updateDb((prev) => ({
      ...prev,
      feedbacks: (prev.feedbacks || []).map((f) => (f.id === id ? { ...f, ...patch } : f)),
    }));
    pushToast('Retour mis à jour.');
  };

  const handleCreateGroup = (group: Omit<InterestGroup, 'id' | 'createdAt'>) => {
    const newGroup: InterestGroup = {
      ...group,
      id: `grp-${Date.now()}`,
      createdAt: new Date().toISOString().slice(0, 10),
    };
    updateDb((prev) => ({
      ...prev,
      groups: [newGroup, ...(prev.groups || [])],
    }));
    if (user && user.emailVerified) {
      void saveGroupToCloud(user, newGroup).catch(() => {
        // Local DB already updated
      });
    }
    setCelebrationTrigger((c) => c + 1);
    pushToast(`Groupe « ${group.name} » créé (${group.memberIds.length} membres).`);
  };

  const handleDeleteGroup = (groupId: string) => {
    updateDb((prev) => ({
      ...prev,
      groups: (prev.groups || []).filter((g) => g.id !== groupId),
    }));
    pushToast('Groupe supprimé.', 'info');
  };

  const handleToggleJoinGroup = (groupId: string, memberId: string) => {
    updateDb((prev) => ({
      ...prev,
      groups: (prev.groups || []).map((g) => {
        if (g.id !== groupId) return g;
        const already = g.memberIds.includes(memberId);
        return {
          ...g,
          memberIds: already
            ? g.memberIds.filter((id) => id !== memberId)
            : g.memberIds.length < g.maxCapacity
            ? [...g.memberIds, memberId]
            : g.memberIds,
        };
      }),
    }));
    pushToast('Inscription au groupe mise à jour.');
  };

  const handleSubmitEnrollment = (
    payload: Omit<
      EnrollmentApplication,
      'id' | 'referenceCode' | 'insurancePolicyNumber' | 'status' | 'submittedAt'
    >
  ) => {
    if (!db) return;
    const nowIso = new Date().toISOString();
    const seq = 100 + (db.enrollments?.length || 0) + 1;
    const entry: EnrollmentApplication = {
      ...payload,
      id: `enr-${Date.now()}`,
      referenceCode: `INS-2026-0${seq}`,
      insurancePolicyNumber: payload.insuranceIncluded
        ? `ASS-DZ-2026-${Math.floor(10000 + Math.random() * 89999)}`
        : 'NON-SOUSCRITE',
      status: 'en_attente',
      submittedAt: nowIso,
    };
    updateDb((prev) => ({
      ...prev,
      enrollments: [entry, ...(prev.enrollments || [])],
      notifications: [
        {
          id: `nt-${Date.now()}`,
          title: `Nouveau dossier · ${payload.fullName}`,
          message: `Inscription ${entry.referenceCode} déposée (${payload.documents.length} pièces + selfie + clauses signées).`,
          category: 'abonnement',
          severity: 'normal',
          createdAt: nowIso,
          read: false,
          actionView: 'enrollments',
        },
        ...prev.notifications,
      ],
    }));
    if (user && user.emailVerified) {
      void saveEnrollmentMetadataToCloud(user, entry).catch(() => {
        // Local DB already holds full dossier
      });
    }
    setCelebrationTrigger((c) => c + 1);
    pushToast(`Dossier ${entry.referenceCode} envoyé pour validation du club.`);
  };

  const handleReviewEnrollment = (
    id: string,
    decision: 'valide' | 'refuse' | 'en_revue',
    reason?: string
  ) => {
    if (!db) return;
    const reviewer =
      mode === 'club'
        ? db.clubs.find((c) => c.id === db.settings.activeClubManagerId)?.managerName || 'Direction Club'
        : 'Amira Benali';
    const nowIso = new Date().toISOString();
    const attSeq = `ATT-DZ-2026-${String(420 + (db.enrollments?.length || 0)).padStart(5, '0')}`;

    updateDb((prev) => ({
      ...prev,
      enrollments: (prev.enrollments || []).map((e) => {
        if (e.id !== id) return e;
        return {
          ...e,
          status: decision,
          reviewedAt: nowIso,
          reviewedBy: reviewer,
          rejectionReason: decision === 'refuse' ? reason : undefined,
          attestationNumber: decision === 'valide' ? e.attestationNumber || attSeq : e.attestationNumber,
        };
      }),
    }));

    if (decision === 'valide') {
      setCelebrationTrigger((c) => c + 1);
      pushToast(`Dossier validé ! Attestation officielle ${attSeq} disponible.`);
    } else if (decision === 'refuse') {
      pushToast('Dossier refusé avec motif transmis.', 'error');
    } else {
      pushToast('Dossier placé en revue.', 'info');
    }
  };

  const handleCreateAd = (payload: CreateAdPayload): { ok: boolean; error?: string; createdAdId?: string } => {
    if (!db) return { ok: false, error: 'Base locale indisponible.' };
    const now = new Date();
    const nowIso = now.toISOString();
    const today = nowIso.slice(0, 10);
    const endsAt = addDays(today, payload.durationDays);
    const seq = String((db.ads?.length || 0) + 1).padStart(3, '0');
    const referenceCode = `ADS-2026-${seq}`;
    const receiptNumber = generateCode('REC', 850 + db.payments.length + 1);
    const isStaff = mode === 'admin' || mode === 'club';

    let usedCardId: string | undefined;
    if (payload.paymentMethod === 'carte_prepayee') {
      const card = db.prepaidCards.find((c) => c.id === payload.prepaidCardId);
      const debit = validatePrepaidDebit(card, payload.price);
      if (!debit.ok || !card) {
        return { ok: false, error: debit.reason || 'Carte prépayée invalide.' };
      }
      usedCardId = card.id;
    }

    const newAd: AdCampaign = {
      id: `ad-${Date.now()}`,
      referenceCode,
      title: payload.title,
      subtitle: payload.subtitle,
      fullDescription: payload.fullDescription,
      promoCode: payload.promoCode,
      locationNote: payload.locationNote,
      ctaLabel: payload.ctaLabel,
      targetUrl: payload.targetUrl,
      advertiserName: payload.advertiserName,
      advertiserType: payload.advertiserType,
      advertiserContact: payload.advertiserContact,
      placement: payload.placement,
      targetAudience: payload.targetAudience,
      clubId: payload.clubId,
      imageUrl: payload.imageUrl,
      imageWidth: payload.imageWidth,
      imageHeight: payload.imageHeight,
      imageSizeKb: payload.imageSizeKb,
      durationDays: payload.durationDays,
      price: payload.price,
      paymentMethod: payload.paymentMethod,
      paymentReceipt: receiptNumber,
      status: isStaff ? 'active' : 'en_attente',
      impressions: isStaff ? 1 : 0,
      clicks: 0,
      createdAt: nowIso,
      startsAt: today,
      endsAt,
    };

    updateDb((prev) => ({
      ...prev,
      ads: [newAd, ...(prev.ads || [])],
      prepaidCards: usedCardId
        ? prev.prepaidCards.map((c) =>
            c.id === usedCardId
              ? { ...c, balance: Math.round((c.balance - payload.price) * 100) / 100, lastUsedAt: nowIso }
              : c
          )
        : prev.prepaidCards,
      payments: [
        {
          id: `pay-${Date.now()}`,
          receiptNumber,
          clubId: payload.clubId || prev.clubs[0]?.id || 'club-centre',
          payerName: payload.advertiserName,
          category: 'publicite',
          description: `Publicité ${referenceCode} (${payload.durationDays}j · ${payload.placement})`,
          amount: payload.price,
          method: payload.paymentMethod,
          prepaidCardId: usedCardId,
          date: nowIso,
          operator: payload.advertiserName,
        },
        ...prev.payments,
      ],
      notifications: [
        {
          id: `nt-${Date.now()}`,
          title: `Campagne pub · ${payload.title}`,
          message: `${payload.advertiserName} · ${formatCurrency(payload.price, prev.settings.currency)} (${isStaff ? 'activée' : 'en attente de modération'}).`,
          category: 'info',
          severity: 'normal',
          createdAt: nowIso,
          read: false,
          actionView: 'ads',
        },
        ...prev.notifications,
      ],
    }));

    if (user && user.emailVerified) {
      void saveAdToCloud(user, newAd, isAdmin).catch(() => {
        // Local DB already updated
      });
    }
    setCelebrationTrigger((c) => c + 1);
    pushToast(
      isStaff
        ? `Publicité ${referenceCode} publiée et activée (${receiptNumber}).`
        : `Publicité ${referenceCode} payée et transmise à la modération.`
    );
    return { ok: true, createdAdId: newAd.id };
  };

  const handleModerateAd = (adId: string, status: AdStatus, reason?: string) => {
    updateDb((prev) => ({
      ...prev,
      ads: (prev.ads || []).map((a) =>
        a.id === adId
          ? { ...a, status, rejectionReason: status === 'refusee' ? reason : undefined }
          : a
      ),
    }));
    pushToast(
      status === 'active'
        ? 'Annonce activée sur le réseau.'
        : status === 'pause'
        ? 'Annonce mise en pause.'
        : 'Annonce refusée.',
      status === 'refusee' ? 'error' : 'info'
    );
  };

  const handleClickAd = (adId: string) => {
    updateDb((prev) => ({
      ...prev,
      ads: (prev.ads || []).map((a) =>
        a.id === adId ? { ...a, clicks: a.clicks + 1, impressions: a.impressions + 1 } : a
      ),
    }));
  };

  const openAdDetail = useCallback(
    (adId: string) => {
      const target = db?.ads?.find((a) => a.id === adId);
      setSelectedAdId(adId);
      if (typeof window !== 'undefined' && target) {
        const url = new URL(window.location.href);
        url.searchParams.set('ad', target.referenceCode);
        window.history.replaceState({}, '', url.toString());
      }
      updateDb((prev) => ({
        ...prev,
        ads: (prev.ads || []).map((a) =>
          a.id === adId ? { ...a, impressions: a.impressions + 1 } : a
        ),
      }));
    },
    [db?.ads, updateDb]
  );

  const closeAdDetail = useCallback(() => {
    setSelectedAdId(null);
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.searchParams.delete('ad');
      window.history.replaceState({}, '', url.toString());
    }
  }, []);

  const handleUpdateAd = (
    adId: string,
    patch: UpdateAdPayload
  ): { ok: boolean; error?: string } => {
    updateDb((prev) => ({
      ...prev,
      ads: (prev.ads || []).map((a) =>
        a.id === adId ? { ...a, ...patch, updatedAt: new Date().toISOString() } : a
      ),
    }));
    pushToast('Campagne publicitaire mise à jour.', 'success');
    return { ok: true };
  };

  const handleDeleteAd = (adId: string) => {
    updateDb((prev) => ({
      ...prev,
      ads: (prev.ads || []).filter((a) => a.id !== adId),
    }));
    if (selectedAdId === adId) {
      closeAdDetail();
    }
    pushToast('Annonce supprimée définitivement.', 'info');
  };

  const handleReportAd = (ad: AdCampaign, reason: string) => {
    if (!db) return;
    const authorName =
      mode === 'client'
        ? db.members.find((m) => m.id === db.settings.activeClientMemberId)?.fullName || 'Adhérent'
        : mode === 'coach'
        ? (db.coaches || []).find((c) => c.id === db.settings.activeCoachId)?.name || 'Coach'
        : mode === 'club'
        ? db.clubs.find((c) => c.id === db.settings.activeClubManagerId)?.managerName || 'Club'
        : mode === 'extra'
        ? 'Partenaire Extra'
        : 'Administrateur';
    handleAddFeedback({
      authorName,
      authorRole: mode,
      kind: 'signalement',
      priority: 'haute',
      title: `Signalement publicité ${ad.referenceCode} : ${ad.title}`,
      message: `Motif signalé : ${reason}`,
      clubId: ad.clubId,
    });
    pushToast('Signalement transmis à la modération.', 'info');
  };

  const handleEditAdFromDetail = (adId: string) => {
    closeAdDetail();
    setPendingEditAdId(adId);
    if (mode === 'client') {
      setClientView('ads');
    } else {
      setAdminView('ads');
    }
  };

  const handleChangeSeasonTheme = (seasonTheme: SeasonEventTheme) => {
    handleUpdateSettings({ seasonTheme });
    pushToast('Thème saisonnier & visuel mis à jour.', 'info');
  };

  const handleUpdateSettings = (patch: Partial<AppSettings>) => {
    updateDb((prev) => ({ ...prev, settings: { ...prev.settings, ...patch } }));
  };

  const handleReset = async () => {
    const fresh = await resetLocalDatabase();
    setDb({
      ...fresh,
      enrollments:
        fresh.enrollments && fresh.enrollments.length > 0
          ? fresh.enrollments
          : buildDefaultEnrollments(fresh.members),
      ads:
        fresh.ads && fresh.ads.length > 0
          ? fresh.ads
          : buildDefaultAds(),
    });
    pushToast('Données de démonstration restaurées.', 'info');
  };

  if (!db) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F4F7F8] dark:bg-[#0B1C22]">
        <div className="text-center space-y-2">
          <div className="h-8 w-8 mx-auto rounded-full border-2 border-apricot-500 border-t-transparent animate-spin" />
          <p className="text-sm text-petrol-700 dark:text-slate-300">
            Chargement de la base locale PulseClub…
          </p>
        </div>
      </div>
    );
  }

  const unreadCount = db.notifications.filter((n) => !n.read).length;
  const activeNav =
    mode === 'club'
      ? CLUB_NAV
      : mode === 'coach'
      ? COACH_NAV
      : mode === 'extra'
      ? EXTRA_NAV
      : ADMIN_NAV;
  const roleLabel =
    mode === 'admin'
      ? 'Administration'
      : mode === 'club'
      ? 'Panel Club'
      : mode === 'coach'
      ? 'Panel Coach'
      : mode === 'extra'
      ? 'Extra / Partenaire'
      : 'Espace Client';

  const handleRoleSwitch = (nextRole: AppRole) => {
    closeAdDetail();
    setMode(nextRole);
    handleUpdateSettings({ activeRole: nextRole });
    if (nextRole === 'club' || nextRole === 'coach') {
      setAdminView('organizer');
    } else if (nextRole === 'extra') {
      setAdminView('ads');
    } else if (nextRole === 'admin') {
      setAdminView('dashboard');
    } else {
      setClientView('home');
    }
    setMobileMenuOpen(false);
  };

  const ghibliOn = db.settings.ghibliAtmosphere ?? true;
  const companionOn = db.settings.showCompanion ?? true;

  const companionTip =
    mode === 'client' && clientView === 'tournaments'
      ? 'Suivez les quarts, demis et finales en direct — les têtes de série sont protégées selon les fédérations internationales.'
      : adminView === 'tournaments'
      ? 'Norme internationale : prévoyez 20 à 60 min de repos entre deux tours et activez la petite finale (3e place) dès 4 équipes.'
      : adminView === 'organizer'
      ? 'Chaque déplacement vérifie les conflits salle et coach sur l’ensemble du réseau multi-clubs.'
      : mode === 'coach'
      ? 'Astuce Coach : votre charge horaire s’actualise automatiquement à chaque créneau publié.'
      : 'Astuce PulseClub : cliquez-moi pour me faire sauter ou glissez pour admirer ma figurine 3D !';

  return (
    <APIProvider
      apiKey={import.meta.env.VITE_GOOGLE_MAPS_API_KEY || ''}
      language="fr"
      region="DZ"
      libraries={['marker', 'places']}
    >
      <MotionConfig reducedMotion="user">
        <div className="min-h-screen flex flex-col bg-[#F4F7F8] text-petrol-900 dark:bg-[#0B1C22] dark:text-slate-100 transition-colors overflow-x-clip">
          {mapsQuotaExceeded && (
            <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
              <span>
                Google Maps Platform quota reached. If you are the app owner, visit{' '}
                <a
                  href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline font-semibold text-amber-950 hover:text-amber-800"
                >
                  maps developer site
                </a>{' '}
                for instructions to update your account.
              </span>
            </div>
          )}
          <div className="relative flex-1 flex min-w-0">
            <GhibliBackdrop enabled={ghibliOn} darkMode={db.settings.darkMode} />

        {/* Desktop Sidebar for Admin / Club / Coach */}
        {mode !== 'client' && (
          <aside className="relative z-20 hidden lg:flex lg:w-64 lg:shrink-0 lg:flex-col border-r border-petrol-900/8 bg-white/95 backdrop-blur-md dark:border-white/8 dark:bg-[#0F262F]/95 sticky top-0 h-screen">
            <div className="flex items-center gap-2.5 px-5 h-16 border-b border-petrol-900/8 dark:border-white/8 shrink-0">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-petrol-800 text-apricot-400 shadow-sm">
                <Activity className="h-4.5 w-4.5" />
              </div>
              <span className="font-display text-lg font-extrabold tracking-tight text-petrol-900 dark:text-white whitespace-nowrap">
                {db.settings.organizationName}
              </span>
            </div>

            <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1" aria-label="Navigation principale">
              {activeNav.map((item) => {
                const Icon = item.icon;
                const active = adminView === item.id;
                const fbNewCount = item.id === 'feedback' ? (db.feedbacks || []).filter((f) => f.status === 'nouveau').length : 0;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      closeAdDetail();
                      setAdminView(item.id);
                    }}
                    className={`relative w-full flex items-center justify-between gap-2.5 rounded-2xl px-3.5 py-2.5 text-sm font-medium transition-colors cursor-pointer ${
                      active
                        ? 'text-white'
                        : 'text-petrol-700/85 hover:bg-petrol-50 hover:text-petrol-900 dark:text-slate-300 dark:hover:bg-white/5 dark:hover:text-white'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="admin-sidebar-active"
                        transition={{ duration: 0.22, ease: EASE_SMOOTH }}
                        className="absolute inset-0 rounded-2xl bg-petrol-800 shadow-sm dark:bg-apricot-500/20"
                      />
                    )}
                    <span className="relative z-10 flex items-center gap-2.5 truncate">
                      <Icon className={`h-4 w-4 shrink-0 ${active ? 'text-apricot-400' : ''}`} />
                      <span className="truncate">{item.label}</span>
                    </span>
                    {item.id === 'notifications' && unreadCount > 0 && (
                      <span className={`relative z-10 rounded-full px-2 py-0.5 font-mono text-[11px] tabular-nums font-bold ${active ? 'bg-apricot-500 text-petrol-950' : 'bg-apricot-100 text-petrol-900'}`}>
                        {unreadCount}
                      </span>
                    )}
                    {item.id === 'feedback' && fbNewCount > 0 && (
                      <span className={`relative z-10 rounded-full px-2 py-0.5 font-mono text-[11px] tabular-nums font-bold ${active ? 'bg-apricot-500 text-petrol-950' : 'bg-apricot-100 text-petrol-900'}`}>
                        {fbNewCount}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>

            <div className="p-4 border-t border-slate-100 dark:border-slate-800 space-y-2.5 shrink-0">
              <div className="flex items-center gap-3">
                <SafeImage
                  src={
                    mode === 'club'
                      ? getClubLogo(db.clubs.find((c) => c.id === db.settings.activeClubManagerId))
                      : getCoachAvatar((db.coaches || []).find((c) => c.id === db.settings.activeCoachId))
                  }
                  alt="Profil actif"
                  className="h-9 w-9 rounded-full object-cover shrink-0 ring-2 ring-apricot-400/70 bg-white"
                />
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                    {mode === 'coach'
                      ? (db.coaches || []).find((c) => c.id === db.settings.activeCoachId)?.name || 'Coach'
                      : mode === 'club'
                      ? db.clubs.find((c) => c.id === db.settings.activeClubManagerId)?.managerName || 'Responsable Club'
                      : mode === 'extra'
                      ? 'Partenaire Extra'
                      : 'Amira Benali'}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                    {mode === 'coach'
                      ? 'Rôle : Coach'
                      : mode === 'club'
                      ? db.clubs.find((c) => c.id === db.settings.activeClubManagerId)?.name || 'Club'
                      : mode === 'extra'
                      ? 'Rôle : Invité / Annonceur'
                      : 'Rôle : Administrateur'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPrivacyModalOpen(true)}
                className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-petrol-50 px-2.5 py-1.5 text-[11px] font-semibold text-petrol-800 hover:bg-petrol-100 dark:bg-white/5 dark:text-slate-300 dark:hover:bg-white/10 cursor-pointer transition-colors"
              >
                <Lock className="h-3 w-3 shrink-0" />
                <span>Confidentialité (Loi 18-07)</span>
              </button>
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
                          closeAdDetail();
                          setAdminView(item.id);
                          setMobileMenuOpen(false);
                        }}
                        className={`w-full flex items-center justify-between rounded-xl px-3.5 py-3 text-sm font-medium ${
                          active
                            ? 'bg-petrol-800 text-white dark:bg-apricot-500/20 dark:text-apricot-200'
                            : 'text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        <span className="flex items-center gap-3">
                          <Icon className={`h-4 w-4 ${active ? 'text-apricot-400' : ''}`} />
                          {item.label}
                        </span>
                        {item.id === 'notifications' && unreadCount > 0 && (
                          <span className={`font-mono text-xs font-bold ${active ? 'text-apricot-400' : 'text-petrol-800'}`}>{unreadCount}</span>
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
        <div className="relative z-10 flex-1 flex flex-col min-w-0">
          {/* Clean Top Bar (Single Row) */}
          <header className="sticky top-0 z-30 h-16 border-b border-petrol-900/8 bg-white/90 backdrop-blur-md dark:border-white/10 dark:bg-[#0F262F]/90 px-3 sm:px-6 flex items-center justify-between gap-2 sm:gap-4 min-w-0 max-w-full">
            <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
              {mode !== 'client' && (
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(true)}
                  aria-label="Ouvrir le menu"
                  className="lg:hidden flex h-10 w-10 items-center justify-center rounded-xl text-petrol-800 hover:bg-petrol-50 dark:text-slate-200 dark:hover:bg-white/10 shrink-0 cursor-pointer"
                >
                  <Menu className="h-5 w-5" />
                </button>
              )}
              {mode === 'client' ? (
                <div className="flex items-center gap-2 min-w-0">
                  <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-petrol-800 text-apricot-400 shrink-0">
                    <Activity className="h-4 w-4" />
                  </div>
                  <span className="font-display text-base sm:text-lg font-extrabold tracking-tight text-petrol-900 dark:text-white truncate">
                    <span className="sm:hidden">PulseClub</span>
                    <span className="hidden sm:inline">{db.settings.organizationName}</span>
                  </span>
                </div>
              ) : (
                <span className="text-xs sm:text-sm font-semibold text-petrol-800 dark:text-slate-200 truncate">
                  {roleLabel} / {activeNav.find((n) => n.id === adminView)?.label || ''}
                </span>
              )}
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setPrivacyModalOpen(true)}
                aria-label="Clauses de confidentialité"
                title="Confidentialité & Loi 18-07"
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-petrol-200 text-petrol-800 hover:bg-petrol-50 dark:border-white/15 dark:text-slate-200 dark:hover:bg-white/10 transition-colors cursor-pointer shrink-0"
              >
                <Lock className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={() => handleUpdateSettings({ ghibliAtmosphere: !ghibliOn })}
                aria-label={ghibliOn ? 'Désactiver l’arrière-plan animé' : 'Activer l’arrière-plan animé'}
                title={ghibliOn ? 'Ambiance animée active' : 'Activer l’ambiance animée'}
                className={`flex h-9 w-9 items-center justify-center rounded-xl border transition-colors cursor-pointer shrink-0 ${
                  ghibliOn
                    ? 'border-apricot-400/60 bg-apricot-100 text-petrol-900 dark:border-apricot-500/40 dark:bg-apricot-500/20 dark:text-apricot-300'
                    : 'border-petrol-200 text-petrol-600 hover:bg-petrol-50 dark:border-white/15 dark:text-slate-300'
                }`}
              >
                <CloudSun className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={() => handleUpdateSettings({ darkMode: !db.settings.darkMode })}
                aria-label={db.settings.darkMode ? 'Activer le thème clair' : 'Activer le thème sombre'}
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-petrol-200 text-petrol-800 hover:bg-petrol-50 dark:border-white/15 dark:text-slate-200 dark:hover:bg-white/10 transition-colors cursor-pointer shrink-0"
              >
                {db.settings.darkMode ? <Sun className="h-4 w-4 text-apricot-400" /> : <Moon className="h-4 w-4" />}
              </button>

              <button
                type="button"
                onClick={() => setAccountModalOpen(true)}
                aria-label={user ? 'Compte Firebase connecté' : 'Connexion Google / Cloud'}
                title={user ? `Connecté : ${user.email || user.displayName}` : 'Synchronisation Cloud Firebase'}
                className={`flex h-9 items-center gap-1.5 rounded-xl border px-2.5 text-xs font-bold transition-colors cursor-pointer shrink-0 ${
                  user
                    ? 'border-emerald-300 bg-emerald-50 text-emerald-900 dark:border-emerald-500/40 dark:bg-emerald-950/40 dark:text-emerald-200'
                    : 'border-petrol-200 text-petrol-800 hover:bg-petrol-50 dark:border-white/15 dark:text-slate-200 dark:hover:bg-white/10'
                }`}
              >
                {user?.photoURL ? (
                  <img src={user.photoURL} alt="" className="h-5 w-5 rounded-full object-cover" />
                ) : (
                  <Cloud className="h-4 w-4 shrink-0" />
                )}
                <span className="hidden md:inline max-w-[90px] truncate">
                  {user ? (user.displayName?.split(' ')[0] || 'Cloud') : 'Cloud'}
                </span>
              </button>

              <select
                value={mode}
                onChange={(e) => handleRoleSwitch(e.target.value as AppRole)}
                aria-label="Choisir le rôle utilisateur"
                className="rounded-xl bg-petrol-800 px-2 sm:px-3 py-2 text-[11px] sm:text-xs font-bold text-white hover:bg-petrol-700 transition-colors cursor-pointer focus:outline-none shrink-0 max-w-[128px] sm:max-w-none"
              >
                <option value="admin" className="bg-white text-slate-900">Rôle : Administrateur</option>
                <option value="club" className="bg-white text-slate-900">Rôle : Club</option>
                <option value="coach" className="bg-white text-slate-900">Rôle : Coach</option>
                <option value="client" className="bg-white text-slate-900">Rôle : Client</option>
                <option value="extra" className="bg-white text-slate-900">Rôle : Extra / Partenaire</option>
              </select>
            </div>
          </header>

          {/* Main Content Viewport */}
          <main className="flex-1 w-full max-w-[1440px] mx-auto px-3.5 sm:px-6 lg:px-8 pt-5 sm:pt-6 pb-28 md:pb-12 min-w-0 overflow-x-clip">
            <AnimatePresence mode="wait">
              {selectedAdId && db.ads?.find((a) => a.id === selectedAdId) ? (
                <AdDetailPage
                  key={`ad-detail-${selectedAdId}`}
                  ad={db.ads.find((a) => a.id === selectedAdId)!}
                  db={db}
                  role={mode}
                  onBack={closeAdDetail}
                  onOpenOtherAd={openAdDetail}
                  onRecordClick={handleClickAd}
                  onModerateAd={handleModerateAd}
                  onEditAd={mode === 'admin' || mode === 'club' ? handleEditAdFromDetail : undefined}
                  onDeleteAd={mode === 'admin' || mode === 'club' ? handleDeleteAd : undefined}
                  onReportAd={handleReportAd}
                  onNotify={pushToast}
                />
              ) : mode !== 'client' ? (
                <motion.div
                  key={`${mode}-${adminView}`}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.2, ease: EASE_SMOOTH }}
                >
                  {adminView === 'organizer' && mode !== 'extra' && (
                    <ScheduleOrganizerPanel
                      db={db}
                      scopeRole={mode}
                      scopedClubId={db.settings.activeClubManagerId || db.clubs[0]?.id}
                      scopedCoachId={db.settings.activeCoachId || db.coaches?.[0]?.id}
                      onChangeScopedClub={(clubId) => handleUpdateSettings({ activeClubManagerId: clubId })}
                      onChangeScopedCoach={(coachId) => handleUpdateSettings({ activeCoachId: coachId })}
                      onSaveEvent={handleSaveEvent}
                      onDeleteEvent={handleDeleteEvent}
                      onClickAd={handleClickAd}
                      onOpenAdDetail={openAdDetail}
                      onOpenAdsSpace={() => setAdminView('ads')}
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
                      onChangeSeasonTheme={handleChangeSeasonTheme}
                      onClickAd={handleClickAd}
                      onOpenAdDetail={openAdDetail}
                    />
                  )}
                  {adminView === 'enrollments' && (
                    <EnrollmentView
                      db={db}
                      role={mode}
                      reviewerName={
                        mode === 'club'
                          ? db.clubs.find((c) => c.id === db.settings.activeClubManagerId)?.managerName || 'Direction Club'
                          : 'Amira Benali'
                      }
                      onSubmitEnrollment={handleSubmitEnrollment}
                      onReviewEnrollment={handleReviewEnrollment}
                    />
                  )}
                  {adminView === 'badges' && (
                    <BadgesView db={db} role={mode} />
                  )}
                  {adminView === 'prints' && (
                    <PrintableListsView
                      db={db}
                      defaultClubId={mode === 'club' ? db.settings.activeClubManagerId || 'all' : 'all'}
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
                  {adminView === 'ads' && (
                    <AdsView
                      db={db}
                      role={mode}
                      defaultAdvertiserName={
                        mode === 'coach'
                          ? (db.coaches || []).find((c) => c.id === db.settings.activeCoachId)?.name || 'Coach'
                          : mode === 'club'
                          ? db.clubs.find((c) => c.id === db.settings.activeClubManagerId)?.name || 'Club'
                          : mode === 'extra'
                          ? 'Partenaire Extra'
                          : db.settings.organizationName
                      }
                      initialEditAdId={pendingEditAdId}
                      onConsumeInitialEdit={() => setPendingEditAdId(null)}
                      onCreateAd={handleCreateAd}
                      onUpdateAd={handleUpdateAd}
                      onDeleteAd={handleDeleteAd}
                      onModerateAd={handleModerateAd}
                      onClickAd={handleClickAd}
                      onOpenAdDetail={openAdDetail}
                      onNotify={pushToast}
                    />
                  )}
                  {adminView === 'tournaments' && (
                    <TournamentsView
                      db={db}
                      readOnly={mode === 'extra'}
                      onCreateTournament={handleCreateTournament}
                      onRecordResult={handleRecordTournamentResult}
                      onDeleteTournament={handleDeleteTournament}
                      onClickAd={handleClickAd}
                      onOpenAdDetail={openAdDetail}
                      onOpenAdsSpace={() => setAdminView('ads')}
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
                    <ClubsView
                      db={db}
                      role={mode}
                      scopedClubId={db.settings.activeClubManagerId || db.clubs[0]?.id}
                      onAddClub={handleAddClub}
                      onUpdateClub={handleUpdateClub}
                      onDeleteClub={handleDeleteClub}
                      onUpdateClubLocation={handleUpdateClubLocation}
                      prefillCoords={pendingClubCoords}
                      onConsumePrefillCoords={() => setPendingClubCoords(null)}
                    />
                  )}
                  {adminView === 'map_discovery' && mode === 'admin' && (
                    <AdminPlacesDiscoveryView
                      darkMode={db.settings.darkMode}
                      onPrefillAddClub={(coords) => {
                        setPendingClubCoords(coords);
                        setAdminView('clubs');
                      }}
                    />
                  )}
                  {adminView === 'holidays' && (
                    <HolidaysView
                      db={db}
                      role={mode}
                      activeClubId={db.settings.activeClubManagerId || db.clubs[0]?.id}
                      onAddHoliday={handleAddHoliday}
                      onDeleteHoliday={handleDeleteHoliday}
                      onUpdateClubHoliday={handleUpdateClubHoliday}
                      onToggleCoachHoliday={handleToggleCoachHoliday}
                    />
                  )}
                  {adminView === 'groups' && (
                    <GroupsView
                      db={db}
                      role={mode}
                      authorName={
                        mode === 'coach'
                          ? (db.coaches || []).find((c) => c.id === db.settings.activeCoachId)?.name || 'Coach'
                          : mode === 'club'
                          ? db.clubs.find((c) => c.id === db.settings.activeClubManagerId)?.managerName || 'Club'
                          : mode === 'extra'
                          ? 'Partenaire Extra'
                          : 'Administrateur'
                      }
                      onCreateGroup={handleCreateGroup}
                      onDeleteGroup={handleDeleteGroup}
                      onToggleJoinGroup={handleToggleJoinGroup}
                      onClickAd={handleClickAd}
                      onOpenAdDetail={openAdDetail}
                      onOpenAdsSpace={() => setAdminView('ads')}
                    />
                  )}
                  {adminView === 'feedback' && (
                    <FeedbackView
                      db={db}
                      role={mode}
                      authorName={
                        mode === 'coach'
                          ? (db.coaches || []).find((c) => c.id === db.settings.activeCoachId)?.name || 'Coach'
                          : mode === 'club'
                          ? db.clubs.find((c) => c.id === db.settings.activeClubManagerId)?.managerName || 'Club'
                          : mode === 'extra'
                          ? 'Partenaire Extra'
                          : 'Administrateur'
                      }
                      activeClubId={db.settings.activeClubManagerId || db.clubs[0]?.id}
                      onAddFeedback={handleAddFeedback}
                      onUpdateFeedback={handleUpdateFeedback}
                      onSuggestGroupFromFeedback={() => setAdminView('groups')}
                    />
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
                    onAddFeedback={handleAddFeedback}
                    onUpdateFeedback={handleUpdateFeedback}
                    onCreateGroup={handleCreateGroup}
                    onDeleteGroup={handleDeleteGroup}
                    onToggleJoinGroup={handleToggleJoinGroup}
                    onSubmitEnrollment={handleSubmitEnrollment}
                    onReviewEnrollment={handleReviewEnrollment}
                    onCreateAd={handleCreateAd}
                    onUpdateAd={handleUpdateAd}
                    onDeleteAd={handleDeleteAd}
                    onModerateAd={handleModerateAd}
                    onClickAd={handleClickAd}
                    onOpenAdDetail={openAdDetail}
                    initialEditAdId={pendingEditAdId}
                    onConsumeInitialEdit={() => setPendingEditAdId(null)}
                    onNotify={pushToast}
                    onChangeSeasonTheme={handleChangeSeasonTheme}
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

        {mode !== 'client' && (
          <MobileDock
            ariaLabel={`Navigation mobile ${mode}`}
            activeId={adminView}
            onSelect={(id) => {
              if (id === '__menu__') {
                setMobileMenuOpen(true);
              } else {
                closeAdDetail();
                setAdminView(id as WorkspaceView);
              }
            }}
            onCenterAction={() => {
              closeAdDetail();
              if (mode === 'admin') {
                setAdminView('groups');
              } else {
                setAdminView('feedback');
              }
            }}
            centerActionLabel={mode === 'admin' ? 'Créer un groupe' : 'Nouveau feedback'}
            items={
              mode === 'admin'
                ? [
                    { id: 'dashboard', label: 'Accueil', icon: LayoutDashboard },
                    { id: 'schedule', label: 'Planning', icon: CalendarDays },
                    { id: 'feedback', label: 'Feedbacks', icon: MessageSquarePlus },
                    { id: '__menu__', label: 'Menu', icon: Menu, badgeCount: unreadCount },
                  ]
                : mode === 'club'
                ? [
                    { id: 'organizer', label: 'Horaires', icon: CalendarClock },
                    { id: 'groups', label: 'Groupes', icon: UsersRound },
                    { id: 'holidays', label: 'Fériés', icon: Flag },
                    { id: '__menu__', label: 'Menu', icon: Menu, badgeCount: unreadCount },
                  ]
                : mode === 'extra'
                ? [
                    { id: 'ads', label: 'Ads', icon: Megaphone },
                    { id: 'extras', label: 'Extras', icon: Ticket },
                    { id: 'schedule', label: 'Planning', icon: CalendarDays },
                    { id: '__menu__', label: 'Menu', icon: Menu, badgeCount: unreadCount },
                  ]
                : [
                    { id: 'organizer', label: 'Horaires', icon: CalendarClock },
                    { id: 'groups', label: 'Groupes', icon: UsersRound },
                    { id: 'tracking', label: 'Suivi', icon: Activity },
                    { id: '__menu__', label: 'Menu', icon: Menu, badgeCount: unreadCount },
                  ]
            }
          />
        )}

        <Companion3D
          visible={companionOn}
          tip={companionTip}
          celebrationTrigger={celebrationTrigger}
          darkMode={db.settings.darkMode}
          onClose={() => handleUpdateSettings({ showCompanion: false })}
        />

        <Modal
          open={privacyModalOpen}
          onClose={() => setPrivacyModalOpen(false)}
          title="Clauses de confidentialité & protection des données"
          subtitle="Conformité Loi 18-07 · Accessible sur toute la plateforme PulseClub"
          maxWidth="max-w-2xl"
        >
          <div className="space-y-3">
            {PRIVACY_CLAUSES.map((clause) => (
              <div
                key={clause.id}
                className="rounded-2xl border border-petrol-900/10 bg-petrol-50/50 p-4 dark:border-white/10 dark:bg-white/5 space-y-1"
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display text-sm font-bold text-petrol-900 dark:text-white">
                    {clause.title}
                  </h3>
                  <span className="rounded-full bg-apricot-100 px-2.5 py-0.5 text-[11px] font-bold text-[#9A5B0B] shrink-0">
                    Obligatoire
                  </span>
                </div>
                <p className="text-xs font-semibold text-petrol-700 dark:text-apricot-300">
                  {clause.summary}
                </p>
                <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                  {clause.detail}
                </p>
              </div>
            ))}
          </div>
        </Modal>

        <Modal
          open={accountModalOpen}
          onClose={() => setAccountModalOpen(false)}
          title="Compte Google & Cloud Firebase"
          subtitle="Synchronisez vos clubs, groupes, publicités et retours sur Firestore"
          maxWidth="max-w-md"
        >
          <div className="space-y-4">
            {user ? (
              <>
                <div className="flex items-center gap-3 rounded-2xl bg-petrol-50/70 p-3.5 dark:bg-white/5">
                  {user.photoURL ? (
                    <img
                      src={user.photoURL}
                      alt=""
                      className="h-12 w-12 rounded-full object-cover ring-2 ring-apricot-400"
                    />
                  ) : (
                    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-petrol-800 text-apricot-400 font-bold">
                      {(user.displayName || user.email || 'U')[0].toUpperCase()}
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="font-display text-sm font-bold text-petrol-900 dark:text-white truncate">
                      {user.displayName || 'Utilisateur PulseClub'}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-300 truncate">
                      {user.email}
                    </p>
                    <p className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                      {isAdmin ? 'Administrateur vérifié' : 'Compte membre vérifié'}
                    </p>
                  </div>
                </div>

                {isAdmin && (
                  <button
                    type="button"
                    disabled={syncingSeed}
                    onClick={async () => {
                      setSyncingSeed(true);
                      try {
                        const created = await seedClubsCatalogOnce(user, db.clubs);
                        pushToast(
                          created > 0
                            ? `${created} club(s) publié(s) dans Cloud Firestore.`
                            : 'Tous les clubs sont déjà présents dans Cloud Firestore.',
                          'success'
                        );
                      } catch (err) {
                        pushToast(
                          isQuotaExceededError(err)
                            ? 'Quota Firestore dépassé pour aujourd’hui.'
                            : 'Impossible de publier les clubs pour le moment.',
                          'error'
                        );
                      } finally {
                        setSyncingSeed(false);
                      }
                    }}
                    className="btn-amber w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-full bg-apricot-500 px-5 text-sm font-bold text-petrol-950 hover:bg-apricot-400 disabled:opacity-60 cursor-pointer"
                  >
                    <Cloud className="h-4 w-4" />
                    <span>
                      {syncingSeed ? 'Synchronisation…' : 'Publier les clubs dans le Cloud'}
                    </span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={async () => {
                    await signOutUser();
                    setAccountModalOpen(false);
                    pushToast('Déconnecté du compte Cloud.', 'info');
                  }}
                  className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-full border border-rose-200 bg-rose-50 px-5 text-sm font-bold text-rose-700 hover:bg-rose-100 cursor-pointer dark:border-rose-500/30 dark:bg-rose-950/40 dark:text-rose-200"
                >
                  <LogOut className="h-4 w-4" />
                  <span>Se déconnecter</span>
                </button>
              </>
            ) : (
              <>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  L’application fonctionne hors-ligne par défaut. Connectez-vous avec Google pour activer la sauvegarde Cloud Firestore de vos clubs, feedbacks, groupes, publicités et métadonnées d’inscription.
                </p>
                {authError && (
                  <p className="rounded-xl bg-rose-50 border border-rose-200 px-3 py-2 text-xs text-rose-700">
                    {authError}
                  </p>
                )}
                <button
                  type="button"
                  disabled={signingIn}
                  onClick={async () => {
                    const signedUser = await signInWithGoogle(mode);
                    if (signedUser) {
                      pushToast(`Connecté en tant que ${signedUser.displayName || signedUser.email}.`);
                    }
                  }}
                  className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 rounded-full bg-petrol-800 px-5 text-sm font-bold text-white hover:bg-petrol-700 disabled:opacity-60 cursor-pointer"
                >
                  <LogIn className="h-4 w-4 text-apricot-400" />
                  <span>{signingIn ? 'Connexion…' : 'Continuer avec Google'}</span>
                </button>
              </>
            )}
          </div>
        </Modal>

        <OfflineBanner />
        <ToastHost
          toasts={toasts}
          onDismiss={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))}
        />
          </div>
        </div>
      </MotionConfig>
    </APIProvider>
  );
}
