import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Briefcase,
  Building2,
  CalendarDays,
  Clock,
  Eye,
  EyeOff,
  Flag,
  MapPin,
  Megaphone,
  Monitor,
  Phone,
  ShieldCheck,
  ShoppingBag,
  Smartphone,
  Sparkles,
  Star,
  Trophy,
  Users,
} from 'lucide-react';
import type {
  AppRole,
  CoachProfile,
  PulseClubDatabase,
} from '../../types/pulseclub';
import { DEFAULT_COACHES } from '../../data/seedData';
import { formatCurrency, formatDateShort } from '../../utils/logic';
import { getDisciplineColor } from '../../utils/disciplineColors';
import { getClubLogo, getCoachAvatar } from '../../utils/seasons';
import { getActiveAdsForProfile } from '../../data/adsConfig';
import { getHolidayForDate, getClubHolidayStatus } from '../../utils/holidays';
import { ROLE_LABELS } from '../../utils/roleAccess';
import {
  getCoachAffiliationLabel,
  getCoachStartingPrice,
  isCoachIndependant,
} from '../../utils/coachProfile';
import { CoachPublicProfilePage } from './CoachPublicProfilePage';
import { FreshnessBadge, ModerationStatusPill } from './FreshnessBadge';
import { PulseClubLogo } from './PulseClubLogo';
import { ProfileBanner, resolveProfileBannerTone } from './ProfileBanner';
import { isMemberInClub } from '../../utils/affiliations';

interface PublicProfilePreviewProps {
  db: PulseClubDatabase;
  role: AppRole;
  userDisplayName?: string;
  activeClubId?: string;
  activeCoachId?: string;
  activeMemberId?: string;
  initialCoachId?: string | null;
  onConsumeInitialCoach?: () => void;
  onBack?: () => void;
  onOpenAds?: () => void;
  onOpenCoachHub?: () => void;
  onRequestCoach?: (coachId: string) => void;
  onNotify?: (message: string, tone?: 'success' | 'info' | 'error') => void;
}

