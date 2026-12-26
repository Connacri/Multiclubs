import { isMemberInClub } from './utils/affiliations';
import { getTodayIsoLocal } from './utils/smartReminders';
/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import {
  Activity,
  Award,
  Banknote,
  Bell,
  Building2,
  CalendarClock,
  CalendarDays,
  ChevronDown,
  Cloud,
  Compass,
  CreditCard,
  Database,
  Dumbbell,
  Eye,
  Flag,
  Flame,
  GraduationCap,
  Info,
  LayoutDashboard,
  Lock,
  MapPin,
  Megaphone,
  Menu,
  MessageSquarePlus,
  MoreVertical,
  Palette,
  Printer,
  QrCode,
  RefreshCw,
  Search,
  Settings,
  ShieldCheck,
  ShoppingBag,
  SlidersHorizontal,
  Sparkles,
  Ticket,
  Trophy,
  UserCog,
  UserPlus,
  Users,
  UsersRound,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import type {
  AdCampaign,
  AdStatus,
  AppNotification,
  AppRole,
  AppSettings,
  AttendanceStatus,
  BodyZoneId,
  CatalogItem,
  CatalogOrderStatus,
  ClientView,
  Club,
  ClubRoleRequest,
  RoleChangeRequest,
  CoachNote,
  CoachProfile,
  CourtReservation,
  DailyClosing,
  Discipline,
  DisciplinePact,
  ScheduleEvent,
  EcoWattsLog,
  EnrollmentApplication,
  FamilyMember,
  FeedbackItem,
  HappyHourConfig,
  Holiday,
  InterestGroup,
  LoyaltyRewardRecord,
  MatchProposal,
  Member,
  MembershipCoachingRequest,
  MembershipPlanType,
  ModerationStatus,
  PaymentMethod,
  PersonalRecord,
  PulseClubDatabase,
  SeasonEventTheme,
  TimeCapsule,
  Tournament,
  TrainingPlanItem,
} from './types/pulseclub';
import { CLUB_IMAGES, DEFAULT_PLANS } from './data/seedData';
import {
  addDays,
  calculateCashChange,
  calculateExtraTotal,
  canRegisterForEvent,
  computeMemberStatus,
  countConsecutiveAbsences,
  detectScheduleConflicts,
  findMemberEventConflicts,
  formatCurrency,
  generateCode,
  getPlanById,
  validatePrepaidDebit,
  validateTimeRange,
} from './utils/logic';
import {
  clearLocalDatabase,
  loadLocalDatabase,
  resetLocalDatabase,
  saveLocalDatabase,
  setActiveStorageScope,
} from './utils/localDb';
import {
  getStorageScopeKey,
} from './utils/profileIsolation';
import {
  buildScopedSettingsPatch,
  resolveUnifiedSessionScope,
} from './utils/identityModel';
import { isAutoDarkMode } from './utils/theme';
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
import { ClubsView, type PrefillClubCoords } from './components/admin/ClubsView';
import { ClubsMapView } from './components/shared/ClubsMapView';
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
import { ProfileHomeAds } from './components/shared/AdSlotBanner';
import { TimedAdOverlay } from './components/shared/TimedAdOverlay';
import { RoleAssistantModal, type RoleRequestPayload } from './components/shared/RoleAssistantModal';
import {
  UnifiedMembershipRequestModal,
  type UnifiedMembershipRequestPayload,
} from './components/shared/UnifiedMembershipRequestModal';
import type { ClubReviewOptions } from './components/shared/MembershipRequestsQueue';
import {
  REQUEST_KIND_META,
  applyClubSlotApproval,
  attachPersonalCoachToMember,
  resolveClubReviewStatus,
} from './utils/membershipRequests';
import { PrintableListsView } from './components/admin/PrintableListsView';
import { PRIVACY_CLAUSES, buildDefaultEnrollments } from './data/privacyClauses';
import { AD_FORBIDDEN_REASON, buildDefaultAds, canRoleCreateAds } from './data/adsConfig';
import { getClubLogo, getCoachAvatar } from './utils/seasons';
import { recordMatchResult } from './utils/tournaments';
import { useFirebase } from './contexts/FirebaseContext';
import { isQuotaExceededError } from './lib/firebase';
import {
  deleteAdFromCloud,
  deleteClubFromCloud,
  deleteClubRoleRequestFromCloud,
  deleteGroupFromCloud,
  deleteHolidayFromCloud,
  deleteRoleRequestFromCloud,
  deleteScheduleEventFromCloud,
  deleteTournamentFromCloud,
  saveAdToCloud,
  saveAuditLogToCloud,
  saveClubRoleRequestToCloud,
  saveClubToCloud,
  saveCoachToCloud,
  saveEnrollmentMetadataToCloud,
  saveFeedbackToCloud,
  saveGroupToCloud,
  saveHolidayToCloud,
  saveMembershipRequestToCloud,
  saveRoleRequestToCloud,
  saveScheduleEventToCloud,
  saveTournamentToCloud,
  subscribeCatalogItems,
  subscribeClubRoleRequests,
  subscribeFeatureVisibility,
  subscribeMembershipRequests,
  subscribePublicAds,
  fetchAccessibleClubs,
  subscribePublicClubs,
  subscribePublicScheduleEvents,
  subscribePublicTournaments,
  subscribeRoleRequests,
  saveFeatureVisibilityToCloud,
  updateAdStatusInCloud,
  updateCatalogOrderStatusCloud,
  updateClubRoleRequestStatusInCloud,
  updateMembershipRequestStatusInCloud,
  updateRoleRequestStatusInCloud,
  updateUserPreferredRoleByAdmin,
} from './lib/firestoreSync';
import {
  appendAuditLogEntry,
  createAuditLogEntry,
  type CreateAuditLogInput,
} from './utils/auditLog';
import { AuthModal } from './components/shared/AuthModal';
import { ProfileManagerView } from './components/shared/ProfileManagerView';
import { CatalogView, type CatalogOrderPayload } from './components/shared/CatalogView';
import { KioskView } from './components/admin/KioskView';
import { CashRegisterView } from './components/admin/CashRegisterView';
import { TrainingLogView } from './components/shared/TrainingLogView';
import { ChallengesView } from './components/shared/ChallengesView';
import { InnovationHubView } from './components/innovation/InnovationHubView';
import { TutorialHubView } from './components/shared/TutorialHubView';
import { AboutForslogView } from './components/shared/AboutForslogView';
import { PulseClubLogo } from './components/shared/PulseClubLogo';
import { VisitorVotesPanel } from './components/shared/VisitorVotesPanel';
import { PublicProfilePreview } from './components/shared/PublicProfilePreview';
import {
  CoachHubView,
  type PublishMasterclassPayload,
  type SubmitCoachApplicationPayload,
} from './components/panels/CoachHubView';
import {
  buildMasterclassAdCampaign,
  findMatchingClubsForDiscipline,
  findMatchingMembersForDiscipline,
} from './utils/coachMarketplace';
import { PublicVisitorShell } from './components/public/PublicVisitorShell';
import { LanguageSwitcher } from './components/shared/LanguageSwitcher';
import { useI18n } from './i18n/I18nContext';
import { LOCALES } from './i18n/types';
import { CommandPalette } from './components/shared/CommandPalette';
import { AppearanceStudioModal } from './components/shared/AppearanceSelector';
import { FullscreenQrModal } from './components/shared/FullscreenQrModal';
import { IntuitiveAssistantBar } from './components/shared/IntuitiveAssistantBar';
import { computeMemberLoyaltyBalance } from './components/shared/LoyaltyPanel';
import { generateSmartReminders, sendBrowserNotification } from './utils/smartReminders';
import { createSyncTask, flushSyncQueue } from './utils/offlineQueue';
import {
  buildFlashCourtSlots,
  createEmptyZoneLevels,
  rollMutantRule,
} from './utils/futureLab';
import {
  applyCalmModeClass,
  computeKiboPillars,
  isCalmModeEnabled,
} from './utils/psychology';
import {
  GUERRILLA_SPOTS,
  loadJoyLabState,
  playJoyChime,
  saveJoyLabState,
} from './utils/joyLab';
import {
  FOUNDER_PREVIEW_ROLES,
  ROLE_DEFAULT_VIEW,
  ROLE_LABELS,
  canActivateRoleDirectly,
  canManageScheduleAndTournaments,
  canSwitchToRole,
  filterNotificationsForRole,
  getSafeWorkspaceView,
  isWorkspaceViewAllowed,
  normalizeActiveRole,
  resolveEffectiveRole,
  type WorkspaceView,
} from './utils/roleAccess';
import {
  canSyncClubRecordToCloud,
  checkClubOwnership,
  resolveSafeManagedClubId,
} from './utils/clubIsolation';
import { groupDrawerNavItems } from './utils/drawerNavigation';
import { scopeDatabaseForClub, backfillClubOwners } from './utils/clubScope';
import { mergeExchangeNotifications } from './utils/exchangeNotifications';
import { repairClubOwner, sendClubNotices, subscribeClubExchange, type ClubNotice, type ClubStage, type StageApplication } from './lib/clubExchange';
import { ClubStagesPanel } from './components/panels/ClubStagesPanel';
import { reconcileRoleNotifications } from './utils/roleNotifications';
import { buildMemberNotices, expandDateRange } from './utils/clubCalendar';
import { dedupeImport, type ImportedMemberRow } from './utils/memberImport';
import { ClubCalendarPanel, type SessionChange } from './components/admin/ClubCalendarPanel';
import {
  MONTHLY_UPDATE_INTERVAL_DAYS,
  PRIMARY_ADMIN_EMAIL,
  buildGovernanceSummary,
  getFreshnessMeta,
} from './utils/governance';
import { GovernanceView, type GovernanceTab } from './components/admin/GovernanceView';
import { FounderFeatureVisibilityPanel } from './components/admin/FounderFeatureVisibilityPanel';
import { FounderDataManagerView } from './components/admin/FounderDataManagerView';
import { FreshnessBadge } from './components/shared/FreshnessBadge';
import {
  PendingRequestsHeaderBell,
  PendingRequestsHomeBanner,
} from './components/shared/PendingRequestsWidgets';
import {
  buildPendingApprovalsSummary,
  type PendingApprovalItem,
} from './utils/pendingApprovals';
import { CoCreationBanner } from './components/shared/CoCreationBanner';
import {
  CoCreationPage,
  type CoCreationSubmission,
} from './components/shared/CoCreationPage';
import {
  applyRoleRequestModeration,
  deleteLinkedRoleRequest,
  isClubDossierComplete,
  markMatchingPendingRoleRequestValidated,
  matchesRoleRequestUser,
  resolveApprovedRoleForUser,
  upsertSingleRoleRequest,
} from './utils/roleRequestLogic';
import { useAutoCompactMobileButtons } from './utils/mobileCompactButtons';
import {
  isFeatureVisibleForRole,
  sanitizeFeatureVisibility,
} from './utils/featureVisibility';
import type { FeatureVisibilityConfig } from './types/pulseclub';

function getSafeMembershipPlan(
  plans: PulseClubDatabase['plans'] | null | undefined,
  planId: MembershipPlanType
) {
  const validPlans = (Array.isArray(plans) ? plans : [])
    .filter((plan) =>
      Boolean(
        plan && plan.id && plan.label &&
        Number.isFinite(Number(plan.price)) && Number(plan.price) >= 0 &&
        Number.isFinite(Number(plan.durationDays)) && Number(plan.durationDays) > 0
      )
    )
    .map((plan) => ({
      ...plan,
      price: Number(plan.price),
      durationDays: Number(plan.durationDays),
    }));
  return getPlanById(validPlans.length > 0 ? validPlans : DEFAULT_PLANS, planId);
}

const ADMIN_NAV: {
  id: WorkspaceView;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'dashboard', label: 'Tableau de bord', icon: LayoutDashboard },
  { id: 'governance', label: 'Gouvernance & Alertes', icon: ShieldCheck },
  { id: 'feature_visibility', label: 'Onglets & Features', icon: SlidersHorizontal },
  { id: 'founder_data', label: 'Données & Référentiels', icon: Database },
  { id: 'organizer', label: 'Horaires & Coachs', icon: CalendarClock },
  { id: 'enrollments', label: 'Inscriptions & Assur.', icon: ShieldCheck },
  { id: 'groups', label: 'Groupes & Cercles', icon: UsersRound },
  { id: 'badges', label: 'Badges & Niveaux', icon: Award },
  { id: 'tournaments', label: 'Tournois & Brackets', icon: Trophy },
  { id: 'members', label: 'Adhérents', icon: Users },
  { id: 'prints', label: 'Listes imprimables', icon: Printer },
  { id: 'extras', label: 'Extras & Séances', icon: Ticket },
  { id: 'catalog', label: 'Catalogue', icon: ShoppingBag },
  { id: 'ads', label: 'Publicités & Ads', icon: Megaphone },
  { id: 'schedule', label: 'Planning & Tournois', icon: CalendarDays },
  { id: 'tracking', label: 'Présences & Perf.', icon: Activity },
  { id: 'payments', label: 'Paiements & Cartes', icon: CreditCard },
  { id: 'cash_register', label: 'Caisse & Z du jour', icon: Banknote },
  { id: 'training', label: 'Carnet entraînement', icon: Dumbbell },
  { id: 'challenges', label: 'Défis inter-clubs', icon: Flame },
  { id: 'innovation', label: 'Labo Innovation', icon: Sparkles },
  { id: 'tutorial', label: 'Tutoriel complet', icon: GraduationCap },
  { id: 'clubs', label: 'Clubs & Salles', icon: Building2 },
  { id: 'map_discovery', label: 'Découverte OSM', icon: Compass },
  { id: 'kiosk', label: 'Mode Kiosque', icon: QrCode },
  { id: 'holidays', label: 'Jours fériés DZ', icon: Flag },
  { id: 'coach_hub', label: 'Coachs & Stages', icon: UserPlus },
  { id: 'feedback', label: 'Feedbacks & Avis', icon: MessageSquarePlus },
  { id: 'notifications', label: 'Notifications', icon: Bell },
  { id: 'profile', label: 'Profil & Admins', icon: UserCog },
  { id: 'settings', label: 'Paramètres & Offline', icon: Settings },
  { id: 'about', label: 'À propos & Contact', icon: Info },
];

const CLUB_NAV: {
  id: WorkspaceView;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'organizer', label: 'Horaires du club', icon: CalendarClock },
  { id: 'coach_hub', label: 'Recrutement & Stages', icon: UserPlus },
  { id: 'kiosk', label: 'Mode Kiosque', icon: QrCode },
  { id: 'cash_register', label: 'Caisse & Z du jour', icon: Banknote },
  { id: 'groups', label: 'Groupes & Cercles', icon: UsersRound },
  { id: 'badges', label: 'Badges & Niveaux', icon: Award },
  { id: 'ads', label: 'Publicités & Ads', icon: Megaphone },
  { id: 'prints', label: 'Listes imprimables', icon: Printer },
  { id: 'tournaments', label: 'Tournois & Compétitions', icon: Trophy },
  { id: 'training', label: 'Carnet entraînement', icon: Dumbbell },
  { id: 'holidays', label: 'Calendrier du club', icon: Flag },
  { id: 'members', label: 'Adhérents', icon: Users },
  { id: 'extras', label: 'Extras & Séances', icon: Ticket },
  { id: 'catalog', label: 'Catalogue', icon: ShoppingBag },
  { id: 'tracking', label: 'Présences & Perf.', icon: Activity },
  { id: 'clubs', label: 'Mon club & Carte', icon: Building2 },
  { id: 'feedback', label: 'Feedbacks & Avis', icon: MessageSquarePlus },
  { id: 'notifications', label: 'Notifications', icon: Bell },
  { id: 'tutorial', label: 'Tutoriel complet', icon: GraduationCap },
  { id: 'profile', label: 'Profil & Rôles', icon: UserCog },
  { id: 'about', label: 'À propos & Contact', icon: Info },
];

const COACH_NAV: {
  id: WorkspaceView;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'organizer', label: 'Mes horaires', icon: CalendarClock },
  { id: 'clubs', label: 'Carte & Clubs', icon: MapPin },
  { id: 'coach_hub', label: 'Intégrer club & Stages', icon: UserPlus },
  { id: 'training', label: 'Carnet entraînement', icon: Dumbbell },
  { id: 'challenges', label: 'Défis inter-clubs', icon: Flame },
  { id: 'catalog', label: 'Catalogue', icon: ShoppingBag },
  { id: 'groups', label: 'Groupes & Cercles', icon: UsersRound },
  { id: 'badges', label: 'Badges & Niveaux', icon: Award },
  { id: 'ads', label: 'Publicités & Ads', icon: Megaphone },
  { id: 'prints', label: 'Listes imprimables', icon: Printer },
  { id: 'tournaments', label: 'Tournois & Brackets', icon: Trophy },
  { id: 'holidays', label: 'Jours fériés DZ', icon: Flag },
  { id: 'tracking', label: 'Présences & Perf.', icon: Activity },
  { id: 'feedback', label: 'Feedbacks & Avis', icon: MessageSquarePlus },
  { id: 'notifications', label: 'Notifications', icon: Bell },
  { id: 'tutorial', label: 'Tutoriel complet', icon: GraduationCap },
  { id: 'profile', label: 'Profil & Rôles', icon: UserCog },
  { id: 'about', label: 'À propos & Contact', icon: Info },
];

const VISITOR_NAV: {
  id: WorkspaceView;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'schedule', label: 'Planning public', icon: CalendarDays },
  { id: 'tournaments', label: 'Tournois', icon: Trophy },
  { id: 'catalog', label: 'Catalogue', icon: ShoppingBag },
  { id: 'ads', label: 'Publicités & Offres', icon: Megaphone },
  { id: 'feedback', label: 'Votes & Feedbacks', icon: MessageSquarePlus },
  { id: 'notifications', label: 'Notifications', icon: Bell },
  { id: 'tutorial', label: 'Tutoriel complet', icon: GraduationCap },
  { id: 'profile', label: 'Mon profil & Statut', icon: UserCog },
  { id: 'about', label: 'À propos & Contact', icon: Info },
];

export default function App() {
  useAutoCompactMobileButtons();
  const {
    user,
    authReady,
    isAdmin,
    isPrimaryAdmin,
    adminResolved,
    userPreferredRole,
    userPreferredRoleResolved,
  } = useFirebase();
  const { locale, setLocale, isRtl } = useI18n();
  const [accountModalOpen, setAccountModalOpen] = useState(false);
  const [db, setDb] = useState<PulseClubDatabase | null>(null);
  const [mode, setMode] = useState<AppRole>('visiteur');
  const [adminView, setAdminView] = useState<WorkspaceView>('schedule');
  const lastPrivateViewRef = useRef<WorkspaceView>('schedule');
  const [clientView, setClientView] = useState<ClientView>('home');
  const autoRoleAppliedUidRef = useRef<string | null>(null);
  const recentlyCreatedClubIdsRef = useRef<Set<string>>(new Set());
  const [selectedClubId, setSelectedClubId] = useState<string>('all');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileHeaderMenuOpen, setMobileHeaderMenuOpen] = useState(false);
  const mobileHeaderMenuRef = useRef<HTMLDivElement | null>(null);
  const [showNewMemberModal, setShowNewMemberModal] = useState(false);
  const [privacyModalOpen, setPrivacyModalOpen] = useState(false);
  const [syncModalOpen, setSyncModalOpen] = useState(false);
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
  const [appearanceModalOpen, setAppearanceModalOpen] = useState(false);
  const [fullscreenQrOpen, setFullscreenQrOpen] = useState(false);
  const [roleAssistantOpen, setRoleAssistantOpen] = useState(false);
  const [membershipModalOpen, setMembershipModalOpen] = useState(false);
  const [pendingPublicCoachId, setPendingPublicCoachId] = useState<string | null>(null);
  const [pendingRequestCoachId, setPendingRequestCoachId] = useState<string | null>(null);
  const [governanceInitialTab, setGovernanceInitialTab] = useState<GovernanceTab | null>(null);
  const [coachHubInitialManagerTab, setCoachHubInitialManagerTab] = useState<
    'applications' | 'suggestions' | 'requests' | null
  >(null);
  const [coachHubInitialCoachTab, setCoachHubInitialCoachTab] = useState<
    'join' | 'profile' | 'slots' | 'masterclass' | 'requests' | null
  >(null);
  const [coCreationOpen, setCoCreationOpen] = useState<boolean>(() => {
    try {
      return window.location.hash === '#co-creation';
    } catch {
      return false;
    }
  });
  useEffect(() => {
    const syncHash = () => {
      setCoCreationOpen(window.location.hash === '#co-creation');
    };
    window.addEventListener('hashchange', syncHash);
    return () => window.removeEventListener('hashchange', syncHash);
  }, []);
  const openCoCreationPage = () => {
    setCoCreationOpen(true);
    try {
      if (window.location.hash !== '#co-creation') {
        window.history.pushState(null, '', '#co-creation');
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch {
      // ignore
    }
  };
  const closeCoCreationPage = () => {
    setCoCreationOpen(false);
    try {
      if (window.location.hash === '#co-creation') {
        window.history.pushState(null, '', window.location.pathname + window.location.search);
      }
    } catch {
      // ignore
    }
  };
  const [essentialNavOnly, setEssentialNavOnly] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem('pulseclub_essential_nav_v1') !== '0';
    } catch {
      return true;
    }
  });
  const [openNavGroups, setOpenNavGroups] = useState<Record<string, boolean>>({
    pilotage: true,
    planning: true,
    boutique: true,
    suivi: false,
  });
  const [syncingQueue, setSyncingQueue] = useState(false);
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [celebrationTrigger, setCelebrationTrigger] = useState(0);

  const pushToast = useCallback((text: string, tone: ToastMessage['tone'] = 'success') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { id, text, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  // Load strictly isolated IndexedDB / localStorage database per authenticated account (or 'anon')
  const loadedScopeRef = useRef<string | null>(null);
  const currentScopeKey = getStorageScopeKey(authReady ? user?.uid : null);

  useEffect(() => {
    if (!authReady) return;
    let active = true;
    const scopeKey = getStorageScopeKey(user?.uid);
    const scopeChanged = loadedScopeRef.current !== null && loadedScopeRef.current !== scopeKey;
    loadedScopeRef.current = scopeKey;
    setActiveStorageScope(scopeKey);

    if (scopeChanged) {
      // Immediately clear transient UI/entity refs when switching accounts or signing out.
      autoRoleAppliedUidRef.current = null;
      recentlyCreatedClubIdsRef.current.clear();
      smartRemindersScannedRef.current = false;
      autoPushedClubReqIdsRef.current.clear();
      seenClubReqSigsRef.current.clear();
      clubReqSubErrorShownRef.current = false;
      setSelectedAdId(null);
      setPendingEditAdId(null);
      setPendingPublicCoachId(null);
      setPendingRequestCoachId(null);
      setSelectedClubId('all');
      setShowNewMemberModal(false);
      setDb(null);
    }

    loadLocalDatabase(scopeKey).then((loaded) => {
      if (!active || loadedScopeRef.current !== scopeKey) return;
      const isCleared = Boolean(loaded.settings.isClearedEmpty);
      const needsSeedPersist =
        !isCleared &&
        (!Array.isArray(loaded.enrollments) || !Array.isArray(loaded.ads));
      const hydrated: PulseClubDatabase = {
        ...loaded,
        enrollments: isCleared
          ? []
          : Array.isArray(loaded.enrollments)
          ? loaded.enrollments
          : buildDefaultEnrollments(loaded.members),
        ads: isCleared
          ? []
          : Array.isArray(loaded.ads)
          ? loaded.ads
          : buildDefaultAds(),
      };
      if (needsSeedPersist) {
        void saveLocalDatabase(hydrated, scopeKey);
      }
      setDb(hydrated);
      // Never restore the hidden 'admin' role from local storage before Firebase confirms admin claims.
      const initialRole = resolveEffectiveRole(hydrated.settings.activeRole, false);
      setMode(initialRole);
      if (initialRole !== 'client') {
        setAdminView(ROLE_DEFAULT_VIEW[initialRole]);
      }
    });
    return () => {
      active = false;
    };
  }, [authReady, currentScopeKey, user?.uid]);

  // Auto-detect verified admins and apply the account's Cloud role (new non-admins start as 'visiteur').
  useEffect(() => {
    if (!user) {
      autoRoleAppliedUidRef.current = null;
      if (mode !== 'visiteur') {
        setMode('visiteur');
        setAdminView(ROLE_DEFAULT_VIEW.visiteur);
      }
      return;
    }
    if (!authReady || !adminResolved || !userPreferredRoleResolved || !db) return;
    if (isAdmin) {
      if (autoRoleAppliedUidRef.current !== user.uid) {
        autoRoleAppliedUidRef.current = user.uid;
        setMode('admin');
        setAdminView('dashboard');
      }
      return;
    }
    if (autoRoleAppliedUidRef.current !== user.uid) {
      autoRoleAppliedUidRef.current = user.uid;
      const approvedFromRequests = resolveApprovedRoleForUser(
        db.roleRequests || [],
        db.clubRoleRequests || [],
        { userId: user.uid, email: user.email }
      );
      const preferredCandidate =
        approvedFromRequests || userPreferredRole || 'visiteur';
      const nextRole = resolveEffectiveRole(preferredCandidate, false);
      setMode(nextRole);
      if (nextRole === 'client') {
        setClientView('home');
      } else {
        setAdminView(ROLE_DEFAULT_VIEW[nextRole]);
      }
      setDb((prev) => {
        if (!prev || prev.settings.activeRole === nextRole) return prev;
        const patch = buildScopedSettingsPatch(prev.settings, nextRole, { isAdmin: false });
        const nextDb = {
          ...prev,
          settings: { ...prev.settings, ...patch },
        };
        void saveLocalDatabase(nextDb);
        return nextDb;
      });
    } else if (mode === 'admin') {
      setMode('visiteur');
      setAdminView(ROLE_DEFAULT_VIEW.visiteur);
    }
  }, [user, authReady, adminResolved, isAdmin, userPreferredRole, userPreferredRoleResolved, mode, db]);

  // Enforce per-role workspace view allowlists and retire legacy 'extra' workspace mode.
  useEffect(() => {
    if (mode === 'extra') {
      const normalized = normalizeActiveRole(mode);
      setMode(normalized);
      setAdminView(ROLE_DEFAULT_VIEW.visiteur);
      return;
    }
    if (mode !== 'client') {
      if ((adminView === 'founder_data' || adminView === 'feature_visibility') && !isPrimaryAdmin) {
        setAdminView('dashboard');
      } else if (!isWorkspaceViewAllowed(mode, adminView)) {
        setAdminView(getSafeWorkspaceView(mode, adminView));
      }
    }
  }, [mode, adminView, isPrimaryAdmin]);

  // Close mobile header overflow menu on navigation, Escape, or outside click.
  useEffect(() => {
    setMobileHeaderMenuOpen(false);
  }, [mode, adminView, clientView, mobileMenuOpen]);

  useEffect(() => {
    if (!mobileHeaderMenuOpen) return;
    const handlePointerDown = (e: MouseEvent) => {
      if (mobileHeaderMenuRef.current && !mobileHeaderMenuRef.current.contains(e.target as Node)) {
        setMobileHeaderMenuOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileHeaderMenuOpen(false);
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [mobileHeaderMenuOpen]);

  // Automatic dark/light theme based on local time (dark: 19:00–06:59)
  const [autoDarkMode, setAutoDarkMode] = useState<boolean>(() => isAutoDarkMode());

  useEffect(() => {
    const syncTimeTheme = () => {
      const next = isAutoDarkMode();
      setAutoDarkMode((prev) => (prev === next ? prev : next));
    };
    syncTimeTheme();
    const interval = window.setInterval(syncTimeTheme, 60_000);
    const onVisibility = () => {
      if (document.visibilityState === 'visible') syncTimeTheme();
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  // Sync automatic time-based dark class onto <html> and keep db.settings.darkMode aligned
  useEffect(() => {
    document.documentElement.classList.toggle('dark', autoDarkMode);
    applyCalmModeClass(isCalmModeEnabled());
    if (db && db.settings.darkMode !== autoDarkMode) {
      setDb((prev) =>
        prev && prev.settings.darkMode !== autoDarkMode
          ? { ...prev, settings: { ...prev.settings, darkMode: autoDarkMode } }
          : prev
      );
    }
  }, [autoDarkMode, db?.settings.darkMode]);

  const [selectedAdId, setSelectedAdId] = useState<string | null>(null);
  const [pendingEditAdId, setPendingEditAdId] = useState<string | null>(null);
  const [deepLinkChecked, setDeepLinkChecked] = useState(false);
  const [pendingClubCoords, setPendingClubCoords] = useState<PrefillClubCoords | null>(null);


  // Wire physical QR Guerrilla sticker deep links (?guerrilla=<spotId>)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const spotId = params.get('guerrilla');
    if (!spotId) return;
    const spot = GUERRILLA_SPOTS.find((s) => s.id === spotId);
    params.delete('guerrilla');
    const nextSearch = params.toString();
    const cleanUrl = `${window.location.pathname}${nextSearch ? `?${nextSearch}` : ''}${window.location.hash}`;
    window.history.replaceState({}, '', cleanUrl);
    if (!spot) return;
    const state = loadJoyLabState();
    if (!state.unlockedSpotIds.includes(spot.id)) {
      saveJoyLabState({
        ...state,
        unlockedSpotIds: [...state.unlockedSpotIds, spot.id],
      });
      playJoyChime('unlock');
      pushToast(`QR Guerrilla débloqué : ${spot.challengeTitle} · ${spot.secretReward}`, 'success');
    } else {
      playJoyChime('sparkle');
      pushToast(`Sticker déjà débloqué : ${spot.challengeTitle}`, 'info');
    }
  }, [pushToast]);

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

  // Append-only Founder audit event (StrictMode-safe: side-effect outside setDb updater)
  const emitAudit = useCallback(
    (
      input: Omit<CreateAuditLogInput, 'actorUid' | 'actorEmail' | 'actorName' | 'actorRole'>
    ) => {
      const actorName =
        user?.displayName ||
        user?.email?.split('@')[0] ||
        (isPrimaryAdmin
          ? 'Founder'
          : mode === 'club'
          ? 'Responsable Club'
          : mode === 'coach'
          ? 'Coach'
          : mode === 'client'
          ? 'Adhérent'
          : 'Visiteur');
      const clubName =
        input.clubName ||
        (input.clubId ? db?.clubs.find((c) => c.id === input.clubId)?.name : undefined);
      const entry = createAuditLogEntry({
        ...input,
        clubName,
        actorUid: user?.uid,
        actorEmail: user?.email || undefined,
        actorName,
        actorRole: mode,
      });
      setDb((prev) => {
        if (!prev) return prev;
        const next = appendAuditLogEntry(prev, entry);
        void saveLocalDatabase(next);
        return next;
      });
      if (user && user.emailVerified) {
        void saveAuditLogToCloud(user, entry).catch(() => {
          // Best-effort cloud replication; local audit entry is already saved.
        });
      }
    },
    [db?.clubs, isPrimaryAdmin, mode, user]
  );

  const dbHydrated = Boolean(db);
  // Real-time Firestore listener for clubs (read-only, bounded limit)
  useEffect(() => {
    if (!dbHydrated || !authReady || !user || !adminResolved) return;
    let active = true;

    const applyRemoteClubs = (remoteClubs: Club[]) => {
      if (!active || !remoteClubs.length) return;
      setDb((prev) => {
        if (!prev) return prev;
        const localById = new Map(prev.clubs.map((c) => [c.id, c]));
        const mergedMap = new Map<string, Club>(localById);
        remoteClubs.forEach((rc) => {
          const existing = localById.get(rc.id);
          mergedMap.set(
            rc.id,
            existing
              ? {
                  ...existing,
                  ...rc,
                  logoUrl: existing.logoUrl || rc.logoUrl,
                  imageUrl: existing.imageUrl || rc.imageUrl,
                }
              : rc
          );
        });
        const mergedClubs = Array.from(mergedMap.values());
        const currentMgrId = prev.settings.activeClubManagerId;
        const nextSafeMgrId = resolveSafeManagedClubId(mergedClubs, {
          role: mode,
          isAdmin,
          userUid: user?.uid,
          activeClubId: currentMgrId,
        });
        const nextSettings =
          nextSafeMgrId && nextSafeMgrId !== currentMgrId
            ? { ...prev.settings, activeClubManagerId: nextSafeMgrId }
            : prev.settings;
        const next = { ...prev, clubs: mergedClubs, settings: nextSettings };
        void saveLocalDatabase(next);
        return next;
      });
    };

    const unsub = subscribePublicClubs(
      (remoteClubs) => applyRemoteClubs(remoteClubs),
      () => {
        // If admin listener fails (e.g. claims lag), fall back to public clubs query
        if (!isAdmin) return;
        void fetchAccessibleClubs(user, false, 50)
          .then((list) => applyRemoteClubs(list))
          .catch(() => {
            // Offline / quota fallback keeps local clubs functional
          });
      },
      50,
      { user, isAdmin }
    );
    return () => {
      active = false;
      unsub();
    };
  }, [dbHydrated, authReady, user?.uid, isAdmin, adminResolved]);

  // Real-time Firestore listener for public schedule events (read-only, bounded limit)
  useEffect(() => {
    if (!dbHydrated || !authReady || !user) return;
    const unsub = subscribePublicScheduleEvents(
      (remoteEvents) => {
        if (!remoteEvents.length) return;
        setDb((prev) => {
          if (!prev || prev.settings.isClearedEmpty) return prev;
          const localById = new Map(prev.events.map((e) => [e.id, e]));
          const mergedMap = new Map(localById);
          remoteEvents.forEach((re) => {
            const existing = localById.get(re.id);
            mergedMap.set(
              re.id,
              existing
                ? {
                    ...existing,
                    ...re,
                    registeredMemberIds: existing.registeredMemberIds,
                    imageUrl: existing.imageUrl || re.imageUrl,
                  }
                : re
            );
          });
          const next = { ...prev, events: Array.from(mergedMap.values()) };
          void saveLocalDatabase(next);
          return next;
        });
      },
      () => {
        // Offline / quota fallback keeps local schedule functional
      },
      60
    );
    return () => unsub();
  }, [dbHydrated, authReady, user?.uid]);

  // Real-time Firestore listener for public tournaments (read-only, bounded limit)
  useEffect(() => {
    if (!dbHydrated || !authReady || !user) return;
    const unsub = subscribePublicTournaments(
      (remoteTournaments) => {
        if (!remoteTournaments.length) return;
        setDb((prev) => {
          if (!prev || prev.settings.isClearedEmpty) return prev;
          const localById = new Map((prev.tournaments || []).map((t) => [t.id, t]));
          const mergedMap = new Map(localById);
          remoteTournaments.forEach((rt) => {
            const existing = localById.get(rt.id);
            mergedMap.set(
              rt.id,
              existing
                ? {
                    ...existing,
                    ...rt,
                    includeThirdPlace: existing.includeThirdPlace,
                    standardRef: existing.standardRef,
                    scoringRule: existing.scoringRule,
                    matchDurationLabel: existing.matchDurationLabel,
                    restMinutes: existing.restMinutes,
                    participants: existing.participants,
                    matches: existing.matches,
                    imageUrl: existing.imageUrl || rt.imageUrl,
                    createdAt: existing.createdAt,
                  }
                : rt
            );
          });
          const next = { ...prev, tournaments: Array.from(mergedMap.values()) };
          void saveLocalDatabase(next);
          return next;
        });
      },
      () => {
        // Offline / quota fallback keeps local tournaments functional
      },
      30
    );
    return () => unsub();
  }, [dbHydrated, authReady, user?.uid]);

  // Real-time Firestore listener for published active ads (synced into local IndexedDB)
  useEffect(() => {
    if (!dbHydrated || !authReady || !user) return;
    const unsub = subscribePublicAds(
      (remoteAds) => {
        if (!remoteAds.length) return;
        setDb((prev) => {
          if (!prev || prev.settings.isClearedEmpty) return prev;
          const localById = new Map((prev.ads || []).map((a) => [a.id, a]));
          const mergedMap = new Map<string, AdCampaign>(localById);
          remoteAds.forEach((ra) => {
            const existing = localById.get(ra.id);
            mergedMap.set(
              ra.id,
              existing
                ? {
                    ...existing,
                    ...ra,
                    imageUrl: ra.imageUrl || existing.imageUrl,
                    advertiserContact: ra.advertiserContact || existing.advertiserContact,
                    impressions: Math.max(existing.impressions, ra.impressions),
                    clicks: Math.max(existing.clicks, ra.clicks),
                  }
                : ra
            );
          });
          const next = { ...prev, ads: Array.from(mergedMap.values()) };
          void saveLocalDatabase(next);
          return next;
        });
      },
      () => {
        // Offline / quota fallback keeps local ads functional
      },
      40
    );
    return () => unsub();
  }, [dbHydrated, authReady, user?.uid]);

  // Real-time Firestore listener for club role requests (Founder receives all; applicant sees own & decisions)
  const autoPushedClubReqIdsRef = useRef<Set<string>>(new Set());
  const seenClubReqSigsRef = useRef<Map<string, string>>(new Map());
  const clubReqSubErrorShownRef = useRef(false);
  const latestClubRoleRequestsRef = useRef<ClubRoleRequest[]>([]);
  useEffect(() => {
    latestClubRoleRequestsRef.current = db?.clubRoleRequests || [];
  }, [db?.clubRoleRequests]);

  useEffect(() => {
    if (!dbHydrated || !authReady || !user || !adminResolved) return;
    const isAdminReader = Boolean(isAdmin || isPrimaryAdmin);
    const unsub = subscribeClubRoleRequests(
      user,
      isAdminReader,
      (remoteReqs) => {
        clubReqSubErrorShownRef.current = false;

        // Deduplicate multiple revision docs for the same applicant (newest requestedAt wins)
        const latestPendingByApplicant = new Map<string, ClubRoleRequest>();
        const remoteById = new Map<string, ClubRoleRequest>();
        const sortedRemote = [...remoteReqs].sort((a, b) =>
          (b.requestedAt || '').localeCompare(a.requestedAt || '')
        );
        sortedRemote.forEach((rr) => {
          remoteById.set(rr.id, rr);
          if (rr.status === 'en_attente') {
            const appKey = (rr.userId || rr.email || rr.id).trim().toLowerCase();
            if (!latestPendingByApplicant.has(appKey)) {
              latestPendingByApplicant.set(appKey, rr);
            }
          }
        });

        // If the signed-in user already submitted a local pending club request before Cloud sync worked, push it now.
        if (user.emailVerified) {
          const localToPush = latestClubRoleRequestsRef.current.filter((lr) => {
            if (lr.status !== 'en_attente') return false;
            if (autoPushedClubReqIdsRef.current.has(lr.id)) return false;
            if (
              !matchesRoleRequestUser(
                { userId: lr.userId, email: lr.email },
                { userId: user.uid, email: user.email }
              )
            ) {
              return false;
            }
            const matchingRemote = remoteById.get(lr.id);
            if (!matchingRemote) return true;
            // Push if local edit is newer than remote copy
            return Boolean(
              lr.requestedAt &&
                matchingRemote.requestedAt &&
                lr.requestedAt > matchingRemote.requestedAt
            );
          });
          localToPush.forEach((lr) => {
            autoPushedClubReqIdsRef.current.add(lr.id);
            const alreadyRemote = remoteById.has(lr.id);
            void saveClubRoleRequestToCloud(
              user,
              { ...lr, userId: user.uid },
              { isUpdate: alreadyRemote }
            )
              .then((savedId) => {
                if (savedId && savedId !== lr.id) {
                  autoPushedClubReqIdsRef.current.add(savedId);
                }
              })
              .catch((err) => {
                autoPushedClubReqIdsRef.current.delete(lr.id);
                console.error('Auto-sync club role request failed:', err);
              });
          });
        }

        if (sortedRemote.length === 0) return;

        // Detect newly arrived/edited pending club requests for Founder AND status decisions for the issuer
        const newlyNotifiableForFounder: Array<{ req: ClubRoleRequest; isEdit: boolean }> = [];
        const newlyDecidedForIssuer: ClubRoleRequest[] = [];
        sortedRemote.forEach((rr) => {
          const appKey = (rr.userId || rr.email || rr.id).trim().toLowerCase();
          if (rr.status === 'en_attente' && latestPendingByApplicant.get(appKey)?.id !== rr.id) {
            return; // Ignore older superseded revisions
          }
          const sig = `${rr.status}::${rr.requestedAt}::${rr.reviewedAt || ''}::${rr.clubName}::${rr.verificationDossier?.documents?.length || 0}`;
          const prevSig = seenClubReqSigsRef.current.get(rr.id);
          if (prevSig !== sig) {
            const isEdit = Boolean(prevSig);
            seenClubReqSigsRef.current.set(rr.id, sig);
            if (isAdminReader && rr.status === 'en_attente') {
              newlyNotifiableForFounder.push({ req: rr, isEdit });
            }
            if (
              rr.status !== 'en_attente' &&
              matchesRoleRequestUser(
                { userId: rr.userId, email: rr.email },
                { userId: user.uid, email: user.email }
              )
            ) {
              newlyDecidedForIssuer.push(rr);
            }
          }
        });

        setDb((prev) => {
          if (!prev) return prev;
          const prevClubReqs = prev.clubRoleRequests || [];
          const localById = new Map(prevClubReqs.map((r) => [r.id, r]));
          const mergedClubMap = new Map<string, ClubRoleRequest>(localById);

          // Drop stale local pending duplicates superseded by a newer remote revision from the same applicant
          latestPendingByApplicant.forEach((latestRr, appKey) => {
            for (const [lid, lr] of mergedClubMap.entries()) {
              if (
                lid !== latestRr.id &&
                lr.status === 'en_attente' &&
                (lr.userId || lr.email || '').trim().toLowerCase() === appKey &&
                (lr.requestedAt || '') <= (latestRr.requestedAt || '')
              ) {
                mergedClubMap.delete(lid);
              }
            }
          });

          sortedRemote.forEach((rr) => {
            const appKey = (rr.userId || rr.email || rr.id).trim().toLowerCase();
            if (rr.status === 'en_attente' && latestPendingByApplicant.get(appKey)?.id !== rr.id) {
              mergedClubMap.delete(rr.id);
              return;
            }
            const existing = localById.get(rr.id);
            mergedClubMap.set(
              rr.id,
              existing
                ? {
                    ...existing,
                    ...rr,
                    verificationDossier: rr.verificationDossier || existing.verificationDossier,
                    logoUrl: rr.logoUrl || existing.logoUrl,
                    imageUrl: rr.imageUrl || existing.imageUrl,
                  }
                : rr
            );
          });

          const nextClubRoleRequests = Array.from(mergedClubMap.values()).sort((a, b) =>
            (b.requestedAt || '').localeCompare(a.requestedAt || '')
          );

          // Mirror synced club role requests into roleRequests so header bell, banner & modal show them immediately
          let nextRoleRequests = [...(prev.roleRequests || [])];
          sortedRemote.forEach((rr) => {
            const appKey = (rr.userId || rr.email || rr.id).trim().toLowerCase();
            if (rr.status === 'en_attente' && latestPendingByApplicant.get(appKey)?.id !== rr.id) {
              return;
            }
            const matchIdx = nextRoleRequests.findIndex(
              (r) =>
                r.requestedRole === 'club' &&
                matchesRoleRequestUser(
                  { userId: r.userId, email: r.email },
                  { userId: rr.userId, email: rr.email }
                )
            );
            const mirrored: RoleChangeRequest = {
              id: matchIdx >= 0 ? nextRoleRequests[matchIdx].id : `rr-${rr.id}`,
              userId: rr.userId,
              applicantName: rr.applicantName,
              email: rr.email,
              phone: rr.phone,
              currentRole: matchIdx >= 0 ? nextRoleRequests[matchIdx].currentRole : 'visiteur',
              requestedRole: 'club',
              targetType: 'admin',
              targetId: rr.clubId,
              targetName: rr.clubName || `Administration (${PRIMARY_ADMIN_EMAIL})`,
              message: rr.message,
              status: rr.status,
              requestedAt: rr.requestedAt,
              reviewedAt: rr.reviewedAt,
              reviewedBy: rr.reviewedBy,
              moderationReason: rr.moderationReason,
            };
            if (matchIdx >= 0) {
              nextRoleRequests[matchIdx] = { ...nextRoleRequests[matchIdx], ...mirrored };
            } else {
              nextRoleRequests = [mirrored, ...nextRoleRequests];
            }
          });

          // Create persistent notifications for Founder for unseen new/edited pending club requests
          let nextNotifications = prev.notifications || [];
          newlyNotifiableForFounder.forEach(({ req: rr, isEdit }) => {
            const notifId = `nt-clubreq-${rr.id}-${rr.requestedAt}`;
            const alreadyNotified = nextNotifications.some(
              (n) =>
                n.id === notifId ||
                (n.title.includes(rr.clubName) && n.createdAt === rr.requestedAt)
            );
            if (!alreadyNotified) {
              nextNotifications = [
                {
                  id: notifId,
                  title: isEdit
                    ? `Demande Club modifiée · ${rr.clubName}`
                    : `Nouvelle demande Club · ${rr.clubName}`,
                  message: `${rr.applicantName} (${rr.email}) demande la validation du club « ${rr.clubName} »${rr.city ? ` (${rr.city})` : ''}${rr.verificationDossier?.documents?.length ? ` · ${rr.verificationDossier.documents.length} pièce(s) jointe(s)` : ''}.`,
                  category: 'info',
                  severity: 'warning',
                  createdAt: rr.requestedAt || new Date().toISOString(),
                  read: false,
                  targetRoles: ['admin'],
                  targetClubId: rr.clubId,
                  actionView: 'governance',
                },
                ...nextNotifications,
              ];
            }
          });

          // Create persistent personal notifications for the issuer when their dossier is decided (validated / verified / refused)
          newlyDecidedForIssuer.forEach((rr) => {
            const isApproved = rr.status === 'valide';
            const isVerified = isApproved && isClubDossierComplete(rr.verificationDossier);
            const decisionStamp = rr.reviewedAt || rr.requestedAt || '';
            const notifId = `nt-clubdecision-${rr.id}-${rr.status}-${decisionStamp}`;
            if (nextNotifications.some((n) => n.id === notifId)) return;
            nextNotifications = [
              {
                id: notifId,
                title: isVerified
                  ? `Dossier validé & vérifié · ${rr.clubName}`
                  : isApproved
                  ? `Dossier Club validé & accepté · ${rr.clubName}`
                  : `Décision dossier Club (${rr.status}) · ${rr.clubName}`,
                message: isVerified
                  ? `Félicitations ! Votre dossier pour « ${rr.clubName} » a été accepté et vérifié par ${PRIMARY_ADMIN_EMAIL}. Le badge Vérifié est désormais affiché.`
                  : isApproved
                  ? `Félicitations ! Votre demande pour « ${rr.clubName} » a été acceptée et publiée par ${PRIMARY_ADMIN_EMAIL}.`
                  : rr.moderationReason ||
                    `Votre demande pour « ${rr.clubName} » est passée au statut « ${rr.status} ».`,
                category: 'info',
                severity: isApproved ? 'normal' : 'warning',
                createdAt: decisionStamp || new Date().toISOString(),
                read: false,
                targetRoles: ['visiteur', 'client', 'coach', 'club', 'extra'],
                targetUserId: rr.userId,
                targetEmail: rr.email,
                targetClubId: rr.clubId,
                actionView: 'profile',
              },
              ...nextNotifications,
            ];
          });

          const next = {
            ...prev,
            clubRoleRequests: nextClubRoleRequests,
            roleRequests: nextRoleRequests,
            notifications: nextNotifications,
          };
          void saveLocalDatabase(next);
          return next;
        });

        if (isAdminReader && newlyNotifiableForFounder.length > 0) {
          const latest = newlyNotifiableForFounder[0];
          pushToast(
            latest.isEdit
              ? `Demande Club mise à jour : « ${latest.req.clubName} » (${latest.req.applicantName}).`
              : `Nouvelle demande Club à valider : « ${latest.req.clubName} » (${latest.req.applicantName}).`,
            'info'
          );
        }
        if (newlyDecidedForIssuer.length > 0) {
          const decided = newlyDecidedForIssuer[0];
          const isApproved = decided.status === 'valide';
          const isVerified = isApproved && isClubDossierComplete(decided.verificationDossier);
          pushToast(
            isVerified
              ? `Dossier « ${decided.clubName} » validé & VÉRIFIÉ !`
              : isApproved
              ? `Dossier « ${decided.clubName} » validé & accepté !`
              : `Décision reçue pour « ${decided.clubName} » : ${decided.status}.`,
            isApproved ? 'success' : 'info'
          );
        }
      },
      (err) => {
        console.error('subscribeClubRoleRequests error:', err);
        if (isAdminReader && !clubReqSubErrorShownRef.current) {
          clubReqSubErrorShownRef.current = true;
          pushToast(
            'Impossible de synchroniser les demandes Club en temps réel (vérifiez la connexion Cloud).',
            'error'
          );
        }
      },
      50
    );
    return () => unsub();
  }, [dbHydrated, authReady, user, isAdmin, isPrimaryAdmin, adminResolved]);

  // Real-time Firestore listeners for Coach/Adhérent/Extra role_requests & membership_requests
  // Founder receives ALL requests (even when targeting a club); Club owners receive requests targeting their owned club(s).
  const autoPushedRoleReqIdsRef = useRef<Set<string>>(new Set());
  const seenRoleReqSigsRef = useRef<Map<string, string>>(new Map());
  const latestRoleRequestsRef = useRef<RoleChangeRequest[]>([]);
  useEffect(() => {
    latestRoleRequestsRef.current = db?.roleRequests || [];
  }, [db?.roleRequests]);

  const autoPushedMembershipReqIdsRef = useRef<Set<string>>(new Set());
  const seenMembershipReqSigsRef = useRef<Map<string, string>>(new Map());
  const latestMembershipReqsRef = useRef<MembershipCoachingRequest[]>([]);
  useEffect(() => {
    latestMembershipReqsRef.current = db?.membershipCoachingRequests || [];
  }, [db?.membershipCoachingRequests]);

  const ownedClubIdsKey = useMemo(() => {
    if (!db || !user) return '';
    return db.clubs
      .filter((c) => Boolean(c.ownerUid && c.ownerUid === user.uid))
      .map((c) => c.id)
      .sort()
      .join(',');
  }, [db?.clubs, user?.uid]);

  useEffect(() => {
    if (!dbHydrated || !authReady || !user || !adminResolved) return;
    const isAdminReader = Boolean(isAdmin || isPrimaryAdmin);
    const ownedClubIds = ownedClubIdsKey ? ownedClubIdsKey.split(',').filter(Boolean) : [];
    const ownedClubSet = new Set(ownedClubIds);

    const unsubRole = subscribeRoleRequests(
      user,
      isAdminReader,
      ownedClubIds,
      (remoteReqs) => {
        const remoteById = new Map(remoteReqs.map((r) => [r.id, r]));

        // Auto-push any local pending coach/client/extra request owned by this verified user
        if (user.emailVerified) {
          const localToPush = latestRoleRequestsRef.current.filter((lr) => {
            if (lr.status !== 'en_attente') return false;
            if (lr.requestedRole !== 'coach' && lr.requestedRole !== 'client' && lr.requestedRole !== 'extra') {
              return false;
            }
            if (autoPushedRoleReqIdsRef.current.has(lr.id)) return false;
            if (
              !matchesRoleRequestUser(
                { userId: lr.userId, email: lr.email },
                { userId: user.uid, email: user.email }
              )
            ) {
              return false;
            }
            const matchingRemote = remoteById.get(lr.id);
            if (!matchingRemote) return true;
            return Boolean(
              lr.requestedAt &&
                matchingRemote.requestedAt &&
                lr.requestedAt > matchingRemote.requestedAt
            );
          });
          localToPush.forEach((lr) => {
            autoPushedRoleReqIdsRef.current.add(lr.id);
            const alreadyRemote = remoteById.has(lr.id);
            void saveRoleRequestToCloud(
              user,
              {
                ...lr,
                userId: user.uid,
                clubId: lr.clubId || (lr.targetType === 'club' ? lr.targetId : undefined),
                clubName: lr.clubName || (lr.targetType === 'club' ? lr.targetName : undefined),
              },
              { isUpdate: alreadyRemote }
            )
              .then((savedId) => {
                if (savedId) autoPushedRoleReqIdsRef.current.add(savedId);
              })
              .catch((err) => {
                autoPushedRoleReqIdsRef.current.delete(lr.id);
                console.error('Auto-sync role request failed:', err);
              });
          });
        }

        if (remoteReqs.length === 0) return;

        const newlyForFounder: Array<{ req: RoleChangeRequest; isEdit: boolean }> = [];
        const newlyForClub: Array<{ req: RoleChangeRequest; isEdit: boolean }> = [];
        const newlyDecidedForApplicant: RoleChangeRequest[] = [];

        remoteReqs.forEach((rr) => {
          const sig = `${rr.status}::${rr.requestedAt}::${rr.reviewedAt || ''}::${rr.clubId || ''}::${rr.targetId || ''}`;
          const prevSig = seenRoleReqSigsRef.current.get(rr.id);
          if (prevSig !== sig) {
            const isEdit = Boolean(prevSig);
            seenRoleReqSigsRef.current.set(rr.id, sig);
            if (rr.status === 'en_attente') {
              if (isAdminReader) newlyForFounder.push({ req: rr, isEdit });
              const cId = rr.clubId || (rr.targetType === 'club' ? rr.targetId : undefined);
              if (cId && ownedClubSet.has(cId)) {
                newlyForClub.push({ req: rr, isEdit });
              }
            } else if (
              matchesRoleRequestUser(
                { userId: rr.userId, email: rr.email },
                { userId: user.uid, email: user.email }
              )
            ) {
              newlyDecidedForApplicant.push(rr);
            }
          }
        });

        setDb((prev) => {
          if (!prev) return prev;
          const mergedMap = new Map<string, RoleChangeRequest>(
            (prev.roleRequests || []).map((r) => [r.id, r])
          );
          remoteReqs.forEach((rr) => {
            const existing = mergedMap.get(rr.id);
            mergedMap.set(rr.id, existing ? { ...existing, ...rr } : rr);
          });
          const nextRoleRequests = Array.from(mergedMap.values()).sort((a, b) =>
            (b.requestedAt || '').localeCompare(a.requestedAt || '')
          );

          let nextNotifications = prev.notifications || [];
          const formatRoleReqSummary = (rr: RoleChangeRequest) => {
            const dest =
              rr.targetType === 'club'
                ? `Club : ${rr.clubName || rr.targetName || rr.clubId || 'Club sélectionné'}`
                : rr.targetType === 'coach'
                ? `Coach : ${rr.targetName || 'Coach PulseClub'}`
                : rr.targetName || 'Validation Admin (Indépendant)';
            const parts = [
              `De : ${rr.applicantName} (${rr.currentRole}${rr.email ? ` · ${rr.email}` : ''}${rr.phone ? ` · ${rr.phone}` : ''})`,
              `Rôle demandé : ${rr.requestedRole.toUpperCase()}`,
              `À : ${dest}`,
            ];
            if (rr.discipline) parts.push(`Discipline : ${rr.discipline}`);
            if (rr.message) parts.push(`Message : « ${rr.message} »`);
            return parts.join(' | ');
          };

          newlyForFounder.forEach(({ req: rr, isEdit }) => {
            const notifId = `nt-rolereq-admin-${rr.id}-${rr.requestedAt}`;
            if (nextNotifications.some((n) => n.id === notifId)) return;
            nextNotifications = [
              {
                id: notifId,
                title: isEdit
                  ? `Demande ${rr.requestedRole.toUpperCase()} modifiée · ${rr.applicantName}`
                  : `Nouvelle demande ${rr.requestedRole.toUpperCase()} · ${rr.applicantName}`,
                message: formatRoleReqSummary(rr),
                category: 'info',
                severity: 'warning',
                createdAt: rr.requestedAt || new Date().toISOString(),
                read: false,
                targetRoles: ['admin'],
                targetClubId: rr.clubId || (rr.targetType === 'club' ? rr.targetId : undefined),
                actionView: 'governance',
              },
              ...nextNotifications,
            ];
          });

          newlyForClub.forEach(({ req: rr, isEdit }) => {
            const cId = rr.clubId || (rr.targetType === 'club' ? rr.targetId : undefined);
            if (!cId) return;
            const notifId = `nt-rolereq-club-${rr.id}-${rr.requestedAt}`;
            if (nextNotifications.some((n) => n.id === notifId)) return;
            nextNotifications = [
              {
                id: notifId,
                title: isEdit
                  ? `Demande ${rr.requestedRole.toUpperCase()} modifiée pour votre club · ${rr.applicantName}`
                  : `Nouvelle demande ${rr.requestedRole.toUpperCase()} pour votre club · ${rr.applicantName}`,
                message: formatRoleReqSummary(rr),
                category: 'info',
                severity: 'warning',
                createdAt: rr.requestedAt || new Date().toISOString(),
                read: false,
                targetRoles: ['club'],
                targetClubId: cId,
                actionView: 'notifications',
              },
              ...nextNotifications,
            ];
          });

          newlyDecidedForApplicant.forEach((rr) => {
            const isApproved = rr.status === 'valide';
            const stamp = rr.reviewedAt || rr.requestedAt || '';
            const notifId = `nt-roledecision-${rr.id}-${rr.status}-${stamp}`;
            if (nextNotifications.some((n) => n.id === notifId)) return;
            nextNotifications = [
              {
                id: notifId,
                title: isApproved
                  ? `Demande acceptée · ${rr.requestedRole.toUpperCase()}`
                  : `Décision sur votre demande ${rr.requestedRole.toUpperCase()} (${rr.status})`,
                message: isApproved
                  ? `Félicitations ${rr.applicantName} ! Votre demande pour devenir ${rr.requestedRole} a été validée.`
                  : rr.moderationReason ||
                    `Votre demande pour devenir ${rr.requestedRole} est passée au statut « ${rr.status} ».`,
                category: 'info',
                severity: isApproved ? 'normal' : 'warning',
                createdAt: stamp || new Date().toISOString(),
                read: false,
                targetRoles: ['visiteur', 'client', 'coach', 'club', 'extra'],
                targetUserId: rr.userId,
                targetEmail: rr.email,
                actionView: 'profile',
              },
              ...nextNotifications,
            ];
          });

          const next = {
            ...prev,
            roleRequests: nextRoleRequests,
            notifications: nextNotifications,
          };
          void saveLocalDatabase(next);
          return next;
        });

        if (isAdminReader && newlyForFounder.length > 0) {
          const latest = newlyForFounder[0].req;
          pushToast(
            `Nouvelle demande ${latest.requestedRole.toUpperCase()} : ${latest.applicantName}${latest.clubName ? ` → ${latest.clubName}` : ''}.`,
            'info'
          );
        } else if (newlyForClub.length > 0) {
          const latest = newlyForClub[0].req;
          pushToast(
            `Nouvelle demande ${latest.requestedRole.toUpperCase()} pour votre club : ${latest.applicantName}.`,
            'info'
          );
        }
        if (newlyDecidedForApplicant.length > 0) {
          const decided = newlyDecidedForApplicant[0];
          pushToast(
            decided.status === 'valide'
              ? `Votre demande de rôle ${decided.requestedRole.toUpperCase()} a été acceptée !`
              : `Votre demande de rôle ${decided.requestedRole.toUpperCase()} : ${decided.status}.`,
            decided.status === 'valide' ? 'success' : 'info'
          );
        }
      },
      (err) => {
        console.error('subscribeRoleRequests error:', err);
      },
      50
    );

    const unsubMembership = subscribeMembershipRequests(
      user,
      isAdminReader,
      ownedClubIds,
      (remoteReqs) => {
        const remoteById = new Map(remoteReqs.map((r) => [r.id, r]));

        if (user.emailVerified) {
          const localToPush = latestMembershipReqsRef.current.filter((lr) => {
            if (lr.status !== 'en_attente') return false;
            if (autoPushedMembershipReqIdsRef.current.has(lr.id)) return false;
            if (remoteById.has(lr.id)) return false;
            return Boolean(
              (lr.userId && lr.userId === user.uid) ||
                (user.email && lr.email && lr.email.trim().toLowerCase() === user.email.trim().toLowerCase())
            );
          });
          localToPush.forEach((lr) => {
            autoPushedMembershipReqIdsRef.current.add(lr.id);
            void saveMembershipRequestToCloud(user, { ...lr, userId: user.uid }).catch((err) => {
              autoPushedMembershipReqIdsRef.current.delete(lr.id);
              console.error('Auto-sync membership request failed:', err);
            });
          });
        }

        if (remoteReqs.length === 0) return;

        const newlyForFounder: MembershipCoachingRequest[] = [];
        const newlyForClub: MembershipCoachingRequest[] = [];
        const newlyDecided: MembershipCoachingRequest[] = [];

        remoteReqs.forEach((mr) => {
          const sig = `${mr.status}::${mr.reviewedAt || ''}::${mr.coachReviewedAt || ''}::${mr.assignedCoachId || ''}`;
          if (seenMembershipReqSigsRef.current.get(mr.id) !== sig) {
            seenMembershipReqSigsRef.current.set(mr.id, sig);
            if (mr.status === 'en_attente') {
              if (isAdminReader) newlyForFounder.push(mr);
              if (mr.clubId && ownedClubSet.has(mr.clubId)) newlyForClub.push(mr);
            } else if (
              mr.userId === user.uid ||
              (user.email && mr.email.trim().toLowerCase() === user.email.trim().toLowerCase())
            ) {
              newlyDecided.push(mr);
            }
          }
        });

        setDb((prev) => {
          if (!prev) return prev;
          const mergedMap = new Map<string, MembershipCoachingRequest>(
            (prev.membershipCoachingRequests || []).map((r) => [r.id, r])
          );
          remoteReqs.forEach((mr) => {
            const existing = mergedMap.get(mr.id);
            mergedMap.set(mr.id, existing ? { ...existing, ...mr } : mr);
          });
          const nextMembershipReqs = Array.from(mergedMap.values()).sort((a, b) =>
            (b.createdAt || '').localeCompare(a.createdAt || '')
          );

          let nextNotifications = prev.notifications || [];
          const formatMrSummary = (mr: MembershipCoachingRequest) => {
            const meta = REQUEST_KIND_META[mr.requestKind];
            const dest = mr.clubName
              ? `Club : ${mr.clubName}`
              : mr.requestedCoachName
              ? `Coach : ${mr.requestedCoachName}`
              : 'PulseClub';
            const parts = [
              `De : ${mr.applicantName}${mr.email ? ` (${mr.email})` : ''}${mr.phone ? ` · ${mr.phone}` : ''}`,
              `Type : ${meta.label}`,
              `À : ${dest}`,
            ];
            if (mr.targetEventTitle) parts.push(`Créneau : ${mr.targetEventTitle}`);
            if (mr.discipline) parts.push(`Discipline : ${mr.discipline}`);
            if (mr.goalNote) parts.push(`Objectif : ${mr.goalNote}`);
            if (mr.availabilityNote) parts.push(`Dispos : ${mr.availabilityNote}`);
            return parts.join(' | ');
          };

          newlyForFounder.forEach((mr) => {
            const notifId = `nt-mcr-admin-${mr.id}`;
            if (nextNotifications.some((n) => n.id === notifId)) return;
            nextNotifications = [
              {
                id: notifId,
                title: `Nouvelle demande adhésion · ${mr.applicantName}`,
                message: formatMrSummary(mr),
                category: 'info',
                severity: 'warning',
                createdAt: mr.createdAt || new Date().toISOString(),
                read: false,
                targetRoles: ['admin'],
                targetClubId: mr.clubId,
                actionView: mr.requestKind === 'direct_coach' ? 'coach_hub' : 'enrollments',
              },
              ...nextNotifications,
            ];
          });

          newlyForClub.forEach((mr) => {
            if (!mr.clubId) return;
            const notifId = `nt-mcr-club-${mr.id}`;
            if (nextNotifications.some((n) => n.id === notifId)) return;
            nextNotifications = [
              {
                id: notifId,
                title: `Nouvelle demande adhérent pour votre club · ${mr.applicantName}`,
                message: formatMrSummary(mr),
                category: 'info',
                severity: 'warning',
                createdAt: mr.createdAt || new Date().toISOString(),
                read: false,
                targetRoles: ['club'],
                targetClubId: mr.clubId,
                actionView: 'enrollments',
              },
              ...nextNotifications,
            ];
          });

          newlyDecided.forEach((mr) => {
            const stamp = mr.coachReviewedAt || mr.reviewedAt || mr.createdAt;
            const notifId = `nt-mcr-decision-${mr.id}-${mr.status}-${stamp}`;
            if (nextNotifications.some((n) => n.id === notifId)) return;
            const ok = mr.status === 'valide';
            nextNotifications = [
              {
                id: notifId,
                title: ok
                  ? `Demande d’adhésion acceptée${mr.clubName ? ` · ${mr.clubName}` : ''}`
                  : `Décision sur votre demande d’adhésion (${mr.status})`,
                message: ok
                  ? `Bonne nouvelle ${mr.applicantName} ! Votre demande a été acceptée${mr.assignedCoachName ? ` (Coach : ${mr.assignedCoachName})` : ''}.`
                  : mr.rejectionReason || `Statut : ${mr.status}.`,
                category: 'abonnement',
                severity: ok ? 'normal' : 'warning',
                createdAt: stamp || new Date().toISOString(),
                read: false,
                targetRoles: ['visiteur', 'client', 'coach', 'club', 'extra'],
                targetUserId: mr.userId,
                targetEmail: mr.email,
                actionView: 'profile',
              },
              ...nextNotifications,
            ];
          });

          const next = {
            ...prev,
            membershipCoachingRequests: nextMembershipReqs,
            notifications: nextNotifications,
          };
          void saveLocalDatabase(next);
          return next;
        });

        if (isAdminReader && newlyForFounder.length > 0) {
          pushToast(
            `Nouvelle demande adhésion : ${newlyForFounder[0].applicantName}${newlyForFounder[0].clubName ? ` → ${newlyForFounder[0].clubName}` : ''}.`,
            'info'
          );
        } else if (newlyForClub.length > 0) {
          pushToast(
            `Nouvelle demande adhérent pour votre club : ${newlyForClub[0].applicantName}.`,
            'info'
          );
        }
      },
      (err) => {
        console.error('subscribeMembershipRequests error:', err);
      },
      50
    );

    return () => {
      unsubRole();
      unsubMembership();
    };
  }, [dbHydrated, authReady, user, isAdmin, isPrimaryAdmin, adminResolved, ownedClubIdsKey]);

  // Real-time Firestore listener for catalog items (synced into local IndexedDB)
  useEffect(() => {
    if (!dbHydrated || !authReady || !user) return;
    const unsub = subscribeCatalogItems(
      user,
      isAdmin,
      (remoteItems) => {
        if (!remoteItems.length) return;
        setDb((prev) => {
          if (!prev || prev.settings.isClearedEmpty) return prev;
          const localById = new Map((prev.catalog || []).map((it) => [it.id, it]));
          const mergedMap = new Map(localById);
          remoteItems.forEach((ri) => {
            const existing = localById.get(ri.id);
            mergedMap.set(
              ri.id,
              existing
                ? {
                    ...existing,
                    ...ri,
                    imageUrl: ri.imageUrl || existing.imageUrl,
                  }
                : ri
            );
          });
          const next = { ...prev, catalog: Array.from(mergedMap.values()) };
          void saveLocalDatabase(next);
          return next;
        });
      },
      () => {
        // Offline / quota fallback keeps local catalog functional
      },
      60
    );
    return () => unsub();
  }, [dbHydrated, authReady, user, isAdmin]);

  // Real-time Firestore listener for Founder-managed tab/feature visibility
  useEffect(() => {
    if (!dbHydrated || !authReady || !user) return;
    const unsub = subscribeFeatureVisibility(
      (remoteConfig) => {
        const clean = sanitizeFeatureVisibility(remoteConfig);
        setDb((prev) => {
          if (!prev) return prev;
          const next = {
            ...prev,
            settings: { ...prev.settings, featureVisibility: clean },
          };
          void saveLocalDatabase(next);
          return next;
        });
      },
      () => {
        // Keep local featureVisibility when rules aren't deployed or offline
      }
    );
    return () => unsub();
  }, [dbHydrated, authReady, user?.uid]);

  // Redirect active workspace tab if Founder hides it for the current role
  useEffect(() => {
    if (!db || mode === 'client' || adminView === 'public_preview') return;
    if (
      isFeatureVisibleForRole(db.settings.featureVisibility, mode, adminView, {
        isPrimaryAdmin,
      })
    ) {
      return;
    }
    const navForMode =
      mode === 'club'
        ? CLUB_NAV
        : mode === 'coach'
        ? COACH_NAV
        : mode === 'visiteur' || mode === 'extra'
        ? VISITOR_NAV
        : ADMIN_NAV.filter(
            (item) =>
              (item.id !== 'founder_data' && item.id !== 'feature_visibility') || isPrimaryAdmin
          );
    const firstVisible = navForMode.find((item) =>
      isFeatureVisibleForRole(db.settings.featureVisibility, mode, item.id, {
        isPrimaryAdmin,
      })
    );
    if (firstVisible && firstVisible.id !== adminView) {
      setAdminView(firstVisible.id);
    }
  }, [db, mode, adminView, isPrimaryAdmin]);

  // Resilient offline sync queue monitoring
  const runSyncFlush = useCallback(async () => {
    if (!db || syncingQueue) return;
    const queue = db.syncQueue || [];
    if (!queue.length) return;
    setSyncingQueue(true);
    try {
      const canWriteCloud = Boolean(user && user.emailVerified);
      const { syncedCount, remaining } = await flushSyncQueue(queue, canWriteCloud);
      updateDb((prev) => ({ ...prev, syncQueue: remaining }));
      if (syncedCount > 0) {
        pushToast(`${syncedCount} action(s) hors-ligne synchronisée(s) !`, 'success');
      }
    } finally {
      setSyncingQueue(false);
    }
  }, [db, syncingQueue, user, updateDb, pushToast]);

  useEffect(() => {
    const onOnline = () => {
      setIsOnline(true);
      pushToast('Connexion rétablie — synchronisation en cours…', 'info');
      void runSyncFlush();
    };
    const onOffline = () => {
      setIsOnline(false);
      pushToast('Mode hors-ligne actif — vos actions sont mises en file d’attente.', 'info');
    };
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, [pushToast, runSyncFlush]);

  // Global Ctrl+K / Cmd+K shortcut for CommandPalette
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleQuickRenewMember = (memberId: string, days = 30) => {
    if (!db) return;
    const target = db.members.find((m) => m.id === memberId);
    if (!target) return;
    const baseDate =
      target.endDate && target.endDate > new Date().toISOString().slice(0, 10)
        ? target.endDate
        : new Date().toISOString().slice(0, 10);
    const nextEnd = addDays(baseDate, days);
    updateDb((prev) => ({
      ...prev,
      members: prev.members.map((m) =>
        m.id === memberId
          ? {
              ...m,
              endDate: nextEnd,
              status: computeMemberStatus(nextEnd, prev.settings.expiryAlertDays, m.status === 'suspendu'),
            }
          : m
      ),
    }));
    pushToast(`${target.fullName} prolongé(e) de +${days} jours (jusqu’au ${nextEnd}).`, 'success');
  };

  // One-time automatic smart reminders scan after local DB loads
  const smartRemindersScannedRef = useRef(false);
  useEffect(() => {
    if (!db || smartRemindersScannedRef.current) return;
    smartRemindersScannedRef.current = true;
    const fresh = generateSmartReminders(db);
    if (fresh.length > 0) {
      updateDb((prev) => {
        const ids = new Set(prev.notifications.map((n) => n.id));
        const toAdd = fresh.filter((n) => !ids.has(n.id));
        if (toAdd.length === 0) return prev;
        return { ...prev, notifications: [...toAdd, ...prev.notifications] };
      });
    }
  }, [db, updateDb]);

  useEffect(() => {
    if (!db) return;
    if (reconcileRoleNotifications(backfillClubOwners(db)) === db) return;
    updateDb((prev) => reconcileRoleNotifications(backfillClubOwners(prev)));
  }, [db, updateDb]);

  const [exchange, setExchange] = useState<{ stages: ClubStage[]; applications: StageApplication[]; notices: ClubNotice[] }>(
    { stages: [], applications: [], notices: [] }
  );
  const [exchangeFailed, setExchangeFailed] = useState(false);
  const repairedClubsRef = useRef(new Set<string>());

  useEffect(() => {
    setExchange({ stages: [], applications: [], notices: [] });
    setExchangeFailed(false);
    if (!user?.emailVerified) return;
    return subscribeClubExchange(user, {
      stages: (stages) => setExchange((p) => ({ ...p, stages })),
      applications: (applications) => setExchange((p) => ({ ...p, applications })),
      notices: (notices) => setExchange((p) => ({ ...p, notices })),
      error: () => setExchangeFailed(true),
    });
  }, [user?.uid, user?.emailVerified]);

  useEffect(() => {
    if (!db || !dbHydrated || !user) return;
    if (mergeExchangeNotifications(db, user.uid, exchange) === db) return;
    updateDb((prev) => mergeExchangeNotifications(prev, user.uid, exchange));
  }, [db, dbHydrated, user?.uid, exchange, updateDb]);

  useEffect(() => {
    if (!db || !isPrimaryAdmin || !user?.emailVerified) return;
    (db.clubRoleRequests || []).forEach((r) => {
      if (r.status !== 'valide' || !r.clubId || !r.userId || repairedClubsRef.current.has(r.clubId)) return;
      repairedClubsRef.current.add(r.clubId);
      void repairClubOwner(r.clubId, r.userId).catch(() => repairedClubsRef.current.delete(r.clubId!));
    });
  }, [db?.clubRoleRequests, isPrimaryAdmin, user?.uid]);

  const notifyMembersOnline = (clubId: string, members: Member[], title: string, message: string) => {
    const emails = members.filter((m) => isMemberInClub(m, clubId) && m.email).map((m) => m.email);
    if (!emails.length) return;
    if (!user?.emailVerified) return pushToast('Non connecté : les adhérents ne seront pas prévenus en ligne.', 'error');
    void sendClubNotices(user, clubId, emails, title, message).then(
      (count) => pushToast(`${count} adhérent(s) prévenu(s) en ligne.`),
      () => pushToast('Envoi aux adhérents refusé. Vérifiez les règles Firestore et la validation du club.', 'error')
    );
  };

  const getClubOwnershipCtx = () => ({
    role: mode,
    isAdmin,
    userUid: user?.uid,
    activeClubId: db?.settings.activeClubManagerId,
    clubs: db?.clubs || [],
    recentlyCreatedClubIds: recentlyCreatedClubIdsRef.current,
  });

  const sessionScope = db
    ? resolveUnifiedSessionScope({
        role: mode,
        isAdmin,
        userUid: user?.uid,
        userEmail: user?.email,
        userDisplayName: user?.displayName,
        userPhotoUrl: user?.photoURL,
        clubs: db.clubs,
        coaches: db.coaches || [],
        members: db.members,
        preferredClubId: db.settings.activeScope?.clubId ?? db.settings.activeClubManagerId,
        preferredCoachId: db.settings.activeScope?.coachId ?? db.settings.activeCoachId,
        preferredMemberId: db.settings.activeScope?.memberId ?? db.settings.activeClientMemberId,
      })
    : undefined;

  const ownedClubsForSession =
    db && sessionScope
      ? mode === 'admin' && isAdmin
        ? db.clubs
        : mode === 'club'
        ? db.clubs.filter((c) => sessionScope.ownedClubIds.has(c.id))
        : db.clubs
      : [];

  const safeManagedClubId = sessionScope?.activeClubId;

  const ownedCoachesForSession =
    db && sessionScope
      ? (db.coaches || []).filter((c) => sessionScope.ownedCoachIds.has(c.id))
      : [];

  const safeActiveCoachId = sessionScope?.activeCoachId;

  const ownedMembersForSession =
    db && sessionScope
      ? db.members.filter((m) => sessionScope.ownedMemberIds.has(m.id))
      : [];

  const safeActiveMemberId = sessionScope?.activeMemberId;

  const activeOwnedClub =
    mode === 'club' && safeManagedClubId
      ? ownedClubsForSession.find((c) => c.id === safeManagedClubId)
      : undefined;
  const activeOwnedCoach =
    safeActiveCoachId
      ? ownedCoachesForSession.find((c) => c.id === safeActiveCoachId)
      : undefined;
  const activeOwnedMember =
    safeActiveMemberId
      ? ownedMembersForSession.find((m) => m.id === safeActiveMemberId)
      : undefined;

  const activeProfileIdentity = sessionScope?.identity || {
    displayName: user?.displayName || 'Visiteur',
    subtitle: 'Rôle : Visiteur',
    avatarUrl: user?.photoURL || undefined,
  };

  const assertClubActionAllowed = (
    targetClubId: string | undefined | null,
    existingClubId?: string | null
  ): { ok: boolean; error?: string } => {
    const check = checkClubOwnership(getClubOwnershipCtx(), targetClubId, existingClubId);
    if (!check.ok) {
      pushToast(check.error || 'Action refusée hors de votre club.', 'error');
    }
    return check;
  };

  const handleAddMember = (payload: NewMemberPayload): { ok: boolean; error?: string } => {
    if (!db) return { ok: false, error: 'Base locale indisponible.' };
    const scopeCheck = assertClubActionAllowed(payload.clubId);
    if (!scopeCheck.ok) return scopeCheck;
    const plan = getSafeMembershipPlan(db.plans, payload.planType);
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
          avatarUrl: payload.avatarUrl || undefined,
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
          targetRoles: ['admin', 'club', 'client'],
          targetMemberId: memberId,
          targetClubId: payload.clubId,
          actionView: 'members',
        },
        ...prev.notifications,
      ],
    }));

    emitAudit({
      category: 'member',
      severity: 'info',
      action: 'Nouvel adhérent inscrit',
      summary: `${payload.fullName} inscrit(e) avec la formule ${plan.label} (${formatCurrency(plan.price, db.settings.currency)}).`,
      targetType: 'member',
      targetId: memberId,
      targetLabel: payload.fullName,
      clubId: payload.clubId,
      metadata: {
        plan: plan.id,
        amount: plan.price,
        paymentMethod: payload.paymentMethod,
        receiptNumber,
      },
    });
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
    const plan = getSafeMembershipPlan(db.plans, planType);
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

    emitAudit({
      category: 'payment',
      severity: 'info',
      action: 'Abonnement renouvelé',
      summary: `Abonnement de ${member.fullName} renouvelé (${receiptNumber}).`,
      targetType: 'member',
      targetId: member.id,
      targetLabel: member.fullName,
      clubId: member.clubId,
      metadata: { receiptNumber },
    });
    pushToast(`Abonnement de ${member.fullName} renouvelé (${receiptNumber}).`);
    return { ok: true };
  };

  const handleToggleSuspend = (memberId: string) => {
    const targetMember = db?.members.find((m) => m.id === memberId);
    const willSuspend = targetMember ? targetMember.status !== 'suspendu' : undefined;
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
    emitAudit({
      category: 'member',
      severity: willSuspend ? 'warning' : 'info',
      action: willSuspend ? 'Adhérent suspendu' : 'Suspension adhérent levée',
      summary: `Statut d’adhésion modifié pour ${targetMember?.fullName || memberId}.`,
      targetType: 'member',
      targetId: memberId,
      targetLabel: targetMember?.fullName,
      clubId: targetMember?.clubId,
      metadata: { suspended: Boolean(willSuspend) },
    });
    pushToast('Statut d’adhésion mis à jour.', 'info');
  };

  const handleAddExtra = (payload: NewExtraPayload): { ok: boolean; error?: string } => {
    if (!db) return { ok: false, error: 'Base locale indisponible.' };
    const scopeCheck = assertClubActionAllowed(payload.clubId);
    if (!scopeCheck.ok) return scopeCheck;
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
    if (!db) return;
    const targetExtra = db.extras.find((ex) => ex.id === extraId);
    if (!targetExtra) return;
    if (!assertClubActionAllowed(targetExtra.clubId).ok) return;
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
    if (!canManageScheduleAndTournaments(mode)) {
      const msg = 'Seuls les administrateurs, clubs et coachs peuvent planifier un créneau ou tournoi.';
      pushToast(msg, 'error');
      return { ok: false, error: msg };
    }
    if (!db) return { ok: false, error: 'Base locale indisponible.' };
    const existingEvent = payload.id ? db.events.find((e) => e.id === payload.id) : undefined;
    const scopeCheck = assertClubActionAllowed(payload.clubId, existingEvent?.clubId);
    if (!scopeCheck.ok) return scopeCheck;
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
          ev.id === payload.id ? { ...ev, ...payload, updatedAt: nowIso } : ev
        ),
        clubs: prev.clubs.map((c) =>
          c.id === payload.clubId ? { ...c, scheduleUpdatedAt: nowIso } : c
        ),
        coaches: (prev.coaches || []).map((co) =>
          co.name.toLowerCase() === payload.coach.toLowerCase()
            ? { ...co, scheduleUpdatedAt: nowIso }
            : co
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
            targetRoles: ['admin', 'club', 'coach', 'client'],
            targetClubId: payload.clubId,
            actionView: 'schedule',
          },
          ...prev.notifications,
        ],
      }));
      pushToast(`Créneau « ${payload.title} » déplacé sans conflit.`);
      if (
        user &&
        canSyncClubRecordToCloud(
          { ...getClubOwnershipCtx(), emailVerified: user.emailVerified },
          payload.clubId,
          existingEvent?.clubId
        )
      ) {
        void saveScheduleEventToCloud(user, { ...payload, id: payload.id }, false).catch((err) => {
          if (isQuotaExceededError(err)) {
            pushToast('Quota Cloud atteint pour le planning.', 'error');
          }
        });
      }
    } else {
      const { id: _unusedId, ...eventFields } = payload;
      const newEventId = `ev-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      updateDb((prev) => ({
        ...prev,
        events: [
          {
            ...eventFields,
            id: newEventId,
            registeredMemberIds: [],
            status: 'actif',
            updatedAt: nowIso,
            imageUrl: payload.imageUrl || payload.imageUrls?.[0] || (payload.kind === 'tournoi' ? CLUB_IMAGES.tournament : undefined),
            imageUrls: payload.imageUrls?.length ? payload.imageUrls : undefined,
          },
          ...prev.events,
        ],
        clubs: prev.clubs.map((c) =>
          c.id === payload.clubId ? { ...c, scheduleUpdatedAt: nowIso } : c
        ),
        coaches: (prev.coaches || []).map((co) =>
          co.name.toLowerCase() === payload.coach.toLowerCase()
            ? { ...co, scheduleUpdatedAt: nowIso }
            : co
        ),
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
                  targetRoles: ['admin', 'club', 'coach', 'client', 'visiteur'],
                  targetClubId: payload.clubId,
                  actionView: 'schedule',
                },
                ...prev.notifications,
              ]
            : prev.notifications,
      }));
      pushToast(`${payload.title} ajouté au calendrier.`);
      if (
        user &&
        canSyncClubRecordToCloud(
          { ...getClubOwnershipCtx(), emailVerified: user.emailVerified },
          payload.clubId
        )
      ) {
        void saveScheduleEventToCloud(user, { ...eventFields, id: newEventId }, true).catch((err) => {
          if (isQuotaExceededError(err)) {
            pushToast('Quota Cloud atteint pour le planning.', 'error');
          }
        });
      }
    }
    return { ok: true };
  };

  const handleSwapEvents = (
    evA: ScheduleEvent,
    evB: ScheduleEvent
  ): { ok: boolean; error?: string } => {
    if (!canManageScheduleAndTournaments(mode)) {
      const msg = 'Action réservée aux administrateurs, clubs et coachs.';
      pushToast(msg, 'error');
      return { ok: false, error: msg };
    }
    if (!db) return { ok: false, error: 'Base locale indisponible.' };
    const scopeCheckA = assertClubActionAllowed(evA.clubId);
    if (!scopeCheckA.ok) return scopeCheckA;
    const scopeCheckB = assertClubActionAllowed(evB.clubId);
    if (!scopeCheckB.ok) return scopeCheckB;
    if (evA.id === evB.id) return { ok: true };
    const others = db.events.filter((e) => e.id !== evA.id && e.id !== evB.id);
    const clashesA = detectScheduleConflicts(others, {
      id: evA.id,
      clubId: evA.clubId,
      room: evA.room,
      coach: evA.coach,
      date: evB.date,
      startTime: evB.startTime,
      endTime: evB.endTime,
    });
    if (clashesA.length > 0) {
      return { ok: false, error: `Permutation bloquée pour « ${evA.title} » : ${clashesA[0].message}` };
    }
    const clashesB = detectScheduleConflicts(others, {
      id: evB.id,
      clubId: evB.clubId,
      room: evB.room,
      coach: evB.coach,
      date: evA.date,
      startTime: evA.startTime,
      endTime: evA.endTime,
    });
    if (clashesB.length > 0) {
      return { ok: false, error: `Permutation bloquée pour « ${evB.title} » : ${clashesB[0].message}` };
    }

    const updatedA: ScheduleEvent = {
      ...evA,
      date: evB.date,
      startTime: evB.startTime,
      endTime: evB.endTime,
    };
    const updatedB: ScheduleEvent = {
      ...evB,
      date: evA.date,
      startTime: evA.startTime,
      endTime: evA.endTime,
    };

    const nowIso = new Date().toISOString();
    const affectedClubIds = new Set([evA.clubId, evB.clubId]);
    const affectedCoachNames = new Set([evA.coach, evB.coach]);
    updateDb((prev) => ({
      ...prev,
      events: prev.events.map((ev) => {
        if (ev.id === evA.id) return { ...updatedA, updatedAt: nowIso };
        if (ev.id === evB.id) return { ...updatedB, updatedAt: nowIso };
        return ev;
      }),
      clubs: prev.clubs.map((c) =>
        affectedClubIds.has(c.id) ? { ...c, scheduleUpdatedAt: nowIso } : c
      ),
      coaches: (prev.coaches || []).map((co) =>
        affectedCoachNames.has(co.name) ? { ...co, scheduleUpdatedAt: nowIso } : co
      ),
      notifications: [
        {
          id: `nt-${Date.now()}`,
          title: 'Permutation d’horaires effectuée',
          message: `« ${evA.title} » ↔ « ${evB.title} » échangés sans conflit.`,
          category: 'info',
          severity: 'normal',
          createdAt: nowIso,
          read: false,
          targetRoles: ['admin', 'club', 'coach'],
          targetClubId: evA.clubId,
          actionView: 'schedule',
        },
        ...prev.notifications,
      ],
    }));
    pushToast(`Permutation réussie : « ${evA.title} » ↔ « ${evB.title} ».`);

    if (
      user &&
      canSyncClubRecordToCloud(
        { ...getClubOwnershipCtx(), emailVerified: user.emailVerified },
        updatedA.clubId
      ) &&
      canSyncClubRecordToCloud(
        { ...getClubOwnershipCtx(), emailVerified: user.emailVerified },
        updatedB.clubId
      )
    ) {
      const toPayload = (item: ScheduleEvent): SaveEventPayload & { id: string } => ({
        id: item.id,
        title: item.title,
        clubId: item.clubId,
        discipline: item.discipline,
        kind: item.kind,
        coach: item.coach,
        room: item.room,
        date: item.date,
        startTime: item.startTime,
        endTime: item.endTime,
        capacity: item.capacity,
        extraPrice: item.extraPrice,
        level: item.level,
        tournamentFormat: item.tournamentFormat,
        prizePool: item.prizePool,
      });
      void Promise.all([
        saveScheduleEventToCloud(user, toPayload(updatedA), false),
        saveScheduleEventToCloud(user, toPayload(updatedB), false),
      ]).catch((err) => {
        if (isQuotaExceededError(err)) {
          pushToast('Quota Cloud atteint pour le planning.', 'error');
        }
      });
    }
    return { ok: true };
  };

  const handleCreateEvent = (payload: NewEventPayload): { ok: boolean; error?: string } => {
    return handleSaveEvent(payload);
  };

  const handleSubmitCoachApplication = (
    payload: SubmitCoachApplicationPayload
  ): { ok: boolean; error?: string } => {
    if (!db) return { ok: false, error: 'Base locale indisponible.' };
    const club = db.clubs.find((c) => c.id === payload.clubId);
    const nowIso = new Date().toISOString();
    const newApp = {
      id: `ca-${Date.now()}`,
      ...payload,
      status: 'en_attente' as const,
      createdAt: nowIso,
    };
    updateDb((prev) => ({
      ...prev,
      coachApplications: [newApp, ...(prev.coachApplications || [])],
      notifications: [
        {
          id: `nt-${Date.now()}`,
          title: `Nouvelle candidature coach · ${payload.coachName}`,
          message: `Demande d’intégration pour ${club?.name || 'club'} (${payload.proposedDisciplines.join(', ')}) · ${payload.dossierFiles.length} pièce(s).`,
          category: 'info',
          severity: 'normal',
          createdAt: nowIso,
          read: false,
          targetRoles: ['admin', 'club'],
          targetClubId: payload.clubId,
          actionView: 'coach_hub',
        },
        ...prev.notifications,
      ],
    }));
    pushToast(`Candidature envoyée à ${club?.name || 'ce club'}.`);
    return { ok: true };
  };

  const handleSaveCoachProfile = (updated: CoachProfile) => {
    if (!db) return;
    const existingCoach = (db.coaches || []).find((c) => c.id === updated.id);
    if (
      mode === 'coach' &&
      !isAdmin &&
      existingCoach &&
      !ownedCoachesForSession.some((c) => c.id === existingCoach.id)
    ) {
      pushToast('Vous ne pouvez modifier que votre propre fiche coach.', 'error');
      return;
    }
    const nowIso = new Date().toISOString();
    const normalized: CoachProfile = {
      ...updated,
      ownerUid: existingCoach?.ownerUid || updated.ownerUid || user?.uid || undefined,
      lastUpdatedAt: nowIso,
      scheduleUpdatedAt: updated.scheduleUpdatedAt || nowIso,
    };
    updateDb((prev) => {
      const existing = prev.coaches || [];
      const exists = existing.some((c) => c.id === normalized.id);
      const nextCoaches = exists
        ? existing.map((c) => (c.id === normalized.id ? normalized : c))
        : [...existing, normalized];
      return {
        ...prev,
        coaches: nextCoaches,
        settings: {
          ...prev.settings,
          activeCoachId:
            mode === 'coach' ? normalized.id : prev.settings.activeCoachId || normalized.id,
        },
      };
    });
    if (user && user.emailVerified && (isAdmin || mode === 'coach')) {
      void saveCoachToCloud(user, normalized).catch((err) => {
        if (isQuotaExceededError(err)) {
          pushToast('Quota Cloud atteint pour aujourd’hui.', 'error');
        } else {
          pushToast('Fiche enregistrée localement (synchronisation Cloud réservée au propriétaire/admin).', 'info');
        }
      });
    }
    pushToast(
      normalized.affiliationType === 'independant'
        ? `Fiche publique de ${normalized.name} enregistrée (Indépendant · Free-lance).`
        : `Fiche publique de ${normalized.name} enregistrée.`
    );
  };

  const handleUpdateCoachLocation = (coachId: string, lat: number, lng: number) => {
    if (!db) return;
    const existing = (db.coaches || []).find((c) => c.id === coachId);
    if (!existing) return;
    if (
      mode === 'coach' &&
      !isAdmin &&
      !ownedCoachesForSession.some((c) => c.id === existing.id)
    ) {
      pushToast('Vous ne pouvez déplacer que votre propre fiche coach.', 'error');
      return;
    }
    const updatedCoach: CoachProfile = {
      ...existing,
      lat,
      lng,
      lastUpdatedAt: new Date().toISOString(),
    };
    updateDb((prev) => ({
      ...prev,
      coaches: (prev.coaches || []).map((c) => (c.id === coachId ? updatedCoach : c)),
    }));
    if (user && user.emailVerified && (isAdmin || mode === 'coach')) {
      void saveCoachToCloud(user, updatedCoach).catch((err) => {
        if (isQuotaExceededError(err)) {
          pushToast('Quota Cloud atteint pour aujourd’hui.', 'error');
        } else {
          pushToast('Position enregistrée localement (synchronisation Cloud réservée au propriétaire/admin).', 'info');
        }
      });
    }
    pushToast(`Position de ${updatedCoach.name} enregistrée sur la carte.`);
  };

  const handleReviewCoachApplication = (
    appId: string,
    status: 'acceptee' | 'refusee',
    reviewNote?: string
  ) => {
    if (!db) return;
    const target = (db.coachApplications || []).find((a) => a.id === appId);
    if (!target) return;
    const activeClubId = mode === 'club' ? safeManagedClubId : db.settings.activeClubManagerId;
    const canReviewApp =
      isAdmin ||
      mode === 'admin' ||
      (mode === 'club' && Boolean(activeClubId && target.clubId === activeClubId));
    if (!canReviewApp) {
      pushToast('Action réservée au club concerné ou à l’administrateur.', 'error');
      return;
    }
    const nowIso = new Date().toISOString();
    const clubName = db.clubs.find((c) => c.id === target.clubId)?.name || 'le club';
    const reviewerLabel =
      mode === 'club'
        ? db.clubs.find((c) => c.id === activeClubId)?.managerName || 'Direction Club'
        : user?.email || 'Admin';
    updateDb((prev) => {
      const nextApps = (prev.coachApplications || []).map((a) =>
        a.id === appId ? { ...a, status, reviewedAt: nowIso, reviewNote } : a
      );
      const nextRoleRequests =
        status === 'acceptee'
          ? markMatchingPendingRoleRequestValidated(
              prev.roleRequests || [],
              { email: target.email },
              'coach',
              reviewerLabel,
              nowIso
            )
          : prev.roleRequests || [];
      let nextCoaches = prev.coaches || [];
      if (status === 'acceptee') {
        const matchIdx = nextCoaches.findIndex(
          (c) =>
            (target.email && c.email && c.email.toLowerCase() === target.email.toLowerCase()) ||
            c.name.toLowerCase() === target.coachName.toLowerCase()
        );
        if (matchIdx >= 0) {
          const existing = nextCoaches[matchIdx];
          const mergedSpecialties = Array.from(
            new Set([...existing.specialties, ...target.proposedDisciplines])
          );
          const mergedCerts = Array.from(
            new Set([...(existing.certifications || []), ...(target.certifications || [])])
          );
          const updatedCoach: CoachProfile = {
            ...existing,
            affiliationType: 'club',
            primaryClubId: target.clubId,
            specialties: mergedSpecialties,
            certifications: mergedCerts.length > 0 ? mergedCerts : existing.certifications,
            experienceYears: target.experienceYears ?? existing.experienceYears,
            hourlyRateDzd: target.hourlyRateDzd ?? existing.hourlyRateDzd,
            city: target.city || existing.city,
            availabilitySummary: target.availabilitySummary || existing.availabilitySummary,
            status: 'valide',
            isPublic: existing.isPublic ?? true,
            validatedByClubId: target.clubId,
            validatedBy: mode === 'club' ? 'Direction Club' : user?.email || 'Admin',
            validatedAt: nowIso,
            lastUpdatedAt: nowIso,
          };
          nextCoaches = nextCoaches.map((c, idx) => (idx === matchIdx ? updatedCoach : c));
        } else {
          const initialServices = target.servicesProposed?.trim()
            ? [
                {
                  id: `svc-${Date.now()}`,
                  title: `Accompagnement ${target.proposedDisciplines[0] || 'Sportif'}`,
                  discipline: target.proposedDisciplines[0],
                  format: 'club' as const,
                  durationMinutes: 60,
                  priceDzd: target.hourlyRateDzd || 2500,
                  description: target.servicesProposed.trim(),
                },
              ]
            : undefined;
          nextCoaches = [
            ...nextCoaches,
            {
              id: `coach-${Date.now()}`,
              name: target.coachName,
              email:
                target.email ||
                `${target.coachName.toLowerCase().replace(/\s+/g, '.')}@pulseclub.dz`,
              phone: target.phone,
              primaryClubId: target.clubId,
              affiliationType: 'club',
              specialties: target.proposedDisciplines,
              weeklyHoursTarget: 16,
              bio: target.message || 'Coach intégré via candidature PulseClub.',
              city: target.city,
              experienceYears: target.experienceYears,
              hourlyRateDzd: target.hourlyRateDzd,
              certifications: target.certifications,
              availabilitySummary: target.availabilitySummary,
              acceptsNewClients: true,
              services: initialServices,
              worksOnHolidays: false,
              status: 'valide',
              isPublic: true,
              validatedByClubId: target.clubId,
              validatedBy: mode === 'club' ? 'Direction Club' : user?.email || 'Admin',
              validatedAt: nowIso,
              lastUpdatedAt: nowIso,
              scheduleUpdatedAt: nowIso,
            },
          ];
        }
      }
      return {
        ...prev,
        coachApplications: nextApps,
        roleRequests: nextRoleRequests,
        coaches: nextCoaches,
        notifications: [
          {
            id: `nt-${Date.now()}`,
            title:
              status === 'acceptee'
                ? `Candidature acceptée · ${target.coachName}`
                : `Candidature refusée · ${target.coachName}`,
            message:
              status === 'acceptee'
                ? `Coach ${target.coachName} est désormais rattaché à ${clubName}.`
                : `La demande d’intégration de ${target.coachName} a été refusée.`,
            category: 'info',
            severity: 'normal',
            createdAt: nowIso,
            read: false,
            targetRoles: ['admin', 'club', 'coach'],
            targetClubId: target.clubId,
            targetEmail: target.email,
            actionView: 'coach_hub',
          },
          ...prev.notifications,
        ],
      };
    });
    pushToast(
      status === 'acceptee'
        ? `${target.coachName} est maintenant intégré(e) à ${clubName}.`
        : `Candidature de ${target.coachName} refusée.`
    );
  };

  const handlePublishMasterclass = (
    payload: PublishMasterclassPayload
  ): { ok: boolean; error?: string } => {
    if (!db) return { ok: false, error: 'Base locale indisponible.' };
    const nowIso = new Date().toISOString();
    const matchingClubs = findMatchingClubsForDiscipline(db.clubs, payload.discipline);
    const matchingMembers = findMatchingMembersForDiscipline(db.members, payload.discipline);
    const proposalId = `mc-${Date.now()}`;
    const proposal = {
      id: proposalId,
      ...payload,
      targetClubIds: matchingClubs.map((c) => c.id),
      linkedAdId: `ad-mc-${proposalId}`,
      interestedClubIds: [],
      interestedMemberIds: [],
      status: 'publiee' as const,
      createdAt: nowIso,
    };
    const autoAd = {
      ...buildMasterclassAdCampaign(
        proposal,
        matchingClubs.length,
        matchingMembers.length
      ),
      status: (isPrimaryAdmin ? 'active' : 'en_attente') as AdStatus,
    };

    updateDb((prev) => ({
      ...prev,
      masterclasses: [proposal, ...(prev.masterclasses || [])],
      ads: [autoAd, ...(prev.ads || [])],
      notifications: [
        {
          id: `nt-${Date.now()}`,
          title: `Nouveau ${payload.format} · ${payload.title}`,
          message: `${payload.discipline} par Coach ${payload.coachName} — pub Ads activée & suggéré à ${matchingClubs.length} club(s) et ${matchingMembers.length} adhérent(s).`,
          category: 'info',
          severity: 'normal',
          createdAt: nowIso,
          read: false,
          targetRoles: ['admin', 'club', 'coach', 'client', 'visiteur'],
          actionView: 'coach_hub',
        },
        ...prev.notifications,
      ],
    }));
    pushToast(`Stage publié ! Annonce Ads active & suggéré à ${matchingClubs.length} club(s) et ${matchingMembers.length} adhérent(s).`);
    return { ok: true };
  };

  const handleToggleMasterclassInterestClub = (masterclassId: string, clubId: string) => {
    if (!db || !clubId) return;
    updateDb((prev) => ({
      ...prev,
      masterclasses: (prev.masterclasses || []).map((mc) => {
        if (mc.id !== masterclassId) return mc;
        const exists = mc.interestedClubIds.includes(clubId);
        return {
          ...mc,
          interestedClubIds: exists
            ? mc.interestedClubIds.filter((id) => id !== clubId)
            : [...mc.interestedClubIds, clubId],
        };
      }),
    }));
    pushToast('Intérêt club mis à jour pour cette proposition.');
  };

  const handleToggleMasterclassInterestMember = (masterclassId: string, memberId: string) => {
    if (!db || !memberId) return;
    updateDb((prev) => ({
      ...prev,
      masterclasses: (prev.masterclasses || []).map((mc) => {
        if (mc.id !== masterclassId) return mc;
        const exists = mc.interestedMemberIds.includes(memberId);
        return {
          ...mc,
          interestedMemberIds: exists
            ? mc.interestedMemberIds.filter((id) => id !== memberId)
            : [...mc.interestedMemberIds, memberId],
        };
      }),
    }));
    pushToast('Votre intérêt pour ce stage / masterclass a été enregistré.');
  };

  const handleDeleteEvent = (eventId: string) => {
    if (!canManageScheduleAndTournaments(mode)) {
      pushToast('Action réservée aux administrateurs, clubs et coachs.', 'error');
      return;
    }
    if (!db) return;
    const ev = db.events.find((e) => e.id === eventId);
    if (ev && !assertClubActionAllowed(ev.clubId).ok) return;
    const nowIso = new Date().toISOString();
    updateDb((prev) => ({
      ...prev,
      events: prev.events.filter((e) => e.id !== eventId),
      clubs: ev
        ? prev.clubs.map((c) => (c.id === ev.clubId ? { ...c, scheduleUpdatedAt: nowIso } : c))
        : prev.clubs,
      coaches: ev
        ? (prev.coaches || []).map((co) =>
            co.name === ev.coach ? { ...co, scheduleUpdatedAt: nowIso } : co
          )
        : prev.coaches,
      notifications: ev
        ? [
            {
              id: `nt-${Date.now()}`,
              title: `Créneau annulé · ${ev.title}`,
              message: `La séance du ${ev.date} (${ev.startTime}–${ev.endTime}) a été retirée du planning.`,
              category: 'info',
              severity: 'warning',
              createdAt: nowIso,
              read: false,
              targetRoles: ['admin', 'club', 'coach', 'client'],
              targetClubId: ev.clubId,
              actionView: 'schedule',
            },
            ...prev.notifications,
          ]
        : prev.notifications,
    }));
    if (
      user &&
      ev &&
      canSyncClubRecordToCloud(
        { ...getClubOwnershipCtx(), emailVerified: user.emailVerified },
        ev.clubId
      )
    ) {
      void deleteScheduleEventFromCloud(eventId).catch(() => {
        pushToast('Suppression Cloud du créneau impossible.', 'error');
      });
    }
    pushToast('Créneau supprimé du planning.', 'info');
  };

  const handleUpdateMemberDisciplines = (memberId: string, disciplines: Discipline[]) => {
    if (!db) return;
    if (disciplines.length === 0) {
      pushToast('Sélectionnez au moins une discipline.', 'error');
      return;
    }
    updateDb((prev) => ({
      ...prev,
      members: prev.members.map((m) =>
        m.id === memberId ? { ...m, disciplines } : m
      ),
    }));
    pushToast(`Profil multidiscipline mis à jour (${disciplines.join(', ')}).`);
  };

  const handleBookConflictFreePack = (memberId: string, eventIds: string[]) => {
    if (!db || eventIds.length === 0) return;
    const member = db.members.find((m) => m.id === memberId);
    if (!member) return;
    let addedCount = 0;
    updateDb((prev) => {
      const bookedEvents = prev.events.filter((e) => e.registeredMemberIds.includes(memberId));
      const accepted: typeof prev.events = [];
      const nextEvents = prev.events.map((ev) => {
        if (!eventIds.includes(ev.id)) return ev;
        if (ev.registeredMemberIds.includes(memberId)) return ev;
        if (ev.registeredMemberIds.length >= ev.capacity) return ev;
        const clash = findMemberEventConflicts(
          [
            ...bookedEvents,
            ...accepted.map((a) => ({ ...a, registeredMemberIds: [...a.registeredMemberIds, memberId] })),
          ],
          memberId,
          ev
        );
        if (clash.length > 0) return ev;
        accepted.push(ev);
        addedCount += 1;
        return { ...ev, registeredMemberIds: [...ev.registeredMemberIds, memberId] };
      });
      if (addedCount === 0) return prev;
      return {
        ...prev,
        events: nextEvents,
        notifications: [
          {
            id: `nt-multi-${Date.now()}`,
            title: `Planning multidiscipline confirmé`,
            message: `${addedCount} séance(s) ajoutée(s) sans chevauchement pour ${member.fullName}.`,
            category: 'info',
            severity: 'normal',
            createdAt: new Date().toISOString(),
            read: false,
            targetRoles: ['client'],
            targetMemberId: memberId,
            targetClubId: member.clubId,
            actionView: 'schedule',
          },
          ...prev.notifications,
        ],
      };
    });
    if (addedCount > 0) {
      pushToast(`${addedCount} séance(s) multidiscipline réservée(s) sans aucun chevauchement !`);
    } else {
      pushToast('Aucune nouvelle séance libre sans chevauchement à ajouter.', 'info');
    }
  };

  const handleToggleRegister = (eventId: string, memberId: string) => {
    if (mode === 'visiteur') {
      pushToast('Les visiteurs peuvent uniquement voter et envoyer un feedback.', 'info');
      return;
    }
    if (!db) return;
    const ev = db.events.find((e) => e.id === eventId);
    const member = db.members.find((m) => m.id === memberId);
    if (!ev || !member) return;

    const already = ev.registeredMemberIds.includes(memberId);
    const waitlist = db.waitlistByEvent?.[eventId] || [];
    const onWaitlist = waitlist.includes(memberId);

    if (!already) {
      const conflicts = findMemberEventConflicts(db.events, memberId, ev);
      if (conflicts.length > 0) {
        const c = conflicts[0];
        pushToast(
          `Chevauchement bloqué : ${member.fullName} est déjà inscrit(e) à « ${c.title} » (${c.discipline}, ${c.startTime}–${c.endTime}).`,
          'error'
        );
        return;
      }
      const check = canRegisterForEvent(ev, memberId, db.events);
      if (!check.ok) {
        // Event is full -> toggle automatic waitlist
        updateDb((prev) => {
          const prevWl = prev.waitlistByEvent?.[eventId] || [];
          const nextWl = onWaitlist
            ? prevWl.filter((id) => id !== memberId)
            : [...prevWl, memberId];
          return {
            ...prev,
            waitlistByEvent: { ...(prev.waitlistByEvent || {}), [eventId]: nextWl },
            notifications: onWaitlist
              ? prev.notifications
              : [
                  {
                    id: `nt-wl-${Date.now()}`,
                    title: `Liste d’attente · ${ev.title}`,
                    message: `${member.fullName} est en position #${nextWl.length}. Promotion automatique dès qu’une place se libère.`,
                    category: 'info',
                    severity: 'normal',
                    createdAt: new Date().toISOString(),
                    read: false,
                    targetRoles: ['client', 'club', 'admin'],
                    targetMemberId: memberId,
                    targetClubId: ev.clubId,
                    actionView: 'schedule',
                  },
                  ...prev.notifications,
                ],
          };
        });
        pushToast(
          onWaitlist
            ? `${member.fullName} retiré(e) de la liste d’attente.`
            : `Séance complète — ${member.fullName} ajouté(e) en liste d’attente (#${waitlist.length + 1}).`,
          'info'
        );
        return;
      }
    }

    // If cancelling and someone is waiting -> auto-promote first waiting member
    const promotedId = already && waitlist.length > 0 ? waitlist[0] : null;
    const promotedMember = promotedId
      ? db.members.find((m) => m.id === promotedId)
      : undefined;

    updateDb((prev) => {
      const currentWl = prev.waitlistByEvent?.[eventId] || [];
      const nextWl = promotedId ? currentWl.slice(1) : currentWl;
      return {
        ...prev,
        events: prev.events.map((item) => {
          if (item.id !== eventId) return item;
          let nextIds = already
            ? item.registeredMemberIds.filter((id) => id !== memberId)
            : [...item.registeredMemberIds, memberId];
          if (promotedId && !nextIds.includes(promotedId)) {
            nextIds = [...nextIds, promotedId];
          }
          return { ...item, registeredMemberIds: nextIds };
        }),
        waitlistByEvent: { ...(prev.waitlistByEvent || {}), [eventId]: nextWl },
        notifications: promotedMember
          ? [
              {
                id: `nt-promo-${Date.now()}`,
                title: `Place libérée · ${ev.title}`,
                message: `${promotedMember.fullName} a été promu(e) automatiquement depuis la liste d’attente !`,
                category: 'info',
                severity: 'urgent',
                createdAt: new Date().toISOString(),
                read: false,
                targetRoles: ['client', 'club', 'coach', 'admin'],
                targetMemberId: promotedMember.id,
                targetClubId: ev.clubId,
                actionView: 'schedule',
              },
              ...prev.notifications,
            ]
          : prev.notifications,
      };
    });

    if (promotedMember) {
      sendBrowserNotification(
        `Place libérée · ${ev.title}`,
        `${promotedMember.fullName} est inscrit(e) automatiquement.`
      );
      pushToast(
        `${member.fullName} désinscrit(e) — ${promotedMember.fullName} promu(e) depuis la liste d’attente !`,
        'success'
      );
      return;
    }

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
                targetRoles: ['admin', 'club', 'coach'],
                targetMemberId: memberId,
                targetClubId: member.clubId,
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
    const nowIso = new Date().toISOString();
    const autoApproved = isPrimaryAdmin;
    const newClub: Club = {
      ...clubData,
      id: `club-${Date.now()}`,
      ownerUid: user?.uid || undefined,
      rating: 4.9,
      moderationStatus: autoApproved ? 'valide' : 'en_attente',
      isPublic: autoApproved,
      validatedBy: autoApproved ? PRIMARY_ADMIN_EMAIL : undefined,
      validatedAt: autoApproved ? nowIso : undefined,
      lastUpdatedAt: nowIso,
      scheduleUpdatedAt: nowIso,
    };
    recentlyCreatedClubIdsRef.current.add(newClub.id);
    updateDb((prev) => ({
      ...prev,
      clubs: [...prev.clubs, newClub],
      settings:
        mode === 'club'
          ? { ...prev.settings, activeClubManagerId: newClub.id }
          : prev.settings,
      notifications: autoApproved
        ? prev.notifications
        : [
            {
              id: `nt-${Date.now()}`,
              title: `Validation club requise · ${newClub.name}`,
              message: `Nouveau club soumis — doit être validé par ${PRIMARY_ADMIN_EMAIL} avant d’être public.`,
              category: 'info',
              severity: 'warning',
              createdAt: nowIso,
              read: false,
              targetRoles: ['admin'],
              actionView: 'governance',
            },
            ...prev.notifications,
          ],
    }));
    if (user && user.emailVerified) {
      void saveClubToCloud(user, newClub, true).catch((err) => {
        if (isQuotaExceededError(err)) {
          pushToast('Quota Cloud atteint pour aujourd’hui.', 'error');
        } else {
          pushToast('Club enregistré localement, mais la synchronisation Cloud a échoué.', 'error');
        }
      });
    } else if (user && !user.emailVerified) {
      pushToast('Vérifiez votre e-mail pour synchroniser ce club dans le Cloud.', 'info');
    }
    emitAudit({
      category: 'club',
      severity: autoApproved ? 'info' : 'warning',
      action: autoApproved ? 'Club créé et validé' : 'Club soumis pour validation',
      summary: autoApproved
        ? `Club « ${clubData.name} » ajouté et publié immédiatement.`
        : `Club « ${clubData.name} » créé en attente de validation Founder.`,
      targetType: 'club',
      targetId: newClub.id,
      targetLabel: clubData.name,
      clubId: newClub.id,
      clubName: clubData.name,
      metadata: { city: clubData.city, autoApproved },
    });
    pushToast(
      autoApproved
        ? `Club ${clubData.name} validé et ajouté au réseau public.`
        : `Club ${clubData.name} créé en attente de validation par ${PRIMARY_ADMIN_EMAIL}.`
    );
    return newClub.id;
  };

  const handleUpdateClub = (clubId: string, patch: Partial<Omit<Club, 'id'>>) => {
    if (!db) return;
    if (!assertClubActionAllowed(clubId).ok) return;
    const existingClub = db.clubs.find((c) => c.id === clubId);
    if (!existingClub) return;
    const nowIso = new Date().toISOString();
    const updatedClub: Club = {
      ...existingClub,
      ...patch,
      lastUpdatedAt: patch.lastUpdatedAt || nowIso,
    };
    updateDb((prev) => ({
      ...prev,
      clubs: prev.clubs.map((c) => (c.id === clubId ? updatedClub : c)),
    }));
    if (user && user.emailVerified && (isAdmin || mode === 'club')) {
      void saveClubToCloud(user, updatedClub, false).catch((err) => {
        if (isQuotaExceededError(err)) {
          pushToast('Quota Cloud atteint pour aujourd’hui.', 'error');
        } else {
          pushToast('Modification enregistrée localement (synchronisation Cloud réservée au propriétaire/admin).', 'info');
        }
      });
    }
    emitAudit({
      category: 'club',
      severity: 'info',
      action: 'Club modifié',
      summary: `Fiche du club « ${updatedClub.name} » mise à jour.`,
      targetType: 'club',
      targetId: clubId,
      targetLabel: updatedClub.name,
      clubId,
      clubName: updatedClub.name,
      metadata: { fields: Object.keys(patch).join(', ') },
    });
    pushToast(`Club ${updatedClub.name} mis à jour.`);
  };

  const handleDeleteClub = (clubId: string) => {
    if (!isAdmin && mode === 'club') {
      pushToast('La suppression définitive d’un club est réservée à l’administrateur.', 'error');
      return;
    }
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
    emitAudit({
      category: 'club',
      severity: 'critical',
      action: 'Club supprimé',
      summary: `Club « ${target?.name || clubId} » retiré définitivement du réseau.`,
      targetType: 'club',
      targetId: clubId,
      targetLabel: target?.name,
      clubId,
      clubName: target?.name,
    });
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

  const handleSaveCatalogItem = (item: CatalogItem) => {
    if (mode === 'visiteur') {
      pushToast('Action non autorisée en mode Visiteur.', 'info');
      return;
    }
    const existingItem = (db?.catalog || []).find((x) => x.id === item.id);
    if (!assertClubActionAllowed(item.clubId, existingItem?.clubId).ok) return;
    updateDb((prev) => {
      const current = prev.catalog || [];
      const exists = current.some((x) => x.id === item.id);
      return {
        ...prev,
        catalog: exists
          ? current.map((x) => (x.id === item.id ? item : x))
          : [item, ...current],
      };
    });
  };

  const handleDeleteCatalogItem = (itemId: string) => {
    if (mode === 'visiteur') {
      pushToast('Action non autorisée en mode Visiteur.', 'info');
      return;
    }
    const existingItem = (db?.catalog || []).find((x) => x.id === itemId);
    if (existingItem && !assertClubActionAllowed(existingItem.clubId).ok) return;
    updateDb((prev) => ({
      ...prev,
      catalog: (prev.catalog || []).filter((x) => x.id !== itemId),
    }));
  };

  const handleCompleteCatalogOrder = (
    payload: CatalogOrderPayload
  ): { ok: boolean; error?: string } => {
    if (mode === 'visiteur') {
      const msg = 'Les visiteurs ne peuvent pas passer de commande.';
      pushToast(msg, 'info');
      return { ok: false, error: msg };
    }
    if (!db) return { ok: false, error: 'Base locale indisponible.' };
    const nowIso = new Date().toISOString();
    let usedCardId: string | undefined;

    if (payload.paymentMethod === 'carte_prepayee') {
      const targetMember =
        db.members.find((m) => m.id === (payload.memberId || db.settings.activeClientMemberId)) ||
        db.members[0];
      const card = targetMember
        ? db.prepaidCards.find(
            (c) => c.id === targetMember.prepaidCardId || c.memberId === targetMember.id
          )
        : undefined;
      const debit = validatePrepaidDebit(card, payload.totalPrice);
      if (!debit.ok || !card) {
        return { ok: false, error: debit.reason || 'Carte prépayée invalide ou solde insuffisant.' };
      }
      usedCardId = card.id;
    }

    updateDb((prev) => {
      const currentCatalog = prev.catalog || [];
      const existsInCatalog = currentCatalog.some((x) => x.id === payload.item.id);
      const updatedItem: CatalogItem = {
        ...payload.item,
        stock: typeof payload.newStock === 'number' ? payload.newStock : payload.item.stock,
        isAvailable: payload.newAvailable,
        updatedAt: nowIso,
      };
      return {
        ...prev,
        catalog: existsInCatalog
          ? currentCatalog.map((x) => (x.id === payload.item.id ? updatedItem : x))
          : [updatedItem, ...currentCatalog],
        catalogOrders: [payload.order, ...(prev.catalogOrders || [])],
        prepaidCards: usedCardId
          ? prev.prepaidCards.map((c) =>
              c.id === usedCardId
                ? {
                    ...c,
                    balance: Math.max(0, Math.round((c.balance - payload.totalPrice) * 100) / 100),
                    lastUsedAt: nowIso,
                  }
                : c
            )
          : prev.prepaidCards,
        payments: [
          {
            id: `pay-${Date.now()}`,
            receiptNumber: payload.receiptNumber,
            clubId: payload.item.clubId,
            payerName: payload.order.buyerName,
            memberId: payload.memberId,
            category: 'extra',
            description: `Catalogue : ${payload.item.title} ×${payload.quantity}`,
            amount: payload.totalPrice,
            method: payload.paymentMethod,
            prepaidCardId: usedCardId,
            date: nowIso,
            operator: payload.paymentMethod === 'carte_prepayee' ? 'Commande App' : 'À encaisser',
          },
          ...prev.payments,
        ],
        notifications: [
          {
            id: `nt-ord-${Date.now()}`,
            title: `Commande ${payload.receiptNumber} · ${payload.item.title}`,
            message: `${payload.order.buyerName} (+${payload.pointsEarned} pts fidélité) — ${formatCurrency(
              payload.totalPrice,
              payload.item.currency
            )}.`,
            category: 'info',
            severity: 'normal',
            createdAt: nowIso,
            read: false,
            targetRoles: ['admin', 'club', 'client'],
            targetMemberId: payload.memberId,
            targetClubId: payload.order.clubId,
            actionView: 'catalog',
          },
          ...prev.notifications,
        ],
      };
    });

    setCelebrationTrigger((c) => c + 1);
    return { ok: true };
  };

  const handleApplyReferral = (
    memberId: string,
    code: string
  ): { ok: boolean; message: string } => {
    if (!db) return { ok: false, message: 'Base locale indisponible.' };
    if (db.referredBy?.[memberId]) {
      return { ok: false, message: 'Vous avez déjà utilisé un code de parrainage.' };
    }
    const normalized = code.trim().toUpperCase();
    const cleanedCode = normalized.replace(/^PARRAIN-/, '');
    const self = db.members.find((m) => m.id === memberId);
    if (!self) return { ok: false, message: 'Profil adhérent introuvable.' };
    if (self.memberCode.toUpperCase() === cleanedCode) {
      return { ok: false, message: 'Vous ne pouvez pas utiliser votre propre code de parrainage.' };
    }
    const referrer = db.members.find((m) => m.memberCode.toUpperCase() === cleanedCode);
    if (!referrer) {
      return { ok: false, message: `Aucun membre trouvé pour le code « ${normalized} ».` };
    }

    updateDb((prev) => ({
      ...prev,
      referredBy: {
        ...(prev.referredBy || {}),
        [memberId]: referrer.fullName,
      },
      loyaltyPoints: {
        ...(prev.loyaltyPoints || {}),
        [memberId]: (prev.loyaltyPoints?.[memberId] || 0) + 150,
        [referrer.id]: (prev.loyaltyPoints?.[referrer.id] || 0) + 150,
      },
      notifications: [
        {
          id: `nt-ref-${Date.now()}`,
          title: `Bonus parrainage (+150 pts) !`,
          message: `${self.fullName} et ${referrer.fullName} ont chacun reçu +150 points fidélité.`,
          category: 'info',
          severity: 'normal',
          createdAt: new Date().toISOString(),
          read: false,
          targetRoles: ['client'],
          targetMemberId: memberId,
        },
        ...prev.notifications,
      ],
    }));
    setCelebrationTrigger((c) => c + 1);
    return {
      ok: true,
      message: `Bravo ! +150 pts crédités pour vous et votre parrain ${referrer.fullName}.`,
    };
  };

  const handleRedeemReward = (
    memberId: string,
    title: string,
    pointsCost: number
  ): LoyaltyRewardRecord | null => {
    if (!db) return null;
    const balance = computeMemberLoyaltyBalance(db, memberId).balance;
    if (balance < pointsCost) return null;
    const record: LoyaltyRewardRecord = {
      id: `rew-${Date.now()}`,
      memberId,
      title,
      pointsCost,
      code: generateCode('FID', 1000 + Math.floor(Math.random() * 8999)),
      redeemedAt: new Date().toISOString(),
    };
    updateDb((prev) => ({
      ...prev,
      redeemedRewards: [record, ...(prev.redeemedRewards || [])],
    }));
    setCelebrationTrigger((c) => c + 1);
    return record;
  };

  const handleKioskCheckIn = (memberId: string, clubId: string, note?: string) => {
    if (!db) return;
    const member = db.members.find((m) => m.id === memberId);
    if (!member) return;
    const discipline = member.disciplines[0];
    if (!discipline) {
      pushToast('Aucune discipline active n’est associée à cet adhérent.', 'error');
      return;
    }
    const now = new Date();
    updateDb((prev) => ({
      ...prev,
      attendance: [
        {
          id: `att-kiosk-${Date.now()}`,
          memberId,
          clubId,
          discipline,
          date: now.toISOString().slice(0, 10),
          checkInTime: now.toTimeString().slice(0, 5),
          status: 'present',
          note: note || 'Check-in kiosque',
        },
        ...prev.attendance,
      ],
      syncQueue: !isOnline
        ? [
            createSyncTask('kiosk_checkin', `Check-in ${member.fullName}`, {
              memberId,
              clubId,
            }),
            ...(prev.syncQueue || []),
          ]
        : prev.syncQueue,
    }));
    setCelebrationTrigger((c) => c + 1);
  };

  const handleScanSmartReminders = (memberId?: string): number => {
    if (!db) return 0;
    const fresh = generateSmartReminders(db, memberId);
    if (fresh.length === 0) {
      pushToast('Aucun nouveau rappel urgent détecté sur les 3 prochains jours.', 'info');
      return 0;
    }
    updateDb((prev) => ({
      ...prev,
      notifications: [...fresh, ...prev.notifications],
    }));
    const urgent = fresh.find((n) => n.severity === 'urgent') || fresh[0];
    if (urgent) {
      sendBrowserNotification(urgent.title, urgent.message);
    }
    pushToast(`${fresh.length} nouveau(x) rappel(s) intelligent(s) ajouté(s) !`, 'success');
    return fresh.length;
  };

  const handleSendAnnouncement = (
    title: string,
    message: string,
    category: AppNotification['category']
  ) => {
    if (mode === 'visiteur') {
      pushToast('Les visiteurs ne peuvent pas envoyer d’annonces.', 'error');
      return;
    }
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
          targetRoles:
            mode === 'club'
              ? ['club', 'coach', 'client']
              : ['admin', 'club', 'coach', 'client', 'visiteur'],
          targetClubId:
            mode === 'club' ? prev.settings.activeClubManagerId || prev.clubs[0]?.id : undefined,
        },
        ...prev.notifications,
      ],
    }));
    pushToast('Annonce publiée aux adhérents.');
  };

  const handleCreateTournament = (tournament: Tournament) => {
    if (!canManageScheduleAndTournaments(mode)) {
      pushToast('Seuls les administrateurs, clubs et coachs peuvent créer un tournoi.', 'error');
      return;
    }
    if (!assertClubActionAllowed(tournament.clubId).ok) return;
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
          targetRoles: ['admin', 'club', 'coach', 'client', 'visiteur'],
          targetClubId: tournament.clubId,
          actionView: 'tournaments',
        },
        ...prev.notifications,
      ],
    }));
    if (
      user &&
      isOnline &&
      canSyncClubRecordToCloud(
        { ...getClubOwnershipCtx(), emailVerified: user.emailVerified },
        tournament.clubId
      )
    ) {
      void saveTournamentToCloud(user, tournament, true).catch(() => {
        pushToast('Tournoi sauvegardé en local (synchro Cloud indisponible).', 'info');
      });
    }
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
    if (!canManageScheduleAndTournaments(mode)) {
      const msg = 'Action réservée aux administrateurs, clubs et coachs.';
      pushToast(msg, 'error');
      return { ok: false, error: msg };
    }
    if (!db) return { ok: false, error: 'Base locale indisponible.' };
    const existing = (db.tournaments || []).find((t) => t.id === tournamentId);
    if (!existing) return { ok: false, error: 'Tournoi introuvable.' };
    const scopeCheck = assertClubActionAllowed(existing.clubId);
    if (!scopeCheck.ok) return scopeCheck;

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
                targetRoles: ['admin', 'club', 'coach', 'client', 'visiteur'],
                targetClubId: updated.clubId,
                actionView: 'tournaments',
              },
              ...prev.notifications,
            ]
          : prev.notifications,
    }));
    if (
      user &&
      isOnline &&
      canSyncClubRecordToCloud(
        { ...getClubOwnershipCtx(), emailVerified: user.emailVerified },
        updated.clubId
      )
    ) {
      void saveTournamentToCloud(user, updated, false).catch(() => {
        // Local state stays updated
      });
    }
    setCelebrationTrigger((c) => c + 1);
    pushToast(
      crownedNow && champName
        ? `Champion couronné : ${champName} !`
        : 'Score enregistré — vainqueur qualifié au tour suivant.'
    );
    return { ok: true };
  };

  const handleDeleteTournament = (tournamentId: string) => {
    if (!canManageScheduleAndTournaments(mode)) {
      pushToast('Action réservée aux administrateurs, clubs et coachs.', 'error');
      return;
    }
    const targetTournament = (db?.tournaments || []).find((t) => t.id === tournamentId);
    if (targetTournament && !assertClubActionAllowed(targetTournament.clubId).ok) return;
    updateDb((prev) => ({
      ...prev,
      tournaments: (prev.tournaments || []).filter((t) => t.id !== tournamentId),
    }));
    if (
      user &&
      isOnline &&
      targetTournament &&
      canSyncClubRecordToCloud(
        { ...getClubOwnershipCtx(), emailVerified: user.emailVerified },
        targetTournament.clubId
      )
    ) {
      void deleteTournamentFromCloud(tournamentId).catch(() => {
        pushToast('Suppression Cloud du tournoi impossible.', 'error');
      });
    }
    pushToast('Tournoi supprimé.', 'info');
  };

  const handleUpdateCatalogOrderStatus = (orderId: string, status: CatalogOrderStatus) => {
    updateDb((prev) => ({
      ...prev,
      catalogOrders: (prev.catalogOrders || []).map((o) =>
        o.id === orderId ? { ...o, status } : o
      ),
      syncQueue: !isOnline
        ? [
            createSyncTask('catalog_order_status', `Statut commande ${orderId}`, {
              orderId,
              status,
            }),
            ...(prev.syncQueue || []),
          ]
        : prev.syncQueue,
    }));
    if (isOnline && user && user.emailVerified && !orderId.startsWith('ord-local')) {
      void updateCatalogOrderStatusCloud(orderId, status).catch(() => {
        // Kept locally even if Cloud receipt isn't owned or offline
      });
    }
  };

  const handleAddTrainingPlan = (
    item: Omit<TrainingPlanItem, 'id' | 'createdAt' | 'completed'>
  ) => {
    const newItem: TrainingPlanItem = {
      ...item,
      id: `tp-${Date.now()}`,
      completed: false,
      createdAt: new Date().toISOString(),
    };
    updateDb((prev) => ({
      ...prev,
      trainingPlans: [newItem, ...(prev.trainingPlans || [])],
    }));
    pushToast('Exercice ajouté au programme.', 'success');
  };

  const handleToggleTrainingPlan = (id: string) => {
    updateDb((prev) => ({
      ...prev,
      trainingPlans: (prev.trainingPlans || []).map((tp) =>
        tp.id === id ? { ...tp, completed: !tp.completed } : tp
      ),
    }));
  };

  const handleDeleteTrainingPlan = (id: string) => {
    updateDb((prev) => ({
      ...prev,
      trainingPlans: (prev.trainingPlans || []).filter((tp) => tp.id !== id),
    }));
    pushToast('Exercice retiré du programme.', 'info');
  };

  const handleAddPr = (pr: Omit<PersonalRecord, 'id'>) => {
    const entry: PersonalRecord = { ...pr, id: `pr-${Date.now()}` };
    updateDb((prev) => ({
      ...prev,
      personalRecords: [entry, ...(prev.personalRecords || [])],
    }));
    setCelebrationTrigger((c) => c + 1);
    pushToast(`Nouveau record enregistré : ${pr.exercise} (${pr.value} ${pr.unit}) !`, 'success');
  };

  const handleDeletePr = (id: string) => {
    updateDb((prev) => ({
      ...prev,
      personalRecords: (prev.personalRecords || []).filter((pr) => pr.id !== id),
    }));
    pushToast('Record supprimé.', 'info');
  };

  const handleAddCoachNote = (note: Omit<CoachNote, 'id' | 'createdAt'>) => {
    const entry: CoachNote = {
      ...note,
      id: `cn-${Date.now()}`,
      createdAt: new Date().toISOString(),
    };
    updateDb((prev) => ({
      ...prev,
      coachNotes: [...(prev.coachNotes || []), entry],
    }));
    pushToast('Note partagée dans le fil coach ↔ adhérent.', 'success');
  };

  const handleClaimChallenge = (challengeId: string, title: string, pointsReward: number) => {
    if (!db) return;
    const memberId = db.settings.activeClientMemberId || db.members[0]?.id || 'guest';
    updateDb((prev) => {
      const existing = prev.claimedChallenges?.[memberId] || [];
      if (existing.includes(challengeId)) return prev;
      return {
        ...prev,
        claimedChallenges: {
          ...(prev.claimedChallenges || {}),
          [memberId]: [...existing, challengeId],
        },
        loyaltyPoints: {
          ...(prev.loyaltyPoints || {}),
          [memberId]: (prev.loyaltyPoints?.[memberId] || 0) + pointsReward,
        },
      };
    });
    setCelebrationTrigger((c) => c + 1);
    pushToast(`Défi « ${title} » validé : +${pointsReward} pts fidélité !`, 'success');
  };

  const handleCreateMatchProposal = (
    proposal: Omit<MatchProposal, 'id' | 'createdAt' | 'status'>
  ) => {
    const entry: MatchProposal = {
      ...proposal,
      id: `match-${Date.now()}`,
      status: 'propose',
      createdAt: new Date().toISOString(),
    };
    updateDb((prev) => ({
      ...prev,
      matchRequests: [entry, ...(prev.matchRequests || [])],
    }));
    pushToast(
      `Invitation ${proposal.discipline} envoyée à ${proposal.partnerName} (${proposal.date} · ${proposal.timeSlot}).`,
      'success'
    );
  };

  const handleConfirmMatchProposal = (id: string) => {
    updateDb((prev) => ({
      ...prev,
      matchRequests: (prev.matchRequests || []).map((m) =>
        m.id === id ? { ...m, status: 'confirme' } : m
      ),
    }));
    setCelebrationTrigger((c) => c + 1);
    pushToast('Match confirmé ! Bonne partie sur le terrain.', 'success');
  };

  const handleUpdateHappyHour = (cfg: HappyHourConfig) => {
    updateDb((prev) => ({
      ...prev,
      happyHourConfig: cfg,
    }));
    pushToast(
      cfg.enabled
        ? `Happy Hour activé (-${cfg.discountPercent}% · ×${cfg.pointsMultiplier} pts).`
        : 'Happy Hour mis en pause.',
      'info'
    );
  };

  const handleGrantBonusPoints = (memberId: string, points: number) => {
    if (!db) return;
    const target = db.members.find((m) => m.id === memberId);
    updateDb((prev) => ({
      ...prev,
      loyaltyPoints: {
        ...(prev.loyaltyPoints || {}),
        [memberId]: (prev.loyaltyPoints?.[memberId] || 0) + points,
      },
    }));
    setCelebrationTrigger((c) => c + 1);
    pushToast(
      `+${points} pts fidélité crédités${target ? ` à ${target.fullName}` : ''} !`,
      'success'
    );
  };

  const handleCompleteChronoSession = (title: string, durationMinutes: number) => {
    if (!db) return;
    const member =
      db.members.find((m) => m.id === db.settings.activeClientMemberId) || db.members[0];
    if (!member) return;
    const discipline = member.disciplines[0];
    if (!discipline) {
      pushToast('Aucune discipline active n’est associée à cet adhérent.', 'error');
      return;
    }
    const now = new Date();
    const entry: TrainingPlanItem = {
      id: `tp-${Date.now()}`,
      memberId: member.id,
      clubId: member.clubId,
      title,
      discipline,
      setsReps: `${durationMinutes} min chrono`,
      coachName: 'Chrono Coach Live',
      dayLabel: now.toISOString().slice(0, 10),
      completed: true,
      createdAt: now.toISOString(),
    };
    updateDb((prev) => ({
      ...prev,
      trainingPlans: [entry, ...(prev.trainingPlans || [])],
      attendance: [
        {
          id: `att-chrono-${Date.now()}`,
          memberId: member.id,
          clubId: member.clubId,
          discipline,
          date: now.toISOString().slice(0, 10),
          checkInTime: now.toTimeString().slice(0, 5),
          status: 'present',
        },
        ...prev.attendance,
      ],
    }));
    setCelebrationTrigger((c) => c + 1);
    pushToast(`Séance « ${title} » enregistrée dans le carnet (${durationMinutes} min) !`, 'success');
  };

  const handleToggleCourtReservation = (
    payload: Omit<CourtReservation, 'id' | 'createdAt'>
  ) => {
    if (!db) return;
    const existing = (db.courtReservations || []).find(
      (r) =>
        r.clubId === payload.clubId &&
        r.spaceId === payload.spaceId &&
        r.date === payload.date &&
        r.hourSlot === payload.hourSlot &&
        r.memberId === payload.memberId
    );
    if (existing) {
      updateDb((prev) => ({
        ...prev,
        courtReservations: (prev.courtReservations || []).filter((r) => r.id !== existing.id),
      }));
      pushToast(`Créneau libéré : ${payload.spaceName} (${payload.hourSlot}).`, 'info');
      return;
    }
    const entry: CourtReservation = {
      ...payload,
      id: `crt-${Date.now()}`,
      createdAt: new Date().toISOString(),
    };
    updateDb((prev) => ({
      ...prev,
      courtReservations: [entry, ...(prev.courtReservations || [])],
    }));
    pushToast(
      `Terrain réservé : ${payload.spaceName} le ${payload.date} à ${payload.hourSlot}.`,
      'success'
    );
  };

  const handleClaimPassportTier = (tierId: string, title: string, rewardPts: number) => {
    if (!db) return;
    const memberId = db.settings.activeClientMemberId || db.members[0]?.id || 'guest';
    const already = db.passportClaims?.[memberId] || [];
    if (already.includes(tierId)) return;
    updateDb((prev) => ({
      ...prev,
      passportClaims: {
        ...(prev.passportClaims || {}),
        [memberId]: [...(prev.passportClaims?.[memberId] || []), tierId],
      },
      loyaltyPoints: {
        ...(prev.loyaltyPoints || {}),
        [memberId]: (prev.loyaltyPoints?.[memberId] || 0) + rewardPts,
      },
    }));
    setCelebrationTrigger((c) => c + 1);
    pushToast(`Palier « ${title} » débloqué : +${rewardPts} pts fidélité !`, 'success');
  };

  const handleLogEcoWatts = (
    source: EcoWattsLog['source'],
    watts: number,
    note: string
  ) => {
    if (!db) return;
    const member =
      db.members.find((m) => m.id === db.settings.activeClientMemberId) || db.members[0];
    if (!member) return;
    const entry: EcoWattsLog = {
      id: `ew-${Date.now()}`,
      memberId: member.id,
      clubId: member.clubId,
      source,
      watts,
      note,
      createdAt: new Date().toISOString(),
    };
    updateDb((prev) => ({
      ...prev,
      ecoWattsLogs: [entry, ...(prev.ecoWattsLogs || [])],
      loyaltyPoints: {
        ...(prev.loyaltyPoints || {}),
        [member.id]: (prev.loyaltyPoints?.[member.id] || 0) + Math.round(watts / 3),
      },
    }));
    setCelebrationTrigger((c) => c + 1);
    pushToast(`+${watts} Éco-Watts ajoutés à la cagnotte solidaire !`, 'success');
  };

  const handleCreatePact = (
    partnerMemberId: string,
    stakePoints: number,
    targetSessions: number
  ) => {
    if (!db) return;
    const creator =
      db.members.find((m) => m.id === db.settings.activeClientMemberId) || db.members[0];
    const partner = db.members.find((m) => m.id === partnerMemberId);
    if (!creator || !partner) return;
    const entry: DisciplinePact = {
      id: `pact-${Date.now()}`,
      creatorMemberId: creator.id,
      creatorName: creator.fullName,
      partnerMemberId: partner.id,
      partnerName: partner.fullName,
      stakePoints,
      targetSessions,
      creatorSessions: 0,
      partnerSessions: 0,
      status: 'actif',
      expiresAt: addDays(new Date().toISOString().slice(0, 10), 7),
      createdAt: new Date().toISOString(),
    };
    updateDb((prev) => ({
      ...prev,
      disciplinePacts: [entry, ...(prev.disciplinePacts || [])],
    }));
    pushToast(
      `Pacte scellé entre ${creator.fullName.split(' ')[0]} et ${partner.fullName.split(' ')[0]} (${stakePoints} pts chacun) !`,
      'success'
    );
  };

  const handleProgressPact = (pactId: string, side: 'creator' | 'partner') => {
    updateDb((prev) => ({
      ...prev,
      disciplinePacts: (prev.disciplinePacts || []).map((p) =>
        p.id === pactId
          ? {
              ...p,
              creatorSessions:
                side === 'creator'
                  ? Math.min(p.targetSessions, p.creatorSessions + 1)
                  : p.creatorSessions,
              partnerSessions:
                side === 'partner'
                  ? Math.min(p.targetSessions, p.partnerSessions + 1)
                  : p.partnerSessions,
            }
          : p
      ),
    }));
    pushToast('Séance validée sur le pacte de discipline.', 'info');
  };

  const handleResolvePact = (pactId: string) => {
    if (!db) return;
    const target = (db.disciplinePacts || []).find((p) => p.id === pactId);
    if (!target || target.status !== 'actif') return;
    const creatorOk = target.creatorSessions >= target.targetSessions;
    const partnerOk = target.partnerSessions >= target.targetSessions;
    let status: DisciplinePact['status'] = 'reussi';
    const nextBonus: Record<string, number> = {};
    if (creatorOk && partnerOk) {
      status = 'reussi';
      nextBonus[target.creatorMemberId] = target.stakePoints * 2;
      nextBonus[target.partnerMemberId] = target.stakePoints * 2;
    } else if (creatorOk) {
      status = 'createur_gagne';
      nextBonus[target.creatorMemberId] = target.stakePoints * 2;
    } else if (partnerOk) {
      status = 'partenaire_gagne';
      nextBonus[target.partnerMemberId] = target.stakePoints * 2;
    } else {
      status =
        target.creatorSessions >= target.partnerSessions ? 'createur_gagne' : 'partenaire_gagne';
      const winnerId =
        status === 'createur_gagne' ? target.creatorMemberId : target.partnerMemberId;
      nextBonus[winnerId] = target.stakePoints;
    }
    updateDb((prev) => {
      const lp = { ...(prev.loyaltyPoints || {}) };
      Object.entries(nextBonus).forEach(([mid, pts]) => {
        lp[mid] = (lp[mid] || 0) + pts;
      });
      return {
        ...prev,
        loyaltyPoints: lp,
        disciplinePacts: (prev.disciplinePacts || []).map((p) =>
          p.id === pactId ? { ...p, status } : p
        ),
      };
    });
    setCelebrationTrigger((c) => c + 1);
    pushToast(
      status === 'reussi'
        ? 'Bravo ! Pacte réussi : cagnotte doublée pour les deux partenaires !'
        : 'Pacte clôturé et points transférés automatiquement.',
      'success'
    );
  };

  const handleUpdateBodyZone = (zone: BodyZoneId, level: 0 | 1 | 2) => {
    if (!db) return;
    const memberId = db.settings.activeClientMemberId || db.members[0]?.id || 'guest';
    updateDb((prev) => {
      const existing = prev.bodyRecovery?.[memberId];
      const nextZones = {
        ...(existing?.zoneLevels || createEmptyZoneLevels()),
        [zone]: level,
      };
      return {
        ...prev,
        bodyRecovery: {
          ...(prev.bodyRecovery || {}),
          [memberId]: {
            memberId,
            updatedAt: new Date().toISOString(),
            zoneLevels: nextZones,
          },
        },
      };
    });
  };

  const handleResetBodyRecovery = () => {
    if (!db) return;
    const memberId = db.settings.activeClientMemberId || db.members[0]?.id || 'guest';
    updateDb((prev) => ({
      ...prev,
      bodyRecovery: {
        ...(prev.bodyRecovery || {}),
        [memberId]: {
          memberId,
          updatedAt: new Date().toISOString(),
          zoneLevels: createEmptyZoneLevels(),
        },
      },
    }));
    pushToast('Carte corporelle remise au vert.', 'info');
  };

  const handleSealCapsule = (message: string, targetGoal: string, lockDays: 90 | 180) => {
    if (!db) return;
    const member =
      db.members.find((m) => m.id === db.settings.activeClientMemberId) || db.members[0];
    if (!member) return;
    const today = new Date().toISOString().slice(0, 10);
    const entry: TimeCapsule = {
      id: `cap-${Date.now()}`,
      memberId: member.id,
      memberName: member.fullName,
      message,
      targetGoal,
      lockDays,
      createdAt: new Date().toISOString(),
      unlockAt: addDays(today, lockDays),
      snapshotScore: member.performanceScore,
      snapshotPrCount: (db.personalRecords || []).filter((p) => p.memberId === member.id).length,
      snapshotSessions: db.attendance.filter((a) => a.memberId === member.id && a.status === 'present').length,
    };
    updateDb((prev) => ({
      ...prev,
      timeCapsules: [entry, ...(prev.timeCapsules || [])],
    }));
    pushToast(`Capsule scellée pour ${lockDays} jours !`, 'success');
  };

  const handleOpenCapsule = (capsuleId: string) => {
    updateDb((prev) => ({
      ...prev,
      timeCapsules: (prev.timeCapsules || []).map((c) =>
        c.id === capsuleId ? { ...c, openedAt: new Date().toISOString() } : c
      ),
    }));
    setCelebrationTrigger((c) => c + 1);
    pushToast('Capsule ouverte — découvrez votre duel Avant / Après !', 'success');
  };

  const handleRollMutantRule = () => {
    const rule = rollMutantRule();
    updateDb((prev) => ({
      ...prev,
      mutantRules: [rule, ...(prev.mutantRules || [])].slice(0, 8),
    }));
    pushToast(`Nouvelle règle tirée : « ${rule.name} » !`, 'success');
  };

  const handleActivateMutantRule = (ruleId: string) => {
    updateDb((prev) => ({
      ...prev,
      mutantRules: (prev.mutantRules || []).map((r) => ({
        ...r,
        active: r.id === ruleId,
      })),
    }));
    pushToast('Règle mutante activée pour les soirées du club.', 'success');
  };

  const handleRefreshFlashSlots = () => {
    if (!db) return;
    const generated = buildFlashCourtSlots(db);
    updateDb((prev) => ({
      ...prev,
      flashCourtSlots: generated,
    }));
    pushToast(`${generated.length} créneaux Flash libérés à proximité !`, 'info');
  };

  const handleClaimFlashSlot = (slotId: string) => {
    if (!db) return;
    const member =
      db.members.find((m) => m.id === db.settings.activeClientMemberId) || db.members[0];
    if (!member) return;
    const target = (db.flashCourtSlots || []).find((s) => s.id === slotId);
    if (!target) return;
    const release = target.claimedByMemberId === member.id;
    updateDb((prev) => ({
      ...prev,
      flashCourtSlots: (prev.flashCourtSlots || []).map((s) =>
        s.id === slotId
          ? {
              ...s,
              claimedByMemberId: release ? undefined : member.id,
              claimedByName: release ? undefined : member.fullName,
            }
          : s
      ),
    }));
    if (!release) setCelebrationTrigger((c) => c + 1);
    pushToast(
      release
        ? `Créneau Flash libéré (${target.spaceName}).`
        : `Créneau Flash réservé : ${target.spaceName} à -${target.discountPercent}% !`,
      release ? 'info' : 'success'
    );
  };

  const handleAddFamilyMember = (data: {
    fullName: string;
    relation: FamilyMember['relation'];
    birthYear?: number;
  }) => {
    const code = `FAM-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
    const entry: FamilyMember = {
      id: `fm-${Date.now()}`,
      fullName: data.fullName,
      relation: data.relation,
      birthYear: data.birthYear,
      code,
      spentThisMonth: 0,
      active: true,
      addedAt: new Date().toISOString(),
    };
    updateDb((prev) => ({
      ...prev,
      familyMembers: [...(prev.familyMembers || []), entry],
    }));
    pushToast(`${data.fullName} rattaché(e) avec le code ${code}.`, 'success');
  };

  const handleRemoveFamilyMember = (id: string) => {
    updateDb((prev) => ({
      ...prev,
      familyMembers: (prev.familyMembers || []).filter((f) => f.id !== id),
    }));
    pushToast('Membre retiré du compte famille.', 'info');
  };

  const handleUpdateFamilyCap = (cap: number) => {
    updateDb((prev) => ({ ...prev, familyMonthlyCap: cap }));
    pushToast('Plafond mensuel famille mis à jour.', 'success');
  };

  const handleSaveDailyClosing = (closing: Omit<DailyClosing, 'id' | 'createdAt'>) => {
    if (!assertClubActionAllowed(closing.clubId).ok) return;
    const entry: DailyClosing = {
      ...closing,
      id: `cl-${Date.now()}`,
      createdAt: new Date().toISOString(),
    };
    updateDb((prev) => ({
      ...prev,
      dailyClosings: [entry, ...(prev.dailyClosings || [])],
      notifications: [
        {
          id: `nt-cl-${Date.now()}`,
          title: `Clôture Z validée · ${closing.date}`,
          message: `Total encaissé : ${formatCurrency(closing.grandTotal, prev.settings.currency)} (${closing.transactionsCount} transactions).`,
          category: 'paiement',
          severity: 'normal',
          createdAt: new Date().toISOString(),
          read: false,
          targetRoles: ['admin', 'club'],
          targetClubId: closing.clubId,
          actionView: 'payments',
        },
        ...prev.notifications,
      ],
      syncQueue: !isOnline
        ? [
            createSyncTask('daily_closing', `Clôture Z ${closing.date}`, {
              date: closing.date,
              clubId: closing.clubId,
              grandTotal: closing.grandTotal,
            }),
            ...(prev.syncQueue || []),
          ]
        : prev.syncQueue,
    }));
    emitAudit({
      category: 'cash',
      severity: 'info',
      action: 'Clôture Z archivée',
      summary: `Clôture journalière du ${closing.date} : ${closing.grandTotal} (${closing.transactionsCount} transactions).`,
      targetType: 'daily_closing',
      targetId: entry.id,
      targetLabel: `Clôture ${closing.date}`,
      clubId: closing.clubId,
      metadata: {
        date: closing.date,
        grandTotal: closing.grandTotal,
        transactionsCount: closing.transactionsCount,
      },
    });
    pushToast(`Clôture Z du ${closing.date} archivée.`, 'success');
  };

  const handleAddHoliday = (holiday: Omit<Holiday, 'id'>) => {
    if (mode === 'club') {
      if (holiday.scope === 'national' || !assertClubActionAllowed(holiday.clubId).ok) {
        if (holiday.scope === 'national') {
          pushToast('Un club ne peut ajouter que ses propres fermetures (pas les jours fériés nationaux).', 'error');
        }
        return;
      }
    }
    const safeScope = mode === 'club' ? 'club' : holiday.scope;
    const newItem: Holiday = {
      ...holiday,
      scope: safeScope,
      id: `hol-${Date.now()}`,
    };
    updateDb((prev) => ({
      ...prev,
      holidays: [newItem, ...(prev.holidays || [])],
      notifications: [
        {
          id: `nt-${Date.now()}`,
          title: `Jour férié ajouté · ${holiday.title}`,
          message: `Date : ${holiday.date}${newItem.clubId ? '' : ' (tous les clubs)'}.`,
          category: 'info',
          severity: 'normal',
          createdAt: new Date().toISOString(),
          read: false,
          targetRoles: ['admin', 'club', 'coach', 'client', 'visiteur'],
          targetClubId: newItem.clubId,
          actionView: 'holidays',
        },
        ...prev.notifications,
      ],
    }));
    if (
      user &&
      isOnline &&
      canSyncClubRecordToCloud(
        { ...getClubOwnershipCtx(), emailVerified: user.emailVerified },
        newItem.clubId
      )
    ) {
      void saveHolidayToCloud(user, newItem, true).catch(() => {});
    }
    pushToast(`Jour férié « ${holiday.title} » ajouté au calendrier.`);
  };

  const handleImportMembers = (rows: ImportedMemberRow[]) => {
    const clubId = safeManagedClubId;
    if (!db || mode !== 'club' || !clubId || !assertClubActionAllowed(clubId).ok) return;
    const plan = db.plans[0];
    if (!plan) return pushToast('Créez d’abord une formule d’abonnement.', 'error');
    const fresh = dedupeImport(rows, db.members.filter((m) => isMemberInClub(m, clubId)));
    const nowIso = new Date().toISOString();
    const today = getTodayIsoLocal();
    const stamp = Date.now();
    const added = fresh.map((r, i): Member => ({
      id: `m-${stamp}-${i}`,
      memberCode: generateCode('ADH', 100 + db.members.length + i + 1),
      fullName: r.fullName,
      email: r.email,
      phone: r.phone,
      emergencyContact: r.phone,
      clubId,
      clubIds: [clubId],
      disciplines: r.discipline ? [r.discipline as Member['disciplines'][number]] : [],
      planType: plan.id,
      startDate: today,
      endDate: addDays(today, plan.durationDays),
      status: 'actif',
      performanceScore: 70,
      sessionsGoalPerWeek: 3,
      createdAt: nowIso,
      approvalStatus: 'valide',
      validatedByClubId: clubId,
      validatedAt: nowIso,
    }));
    updateDb((prev) => ({ ...prev, members: [...added, ...prev.members] }));
    pushToast(`${added.length} adhérent(s) ajouté(s) · ${rows.length - added.length} doublon(s) ignoré(s).`);
  };

  const handleSaveSeason = (start: string, end: string) => {
    const clubId = safeManagedClubId;
    if (!clubId || !assertClubActionAllowed(clubId).ok) return;
    updateDb((prev) => ({
      ...prev,
      settings: { ...prev.settings, clubSeasons: { ...prev.settings.clubSeasons, [clubId]: { start, end } } },
    }));
    pushToast('Année de travail enregistrée.');
  };

  const handleCloseDays = (from: string, to: string, reason: string) => {
    const clubId = safeManagedClubId;
    if (!db || !clubId || !assertClubActionAllowed(clubId).ok) return;
    const days = expandDateRange(from, to);
    if (!days.length) return pushToast('Période invalide (62 jours maximum).', 'error');
    const taken = new Set((db.holidays || []).filter((h) => h.clubId === clubId).map((h) => h.date));
    const added: Holiday[] = days
      .filter((d) => !taken.has(d))
      .map((date) => ({ id: `hol-${clubId}-${date}`, date, title: reason, scope: 'club', clubId }));
    if (!added.length) return pushToast('Ces jours sont déjà fermés.', 'info');
    const nowIso = new Date().toISOString();
    updateDb((prev) => ({
      ...prev,
      holidays: [...added, ...(prev.holidays || [])],
      notifications: [
        ...buildMemberNotices(prev.members, clubId, `close-${from}-${to}-${Date.now()}`, `Club fermé · ${reason}`, `Du ${from} au ${to}.`, nowIso),
        ...prev.notifications,
      ],
    }));
    if (user && isOnline && canSyncClubRecordToCloud({ ...getClubOwnershipCtx(), emailVerified: user.emailVerified }, clubId)) {
      added.forEach((h) => void saveHolidayToCloud(user, h, true).catch(() => {}));
    }
    notifyMembersOnline(clubId, db.members, `Club fermé · ${reason}`, `Du ${from} au ${to}.`);
    pushToast(`${added.length} jour(s) de fermeture ajouté(s).`);
  };

  const handleChangeSession = ({ eventId, date, startTime, endTime }: SessionChange) => {
    const event = db?.events.find((e) => e.id === eventId);
    if (!event || !assertClubActionAllowed(event.clubId, event.clubId).ok) return;
    const nowIso = new Date().toISOString();
    const postponed = Boolean(date && startTime && endTime);
    const next = postponed
      ? { ...event, date: date!, startTime: startTime!, endTime: endTime!, updatedAt: nowIso }
      : { ...event, status: 'suspendu' as const, moderationReason: 'Annulée par le club', updatedAt: nowIso };
    updateDb((prev) => ({
      ...prev,
      events: prev.events.map((e) => (e.id === eventId ? next : e)),
      notifications: [
        ...buildMemberNotices(
          // Inscrits à la séance, sinon tout le club.
          event.registeredMemberIds.length ? prev.members.filter((m) => event.registeredMemberIds.includes(m.id)) : prev.members,
          event.clubId,
          `session-${eventId}-${Date.now()}`,
          `${postponed ? 'Séance reportée' : 'Séance annulée'} · ${event.title}`,
          postponed ? `Nouveau créneau : ${date} de ${startTime} à ${endTime}.` : `Séance du ${event.date} à ${event.startTime} annulée.`,
          nowIso
        ),
        ...prev.notifications,
      ],
    }));
    notifyMembersOnline(
      event.clubId,
      event.registeredMemberIds.length ? db!.members.filter((m) => event.registeredMemberIds.includes(m.id)) : db!.members,
      `${postponed ? 'Séance reportée' : 'Séance annulée'} · ${event.title}`,
      postponed ? `Nouveau créneau : ${date} de ${startTime} à ${endTime}.` : `Séance du ${event.date} à ${event.startTime} annulée.`
    );
    pushToast(postponed ? 'Séance reportée.' : 'Séance annulée.');
  };

  const handleDeleteHoliday = (holidayId: string) => {
    const targetHoliday = (db?.holidays || []).find((h) => h.id === holidayId);
    if (mode === 'club') {
      if (!targetHoliday || targetHoliday.scope === 'national') {
        pushToast('Un club ne peut supprimer que ses propres fermetures.', 'error');
        return;
      }
      if (!assertClubActionAllowed(targetHoliday.clubId).ok) return;
    }
    updateDb((prev) => ({
      ...prev,
      holidays: (prev.holidays || []).filter((h) => h.id !== holidayId),
    }));
    if (
      user &&
      isOnline &&
      targetHoliday &&
      canSyncClubRecordToCloud(
        { ...getClubOwnershipCtx(), emailVerified: user.emailVerified },
        targetHoliday.clubId
      )
    ) {
      void deleteHolidayFromCloud(holidayId).catch(() => {});
    }
    pushToast('Jour férié retiré.', 'info');
  };

  const handleUpdateClubHoliday = (
    clubId: string,
    worksOnHolidays: boolean,
    holidayHours: string
  ) => {
    if (!assertClubActionAllowed(clubId).ok) return;
    const nowIso = new Date().toISOString();
    const existingClub = db?.clubs.find((c) => c.id === clubId);
    updateDb((prev) => ({
      ...prev,
      clubs: prev.clubs.map((c) =>
        c.id === clubId
          ? { ...c, worksOnHolidays, holidayHours, lastUpdatedAt: nowIso, scheduleUpdatedAt: nowIso }
          : c
      ),
    }));
    if (
      user &&
      existingClub &&
      canSyncClubRecordToCloud(
        { ...getClubOwnershipCtx(), emailVerified: user.emailVerified },
        clubId
      )
    ) {
      void saveClubToCloud(
        user,
        { ...existingClub, worksOnHolidays, holidayHours, lastUpdatedAt: nowIso, scheduleUpdatedAt: nowIso },
        false
      ).catch(() => {});
    }
    pushToast('Disponibilité du club mise à jour.');
  };

  const handleToggleCoachHoliday = (coachId: string, worksOnHolidays: boolean) => {
    const targetCoach = (db?.coaches || []).find((ch) => ch.id === coachId);
    if (mode === 'club' && targetCoach) {
      const ownedIds = new Set(ownedClubsForSession.map((c) => c.id));
      const belongsToOwned =
        (targetCoach.primaryClubId && ownedIds.has(targetCoach.primaryClubId)) ||
        (targetCoach.clubIds || []).some((cid) => ownedIds.has(cid));
      if (!belongsToOwned) {
        pushToast('Action bloquée : ce coach n’est pas rattaché à votre club.', 'error');
        return;
      }
    }
    const nowIso = new Date().toISOString();
    updateDb((prev) => ({
      ...prev,
      coaches: (prev.coaches || []).map((ch) =>
        ch.id === coachId
          ? { ...ch, worksOnHolidays, lastUpdatedAt: nowIso, scheduleUpdatedAt: nowIso }
          : ch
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
          targetRoles: ['admin', 'club'],
          targetClubId: item.clubId,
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
    if (mode !== 'admin' && mode !== 'club') {
      pushToast('Seuls les clubs et administrateurs peuvent répondre ou modifier un statut.', 'error');
      return;
    }
    const targetFeedback = (db?.feedbacks || []).find((f) => f.id === id);
    if (mode === 'club' && targetFeedback && !assertClubActionAllowed(targetFeedback.clubId).ok) {
      return;
    }
    updateDb((prev) => ({
      ...prev,
      feedbacks: (prev.feedbacks || []).map((f) => (f.id === id ? { ...f, ...patch } : f)),
    }));
    pushToast('Retour mis à jour.');
  };

  const handleCreateGroup = (group: Omit<InterestGroup, 'id' | 'createdAt'>) => {
    if (mode === 'club' && !assertClubActionAllowed(group.clubId).ok) return;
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
    const targetGroup = (db?.groups || []).find((g) => g.id === groupId);
    if (mode === 'club' && targetGroup && !assertClubActionAllowed(targetGroup.clubId).ok) {
      return;
    }
    updateDb((prev) => ({
      ...prev,
      groups: (prev.groups || []).filter((g) => g.id !== groupId),
    }));
    if (
      user &&
      targetGroup &&
      canSyncClubRecordToCloud(
        { ...getClubOwnershipCtx(), emailVerified: user.emailVerified },
        targetGroup.clubId
      )
    ) {
      void deleteGroupFromCloud(groupId).catch(() => {});
    }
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
          targetRoles: ['admin', 'club'],
          targetClubId: payload.clubId,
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
    const activeClubId = db.settings.activeClubManagerId || db.clubs[0]?.id;
    if (!isAdmin && mode !== 'admin' && mode !== 'club') {
      pushToast('Action réservée aux responsables Club et Admin.', 'error');
      return;
    }
    const targetEnrollment = (db.enrollments || []).find((e) => e.id === id);
    if (!targetEnrollment) return;
    if (
      !isAdmin &&
      mode === 'club' &&
      targetEnrollment.clubId &&
      activeClubId &&
      targetEnrollment.clubId !== activeClubId
    ) {
      pushToast('Ce dossier appartient à un autre club.', 'error');
      return;
    }
    const reviewer =
      mode === 'club'
        ? db.clubs.find((c) => c.id === activeClubId)?.managerName || 'Direction Club'
        : user?.displayName || user?.email || 'Administration';
    const nowIso = new Date().toISOString();
    const attSeq = `ATT-DZ-2026-${String(420 + (db.enrollments?.length || 0)).padStart(5, '0')}`;

    updateDb((prev) => {
      const targetEmailNorm = (targetEnrollment.email || '').trim().toLowerCase();
      return {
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
        members:
          decision === 'valide'
            ? prev.members.map((m) => {
                const matchesId = Boolean(targetEnrollment.memberId && m.id === targetEnrollment.memberId);
                const matchesEmail = Boolean(
                  targetEmailNorm &&
                    (m.email || '').trim().toLowerCase() === targetEmailNorm &&
                    (!targetEnrollment.clubId || m.clubId === targetEnrollment.clubId)
                );
                if ((matchesId || matchesEmail) && (m.status === 'en_attente' || m.approvalStatus === 'en_attente')) {
                  return {
                    ...m,
                    approvalStatus: 'valide',
                    status: computeMemberStatus(m.endDate, prev.settings.expiryAlertDays, false),
                    validatedByClubId: targetEnrollment.clubId || m.clubId,
                    validatedBy: reviewer,
                    validatedAt: nowIso,
                    moderationReason: undefined,
                    updatedAt: nowIso,
                  };
                }
                return m;
              })
            : prev.members,
        roleRequests:
          decision === 'valide'
            ? markMatchingPendingRoleRequestValidated(
                prev.roleRequests || [],
                { email: targetEnrollment.email },
                'client',
                reviewer,
                nowIso
              )
            : prev.roleRequests,
      };
    });

    emitAudit({
      category: 'enrollment',
      severity: decision === 'refuse' ? 'warning' : 'info',
      action:
        decision === 'valide'
          ? 'Dossier d’inscription validé'
          : decision === 'refuse'
          ? 'Dossier d’inscription refusé'
          : 'Dossier placé en revue',
      summary: `Décision « ${decision} » pour le dossier ${targetEnrollment.referenceCode} (${targetEnrollment.fullName}).`,
      reason: decision === 'refuse' ? reason : undefined,
      targetType: 'enrollment',
      targetId: targetEnrollment.id,
      targetLabel: targetEnrollment.fullName,
      clubId: targetEnrollment.clubId,
      metadata: { referenceCode: targetEnrollment.referenceCode, decision },
    });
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
    if (!canRoleCreateAds(mode)) {
      pushToast(AD_FORBIDDEN_REASON, 'error');
      return { ok: false, error: AD_FORBIDDEN_REASON };
    }
    const effectiveAdClubId =
      mode === 'club' ? payload.clubId || safeManagedClubId : payload.clubId;
    if (mode === 'club') {
      const adScopeCheck = assertClubActionAllowed(effectiveAdClubId);
      if (!adScopeCheck.ok) return adScopeCheck;
    }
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

    const canAutoActivateAd = isPrimaryAdmin;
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
      displayMode: payload.displayMode || 'banner_top',
      displayDurationSec:
        payload.displayMode && payload.displayMode !== 'banner_top'
          ? Math.max(3, Math.min(30, Math.round(payload.displayDurationSec || 8)))
          : undefined,
      targetAudience: payload.targetAudience,
      clubId: effectiveAdClubId,
      imageUrl: payload.imageUrl,
      imageWidth: payload.imageWidth,
      imageHeight: payload.imageHeight,
      imageSizeKb: payload.imageSizeKb,
      durationDays: payload.durationDays,
      price: payload.price,
      paymentMethod: payload.paymentMethod,
      paymentReceipt: receiptNumber,
      status: canAutoActivateAd ? 'active' : 'en_attente',
      validatedBy: canAutoActivateAd ? PRIMARY_ADMIN_EMAIL : undefined,
      validatedAt: canAutoActivateAd ? nowIso : undefined,
      impressions: canAutoActivateAd ? 1 : 0,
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
          message: `${payload.advertiserName} · ${formatCurrency(payload.price, prev.settings.currency)} (${canAutoActivateAd ? 'activée' : 'en attente de validation admin'}).`,
          category: 'info',
          severity: 'normal',
          createdAt: nowIso,
          read: false,
          targetRoles: canAutoActivateAd ? ['admin', 'club', 'coach', 'client', 'visiteur'] : ['admin'],
          targetClubId: payload.clubId,
          actionView: 'ads',
        },
        ...prev.notifications,
      ],
    }));

    if (user && user.emailVerified) {
      void saveAdToCloud(user, newAd, isAdmin, mode).catch(() => {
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
    if (status === 'active' && !isPrimaryAdmin) {
      pushToast(`Seul ${PRIMARY_ADMIN_EMAIL} peut valider et publier une annonce publiquement.`, 'error');
      return;
    }
    const nowIso = new Date().toISOString();
    updateDb((prev) => ({
      ...prev,
      ads: (prev.ads || []).map((a) =>
        a.id === adId
          ? {
              ...a,
              status,
              updatedAt: nowIso,
              validatedBy: status === 'active' ? PRIMARY_ADMIN_EMAIL : a.validatedBy,
              validatedAt: status === 'active' ? nowIso : a.validatedAt,
              rejectionReason: status === 'refusee' ? reason : undefined,
              moderationReason: status === 'active' ? undefined : reason || a.moderationReason,
            }
          : a
      ),
    }));
    if (user && isAdmin) {
      void updateAdStatusInCloud(adId, status, reason).catch(() => {});
    }
    const targetAd = db?.ads?.find((a) => a.id === adId);
    emitAudit({
      category: 'ad',
      severity: status === 'refusee' || status === 'revoque' ? 'warning' : 'info',
      action: `Modération publicité (${status})`,
      summary: `Annonce « ${targetAd?.title || adId} » passée au statut « ${status} ».`,
      reason,
      targetType: 'ad',
      targetId: adId,
      targetLabel: targetAd?.title,
      clubId: targetAd?.clubId,
      metadata: { previousStatus: targetAd?.status || '', nextStatus: status },
    });
    pushToast(
      status === 'active'
        ? 'Annonce validée et activée sur le réseau.'
        : status === 'pause'
        ? 'Annonce mise en pause.'
        : status === 'revoque'
        ? 'Annonce révoquée.'
        : 'Annonce refusée.',
      status === 'refusee' || status === 'revoque' ? 'error' : 'info'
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
    const existingAd = db?.ads?.find((a) => a.id === adId);
    if (mode === 'club' && existingAd && existingAd.clubId) {
      const scopeCheck = assertClubActionAllowed(
        patch.clubId !== undefined ? patch.clubId : existingAd.clubId,
        existingAd.clubId
      );
      if (!scopeCheck.ok) return scopeCheck;
    }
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
    const targetAd = db?.ads?.find((a) => a.id === adId);
    if (mode === 'club' && targetAd && targetAd.clubId && !assertClubActionAllowed(targetAd.clubId).ok) {
      return;
    }
    updateDb((prev) => ({
      ...prev,
      ads: (prev.ads || []).filter((a) => a.id !== adId),
    }));
    if (user && isAdmin) {
      void deleteAdFromCloud(adId).catch(() => {});
    }
    if (selectedAdId === adId) {
      closeAdDetail();
    }
    emitAudit({
      category: 'ad',
      severity: 'critical',
      action: 'Annonce supprimée',
      summary: `Annonce « ${targetAd?.title || adId} » supprimée définitivement.`,
      targetType: 'ad',
      targetId: adId,
      targetLabel: targetAd?.title,
      clubId: targetAd?.clubId,
    });
    pushToast('Annonce supprimée définitivement.', 'info');
  };

  // ─── Admin Governance, Monthly Warnings & Moderation Handlers ───────────────
  const handleModerateClub = (clubId: string, status: ModerationStatus, reason?: string) => {
    if (status === 'valide' && !isPrimaryAdmin) {
      pushToast(`Seul ${PRIMARY_ADMIN_EMAIL} peut valider publiquement un club.`, 'error');
      return;
    }
    const nowIso = new Date().toISOString();
    updateDb((prev) => {
      const targetClub = prev.clubs.find((c) => c.id === clubId);
      const wasPending = targetClub?.moderationStatus === 'en_attente';
      const targetNameNorm = (targetClub?.name || '').trim().toLowerCase();
      const matchedClubReqUsers = new Set<string>();

      const nextClubRoleRequests =
        status === 'valide' && wasPending
          ? (prev.clubRoleRequests || []).map((cr) => {
              const matchesId = cr.clubId === clubId;
              const matchesName = Boolean(
                targetNameNorm && (cr.clubName || '').trim().toLowerCase() === targetNameNorm
              );
              if (cr.status === 'en_attente' && (matchesId || matchesName)) {
                if (cr.userId) matchedClubReqUsers.add(cr.userId);
                if (cr.email) matchedClubReqUsers.add(cr.email.trim().toLowerCase());
                return {
                  ...cr,
                  status: 'valide' as ModerationStatus,
                  reviewedAt: nowIso,
                  reviewedBy: PRIMARY_ADMIN_EMAIL,
                  moderationReason: undefined,
                };
              }
              return cr;
            })
          : prev.clubRoleRequests || [];

      const nextRoleRequests =
        status === 'valide' && matchedClubReqUsers.size > 0
          ? (prev.roleRequests || []).map((rr) => {
              const matchesUser = Boolean(
                (rr.userId && matchedClubReqUsers.has(rr.userId)) ||
                  (rr.email && matchedClubReqUsers.has(rr.email.trim().toLowerCase()))
              );
              if (rr.status === 'en_attente' && rr.requestedRole === 'club' && matchesUser) {
                return {
                  ...rr,
                  status: 'valide' as ModerationStatus,
                  reviewedAt: nowIso,
                  reviewedBy: PRIMARY_ADMIN_EMAIL,
                  moderationReason: undefined,
                };
              }
              return rr;
            })
          : prev.roleRequests || [];

      const targetVerified = Boolean(
        status === 'valide' &&
          (targetClub?.isVerified || targetClub?.verificationStatus === 'verifie')
      );
      const issuerNotifs =
        status === 'valide' || status === 'refusee' || status === 'suspendu' || status === 'revoque'
          ? (prev.clubRoleRequests || [])
              .filter((cr) => {
                const matchesId = cr.clubId === clubId;
                const matchesName = Boolean(
                  targetNameNorm && (cr.clubName || '').trim().toLowerCase() === targetNameNorm
                );
                return matchesId || matchesName;
              })
              .map((cr) => ({
                id: `nt-clubissuer-${clubId}-${cr.id}-${Date.now()}`,
                title: targetVerified
                  ? `Dossier validé & vérifié · ${targetClub?.name || cr.clubName}`
                  : status === 'valide'
                  ? `Club validé & accepté · ${targetClub?.name || cr.clubName}`
                  : `Décision Club (${status}) · ${targetClub?.name || cr.clubName}`,
                message: targetVerified
                  ? `Votre club « ${targetClub?.name || cr.clubName} » est officiellement validé et vérifié par ${PRIMARY_ADMIN_EMAIL}.`
                  : status === 'valide'
                  ? `Votre club « ${targetClub?.name || cr.clubName} » a été accepté et publié.`
                  : reason || `Le statut de votre club a été modifié en « ${status} ».`,
                category: 'info' as const,
                severity: (status === 'valide' ? 'normal' : 'warning') as 'normal' | 'warning',
                createdAt: nowIso,
                read: false,
                targetRoles: ['visiteur', 'client', 'coach', 'club', 'extra'] as AppRole[],
                targetUserId: cr.userId,
                targetEmail: cr.email,
                targetClubId: clubId,
                actionView: 'profile' as const,
              }))
          : [];

      return {
        ...prev,
        clubs: prev.clubs.map((c) =>
          c.id === clubId
            ? {
                ...c,
                moderationStatus: status,
                isPublic: status === 'valide',
                validatedBy: status === 'valide' ? PRIMARY_ADMIN_EMAIL : c.validatedBy,
                validatedAt: status === 'valide' ? nowIso : c.validatedAt,
                moderationReason: status === 'valide' ? undefined : reason,
              }
            : c
        ),
        clubRoleRequests: nextClubRoleRequests,
        roleRequests: nextRoleRequests,
        notifications: [
          ...issuerNotifs,
          {
            id: `nt-${Date.now()}`,
            title: targetVerified
              ? `Club validé & vérifié · ${targetClub?.name || clubId}`
              : `Statut club mis à jour (${status})`,
            message: reason || `Le statut du club a été changé en « ${status} » par l’administration.`,
            category: 'info',
            severity: status === 'valide' ? 'normal' : 'warning',
            createdAt: nowIso,
            read: false,
            targetRoles: ['admin', 'club'],
            targetClubId: clubId,
            actionView: 'clubs',
          },
          ...prev.notifications,
        ],
      };
    });
    const existingForCloud = db?.clubs.find((c) => c.id === clubId);
    if (existingForCloud && user && isAdmin && user.emailVerified) {
      const syncedClub: Club = {
        ...existingForCloud,
        moderationStatus: status,
        isPublic: status === 'valide',
        validatedBy: status === 'valide' ? PRIMARY_ADMIN_EMAIL : existingForCloud.validatedBy,
        validatedAt: status === 'valide' ? nowIso : existingForCloud.validatedAt,
        moderationReason: status === 'valide' ? undefined : reason,
      };
      void saveClubToCloud(user, syncedClub, false).catch((err) => {
        if (isQuotaExceededError(err)) {
          pushToast('Quota Cloud atteint pour aujourd’hui.', 'error');
        } else {
          pushToast('Validation enregistrée localement, mais la publication Cloud du club a échoué.', 'error');
        }
      });
    }
    emitAudit({
      category: 'governance',
      severity: status === 'suspendu' || status === 'revoque' ? 'critical' : status === 'valide' ? 'info' : 'warning',
      action: `Modération club (${status})`,
      summary: `Statut du club « ${existingForCloud?.name || clubId} » modifié en « ${status} ».`,
      reason,
      targetType: 'club',
      targetId: clubId,
      targetLabel: existingForCloud?.name,
      clubId,
      clubName: existingForCloud?.name,
      metadata: {
        previousStatus: existingForCloud?.moderationStatus || '',
        nextStatus: status,
      },
    });
    pushToast(`Statut du club mis à jour : ${status}.`, status === 'valide' ? 'success' : 'info');
  };

  const handleModerateClubRole = (requestId: string, status: ModerationStatus, reason?: string) => {
    if (!db) return;
    const nowIso = new Date().toISOString();
    const result = applyRoleRequestModeration(db, {
      source: 'club_role',
      requestId,
      status,
      reason,
      actor: {
        userId: user?.uid,
        email: user?.email,
        mode,
        isAdmin,
        isPrimaryAdmin,
        activeClubId: mode === 'club' ? safeManagedClubId : db.settings.activeClubManagerId,
        activeCoachId: mode === 'coach' ? safeActiveCoachId : db.settings.activeCoachId,
      },
      nowIso,
    });
    if (!result.ok) {
      pushToast(result.error || `Seul ${PRIMARY_ADMIN_EMAIL} peut valider un rôle club.`, 'error');
      return;
    }
    const targetReq = (db.clubRoleRequests || []).find((r) => r.id === requestId);
    updateDb((prev) => {
      const applied = applyRoleRequestModeration(prev, {
        source: 'club_role',
        requestId,
        status,
        reason,
        actor: {
          userId: user?.uid,
          email: user?.email,
          mode,
          isAdmin,
          isPrimaryAdmin,
          activeClubId: mode === 'club' ? safeManagedClubId : prev.settings.activeClubManagerId,
          activeCoachId: mode === 'coach' ? safeActiveCoachId : prev.settings.activeCoachId,
        },
        nowIso,
      });
      const baseNext = applied.ok ? applied.next : prev;
      const isVerifiedClub =
        status === 'valide' && Boolean(targetReq && isClubDossierComplete(targetReq.verificationDossier));
      const issuerNotification = {
        id: `nt-issuer-${Date.now()}`,
        title: isVerifiedClub
          ? `Dossier validé & vérifié · ${targetReq?.clubName || 'Club'}`
          : status === 'valide'
          ? `Dossier Club validé & accepté · ${targetReq?.clubName || 'Club'}`
          : `Décision dossier Club (${status}) · ${targetReq?.clubName || 'Club'}`,
        message: isVerifiedClub
          ? `Félicitations ! Votre dossier pour « ${targetReq?.clubName || 'votre club'} » a été accepté et vérifié par ${PRIMARY_ADMIN_EMAIL}. Le badge Vérifié est actif.`
          : status === 'valide'
          ? `Félicitations ! Votre demande pour « ${targetReq?.clubName || 'votre club'} » a été acceptée et publiée par ${PRIMARY_ADMIN_EMAIL}.`
          : reason ||
            `Votre demande pour « ${targetReq?.clubName || 'votre club'} » est passée à « ${status} ».`,
        category: 'info' as const,
        severity: (status === 'valide' ? 'normal' : 'warning') as 'normal' | 'warning',
        createdAt: nowIso,
        read: false,
        targetRoles: ['visiteur', 'client', 'coach', 'club', 'extra'] as AppRole[],
        targetClubId: result.targetClubId || targetReq?.clubId,
        targetUserId: result.targetUserId || targetReq?.userId,
        targetEmail: result.targetEmail || targetReq?.email,
        actionView: 'profile' as const,
      };
      const adminNotification = {
        id: `nt-admin-${Date.now() + 1}`,
        title: isVerifiedClub
          ? `Rôle Club validé & vérifié · ${targetReq?.clubName || 'Club'}`
          : status === 'valide'
          ? `Rôle Club validé · ${targetReq?.clubName || 'Club'}`
          : `Décision rôle club · ${status}`,
        message:
          status === 'valide'
            ? `La demande de ${targetReq?.applicantName || 'le responsable'} pour ${targetReq?.clubName || 'le club'} a été acceptée par ${PRIMARY_ADMIN_EMAIL}.`
            : reason ||
              `La demande de ${targetReq?.applicantName || 'le responsable'} (${targetReq?.clubName || 'club'}) a été passée à « ${status} ».`,
        category: 'info' as const,
        severity: (status === 'valide' ? 'normal' : 'warning') as 'normal' | 'warning',
        createdAt: nowIso,
        read: false,
        targetRoles: ['admin'] as AppRole[],
        targetClubId: result.targetClubId || targetReq?.clubId,
        actionView: 'governance' as const,
      };
      return {
        ...baseNext,
        notifications: [issuerNotification, adminNotification, ...baseNext.notifications],
      };
    });
    if (user && isAdmin && user.emailVerified) {
      void updateClubRoleRequestStatusInCloud(user, requestId, status, {
        clubId: result.targetClubId,
        moderationReason: reason,
        reviewedAt: nowIso,
      }).catch(() => {
        pushToast('Décision enregistrée localement, mais sa synchronisation Cloud a échoué.', 'info');
      });
    }
    if (status === 'valide' && user && isPrimaryAdmin && user.emailVerified && result.targetClubId) {
      const approvedClub = result.next.clubs.find((c) => c.id === result.targetClubId);
      if (approvedClub) {
        void saveClubToCloud(
          user,
          { ...approvedClub, isPublic: true, moderationStatus: 'valide' },
          Boolean(result.createdNewClub)
        ).catch(() => {
          pushToast('Club validé localement, mais sa publication Cloud a échoué.', 'error');
        });
      }
    }
    if (status === 'valide' && user && isAdmin && user.emailVerified && result.targetUserId) {
      void updateUserPreferredRoleByAdmin(user, result.targetUserId, 'club').catch(() => {
        pushToast(
          'Rôle Club validé localement, mais la mise à jour Cloud du compte a échoué.',
          'info'
        );
      });
    }
    if (
      status === 'valide' &&
      matchesRoleRequestUser(
        { userId: result.targetUserId, email: result.targetEmail },
        { userId: user?.uid, email: user?.email }
      )
    ) {
      setMode('club');
      handleUpdateSettings({
        activeRole: 'club',
        ...(result.targetClubId ? { activeClubManagerId: result.targetClubId } : {}),
      });
      setAdminView(ROLE_DEFAULT_VIEW.club);
    }
    emitAudit({
      category: 'role',
      severity: status === 'valide' ? 'info' : 'warning',
      action: `Décision rôle Club (${status})`,
      summary: `Demande de rôle Club de ${result.targetName || requestId} passée à « ${status} ».`,
      reason,
      targetType: 'club_role_request',
      targetId: requestId,
      targetLabel: result.targetName,
      clubId: result.targetClubId,
      metadata: { status, targetEmail: result.targetEmail || '' },
    });
    pushToast(
      status === 'valide'
        ? result.createdNewClub
          ? `Rôle Club accepté et club « ${result.targetName || 'Nouveau Club'} » créé et publié.`
          : `Rôle Club accepté et club « ${result.targetName || 'Club'} » publié.`
        : `Rôle club : ${status}.`,
      status === 'valide' ? 'success' : 'info'
    );
  };

  const handleDeleteClubRole = (requestId: string) => {
    if (!isAdmin) {
      pushToast('Action réservée à l’administration.', 'error');
      return;
    }
    const targetReq = (db?.clubRoleRequests || []).find((r) => r.id === requestId);
    updateDb((prev) => deleteLinkedRoleRequest(prev, { source: 'club_role', requestId }));
    if (user && isAdmin && user.emailVerified) {
      void deleteClubRoleRequestFromCloud(requestId).catch(() => {});
    }
    emitAudit({
      category: 'role',
      severity: 'warning',
      action: 'Demande rôle Club supprimée',
      summary: `Demande de rôle Club (${targetReq?.applicantName || requestId}) supprimée.`,
      targetType: 'club_role_request',
      targetId: requestId,
      targetLabel: targetReq?.applicantName,
      clubId: targetReq?.clubId,
    });
    pushToast('Demande de rôle club supprimée.', 'info');
  };

  const handleSubmitRoleRequest = (payload: RoleRequestPayload) => {
    if (!db) return;
    if (payload.requestedRole === 'visiteur' || payload.requestedRole === 'admin') {
      const normalizedEmail = (payload.email || user?.email || '').trim().toLowerCase();
      setMode('visiteur');
      updateDb((prev) => ({
        ...prev,
        roleRequests: (prev.roleRequests || []).filter((r) => {
          if (r.requestedRole !== 'visiteur') return true;
          if (user?.uid && r.userId === user.uid) return false;
          if (normalizedEmail && r.email.trim().toLowerCase() === normalizedEmail) return false;
          return true;
        }),
      }));
      pushToast('Le rôle Visiteur est actif immédiatement, aucune approbation nécessaire.', 'success');
      return;
    }
    const nowIso = new Date().toISOString();
    const applicantName = payload.applicantName || user?.displayName || 'Utilisateur PulseClub';
    const email = payload.email || user?.email || '';
    const previewResult = upsertSingleRoleRequest(
      db.roleRequests || [],
      db.clubRoleRequests || [],
      {
        userId: user?.uid,
        applicantName,
        email,
        phone: payload.phone,
        currentRole: mode,
        requestedRole: payload.requestedRole,
        targetType: payload.targetType,
        targetId: payload.targetId,
        targetName: payload.targetName,
        clubId: payload.clubId,
        clubName: payload.clubName,
        city: payload.city,
        discipline: payload.discipline,
        message: payload.message,
        verificationDossier: payload.verificationDossier,
        logoUrl: payload.logoUrl,
        imageUrl: payload.imageUrl,
        nowIso,
      }
    );
    const wasUpdate = previewResult.isUpdate;
    const syncedClubReq =
      payload.requestedRole === 'club' ? previewResult.clubRoleRequests[0] : undefined;
    const syncedGeneralReq =
      payload.requestedRole !== 'club' ? previewResult.roleRequests[0] : undefined;
    const resolvedDestLabel =
      payload.requestedRole === 'club'
        ? `Administration (${PRIMARY_ADMIN_EMAIL}) · Club « ${payload.clubName || payload.targetName || 'Nouveau Club'} »`
        : payload.targetType === 'club'
        ? `Club : ${payload.clubName || payload.targetName || payload.targetId || 'Club sélectionné'}`
        : payload.targetType === 'coach'
        ? `Coach : ${payload.targetName || 'Coach PulseClub'}`
        : payload.targetName || `Administration (${PRIMARY_ADMIN_EMAIL})`;
    const detailedRoleNotifMsg = [
      `De : ${applicantName} (${mode}${email ? ` · ${email}` : ''}${payload.phone ? ` · ${payload.phone}` : ''})`,
      `Rôle demandé : ${payload.requestedRole.toUpperCase()}`,
      `À : ${resolvedDestLabel}`,
      ...(payload.discipline ? [`Discipline : ${payload.discipline}`] : []),
      ...(payload.message ? [`Message : « ${payload.message} »`] : []),
    ].join(' | ');
    const resolvedTargetClubId =
      payload.clubId || (payload.targetType === 'club' ? payload.targetId : undefined);

    updateDb((prev) => {
      const result = upsertSingleRoleRequest(
        prev.roleRequests || [],
        prev.clubRoleRequests || [],
        {
          userId: user?.uid,
          applicantName,
          email,
          phone: payload.phone,
          currentRole: mode,
          requestedRole: payload.requestedRole,
          targetType: payload.targetType,
          targetId: payload.targetId,
          targetName: payload.targetName,
          clubId: payload.clubId,
          clubName: payload.clubName,
          city: payload.city,
          discipline: payload.discipline,
          message: payload.message,
          verificationDossier: payload.verificationDossier,
          logoUrl: payload.logoUrl,
          imageUrl: payload.imageUrl,
          nowIso,
        }
      );
      // Preserve exact generated IDs so Firestore docs match local state
      const alignedClubReqs =
        syncedClubReq && result.clubRoleRequests.length > 0
          ? [{ ...result.clubRoleRequests[0], id: syncedClubReq.id }, ...result.clubRoleRequests.slice(1)]
          : result.clubRoleRequests;
      const alignedRoleReqs =
        syncedGeneralReq && result.roleRequests.length > 0
          ? [{ ...result.roleRequests[0], id: syncedGeneralReq.id }, ...result.roleRequests.slice(1)]
          : result.roleRequests;

      const adminNotif: AppNotification = {
        id: `nt-admin-${Date.now()}`,
        title: result.isUpdate
          ? `Demande modifiée · ${payload.requestedRole.toUpperCase()} · ${applicantName}`
          : `Demande de statut · ${payload.requestedRole.toUpperCase()} · ${applicantName}`,
        message: detailedRoleNotifMsg,
        category: 'info',
        severity: 'warning',
        createdAt: nowIso,
        read: false,
        targetRoles: ['admin'],
        targetClubId: resolvedTargetClubId,
        actionView: 'governance',
      };
      const scopedNotifs: AppNotification[] = [adminNotif];
      if (payload.requestedRole !== 'club' && payload.targetType === 'club' && resolvedTargetClubId) {
        scopedNotifs.unshift({
          id: `nt-club-${Date.now() + 1}`,
          title: result.isUpdate
            ? `Demande ${payload.requestedRole.toUpperCase()} modifiée pour votre club · ${applicantName}`
            : `Nouvelle demande ${payload.requestedRole.toUpperCase()} pour votre club · ${applicantName}`,
          message: detailedRoleNotifMsg,
          category: 'info',
          severity: 'warning',
          createdAt: nowIso,
          read: false,
          targetRoles: ['club'],
          targetClubId: resolvedTargetClubId,
          actionView: 'notifications',
        });
      } else if (payload.requestedRole !== 'club' && payload.targetType === 'coach' && payload.targetId) {
        scopedNotifs.unshift({
          id: `nt-coach-${Date.now() + 1}`,
          title: `Nouvelle demande ${payload.requestedRole.toUpperCase()} · ${applicantName}`,
          message: detailedRoleNotifMsg,
          category: 'info',
          severity: 'warning',
          createdAt: nowIso,
          read: false,
          targetRoles: ['coach'],
          targetCoachId: payload.targetId,
          actionView: 'coach_hub',
        });
      }

      return {
        ...prev,
        roleRequests: alignedRoleReqs,
        clubRoleRequests: alignedClubReqs,
        notifications: [...scopedNotifs, ...prev.notifications],
      };
    });

    if (payload.requestedRole === 'club' && syncedClubReq) {
      if (!user) {
        pushToast(
          `Demande enregistrée localement. Connectez-vous pour qu’elle soit transmise à ${PRIMARY_ADMIN_EMAIL}.`,
          'info'
        );
      } else if (!user.emailVerified) {
        pushToast(
          `Vérifiez votre e-mail pour transmettre la demande de club à ${PRIMARY_ADMIN_EMAIL}.`,
          'info'
        );
      } else {
        autoPushedClubReqIdsRef.current.add(syncedClubReq.id);
        void saveClubRoleRequestToCloud(
          user,
          { ...syncedClubReq, userId: user.uid },
          { isUpdate: wasUpdate }
        )
          .then((savedId) => {
            autoPushedClubReqIdsRef.current.add(savedId);
            if (savedId && savedId !== syncedClubReq.id) {
              updateDb((prev) => ({
                ...prev,
                clubRoleRequests: (prev.clubRoleRequests || []).map((r) =>
                  r.id === syncedClubReq.id ? { ...r, id: savedId } : r
                ),
              }));
            }
            pushToast(
              wasUpdate
                ? `Demande de club modifiée et transmise à ${PRIMARY_ADMIN_EMAIL}.`
                : `Demande de club transmise à ${PRIMARY_ADMIN_EMAIL} pour vérification.`,
              'success'
            );
          })
          .catch((err) => {
            autoPushedClubReqIdsRef.current.delete(syncedClubReq.id);
            const raw = err instanceof Error ? err.message : String(err);
            console.error('saveClubRoleRequestToCloud failed:', raw);
            pushToast(
              `Envoi Cloud échoué vers ${PRIMARY_ADMIN_EMAIL}. Vérifiez votre connexion ou votre e-mail vérifié.`,
              'error'
            );
          });
      }
    } else if (syncedGeneralReq) {
      if (!user) {
        pushToast(
          `Demande enregistrée localement. Connectez-vous pour la transmettre au Fondateur${resolvedTargetClubId ? ' et au club choisi' : ''}.`,
          'info'
        );
      } else if (!user.emailVerified) {
        pushToast(
          `Vérifiez votre e-mail pour transmettre la demande au Fondateur${resolvedTargetClubId ? ' et au club choisi' : ''}.`,
          'info'
        );
      } else {
        autoPushedRoleReqIdsRef.current.add(syncedGeneralReq.id);
        void saveRoleRequestToCloud(
          user,
          {
            ...syncedGeneralReq,
            userId: user.uid,
            clubId: resolvedTargetClubId,
            clubName: payload.clubName || (payload.targetType === 'club' ? payload.targetName : undefined),
          },
          { isUpdate: wasUpdate }
        )
          .then((savedId) => {
            autoPushedRoleReqIdsRef.current.add(savedId);
            if (savedId && savedId !== syncedGeneralReq.id) {
              updateDb((prev) => ({
                ...prev,
                roleRequests: (prev.roleRequests || []).map((r) =>
                  r.id === syncedGeneralReq.id ? { ...r, id: savedId } : r
                ),
              }));
            }
            pushToast(
              wasUpdate
                ? `Demande ${payload.requestedRole.toUpperCase()} modifiée et transmise (${resolvedDestLabel} & Fondateur).`
                : `Demande ${payload.requestedRole.toUpperCase()} transmise (${resolvedDestLabel} & Fondateur).`,
              'success'
            );
          })
          .catch((err) => {
            autoPushedRoleReqIdsRef.current.delete(syncedGeneralReq.id);
            const raw = err instanceof Error ? err.message : String(err);
            console.error('saveRoleRequestToCloud failed:', raw);
            pushToast(
              `Envoi Cloud échoué. Vérifiez votre connexion ou votre e-mail vérifié.`,
              'error'
            );
          });
      }
    }
    emitAudit({
      category: 'role',
      severity: 'info',
      action: wasUpdate ? 'Demande de rôle modifiée' : 'Demande de rôle soumise',
      summary: `${applicantName} (${mode}) demande le rôle « ${payload.requestedRole} » → ${resolvedDestLabel}.`,
      reason: payload.message,
      targetType: 'role_request',
      targetLabel: resolvedDestLabel,
      clubId: resolvedTargetClubId,
      metadata: { requestedRole: payload.requestedRole, previousRole: mode, wasUpdate },
    });
  };

  const handleReviewRoleRequest = (
    requestId: string,
    status: ModerationStatus,
    reason?: string
  ) => {
    if (!db) return;
    const nowIso = new Date().toISOString();
    const result = applyRoleRequestModeration(db, {
      source: 'role_request',
      requestId,
      status,
      reason,
      actor: {
        userId: user?.uid,
        email: user?.email,
        mode,
        isAdmin,
        isPrimaryAdmin,
        activeClubId: mode === 'club' ? safeManagedClubId : db.settings.activeClubManagerId,
        activeCoachId: mode === 'coach' ? safeActiveCoachId : db.settings.activeCoachId,
      },
      nowIso,
    });
    if (!result.ok) {
      pushToast(result.error || 'Action non autorisée pour cette demande.', 'error');
      return;
    }
    const targetReq = (db.roleRequests || []).find((r) => r.id === requestId);
    const grantedRole = result.grantedRole;
    updateDb((prev) => {
      const applied = applyRoleRequestModeration(prev, {
        source: 'role_request',
        requestId,
        status,
        reason,
        actor: {
          userId: user?.uid,
          email: user?.email,
          mode,
          isAdmin,
          isPrimaryAdmin,
          activeClubId: mode === 'club' ? safeManagedClubId : prev.settings.activeClubManagerId,
          activeCoachId: mode === 'coach' ? safeActiveCoachId : prev.settings.activeCoachId,
        },
        nowIso,
      });
      const baseNext = applied.ok ? applied.next : prev;
      const isApproved = status === 'valide' && Boolean(grantedRole);
      const linkedCr =
        grantedRole === 'club'
          ? (prev.clubRoleRequests || []).find((cr) =>
              matchesRoleRequestUser(
                { userId: cr.userId, email: cr.email },
                { userId: targetReq?.userId, email: targetReq?.email }
              )
            )
          : undefined;
      const isVerifiedClub =
        isApproved &&
        grantedRole === 'club' &&
        Boolean(linkedCr && isClubDossierComplete(linkedCr.verificationDossier));
      return {
        ...baseNext,
        notifications: [
          {
            id: `nt-${Date.now()}`,
            title: isVerifiedClub
              ? `Dossier validé & vérifié · ${grantedRole?.toUpperCase()}`
              : isApproved
              ? `Demande validée & acceptée · ${grantedRole?.toUpperCase()}`
              : `Demande ${targetReq?.requestedRole || ''} refusée`,
            message: isVerifiedClub
              ? `Félicitations ! Votre dossier ${grantedRole} a été accepté et vérifié. Le badge Vérifié est actif.`
              : isApproved
              ? `Félicitations ! La demande de ${targetReq?.applicantName || result.targetName || 'le demandeur'} pour devenir ${grantedRole} a été validée et acceptée.`
              : reason ||
                `La demande de ${targetReq?.applicantName || 'le demandeur'} n’a pas été retenue.`,
            category: 'info',
            severity: isApproved ? 'normal' : 'warning',
            createdAt: nowIso,
            read: false,
            targetRoles: ['visiteur', 'client', 'coach', 'club', 'extra', 'admin'],
            targetUserId: result.targetUserId || targetReq?.userId,
            targetEmail: result.targetEmail || targetReq?.email,
            actionView: 'profile',
          },
          ...baseNext.notifications,
        ],
      };
    });
    if (
      targetReq?.requestedRole === 'club' &&
      user &&
      isAdmin &&
      user.emailVerified
    ) {
      const linkedClubReq = (db.clubRoleRequests || []).find((cr) =>
        matchesRoleRequestUser(
          { userId: cr.userId, email: cr.email },
          { userId: targetReq.userId, email: targetReq.email }
        )
      );
      if (linkedClubReq) {
        void updateClubRoleRequestStatusInCloud(user, linkedClubReq.id, status, {
          clubId: result.targetClubId,
          moderationReason: reason,
          reviewedAt: nowIso,
        }).catch(() => {});
      }
    } else if (
      targetReq &&
      targetReq.requestedRole !== 'club' &&
      user &&
      user.emailVerified
    ) {
      void updateRoleRequestStatusInCloud(user, targetReq.id, status, {
        moderationReason: reason,
        reviewedAt: nowIso,
      }).catch(() => {});
    }
    if (
      status === 'valide' &&
      grantedRole === 'club' &&
      user &&
      isPrimaryAdmin &&
      user.emailVerified &&
      result.targetClubId
    ) {
      const approvedClub = result.next.clubs.find((c) => c.id === result.targetClubId);
      if (approvedClub) {
        void saveClubToCloud(
          user,
          { ...approvedClub, isPublic: true, moderationStatus: 'valide' },
          Boolean(result.createdNewClub)
        ).catch(() => {
          pushToast('Club validé localement, mais sa publication Cloud a échoué.', 'error');
        });
      }
    }
    if (
      status === 'valide' &&
      grantedRole &&
      user &&
      isAdmin &&
      user.emailVerified &&
      result.targetUserId
    ) {
      void updateUserPreferredRoleByAdmin(user, result.targetUserId, grantedRole).catch(() => {
        pushToast(
          `Rôle ${grantedRole} validé localement, mais la mise à jour Cloud du compte a échoué.`,
          'info'
        );
      });
    }
    if (
      status === 'valide' &&
      grantedRole &&
      matchesRoleRequestUser(
        { userId: result.targetUserId, email: result.targetEmail },
        { userId: user?.uid, email: user?.email }
      )
    ) {
      setMode(grantedRole);
      handleUpdateSettings({
        activeRole: grantedRole,
        ...(grantedRole === 'club' && result.targetClubId
          ? { activeClubManagerId: result.targetClubId }
          : {}),
        ...(grantedRole === 'coach' && result.linkedCoachId
          ? { activeCoachId: result.linkedCoachId }
          : {}),
        ...(grantedRole === 'client' && result.linkedMemberId
          ? { activeClientMemberId: result.linkedMemberId }
          : {}),
      });
      if (grantedRole === 'client') {
        setClientView('home');
      } else {
        setAdminView(ROLE_DEFAULT_VIEW[grantedRole]);
      }
    }
    emitAudit({
      category: 'role',
      severity: status === 'valide' ? 'info' : 'warning',
      action: status === 'valide' ? 'Demande de rôle acceptée' : `Demande de rôle (${status})`,
      summary: `Demande de ${targetReq?.applicantName || result.targetName || requestId} pour le rôle « ${targetReq?.requestedRole || grantedRole || ''} » passée à « ${status} ».`,
      reason,
      targetType: 'role_request',
      targetId: requestId,
      targetLabel: targetReq?.applicantName || result.targetName,
      clubId: result.targetClubId,
      metadata: {
        requestedRole: targetReq?.requestedRole || '',
        grantedRole: grantedRole || '',
        targetEmail: result.targetEmail || targetReq?.email || '',
      },
    });
    pushToast(
      status === 'valide' && grantedRole
        ? `Demande acceptée : rôle ${grantedRole} attribué.`
        : 'Demande refusée.',
      status === 'valide' ? 'success' : 'info'
    );
  };

  const handleDeleteRoleRequest = (requestId: string) => {
    if (!isAdmin) {
      pushToast('Action réservée à l’administration.', 'error');
      return;
    }
    const targetReq = (db?.roleRequests || []).find((r) => r.id === requestId);
    const linkedClubReq =
      targetReq?.requestedRole === 'club'
        ? (db?.clubRoleRequests || []).find((cr) =>
            matchesRoleRequestUser(
              { userId: cr.userId, email: cr.email },
              { userId: targetReq.userId, email: targetReq.email }
            )
          )
        : undefined;
    updateDb((prev) => deleteLinkedRoleRequest(prev, { source: 'role_request', requestId }));
    if (linkedClubReq && user && isAdmin && user.emailVerified) {
      void deleteClubRoleRequestFromCloud(linkedClubReq.id).catch(() => {});
    } else if (targetReq && targetReq.requestedRole !== 'club' && user && isAdmin && user.emailVerified) {
      void deleteRoleRequestFromCloud(targetReq.id).catch(() => {});
    }
    emitAudit({
      category: 'role',
      severity: 'warning',
      action: 'Demande de statut supprimée',
      summary: `Demande de ${targetReq?.applicantName || requestId} (${targetReq?.requestedRole || ''}) supprimée.`,
      targetType: 'role_request',
      targetId: requestId,
      targetLabel: targetReq?.applicantName,
    });
    pushToast('Demande de statut supprimée.', 'info');
  };

  const handleSubmitMembershipCoachingRequest = (
    payload: UnifiedMembershipRequestPayload
  ) => {
    if (!db) return;
    const nowIso = new Date().toISOString();
    const clubName = payload.clubId
      ? db.clubs.find((c) => c.id === payload.clubId)?.name
      : undefined;
    const targetEvent = payload.targetEventId
      ? db.events.find((e) => e.id === payload.targetEventId)
      : undefined;
    const targetEventTitle = targetEvent
      ? `${targetEvent.title} (${targetEvent.date} ${targetEvent.startTime})`
      : undefined;
    const requestedCoachName = payload.requestedCoachId
      ? (db.coaches || []).find((c) => c.id === payload.requestedCoachId)?.name
      : undefined;

    const request: MembershipCoachingRequest = {
      id: `mcr-${Date.now()}`,
      userId: user?.uid,
      memberId: payload.memberId,
      applicantName: payload.applicantName,
      email: payload.email,
      phone: payload.phone,
      requestKind: payload.requestKind,
      clubId: payload.clubId,
      clubName,
      targetEventId: payload.targetEventId,
      targetEventTitle,
      discipline: payload.discipline,
      requestedCoachId: payload.requestedCoachId,
      requestedCoachName,
      goalNote: payload.goalNote,
      availabilityNote: payload.availabilityNote,
      status: 'en_attente',
      createdAt: nowIso,
    };
    const meta = REQUEST_KIND_META[payload.requestKind];
    const targetLabel =
      payload.requestKind === 'direct_coach'
        ? `Coach : ${requestedCoachName || 'Coach'}`
        : `Club : ${clubName || 'Club'}`;
    const detailedMsg = [
      `De : ${payload.applicantName}${payload.email ? ` (${payload.email})` : ''}${payload.phone ? ` · ${payload.phone}` : ''}`,
      `Type : ${meta.label}`,
      `À : ${targetLabel}`,
      ...(targetEventTitle ? [`Créneau : ${targetEventTitle}`] : []),
      ...(payload.discipline ? [`Discipline : ${payload.discipline}`] : []),
      ...(payload.goalNote ? [`Objectif : ${payload.goalNote}`] : []),
      ...(payload.availabilityNote ? [`Dispos : ${payload.availabilityNote}`] : []),
    ].join(' | ');

    const adminNotif: AppNotification = {
      id: `nt-mcr-admin-${Date.now()}`,
      title: `Nouvelle demande adhésion · ${meta.shortLabel} · ${payload.applicantName}`,
      message: detailedMsg,
      category: 'info',
      severity: 'warning',
      createdAt: nowIso,
      read: false,
      targetRoles: ['admin'],
      targetClubId: payload.clubId,
      actionView: payload.requestKind === 'direct_coach' ? 'coach_hub' : 'enrollments',
    };
    const notifs: AppNotification[] = [adminNotif];
    if (payload.requestKind === 'direct_coach' && payload.requestedCoachId) {
      notifs.unshift({
        id: `nt-mcr-coach-${Date.now() + 1}`,
        title: `Nouvelle demande coaching · ${payload.applicantName}`,
        message: detailedMsg,
        category: 'info',
        severity: 'warning',
        createdAt: nowIso,
        read: false,
        targetRoles: ['coach'],
        targetCoachId: payload.requestedCoachId,
        actionView: 'coach_hub',
      });
    } else if (payload.clubId) {
      notifs.unshift({
        id: `nt-mcr-club-${Date.now() + 1}`,
        title: `Nouvelle demande adhérent pour votre club · ${payload.applicantName}`,
        message: detailedMsg,
        category: 'info',
        severity: 'warning',
        createdAt: nowIso,
        read: false,
        targetRoles: ['club'],
        targetClubId: payload.clubId,
        actionView: 'enrollments',
      });
    }

    updateDb((prev) => ({
      ...prev,
      membershipCoachingRequests: [
        request,
        ...(prev.membershipCoachingRequests || []),
      ],
      notifications: [...notifs, ...prev.notifications],
    }));

    if (user && user.emailVerified) {
      autoPushedMembershipReqIdsRef.current.add(request.id);
      void saveMembershipRequestToCloud(user, request).catch((err) => {
        autoPushedMembershipReqIdsRef.current.delete(request.id);
        console.error('saveMembershipRequestToCloud failed:', err);
        pushToast('Demande enregistrée localement, envoi Cloud échoué.', 'error');
      });
    }

    setMembershipModalOpen(false);
    setCelebrationTrigger((c) => c + 1);
    pushToast(
      `Demande envoyée (${meta.shortLabel} → ${targetLabel} & Fondateur).`,
      'success'
    );
  };

  const handleClubReviewMembershipCoachingRequest = (
    requestId: string,
    decision: 'valide' | 'refusee',
    options?: ClubReviewOptions
  ) => {
    if (!db) return;
    if (!isAdmin && mode !== 'admin' && mode !== 'club') {
      pushToast('Action réservée aux responsables Club et Admin.', 'error');
      return;
    }
    const target = (db.membershipCoachingRequests || []).find((r) => r.id === requestId);
    if (!target) return;
    if (target.requestKind === 'direct_coach') {
      pushToast('Cette demande directe doit être traitée par le coach demandé.', 'error');
      return;
    }
    const activeClubId = db.settings.activeClubManagerId || db.clubs[0]?.id;
    if (!isAdmin && mode === 'club' && target.clubId && activeClubId && target.clubId !== activeClubId) {
      pushToast('Cette demande appartient à un autre club.', 'error');
      return;
    }

    const reviewerName =
      mode === 'club'
        ? db.clubs.find((c) => c.id === activeClubId)?.managerName || 'Direction Club'
        : user?.displayName || user?.email || 'Administration';
    const nowIso = new Date().toISOString();

    if (decision === 'refusee') {
      updateDb((prev) => ({
        ...prev,
        membershipCoachingRequests: (prev.membershipCoachingRequests || []).map((r) =>
          r.id === requestId
            ? {
                ...r,
                status: 'refusee',
                reviewedAt: nowIso,
                reviewedBy: reviewerName,
                rejectionReason: options?.reason || 'Demande non retenue par le club.',
              }
            : r
        ),
        notifications: [
          {
            id: `nt-mcr-ref-${Date.now()}`,
            title: `Demande refusée · ${target.applicantName}`,
            message: options?.reason || 'La demande n’a pas été retenue par le club.',
            category: 'info',
            severity: 'warning',
            createdAt: nowIso,
            read: false,
            targetRoles: ['admin', 'club', 'client'],
            targetClubId: target.clubId,
            targetMemberId: target.memberId,
            targetUserId: target.userId,
            targetEmail: target.email,
            actionView: 'enrollments',
          },
          ...prev.notifications,
        ],
      }));
      if (user && user.emailVerified) {
        void updateMembershipRequestStatusInCloud(user, requestId, {
          status: 'refusee',
          reviewedAt: nowIso,
          reviewedBy: reviewerName,
          rejectionReason: options?.reason || 'Demande non retenue par le club.',
        }).catch(() => {});
      }
      pushToast('Demande refusée.', 'info');
      return;
    }

    if (target.requestKind === 'club_slot') {
      const resultHolder: { outcome: 'registered' | 'waitlisted' | 'attached_only' } = {
        outcome: 'attached_only',
      };
      updateDb((prev) => {
        const res = applyClubSlotApproval(prev, target, reviewerName, nowIso);
        resultHolder.outcome = res.outcome;
        return {
          ...res.next,
          roleRequests: markMatchingPendingRoleRequestValidated(
            res.next.roleRequests || [],
            { userId: target.userId, email: target.email },
            'client',
            reviewerName,
            nowIso
          ),
          notifications: [
            {
              id: `nt-mcr-ok-${Date.now()}`,
              title: `Demande créneau validée · ${target.applicantName}`,
              message:
                res.outcome === 'registered'
                  ? `${target.applicantName} est rattaché(e) au club et inscrit(e) sur le créneau.`
                  : res.outcome === 'waitlisted'
                  ? `${target.applicantName} est rattaché(e) au club et placé(e) en liste d’attente.`
                  : `${target.applicantName} est désormais rattaché(e) au club.`,
              category: 'abonnement',
              severity: 'normal',
              createdAt: nowIso,
              read: false,
              targetRoles: ['admin', 'club', 'client'],
              targetClubId: target.clubId,
              targetMemberId: target.memberId,
              targetUserId: target.userId,
              targetEmail: target.email,
              actionView: 'schedule',
            },
            ...res.next.notifications,
          ],
        };
      });
      if (user && user.emailVerified) {
        void updateMembershipRequestStatusInCloud(user, requestId, {
          status: 'valide',
          reviewedAt: nowIso,
          reviewedBy: reviewerName,
        }).catch(() => {});
      }
      setCelebrationTrigger((c) => c + 1);
      pushToast(
        resultHolder.outcome === 'registered'
          ? 'Adhérent validé et inscrit au créneau.'
          : resultHolder.outcome === 'waitlisted'
          ? 'Créneau complet : adhérent ajouté en liste d’attente.'
          : 'Adhérent rattaché au club.',
        'success'
      );
      return;
    }

    if (target.requestKind === 'club_assigned_coach') {
      const assignedCoachId = options?.assignedCoachId;
      if (!assignedCoachId) {
        pushToast('Veuillez sélectionner un coach à attribuer.', 'error');
        return;
      }
      const requireCoachConfirmation = Boolean(options?.requireCoachConfirmation);
      const nextStatus = resolveClubReviewStatus(
        target.requestKind,
        'valide',
        requireCoachConfirmation
      );
      const assignedCoachName =
        (db.coaches || []).find((c) => c.id === assignedCoachId)?.name || 'Coach';

      updateDb((prev) => {
        let nextMembers = prev.members;
        let memberId = target.memberId;
        if (!requireCoachConfirmation) {
          const attached = attachPersonalCoachToMember(
            prev,
            target,
            assignedCoachId,
            reviewerName,
            nowIso
          );
          nextMembers = attached.nextMembers;
          memberId = attached.memberId;
        }
        return {
          ...prev,
          members: nextMembers,
          membershipCoachingRequests: (prev.membershipCoachingRequests || []).map((r) =>
            r.id === requestId
              ? {
                  ...r,
                  memberId,
                  assignedCoachId,
                  requireCoachConfirmation,
                  status: nextStatus,
                  reviewedAt: nowIso,
                  reviewedBy: reviewerName,
                  rejectionReason: undefined,
                }
              : r
          ),
          notifications: [
            {
              id: `nt-mcr-coach-${Date.now()}`,
              title: requireCoachConfirmation
                ? `Attribution proposée à ${assignedCoachName}`
                : `Coach attribué · ${assignedCoachName}`,
              message: requireCoachConfirmation
                ? `${target.applicantName} est proposé(e) à ${assignedCoachName} (en attente de confirmation du coach).`
                : `${assignedCoachName} est désormais le coach personnel de ${target.applicantName}.`,
              category: 'info',
              severity: 'normal',
              createdAt: nowIso,
              read: false,
              targetRoles: requireCoachConfirmation
                ? ['admin', 'club', 'coach']
                : ['admin', 'club', 'coach', 'client'],
              targetClubId: target.clubId,
              targetCoachId: assignedCoachId,
              targetMemberId: memberId,
              actionView: 'coach_hub',
            },
            ...prev.notifications,
          ],
        };
      });
      if (user && user.emailVerified) {
        void updateMembershipRequestStatusInCloud(user, requestId, {
          status: nextStatus,
          assignedCoachId,
          assignedCoachName,
          requireCoachConfirmation,
          reviewedAt: nowIso,
          reviewedBy: reviewerName,
        }).catch(() => {});
      }
      setCelebrationTrigger((c) => c + 1);
      pushToast(
        requireCoachConfirmation
          ? `Proposition envoyée à ${assignedCoachName} pour confirmation.`
          : `${assignedCoachName} attribué directement à ${target.applicantName}.`,
        'success'
      );
    }
  };

  const handleCoachReviewMembershipCoachingRequest = (
    requestId: string,
    decision: 'valide' | 'refusee',
    reason?: string
  ) => {
    if (!db) return;
    if (!isAdmin && mode !== 'admin' && mode !== 'coach') {
      pushToast('Action réservée au Coach ou à l’Admin.', 'error');
      return;
    }
    const target = (db.membershipCoachingRequests || []).find((r) => r.id === requestId);
    if (!target) return;

    const canCoachReviewStatus =
      (target.requestKind === 'direct_coach' && target.status === 'en_attente') ||
      (target.requestKind === 'club_assigned_coach' && target.status === 'en_attente_coach');
    if (!canCoachReviewStatus) {
      pushToast('Cette demande n’est pas en attente de validation coach.', 'error');
      return;
    }
    const targetCoachId = target.assignedCoachId || target.requestedCoachId || '';
    const activeCoachId = db.settings.activeCoachId || '';
    if (!isAdmin && mode === 'coach' && targetCoachId && activeCoachId && targetCoachId !== activeCoachId) {
      pushToast('Cette demande est adressée à un autre coach.', 'error');
      return;
    }

    const coachId = targetCoachId || activeCoachId;
    const coachName =
      (db.coaches || []).find((c) => c.id === coachId)?.name ||
      user?.displayName ||
      'Coach';
    const nowIso = new Date().toISOString();

    if (decision === 'refusee') {
      updateDb((prev) => ({
        ...prev,
        membershipCoachingRequests: (prev.membershipCoachingRequests || []).map((r) =>
          r.id === requestId
            ? {
                ...r,
                status: 'refusee',
                coachReviewedAt: nowIso,
                coachReviewedBy: coachName,
                rejectionReason: reason || 'Coach indisponible pour ce suivi.',
              }
            : r
        ),
        notifications: [
          {
            id: `nt-mcr-cref-${Date.now()}`,
            title: `Suivi refusé · ${coachName}`,
            message: reason || `${coachName} n’a pas pu accepter la demande de ${target.applicantName}.`,
            category: 'info',
            severity: 'warning',
            createdAt: nowIso,
            read: false,
            targetRoles: ['admin', 'club', 'coach', 'client'],
            targetClubId: target.clubId,
            targetCoachId: coachId,
            targetMemberId: target.memberId,
            actionView: 'coach_hub',
          },
          ...prev.notifications,
        ],
      }));
      if (user && user.emailVerified) {
        void updateMembershipRequestStatusInCloud(user, requestId, {
          status: 'refusee',
          coachReviewedAt: nowIso,
          coachReviewedBy: coachName,
          rejectionReason: reason || 'Coach indisponible pour ce suivi.',
        }).catch(() => {});
      }
      pushToast('Demande de suivi refusée.', 'info');
      return;
    }

    updateDb((prev) => {
      const attached = coachId
        ? attachPersonalCoachToMember(prev, target, coachId, coachName, nowIso)
        : { nextMembers: prev.members, memberId: target.memberId };
      return {
        ...prev,
        members: attached.nextMembers,
        membershipCoachingRequests: (prev.membershipCoachingRequests || []).map((r) =>
          r.id === requestId
            ? {
                ...r,
                memberId: attached.memberId,
                assignedCoachId: coachId || r.assignedCoachId,
                status: 'valide',
                coachReviewedAt: nowIso,
                coachReviewedBy: coachName,
                rejectionReason: undefined,
              }
            : r
        ),
        notifications: [
          {
            id: `nt-mcr-cok-${Date.now()}`,
            title: `Coaching confirmé · ${coachName}`,
            message: `${coachName} suit désormais personnellement ${target.applicantName}.`,
            category: 'info',
            severity: 'normal',
            createdAt: nowIso,
            read: false,
            targetRoles: ['admin', 'club', 'coach', 'client'],
            targetClubId: target.clubId,
            targetCoachId: coachId,
            targetMemberId: target.memberId,
            actionView: 'coach_hub',
          },
          ...prev.notifications,
        ],
      };
    });
    if (user && user.emailVerified) {
      void updateMembershipRequestStatusInCloud(user, requestId, {
        status: 'valide',
        assignedCoachId: coachId || undefined,
        assignedCoachName: coachName,
        coachReviewedAt: nowIso,
        coachReviewedBy: coachName,
      }).catch(() => {});
    }
    setCelebrationTrigger((c) => c + 1);
    pushToast(`Suivi personnel confirmé pour ${target.applicantName}.`, 'success');
  };

  const handleModerateCoach = (coachId: string, status: ModerationStatus, reason?: string) => {
    if (!db) return;
    if (!isAdmin && mode !== 'admin' && mode !== 'club') {
      pushToast('Action réservée aux responsables Club et Admin.', 'error');
      return;
    }
    const targetCoach = (db.coaches || []).find((co) => co.id === coachId);
    const activeClubId = db.settings.activeClubManagerId || db.clubs[0]?.id;
    if (!isAdmin && mode === 'club' && targetCoach?.primaryClubId && activeClubId && targetCoach.primaryClubId !== activeClubId) {
      pushToast('Ce coach est rattaché à un autre club.', 'error');
      return;
    }
    const nowIso = new Date().toISOString();
    const reviewerLabel = status === 'valide' ? user?.email || 'Club/Admin' : undefined;
    updateDb((prev) => {
      const coachEmailNorm = (targetCoach?.email || '').trim().toLowerCase();
      const coachNameNorm = (targetCoach?.name || '').trim().toLowerCase();
      return {
        ...prev,
        coaches: (prev.coaches || []).map((co) =>
          co.id === coachId
            ? {
                ...co,
                status,
                isPublic: status === 'valide',
                validatedBy: status === 'valide' ? reviewerLabel : co.validatedBy,
                validatedAt: status === 'valide' ? nowIso : co.validatedAt,
                moderationReason: status === 'valide' ? undefined : reason,
              }
            : co
        ),
        coachApplications:
          status === 'valide' && targetCoach
            ? (prev.coachApplications || []).map((app) => {
                const sameEmail = Boolean(
                  coachEmailNorm && (app.email || '').trim().toLowerCase() === coachEmailNorm
                );
                const sameName = Boolean(
                  coachNameNorm && (app.coachName || '').trim().toLowerCase() === coachNameNorm
                );
                const sameClub = !targetCoach.primaryClubId || !app.clubId || app.clubId === targetCoach.primaryClubId;
                if (app.status === 'en_attente' && sameClub && (sameEmail || sameName)) {
                  return { ...app, status: 'acceptee', reviewedAt: nowIso };
                }
                return app;
              })
            : prev.coachApplications || [],
        roleRequests:
          status === 'valide' && targetCoach
            ? markMatchingPendingRoleRequestValidated(
                prev.roleRequests || [],
                { email: targetCoach.email },
                'coach',
                reviewerLabel || 'Club/Admin',
                nowIso
              )
            : prev.roleRequests || [],
      };
    });
    emitAudit({
      category: 'coach',
      severity: status === 'suspendu' || status === 'revoque' ? 'warning' : 'info',
      action: `Modération coach (${status})`,
      summary: `Statut du coach « ${targetCoach?.name || coachId} » mis à jour en « ${status} ».`,
      reason,
      targetType: 'coach',
      targetId: coachId,
      targetLabel: targetCoach?.name,
      clubId: targetCoach?.primaryClubId,
      metadata: { previousStatus: targetCoach?.status || '', nextStatus: status },
    });
    pushToast(`Statut coach mis à jour : ${status}.`, 'info');
  };

  const handleEditCoach = (coachId: string, patch: Partial<CoachProfile>) => {
    const nowIso = new Date().toISOString();
    updateDb((prev) => ({
      ...prev,
      coaches: (prev.coaches || []).map((co) =>
        co.id === coachId ? { ...co, ...patch, lastUpdatedAt: nowIso } : co
      ),
    }));
    pushToast('Profil coach mis à jour.', 'success');
  };

  const handleDeleteCoach = (coachId: string) => {
    const targetCoach = (db?.coaches || []).find((co) => co.id === coachId);
    updateDb((prev) => ({
      ...prev,
      coaches: (prev.coaches || []).filter((co) => co.id !== coachId),
    }));
    emitAudit({
      category: 'coach',
      severity: 'critical',
      action: 'Coach supprimé',
      summary: `Profil coach « ${targetCoach?.name || coachId} » supprimé.`,
      targetType: 'coach',
      targetId: coachId,
      targetLabel: targetCoach?.name,
      clubId: targetCoach?.primaryClubId,
    });
    pushToast('Coach supprimé.', 'info');
  };

  const handleModerateMember = (memberId: string, status: ModerationStatus, reason?: string) => {
    if (!db) return;
    if (!isAdmin && mode !== 'admin' && mode !== 'club') {
      pushToast('Action réservée aux responsables Club et Admin.', 'error');
      return;
    }
    const targetMember = db.members.find((m) => m.id === memberId);
    const activeClubId = db.settings.activeClubManagerId || db.clubs[0]?.id;
    if (!isAdmin && mode === 'club' && targetMember?.clubId && activeClubId && targetMember.clubId !== activeClubId) {
      pushToast('Cet adhérent est rattaché à un autre club.', 'error');
      return;
    }
    const nowIso = new Date().toISOString();
    const reviewerLabel = mode === 'club' ? 'Direction Club' : user?.email || 'Admin';
    updateDb((prev) => {
      const memberEmailNorm = (targetMember?.email || '').trim().toLowerCase();
      return {
        ...prev,
        members: prev.members.map((m) => {
          if (m.id !== memberId) return m;
          const override = status === 'revoque' ? 'revoque' : status === 'en_attente' ? 'en_attente' : undefined;
          return {
            ...m,
            approvalStatus: status,
            status: computeMemberStatus(
              m.endDate,
              prev.settings.expiryAlertDays,
              status === 'suspendu' || status === 'pause',
              undefined,
              override
            ),
            validatedByClubId: status === 'valide' ? m.clubId : m.validatedByClubId,
            validatedBy: status === 'valide' ? reviewerLabel : m.validatedBy,
            validatedAt: status === 'valide' ? nowIso : m.validatedAt,
            moderationReason: status === 'valide' ? undefined : reason,
            updatedAt: nowIso,
          };
        }),
        enrollments:
          status === 'valide' && targetMember
            ? (prev.enrollments || []).map((en) => {
                const matchesId = Boolean(en.memberId && en.memberId === memberId);
                const matchesEmail = Boolean(
                  memberEmailNorm &&
                    (en.email || '').trim().toLowerCase() === memberEmailNorm &&
                    (!targetMember.clubId || !en.clubId || en.clubId === targetMember.clubId)
                );
                if ((matchesId || matchesEmail) && (en.status === 'en_attente' || en.status === 'en_revue')) {
                  return {
                    ...en,
                    status: 'valide',
                    reviewedAt: nowIso,
                    reviewedBy: reviewerLabel,
                    rejectionReason: undefined,
                  };
                }
                return en;
              })
            : prev.enrollments || [],
        roleRequests:
          status === 'valide' && targetMember
            ? markMatchingPendingRoleRequestValidated(
                prev.roleRequests || [],
                { email: targetMember.email },
                'client',
                reviewerLabel,
                nowIso
              )
            : prev.roleRequests || [],
      };
    });
    emitAudit({
      category: 'member',
      severity: status === 'suspendu' || status === 'revoque' ? 'warning' : 'info',
      action: `Modération adhérent (${status})`,
      summary: `Statut de l’adhérent « ${targetMember?.fullName || memberId} » mis à jour en « ${status} ».`,
      reason,
      targetType: 'member',
      targetId: memberId,
      targetLabel: targetMember?.fullName,
      clubId: targetMember?.clubId,
      metadata: { nextStatus: status },
    });
    pushToast(`Statut adhérent mis à jour : ${status}.`, status === 'valide' ? 'success' : 'info');
  };

  const handleEditMember = (memberId: string, patch: Partial<Member>) => {
    const nowIso = new Date().toISOString();
    updateDb((prev) => ({
      ...prev,
      members: prev.members.map((m) =>
        m.id === memberId ? { ...m, ...patch, updatedAt: nowIso } : m
      ),
    }));
    pushToast('Fiche adhérent mise à jour.', 'success');
  };

  const handleDeleteMember = (memberId: string) => {
    const targetMember = db?.members.find((m) => m.id === memberId);
    updateDb((prev) => ({
      ...prev,
      members: prev.members.filter((m) => m.id !== memberId),
    }));
    emitAudit({
      category: 'member',
      severity: 'critical',
      action: 'Adhérent supprimé',
      summary: `Adhérent « ${targetMember?.fullName || memberId} » supprimé définitivement.`,
      targetType: 'member',
      targetId: memberId,
      targetLabel: targetMember?.fullName,
      clubId: targetMember?.clubId,
    });
    pushToast('Adhérent supprimé définitivement.', 'info');
  };

  const handleModerateEvent = (
    eventId: string,
    status: 'actif' | 'pause' | 'suspendu' | 'revoque',
    reason?: string
  ) => {
    const nowIso = new Date().toISOString();
    updateDb((prev) => ({
      ...prev,
      events: prev.events.map((ev) =>
        ev.id === eventId
          ? { ...ev, status, moderationReason: status === 'actif' ? undefined : reason, updatedAt: nowIso }
          : ev
      ),
    }));
    emitAudit({
      category: 'schedule',
      severity: status === 'suspendu' || status === 'revoque' ? 'warning' : 'info',
      action: `Modération créneau (${status})`,
      summary: `Créneau ${eventId} passé au statut « ${status} ».`,
      reason,
      targetType: 'schedule_event',
      targetId: eventId,
    });
    pushToast(`Créneau : ${status}.`, 'info');
  };

  const handleEditEventPatch = (eventId: string, patch: Partial<ScheduleEvent>) => {
    const nowIso = new Date().toISOString();
    updateDb((prev) => ({
      ...prev,
      events: prev.events.map((ev) =>
        ev.id === eventId ? { ...ev, ...patch, updatedAt: nowIso } : ev
      ),
    }));
    pushToast('Créneau mis à jour.', 'success');
  };

  const handleModerateTournament = (
    id: string,
    status: 'actif' | 'pause' | 'suspendu' | 'revoque',
    reason?: string
  ) => {
    const nowIso = new Date().toISOString();
    updateDb((prev) => ({
      ...prev,
      tournaments: (prev.tournaments || []).map((t) =>
        t.id === id ? { ...t, moderationStatus: status, moderationReason: status === 'actif' ? undefined : reason, updatedAt: nowIso } : t
      ),
    }));
    emitAudit({
      category: 'tournament',
      severity: status === 'suspendu' || status === 'revoque' ? 'warning' : 'info',
      action: `Modération tournoi (${status})`,
      summary: `Tournoi ${id} passé au statut « ${status} ».`,
      reason,
      targetType: 'tournament',
      targetId: id,
    });
    pushToast(`Tournoi : ${status}.`, 'info');
  };

  const handleEditTournamentPatch = (id: string, patch: Partial<Tournament>) => {
    const nowIso = new Date().toISOString();
    updateDb((prev) => ({
      ...prev,
      tournaments: (prev.tournaments || []).map((t) =>
        t.id === id ? { ...t, ...patch, updatedAt: nowIso } : t
      ),
    }));
    pushToast('Tournoi mis à jour.', 'success');
  };

  const handleModerateGroup = (
    id: string,
    status: 'actif' | 'pause' | 'suspendu' | 'revoque',
    reason?: string
  ) => {
    const nowIso = new Date().toISOString();
    updateDb((prev) => ({
      ...prev,
      groups: (prev.groups || []).map((g) =>
        g.id === id ? { ...g, moderationStatus: status, moderationReason: status === 'actif' ? undefined : reason, updatedAt: nowIso } : g
      ),
    }));
    pushToast(`Groupe : ${status}.`, 'info');
  };

  const handleEditGroupPatch = (id: string, patch: Partial<InterestGroup>) => {
    const nowIso = new Date().toISOString();
    updateDb((prev) => ({
      ...prev,
      groups: (prev.groups || []).map((g) =>
        g.id === id ? { ...g, ...patch, updatedAt: nowIso } : g
      ),
    }));
    pushToast('Groupe mis à jour.', 'success');
  };

  const handleModerateCatalog = (
    id: string,
    status: 'actif' | 'pause' | 'suspendu' | 'revoque',
    reason?: string
  ) => {
    const nowIso = new Date().toISOString();
    updateDb((prev) => ({
      ...prev,
      catalog: (prev.catalog || []).map((item) =>
        item.id === id
          ? {
              ...item,
              moderationStatus: status,
              isAvailable: status === 'actif',
              isPublic: status === 'actif',
              moderationReason: status === 'actif' ? undefined : reason,
              updatedAt: nowIso,
            }
          : item
      ),
    }));
    emitAudit({
      category: 'catalog',
      severity: status === 'suspendu' || status === 'revoque' ? 'warning' : 'info',
      action: `Modération catalogue (${status})`,
      summary: `Article catalogue ${id} passé au statut « ${status} ».`,
      reason,
      targetType: 'catalog_item',
      targetId: id,
    });
    pushToast(`Article catalogue : ${status}.`, 'info');
  };

  const handleEditCatalogPatch = (id: string, patch: Partial<CatalogItem>) => {
    const nowIso = new Date().toISOString();
    updateDb((prev) => ({
      ...prev,
      catalog: (prev.catalog || []).map((item) =>
        item.id === id ? { ...item, ...patch, updatedAt: nowIso } : item
      ),
    }));
    pushToast('Article catalogue mis à jour.', 'success');
  };

  const handleSendMonthlyWarning = (
    target: { kind: 'club' | 'coach'; id: string } | 'all_overdue',
    customMessage?: string
  ) => {
    if (!db) return;
    const nowIso = new Date().toISOString();
    const threshold = db.settings.monthlyWarningDaysThreshold || MONTHLY_UPDATE_INTERVAL_DAYS;
    const msg =
      customMessage?.trim() ||
      'Mise en garde mensuelle : merci de mettre à jour vos données et votre planning (horaires, tarifs, coachs).';

    if (target === 'all_overdue') {
      const summary = buildGovernanceSummary(db, threshold);
      const overdueClubIds = new Set(summary.overdueClubs.map((x) => x.id));
      const overdueCoachIds = new Set(summary.overdueCoaches.map((x) => x.id));
      const total = overdueClubIds.size + overdueCoachIds.size;
      if (total === 0) {
        pushToast('Tous les clubs et coachs sont déjà à jour !', 'success');
        return;
      }
      updateDb((prev) => ({
        ...prev,
        clubs: prev.clubs.map((c) =>
          overdueClubIds.has(c.id)
            ? { ...c, lastWarningAt: nowIso, warningCount: (c.warningCount || 0) + 1 }
            : c
        ),
        coaches: (prev.coaches || []).map((co) =>
          overdueCoachIds.has(co.id)
            ? { ...co, lastWarningAt: nowIso, warningCount: (co.warningCount || 0) + 1 }
            : co
        ),
        settings: { ...prev.settings, lastGlobalWarningAt: nowIso },
        notifications: [
          {
            id: `nt-${Date.now()}`,
            title: `Mise en garde mensuelle (${total} destinataire(s))`,
            message: msg,
            category: 'info',
            severity: 'urgent',
            createdAt: nowIso,
            read: false,
            targetRoles: ['admin', 'club', 'coach'],
            actionView: 'clubs',
          },
          ...prev.notifications,
        ],
      }));
      pushToast(`Avertissement mensuel envoyé à ${total} club(s)/coach(s) en retard.`, 'success');
      return;
    }

    updateDb((prev) => ({
      ...prev,
      clubs:
        target.kind === 'club'
          ? prev.clubs.map((c) =>
              c.id === target.id
                ? { ...c, lastWarningAt: nowIso, warningCount: (c.warningCount || 0) + 1 }
                : c
            )
          : prev.clubs,
      coaches:
        target.kind === 'coach'
          ? (prev.coaches || []).map((co) =>
              co.id === target.id
                ? { ...co, lastWarningAt: nowIso, warningCount: (co.warningCount || 0) + 1 }
                : co
            )
          : prev.coaches,
      notifications: [
        {
          id: `nt-${Date.now()}`,
          title: `Mise en garde mensuelle · ${target.kind === 'club' ? 'Club' : 'Coach'}`,
          message: msg,
          category: 'info',
          severity: 'warning',
          createdAt: nowIso,
          read: false,
          targetRoles: target.kind === 'club' ? ['admin', 'club'] : ['admin', 'coach'],
          targetClubId:
            target.kind === 'club'
              ? target.id
              : (prev.coaches || []).find((co) => co.id === target.id)?.primaryClubId,
          targetCoachId: target.kind === 'coach' ? target.id : undefined,
          actionView: target.kind === 'club' ? 'clubs' : 'coach_hub',
        },
        ...prev.notifications,
      ],
    }));
    emitAudit({
      category: 'governance',
      severity: 'warning',
      action: 'Mise en garde mensuelle envoyée',
      summary: `Alerte de mise à jour envoyée à ${target.kind} (${target.id}).`,
      reason: msg,
      targetType: target.kind,
      targetId: target.id,
    });
    pushToast('Mise en garde envoyée avec succès.', 'success');
  };

  const handleConfirmFreshUpdate = (kind: 'club' | 'coach', id: string) => {
    const nowIso = new Date().toISOString();
    updateDb((prev) => ({
      ...prev,
      clubs:
        kind === 'club'
          ? prev.clubs.map((c) =>
              c.id === id ? { ...c, lastUpdatedAt: nowIso, scheduleUpdatedAt: nowIso } : c
            )
          : prev.clubs,
      coaches:
        kind === 'coach'
          ? (prev.coaches || []).map((co) =>
              co.id === id ? { ...co, lastUpdatedAt: nowIso, scheduleUpdatedAt: nowIso } : co
            )
          : prev.coaches,
    }));
    pushToast('Date de dernière mise à jour confirmée à aujourd’hui.', 'success');
  };

  const handleReportAd = (ad: AdCampaign, reason: string) => {
    if (!db) return;
    const authorName = activeProfileIdentity.displayName;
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
    const changedKeys = Object.keys(patch).filter((k) => k !== 'activeRole');
    if (changedKeys.length > 0) {
      emitAudit({
        category: 'settings',
        severity: 'info',
        action: 'Paramètres mis à jour',
        summary: `Modification des réglages : ${changedKeys.join(', ')}.`,
        targetType: 'settings',
        metadata: { changedKeys: changedKeys.join(', ') },
      });
    }
  };

  const handleClearAllEmpty = async () => {
    const previousLogs = db?.auditLogs || [];
    const empty = await clearLocalDatabase(db?.settings);
    const entry = createAuditLogEntry({
      category: 'data',
      severity: 'critical',
      action: 'Effacement des données locales',
      summary: 'Toutes les données locales de travail ont été effacées.',
      actorUid: user?.uid,
      actorEmail: user?.email || undefined,
      actorName: user?.displayName || user?.email?.split('@')[0] || 'Admin',
      actorRole: mode,
      targetType: 'local_database',
    });
    const nextDb = appendAuditLogEntry({ ...empty, auditLogs: previousLogs }, entry);
    void saveLocalDatabase(nextDb);
    setDb(nextDb);
    if (user && user.emailVerified) {
      void saveAuditLogToCloud(user, entry).catch(() => {});
    }
    pushToast('Toutes les données locales et offres ont été effacées.', 'info');
  };

  const handleReset = async () => {
    const previousLogs = db?.auditLogs || [];
    const fresh = await resetLocalDatabase();
    const entry = createAuditLogEntry({
      category: 'data',
      severity: 'critical',
      action: 'Réinitialisation démo',
      summary: 'Les données de démonstration locales ont été restaurées.',
      actorUid: user?.uid,
      actorEmail: user?.email || undefined,
      actorName: user?.displayName || user?.email?.split('@')[0] || 'Admin',
      actorRole: mode,
      targetType: 'local_database',
    });
    const nextDb = appendAuditLogEntry(
      {
        ...fresh,
        auditLogs: previousLogs,
        enrollments:
          fresh.enrollments && fresh.enrollments.length > 0
            ? fresh.enrollments
            : buildDefaultEnrollments(fresh.members),
        ads:
          fresh.ads && fresh.ads.length > 0
            ? fresh.ads
            : buildDefaultAds(),
      },
      entry
    );
    void saveLocalDatabase(nextDb);
    setDb(nextDb);
    if (user && user.emailVerified) {
      void saveAuditLogToCloud(user, entry).catch(() => {});
    }
    pushToast('Données de démonstration restaurées.', 'info');
  };

  if (!db || !authReady) {
    return (
      <div className="min-h-dvh flex items-center justify-center bg-[#F7F3EB] dark:bg-[#062328]">
        <div className="text-center space-y-3">
          <PulseClubLogo className="h-8 sm:h-10 lg:h-11 w-auto max-w-[78vw] mx-auto" />
          <div className="h-7 w-7 mx-auto rounded-full border-2 border-apricot-500 border-t-transparent animate-spin" />
          <p className="text-sm text-petrol-700 dark:text-slate-300">
            Chargement de PulseClub…
          </p>
        </div>
      </div>
    );
  }

  const handleSubmitCoCreationIdea = (submission: CoCreationSubmission) => {
    handleAddFeedback({
      authorName: submission.authorName,
      authorRole: user ? mode : 'visiteur',
      authorId: user?.uid,
      clubId: db.settings.activeClubManagerId || db.clubs[0]?.id,
      kind: 'recommandation',
      priority: 'haute',
      title: `[Co-Création] ${submission.title}`,
      message: `${submission.description}\n\n[Domaine : ${submission.trackTitle} · ${submission.mode} · Âge : ${submission.ageGroup}${
        submission.contact ? ` · Contact : ${submission.contact}` : ''
      }]`,
    });
  };

  if (coCreationOpen) {
    return (
      <MotionConfig reducedMotion="user">
        <CoCreationPage
          cloudUser={user}
          defaultName={user?.displayName || ''}
          defaultEmail={user?.email || ''}
          onBack={closeCoCreationPage}
          onSubmitIdea={handleSubmitCoCreationIdea}
          onNotify={pushToast}
        />
        <OfflineBanner />
        <ToastHost
          toasts={toasts}
          onDismiss={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))}
        />
      </MotionConfig>
    );
  }

  // Dedicated public Visitor experience when no account is authenticated:
  // Zero role selector and zero role-specific features exposed.
  if (!user) {
    return (

        <MotionConfig reducedMotion="user">
          <PublicVisitorShell
            db={db}
            selectedAdId={selectedAdId}
            onOpenAdDetail={openAdDetail}
            onCloseAdDetail={closeAdDetail}
            onClickAd={handleClickAd}
            onReportAd={handleReportAd}
            onRequestAuth={() => setAccountModalOpen(true)}
            onSaveLocalCatalogItem={handleSaveCatalogItem}
            onDeleteLocalCatalogItem={handleDeleteCatalogItem}
            onToast={pushToast}
            onOpenCoCreation={openCoCreationPage}
          />
          <AuthModal
            open={accountModalOpen}
            onClose={() => setAccountModalOpen(false)}
            currentRole="visiteur"
            db={db}
            onOpenProfileView={() => setAccountModalOpen(false)}
            onOpenRoleAssistant={() => {
              setAccountModalOpen(false);
              setRoleAssistantOpen(true);
            }}
            onToast={pushToast}
          />
          <OfflineBanner />
          <ToastHost
            toasts={toasts}
            onDismiss={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))}
          />
        </MotionConfig>
    );
  }

  const activeClientMember =
    mode === 'client'
      ? activeOwnedMember
      : mode === 'admin' && isAdmin
      ? db.members.find((m) => m.id === db.settings.activeClientMemberId) || db.members[0]
      : undefined;
  const viewDb =
    mode === 'club'
      ? scopeDatabaseForClub(db, new Set([...ownedClubsForSession.map((c) => c.id), ...recentlyCreatedClubIdsRef.current]))
      : db;
  const isHome = mode === 'client' ? clientView === 'home' : adminView === ROLE_DEFAULT_VIEW[mode];
  const visibleNotifications = filterNotificationsForRole(db.notifications, mode, isAdmin, {
    memberClubIds: activeClientMember
      ? [activeClientMember.clubId, ...(activeClientMember.clubIds || [])].filter(Boolean)
      : undefined,
    activeClubId:
      mode === 'club'
        ? safeManagedClubId
        : mode === 'admin' && isAdmin
        ? db.settings.activeClubManagerId
        : undefined,
    activeCoachId:
      mode === 'coach'
        ? safeActiveCoachId
        : mode === 'admin' && isAdmin
        ? db.settings.activeCoachId
        : undefined,
    activeMemberId: mode === 'client' ? safeActiveMemberId : undefined,
    userId: user?.uid,
    userEmail: user?.email,
  });
  const unreadCount = visibleNotifications.filter((n) => !n.read).length;
  const pendingApprovals = buildPendingApprovalsSummary(db, {
    role: mode,
    isAdmin,
    isPrimaryAdmin,
    activeClubId:
      mode === 'club'
        ? safeManagedClubId
        : mode === 'admin' && isAdmin
        ? db.settings.activeClubManagerId
        : undefined,
    activeCoachId:
      mode === 'coach'
        ? safeActiveCoachId
        : mode === 'admin' && isAdmin
        ? db.settings.activeCoachId
        : undefined,
    activeMemberId: mode === 'client' ? safeActiveMemberId : undefined,
    userId: user?.uid,
    userEmail: user?.email,
  });
  const handleSelectPendingApproval = (item: PendingApprovalItem) => {
    closeAdDetail();
    if (mode === 'client') {
      setClientView(item.targetClientView || 'home');
      return;
    }
    if (item.targetAdminView === 'governance' && item.governanceTab) {
      setGovernanceInitialTab(item.governanceTab);
    }
    if (item.targetAdminView === 'coach_hub') {
      if (item.coachHubManagerTab) setCoachHubInitialManagerTab(item.coachHubManagerTab);
      if (item.coachHubCoachTab) setCoachHubInitialCoachTab(item.coachHubCoachTab);
    }
    if (item.targetAdminView) {
      setAdminView(item.targetAdminView);
    } else {
      setAdminView('notifications');
    }
  };
  const baseNav =
    mode === 'club'
      ? CLUB_NAV
      : mode === 'coach'
      ? COACH_NAV
      : mode === 'visiteur' || mode === 'extra'
      ? VISITOR_NAV
      : ADMIN_NAV.filter(
          (item) =>
            (item.id !== 'founder_data' && item.id !== 'feature_visibility') || isPrimaryAdmin
        );
  const activeNav = baseNav.filter((item) =>
    isFeatureVisibleForRole(db.settings.featureVisibility, mode, item.id, {
      isPrimaryAdmin,
    })
  );
  const isPublicPreviewActive = adminView === 'public_preview';
  const handleTogglePublicPreview = () => {
    closeAdDetail();
    if (adminView === 'public_preview') {
      const fallback = activeNav[0]?.id || 'schedule';
      setAdminView(
        lastPrivateViewRef.current && lastPrivateViewRef.current !== 'public_preview'
          ? lastPrivateViewRef.current
          : fallback
      );
    } else {
      lastPrivateViewRef.current = adminView;
      setAdminView('public_preview');
    }
    setMobileMenuOpen(false);
  };
  const roleLabel =
    mode === 'admin'
      ? 'Administration'
      : mode === 'club'
      ? 'Panel Club'
      : mode === 'coach'
      ? 'Panel Coach'
      : mode === 'visiteur' || mode === 'extra'
      ? 'Mode Visiteur'
      : 'Espace Client';

  const handleSaveFeatureVisibility = (next: FeatureVisibilityConfig) => {
    const clean = sanitizeFeatureVisibility(next);
    handleUpdateSettings({ featureVisibility: clean });
    if (user && isPrimaryAdmin && user.emailVerified) {
      void saveFeatureVisibilityToCloud(user, clean)
        .then(() => {
          pushToast('Visibilité des onglets synchronisée pour tous les rôles.', 'success');
        })
        .catch(() => {
          pushToast(
            'Enregistré localement. Déployez firestore.rules pour la synchro Cloud multi-utilisateurs.',
            'info'
          );
        });
    } else {
      pushToast('Visibilité des onglets mise à jour localement.', 'success');
    }
  };

  const handleRoleSwitch = (nextRole: AppRole) => {
    const hasAdminAccess = isAdmin || isPrimaryAdmin;
    if (!canSwitchToRole(nextRole, hasAdminAccess)) {
      emitAudit({
        category: 'security',
        severity: 'warning',
        action: 'Tentative d’accès refusée',
        summary: `Bascule refusée vers le rôle « ${nextRole} » (droits insuffisants).`,
        targetType: 'role',
        targetLabel: nextRole,
        metadata: { currentRole: mode, requestedRole: nextRole },
      });
      pushToast('Accès réservé à l’administrateur vérifié.', 'error');
      closeAdDetail();
      setMode('visiteur');
      setAdminView(ROLE_DEFAULT_VIEW.visiteur);
      setMobileMenuOpen(false);
      return;
    }
    const approvedRole = resolveApprovedRoleForUser(
      db.roleRequests || [],
      db.clubRoleRequests || [],
      { userId: user?.uid, email: user?.email }
    );
    if (
      !canActivateRoleDirectly(nextRole, {
        isAdmin: hasAdminAccess,
        isPrimaryAdmin,
        approvedRole,
        cloudPreferredRole: userPreferredRole,
      })
    ) {
      closeAdDetail();
      setMobileMenuOpen(false);
      if (nextRole === 'club' && !isPrimaryAdmin) {
        const myEmail = (user?.email || '').trim().toLowerCase();
        const existingReq = (db.clubRoleRequests || []).find((r) =>
          matchesRoleRequestUser(r, { userId: user?.uid, email: myEmail })
        );
        if (!existingReq) {
          const nowIso = new Date().toISOString();
          const activeClub = activeOwnedClub;
          const syncedPreview = upsertSingleRoleRequest(
            db.roleRequests || [],
            db.clubRoleRequests || [],
            {
              userId: user?.uid,
              applicantName: user?.displayName || activeClub?.managerName || 'Demandeur Club',
              email: user?.email || 'club@pulseclub.dz',
              currentRole: mode,
              requestedRole: 'club',
              targetType: 'admin',
              targetName: `Administration (${PRIMARY_ADMIN_EMAIL})`,
              clubId: activeClub?.id,
              clubName: activeClub?.name || 'Nouveau Club',
              city: activeClub?.city,
              nowIso,
            }
          );
          const createdClubReq = syncedPreview.clubRoleRequests[0];
          updateDb((prev) => {
            const synced = upsertSingleRoleRequest(
              prev.roleRequests || [],
              prev.clubRoleRequests || [],
              {
                userId: user?.uid,
                applicantName: user?.displayName || activeClub?.managerName || 'Demandeur Club',
                email: user?.email || 'club@pulseclub.dz',
                currentRole: mode,
                requestedRole: 'club',
                targetType: 'admin',
                targetName: `Administration (${PRIMARY_ADMIN_EMAIL})`,
                clubId: activeClub?.id,
                clubName: activeClub?.name || 'Nouveau Club',
                city: activeClub?.city,
                nowIso,
              }
            );
            const alignedClubReqs =
              createdClubReq && synced.clubRoleRequests.length > 0
                ? [{ ...synced.clubRoleRequests[0], id: createdClubReq.id }, ...synced.clubRoleRequests.slice(1)]
                : synced.clubRoleRequests;
            return {
              ...prev,
              roleRequests: synced.roleRequests,
              clubRoleRequests: alignedClubReqs,
              notifications: [
                {
                  id: `nt-${Date.now()}`,
                  title: `Demande de rôle Club · ${activeClub?.name || 'Nouveau Club'}`,
                  message: `${synced.request.applicantName} (${synced.request.email}) demande un accès Club — validation requise par ${PRIMARY_ADMIN_EMAIL}.`,
                  category: 'info',
                  severity: 'warning',
                  createdAt: nowIso,
                  read: false,
                  targetRoles: ['admin'],
                  actionView: 'governance',
                },
                ...prev.notifications,
              ],
            };
          });
          if (createdClubReq && user?.emailVerified) {
            autoPushedClubReqIdsRef.current.add(createdClubReq.id);
            void saveClubRoleRequestToCloud(user, { ...createdClubReq, userId: user.uid })
              .then((savedId) => {
                autoPushedClubReqIdsRef.current.add(savedId);
                pushToast(
                  `Demande de club transmise à ${PRIMARY_ADMIN_EMAIL} pour vérification.`,
                  'success'
                );
              })
              .catch(() => {
                autoPushedClubReqIdsRef.current.delete(createdClubReq.id);
                pushToast(
                  `Envoi Cloud échoué vers ${PRIMARY_ADMIN_EMAIL}. Vérifiez votre connexion.`,
                  'error'
                );
              });
          } else if (user && !user.emailVerified) {
            pushToast(
              `Demande enregistrée localement : vérifiez votre e-mail pour la transmettre à ${PRIMARY_ADMIN_EMAIL}.`,
              'info'
            );
          } else {
            pushToast(
              `Validation requise par ${PRIMARY_ADMIN_EMAIL} avant d’activer l’espace Club.`,
              'info'
            );
          }
        } else {
          pushToast(
            user && !user.emailVerified
              ? `Vérifiez votre e-mail pour transmettre votre demande à ${PRIMARY_ADMIN_EMAIL}.`
              : `Validation requise par ${PRIMARY_ADMIN_EMAIL} avant d’activer l’espace Club.`,
            'info'
          );
        }
      } else {
        pushToast(
          'Une validation est requise avant d’activer ce rôle. Utilisez l’assistant de demande.',
          'info'
        );
        setRoleAssistantOpen(true);
      }
      return;
    }
    closeAdDetail();
    setMode(nextRole);
    const nextSettingsRole = nextRole === 'admin' ? 'visiteur' : nextRole;
    handleUpdateSettings(
      buildScopedSettingsPatch(db.settings, nextSettingsRole, { isAdmin: hasAdminAccess })
    );
    if (nextRole === 'client') {
      setClientView('home');
    } else {
      setAdminView(ROLE_DEFAULT_VIEW[nextRole]);
    }
    setMobileMenuOpen(false);
    if (isPrimaryAdmin && nextRole !== mode) {
      pushToast(`Aperçu immédiat : ${ROLE_LABELS[nextRole]} (sans validation).`, 'info');
    }
  };

  const organizedDrawerGroups = groupDrawerNavItems(activeNav);

  const renderFounderRolePreviewCard = (compact = false) => {
    if (!isPrimaryAdmin) return null;
    return (
      <div
        className={`rounded-2xl border border-amber-300/80 bg-amber-50/90 dark:border-amber-400/35 dark:bg-amber-950/35 ${
          compact ? 'p-2.5' : 'p-2.5'
        } space-y-2`}
      >
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-amber-950 dark:text-amber-200">
            <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-amber-700 dark:text-amber-300" />
            <span>Aperçu rôle (Fondateur)</span>
          </span>
          <button
            type="button"
            onClick={() => {
              closeAdDetail();
              setMode('admin');
              setAdminView('feature_visibility');
              setMobileMenuOpen(false);
            }}
            title="Ouvrir le panel Onglets & Features"
            className="inline-flex items-center gap-1 rounded-full bg-white/90 px-2 py-0.5 text-[10px] font-bold text-petrol-900 border border-amber-300/70 hover:bg-petrol-900 hover:text-white transition-colors cursor-pointer dark:bg-white/10 dark:text-amber-100 dark:border-amber-400/30"
          >
            <SlidersHorizontal className="h-2.5 w-2.5 shrink-0" />
            <span>Features</span>
          </button>
        </div>
        <div className="grid grid-cols-3 gap-1">
          {FOUNDER_PREVIEW_ROLES.map((entry) => {
            const active = mode === entry.role;
            return (
              <button
                key={entry.role}
                type="button"
                aria-pressed={active}
                onClick={() => handleRoleSwitch(entry.role)}
                className={`min-h-[28px] rounded-lg px-1.5 text-[10px] font-bold transition-colors cursor-pointer truncate ${
                  active
                    ? 'bg-petrol-950 text-apricot-300 shadow-xs'
                    : 'bg-white/85 text-petrol-900 border border-amber-200 hover:bg-petrol-800 hover:text-white dark:bg-white/8 dark:text-slate-100 dark:border-white/10'
                }`}
              >
                {entry.shortLabel}
              </button>
            );
          })}
        </div>
      </div>
    );
  };

  const renderDrawerNavGroups = (isMobile: boolean) => {
    const renderItem = (item: (typeof activeNav)[number]) => {
      const Icon = item.icon;
      const active = adminView === item.id;
      const fbNewCount =
        item.id === 'feedback'
          ? (db.feedbacks || []).filter((f) => f.status === 'nouveau').length
          : 0;
      const badgeCount =
        item.id === 'notifications'
          ? unreadCount
          : item.id === 'feedback'
          ? fbNewCount
          : pendingApprovals.byAdminView[item.id] || 0;
      const isUrgentGov =
        item.id === 'governance' && pendingApprovals.urgentCount > 0;
      const isVisibilityItem = item.id === 'feature_visibility';

      return (
        <button
          key={item.id}
          type="button"
          aria-current={active ? 'page' : undefined}
          onClick={() => {
            closeAdDetail();
            setAdminView(item.id);
            if (isMobile) setMobileMenuOpen(false);
            if (item.id === 'profile' && typeof window !== 'undefined') {
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }
          }}
          className={`relative w-full flex min-h-[40px] items-center justify-between gap-2 rounded-full px-3.5 py-2 text-[13px] font-semibold transition-colors cursor-pointer ${
            active
              ? 'text-white'
              : isVisibilityItem
              ? 'text-amber-950 bg-amber-50/70 hover:bg-amber-100/80 dark:text-amber-200 dark:bg-amber-500/12 dark:hover:bg-amber-500/20'
              : 'text-petrol-700/90 hover:bg-petrol-50 hover:text-petrol-950 dark:text-slate-300 dark:hover:bg-white/6 dark:hover:text-white'
          }`}
        >
          {active && !isMobile && (
            <motion.span
              layoutId="admin-sidebar-active"
              transition={{ duration: 0.22, ease: EASE_SMOOTH }}
              className="absolute inset-0 rounded-full bg-petrol-950 shadow-sm dark:bg-apricot-500/22"
            />
          )}
          {active && isMobile && (
            <span className="absolute inset-0 rounded-full bg-petrol-950 shadow-sm dark:bg-apricot-500/22" />
          )}
          <span className="relative z-10 flex items-center gap-2.5 truncate">
            <Icon
              className={`h-4 w-4 shrink-0 ${
                active
                  ? 'text-apricot-400'
                  : isVisibilityItem
                  ? 'text-amber-600 dark:text-amber-300'
                  : ''
              }`}
            />
            <span className="truncate">{item.label}</span>
          </span>
          {badgeCount > 0 && (
            <span
              className={`relative z-10 rounded-full px-2 py-0.5 font-mono text-[10px] tabular-nums font-bold shrink-0 ${
                active
                  ? 'bg-apricot-500 text-petrol-950'
                  : isUrgentGov
                  ? 'bg-rose-600 text-white'
                  : item.id === 'notifications' || item.id === 'feedback'
                  ? 'bg-apricot-100 text-petrol-900 dark:bg-apricot-500/25 dark:text-apricot-200'
                  : 'bg-rose-100 text-rose-800 dark:bg-rose-500/25 dark:text-rose-200'
              }`}
            >
              {badgeCount}
            </span>
          )}
        </button>
      );
    };

    return organizedDrawerGroups.map((g, idx) => {
      const hasActiveItem = g.items.some((it) => it.id === adminView);
      const isOpen = essentialNavOnly
        ? (openNavGroups[g.key] ?? (g.defaultOpen || hasActiveItem))
        : true;
      const groupBadge = g.items.reduce((sum, it) => {
        if (it.id === 'notifications') return sum + unreadCount;
        if (it.id === 'feedback') {
          return sum + (db.feedbacks || []).filter((f) => f.status === 'nouveau').length;
        }
        return sum + (pendingApprovals.byAdminView[it.id] || 0);
      }, 0);
      return (
        <div
          key={g.key}
          className={`space-y-1 ${idx > 0 ? 'pt-2 border-t border-petrol-900/6 dark:border-white/6' : ''}`}
        >
          <button
            type="button"
            onClick={() =>
              setOpenNavGroups((prev) => ({ ...prev, [g.key]: !isOpen }))
            }
            className="w-full flex items-center justify-between gap-2 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider text-petrol-500 hover:text-petrol-900 dark:text-slate-400 dark:hover:text-white cursor-pointer"
          >
            <span className="flex items-center gap-1.5 truncate">
              <span className="truncate">{g.label}</span>
              <span className="font-mono text-[10px] font-semibold text-petrol-400 dark:text-slate-500">
                {g.items.length}
              </span>
            </span>
            <span className="flex items-center gap-1.5 shrink-0">
              {!isOpen && groupBadge > 0 && (
                <span className="rounded-full bg-rose-100 px-1.5 py-0.5 font-mono text-[9px] font-bold text-rose-800 dark:bg-rose-500/25 dark:text-rose-200">
                  {groupBadge}
                </span>
              )}
              {essentialNavOnly && (
                <ChevronDown
                  className={`h-3 w-3 transition-transform ${isOpen ? 'rotate-180' : ''}`}
                />
              )}
            </span>
          </button>
          {isOpen && <div className="space-y-0.5">{g.items.map(renderItem)}</div>}
        </div>
      );
    });
  };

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

      <MotionConfig reducedMotion="user">
        <div className="min-h-dvh flex flex-col bg-[#F7F3EB] text-petrol-900 dark:bg-[#062328] dark:text-slate-100 transition-colors overflow-x-clip">
          <div className="relative flex-1 flex min-w-0">
            <GhibliBackdrop enabled darkMode={db.settings.darkMode} />

        {/* Desktop Sidebar for Admin / Club / Coach */}
        {mode !== 'client' && (
          <aside className="relative z-20 hidden lg:flex lg:w-64 lg:shrink-0 lg:flex-col border-e border-petrol-900/8 bg-white/95 backdrop-blur-md dark:border-white/8 dark:bg-[#1A1E36]/95 sticky top-0 h-dvh">
            <div className="flex items-center px-5 h-16 border-b border-petrol-900/8 dark:border-white/8 shrink-0">
              <PulseClubLogo className="h-[28px] w-auto" alt={db.settings.organizationName} />
            </div>

            <div className="px-3 pt-3 pb-1 space-y-2 shrink-0">
              <button
                type="button"
                role="switch"
                aria-checked={isPublicPreviewActive}
                onClick={handleTogglePublicPreview}
                className={`w-full flex items-center justify-between rounded-xl border px-3 py-2 text-xs font-bold transition-colors cursor-pointer ${
                  isPublicPreviewActive
                    ? 'border-emerald-500/50 bg-emerald-50 text-emerald-900 dark:border-emerald-400/40 dark:bg-emerald-500/15 dark:text-emerald-200'
                    : 'border-petrol-200/80 bg-white text-petrol-800 hover:bg-petrol-50 dark:border-white/10 dark:bg-white/5 dark:text-slate-200 dark:hover:bg-white/10'
                }`}
              >
                <span className="flex items-center gap-2 truncate">
                  <Eye className="h-4 w-4 shrink-0" />
                  <span className="truncate">Vue publique</span>
                </span>
                <span
                  aria-hidden="true"
                  className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full p-0.5 transition-colors ${
                    isPublicPreviewActive
                      ? 'bg-emerald-600 dark:bg-emerald-500'
                      : 'bg-slate-300 dark:bg-slate-600'
                  }`}
                >
                  <span
                    className={`h-4 w-4 rounded-full bg-white shadow-sm transition-transform ${
                      isPublicPreviewActive
                        ? isRtl
                          ? '-translate-x-4'
                          : 'translate-x-4'
                        : 'translate-x-0'
                    }`}
                  />
                </span>
              </button>
              {renderFounderRolePreviewCard()}
              <button
                type="button"
                onClick={() => {
                  setEssentialNavOnly((prev) => {
                    const next = !prev;
                    try {
                      window.localStorage.setItem('pulseclub_essential_nav_v1', next ? '1' : '0');
                    } catch {
                      // ignore
                    }
                    return next;
                  });
                }}
                className="w-full flex items-center justify-between rounded-xl border border-petrol-200/80 bg-petrol-50/70 px-3 py-1.5 text-[11px] font-bold text-petrol-800 hover:bg-petrol-100 dark:border-white/10 dark:bg-white/5 dark:text-slate-200 cursor-pointer"
              >
                <span>{essentialNavOnly ? 'Catégories : Compactes' : 'Catégories : Dépliées'}</span>
                <span className="text-[11px] text-apricot-600 dark:text-apricot-300">
                  {essentialNavOnly ? 'Plier' : 'Tout'}
                </span>
              </button>
            </div>

            <nav className="flex-1 overflow-y-auto px-3 py-2 space-y-2" aria-label="Navigation principale">
              {renderDrawerNavGroups(false)}
            </nav>

            <div className="p-4 border-t border-slate-100 dark:border-slate-800 space-y-2.5 shrink-0">
              <div className="flex items-center gap-3">
                {activeProfileIdentity.avatarUrl ? (
                  <SafeImage
                    src={activeProfileIdentity.avatarUrl}
                    alt={activeProfileIdentity.displayName}
                    className="h-9 w-9 rounded-full object-cover shrink-0 ring-2 ring-apricot-400/70 bg-white"
                  />
                ) : (
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-petrol-800 text-xs font-extrabold text-apricot-300 ring-2 ring-apricot-400/70">
                    {(activeProfileIdentity.displayName || 'U')[0].toUpperCase()}
                  </div>
                )}
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                    {activeProfileIdentity.displayName}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                    {activeProfileIdentity.subtitle}
                  </p>
                </div>
              </div>
              <LanguageSwitcher placement="top" />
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
                initial={{ x: isRtl ? '100%' : '-100%' }}
                animate={{ x: 0 }}
                exit={{ x: isRtl ? '100%' : '-100%' }}
                transition={{ duration: 0.25, ease: EASE_SMOOTH }}
                className={`relative z-10 w-72 max-w-[85vw] bg-white dark:bg-slate-900 h-full flex flex-col border-slate-200 dark:border-slate-800 ${
                  isRtl ? 'ms-auto border-s' : 'border-e'
                }`}
              >
                <div className="flex items-center justify-between px-5 h-16 border-b border-slate-100 dark:border-slate-800 shrink-0">
                  <PulseClubLogo className="h-[26px] w-auto" alt={db.settings.organizationName} />
                  <button
                    type="button"
                    onClick={() => setMobileMenuOpen(false)}
                    aria-label="Fermer le menu"
                    className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>
                <div className="px-3 pt-3 pb-1 shrink-0 space-y-2">
                  <button
                    type="button"
                    role="switch"
                    aria-checked={isPublicPreviewActive}
                    onClick={handleTogglePublicPreview}
                    className={`w-full flex min-h-[42px] items-center justify-between rounded-xl border px-3.5 text-xs font-bold transition-colors cursor-pointer ${
                      isPublicPreviewActive
                        ? 'border-emerald-500/50 bg-emerald-50 text-emerald-900 dark:border-emerald-400/40 dark:bg-emerald-500/15 dark:text-emerald-200'
                        : 'border-petrol-200/80 bg-white text-petrol-800 hover:bg-petrol-50 dark:border-white/10 dark:bg-white/5 dark:text-slate-200 dark:hover:bg-white/10'
                    }`}
                  >
                    <span className="flex items-center gap-2 truncate">
                      <Eye className="h-4 w-4 shrink-0" />
                      <span className="truncate">Vue publique</span>
                    </span>
                    <span
                      aria-hidden="true"
                      className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full p-0.5 transition-colors ${
                        isPublicPreviewActive
                          ? 'bg-emerald-600 dark:bg-emerald-500'
                          : 'bg-slate-300 dark:bg-slate-600'
                      }`}
                    >
                      <span
                        className={`h-4 w-4 rounded-full bg-white shadow-sm transition-transform ${
                          isPublicPreviewActive
                            ? isRtl
                              ? '-translate-x-4'
                              : 'translate-x-4'
                            : 'translate-x-0'
                        }`}
                      />
                    </span>
                  </button>
                  {renderFounderRolePreviewCard(true)}
                  <button
                    type="button"
                    onClick={() => {
                      setEssentialNavOnly((prev) => {
                        const next = !prev;
                        try {
                          window.localStorage.setItem('pulseclub_essential_nav_v1', next ? '1' : '0');
                        } catch {
                          // ignore
                        }
                        return next;
                      });
                    }}
                    className="w-full flex items-center justify-between rounded-xl border border-petrol-200/80 bg-petrol-50/70 px-3 py-1.5 text-[11px] font-bold text-petrol-800 hover:bg-petrol-100 dark:border-white/10 dark:bg-white/5 dark:text-slate-200 cursor-pointer"
                  >
                    <span>{essentialNavOnly ? 'Catégories : Compactes' : 'Catégories : Dépliées'}</span>
                    <span className="text-[11px] text-apricot-600 dark:text-apricot-300">
                      {essentialNavOnly ? 'Plier' : 'Tout'}
                    </span>
                  </button>
                </div>
                <nav className="flex-1 overflow-y-auto px-3 py-2 space-y-2" aria-label="Navigation mobile">
                  {renderDrawerNavGroups(true)}
                </nav>
                <div className="border-t border-slate-100 dark:border-slate-800 p-3 space-y-2.5 shrink-0 bg-slate-50/70 dark:bg-slate-900/80">
                  <LanguageSwitcher placement="top" />
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      setRoleAssistantOpen(true);
                    }}
                    className="w-full flex min-h-[42px] items-center justify-between gap-2 rounded-xl bg-petrol-800 px-3.5 text-xs font-bold text-white hover:bg-petrol-700 cursor-pointer"
                  >
                    <span className="truncate">Statut : {roleLabel}</span>
                    <span className="rounded-full bg-apricot-500 px-2 py-0.5 text-[10px] font-extrabold text-petrol-950 shrink-0">
                      Changer
                    </span>
                  </button>
                  {isAdmin && mode !== 'admin' && (
                    <button
                      type="button"
                      onClick={() => {
                        handleRoleSwitch('admin');
                        setMobileMenuOpen(false);
                      }}
                      className="w-full flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 text-xs font-bold text-amber-900 dark:border-amber-500/40 dark:bg-amber-950/40 dark:text-amber-200 cursor-pointer"
                    >
                      <LayoutDashboard className="h-3.5 w-3.5 shrink-0" />
                      <span>Retour tableau de bord</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      setSyncModalOpen(true);
                    }}
                    className="w-full flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 cursor-pointer"
                  >
                    {isOnline ? <Wifi className="h-3.5 w-3.5 text-emerald-600" /> : <WifiOff className="h-3.5 w-3.5 text-amber-600" />}
                    <span>{isOnline ? 'En ligne' : 'Hors-ligne'}</span>
                  </button>
                </div>
              </motion.aside>
            </div>
          )}
        </AnimatePresence>

        {/* Main Column */}
        <div className="relative z-10 flex-1 flex flex-col min-w-0">
          {/* Clean Top Bar (Single Row, uncluttered on mobile) */}
          <header className="sticky top-0 z-30 h-14 sm:h-16 border-b border-petrol-900/8 bg-white/92 backdrop-blur-xl dark:border-white/10 dark:bg-[#1A1E36]/92 px-2.5 sm:px-6 flex items-center justify-between gap-2 sm:gap-3 min-w-0 max-w-full">
            <div className="flex items-center gap-1.5 sm:gap-3 min-w-0 flex-1">
              {mode !== 'client' && (
                <button
                  type="button"
                  onClick={() => {
                    setMobileHeaderMenuOpen(false);
                    setMobileMenuOpen(true);
                  }}
                  aria-label="Ouvrir le menu"
                  className="lg:hidden flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-xl text-petrol-800 hover:bg-petrol-50 dark:text-slate-200 dark:hover:bg-white/10 shrink-0 cursor-pointer"
                >
                  <Menu className="h-5 w-5" />
                </button>
              )}
              {mode === 'client' ? (
                <div className="flex items-center min-w-0">
                  <PulseClubLogo className="h-[20px] min-[390px]:h-[22px] sm:h-[26px] lg:h-[28px] w-auto max-w-full" alt={db.settings.organizationName} />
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
                onClick={() => setCommandPaletteOpen(true)}
                aria-label="Recherche rapide (Ctrl+K)"
                title="Recherche rapide (Ctrl+K)"
                className="hidden sm:flex h-9 w-9 xl:w-auto xl:px-2.5 items-center justify-center gap-1.5 rounded-xl border border-petrol-200 text-xs font-bold text-petrol-800 hover:bg-petrol-50 dark:border-white/15 dark:text-slate-200 dark:hover:bg-white/10 transition-colors cursor-pointer shrink-0"
              >
                <Search className="h-3.5 w-3.5 shrink-0" />
                <span className="hidden xl:inline text-[11px] opacity-65 font-mono">Ctrl+K</span>
              </button>

              {user && (
                <button
                  type="button"
                  onClick={() => setAppearanceModalOpen(true)}
                  aria-label="Apparence des cards & profils"
                  title="Apparence des cards & profils"
                  className="flex h-9 w-9 xl:w-auto xl:px-2.5 items-center justify-center gap-1.5 rounded-xl border border-petrol-200 bg-apricot-50/70 text-xs font-bold text-petrol-900 hover:border-apricot-500 dark:border-[#E6D5B7]/18 dark:bg-white/8 dark:text-[#E6D5B7] transition-colors cursor-pointer shrink-0"
                >
                  <Palette className="h-3.5 w-3.5 shrink-0 text-apricot-500" />
                  <span className="hidden xl:inline text-[11px] font-bold">Apparence</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  closeAdDetail();
                  if (mode === 'client') {
                    setClientView('public_preview');
                  } else {
                    setAdminView('public_preview');
                  }
                }}
                aria-label="Comme le public me voit"
                title="Comme le public me voit"
                className="hidden md:flex h-9 w-9 xl:w-auto xl:px-2.5 items-center justify-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-900 hover:bg-emerald-100 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-200 transition-colors cursor-pointer shrink-0"
              >
                <Eye className="h-4 w-4 shrink-0" />
                <span className="hidden xl:inline text-[11px] font-bold">Vue publique</span>
              </button>

              <div className="hidden md:block shrink-0">
                <LanguageSwitcher compact />
              </div>

              {isHome && (mode === 'admin' || mode === 'club' || mode === 'client') && (
                <button
                  type="button"
                  onClick={() => setFullscreenQrOpen(true)}
                  aria-label="Afficher le Pass QR plein écran"
                  title="Pass QR tourniquet plein écran"
                  className="hidden sm:flex h-9 w-9 xl:w-auto xl:px-2.5 items-center justify-center gap-1.5 rounded-xl border border-petrol-200 bg-petrol-50/70 text-petrol-900 hover:border-apricot-500 dark:border-white/15 dark:bg-white/5 dark:text-apricot-300 transition-colors cursor-pointer shrink-0"
                >
                  <QrCode className="h-4 w-4 shrink-0" />
                  <span className="hidden xl:inline text-[11px] font-bold">Pass</span>
                </button>
              )}

              <PendingRequestsHeaderBell
                summary={pendingApprovals}
                unreadNotificationsCount={unreadCount}
                onSelectItem={handleSelectPendingApproval}
                onOpenNotifications={() => {
                  setMobileHeaderMenuOpen(false);
                  closeAdDetail();
                  if (mode === 'client') {
                    setClientView('notifications');
                  } else {
                    setAdminView('notifications');
                  }
                }}
              />

              <button
                type="button"
                onClick={() => setSyncModalOpen(true)}
                aria-label={
                  isOnline
                    ? (db.syncQueue?.length || 0) > 0
                      ? `En ligne — ${db.syncQueue?.length} action(s) en attente`
                      : 'En ligne — file de synchronisation'
                    : 'Hors-ligne — actions mises en file d’attente'
                }
                title={
                  isOnline
                    ? (db.syncQueue?.length || 0) > 0
                      ? `En ligne — ${db.syncQueue?.length} en attente`
                      : 'En ligne'
                    : 'Hors-ligne'
                }
                className="hidden lg:flex h-9 w-9 items-center justify-center rounded-xl hover:bg-petrol-50 dark:hover:bg-white/10 transition-colors cursor-pointer shrink-0"
              >
                <span
                  className={`h-2.5 w-2.5 rounded-full ${
                    !isOnline
                      ? 'bg-amber-500'
                      : (db.syncQueue?.length || 0) > 0
                      ? 'bg-sky-500 animate-pulse'
                      : 'bg-emerald-500'
                  }`}
                />
              </button>

              <button
                type="button"
                onClick={() => setPrivacyModalOpen(true)}
                aria-label="Clauses de confidentialité"
                title="Confidentialité & Loi 18-07"
                className="hidden lg:flex h-9 w-9 items-center justify-center rounded-xl border border-petrol-200 text-petrol-800 hover:bg-petrol-50 dark:border-white/15 dark:text-slate-200 dark:hover:bg-white/10 transition-colors cursor-pointer shrink-0"
              >
                <Lock className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={() => {
                  setMobileHeaderMenuOpen(false);
                  setAccountModalOpen(true);
                }}
                aria-label={user ? 'Compte Cloud connecté' : 'Connexion Google / Cloud'}
                title={user ? `Connecté : ${user.email || user.displayName}` : 'Synchronisation Cloud'}
                className={`flex h-9 w-9 xl:w-auto xl:px-2.5 items-center justify-center gap-1.5 rounded-xl border text-xs font-bold transition-colors cursor-pointer shrink-0 ${
                  user
                    ? 'border-emerald-300 bg-emerald-50 text-emerald-900 dark:border-emerald-500/40 dark:bg-emerald-950/40 dark:text-emerald-200'
                    : 'border-petrol-200 text-petrol-800 hover:bg-petrol-50 dark:border-white/15 dark:text-slate-200 dark:hover:bg-white/10'
                }`}
              >
                {user?.photoURL ? (
                  <img referrerPolicy="no-referrer" src={user.photoURL} alt="" className="h-5 w-5 rounded-full object-cover" />
                ) : (
                  <Cloud className="h-4 w-4 shrink-0" />
                )}
                <span className="hidden xl:inline max-w-[90px] truncate">
                  {user ? (user.displayName?.split(' ')[0] || 'Cloud') : 'Cloud'}
                </span>
              </button>

              {isAdmin && mode !== 'admin' && (
                <button
                  type="button"
                  onClick={() => handleRoleSwitch('admin')}
                  title="Revenir au tableau de bord principal"
                  aria-label="Revenir au tableau de bord principal"
                  className="hidden md:flex h-9 w-9 xl:w-auto xl:px-2.5 items-center justify-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 text-[11px] font-bold text-amber-900 hover:bg-amber-100 dark:border-amber-500/40 dark:bg-amber-950/40 dark:text-amber-200 transition-colors cursor-pointer shrink-0"
                >
                  <LayoutDashboard className="h-3.5 w-3.5 shrink-0" />
                  <span className="hidden xl:inline">Tableau de bord</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setRoleAssistantOpen(true)}
                aria-label="Assistant de statut et changement de rôle"
                className="hidden md:inline-flex h-9 items-center gap-1.5 rounded-xl bg-petrol-800 px-3 text-[11px] sm:text-xs font-bold text-white hover:bg-petrol-700 transition-colors cursor-pointer shrink-0"
              >
                <UserCog className="h-3.5 w-3.5 text-apricot-400 shrink-0" />
                <span className="max-w-[96px] xl:max-w-[130px] truncate">{roleLabel}</span>
              </button>

              {/* Mobile / Narrow-Tablet Overflow Actions Menu */}
              <div ref={mobileHeaderMenuRef} className="relative md:hidden shrink-0">
                <button
                  type="button"
                  onClick={() => setMobileHeaderMenuOpen((prev) => !prev)}
                  aria-label="Plus d'actions"
                  aria-expanded={mobileHeaderMenuOpen}
                  aria-haspopup="menu"
                  title="Plus d'actions"
                  className={`flex h-9 w-9 items-center justify-center rounded-xl border transition-colors cursor-pointer ${
                    mobileHeaderMenuOpen
                      ? 'border-petrol-800 bg-petrol-800 text-white dark:border-apricot-500 dark:bg-apricot-500 dark:text-petrol-950'
                      : 'border-petrol-200 bg-white text-petrol-800 hover:bg-petrol-50 dark:border-white/15 dark:bg-white/5 dark:text-slate-200 dark:hover:bg-white/10'
                  }`}
                >
                  {mobileHeaderMenuOpen ? <X className="h-4 w-4" /> : <MoreVertical className="h-4 w-4" />}
                </button>

                <AnimatePresence>
                  {mobileHeaderMenuOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: 6, scale: 0.98 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 4, scale: 0.98 }}
                      transition={{ duration: 0.14, ease: EASE_SMOOTH }}
                      role="menu"
                      aria-label="Actions rapides"
                      className="fixed inset-x-3 top-[60px] sm:top-[68px] z-50 rounded-2xl border border-petrol-900/12 bg-white p-3 shadow-2xl dark:border-white/12 dark:bg-[#1A1E36] space-y-2.5 max-w-[380px] ms-auto"
                    >
                      <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-2.5 dark:border-white/10">
                        <div className="min-w-0">
                          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                            Actions rapides
                          </p>
                          <p className="text-xs font-bold text-petrol-950 dark:text-white truncate">
                            {roleLabel}
                          </p>
                        </div>
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold shrink-0 ${
                            !isOnline
                              ? 'bg-amber-100 text-amber-900 dark:bg-amber-500/20 dark:text-amber-200'
                              : (db.syncQueue?.length || 0) > 0
                              ? 'bg-sky-100 text-sky-900 dark:bg-sky-500/20 dark:text-sky-200'
                              : 'bg-emerald-100 text-emerald-900 dark:bg-emerald-500/20 dark:text-emerald-200'
                          }`}
                        >
                          <span
                            className={`h-2 w-2 rounded-full ${
                              !isOnline
                                ? 'bg-amber-500'
                                : (db.syncQueue?.length || 0) > 0
                                ? 'bg-sky-500 animate-pulse'
                                : 'bg-emerald-500'
                            }`}
                          />
                          {!isOnline
                            ? 'Hors-ligne'
                            : (db.syncQueue?.length || 0) > 0
                            ? `${db.syncQueue?.length} en att.`
                            : 'En ligne'}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setMobileHeaderMenuOpen(false);
                            setCommandPaletteOpen(true);
                          }}
                          className="flex min-h-[42px] items-center gap-2 rounded-xl border border-petrol-200 bg-petrol-50/50 px-3 text-xs font-bold text-petrol-900 hover:bg-petrol-100 dark:border-white/12 dark:bg-white/5 dark:text-slate-100 dark:hover:bg-white/10 cursor-pointer"
                        >
                          <Search className="h-4 w-4 shrink-0 text-petrol-700 dark:text-apricot-300" />
                          <span className="truncate">Recherche</span>
                        </button>

                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setMobileHeaderMenuOpen(false);
                            closeAdDetail();
                            if (mode === 'client') {
                              setClientView('public_preview');
                            } else {
                              setAdminView('public_preview');
                            }
                          }}
                          className="flex min-h-[42px] items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 text-xs font-bold text-emerald-900 hover:bg-emerald-100 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-200 cursor-pointer"
                        >
                          <Eye className="h-4 w-4 shrink-0" />
                          <span className="truncate">Vue publique</span>
                        </button>

                        {isHome && (mode === 'admin' || mode === 'club' || mode === 'client') && (
                          <button
                            type="button"
                            role="menuitem"
                            onClick={() => {
                              setMobileHeaderMenuOpen(false);
                              setFullscreenQrOpen(true);
                            }}
                            className="flex min-h-[42px] items-center gap-2 rounded-xl border border-petrol-200 bg-petrol-50/70 px-3 text-xs font-bold text-petrol-900 hover:border-apricot-500 dark:border-white/12 dark:bg-white/5 dark:text-apricot-300 cursor-pointer"
                          >
                            <QrCode className="h-4 w-4 shrink-0" />
                            <span className="truncate">Pass QR</span>
                          </button>
                        )}

                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setMobileHeaderMenuOpen(false);
                            setSyncModalOpen(true);
                          }}
                          className="flex min-h-[42px] items-center gap-2 rounded-xl border border-petrol-200 bg-white px-3 text-xs font-bold text-petrol-900 hover:bg-petrol-50 dark:border-white/12 dark:bg-white/5 dark:text-slate-100 dark:hover:bg-white/10 cursor-pointer"
                        >
                          {isOnline ? (
                            <Wifi className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                          ) : (
                            <WifiOff className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                          )}
                          <span className="truncate">Synchronisation</span>
                        </button>

                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setMobileHeaderMenuOpen(false);
                            setPrivacyModalOpen(true);
                          }}
                          className="flex min-h-[42px] items-center gap-2 rounded-xl border border-petrol-200 bg-white px-3 text-xs font-bold text-petrol-900 hover:bg-petrol-50 dark:border-white/12 dark:bg-white/5 dark:text-slate-100 dark:hover:bg-white/10 cursor-pointer"
                        >
                          <Lock className="h-4 w-4 shrink-0" />
                          <span className="truncate">Confidentialité</span>
                        </button>

                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setMobileHeaderMenuOpen(false);
                            setRoleAssistantOpen(true);
                          }}
                          className="flex min-h-[42px] items-center gap-2 rounded-xl bg-petrol-800 px-3 text-xs font-bold text-white hover:bg-petrol-700 cursor-pointer"
                        >
                          <UserCog className="h-4 w-4 shrink-0 text-apricot-400" />
                          <span className="truncate">Rôle</span>
                        </button>
                      </div>

                      {isAdmin && mode !== 'admin' && (
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setMobileHeaderMenuOpen(false);
                            handleRoleSwitch('admin');
                          }}
                          className="w-full flex min-h-[40px] items-center justify-center gap-2 rounded-xl border border-amber-300 bg-amber-50 px-3 text-xs font-bold text-amber-900 hover:bg-amber-100 dark:border-amber-500/40 dark:bg-amber-950/40 dark:text-amber-200 cursor-pointer"
                        >
                          <LayoutDashboard className="h-4 w-4 shrink-0" />
                          <span>Revenir au tableau de bord</span>
                        </button>
                      )}

                      <div
                        role="group"
                        aria-label="Langue"
                        data-no-translate="true"
                        className="grid grid-cols-5 gap-1 rounded-xl bg-petrol-50 p-1 dark:bg-white/10"
                      >
                        {LOCALES.map((loc) => {
                          const active = locale === loc.code;
                          return (
                            <button
                              key={loc.code}
                              type="button"
                              onClick={() => {
                                setLocale(loc.code);
                                setMobileHeaderMenuOpen(false);
                              }}
                              className={`min-h-[34px] rounded-lg text-[11px] font-extrabold transition-colors cursor-pointer ${
                                active
                                  ? 'bg-petrol-900 text-white dark:bg-apricot-500 dark:text-petrol-950'
                                  : 'text-petrol-800 hover:bg-white dark:text-slate-200 dark:hover:bg-white/10'
                              }`}
                            >
                              {loc.shortLabel}
                            </button>
                          );
                        })}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </header>

          {/* Main Content Viewport */}
          <main className="flex-1 w-full max-w-[1440px] mx-auto px-3.5 sm:px-6 lg:px-8 pt-4 sm:pt-6 pb-[calc(8rem+env(safe-area-inset-bottom))] md:pb-12 min-w-0 overflow-x-clip">
            {isHome && (
              <div className="mb-4 sm:mb-5">
                <CoCreationBanner onOpen={openCoCreationPage} />
              </div>
            )}
            {mode === 'visiteur' && (() => {
              const normalizedEmail = (user?.email || '').trim().toLowerCase();
              const pendingCount = (db.roleRequests || []).filter((r) => {
                if (r.status !== 'en_attente') return false;
                if (r.requestedRole === 'visiteur' || r.requestedRole === 'admin') return false;
                if (user?.uid && r.userId === user.uid) return true;
                return Boolean(normalizedEmail && r.email.trim().toLowerCase() === normalizedEmail);
              }).length;
              return (
                <div className="mb-4 rounded-2xl border border-petrol-200/80 bg-white/90 px-4 py-3 text-xs sm:text-sm text-petrol-900 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3 dark:border-white/10 dark:bg-slate-900/80 dark:text-slate-100">
                  <div className="space-y-0.5 min-w-0">
                    <p className="font-display font-bold flex flex-wrap items-center gap-2">
                      <span>Statut actuel : Visiteur</span>
                      {pendingCount > 0 && (
                        <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-900 dark:bg-amber-500/20 dark:text-amber-200">
                          {pendingCount} demande{pendingCount > 1 ? 's' : ''} en attente
                        </span>
                      )}
                    </p>
                    <p className="text-xs text-slate-600 dark:text-slate-300">
                      En tant que visiteur, vous pouvez consulter les informations publiques, voter (si un vote est ouvert) et envoyer un feedback. Vous pouvez demander un autre rôle à tout moment.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setAdminView('feedback')}
                      className="min-h-[38px] inline-flex items-center justify-center gap-1.5 rounded-full border border-petrol-200 bg-petrol-50 px-3.5 text-xs font-bold text-petrol-900 hover:bg-petrol-100 dark:border-white/15 dark:bg-white/10 dark:text-white cursor-pointer"
                    >
                      <MessageSquarePlus className="h-3.5 w-3.5 shrink-0 text-apricot-600" />
                      <span>Votes &amp; Feedbacks</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setMembershipModalOpen(true)}
                      className="min-h-[38px] inline-flex items-center justify-center gap-1.5 rounded-full border border-apricot-300 bg-apricot-50 px-3.5 text-xs font-bold text-petrol-950 hover:bg-apricot-100 dark:border-apricot-500/40 dark:bg-apricot-500/15 dark:text-apricot-200 cursor-pointer"
                    >
                      <Sparkles className="h-3.5 w-3.5 shrink-0 text-apricot-600" />
                      <span>Adhésion &amp; Coach</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setRoleAssistantOpen(true)}
                      className="btn-amber min-h-[38px] inline-flex items-center justify-center gap-1.5 rounded-full bg-apricot-500 px-4 text-xs font-bold text-petrol-950 hover:bg-apricot-400 cursor-pointer"
                    >
                      <UserCog className="h-3.5 w-3.5 shrink-0" />
                      <span>Demander un rôle</span>
                    </button>
                  </div>
                </div>
              );
            })()}
            {(mode === 'club' || mode === 'coach') && (() => {
              const threshold = db.settings.monthlyWarningDaysThreshold || MONTHLY_UPDATE_INTERVAL_DAYS;
              const targetClub = mode === 'club'
                ? ownedClubsForSession.find((c) => c.id === safeManagedClubId) || ownedClubsForSession[0]
                : undefined;
              const targetCoach = mode === 'coach' ? activeOwnedCoach : undefined;
              const lastData = mode === 'club' ? targetClub?.lastUpdatedAt : targetCoach?.lastUpdatedAt;
              const lastSched = mode === 'club'
                ? targetClub?.scheduleUpdatedAt || targetClub?.lastUpdatedAt
                : targetCoach?.scheduleUpdatedAt || targetCoach?.lastUpdatedAt;
              const lastWarn = mode === 'club' ? targetClub?.lastWarningAt : targetCoach?.lastWarningAt;
              const dataMeta = getFreshnessMeta(lastData, threshold);
              const schedMeta = getFreshnessMeta(lastSched, threshold);
              const needsUpdate =
                dataMeta.level === 'overdue' ||
                dataMeta.level === 'never' ||
                schedMeta.level === 'overdue' ||
                schedMeta.level === 'never' ||
                Boolean(lastWarn);
              const isClubPending =
                mode === 'club' &&
                (targetClub?.moderationStatus === 'en_attente' ||
                  (db.clubRoleRequests || []).some(
                    (r) => r.status === 'en_attente' && (user?.uid ? r.userId === user.uid : false)
                  ));
              if (!isHome || (!needsUpdate && !isClubPending)) return null;
              return (
                <div className="mb-4 rounded-2xl border border-amber-300 bg-amber-50/95 px-4 py-3 text-xs sm:text-sm text-amber-950 flex flex-col sm:flex-row sm:items-center justify-between gap-3 dark:border-amber-500/40 dark:bg-amber-950/35 dark:text-amber-100">
                  <div className="space-y-1 min-w-0">
                    {isClubPending && (
                      <p className="font-bold">
                        Validation publique en attente : votre rôle Club / établissement doit être validé par <span className="font-mono">{PRIMARY_ADMIN_EMAIL}</span> avant d’être visible publiquement.
                      </p>
                    )}
                    {needsUpdate && (
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold">
                          Mise à jour mensuelle recommandée ({mode === 'club' ? 'Club' : 'Coach'}) :
                        </span>
                        <FreshnessBadge label="Données" dateIso={lastData} thresholdDays={threshold} />
                        <FreshnessBadge label="Planning" dateIso={lastSched} thresholdDays={threshold} />
                      </div>
                    )}
                  </div>
                  {(targetClub || targetCoach) && (
                    <button
                      type="button"
                      onClick={() =>
                        handleConfirmFreshUpdate(
                          mode === 'club' ? 'club' : 'coach',
                          (mode === 'club' ? targetClub?.id : targetCoach?.id) || ''
                        )
                      }
                      className="shrink-0 min-h-[36px] rounded-full bg-amber-600 px-4 text-xs font-bold text-white hover:bg-amber-700 cursor-pointer"
                    >
                      Confirmer à jour
                    </button>
                  )}
                </div>
              );
            })()}
            {mode !== 'client' &&
              adminView === ROLE_DEFAULT_VIEW[mode] &&
              pendingApprovals.totalCount > 0 && (
                <div className="mb-5">
                  <PendingRequestsHomeBanner
                    summary={pendingApprovals}
                    roleLabel={
                      mode === 'admin' && isPrimaryAdmin
                        ? 'Fondateur'
                        : roleLabel
                    }
                    onSelectItem={handleSelectPendingApproval}
                  />
                </div>
              )}
            {isHome && (
              <IntuitiveAssistantBar
                db={viewDb}
                role={mode}
                activeMember={activeClientMember}
                onNavigateAdmin={(v) => {
                  closeAdDetail();
                  setAdminView(v);
                }}
                onNavigateClient={(v) => {
                  closeAdDetail();
                  setClientView(v);
                }}
                onOpenFullscreenQr={() => setFullscreenQrOpen(true)}
                onOpenCommandPalette={() => setCommandPaletteOpen(true)}
                onQuickRenewMember={handleQuickRenewMember}
                onToast={pushToast}
              />
            )}
            <AnimatePresence mode="wait">
              {selectedAdId && db.ads?.find((a) => a.id === selectedAdId) ? (
                <AdDetailPage
                  key={`ad-detail-${selectedAdId}`}
                  ad={db.ads.find((a) => a.id === selectedAdId)!}
                  db={viewDb}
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
                  {adminView === 'organizer' && (mode === 'admin' || mode === 'club' || mode === 'coach') && (
                    <ScheduleOrganizerPanel
                      db={viewDb}
                      scopeRole={mode}
                      scopedClubId={
                        mode === 'club'
                          ? safeManagedClubId
                          : db.settings.activeClubManagerId || db.clubs[0]?.id
                      }
                      allowedClubIds={
                        mode === 'club' ? ownedClubsForSession.map((c) => c.id) : undefined
                      }
                      scopedCoachId={
                        mode === 'coach'
                          ? safeActiveCoachId
                          : db.settings.activeCoachId || db.coaches?.[0]?.id
                      }
                      allowedCoachIds={
                        mode === 'coach' ? ownedCoachesForSession.map((c) => c.id) : undefined
                      }
                      onChangeScopedClub={(clubId) => {
                        if (mode === 'club' && !ownedClubsForSession.some((c) => c.id === clubId)) {
                          pushToast('Vous ne pouvez piloter que votre propre club.', 'error');
                          return;
                        }
                        handleUpdateSettings(
                          buildScopedSettingsPatch(db.settings, mode, {
                            isAdmin,
                            clubId,
                          })
                        );
                      }}
                      onChangeScopedCoach={(coachId) => {
                        if (mode === 'coach' && !ownedCoachesForSession.some((c) => c.id === coachId)) {
                          pushToast('Vous ne pouvez piloter que votre propre profil coach.', 'error');
                          return;
                        }
                        handleUpdateSettings(
                          buildScopedSettingsPatch(db.settings, mode, {
                            isAdmin,
                            coachId,
                          })
                        );
                      }}
                      onSaveEvent={handleSaveEvent}
                      onSwapEvents={handleSwapEvents}
                      onDeleteEvent={handleDeleteEvent}
                      onCreateCoach={(coachName, targetClubId) => {
                        const clean = coachName.trim();
                        if (!clean) return;
                        const resolvedClubId =
                          mode === 'club' ? targetClubId || safeManagedClubId : targetClubId;
                        if (mode === 'club' && !assertClubActionAllowed(resolvedClubId).ok) return;
                        updateDb((prev) => {
                          const list = prev.coaches || [];
                          if (list.some((c) => c.name.toLowerCase() === clean.toLowerCase())) {
                            return prev;
                          }
                          const nextCoach: CoachProfile = {
                            id: `coach-${Date.now()}`,
                            name: clean,
                            email: '',
                            phone: '',
                            primaryClubId: resolvedClubId || '',
                            clubIds: resolvedClubId ? [resolvedClubId] : [],
                            affiliationType: resolvedClubId ? 'club' : 'independant',
                            specialties: [],
                            bio: '',
                            weeklyHoursTarget: 16,
                            worksOnHolidays: false,
                            status: 'valide',
                            isPublic: true,
                          };
                          return { ...prev, coaches: [...list, nextCoach] };
                        });
                        pushToast(`Coach « ${clean} » ajouté et disponible pour tous.`);
                      }}
                      onCreateRoom={(targetClubId, roomName) => {
                        const clean = roomName.trim();
                        if (!clean || !targetClubId) return;
                        if (mode === 'club' && !assertClubActionAllowed(targetClubId).ok) return;
                        updateDb((prev) => {
                          const cur = prev.settings.customRoomsByClub?.[targetClubId] || [];
                          if (cur.some((r) => r.toLowerCase() === clean.toLowerCase())) return prev;
                          return {
                            ...prev,
                            settings: {
                              ...prev.settings,
                              customRoomsByClub: {
                                ...(prev.settings.customRoomsByClub || {}),
                                [targetClubId]: [...cur, clean],
                              },
                            },
                          };
                        });
                        pushToast(`Salle « ${clean} » créée et disponible.`);
                      }}
                      onCreateDiscipline={(discLabel) => {
                        const clean = discLabel.trim();
                        if (!clean) return;
                        updateDb((prev) => {
                          const cur = prev.settings.customDisciplines || [];
                          if (cur.some((d) => d.toLowerCase() === clean.toLowerCase())) return prev;
                          return {
                            ...prev,
                            settings: {
                              ...prev.settings,
                              customDisciplines: [...cur, clean],
                            },
                          };
                        });
                        pushToast(`Discipline « ${clean} » ajoutée au catalogue.`);
                      }}
                      onCreateSessionKind={(kindLabel) => {
                        const clean = kindLabel.trim();
                        if (!clean) return;
                        updateDb((prev) => {
                          const cur = prev.settings.customSessionKinds || [];
                          if (cur.some((k) => k.toLowerCase() === clean.toLowerCase())) return prev;
                          return {
                            ...prev,
                            settings: {
                              ...prev.settings,
                              customSessionKinds: [...cur, clean],
                            },
                          };
                        });
                        pushToast(`Type « ${clean} » créé et réutilisable.`);
                      }}
                      onClickAd={handleClickAd}
                      onOpenAdDetail={openAdDetail}
                      onOpenAdsSpace={() => setAdminView('ads')}
                    />
                  )}
                  {adminView === 'dashboard' && mode === 'admin' && isAdmin && (
                    <DashboardView
                      db={viewDb}
                      selectedClubId={selectedClubId}
                      onSelectClub={setSelectedClubId}
                      onNavigate={setAdminView}
                      onOpenNewMember={() => {
                        setAdminView('members');
                        setShowNewMemberModal(true);
                      }}
                      onChangeSeasonTheme={handleChangeSeasonTheme}
                      onClickAd={handleClickAd}
                      notifications={visibleNotifications}
                      onOpenAdDetail={openAdDetail}
                    />
                  )}
                  {adminView === 'founder_data' && mode === 'admin' && isPrimaryAdmin && (
                    <FounderDataManagerView
                      auditLogs={db.auditLogs || []}
                      clubs={viewDb.clubs}
                      isPrimaryAdmin={isPrimaryAdmin}
                      onLogAuditEvent={emitAudit}
                      onDataWiped={(options) => {
                        if (options?.resetLocal) {
                          void clearLocalDatabase(db.settings).then((empty) => {
                            setDb(empty);
                            pushToast('Collections Cloud et cache local réinitialisés.', 'info');
                          });
                        }
                      }}
                    />
                  )}
                  {adminView === 'feature_visibility' && mode === 'admin' && isPrimaryAdmin && (
                    <div className="space-y-4">
                      <FounderFeatureVisibilityPanel
                        config={db.settings.featureVisibility}
                        actorEmail={user?.email}
                        onSaveConfig={handleSaveFeatureVisibility}
                      />
                    </div>
                  )}
                  {adminView === 'governance' && mode === 'admin' && isAdmin && (
                    <GovernanceView
                      db={viewDb}
                      isPrimaryAdmin={isPrimaryAdmin}
                      actorEmail={user?.email}
                      initialTab={governanceInitialTab}
                      onConsumeInitialTab={() => setGovernanceInitialTab(null)}
                      actions={{
                        onModerateClub: handleModerateClub,
                        onEditClub: handleUpdateClub,
                        onDeleteClub: handleDeleteClub,
                        onModerateClubRole: handleModerateClubRole,
                        onDeleteClubRole: handleDeleteClubRole,
                        onModerateRoleRequest: handleReviewRoleRequest,
                        onDeleteRoleRequest: handleDeleteRoleRequest,
                        onModerateAd: handleModerateAd,
                        onEditAd: (adId, patch) =>
                          updateDb((prev) => ({
                            ...prev,
                            ads: (prev.ads || []).map((a) =>
                              a.id === adId ? { ...a, ...patch, updatedAt: new Date().toISOString() } : a
                            ),
                          })),
                        onDeleteAd: handleDeleteAd,
                        onModerateCoach: handleModerateCoach,
                        onEditCoach: handleEditCoach,
                        onDeleteCoach: handleDeleteCoach,
                        onModerateMember: handleModerateMember,
                        onEditMember: handleEditMember,
                        onDeleteMember: handleDeleteMember,
                        onModerateEvent: handleModerateEvent,
                        onEditEvent: handleEditEventPatch,
                        onDeleteEvent: handleDeleteEvent,
                        onModerateTournament: handleModerateTournament,
                        onEditTournament: handleEditTournamentPatch,
                        onDeleteTournament: handleDeleteTournament,
                        onModerateGroup: handleModerateGroup,
                        onEditGroup: handleEditGroupPatch,
                        onDeleteGroup: handleDeleteGroup,
                        onModerateCatalog: handleModerateCatalog,
                        onEditCatalog: handleEditCatalogPatch,
                        onDeleteCatalog: handleDeleteCatalogItem,
                        onSendMonthlyWarning: handleSendMonthlyWarning,
                        onUpdateThresholdDays: (days) =>
                          handleUpdateSettings({ monthlyWarningDaysThreshold: days }),
                        onSaveFeatureVisibility: handleSaveFeatureVisibility,
                      }}
                    />
                  )}
                  {adminView === 'enrollments' && (mode === 'admin' || mode === 'club') && (
                    <EnrollmentView
                      db={viewDb}
                      role={mode}
                      activeClubId={mode === 'club' ? safeManagedClubId : undefined}
                      userEmail={user?.email}
                      reviewerName={
                        mode === 'club'
                          ? ownedClubsForSession.find((c) => c.id === safeManagedClubId)?.managerName || 'Direction Club'
                          : user?.displayName || user?.email || 'Administration'
                      }
                      onSubmitEnrollment={handleSubmitEnrollment}
                      onReviewEnrollment={handleReviewEnrollment}
                      onClubReviewMembershipRequest={handleClubReviewMembershipCoachingRequest}
                      onCoachReviewMembershipRequest={handleCoachReviewMembershipCoachingRequest}
                    />
                  )}
                  {adminView === 'badges' && (
                    <BadgesView db={viewDb} role={mode} />
                  )}
                  {adminView === 'prints' && (
                    <PrintableListsView
                      db={viewDb}
                      defaultClubId={
                        mode === 'club'
                          ? safeManagedClubId || 'all'
                          : mode === 'coach'
                          ? activeOwnedCoach?.primaryClubId || 'all'
                          : 'all'
                      }
                      lockedClubId={
                        mode === 'club'
                          ? safeManagedClubId
                          : undefined
                      }
                      scopeRole={mode}
                    />
                  )}
                  {adminView === 'members' && (mode === 'admin' || mode === 'club') && (
                    <MembersView
                      db={viewDb}
                      scopedClubId={
                        mode === 'club'
                          ? safeManagedClubId
                          : undefined
                      }
                      canSelectAllClubs={mode === 'admin' && isPrimaryAdmin}
                      onAddMember={handleAddMember}
                      onRenewMember={handleRenewMember}
                      onToggleSuspend={handleToggleSuspend}
                      onModerateMember={handleModerateMember}
                      onEditMember={handleEditMember}
                      onDeleteMember={mode === 'admin' ? handleDeleteMember : undefined}
                      onImportMembers={mode === 'club' ? handleImportMembers : undefined}
                      showNewModal={showNewMemberModal}
                      setShowNewModal={setShowNewMemberModal}
                    />
                  )}
                  {adminView === 'extras' && (
                    <ExtrasView
                      db={viewDb}
                      scopedClubId={
                        mode === 'club'
                          ? safeManagedClubId
                          : undefined
                      }
                      onAddExtra={handleAddExtra}
                      onConsumeExtra={handleConsumeExtra}
                    />
                  )}
                  {adminView === 'ads' && (
                    <AdsView
                      db={viewDb}
                      role={mode}
                      userEmail={user?.email}
                      canPubliclyActivateAds={isPrimaryAdmin}
                      defaultAdvertiserName={
                        user?.displayName?.trim() ||
                        (mode === 'coach'
                          ? activeOwnedCoach?.name || 'Coach'
                          : mode === 'club'
                          ? activeOwnedClub?.name || 'Club'
                          : user?.email?.split('@')[0] || db.settings.organizationName)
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
                      db={viewDb}
                      readOnly={!canManageScheduleAndTournaments(mode)}
                      scopedClubId={mode === 'club' ? safeManagedClubId : undefined}
                      onCreateTournament={
                        canManageScheduleAndTournaments(mode) ? handleCreateTournament : undefined
                      }
                      onRecordResult={
                        canManageScheduleAndTournaments(mode) ? handleRecordTournamentResult : undefined
                      }
                      onDeleteTournament={
                        canManageScheduleAndTournaments(mode) ? handleDeleteTournament : undefined
                      }
                      onClickAd={handleClickAd}
                      onOpenAdDetail={openAdDetail}
                      onOpenAdsSpace={() => setAdminView('ads')}
                    />
                  )}
                  {adminView === 'schedule' && (
                    <div className="space-y-6">
                      {mode === 'visiteur' && (
                        <ProfileHomeAds
                          ads={db.ads}
                          audience="visiteur"
                          heading="Annonces & Offres du moment"
                          onClickAd={handleClickAd}
                          onOpenAdDetail={openAdDetail}
                          onOpenAdsSpace={() => setAdminView('ads')}
                        />
                      )}
                      <ScheduleView
                        db={viewDb}
                        readOnly={!canManageScheduleAndTournaments(mode)}
                        scopedClubId={
                          mode === 'club'
                            ? safeManagedClubId
                            : undefined
                        }
                        canSelectAllClubs={mode !== 'club'}
                        onCreateEvent={
                          canManageScheduleAndTournaments(mode) ? handleCreateEvent : undefined
                        }
                        onToggleRegister={mode === 'visiteur' ? undefined : handleToggleRegister}
                      />
                    </div>
                  )}
                  {adminView === 'tracking' && (
                    <TrackingView
                      db={viewDb}
                      scopedClubId={
                        mode === 'club'
                          ? safeManagedClubId
                          : undefined
                      }
                      scopedCoachId={
                        mode === 'coach'
                          ? safeActiveCoachId
                          : undefined
                      }
                      onMarkAttendance={handleMarkAttendance}
                      onAddPerformance={handleAddPerformance}
                    />
                  )}
                  {adminView === 'payments' && mode === 'admin' && isAdmin && (
                    <PaymentsView
                      db={viewDb}
                      onCreateCard={handleCreateCard}
                      onRechargeCard={handleRechargeCard}
                      onToggleCardStatus={handleToggleCardStatus}
                    />
                  )}
                  {adminView === 'clubs' && (mode === 'admin' || mode === 'club') && (
                    <ClubsView
                      db={viewDb}
                      role={mode}
                      scopedClubId={
                        mode === 'club'
                          ? safeManagedClubId
                          : db.settings.activeClubManagerId || db.clubs[0]?.id
                      }
                      onAddClub={handleAddClub}
                      onUpdateClub={handleUpdateClub}
                      onDeleteClub={handleDeleteClub}
                      onUpdateClubLocation={handleUpdateClubLocation}
                      onUpdateCoachLocation={handleUpdateCoachLocation}
                      onSaveEvent={handleSaveEvent}
                      onOpenSchedule={() => setAdminView('schedule')}
                      prefillCoords={pendingClubCoords}
                      onConsumePrefillCoords={() => setPendingClubCoords(null)}
                    />
                  )}
                  {adminView === 'clubs' && mode === 'coach' && (
                    <ClubsMapView
                      db={viewDb}
                      role="coach"
                      activeCoachId={safeActiveCoachId}
                      heading="Ma localisation & carte des clubs"
                      subtitle="Glissez votre pointeur vert ou cliquez sur la carte pour préciser votre position exacte et aider les adhérents à vous trouver."
                      onSaveCoachLocation={handleUpdateCoachLocation}
                    />
                  )}
                  {adminView === 'map_discovery' && mode === 'admin' && isAdmin && (
                    <AdminPlacesDiscoveryView
                      darkMode={db.settings.darkMode}
                      onPrefillAddClub={(coords) => {
                        setPendingClubCoords(coords);
                        setAdminView('clubs');
                      }}
                    />
                  )}
                  {adminView === 'holidays' && mode === 'club' && safeManagedClubId && (
                    <ClubCalendarPanel
                      key={safeManagedClubId}
                      db={viewDb}
                      clubId={safeManagedClubId}
                      today={getTodayIsoLocal()}
                      onSaveSeason={handleSaveSeason}
                      onClose={handleCloseDays}
                      onChangeSession={handleChangeSession}
                    />
                  )}
                  {adminView === 'holidays' && (
                    <HolidaysView
                      db={viewDb}
                      role={mode}
                      activeClubId={
                        mode === 'club'
                          ? safeManagedClubId
                          : db.settings.activeClubManagerId || db.clubs[0]?.id
                      }
                      onAddHoliday={handleAddHoliday}
                      onDeleteHoliday={handleDeleteHoliday}
                      onUpdateClubHoliday={handleUpdateClubHoliday}
                      onToggleCoachHoliday={handleToggleCoachHoliday}
                    />
                  )}
                  {adminView === 'groups' && (
                    <GroupsView
                      db={viewDb}
                      role={mode}
                      scopedClubId={mode === 'club' ? safeManagedClubId : undefined}
                      authorName={
                        mode === 'coach'
                          ? activeOwnedCoach?.name || 'Coach'
                          : mode === 'club'
                          ? activeOwnedClub?.managerName || 'Club'
                          : mode === 'visiteur' || mode === 'extra'
                          ? user?.displayName || 'Visiteur'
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
                    <div className="space-y-6">
                      {(mode === 'visiteur' || mode === 'extra') && (
                        <VisitorVotesPanel user={user} onToast={pushToast} />
                      )}
                      <FeedbackView
                        db={viewDb}
                        role={mode}
                        authorName={
                          mode === 'coach'
                            ? activeOwnedCoach?.name || 'Coach'
                            : mode === 'club'
                            ? activeOwnedClub?.managerName || 'Club'
                            : mode === 'visiteur' || mode === 'extra'
                            ? user?.displayName || 'Visiteur'
                            : 'Administrateur'
                        }
                        authorId={mode === 'visiteur' ? user?.uid : undefined}
                        activeClubId={
                          mode === 'club'
                            ? safeManagedClubId
                            : mode === 'admin' && isAdmin
                            ? db.settings.activeClubManagerId
                            : undefined
                        }
                        onAddFeedback={handleAddFeedback}
                        onUpdateFeedback={handleUpdateFeedback}
                        onSuggestGroupFromFeedback={
                          mode === 'admin' || mode === 'club'
                            ? () => setAdminView('groups')
                            : undefined
                        }
                      />
                    </div>
                  )}
                  {adminView === 'notifications' && (
                    <NotificationsView
                      notifications={visibleNotifications}
                      incomingRoleRequests={
                        mode === 'club' && safeManagedClubId
                          ? (db.roleRequests || []).filter(
                              (r) =>
                                r.status === 'en_attente' &&
                                r.requestedRole !== 'club' &&
                                r.requestedRole !== 'visiteur' &&
                                r.requestedRole !== 'admin' &&
                                (r.targetId === safeManagedClubId || r.clubId === safeManagedClubId)
                            )
                          : mode === 'admin' && isAdmin
                          ? (db.roleRequests || []).filter(
                              (r) =>
                                r.status === 'en_attente' &&
                                r.requestedRole !== 'club' &&
                                r.requestedRole !== 'visiteur' &&
                                r.requestedRole !== 'admin'
                            )
                          : []
                      }
                      onReviewRoleRequest={handleReviewRoleRequest}
                      onMarkAllRead={() => {
                        const visibleIds = new Set(visibleNotifications.map((n) => n.id));
                        updateDb((prev) => ({
                          ...prev,
                          notifications: prev.notifications.map((n) =>
                            visibleIds.has(n.id) ? { ...n, read: true } : n
                          ),
                        }));
                      }}
                      onMarkRead={(id) =>
                        updateDb((prev) => ({
                          ...prev,
                          notifications: prev.notifications.map((n) =>
                            n.id === id ? { ...n, read: true } : n
                          ),
                        }))
                      }
                      onSendAnnouncement={
                        mode === 'admin' || mode === 'club' ? handleSendAnnouncement : undefined
                      }
                      onScanSmartReminders={
                        mode === 'admin' || mode === 'club'
                          ? () => handleScanSmartReminders()
                          : undefined
                      }
                      onNotify={pushToast}
                    />
                  )}
                  {adminView === 'catalog' && (
                    <CatalogView
                      db={viewDb}
                      role={mode}
                      visitorMode={mode === 'visiteur'}
                      scopedClubId={
                        mode === 'club'
                          ? safeManagedClubId
                          : undefined
                      }
                      onSaveLocalItem={handleSaveCatalogItem}
                      onDeleteLocalItem={handleDeleteCatalogItem}
                      onCompleteOrder={handleCompleteCatalogOrder}
                      onUpdateOrderStatus={handleUpdateCatalogOrderStatus}
                      onRequestAuth={() => setAccountModalOpen(true)}
                      onToast={pushToast}
                    />
                  )}
                  {adminView === 'cash_register' && (mode === 'admin' || mode === 'club') && (
                    <CashRegisterView
                      db={viewDb}
                      actorName={user?.displayName || user?.email?.split('@')[0] || 'Direction'}
                      scopedClubId={
                        mode === 'club'
                          ? safeManagedClubId
                          : undefined
                      }
                      canSelectAllClubs={mode === 'admin' && isPrimaryAdmin}
                      onSaveDailyClosing={handleSaveDailyClosing}
                    />
                  )}
                  {adminView === 'training' && (
                    <TrainingLogView
                      db={viewDb}
                      role={mode}
                      actorName={user?.displayName || user?.email?.split('@')[0] || (mode === 'coach' ? 'Coach' : 'Direction')}
                      onAddPlanItem={handleAddTrainingPlan}
                      onTogglePlanItem={handleToggleTrainingPlan}
                      onDeletePlanItem={handleDeleteTrainingPlan}
                      onAddPr={handleAddPr}
                      onDeletePr={handleDeletePr}
                      onAddNote={handleAddCoachNote}
                    />
                  )}
                  {(adminView === 'challenges' || (adminView === 'tournaments' && mode === 'club')) && (
                    <ChallengesView
                      db={viewDb}
                      activeMember={activeClientMember}
                      onClaimChallenge={handleClaimChallenge}
                    />
                  )}
                  {adminView === 'innovation' && mode === 'admin' && isAdmin && (
                    <InnovationHubView
                      db={viewDb}
                      role={mode}
                      activeMember={activeClientMember}
                      onCreateMatchProposal={handleCreateMatchProposal}
                      onConfirmMatchProposal={handleConfirmMatchProposal}
                      onUpdateHappyHour={handleUpdateHappyHour}
                      onQuickRenewMember={handleQuickRenewMember}
                      onGrantBonusPoints={handleGrantBonusPoints}
                      onCompleteChronoSession={handleCompleteChronoSession}
                      onToggleCourtReservation={handleToggleCourtReservation}
                      onClaimPassportTier={handleClaimPassportTier}
                      onLogEcoWatts={handleLogEcoWatts}
                      onCreatePact={handleCreatePact}
                      onProgressPact={handleProgressPact}
                      onResolvePact={handleResolvePact}
                      onUpdateBodyZone={handleUpdateBodyZone}
                      onResetBodyRecovery={handleResetBodyRecovery}
                      onSealCapsule={handleSealCapsule}
                      onOpenCapsule={handleOpenCapsule}
                      onRollMutantRule={handleRollMutantRule}
                      onActivateMutantRule={handleActivateMutantRule}
                      onRefreshFlashSlots={handleRefreshFlashSlots}
                      onClaimFlashSlot={handleClaimFlashSlot}
                    />
                  )}
                  {adminView === 'profile' && (
                    <ProfileManagerView
                      currentRole={mode}
                      clubs={viewDb.clubs}
                      db={viewDb}
                      activeClubId={
                        mode === 'club'
                          ? safeManagedClubId
                          : undefined
                      }
                      onOpenAuthModal={() => setAccountModalOpen(true)}
                      onSwitchRole={handleRoleSwitch}
                      onOpenRoleAssistant={() => setRoleAssistantOpen(true)}
                      onNavigateView={(view) => setAdminView(view)}
                      onToast={pushToast}
                    />
                  )}
                  {adminView === 'coach_hub' && (mode === 'club' || mode === 'coach') && (
                    <ClubStagesPanel
                      user={user}
                      applicantName={mode === 'club' ? activeOwnedClub?.name || '' : activeOwnedCoach?.name || user?.displayName || ''}
                      club={mode === 'club' && activeOwnedClub?.moderationStatus === 'valide' ? activeOwnedClub : undefined}
                      disciplines={activeOwnedClub?.disciplines || []}
                      today={getTodayIsoLocal()}
                      stages={exchange.stages}
                      applications={exchange.applications}
                      failed={exchangeFailed}
                      onToast={pushToast}
                    />
                  )}
                  {adminView === 'coach_hub' && (mode === 'admin' || mode === 'club' || mode === 'coach') && (
                    <CoachHubView
                      db={viewDb}
                      scopeRole={mode}
                      activeClubId={
                        mode === 'club'
                          ? safeManagedClubId
                          : mode === 'admin' && isAdmin
                          ? db.settings.activeClubManagerId
                          : undefined
                      }
                      activeCoachId={
                        mode === 'coach'
                          ? safeActiveCoachId
                          : mode === 'admin' && isAdmin
                          ? db.settings.activeCoachId
                          : undefined
                      }
                      userEmail={user?.email || undefined}
                      initialManagerTab={coachHubInitialManagerTab}
                      initialCoachTab={coachHubInitialCoachTab}
                      onConsumeInitialTab={() => {
                        setCoachHubInitialManagerTab(null);
                        setCoachHubInitialCoachTab(null);
                      }}
                      onSubmitApplication={handleSubmitCoachApplication}
                      onReviewApplication={handleReviewCoachApplication}
                      onPublishMasterclass={handlePublishMasterclass}
                      onToggleMasterclassInterestClub={handleToggleMasterclassInterestClub}
                      onOpenAdsSpace={() => setAdminView('ads')}
                      onClubReviewMembershipRequest={handleClubReviewMembershipCoachingRequest}
                      onCoachReviewMembershipRequest={handleCoachReviewMembershipCoachingRequest}
                      onSaveCoachProfile={handleSaveCoachProfile}
                      onOpenCoachPublicProfile={(coachId) => {
                        setPendingPublicCoachId(coachId);
                        setAdminView('public_preview');
                      }}
                    />
                  )}
                  {adminView === 'public_preview' && (
                    <PublicProfilePreview
                      db={db}
                      role={mode}
                      userDisplayName={user?.displayName || undefined}
                      activeClubId={mode === 'club' ? safeManagedClubId : undefined}
                      activeCoachId={mode === 'coach' ? safeActiveCoachId : undefined}
                      activeMemberId={undefined}
                      initialCoachId={pendingPublicCoachId}
                      onConsumeInitialCoach={() => setPendingPublicCoachId(null)}
                      onBack={() => setAdminView(ROLE_DEFAULT_VIEW[mode])}
                      onOpenAds={() => setAdminView('ads')}
                      onOpenCoachHub={
                        mode === 'admin' || mode === 'club' || mode === 'coach'
                          ? () => setAdminView('coach_hub')
                          : undefined
                      }
                      onRequestCoach={(coachId) => {
                        setPendingRequestCoachId(coachId);
                        setMembershipModalOpen(true);
                      }}
                      onNotify={pushToast}
                    />
                  )}
                  {adminView === 'tutorial' && (
                    <TutorialHubView
                      role={mode}
                      onNavigateAdmin={(v) => {
                        closeAdDetail();
                        setAdminView(v);
                      }}
                      onNavigateClient={(v) => {
                        closeAdDetail();
                        setClientView(v);
                      }}
                    />
                  )}
                  {adminView === 'about' && (
                    <AboutForslogView onNotify={pushToast} />
                  )}
                  {adminView === 'settings' && mode === 'admin' && isAdmin && (
                    <SettingsView
                      db={viewDb}
                      onUpdateSettings={handleUpdateSettings}
                      onImportDatabase={(next) => {
                        setDb(next);
                        void saveLocalDatabase(next);
                      }}
                      onResetDatabase={handleReset}
                      onClearDatabase={handleClearAllEmpty}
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
                  className="space-y-4"
                >
                  {isPrimaryAdmin && (
                    <div className="rounded-2xl border border-amber-300 bg-amber-50/95 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 shadow-sm dark:border-amber-400/35 dark:bg-amber-950/40">
                      <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-amber-950 dark:text-amber-200">
                        <ShieldCheck className="h-4 w-4 shrink-0 text-amber-700 dark:text-amber-300" />
                        <span>Aperçu Fondateur : Adhérent (sans validation)</span>
                      </span>
                      <div className="flex flex-wrap items-center gap-1.5">
                        {FOUNDER_PREVIEW_ROLES.map((entry) => {
                          const active = mode === entry.role;
                          return (
                            <button
                              key={entry.role}
                              type="button"
                              aria-pressed={active}
                              onClick={() => handleRoleSwitch(entry.role)}
                              className={`min-h-[30px] rounded-full px-3 text-[11px] font-bold cursor-pointer transition-colors ${
                                active
                                  ? 'bg-petrol-950 text-apricot-300'
                                  : 'bg-white text-petrol-900 border border-amber-300/70 hover:bg-petrol-800 hover:text-white dark:bg-white/10 dark:text-amber-100'
                              }`}
                            >
                              {entry.shortLabel}
                            </button>
                          );
                        })}
                        <button
                          type="button"
                          onClick={() => {
                            closeAdDetail();
                            setMode('admin');
                            setAdminView('feature_visibility');
                          }}
                          className="inline-flex min-h-[30px] items-center gap-1 rounded-full bg-apricot-500 px-3 text-[11px] font-bold text-petrol-950 hover:bg-apricot-400 cursor-pointer"
                        >
                          <SlidersHorizontal className="h-3 w-3 shrink-0" />
                          <span>Onglets &amp; Features</span>
                        </button>
                      </div>
                    </div>
                  )}
                  <ClientPortal
                    db={viewDb}
                    allowedMembers={ownedMembersForSession}
                    activeView={clientView}
                    onChangeView={setClientView}
                    onChangeClientMember={(memberId) => {
                      if (!ownedMembersForSession.some((m) => m.id === memberId)) {
                        pushToast('Vous ne pouvez consulter que votre propre profil adhérent.', 'error');
                        return;
                      }
                      handleUpdateSettings(
                        buildScopedSettingsPatch(db.settings, 'client', {
                          isAdmin,
                          memberId,
                        })
                      );
                    }}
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
                    onOpenAuthModal={() => setAccountModalOpen(true)}
                    onSwitchRole={handleRoleSwitch}
                    onOpenRoleAssistant={() => setRoleAssistantOpen(true)}
                    onOpenMembershipRequest={() => setMembershipModalOpen(true)}
                    onToggleMasterclassInterestMember={handleToggleMasterclassInterestMember}
                    onUpdateMemberDisciplines={handleUpdateMemberDisciplines}
                    onEditMember={handleEditMember}
                    onBookConflictFreePack={handleBookConflictFreePack}
                    onSaveCatalogItem={handleSaveCatalogItem}
                    onDeleteCatalogItem={handleDeleteCatalogItem}
                    onCompleteCatalogOrder={handleCompleteCatalogOrder}
                    onUpdateCatalogOrderStatus={handleUpdateCatalogOrderStatus}
                    onApplyReferral={handleApplyReferral}
                    onRedeemReward={handleRedeemReward}
                    onScanSmartReminders={handleScanSmartReminders}
                    onAddTrainingPlan={handleAddTrainingPlan}
                    onToggleTrainingPlan={handleToggleTrainingPlan}
                    onDeleteTrainingPlan={handleDeleteTrainingPlan}
                    onAddPr={handleAddPr}
                    onDeletePr={handleDeletePr}
                    onAddCoachNote={handleAddCoachNote}
                    onClaimChallenge={handleClaimChallenge}
                    onAddFamilyMember={handleAddFamilyMember}
                    onRemoveFamilyMember={handleRemoveFamilyMember}
                    onUpdateFamilyCap={handleUpdateFamilyCap}
                    onCreateMatchProposal={handleCreateMatchProposal}
                    onConfirmMatchProposal={handleConfirmMatchProposal}
                    onUpdateHappyHour={handleUpdateHappyHour}
                    onQuickRenewMember={handleQuickRenewMember}
                    onGrantBonusPoints={handleGrantBonusPoints}
                    onCompleteChronoSession={handleCompleteChronoSession}
                    onToggleCourtReservation={handleToggleCourtReservation}
                    onClaimPassportTier={handleClaimPassportTier}
                    onLogEcoWatts={handleLogEcoWatts}
                    onCreatePact={handleCreatePact}
                    onProgressPact={handleProgressPact}
                    onResolvePact={handleResolvePact}
                    onUpdateBodyZone={handleUpdateBodyZone}
                    onResetBodyRecovery={handleResetBodyRecovery}
                    onSealCapsule={handleSealCapsule}
                    onOpenCapsule={handleOpenCapsule}
                    onRollMutantRule={handleRollMutantRule}
                    onActivateMutantRule={handleActivateMutantRule}
                    onRefreshFlashSlots={handleRefreshFlashSlots}
                    onClaimFlashSlot={handleClaimFlashSlot}
                    initialPublicCoachId={pendingPublicCoachId}
                    onConsumeInitialPublicCoach={() => setPendingPublicCoachId(null)}
                    onRequestCoach={(coachId) => {
                      setPendingRequestCoachId(coachId);
                      setMembershipModalOpen(true);
                    }}
                    pendingSummary={pendingApprovals}
                    onSelectPendingItem={handleSelectPendingApproval}
                    notifications={visibleNotifications}
                    onMarkNotificationRead={(id) =>
                      updateDb((prev) => ({
                        ...prev,
                        notifications: prev.notifications.map((n) =>
                          n.id === id ? { ...n, read: true } : n
                        ),
                      }))
                    }
                    onMarkAllNotificationsRead={() => {
                      const visibleIds = new Set(visibleNotifications.map((n) => n.id));
                      updateDb((prev) => ({
                        ...prev,
                        notifications: prev.notifications.map((n) =>
                          visibleIds.has(n.id) ? { ...n, read: true } : n
                        ),
                      }));
                    }}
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
                    {
                      id: '__menu__',
                      label: 'Menu',
                      icon: Menu,
                      badgeCount:
                        pendingApprovals.toValidateCount > 0
                          ? pendingApprovals.toValidateCount
                          : unreadCount,
                    },
                  ]
                : mode === 'club'
                ? [
                    { id: 'organizer', label: 'Horaires', icon: CalendarClock },
                    { id: 'groups', label: 'Groupes', icon: UsersRound },
                    { id: 'holidays', label: 'Fériés', icon: Flag },
                    {
                      id: '__menu__',
                      label: 'Menu',
                      icon: Menu,
                      badgeCount:
                        pendingApprovals.toValidateCount > 0
                          ? pendingApprovals.toValidateCount
                          : unreadCount,
                    },
                  ]
                : [
                    { id: 'organizer', label: 'Horaires', icon: CalendarClock },
                    { id: 'groups', label: 'Groupes', icon: UsersRound },
                    { id: 'tracking', label: 'Suivi', icon: Activity },
                    {
                      id: '__menu__',
                      label: 'Menu',
                      icon: Menu,
                      badgeCount:
                        pendingApprovals.toValidateCount > 0
                          ? pendingApprovals.toValidateCount
                          : unreadCount,
                    },
                  ]
            }
          />
        )}

        {mode !== 'client' && adminView === 'kiosk' && (
          <KioskView
            db={viewDb}
            isOnline={isOnline}
            activeClub={
              mode === 'club'
                ? ownedClubsForSession.find((c) => c.id === safeManagedClubId) || ownedClubsForSession[0]
                : db.clubs[0]
            }
            onCheckInMember={handleKioskCheckIn}
            onRechargeCard={handleRechargeCard}
            onExitKiosk={() => setAdminView(mode === 'club' ? 'organizer' : 'dashboard')}
            onToast={pushToast}
          />
        )}

        <CommandPalette
          open={commandPaletteOpen}
          onClose={() => setCommandPaletteOpen(false)}
          db={viewDb}
          role={mode}
          onNavigateAdmin={(v) => {
            closeAdDetail();
            setAdminView(v);
          }}
          onNavigateClient={(v) => {
            closeAdDetail();
            setClientView(v);
          }}
          onOpenFullscreenQr={() => setFullscreenQrOpen(true)}
        />

        {user && (
          <AppearanceStudioModal
            open={appearanceModalOpen}
            onClose={() => setAppearanceModalOpen(false)}
          />
        )}

        {(() => {
          const qrMember = activeClientMember;
          const qrCard = qrMember
            ? db.prepaidCards.find(
                (c) => c.id === qrMember.prepaidCardId || c.memberId === qrMember.id
              )
            : undefined;
          const qrClub = qrMember ? db.clubs.find((c) => c.id === qrMember.clubId) : undefined;
          return (
            <FullscreenQrModal
              open={fullscreenQrOpen}
              onClose={() => setFullscreenQrOpen(false)}
              member={qrMember}
              card={qrCard}
              club={qrClub}
              currency={db.settings.currency}
              fallbackName={user?.displayName || user?.email || activeProfileIdentity.displayName}
              fallbackCode={
                user?.uid
                  ? `PC-${user.uid.slice(0, 6).toUpperCase()}`
                  : 'PC-GUEST'
              }
            />
          );
        })()}

        <Modal
          open={syncModalOpen}
          onClose={() => setSyncModalOpen(false)}
          title={isOnline ? 'Statut réseau & Synchronisation' : 'Mode hors-ligne actif'}
          subtitle="File d’attente résiliente pour les check-in kiosque, statuts commandes et clôtures Z."
          maxWidth="max-w-md"
        >
          <div className="space-y-4">
            <div className="flex items-center justify-between rounded-2xl bg-petrol-50 p-3.5 text-sm dark:bg-white/5">
              <span className="font-semibold text-petrol-900 dark:text-white">
                {isOnline ? 'Connecté à Internet' : 'Aucune connexion réseau'}
              </span>
              <span
                className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                  isOnline
                    ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200'
                    : 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-200'
                }`}
              >
                {isOnline ? 'En ligne' : 'Hors-ligne'}
              </span>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Actions en attente ({db.syncQueue?.length || 0})
              </p>
              {(db.syncQueue?.length || 0) === 0 ? (
                <p className="rounded-2xl border border-dashed border-slate-200 px-4 py-5 text-center text-xs text-slate-500">
                  Toutes vos données locales sont à jour.
                </p>
              ) : (
                <ul className="max-h-52 space-y-2 overflow-y-auto">
                  {(db.syncQueue || []).map((task) => (
                    <li
                      key={task.id}
                      className="flex items-center justify-between rounded-xl border border-slate-200 px-3 py-2 text-xs dark:border-white/10"
                    >
                      <span className="font-medium text-petrol-900 dark:text-white truncate">
                        {task.label}
                      </span>
                      <span className="ml-2 shrink-0 rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-800">
                        {task.status === 'echec' ? 'À réessayer' : 'En file'}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setSyncModalOpen(false)}
                className="min-h-[40px] rounded-full border border-petrol-200 px-4 text-xs font-bold text-petrol-800 dark:border-white/15 dark:text-slate-200 cursor-pointer"
              >
                Fermer
              </button>
              <button
                type="button"
                disabled={!isOnline || syncingQueue || (db.syncQueue?.length || 0) === 0}
                onClick={() => void runSyncFlush()}
                className="btn-amber min-h-[40px] inline-flex items-center gap-1.5 rounded-full bg-apricot-500 px-5 text-xs font-bold text-petrol-950 disabled:opacity-50 cursor-pointer"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${syncingQueue ? 'animate-spin' : ''}`} />
                <span>{syncingQueue ? 'Synchronisation…' : 'Synchroniser'}</span>
              </button>
            </div>
          </div>
        </Modal>

        <Companion3D
          visible={companionOn && adminView !== 'kiosk'}
          tip={companionTip}
          celebrationTrigger={celebrationTrigger}
          darkMode={db.settings.darkMode}
          pillars={computeKiboPillars(
            db,
            mode === 'client' ? activeClientMember : undefined
          )}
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
                  <span className="rounded-full bg-apricot-100 px-2.5 py-0.5 text-[11px] font-bold text-[#B04F07] shrink-0">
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

        <AuthModal
          open={accountModalOpen}
          onClose={() => setAccountModalOpen(false)}
          currentRole={mode}
          db={viewDb}
          onOpenProfileView={() => {
            setAccountModalOpen(false);
            setMobileMenuOpen(false);
            setRoleAssistantOpen(false);
            setMembershipModalOpen(false);
            setPrivacyModalOpen(false);
            setSyncModalOpen(false);
            setCoCreationOpen(false);
            closeAdDetail();
            if (mode === 'client') {
              setClientView('profile');
            } else {
              setAdminView('profile');
            }
            if (typeof window !== 'undefined') {
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }
          }}
          onOpenRoleAssistant={() => {
            setAccountModalOpen(false);
            setRoleAssistantOpen(true);
          }}
          onToast={pushToast}
        />

        <RoleAssistantModal
          open={roleAssistantOpen}
          onClose={() => setRoleAssistantOpen(false)}
          currentRole={mode}
          db={viewDb}
          isAdmin={isAdmin}
          isPrimaryAdmin={isPrimaryAdmin}
          userId={user?.uid}
          userName={user?.displayName}
          userEmail={user?.email}
          onActivateRoleImmediately={handleRoleSwitch}
          onSubmitRoleRequest={handleSubmitRoleRequest}
          onReviewRoleRequest={handleReviewRoleRequest}
          onOpenAds={() => {
            if (mode === 'client') setClientView('ads');
            else setAdminView('ads');
          }}
          onOpenMembershipRequest={() => setMembershipModalOpen(true)}
        />

        <UnifiedMembershipRequestModal
          open={membershipModalOpen}
          onClose={() => {
            setMembershipModalOpen(false);
            setPendingRequestCoachId(null);
          }}
          db={viewDb}
          activeMember={mode === 'client' ? activeClientMember : undefined}
          userId={user?.uid}
          userName={user?.displayName}
          userEmail={user?.email}
          initialCoachId={pendingRequestCoachId}
          onOpenCoachPublicProfile={(coachId) => {
            setMembershipModalOpen(false);
            setPendingRequestCoachId(null);
            setPendingPublicCoachId(coachId);
            if (mode === 'client') setClientView('public_preview');
            else setAdminView('public_preview');
          }}
          onSubmit={handleSubmitMembershipCoachingRequest}
        />

        {!selectedAdId &&
          !roleAssistantOpen &&
          !membershipModalOpen &&
          !accountModalOpen &&
          !privacyModalOpen &&
          !fullscreenQrOpen &&
          adminView !== 'kiosk' && (
            <TimedAdOverlay
              ads={db.ads}
              audience={mode}
              clubId={
                mode === 'club'
                  ? safeManagedClubId
                  : mode === 'client'
                  ? activeClientMember?.clubId
                  : undefined
              }
              onClickAd={handleClickAd}
              onOpenAdDetail={openAdDetail}
            />
          )}

        <OfflineBanner />
        <ToastHost
          toasts={toasts}
          onDismiss={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))}
        />
          </div>
        </div>
      </MotionConfig>
  );
}
