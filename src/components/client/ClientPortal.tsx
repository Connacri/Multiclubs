import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Activity,
  Award,
  Bell,
  BellRing,
  CalendarDays,
  Camera,
  CreditCard,
  Dumbbell,
  Eye,
  Flag,
  Flame,
  GraduationCap,
  Home,
  Info,
  MapPin,
  Megaphone,
  MessageSquarePlus,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Trophy,
  UserCog,
  UsersRound,
} from 'lucide-react';
import { AutoImageCarousel } from '../shared/AutoImageCarousel';
import {
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type {
  AdStatus,
  AppRole,
  BodyZoneId,
  CatalogItem,
  CatalogOrderStatus,
  ClientView,
  CoachNote,
  CourtReservation,
  Discipline,
  EcoWattsLog,
  EnrollmentApplication,
  FamilyMember,
  FeedbackItem,
  HappyHourConfig,
  InterestGroup,
  LoyaltyRewardRecord,
  MatchProposal,
  Member,
  PersonalRecord,
  PulseClubDatabase,
  SeasonEventTheme,
  TrainingPlanItem,
} from '../../types/pulseclub';
import { CLUB_IMAGES } from '../../data/seedData';
import { THEME_ASSETS } from '../../data/themeAssets';
import {
  buildConflictFreeMultiDisciplinePlan,
  calculateAttendanceRate,
  formatCurrency,
  formatDateShort,
  formatDateTime,
  getPlanById,
} from '../../utils/logic';
import { isMemberInClub } from '../../utils/affiliations';
import { ProfileBanner } from '../shared/ProfileBanner';
import {
  EASE_SMOOTH,
  Modal,
  PWAInstallButton,
  QrBadge,
  SafeImage,
  StatusText,
} from '../shared/UiPrimitives';
import { DatePickerField } from '../shared/FormWidgets';
import { TournamentsView } from '../admin/TournamentsView';
import { AvailableSessionsTable } from '../shared/AvailableSessionsTable';
import { HorizontalPillCalendar } from '../shared/HorizontalPillCalendar';
import { AnimatedSessionTimeline } from '../shared/AnimatedSessionTimeline';
import { TactileGoalCard } from '../shared/TactileGoalCard';
import { MobileDock } from '../shared/MobileDock';
import { FeedbackView } from '../shared/FeedbackView';
import { GroupsView } from '../shared/GroupsView';
import { EnrollmentView } from '../shared/EnrollmentView';
import { BadgesView } from '../shared/BadgesView';
import { AdsView, type CreateAdPayload, type UpdateAdPayload } from '../shared/AdsView';
import { AdSlotBanner, ProfileHomeAds } from '../shared/AdSlotBanner';
import { ClubsMapView } from '../shared/ClubsMapView';
import { ProfileManagerView } from '../shared/ProfileManagerView';
import { PublicProfilePreview } from '../shared/PublicProfilePreview';
import { MediaImagePicker } from '../shared/MediaImagePicker';
import { getDisciplineColor } from '../../utils/disciplineColors';
import { useDisciplineCatalog } from '../../hooks/useDisciplineCatalog';
import { CatalogView, type CatalogOrderPayload } from '../shared/CatalogView';
import { AboutForslogView } from '../shared/AboutForslogView';
import { DynamicQrPass } from '../shared/DynamicQrPass';
import { LoyaltyPanel } from '../shared/LoyaltyPanel';
import { FamilyPanel } from '../shared/FamilyPanel';
import { WellbeingStrip } from '../shared/WellbeingStrip';
import { ZeigarnikFreshStartCard } from '../joy/ZeigarnikFreshStartCard';
import { MomentumWheelModal } from '../joy/MomentumWheelModal';
import {
  JOY_STATE_EVENT,
  getIsoWeekKey,
  loadJoyLabState,
  playJoyChime,
  saveJoyLabState,
  type JoyLabState,
  type MomentumPrize,
} from '../../utils/joyLab';
import { TrainingLogView } from '../shared/TrainingLogView';
import { ChallengesView } from '../shared/ChallengesView';
import { InnovationHubView } from '../innovation/InnovationHubView';
import { TutorialHubView } from '../shared/TutorialHubView';
import { SeasonBanner } from '../shared/SeasonBanner';
import { PendingRequestsHomeBanner } from '../shared/PendingRequestsWidgets';
import type {
  PendingApprovalItem,
  PendingApprovalsSummary,
} from '../../utils/pendingApprovals';
import { getClubLogo, getMemberAvatar } from '../../utils/seasons';
import {
  BentoScheduleWidget,
  PetrolProgressHeroCard,
} from '../shared/PetrolBentoWidgets';
import {
  AnimatedWaveFillCard,
  DotMatrixPercentCard,
  EditorialTicketCard,
  PulseWaveMicroCard,
} from '../shared/EditorialWidgets';
import { getClubHolidayStatus, getHolidayForDate } from '../../utils/holidays';
import {
  getNotificationPermissionState,
  requestBrowserNotificationPermission,
} from '../../utils/smartReminders';
import { isFeatureVisibleForRole } from '../../utils/featureVisibility';

export function ClientPortal({
  db,
  allowedMembers,
  activeView,
  onChangeView,
  onChangeClientMember,
  onToggleRegister,
  onRechargeSelf,
  onAddFeedback,
  onUpdateFeedback,
  onCreateGroup,
  onDeleteGroup,
  onToggleJoinGroup,
  onSubmitEnrollment,
  onReviewEnrollment,
  onCreateAd,
  onUpdateAd,
  onDeleteAd,
  onModerateAd,
  onClickAd,
  onOpenAdDetail,
  initialEditAdId,
  onConsumeInitialEdit,
  onNotify,
  onChangeSeasonTheme,
  onMarkAllNotificationsRead,
  notifications,
  onMarkNotificationRead,
  onOpenAuthModal,
  onSwitchRole,
  onOpenRoleAssistant,
  onToggleMasterclassInterestMember,
  onUpdateMemberDisciplines,
  onEditMember,
  onBookConflictFreePack,
  onSaveCatalogItem,
  onDeleteCatalogItem,
  onCompleteCatalogOrder,
  onUpdateCatalogOrderStatus,
  onApplyReferral,
  onRedeemReward,
  onScanSmartReminders,
  onAddTrainingPlan,
  onToggleTrainingPlan,
  onDeleteTrainingPlan,
  onAddPr,
  onDeletePr,
  onAddCoachNote,
  onClaimChallenge,
  onAddFamilyMember,
  onRemoveFamilyMember,
  onUpdateFamilyCap,
  onCreateMatchProposal,
  onConfirmMatchProposal,
  onUpdateHappyHour,
  onQuickRenewMember,
  onGrantBonusPoints,
  onCompleteChronoSession,
  onToggleCourtReservation,
  onClaimPassportTier,
  onLogEcoWatts,
  onCreatePact,
  onProgressPact,
  onResolvePact,
  onUpdateBodyZone,
  onResetBodyRecovery,
  onSealCapsule,
  onOpenCapsule,
  onRollMutantRule,
  onActivateMutantRule,
  onRefreshFlashSlots,
  onClaimFlashSlot,
  onOpenMembershipRequest,
  initialPublicCoachId,
  onConsumeInitialPublicCoach,
  onRequestCoach,
  pendingSummary,
  onSelectPendingItem,
}: {
  db: PulseClubDatabase;
  allowedMembers?: Member[];
  activeView: ClientView;
  onChangeView: (view: ClientView) => void;
  onChangeClientMember: (memberId: string) => void;
  onToggleRegister: (eventId: string, memberId: string) => void;
  onRechargeSelf: (cardId: string, amount: number) => void;
  onAddFeedback: (item: Omit<FeedbackItem, 'id' | 'createdAt' | 'status'>) => void;
  onUpdateFeedback: (id: string, patch: Partial<FeedbackItem>) => void;
  onCreateGroup: (group: Omit<InterestGroup, 'id' | 'createdAt'>) => void;
  onDeleteGroup: (groupId: string) => void;
  onToggleJoinGroup: (groupId: string, memberId: string) => void;
  onSubmitEnrollment: (
    app: Omit<
      EnrollmentApplication,
      'id' | 'referenceCode' | 'insurancePolicyNumber' | 'status' | 'submittedAt'
    >
  ) => void;
  onReviewEnrollment: (
    id: string,
    decision: 'valide' | 'refuse' | 'en_revue',
    reason?: string
  ) => void;
  onCreateAd: (payload: CreateAdPayload) => { ok: boolean; error?: string; createdAdId?: string };
  onUpdateAd?: (adId: string, patch: UpdateAdPayload) => { ok: boolean; error?: string };
  onDeleteAd?: (adId: string) => void;
  onModerateAd: (adId: string, status: AdStatus, reason?: string) => void;
  onClickAd: (adId: string) => void;
  onOpenAdDetail?: (adId: string) => void;
  initialEditAdId?: string | null;
  onConsumeInitialEdit?: () => void;
  onNotify?: (message: string, tone?: 'success' | 'info' | 'error') => void;
  onChangeSeasonTheme: (theme: SeasonEventTheme) => void;
  onMarkAllNotificationsRead: () => void;
  notifications?: PulseClubDatabase['notifications'];
  onMarkNotificationRead?: (id: string) => void;
  onOpenAuthModal?: () => void;
  onSwitchRole?: (role: AppRole) => void;
  onOpenRoleAssistant?: () => void;
  onToggleMasterclassInterestMember?: (masterclassId: string, memberId: string) => void;
  onUpdateMemberDisciplines?: (memberId: string, disciplines: Discipline[]) => void;
  onBookConflictFreePack?: (memberId: string, eventIds: string[]) => void;
  onSaveCatalogItem?: (item: CatalogItem) => void;
  onDeleteCatalogItem?: (itemId: string) => void;
  onCompleteCatalogOrder?: (payload: CatalogOrderPayload) => { ok: boolean; error?: string };
  onEditMember?: (memberId: string, patch: Partial<Member>) => void;
  onUpdateCatalogOrderStatus?: (orderId: string, status: CatalogOrderStatus) => void;
  onApplyReferral?: (memberId: string, code: string) => { ok: boolean; message: string };
  onRedeemReward?: (memberId: string, title: string, pointsCost: number) => LoyaltyRewardRecord | null;
  onScanSmartReminders?: (memberId?: string) => number;
  onAddTrainingPlan?: (item: Omit<TrainingPlanItem, 'id' | 'createdAt' | 'completed'>) => void;
  onToggleTrainingPlan?: (id: string) => void;
  onDeleteTrainingPlan?: (id: string) => void;
  onAddPr?: (pr: Omit<PersonalRecord, 'id'>) => void;
  onDeletePr?: (id: string) => void;
  onAddCoachNote?: (note: Omit<CoachNote, 'id' | 'createdAt'>) => void;
  onClaimChallenge?: (challengeId: string, title: string, pointsReward: number) => void;
  onAddFamilyMember?: (data: { fullName: string; relation: FamilyMember['relation']; birthYear?: number }) => void;
  onRemoveFamilyMember?: (id: string) => void;
  onUpdateFamilyCap?: (cap: number) => void;
  onCreateMatchProposal?: (proposal: Omit<MatchProposal, 'id' | 'createdAt' | 'status'>) => void;
  onConfirmMatchProposal?: (id: string) => void;
  onUpdateHappyHour?: (cfg: HappyHourConfig) => void;
  onQuickRenewMember?: (memberId: string, days: number) => void;
  onGrantBonusPoints?: (memberId: string, points: number) => void;
  onCompleteChronoSession?: (title: string, durationMinutes: number) => void;
  onToggleCourtReservation?: (payload: Omit<CourtReservation, 'id' | 'createdAt'>) => void;
  onClaimPassportTier?: (tierId: string, title: string, rewardPts: number) => void;
  onLogEcoWatts?: (source: EcoWattsLog['source'], watts: number, note: string) => void;
  onCreatePact?: (partnerMemberId: string, stakePoints: number, targetSessions: number) => void;
  onProgressPact?: (pactId: string, side: 'creator' | 'partner') => void;
  onResolvePact?: (pactId: string) => void;
  onUpdateBodyZone?: (zone: BodyZoneId, level: 0 | 1 | 2) => void;
  onResetBodyRecovery?: () => void;
  onSealCapsule?: (message: string, targetGoal: string, lockDays: 90 | 180) => void;
  onOpenCapsule?: (capsuleId: string) => void;
  onRollMutantRule?: () => void;
  onActivateMutantRule?: (ruleId: string) => void;
  onRefreshFlashSlots?: () => void;
  onClaimFlashSlot?: (slotId: string) => void;
  onOpenMembershipRequest?: () => void;
  initialPublicCoachId?: string | null;
  onConsumeInitialPublicCoach?: () => void;
  onRequestCoach?: (coachId: string) => void;
  pendingSummary?: PendingApprovalsSummary;
  onSelectPendingItem?: (item: PendingApprovalItem) => void;
}) {
  const disciplineOptions = useDisciplineCatalog();
  const [selectedDay, setSelectedDay] = useState<string>('all');
  const [scheduleMode, setScheduleMode] = useState<'timeline' | 'table'>('timeline');
  const [onlyMyDisciplines, setOnlyMyDisciplines] = useState<boolean>(false);
  const [monthPickerOpen, setMonthPickerOpen] = useState(false);
  const [pendingJoinClubId, setPendingJoinClubId] = useState<string | null>(null);
  const [pushPerm, setPushPerm] = useState<NotificationPermission | 'unsupported'>(() =>
    getNotificationPermissionState()
  );
  const [joyState, setJoyState] = useState<JoyLabState>(() => loadJoyLabState());
  const [wheelOpen, setWheelOpen] = useState(false);
  const [avatarModalOpen, setAvatarModalOpen] = useState(false);
  const [avatarDraft, setAvatarDraft] = useState('');
  const [avatarUploading, setAvatarUploading] = useState(false);
  const [pendingJoyTarget, setPendingJoyTarget] = useState<{
    tab: 'joy_lab';
    section: 'guerrilla' | 'jukebox';
  } | null>(null);
  useEffect(() => {
    const sync = (evt: Event) => {
      const detail = (evt as CustomEvent<JoyLabState>).detail;
      setJoyState(detail || loadJoyLabState());
    };
    window.addEventListener(JOY_STATE_EVENT, sync);
    return () => window.removeEventListener(JOY_STATE_EVENT, sync);
  }, []);
  const updateJoyState = (updater: (prev: JoyLabState) => JoyLabState) => {
    setJoyState((prev) => {
      const next = updater(prev);
      saveJoyLabState(next);
      return next;
    });
  };
  const selectableMembers = allowedMembers ?? db.members;
  const member =
    selectableMembers.find((m) => m.id === db.settings.activeClientMemberId) ||
    selectableMembers[0];
  const card = member
    ? db.prepaidCards.find((c) => c.id === member.prepaidCardId || c.memberId === member.id)
    : undefined;
  const plan = member ? getPlanById(db.plans, member.planType) : undefined;
  const memberClubs = member ? db.clubs.filter((c) => isMemberInClub(member, c.id)) : [];
  const club = memberClubs[0] || (member ? db.clubs.find((c) => c.id === member.clubId) : undefined);
  const personalCoach =
    member?.personalCoachId && db.coaches
      ? db.coaches.find((c) => c.id === member.personalCoachId)
      : undefined;
  const affiliationLabel =
    memberClubs.length > 0
      ? memberClubs.map((c) => c.name).join(' · ')
      : personalCoach
        ? `Coach indépendant · ${personalCoach.name}`
        : 'PulseClub';
  const currency = db.settings.currency;
  const dark = db.settings.darkMode;

  const clubMap = useMemo(
    () => Object.fromEntries(db.clubs.map((c) => [c.id, c.name])),
    [db.clubs]
  );

  const attendanceRate = member ? calculateAttendanceRate(db.attendance, member.id) : 0;
  const myEvents = useMemo(
    () =>
      member
        ? db.events
            .filter((ev) => ev.registeredMemberIds.includes(member.id))
            .sort((a, b) => `${a.date} ${a.startTime}`.localeCompare(`${b.date} ${b.startTime}`))
        : [],
    [db.events, member]
  );

  const availableDisciplines = useMemo(
    () => Array.from(new Set([...disciplineOptions, ...(member?.disciplines || [])])),
    [disciplineOptions, member?.disciplines]
  );

  const conflictFreePlan = useMemo(
    () =>
      member
        ? buildConflictFreeMultiDisciplinePlan(db.events, member.id, member.disciplines)
        : { recommended: [], skippedConflicts: [] },
    [db.events, member]
  );

  const timelineEvents = useMemo(
    () =>
      db.events
        .filter((ev) => {
          if (selectedDay !== 'all' && ev.date !== selectedDay) return false;
          if (
            onlyMyDisciplines &&
            member &&
            !member.disciplines.some((d) => d.toLowerCase() === ev.discipline.toLowerCase())
          ) {
            return false;
          }
          return true;
        })
        .sort((a, b) => `${a.date} ${a.startTime}`.localeCompare(`${b.date} ${b.startTime}`)),
    [db.events, selectedDay, onlyMyDisciplines, member]
  );

  const selectedHoliday =
    selectedDay !== 'all'
      ? getHolidayForDate(db.holidays, selectedDay, member?.clubId)
      : undefined;

  const tournaments = useMemo(
    () => db.events.filter((ev) => ev.kind === 'tournoi').sort((a, b) => a.date.localeCompare(b.date)),
    [db.events]
  );

  const myPerf = useMemo(
    () =>
      member
        ? db.performances
            .filter((p) => p.memberId === member.id)
            .sort((a, b) => a.date.localeCompare(b.date))
            .map((p) => ({
              date: formatDateShort(p.date),
              score: p.score,
              label: `${p.metricName} (${p.value} ${p.unit})`,
            }))
        : [],
    [db.performances, member]
  );

  type ClientHubId = 'today' | 'activities' | 'community' | 'space';
  const allHubs: {
    id: ClientHubId;
    label: string;
    mobileLabel: string;
    icon: React.ComponentType<{ className?: string }>;
    defaultView: ClientView;
    items: { id: ClientView; label: string; icon: React.ComponentType<{ className?: string }> }[];
  }[] = [
    {
      id: 'today',
      label: 'Aujourd’hui',
      mobileLabel: 'Accueil',
      icon: Home,
      defaultView: 'home',
      items: [{ id: 'home', label: 'Accueil', icon: Home }],
    },
    {
      id: 'activities',
      label: 'Activités',
      mobileLabel: 'Activités',
      icon: CalendarDays,
      defaultView: 'schedule',
      items: [
        { id: 'schedule', label: 'Planning', icon: CalendarDays },
        { id: 'clubs_map', label: 'Carte Clubs', icon: MapPin },
        { id: 'tournaments', label: 'Tournois', icon: Trophy },
        { id: 'challenges', label: 'Défis', icon: Flame },
        { id: 'catalog', label: 'Catalogue', icon: ShoppingBag },
      ],
    },
    {
      id: 'community',
      label: 'Communauté',
      mobileLabel: 'Social',
      icon: UsersRound,
      defaultView: 'groups',
      items: [
        { id: 'groups', label: 'Groupes', icon: UsersRound },
        { id: 'innovation', label: 'Labo', icon: Sparkles },
        { id: 'badges', label: 'Badges', icon: Award },
        { id: 'ads', label: 'Annonces', icon: Megaphone },
        { id: 'feedback', label: 'Avis', icon: MessageSquarePlus },
      ],
    },
    {
      id: 'space',
      label: 'Mon Espace',
      mobileLabel: 'Espace',
      icon: UserCog,
      defaultView: 'card',
      items: [
        { id: 'card', label: 'Ma Carte', icon: CreditCard },
        { id: 'training', label: 'Carnet', icon: Dumbbell },
        { id: 'progress', label: 'Suivi', icon: Activity },
        { id: 'enrollment', label: 'Dossier', icon: ShieldCheck },
        { id: 'public_preview', label: 'Vue publique', icon: Eye },
        { id: 'profile', label: 'Profil', icon: UserCog },
        { id: 'tutorial', label: 'Aide & Tuto', icon: GraduationCap },
        { id: 'about', label: 'Forslog & Contact', icon: Info },
      ],
    },
  ];
  const visibilityCfg = db.settings.featureVisibility;
  const hubs = useMemo(
    () =>
      allHubs
        .map((hub) => {
          const visibleItems = hub.items.filter((it) =>
            isFeatureVisibleForRole(visibilityCfg, 'client', it.id)
          );
          if (visibleItems.length === 0) return null;
          const nextDefault = visibleItems.some((it) => it.id === hub.defaultView)
            ? hub.defaultView
            : visibleItems[0].id;
          return { ...hub, defaultView: nextDefault, items: visibleItems };
        })
        .filter((h): h is (typeof allHubs)[number] => Boolean(h)),
    [allHubs, visibilityCfg]
  );

  useEffect(() => {
    if (
      activeView !== 'home' &&
      !isFeatureVisibleForRole(visibilityCfg, 'client', activeView)
    ) {
      onChangeView('home');
    }
  }, [activeView, visibilityCfg, onChangeView]);

  const activeHub =
    hubs.find((hub) => hub.items.some((item) => item.id === activeView)) || hubs[0] || allHubs[0];

  if (!member) {
    if (activeView === 'profile') {
      return (
        <div className="space-y-4 sm:space-y-5 pb-28 md:pb-8 w-full min-w-0">
          <ProfileManagerView
            currentRole="client"
            clubs={db.clubs}
            db={db}
            onOpenAuthModal={() => onOpenAuthModal?.()}
            onSwitchRole={(r) => onSwitchRole?.(r)}
            onOpenRoleAssistant={onOpenRoleAssistant}
            onToast={(msg, tone) => onNotify?.(msg, tone)}
          />
        </div>
      );
    }
    return (
      <div className="card-porcelain rounded-3xl p-6 text-center space-y-3">
        <p className="text-sm font-bold text-petrol-900 dark:text-white">
          Aucune fiche adhérent active pour le moment.
        </p>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Ouvrez votre profil pour gérer vos informations et votre statut.
        </p>
        <button
          type="button"
          onClick={() => onChangeView('profile')}
          className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-full bg-petrol-800 px-5 text-xs font-bold text-white hover:bg-petrol-700 cursor-pointer"
        >
          <UserCog className="h-4 w-4 text-apricot-400" />
          <span>Ouvrir mon Profil &amp; Rôles</span>
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4 sm:space-y-5 pb-28 md:pb-8 w-full min-w-0">
      {/* Calm 4-hub navigation with progressive disclosure */}
      <div className="flex flex-col gap-3 min-w-0">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between min-w-0">
          <nav
            aria-label="Navigation principale adhérent"
            className="hidden md:flex items-center gap-1 rounded-2xl border border-petrol-900/10 bg-white p-1 shadow-xs dark:border-white/10 dark:bg-petrol-900"
          >
            {hubs.map((hub) => {
              const Icon = hub.icon;
              const isHubActive = activeView !== 'notifications' && activeHub.id === hub.id;
              return (
                <button
                  key={hub.id}
                  type="button"
                  aria-current={isHubActive ? 'true' : undefined}
                  onClick={() => onChangeView(hub.defaultView)}
                  className={`relative inline-flex min-h-[40px] items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isHubActive
                      ? 'text-white'
                      : 'text-petrol-700 hover:text-petrol-950 dark:text-slate-200 dark:hover:text-white'
                  }`}
                >
                  {isHubActive && (
                    <motion.span
                      layoutId="client-hub-pill"
                      transition={{ duration: 0.22, ease: EASE_SMOOTH }}
                      className="absolute inset-0 rounded-xl bg-petrol-800 dark:bg-apricot-500/25"
                    />
                  )}
                  <Icon className={`relative z-10 h-4 w-4 shrink-0 ${isHubActive ? 'text-apricot-400' : ''}`} />
                  <span className="relative z-10">{hub.label}</span>
                </button>
              );
            })}
            <span className="mx-1 h-5 w-px bg-petrol-900/10 dark:bg-white/10" aria-hidden="true" />
            <button
              type="button"
              onClick={() => onChangeView('notifications')}
              aria-current={activeView === 'notifications' ? 'page' : undefined}
              className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-3.5 py-2 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeView === 'notifications'
                  ? 'bg-petrol-800 text-white'
                  : 'text-petrol-700 hover:text-petrol-950 dark:text-slate-200 dark:hover:text-white'
              }`}
            >
              <Bell className={`h-4 w-4 shrink-0 ${activeView === 'notifications' ? 'text-apricot-400' : ''}`} />
              <span>Alertes</span>
              {pendingSummary && pendingSummary.totalCount > 0 && (
                <span
                  data-icon-badge="true"
                  className={`inline-flex min-w-[18px] h-[18px] items-center justify-center rounded-full px-1 text-[10px] font-extrabold tabular-nums ${
                    pendingSummary.urgentCount > 0
                      ? 'bg-rose-600 text-white'
                      : pendingSummary.toValidateCount > 0
                      ? 'bg-apricot-500 text-petrol-950'
                      : 'bg-sky-600 text-white'
                  }`}
                >
                  {pendingSummary.totalCount}
                </span>
              )}
            </button>
          </nav>

          <div className="flex items-center justify-between gap-2 min-w-0">
            {selectableMembers.length > 1 ? (
              <select
                value={member.id}
                onChange={(e) => onChangeClientMember(e.target.value)}
                aria-label="Choisir le profil adhérent affiché"
                className="min-w-0 min-h-[44px] flex-1 sm:flex-none rounded-xl border border-petrol-900/15 bg-white px-3.5 py-2 text-sm font-medium text-petrol-900 dark:border-white/15 dark:bg-petrol-900 dark:text-slate-100"
              >
                {selectableMembers.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.fullName}
                  </option>
                ))}
              </select>
            ) : (
              <span className="inline-flex min-h-[44px] items-center rounded-xl border border-petrol-900/10 bg-petrol-50/70 px-3.5 text-sm font-semibold text-petrol-900 truncate dark:border-white/10 dark:bg-white/5 dark:text-slate-100">
                {member.fullName}
              </span>
            )}
            <button
              type="button"
              onClick={() => onChangeView('public_preview')}
              aria-label="Comme le public me voit"
              title="Comme le public me voit"
              className={`inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border px-3 text-xs font-bold transition-colors cursor-pointer shrink-0 ${
                activeView === 'public_preview'
                  ? 'border-emerald-600 bg-emerald-600 text-white'
                  : 'border-emerald-200 bg-emerald-50 text-emerald-900 hover:bg-emerald-100 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-200'
              }`}
            >
              <Eye className="h-4 w-4 shrink-0" />
              <span className="hidden sm:inline whitespace-nowrap">Vue publique</span>
            </button>
            <button
              type="button"
              onClick={() => onChangeView('notifications')}
              aria-label="Voir les alertes"
              aria-current={activeView === 'notifications' ? 'page' : undefined}
              className={`md:hidden relative inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border transition-colors cursor-pointer ${
                activeView === 'notifications'
                  ? 'border-petrol-800 bg-petrol-800 text-apricot-400'
                  : 'border-petrol-900/12 bg-white text-petrol-800 dark:border-white/12 dark:bg-petrol-900 dark:text-slate-200'
              }`}
            >
              <Bell className="h-5 w-5" />
              {pendingSummary && pendingSummary.totalCount > 0 && (
                <span
                  data-icon-badge="true"
                  className={`absolute -top-1 -end-1 inline-flex min-w-[18px] h-[18px] items-center justify-center rounded-full px-1 text-[10px] font-extrabold tabular-nums ${
                    pendingSummary.urgentCount > 0
                      ? 'bg-rose-600 text-white'
                      : pendingSummary.toValidateCount > 0
                      ? 'bg-apricot-500 text-petrol-950'
                      : 'bg-sky-600 text-white'
                  }`}
                >
                  {pendingSummary.totalCount}
                </span>
              )}
            </button>
            <PWAInstallButton compact />
          </div>
        </div>

        {/* Contextual sub-navigation showing only the active hub's 5–6 related views */}
        {activeView !== 'notifications' && activeHub.items.length > 1 && (
          <nav
            aria-label={`Sections ${activeHub.label}`}
            className="flex items-center gap-2 overflow-x-auto no-scrollbar -mx-1 px-1 pb-0.5"
          >
            {activeHub.items.map((item) => {
              const Icon = item.icon;
              const active = activeView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onChangeView(item.id)}
                  aria-current={active ? 'page' : undefined}
                  className={`inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-full px-3.5 py-2 text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                    active
                      ? 'bg-petrol-800 text-white shadow-xs dark:bg-apricot-500 dark:text-petrol-950'
                      : 'border border-petrol-900/10 bg-white text-petrol-800 hover:bg-petrol-50 dark:border-white/10 dark:bg-petrol-900 dark:text-slate-200 dark:hover:bg-white/10'
                  }`}
                >
                  <Icon className={`h-4 w-4 shrink-0 ${active ? 'text-apricot-400 dark:text-petrol-950' : 'text-apricot-600 dark:text-apricot-400'}`} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        )}
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={activeView}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.2, ease: EASE_SMOOTH }}
        >
          {activeView === 'home' && (
            <div className="space-y-6">
              {pendingSummary && onSelectPendingItem && pendingSummary.totalCount > 0 && (
                <PendingRequestsHomeBanner
                  summary={pendingSummary}
                  roleLabel="votre espace adhérent"
                  onSelectItem={onSelectPendingItem}
                />
              )}

              {/* All Active Matching Ads at the top of Client Homepage */}
              <ProfileHomeAds
                ads={db.ads}
                audience="client"
                clubId={member.clubId}
                heading="Partenaires & Annonces pour vous"
                onClickAd={onClickAd}
                onOpenAdDetail={onOpenAdDetail}
                onOpenAdsSpace={() => onChangeView('ads')}
              />

              {/* Hero Welcome Split */}
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-stretch">
                <div className="lg:col-span-7 relative overflow-hidden rounded-3xl border border-slate-200 dark:border-slate-800 min-h-[280px] flex flex-col justify-between">
                  <AutoImageCarousel
                    images={[club?.imageUrl || CLUB_IMAGES.centre, ...(club?.galleryUrls || [])]}
                    alt={club?.name || 'PulseClub'}
                    className="!absolute inset-0 h-full w-full"
                    imgClassName="h-full w-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/92 via-slate-950/60 to-slate-950/30" />
                  <ProfileBanner
                    tone="client"
                    label="Espace adhérent"
                    affiliation={affiliationLabel}
                    visibility="private"
                    visibilityLabel="Profil privé"
                    size="strip"
                    className="relative z-10 border-b border-white/15 backdrop-blur-sm"
                  />
                  <div className="relative z-10 p-6 sm:p-8 text-white">
                    <div className="flex items-center gap-2 text-xs text-apricot-200 font-medium drop-shadow-sm">
                      <img
                        referrerPolicy="no-referrer"
                        src={getClubLogo(club)}
                        alt={`Logo ${club?.name || 'PulseClub'}`}
                        className="h-7 w-7 rounded-full border border-white/80 bg-white object-cover shrink-0"
                      />
                      <span className="truncate">{affiliationLabel}</span>
                    </div>
                    <h1 className="mt-2 font-display text-2xl sm:text-4xl font-bold tracking-tight drop-shadow-sm [text-wrap:balance]">
                      Bonjour {member.fullName.split(' ')[0]}
                    </h1>
                    <p className="mt-2 max-w-md text-sm text-slate-100 drop-shadow-sm">
                      Formule {plan?.label} · Valide jusqu’au {formatDateShort(member.endDate)}. Réservez vos séances et suivez votre progression.
                    </p>
                    <div className="mt-5 flex flex-wrap gap-2.5">
                      <button
                        type="button"
                        onClick={() => onChangeView('enrollment')}
                        className="btn-amber rounded-full bg-apricot-500 px-5 py-2.5 text-sm font-bold text-petrol-950 hover:bg-apricot-400 transition-colors cursor-pointer"
                      >
                        Dossier &amp; Attestation
                      </button>
                      <button
                        type="button"
                        onClick={() => onChangeView('schedule')}
                        className="rounded-full bg-white/15 px-4 py-2.5 text-sm font-semibold text-white backdrop-blur-sm hover:bg-white/25 transition-colors cursor-pointer"
                      >
                        Réserver une séance
                      </button>
                      {onOpenMembershipRequest && (
                        <button
                          type="button"
                          onClick={onOpenMembershipRequest}
                          className="rounded-full bg-white/15 px-4 py-2.5 text-sm font-semibold text-white backdrop-blur-sm hover:bg-white/25 transition-colors cursor-pointer"
                        >
                          Coach &amp; Adhésion
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {/* Member Quick Summary */}
                <div className="lg:col-span-5 overflow-hidden rounded-3xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 flex flex-col justify-between">
                  <ProfileBanner
                    tone="client"
                    label="Adhérent"
                    affiliation={member.memberCode}
                    visibility="private"
                    visibilityLabel="Fiche privée"
                    size="compact"
                  />
                  <div className="flex-1 p-6 flex flex-col justify-between gap-5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                      {onEditMember ? (
                        <button
                          type="button"
                          onClick={() => {
                            setAvatarDraft(member.avatarUrl || '');
                            setAvatarModalOpen(true);
                          }}
                          title="Modifier la photo de profil"
                          aria-label="Modifier la photo de profil"
                          className="group relative shrink-0 rounded-full cursor-pointer"
                        >
                          <img
                            referrerPolicy="no-referrer"
                            src={getMemberAvatar(member)}
                            alt={member.fullName}
                            className="h-14 w-14 rounded-full object-cover ring-2 ring-apricot-400"
                          />
                          <span
                            aria-hidden="true"
                            className="absolute -bottom-0.5 -right-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-apricot-500 text-petrol-950 ring-2 ring-white dark:ring-slate-900 transition-transform group-hover:scale-110"
                          >
                            <Camera className="h-3 w-3" />
                          </span>
                        </button>
                      ) : (
                        <img
                          referrerPolicy="no-referrer"
                          src={getMemberAvatar(member)}
                          alt={member.fullName}
                          className="h-14 w-14 shrink-0 rounded-full object-cover ring-2 ring-apricot-400"
                        />
                      )}
                      <div className="min-w-0">
                        <p className="text-xs text-slate-500 dark:text-slate-400">Statut d’adhésion</p>
                        <div className="mt-1">
                          <StatusText status={member.status} />
                        </div>
                        <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">Code membre</p>
                        <p className="font-mono text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                          {member.memberCode}
                        </p>
                      </div>
                    </div>
                    <QrBadge code={member.memberCode} size={160} />
                  </div>

                  <div className="flex flex-wrap items-end justify-between gap-4 pt-4 border-t border-slate-100 dark:border-slate-800">
                    <div>
                      <p className="text-xs text-slate-500 dark:text-slate-400">Présence</p>
                      <p className="font-display text-lg sm:text-xl font-bold tabular-nums whitespace-nowrap text-slate-900 dark:text-slate-100">
                        {attendanceRate}%
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-500 dark:text-slate-400">Perf.</p>
                      <p className="font-display text-lg sm:text-xl font-bold tabular-nums whitespace-nowrap text-petrol-800 dark:text-apricot-400">
                        {member.performanceScore}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-500 dark:text-slate-400">Prépayé</p>
                      <p className="font-display text-lg sm:text-xl font-bold tabular-nums whitespace-nowrap text-slate-900 dark:text-slate-100">
                        {card ? formatCurrency(card.balance, currency) : '—'}
                      </p>
                    </div>
                  </div>
                  </div>
                </div>
              </div>

              {/* Animated Editorial Widgets — Personal Member Snapshot */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4 min-w-0">
                <AnimatedWaveFillCard
                  label="Assiduité"
                  percent={attendanceRate}
                  subLabel="Présences cumulées"
                  tone="orange"
                  onClick={() => onChangeView('training')}
                />
                <DotMatrixPercentCard
                  percent={Math.min(100, Math.round(member.performanceScore))}
                  title="Score perf."
                  icon={Activity}
                  onClick={() => onChangeView('challenges')}
                />
                <PulseWaveMicroCard
                  value={String(member.performanceScore)}
                  unit="Indice forme"
                  points={[36, 62, 44, 78, 52, 86, 60, Math.min(98, Math.max(25, member.performanceScore))]}
                  onClick={() => onChangeView('training')}
                />
                <AnimatedWaveFillCard
                  label="Carte prépayée"
                  percent={card ? Math.min(100, Math.max(12, Math.round((card.balance / 10000) * 100))) : 12}
                  subLabel={card ? formatCurrency(card.balance, currency) : 'À activer'}
                  tone="gargoyle"
                  onClick={() => onChangeView('card')}
                />
              </div>

              {myEvents.length > 0 && (
                <EditorialTicketCard
                  eyebrow="Prochaine séance"
                  primaryTitle={myEvents[0].title}
                  secondaryMeta={`${myEvents[0].date} · ${myEvents[0].startTime}–${myEvents[0].endTime}`}
                  location={`${myEvents[0].discipline} · ${myEvents[0].room}`}
                  ctaLabel="Planning"
                  onCta={() => onChangeView('schedule')}
                />
              )}

              {/* Assigned Personal Coach Summary */}
              {personalCoach && (
                <div className="rounded-3xl border border-emerald-200 bg-emerald-50/75 p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3 dark:border-emerald-500/30 dark:bg-emerald-950/25">
                  <div className="space-y-0.5 min-w-0">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                      Mon coach personnel
                    </p>
                    <p className="font-display text-base font-bold text-petrol-950 dark:text-white truncate">
                      {personalCoach.name}
                    </p>
                    <p className="text-xs text-emerald-900/80 dark:text-emerald-200/80">
                      {personalCoach.specialties.join(', ')}
                      {personalCoach.phone ? ` · ${personalCoach.phone}` : ''}
                    </p>
                  </div>
                  {onOpenMembershipRequest && (
                    <button
                      type="button"
                      onClick={onOpenMembershipRequest}
                      className="min-h-[38px] rounded-full border border-emerald-300 bg-white px-4 text-xs font-bold text-emerald-900 hover:bg-emerald-50 dark:border-emerald-500/40 dark:bg-slate-900 dark:text-emerald-200 cursor-pointer"
                    >
                      Gérer / nouvelle demande
                    </button>
                  )}
                </div>
              )}

              {/* Behavioral Wellbeing Strip: Dividende Sérénité, Pause Dignité, Peak-End 5s & Calm Mode */}
              <WellbeingStrip db={db} member={member} onNotify={onNotify} />

              {/* Fresh Start Intention Board & Zeigarnik Curiosity Loop */}
              <ZeigarnikFreshStartCard
                memberVisits={
                  db.attendance.filter((a) => a.memberId === member.id && a.status === 'present')
                    .length
                }
                joyState={joyState}
                onSelectIntention={(id) => {
                  playJoyChime('sparkle');
                  updateJoyState((prev) => ({
                    ...prev,
                    freshStartWeekKey: getIsoWeekKey(new Date()),
                    freshStartIntentionId: id,
                  }));
                  onNotify?.('Intention enregistrée — belle semaine en douceur.', 'success');
                }}
                onOpenWheel={() => setWheelOpen(true)}
                onOpenJoySection={(section) => {
                  setPendingJoyTarget({ tab: 'joy_lab', section });
                  onChangeView('innovation');
                }}
              />

              {/* Season / Event Theme Banner */}
              <SeasonBanner
                activeTheme={db.settings.seasonTheme}
                onChangeTheme={onChangeSeasonTheme}
              />

              {/* Petrol Progress Hero Card + 2x2 Illustrated Bento Grid (matching reference left screen) */}
              <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 items-start">
                <div className="lg:col-span-5 space-y-5 min-w-0">
                  <PetrolProgressHeroCard
                    title={`Bravo ${member.fullName.split(' ')[0]}, objectif presque atteint`}
                    subtitle={`${myEvents.length} séance${myEvents.length > 1 ? 's' : ''} réservée${myEvents.length > 1 ? 's' : ''} cette semaine · ${attendanceRate}% d’assiduité`}
                    percent={
                      member.sessionsGoalPerWeek > 0
                        ? Math.min(100, (myEvents.length / member.sessionsGoalPerWeek) * 100)
                        : 80
                    }
                    rightBadgeLabel="semaine"
                    ctaLabel="Voir planning"
                    onCta={() => onChangeView('schedule')}
                  />

                  <BentoScheduleWidget
                    heading="Votre journée"
                    items={[
                      {
                        id: 'bento-training',
                        title: 'Séances & Places',
                        meta: `${db.events.length} créneaux`,
                        tone: 'white',
                        onClick: () => onChangeView('schedule'),
                      },
                      {
                        id: 'bento-groups',
                        title: 'Groupes & Cercles',
                        meta: `${(db.groups || []).length} groupes`,
                        tone: 'peach',
                        imageUrl: THEME_ASSETS.groups,
                        onClick: () => onChangeView('groups'),
                      },
                      {
                        id: 'bento-feedback',
                        title: 'Donner un avis',
                        meta: 'Signalement & idée',
                        tone: 'peach',
                        imageUrl: THEME_ASSETS.feedback,
                        onClick: () => onChangeView('feedback'),
                      },
                      {
                        id: 'bento-more',
                        title: 'Voir plus',
                        meta: `+${tournaments.length} tournois`,
                        tone: 'petrol',
                        onClick: () => onChangeView('tournaments'),
                      },
                    ]}
                  />
                </div>

                <div className="lg:col-span-7 min-w-0">
                  <TactileGoalCard
                    kicker="Objectif hebdomadaire"
                    bigPrimary={`${Math.min(myEvents.length, Math.max(member.sessionsGoalPerWeek, myEvents.length))}/${member.sessionsGoalPerWeek}`}
                    bigUnit="séances"
                    spentLabel="Réservées"
                    spentValue={`${myEvents.length} séance${myEvents.length > 1 ? 's' : ''}`}
                    leftLabel="Restant"
                    leftValue={`${Math.max(0, member.sessionsGoalPerWeek - myEvents.length)} séance${Math.max(0, member.sessionsGoalPerWeek - myEvents.length) > 1 ? 's' : ''}`}
                    goalLabel="Assiduité"
                    goalValue={`${attendanceRate}%`}
                    quotaLabel="Solde"
                    quotaValue={card ? formatCurrency(card.balance, currency) : formatCurrency(0, currency)}
                    feedbackText={
                      myEvents.length >= member.sessionsGoalPerWeek
                        ? 'Bravo ! Votre objectif de la semaine est atteint.'
                        : `Encore ${member.sessionsGoalPerWeek - myEvents.length} séance(s) pour valider votre objectif hebdomadaire.`
                    }
                    progressRatio={member.sessionsGoalPerWeek > 0 ? Math.min(1, myEvents.length / member.sessionsGoalPerWeek) : 0}
                    rewardTitle="Badge Régularité Alger"
                    rewardText="Kibo vous félicite pour votre constance. Gardez le rythme !"
                  />
                </div>

                {/* Next bookings */}
                <div className="lg:col-span-12 rounded-3xl border border-petrol-900/8 bg-white p-5 sm:p-6 dark:border-white/10 dark:bg-petrol-900">
                  <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between mb-4">
                    <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                      Mes prochaines séances &amp; tournois ({myEvents.length})
                    </h2>
                    <button
                      type="button"
                      onClick={() => onChangeView('schedule')}
                      className="self-start sm:self-auto text-xs font-medium text-petrol-800 hover:text-petrol-900 dark:text-apricot-400 whitespace-nowrap cursor-pointer"
                    >
                      Explorer le planning
                    </button>
                  </div>
                  {myEvents.length === 0 ? (
                    <p className="py-6 text-sm text-slate-500 dark:text-slate-400">
                      Aucune réservation active. Choisissez un créneau selon vos disciplines préférées.
                    </p>
                  ) : (
                    <div className="divide-y divide-slate-100 dark:divide-slate-800">
                      {myEvents.map((ev) => (
                        <div key={ev.id} className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          <div>
                            <p className="text-xs text-slate-500 dark:text-slate-400">
                              {formatDateShort(ev.date)} · {ev.startTime} – {ev.endTime} · {ev.discipline}
                            </p>
                            <p className="font-medium text-sm text-slate-900 dark:text-slate-100 mt-0.5">
                              {ev.title}
                            </p>
                            <p className="text-xs text-slate-500 dark:text-slate-400">
                              {(clubMap[ev.clubId] || '').replace('PulseClub ', '')} · {ev.room}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => onToggleRegister(ev.id, member.id)}
                            className="self-start sm:self-center min-h-[40px] rounded-full border border-slate-200 px-4 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 cursor-pointer"
                          >
                            Annuler
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Independent Coach Stages & Masterclasses matching member disciplines */}
              {(db.masterclasses || []).filter(
                (mc) =>
                  mc.status === 'publiee' &&
                  member.disciplines.some((d) => d.toLowerCase() === mc.discipline.toLowerCase())
              ).length > 0 && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="font-display text-base font-bold text-petrol-900 dark:text-white flex items-center gap-1.5">
                      <Sparkles className="h-4 w-4 text-apricot-500" />
                      Stages & Masterclasses suggérés pour vous
                    </h2>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {(db.masterclasses || [])
                      .filter(
                        (mc) =>
                          mc.status === 'publiee' &&
                          member.disciplines.some((d) => d.toLowerCase() === mc.discipline.toLowerCase())
                      )
                      .map((mc) => {
                        const theme = getDisciplineColor(mc.discipline);
                        const interested = mc.interestedMemberIds.includes(member.id);
                        return (
                          <div
                            key={mc.id}
                            style={theme.borderLeftStyle}
                            className="rounded-2xl border border-l-4 border-slate-200 bg-white p-4 space-y-2 dark:border-slate-700 dark:bg-petrol-900/70"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${theme.badgeClass}`}>
                                {mc.format} · {mc.discipline}
                              </span>
                              <span className="font-mono text-xs font-bold text-petrol-900 dark:text-apricot-400">
                                {formatCurrency(mc.priceDzd, currency)}
                              </span>
                            </div>
                            <p className="text-sm font-bold text-slate-900 dark:text-white">{mc.title}</p>
                            <p className="text-xs text-slate-500 dark:text-slate-400">
                              Coach {mc.coachName} · {formatDateShort(mc.date)} ({mc.startTime}–{mc.endTime})
                            </p>
                            <button
                              type="button"
                              onClick={() => onToggleMasterclassInterestMember?.(mc.id, member.id)}
                              className={`min-h-[38px] rounded-xl px-3.5 text-xs font-bold cursor-pointer transition ${
                                interested
                                  ? 'bg-emerald-600 text-white'
                                  : 'bg-petrol-800 text-white hover:bg-petrol-700'
                              }`}
                            >
                              {interested ? 'Intéressé(e) ✓' : 'Je suis intéressé(e)'}
                            </button>
                          </div>
                        );
                      })}
                  </div>
                </div>
              )}
            </div>
          )}

          {activeView === 'clubs_map' && (
            <ClubsMapView
              db={db}
              heading="Trouvez & choisissez votre club sur la carte"
              subtitle="Recherchez votre quartier ou activez le GPS pour voir tous les clubs disponibles selon votre endroit et démarrer votre adhésion."
              primaryActionLabel="Adhérer à ce club"
              onSelectClubToJoin={(selectedClub) => {
                setPendingJoinClubId(selectedClub.id);
                onNotify?.(
                  `Club présélectionné : ${selectedClub.name}. Complétez votre dossier d’inscription.`,
                  'info'
                );
                onChangeView('enrollment');
              }}
            />
          )}

          {activeView === 'schedule' && (
            <div className="space-y-6">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-slate-100">
                    Choisir mes séances &amp; disciplines
                  </h1>
                  <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                    Calendrier interactif, jours fériés d’Algérie et places libres en direct.
                  </p>
                </div>

                <div className="flex items-center gap-1 rounded-full border border-slate-200 bg-white p-1 w-fit dark:border-slate-800 dark:bg-slate-900">
                  <button
                    type="button"
                    onClick={() => setScheduleMode('timeline')}
                    className={`min-h-[38px] rounded-full px-4 text-xs font-semibold cursor-pointer transition-colors ${
                      scheduleMode === 'timeline'
                        ? 'bg-slate-900 text-white dark:bg-petrol-600'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    Timeline
                  </button>
                  <button
                    type="button"
                    onClick={() => setScheduleMode('table')}
                    className={`min-h-[38px] rounded-full px-4 text-xs font-semibold cursor-pointer transition-colors ${
                      scheduleMode === 'table'
                        ? 'bg-slate-900 text-white dark:bg-petrol-600'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    Tableau des places
                  </button>
                </div>
              </div>

              <HorizontalPillCalendar
                selectedDate={selectedDay}
                onSelectDate={setSelectedDay}
                events={db.events}
                holidays={db.holidays}
                includeAllOption
                onOpenMonthPicker={() => setMonthPickerOpen(true)}
                primaryCtaLabel="Rappel / Avis"
                onPrimaryCta={() => onChangeView('feedback')}
              />

              <AdSlotBanner
                ads={db.ads}
                placement="schedule_strip"
                audience="client"
                clubId={member.clubId}
                onClickAd={onClickAd}
                onOpenAdDetail={onOpenAdDetail}
                onOpenAdsSpace={() => onChangeView('ads')}
              />

              {selectedHoliday && (
                <div className="rounded-3xl border border-amber-300 bg-amber-50/90 p-4 dark:border-amber-600/60 dark:bg-amber-950/35 flex items-start gap-2.5 text-xs text-amber-900 dark:text-amber-100">
                  <Flag className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-bold">
                      {selectedHoliday.title} · {selectedHoliday.scope === 'national' ? 'Jour férié Algérie' : 'Fermeture club'}
                    </p>
                    <p className="mt-0.5">
                      {db.clubs
                        .map((c) => `${c.name.replace('PulseClub ', '')}: ${getClubHolidayStatus(c, selectedHoliday).label}`)
                        .join(' · ')}
                    </p>
                  </div>
                </div>
              )}

              {/* Multi-Discipline Selector & Conflict-Free Auto-Composer */}
              <div className="rounded-3xl border border-slate-200 bg-white p-4 sm:p-5 space-y-3 dark:border-slate-800 dark:bg-petrol-900/70">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="text-sm font-bold text-petrol-900 dark:text-white flex items-center gap-1.5">
                      <Sparkles className="h-4 w-4 text-apricot-500" />
                      Mes disciplines (multidiscipline sans chevauchement)
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {member.disciplines.length} discipline(s) active(s) · {myEvents.length} séance(s) réservée(s) · Les conflits horaires sont bloqués automatiquement.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setOnlyMyDisciplines((v) => !v)}
                      className={`min-h-[36px] rounded-full border px-3.5 text-xs font-bold cursor-pointer transition ${
                        onlyMyDisciplines
                          ? 'border-petrol-800 bg-petrol-800 text-white dark:border-apricot-500 dark:bg-apricot-500 dark:text-petrol-950'
                          : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                      }`}
                    >
                      {onlyMyDisciplines ? 'Mes disciplines uniquement ✓' : 'Filtrer mes disciplines'}
                    </button>
                    {conflictFreePlan.recommended.length > 0 && (
                      <button
                        type="button"
                        onClick={() =>
                          onBookConflictFreePack?.(
                            member.id,
                            conflictFreePlan.recommended.map((e) => e.id)
                          )
                        }
                        className="btn-amber min-h-[36px] rounded-full bg-apricot-500 px-3.5 text-xs font-bold text-petrol-950 hover:bg-apricot-400 cursor-pointer"
                      >
                        Auto-réserver {conflictFreePlan.recommended.length} séance(s) sans conflit
                      </button>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {availableDisciplines.map((disc) => {
                    const active = member.disciplines.includes(disc);
                    const theme = getDisciplineColor(disc);
                    return (
                      <button
                        key={disc}
                        type="button"
                        onClick={() => {
                          const next = active
                            ? member.disciplines.filter((d) => d !== disc)
                            : [...member.disciplines, disc];
                          onUpdateMemberDisciplines?.(member.id, next);
                        }}
                        className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                          active
                            ? theme.legendActiveClass
                            : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50 dark:bg-slate-900 dark:text-slate-200 dark:border-slate-700'
                        }`}
                      >
                        <span className={`h-2 w-2 rounded-full ${active ? 'bg-white' : theme.dotClass}`} />
                        <span>{disc}</span>
                      </button>
                    );
                  })}
                </div>

                {conflictFreePlan.skippedConflicts.length > 0 && (
                  <p className="text-[11px] font-semibold text-amber-800 dark:text-amber-300">
                    {conflictFreePlan.skippedConflicts.length} séance(s) écartée(s) automatiquement pour éviter un chevauchement horaire.
                  </p>
                )}
              </div>

              {scheduleMode === 'timeline' ? (
                <AnimatedSessionTimeline
                  events={timelineEvents}
                  allEvents={db.events}
                  clubs={db.clubs}
                  members={db.members}
                  currency={currency}
                  mode="client"
                  activeMemberId={member.id}
                  onAction={(ev) => onToggleRegister(ev.id, member.id)}
                />
              ) : (
                <AvailableSessionsTable
                  db={db}
                  mode="client"
                  activeMemberId={member.id}
                  onAction={(ev) => onToggleRegister(ev.id, member.id)}
                />
              )}
            </div>
          )}

          {activeView === 'tournaments' && (
            <div className="space-y-8">
              <TournamentsView
                db={db}
                readOnly
                onClickAd={onClickAd}
                onOpenAdDetail={onOpenAdDetail}
                onOpenAdsSpace={() => onChangeView('ads')}
              />

              <div className="space-y-4">
                <div>
                  <h2 className="font-display text-lg font-bold text-slate-900 dark:text-slate-100">
                    Inscriptions ouvertes aux compétitions
                  </h2>
                  <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
                    Réservez votre place seul ou en équipe dans nos prochaines épreuves.
                  </p>
                </div>
                <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
                  {tournaments.map((t) => {
                    const booked = t.registeredMemberIds.includes(member.id);
                    return (
                      <div
                        key={t.id}
                        className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 flex flex-col"
                      >
                        <div className="relative h-44 w-full">
                          <SafeImage
                            src={t.imageUrl || CLUB_IMAGES.tournament}
                            alt={t.title}
                            className="h-full w-full object-cover"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/35 to-transparent" />
                          <div className="absolute bottom-3 left-4 right-4 text-white">
                            <p className="text-xs text-amber-300 font-medium">{t.discipline} · {t.tournamentFormat}</p>
                            <h3 className="font-display text-lg font-bold">{t.title}</h3>
                          </div>
                        </div>
                        <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                          <div className="space-y-1.5 text-sm text-slate-600 dark:text-slate-300">
                            <p>{formatDateShort(t.date)} · {t.startTime} – {t.endTime}</p>
                            <p>{clubMap[t.clubId]} · {t.room}</p>
                            {t.prizePool && (
                              <p className="text-xs font-medium text-amber-700 dark:text-amber-400">
                                Récompense : {t.prizePool}
                              </p>
                            )}
                          </div>
                          <div className="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-slate-800">
                            <span className="font-mono text-xs tabular-nums text-slate-500">
                              {t.registeredMemberIds.length}/{t.capacity} inscrits · {formatCurrency(t.extraPrice, currency)}
                            </span>
                            <button
                              type="button"
                              onClick={() => onToggleRegister(t.id, member.id)}
                              className={`btn-ghibli rounded-lg px-4 py-2 text-xs font-medium cursor-pointer ${
                                booked
                                  ? 'border border-petrol-800 text-petrol-800 dark:text-apricot-400'
                                  : 'bg-slate-900 text-white hover:bg-slate-800 dark:bg-petrol-600 dark:hover:bg-petrol-500'
                              }`}
                            >
                              {booked ? 'Inscrit · Se retirer' : 'Participer'}
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {activeView === 'card' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                <div className="lg:col-span-6 space-y-5">
                  <div className="rounded-3xl bg-gradient-to-br from-slate-900 via-slate-800 to-petrol-900 p-6 sm:p-7 text-white shadow-lg">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-xs text-apricot-200">Carte membre multi-clubs &amp; prépayée</p>
                        <h2 className="mt-1 font-display text-xl font-bold">{member.fullName}</h2>
                      </div>
                      <span className="font-mono text-xs text-apricot-100 shrink-0">{member.memberCode}</span>
                    </div>

                    <div className="mt-6 flex flex-col sm:flex-row sm:items-end justify-between gap-5">
                      <div>
                        <p className="text-xs text-slate-300">Solde prépayé disponible</p>
                        <p className="mt-1 font-display text-3xl font-bold tabular-nums">
                          {card ? formatCurrency(card.balance, currency) : formatCurrency(0, currency)}
                        </p>
                        {card && (
                          <p className="mt-1 font-mono text-xs text-slate-300">{card.code}</p>
                        )}
                      </div>
                      <DynamicQrPass
                        code={card?.code || member.memberCode}
                        holderName={member.fullName}
                        size={172}
                      />
                    </div>
                  </div>

                  {card && card.status === 'active' && (
                    <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                      <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100 mb-3">
                        Recharge rapide
                      </h3>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                        {[2000, 5000, 10000].map((amt) => (
                          <button
                            key={amt}
                            type="button"
                            onClick={() => onRechargeSelf(card.id, amt)}
                            className="min-h-[46px] rounded-xl border border-slate-300 text-sm font-mono font-semibold text-slate-800 hover:border-petrol-800 hover:text-petrol-800 dark:border-slate-700 dark:text-slate-200 cursor-pointer"
                          >
                            +{formatCurrency(amt, currency)}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                <div className="lg:col-span-6 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                  <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100 mb-3">
                    Historique de mes paiements
                  </h3>
                  <div className="divide-y divide-slate-100 dark:divide-slate-800">
                    {db.payments
                      .filter((p) => p.memberId === member.id)
                      .sort((a, b) => b.date.localeCompare(a.date))
                      .map((p) => (
                        <div key={p.id} className="py-3 flex items-center justify-between gap-4 text-sm">
                          <div>
                            <p className="font-medium text-slate-900 dark:text-slate-100">{p.description}</p>
                            <p className="text-xs text-slate-500 dark:text-slate-400">
                              {formatDateTime(p.date)} · {p.method === 'cash' ? 'Espèces' : 'Prépayée'}
                            </p>
                          </div>
                          <span className="font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                            {formatCurrency(p.amount, currency)}
                          </span>
                        </div>
                      ))}
                  </div>
                </div>
              </div>

              {/* Loyalty & Referral Assistant */}
              {onApplyReferral && onRedeemReward && (
                <LoyaltyPanel
                  db={db}
                  member={member}
                  onApplyReferral={onApplyReferral}
                  onRedeemReward={onRedeemReward}
                  onToast={(msg, tone) => onNotify?.(msg, tone)}
                />
              )}

              {/* Family Subscription & Shared Prepaid Balance */}
              {onAddFamilyMember && onRemoveFamilyMember && onUpdateFamilyCap && (
                <FamilyPanel
                  familyMembers={db.familyMembers || []}
                  monthlyCap={db.familyMonthlyCap ?? 15000}
                  card={card}
                  currency={db.settings.currency}
                  onAddFamilyMember={onAddFamilyMember}
                  onRemoveFamilyMember={onRemoveFamilyMember}
                  onUpdateMonthlyCap={onUpdateFamilyCap}
                />
              )}
            </div>
          )}

          {activeView === 'progress' && (
            <div className="space-y-5">
              <div>
                <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-slate-100">
                  Mes performances &amp; assiduité
                </h1>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                  Objectif : {member.sessionsGoalPerWeek} séances par semaine · Taux de présence : {attendanceRate}%
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 dark:border-slate-800 dark:bg-slate-900">
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100 mb-4">
                  Évolution du score performance
                </h2>
                {myPerf.length === 0 ? (
                  <p className="py-10 text-center text-sm text-slate-500">
                    Aucune évaluation coach saisie pour le moment.
                  </p>
                ) : (
                  <div className="h-60 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={myPerf}>
                        <XAxis dataKey="date" stroke={dark ? '#94A3B8' : '#64748B'} fontSize={12} axisLine={false} tickLine={false} />
                        <YAxis domain={[0, 100]} stroke={dark ? '#94A3B8' : '#64748B'} fontSize={12} axisLine={false} tickLine={false} />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: dark ? '#0F172A' : '#FFFFFF',
                            borderColor: dark ? '#334155' : '#E2E8F0',
                            borderRadius: '12px',
                            fontSize: '12px',
                          }}
                        />
                        <Line type="monotone" dataKey="score" stroke="#F88324" strokeWidth={2.5} dot={{ r: 4, fill: '#F88324' }} />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </div>
            </div>
          )}

          {activeView === 'notifications' && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-slate-100">
                  Notifications &amp; Rappels intelligents
                </h1>
                <div className="flex flex-wrap items-center gap-2">
                  {pushPerm !== 'unsupported' && (
                    <button
                      type="button"
                      onClick={async () => {
                        const next = await requestBrowserNotificationPermission();
                        setPushPerm(next);
                        if (next === 'granted') {
                          onNotify?.('Notifications navigateur activées.', 'success');
                        } else if (next === 'denied') {
                          onNotify?.('Autorisation refusée dans le navigateur.', 'info');
                        }
                      }}
                      className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-bold cursor-pointer ${
                        pushPerm === 'granted'
                          ? 'border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-500/40 dark:bg-emerald-950/30 dark:text-emerald-200'
                          : 'border-petrol-200 bg-white text-petrol-900 dark:border-white/15 dark:bg-white/5 dark:text-white'
                      }`}
                    >
                      <BellRing className="h-3.5 w-3.5" />
                      <span>{pushPerm === 'granted' ? 'Push actif' : 'Activer alertes push'}</span>
                    </button>
                  )}
                  {onScanSmartReminders && (
                    <button
                      type="button"
                      onClick={() => onScanSmartReminders(member.id)}
                      className="btn-amber inline-flex items-center gap-1.5 rounded-full bg-apricot-500 px-3.5 py-1.5 text-xs font-bold text-petrol-950 cursor-pointer"
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      <span>Analyser mes rappels</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={onMarkAllNotificationsRead}
                    className="text-xs font-medium text-petrol-800 dark:text-apricot-400 cursor-pointer px-2"
                  >
                    Tout marquer lu
                  </button>
                </div>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white divide-y divide-slate-100 dark:border-slate-800 dark:bg-slate-900 dark:divide-slate-800">
                {(() => {
                  const clientNotifications = [...(notifications ?? [])].sort((a, b) =>
                    b.createdAt.localeCompare(a.createdAt)
                  );
                  if (clientNotifications.length === 0) {
                    return (
                      <div className="py-10 text-center text-sm text-slate-500 dark:text-slate-400">
                        <Bell className="h-6 w-6 mx-auto mb-2 opacity-40" />
                        Aucune notification pour votre espace adhérent.
                      </div>
                    );
                  }
                  return clientNotifications.map((n) => (
                    <div
                      key={n.id}
                      className={`p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                        n.read ? 'opacity-75' : 'bg-petrol-50/30 dark:bg-petrol-900/15'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="text-xs text-slate-500 font-mono">{formatDateTime(n.createdAt)}</p>
                        <p className="font-medium text-sm text-slate-900 dark:text-slate-100 mt-0.5">{n.title}</p>
                        <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">{n.message}</p>
                      </div>
                      {!n.read && onMarkNotificationRead && (
                        <button
                          type="button"
                          onClick={() => onMarkNotificationRead(n.id)}
                          className="shrink-0 self-start sm:self-center rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 cursor-pointer"
                        >
                          Marquer lu
                        </button>
                      )}
                    </div>
                  ));
                })()}
              </div>
            </div>
          )}
          {activeView === 'groups' && (
            <GroupsView
              db={db}
              role="client"
              activeMemberId={member.id}
              authorName={member.fullName}
              onCreateGroup={onCreateGroup}
              onDeleteGroup={onDeleteGroup}
              onToggleJoinGroup={onToggleJoinGroup}
              onClickAd={onClickAd}
              onOpenAdDetail={onOpenAdDetail}
              onOpenAdsSpace={() => onChangeView('ads')}
            />
          )}

          {activeView === 'feedback' && (
            <FeedbackView
              db={db}
              role="client"
              authorName={member.fullName}
              authorId={member.id}
              activeClubId={member.clubId}
              onAddFeedback={onAddFeedback}
              onUpdateFeedback={onUpdateFeedback}
            />
          )}

          {activeView === 'enrollment' && (
            <EnrollmentView
              db={db}
              role="client"
              activeMemberId={member.id}
              userEmail={member.email}
              initialClubId={pendingJoinClubId}
              onConsumeInitialClub={() => setPendingJoinClubId(null)}
              reviewerName={club?.managerName || 'Direction Club'}
              onSubmitEnrollment={onSubmitEnrollment}
              onReviewEnrollment={onReviewEnrollment}
              onOpenMembershipRequest={onOpenMembershipRequest}
            />
          )}

          {activeView === 'badges' && (
            <BadgesView db={db} role="client" activeMemberId={member.id} />
          )}

          {activeView === 'ads' && (
            <AdsView
              db={db}
              role="client"
              userEmail={member.email}
              defaultAdvertiserName={member.fullName}
              initialEditAdId={initialEditAdId}
              onConsumeInitialEdit={onConsumeInitialEdit}
              onCreateAd={onCreateAd}
              onUpdateAd={onUpdateAd}
              onDeleteAd={onDeleteAd}
              onModerateAd={onModerateAd}
              onClickAd={onClickAd}
              onOpenAdDetail={onOpenAdDetail}
              onNotify={onNotify}
            />
          )}

          {activeView === 'catalog' && (
            <CatalogView
              db={db}
              role="client"
              onSaveLocalItem={(item) => onSaveCatalogItem?.(item)}
              onDeleteLocalItem={(id) => onDeleteCatalogItem?.(id)}
              onCompleteOrder={onCompleteCatalogOrder}
              onUpdateOrderStatus={onUpdateCatalogOrderStatus}
              onRequestAuth={() => onOpenAuthModal?.()}
              onToast={(msg, tone) => onNotify?.(msg, tone)}
            />
          )}

          {activeView === 'training' &&
            onAddTrainingPlan &&
            onToggleTrainingPlan &&
            onDeleteTrainingPlan &&
            onAddPr &&
            onDeletePr &&
            onAddCoachNote && (
              <TrainingLogView
                db={db}
                role="client"
                activeMember={member}
                actorName={member.fullName}
                onAddPlanItem={onAddTrainingPlan}
                onTogglePlanItem={onToggleTrainingPlan}
                onDeletePlanItem={onDeleteTrainingPlan}
                onAddPr={onAddPr}
                onDeletePr={onDeletePr}
                onAddNote={onAddCoachNote}
              />
            )}

          {activeView === 'challenges' && onClaimChallenge && (
            <ChallengesView
              db={db}
              activeMember={member}
              onClaimChallenge={onClaimChallenge}
            />
          )}

          {activeView === 'innovation' && (
            <InnovationHubView
              db={db}
              role="client"
              activeMember={member}
              onCreateMatchProposal={(p) => onCreateMatchProposal?.(p)}
              onConfirmMatchProposal={(id) => onConfirmMatchProposal?.(id)}
              onUpdateHappyHour={(cfg) => onUpdateHappyHour?.(cfg)}
              onQuickRenewMember={(id, days) => onQuickRenewMember?.(id, days)}
              onGrantBonusPoints={(id, pts) => onGrantBonusPoints?.(id, pts)}
              onCompleteChronoSession={(title, dur) => onCompleteChronoSession?.(title, dur)}
              onToggleCourtReservation={(payload) => onToggleCourtReservation?.(payload)}
              onClaimPassportTier={(tierId, title, rewardPts) =>
                onClaimPassportTier?.(tierId, title, rewardPts)
              }
              onLogEcoWatts={onLogEcoWatts}
              onCreatePact={onCreatePact}
              onProgressPact={onProgressPact}
              onResolvePact={onResolvePact}
              onUpdateBodyZone={onUpdateBodyZone}
              onResetBodyRecovery={onResetBodyRecovery}
              onSealCapsule={onSealCapsule}
              onOpenCapsule={onOpenCapsule}
              onRollMutantRule={onRollMutantRule}
              onActivateMutantRule={onActivateMutantRule}
              onRefreshFlashSlots={onRefreshFlashSlots}
              onClaimFlashSlot={onClaimFlashSlot}
              initialTab={pendingJoyTarget?.tab}
              initialJoySection={pendingJoyTarget?.section}
            />
          )}

          {activeView === 'tutorial' && (
            <TutorialHubView
              role="client"
              onNavigateClient={(v) => onChangeView(v)}
            />
          )}

          {activeView === 'public_preview' && (
            <PublicProfilePreview
              db={db}
              role="client"
              initialCoachId={initialPublicCoachId}
              onConsumeInitialCoach={onConsumeInitialPublicCoach}
              onBack={() => onChangeView('home')}
              onOpenAds={() => onChangeView('ads')}
              onRequestCoach={onRequestCoach}
              onNotify={onNotify}
            />
          )}

          {activeView === 'about' && (
            <AboutForslogView onNotify={onNotify} />
          )}

          {activeView === 'profile' && (
            <ProfileManagerView
              currentRole="client"
              clubs={db.clubs}
              db={db}
              onOpenAuthModal={() => onOpenAuthModal?.()}
              onSwitchRole={(r) => onSwitchRole?.(r)}
              onOpenRoleAssistant={onOpenRoleAssistant}
              onToast={(msg, tone) => onNotify?.(msg, tone)}
            />
          )}
        </motion.div>
      </AnimatePresence>

      {/* Floating thumb-zone dock aligned with the 4 member hubs + quick action */}
      <MobileDock
        ariaLabel="Navigation mobile client"
        items={hubs.map((hub) => ({
          id: hub.id,
          label: hub.mobileLabel,
          icon: hub.icon,
        }))}
        activeId={activeView === 'notifications' ? '' : activeHub.id}
        onSelect={(hubId) => {
          const target = hubs.find((h) => h.id === hubId);
          if (target) onChangeView(target.defaultView);
        }}
        onCenterAction={() => onChangeView('card')}
        centerActionLabel="Ouvrir ma carte et mon QR pass"
      />

      {/* Quick Month / Date Jump Modal for Infinite Calendar */}
      <Modal
        open={monthPickerOpen}
        onClose={() => setMonthPickerOpen(false)}
        title="Aller à une date précise"
        subtitle="Sélectionnez n’importe quelle date pour recentrer le calendrier infini"
        maxWidth="max-w-sm"
      >
        <div className="space-y-4">
          <DatePickerField
            id="client-jump-date"
            label="Choisir la date"
            value={selectedDay === 'all' ? new Date().toISOString().slice(0, 10) : selectedDay}
            onChange={(iso) => {
              setSelectedDay(iso);
              setMonthPickerOpen(false);
            }}
            showYearSelector
          />
          <button
            type="button"
            onClick={() => {
              setSelectedDay('all');
              setMonthPickerOpen(false);
            }}
            className="w-full min-h-[42px] rounded-full border border-petrol-200 text-xs font-bold text-petrol-800 hover:bg-petrol-50 cursor-pointer dark:border-white/15 dark:text-slate-200"
          >
            Afficher toutes les dates
          </button>
        </div>
      </Modal>

      <MomentumWheelModal
        open={wheelOpen}
        onClose={() => setWheelOpen(false)}
        canSpinToday={joyState.lastSpinDate !== new Date().toISOString().slice(0, 10)}
        lastPrize={joyState.lastPrize}
        onPrizeWon={(prize: MomentumPrize) => {
          updateJoyState((prev) => ({
            ...prev,
            lastSpinDate: new Date().toISOString().slice(0, 10),
            lastPrize: prize,
            spinCount: prev.spinCount + 1,
          }));
          onNotify?.(`Bravo ! Cadeau du jour : ${prize.label}`, 'success');
        }}
      />
      {onEditMember && member && (
        <Modal
          open={avatarModalOpen}
          onClose={() => setAvatarModalOpen(false)}
          title="Modifier ma photo de profil"
          subtitle="Importez une image ou saisissez une URL https://…"
          maxWidth="max-w-md"
        >
          <div className="space-y-4">
            <MediaImagePicker
              label="Photo de profil"
              helperText="Affichée sur votre carte membre et votre espace adhérent."
              value={avatarDraft}
              onChange={setAvatarDraft}
              folder="avatars"
              ownerId={member.id}
              shape="circle"
              uploadLabel="Importer photo"
              showUrlInput
              onUploadingChange={setAvatarUploading}
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setAvatarModalOpen(false)}
                className="min-h-[40px] rounded-full border border-slate-200 px-4 text-xs font-bold text-slate-600 hover:bg-slate-50 cursor-pointer dark:border-white/15 dark:text-slate-300"
              >
                Annuler
              </button>
              <button
                type="button"
                disabled={avatarUploading}
                onClick={() => {
                  onEditMember(member.id, { avatarUrl: avatarDraft || undefined });
                  setAvatarModalOpen(false);
                }}
                className="btn-amber min-h-[40px] rounded-full bg-apricot-500 px-5 text-xs font-bold text-petrol-950 hover:bg-apricot-400 disabled:opacity-60 cursor-pointer"
              >
                Enregistrer
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