export function PublicProfilePreview({
  db,
  role,
  userDisplayName,
  activeClubId,
  activeCoachId,
  activeMemberId,
  initialCoachId = null,
  onConsumeInitialCoach,
  onBack,
  onOpenAds,
  onOpenCoachHub,
  onRequestCoach,
  onNotify,
}: PublicProfilePreviewProps) {
  const [device, setDevice] = useState<'desktop' | 'mobile'>('desktop');
  const [selectedCoachId, setSelectedCoachId] = useState<string | null>(initialCoachId);
  const today = new Date().toISOString().slice(0, 10);

  useEffect(() => {
    if (initialCoachId) {
      setSelectedCoachId(initialCoachId);
      onConsumeInitialCoach?.();
    }
  }, [initialCoachId, onConsumeInitialCoach]);

  const coaches: CoachProfile[] = db.settings.isClearedEmpty
    ? db.coaches || []
    : Array.isArray(db.coaches)
    ? db.coaches
    : DEFAULT_COACHES;

  const publicCoaches = useMemo(
    () => coaches.filter((c) => c.isPublic !== false),
    [coaches]
  );

  const resolvedClubId = activeClubId !== undefined ? activeClubId : role === 'admin' ? db.settings.activeClubManagerId : undefined;
  const resolvedCoachId = activeCoachId !== undefined ? activeCoachId : role === 'admin' ? db.settings.activeCoachId : undefined;
  const resolvedMemberId = activeMemberId !== undefined ? activeMemberId : role === 'admin' ? db.settings.activeClientMemberId : undefined;

  const activeClub = resolvedClubId
    ? db.clubs.find((c) => c.id === resolvedClubId)
    : role === 'admin'
    ? db.clubs[0]
    : undefined;
  const activeCoach = resolvedCoachId
    ? coaches.find((c) => c.id === resolvedCoachId)
    : role === 'admin'
    ? coaches[0]
    : undefined;
  const selectedCoach = selectedCoachId
    ? coaches.find((c) => c.id === selectedCoachId)
    : undefined;
  const activeMember = resolvedMemberId
    ? db.members.find((m) => m.id === resolvedMemberId)
    : role === 'admin'
    ? db.members[0]
    : undefined;
  const activeMemberClubs = activeMember
    ? db.clubs.filter((c) => isMemberInClub(activeMember, c.id))
    : [];
  const activeMemberPersonalCoach =
    activeMember?.personalCoachId
      ? coaches.find((c) => c.id === activeMember.personalCoachId)
      : undefined;
  const activeMemberAffiliation =
    activeMemberClubs.length > 0
      ? activeMemberClubs.map((c) => c.name).join(' · ')
      : activeMemberPersonalCoach
        ? `Coach indépendant · ${activeMemberPersonalCoach.name}`
        : 'PulseClub';

  const publicClubEvents = useMemo(
    () =>
      db.events
        .filter((e) => (activeClub ? e.clubId === activeClub.id : true))
        .slice(0, 6),
    [db.events, activeClub]
  );

  const activeAds = useMemo(
    () => getActiveAdsForProfile(db.ads || [], 'all').slice(0, 4),
    [db.ads]
  );

  const publicCatalog = useMemo(
    () => (db.catalog || []).filter((it) => it.isPublic && it.isAvailable).slice(0, 4),
    [db.catalog]
  );

  const todayHoliday = getHolidayForDate(
    db.holidays || [],
    today,
    role === 'club' ? activeClub?.id : undefined
  );

  const memberGroups = useMemo(
    () =>
      activeMember
        ? (db.groups || []).filter((g) => g.memberIds.includes(activeMember.id))
        : [],
    [db.groups, activeMember]
  );

  const currency = db.settings.currency;

  return (
    <div className="space-y-5">
      {/* Control Banner */}
      <div className="rounded-3xl border border-petrol-200/80 bg-gradient-to-r from-petrol-900 via-petrol-800 to-petrol-700 p-4 sm:p-5 text-white shadow-sm">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3 min-w-0">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-apricot-500 text-petrol-950">
              <Eye className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-bold uppercase tracking-wider text-apricot-300">
                Aperçu visiteur en direct
              </p>
              <h1 className="font-display text-lg sm:text-xl font-extrabold leading-tight">
                Comme le public me voit · {ROLE_LABELS[role]}
              </h1>
              <p className="mt-0.5 text-xs text-white/80">
                Cette vue montre exactement ce qu’un visiteur non connecté voit de votre profil public. Les données privées restent masquées.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <div className="inline-flex items-center rounded-xl bg-white/10 p-1">
              <button
                type="button"
                onClick={() => setDevice('desktop')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                  device === 'desktop'
                    ? 'bg-white text-petrol-900'
                    : 'text-white/80 hover:text-white'
                }`}
              >
                <Monitor className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Ordi</span>
              </button>
              <button
                type="button"
                onClick={() => setDevice('mobile')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                  device === 'mobile'
                    ? 'bg-white text-petrol-900'
                    : 'text-white/80 hover:text-white'
                }`}
              >
                <Smartphone className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Mobile</span>
              </button>
            </div>

            {onBack && (
              <button
                type="button"
                onClick={onBack}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-apricot-500 px-3.5 text-xs font-bold text-petrol-950 hover:bg-apricot-400 cursor-pointer"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Retour espace</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Simulated Public Frame */}
      <div
        className={`mx-auto transition-all duration-300 ${
          device === 'mobile'
            ? 'max-w-[390px] rounded-[36px] border-[8px] border-petrol-950 bg-[#F8F6F2] p-3 shadow-2xl dark:bg-[#072C32]'
            : 'w-full'
        }`}
      >
        <div className="space-y-5 rounded-3xl border border-slate-200/80 bg-white p-4 sm:p-6 shadow-xs dark:border-slate-800 dark:bg-[#073e46]">
          {/* Tiny browser/visitor badge */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3 dark:border-slate-800">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-[11px] font-bold text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-200">
              <ShieldCheck className="h-3.5 w-3.5" />
              Fiche publique vérifiée PulseClub
            </span>
            <span className="inline-flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400">
              <EyeOff className="h-3.5 w-3.5" />
              Données privées protégées
            </span>
          </div>

          {/* 0. SELECTED COACH DETAILED PUBLIC SERVICES SHEET */}
          {selectedCoach ? (
            <CoachPublicProfilePage
              db={db}
              coach={selectedCoach}
              device={device}
              canEdit={role === 'coach' && selectedCoach.id === activeCoach?.id}
              onBack={() => setSelectedCoachId(null)}
              onEdit={onOpenCoachHub}
              onRequestCoach={onRequestCoach}
              onNotify={onNotify}
            />
          ) : (
            <>
              {/* 1. CLUB PUBLIC PREVIEW */}
              {role === 'club' && activeClub && (
            <div className="space-y-5">
              <div className="overflow-hidden rounded-3xl border border-slate-200 dark:border-slate-700">
                <ProfileBanner
                  tone="club"
                  label="Club sportif"
                  affiliation={`${activeClub.name} · ${activeClub.city}`}
                  visibility="public"
                  size="hero"
                />
                <div className="p-4 sm:p-5 flex flex-col sm:flex-row gap-4 items-start">
                <img
                  referrerPolicy="no-referrer"
                  src={getClubLogo(activeClub)}
                  alt={activeClub.name}
                  className="h-20 w-20 rounded-3xl object-cover ring-4 ring-apricot-100 dark:ring-apricot-500/20 bg-white shrink-0"
                />
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-display text-2xl font-extrabold text-petrol-900 dark:text-white">
                      {activeClub.name}
                    </h2>
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-bold text-amber-800">
                      <Star className="h-3.5 w-3.5 fill-amber-500 text-amber-500" />
                      {activeClub.rating.toFixed(1)}
                    </span>
                    <ModerationStatusPill status={activeClub.moderationStatus || 'valide'} />
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <FreshnessBadge
                      label="Données"
                      dateIso={activeClub.lastUpdatedAt}
                      thresholdDays={db.settings.monthlyWarningDaysThreshold || 30}
                    />
                    <FreshnessBadge
                      label="Planning"
                      dateIso={activeClub.scheduleUpdatedAt || activeClub.lastUpdatedAt}
                      thresholdDays={db.settings.monthlyWarningDaysThreshold || 30}
                    />
                  </div>
                  <p className="flex items-center gap-1.5 text-sm text-slate-600 dark:text-slate-300">
                    <MapPin className="h-4 w-4 text-apricot-500 shrink-0" />
                    <span>{activeClub.address}, {activeClub.city}</span>
                  </p>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5" />
                      {activeClub.openingHours}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Phone className="h-3.5 w-3.5" />
                      {activeClub.phone}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Flag className="h-3.5 w-3.5 text-emerald-600" />
                      {activeClub.worksOnHolidays
                        ? `Ouvert jours fériés (${activeClub.holidayHours || 'horaires réduits'})`
                        : 'Fermé jours fériés Algérie'}
                    </span>
                  </div>
                  {todayHoliday && (
                    <p className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-900 dark:bg-amber-950/50 dark:text-amber-200">
                      <Flag className="h-3.5 w-3.5" />
                      Aujourd’hui : {todayHoliday.title} · {getClubHolidayStatus(activeClub, todayHoliday).label}
                    </p>
                  )}
                </div>
              </div>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {activeClub.disciplines.map((disc) => {
                  const theme = getDisciplineColor(disc);
                  return (
                    <span
                      key={disc}
                      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${theme.badgeClass}`}
                    >
                      <span className={`h-2 w-2 rounded-full ${theme.dotClass}`} />
                      {disc}
                    </span>
                  );
                })}
              </div>

              <div className="space-y-2.5">
                <h3 className="font-display text-sm font-bold text-petrol-900 dark:text-white flex items-center gap-1.5">
                  <CalendarDays className="h-4 w-4 text-apricot-500" />
                  Séances publiques ouvertes ({publicClubEvents.length})
                </h3>
                <div className={`grid gap-2.5 ${device === 'mobile' ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-2'}`}>
                  {publicClubEvents.map((ev) => {
                    const theme = getDisciplineColor(ev.discipline);
                    const seatsLeft = Math.max(0, ev.capacity - ev.registeredMemberIds.length);
                    return (
                      <div
                        key={ev.id}
                        style={theme.borderLeftStyle}
                        className="rounded-2xl border border-l-4 border-slate-200 p-3 dark:border-slate-700"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${theme.badgeClass}`}>
                              {ev.discipline}
                            </span>
                            <p className="mt-1 text-sm font-bold text-slate-900 dark:text-white truncate">
                              {ev.title}
                            </p>
                            <p className="text-xs text-slate-500 dark:text-slate-400">
                              {formatDateShort(ev.date)} · {ev.startTime}–{ev.endTime} · Coach {ev.coach}
                            </p>
                          </div>
                          <span className="text-xs font-mono font-bold text-emerald-700 dark:text-emerald-300 whitespace-nowrap">
                            {seatsLeft} pl.
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* 2. COACH PUBLIC PREVIEW */}
          {role === 'coach' && activeCoach && (
            <CoachPublicProfilePage
              db={db}
              coach={activeCoach}
              device={device}
              canEdit
              onEdit={onOpenCoachHub}
              onRequestCoach={onRequestCoach}
              onNotify={onNotify}
            />
          )}

          {/* 3. CLIENT / ADHERENT PUBLIC PREVIEW */}
          {role === 'client' && activeMember && (
            <div className="space-y-5">
              <div className="overflow-hidden rounded-3xl border border-slate-200 dark:border-slate-700">
                <ProfileBanner
                  tone="client"
                  label="Adhérent"
                  affiliation={activeMemberAffiliation}
                  visibility="public"
                  size="hero"
                />
                <div className="p-4 sm:p-5 flex flex-col sm:flex-row gap-4 items-start">
                <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-petrol-800 to-petrol-600 font-display text-2xl font-extrabold text-apricot-300 ring-4 ring-apricot-100 dark:ring-apricot-500/20">
                  {activeMember.fullName
                    .split(/\s+/)
                    .slice(0, 2)
                    .map((w) => w[0]?.toUpperCase() || '')
                    .join('')}
                </div>
                <div className="space-y-1.5 min-w-0">
                  <h2 className="font-display text-2xl font-extrabold text-petrol-900 dark:text-white">
                    {activeMember.fullName}
                  </h2>
                  <p className="text-sm text-slate-600 dark:text-slate-300">
                    Athlète membre · {activeMemberAffiliation}
                  </p>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {activeMember.disciplines.map((disc) => {
                      const theme = getDisciplineColor(disc);
                      return (
                        <span
                          key={disc}
                          className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-bold ${theme.badgeClass}`}
                        >
                          <span className={`h-2 w-2 rounded-full ${theme.dotClass}`} />
                          {disc}
                        </span>
                      );
                    })}
                  </div>
                </div>
              </div>
              </div>

              {(() => {
                const memberKpis = [
                  {
                    key: 'score',
                    label: 'Indice sportif public',
                    value: activeMember.performanceScore,
                    icon: Award,
                    iconClass: 'text-apricot-500',
                  },
                  {
                    key: 'groups',
                    label: 'Groupes rejoints',
                    value: memberGroups.length,
                    icon: Users,
                    iconClass: 'text-emerald-600',
                  },
                  {
                    key: 'goal',
                    label: 'Objectif / semaine',
                    value: activeMember.sessionsGoalPerWeek,
                    icon: Trophy,
                    iconClass: 'text-amber-500',
                  },
                ].filter((item) => item.value > 0);
                if (memberKpis.length === 0) return null;
                const gridCols =
                  memberKpis.length === 1
                    ? 'grid-cols-1 max-w-xs'
                    : device === 'mobile' || memberKpis.length === 2
                    ? 'grid-cols-2'
                    : 'grid-cols-3';
                return (
                  <div className={`grid gap-3 ${gridCols}`}>
                    {memberKpis.map((item) => {
                      const Icon = item.icon;
                      return (
                        <div key={item.key} className="rounded-2xl bg-slate-50 p-3.5 dark:bg-slate-900">
                          <Icon className={`h-4 w-4 ${item.iconClass}`} />
                          <p className="mt-1 font-display text-xl font-extrabold text-petrol-900 dark:text-white tabular-nums">
                            {item.value}
                          </p>
                          <p className="text-[11px] text-slate-500">{item.label}</p>
                        </div>
                      );
                    })}
                  </div>
                );
              })()}

              <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-3.5 text-xs text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/35 dark:text-emerald-200 flex items-start gap-2">
                <EyeOff className="h-4 w-4 shrink-0 mt-0.5" />
                <p>
                  <strong>Toujours masqués au public :</strong> votre numéro de téléphone, email, contact d’urgence, code QR d’accès, solde carte prépayée et historique de paiements.
                </p>
              </div>
            </div>
          )}

          {/* 4. EXTRA / PARTNER PUBLIC PREVIEW */}
          {role === 'extra' && (
            <div className="space-y-5">
              <div className="overflow-hidden rounded-3xl border border-slate-200 dark:border-slate-700">
                <ProfileBanner
                  tone="visiteur"
                  label="Utilisateur & Annonceur"
                  affiliation={userDisplayName || 'PulseClub'}
                  visibility="public"
                  size="hero"
                />
                <div className="p-4 sm:p-5 space-y-1.5">
                  <h2 className="font-display text-2xl font-extrabold text-petrol-900 dark:text-white">
                    {userDisplayName || 'Utilisateur PulseClub'}
                  </h2>
                  <p className="text-sm text-slate-600 dark:text-slate-300">
                    Voici vos offres, annonces sponsorisées et articles visibles par les visiteurs, clubs et adhérents.
                  </p>
                </div>
              </div>

              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-sm font-bold text-petrol-900 dark:text-white flex items-center gap-1.5">
                    <Megaphone className="h-4 w-4 text-apricot-500" />
                    Annonces visibles ({activeAds.length})
                  </h3>
                  {onOpenAds && (
                    <button
                      type="button"
                      onClick={onOpenAds}
                      className="text-xs font-bold text-apricot-600 hover:underline cursor-pointer"
                    >
                      Gérer mes pubs
                    </button>
                  )}
                </div>
                <div className={`grid gap-2.5 ${device === 'mobile' ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-2'}`}>
                  {activeAds.map((ad) => (
                    <div key={ad.id} className="rounded-2xl border border-slate-200 p-3.5 dark:border-slate-700">
                      <span className="text-[10px] font-bold uppercase text-apricot-600">Sponsorisé</span>
                      <p className="mt-0.5 text-sm font-bold text-slate-900 dark:text-white">{ad.title}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">{ad.subtitle}</p>
                    </div>
                  ))}
                </div>
              </div>

              {publicCatalog.length > 0 && (
                <div className="space-y-2.5">
                  <h3 className="font-display text-sm font-bold text-petrol-900 dark:text-white flex items-center gap-1.5">
                    <ShoppingBag className="h-4 w-4 text-apricot-500" />
                    Catalogue public ({publicCatalog.length})
                  </h3>
                  <div className={`grid gap-2.5 ${device === 'mobile' ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-2'}`}>
                    {publicCatalog.map((it) => (
                      <div key={it.id} className="rounded-2xl border border-slate-200 p-3 flex items-center justify-between gap-2 dark:border-slate-700">
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-slate-900 dark:text-white truncate">{it.title}</p>
                          <p className="text-[11px] text-slate-500 capitalize">{it.category}</p>
                        </div>
                        <span className="font-mono text-xs font-bold text-petrol-800 dark:text-apricot-400 whitespace-nowrap">
                          {formatCurrency(it.price, it.currency)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* 5. ADMIN & VISITEUR PUBLIC OVERVIEW */}
          {(role === 'admin' || role === 'visiteur') && (
            <div className="space-y-5">
              <div className="overflow-hidden rounded-3xl bg-petrol-900 text-white">
                <ProfileBanner
                  tone={resolveProfileBannerTone(role)}
                  label={role === 'visiteur' ? 'Visiteur' : 'Réseau PulseClub'}
                  affiliation={role === 'visiteur' ? 'Découvrir clubs & coachs' : 'Vitrine publique du réseau'}
                  visibility="public"
                  size="hero"
                  className="border-b border-white/10"
                />
                <div className="p-5">
                <PulseClubLogo variant="dark" className="h-[26px] sm:h-[30px] w-auto" alt={db.settings.organizationName} />
                <p className="mt-1.5 text-xs text-white/80">
                  {role === 'visiteur'
                    ? 'Consultez librement les clubs ouverts et les fiches détaillées des coachs de club ou indépendants.'
                    : 'Aperçu exact de ce qu’un visiteur non connecté consulte avant inscription.'}
                </p>
                {(() => {
                  const overviewKpis = [
                    { label: 'Clubs ouverts', value: db.clubs.length },
                    { label: 'Séances publiques', value: db.events.length },
                    { label: 'Coachs', value: publicCoaches.length },
                    { label: 'Annonces actives', value: activeAds.length },
                  ].filter((item) => item.value > 0);
                  if (overviewKpis.length === 0) return null;
                  const gridCols =
                    overviewKpis.length === 1
                      ? 'grid-cols-1 max-w-xs'
                      : device === 'mobile' || overviewKpis.length === 2
                      ? 'grid-cols-2'
                      : overviewKpis.length === 3
                      ? 'grid-cols-3'
                      : 'grid-cols-4';
                  return (
                    <div className={`mt-4 grid gap-2.5 ${gridCols}`}>
                      {overviewKpis.map((item) => (
                        <div key={item.label} className="rounded-2xl bg-white/10 p-3">
                          <p className="font-display text-xl font-extrabold tabular-nums">{item.value}</p>
                          <p className="text-[11px] text-white/75">{item.label}</p>
                        </div>
                      ))}
                    </div>
                  );
                })()}
                </div>
              </div>

              {db.clubs.length > 0 && (
              <div className={`grid gap-3 ${device === 'mobile' ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-3'}`}>
                {db.clubs.map((club) => (
                  <div key={club.id} className="overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-700 flex flex-col">
                    <ProfileBanner
                      tone="club"
                      label="Club"
                      affiliation={club.city}
                      visibility="public"
                      visibilityLabel="Public"
                      size="compact"
                    />
                    <div className="p-3.5 space-y-2">
                    <div className="flex items-center gap-2.5">
                      <img
                        referrerPolicy="no-referrer"
                        src={getClubLogo(club)}
                        alt={club.name}
                        className="h-10 w-10 rounded-full object-cover bg-white shrink-0"
                      />
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-slate-900 dark:text-white truncate">{club.name}</p>
                        <p className="text-[11px] text-slate-500 flex items-center gap-1">
                          <Building2 className="h-3 w-3" />
                          {club.city}
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {club.disciplines.slice(0, 3).map((d) => (
                        <span key={d} className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${getDisciplineColor(d).badgeClass}`}>
                          {d}
                        </span>
                      ))}
                    </div>
                    </div>
                  </div>
                ))}
              </div>
              )}
            </div>
          )}

          {/* 6. PUBLIC COACHES & SERVICES DIRECTORY (for all non-coach previews) */}
          {role !== 'coach' && publicCoaches.length > 0 && (
            <div className="space-y-3 border-t border-slate-100 pt-5 dark:border-slate-800">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-display text-base font-extrabold text-petrol-900 dark:text-white flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-apricot-500" />
                  <span>Coachs & Services publics ({publicCoaches.length})</span>
                </h3>
                <span className="text-[11px] text-slate-500 dark:text-slate-400">
                  Club & Indépendants free-lance
                </span>
              </div>
              <div className={`grid gap-3 ${device === 'mobile' ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'}`}>
                {publicCoaches.map((coach) => {
                  const indep = isCoachIndependant(coach, db.clubs);
                  const affiliation = getCoachAffiliationLabel(coach, db.clubs);
                  const startingPrice = getCoachStartingPrice(coach);
                  const serviceCount = coach.services?.length || 0;
                  return (
                    <div
                      key={coach.id}
                      className="overflow-hidden flex flex-col justify-between rounded-2xl border border-slate-200 bg-slate-50/60 dark:border-slate-700 dark:bg-white/5"
                    >
                      <ProfileBanner
                        tone={indep ? 'coach_indep' : 'coach'}
                        label={indep ? 'Coach indépendant' : 'Coach rattaché'}
                        affiliation={indep ? undefined : affiliation}
                        visibility={coach.isPublic !== false ? 'public' : 'private'}
                        visibilityLabel={coach.isPublic !== false ? 'Public' : 'Privé'}
                        size="compact"
                      />
                      <div className="flex flex-1 flex-col justify-between gap-3 p-4">
                      <div className="space-y-2.5">
                        <div className="flex items-center gap-3">
                          <img
                            referrerPolicy="no-referrer"
                            src={getCoachAvatar(coach)}
                            alt={coach.name}
                            className="h-12 w-12 rounded-full object-cover ring-2 ring-apricot-200 dark:ring-apricot-500/30 shrink-0"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-bold text-petrol-950 dark:text-white truncate">
                              Coach {coach.name}
                            </p>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                              {affiliation}
                            </p>
                          </div>
                        </div>

                        <div className="flex flex-wrap gap-1">
                          {coach.specialties.slice(0, 3).map((d) => (
                            <span
                              key={d}
                              className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${getDisciplineColor(d).badgeClass}`}
                            >
                              {d}
                            </span>
                          ))}
                        </div>

                        <p className="line-clamp-2 text-xs text-slate-600 dark:text-slate-300">
                          {coach.bio || 'Accompagnement personnalisé et séances adaptées à votre niveau.'}
                        </p>

                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500 dark:text-slate-400">
                          {coach.city && (
                            <span className="inline-flex items-center gap-1">
                              <MapPin className="h-3 w-3 text-apricot-500" />
                              {coach.city}
                            </span>
                          )}
                          {startingPrice && (
                            <span className="font-mono font-bold text-petrol-900 dark:text-apricot-300">
                              dès {formatCurrency(startingPrice, currency)}
                            </span>
                          )}
                          {serviceCount > 0 && (
                            <span>{serviceCount} service{serviceCount > 1 ? 's' : ''}</span>
                          )}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => setSelectedCoachId(coach.id)}
                        className="inline-flex min-h-[38px] w-full items-center justify-center gap-1.5 rounded-xl bg-petrol-900 px-3 text-xs font-bold text-white hover:bg-petrol-800 dark:bg-apricot-500 dark:text-petrol-950 dark:hover:bg-apricot-400 cursor-pointer"
                      >
                        <span>Voir la fiche services</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
