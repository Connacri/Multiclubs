import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Award,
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
import { FreshnessBadge, ModerationStatusPill } from './FreshnessBadge';
import { PulseClubLogo } from './PulseClubLogo';

interface PublicProfilePreviewProps {
  db: PulseClubDatabase;
  role: AppRole;
  userDisplayName?: string;
  onBack?: () => void;
  onOpenAds?: () => void;
  onOpenCoachHub?: () => void;
}

const ROLE_LABELS: Record<AppRole, string> = {
  admin: 'Réseau PulseClub (Public)',
  club: 'Club sportif',
  coach: 'Coach sportif',
  client: 'Adhérent',
  extra: 'Partenaire / Annonceur',
  visiteur: 'Visiteur',
};

export function PublicProfilePreview({
  db,
  role,
  userDisplayName,
  onBack,
  onOpenAds,
  onOpenCoachHub,
}: PublicProfilePreviewProps) {
  const [device, setDevice] = useState<'desktop' | 'mobile'>('desktop');
  const today = new Date().toISOString().slice(0, 10);

  const coaches: CoachProfile[] = db.settings.isClearedEmpty
    ? db.coaches || []
    : Array.isArray(db.coaches)
    ? db.coaches
    : DEFAULT_COACHES;

  const activeClub =
    db.clubs.find((c) => c.id === db.settings.activeClubManagerId) || db.clubs[0];
  const activeCoach =
    coaches.find((c) => c.id === db.settings.activeCoachId) || coaches[0];
  const activeMember =
    db.members.find((m) => m.id === db.settings.activeClientMemberId) || db.members[0];

  const publicClubEvents = useMemo(
    () =>
      db.events
        .filter((e) => (activeClub ? e.clubId === activeClub.id : true))
        .slice(0, 6),
    [db.events, activeClub]
  );

  const publicCoachEvents = useMemo(
    () =>
      activeCoach
        ? db.events
            .filter((e) => e.coach.toLowerCase() === activeCoach.name.toLowerCase())
            .slice(0, 5)
        : [],
    [db.events, activeCoach]
  );

  const publicCoachMasterclasses = useMemo(
    () =>
      (db.masterclasses || []).filter(
        (mc) =>
          mc.status === 'publiee' &&
          (!activeCoach || mc.coachName.toLowerCase() === activeCoach.name.toLowerCase())
      ),
    [db.masterclasses, activeCoach]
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
            ? 'max-w-[390px] rounded-[36px] border-[8px] border-petrol-950 bg-[#F8F6F2] p-3 shadow-2xl dark:bg-[#0D2129]'
            : 'w-full'
        }`}
      >
        <div className="space-y-5 rounded-3xl border border-slate-200/80 bg-white p-4 sm:p-6 shadow-xs dark:border-slate-800 dark:bg-[#112831]">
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

          {/* 1. CLUB PUBLIC PREVIEW */}
          {role === 'club' && activeClub && (
            <div className="space-y-5">
              <div className="flex flex-col sm:flex-row gap-4 items-start">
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
            <div className="space-y-5">
              <div className="flex flex-col sm:flex-row gap-4 items-start">
                <img
                  referrerPolicy="no-referrer"
                  src={getCoachAvatar(activeCoach)}
                  alt={activeCoach.name}
                  className="h-24 w-24 rounded-full object-cover ring-4 ring-apricot-200 dark:ring-apricot-500/30 bg-white shrink-0"
                />
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-display text-2xl font-extrabold text-petrol-900 dark:text-white">
                      Coach {activeCoach.name}
                    </h2>
                    <span className="rounded-full bg-petrol-100 px-2.5 py-0.5 text-[11px] font-bold text-petrol-800 dark:bg-white/10 dark:text-slate-200">
                      {db.clubs.find((c) => c.id === activeCoach.primaryClubId)?.name || 'Coach indépendant'}
                    </span>
                    <ModerationStatusPill status={activeCoach.status || 'valide'} />
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <FreshnessBadge
                      label="Données"
                      dateIso={activeCoach.lastUpdatedAt}
                      thresholdDays={db.settings.monthlyWarningDaysThreshold || 30}
                    />
                    <FreshnessBadge
                      label="Planning"
                      dateIso={activeCoach.scheduleUpdatedAt || activeCoach.lastUpdatedAt}
                      thresholdDays={db.settings.monthlyWarningDaysThreshold || 30}
                    />
                  </div>
                  <p className="text-sm text-slate-600 dark:text-slate-300">
                    {activeCoach.bio || 'Coach certifié disponible pour cours collectifs, suivi personnalisé et masterclasses en Algérie.'}
                  </p>
                  <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
                    <span className="inline-flex items-center gap-1">
                      <Flag className="h-3.5 w-3.5 text-emerald-600" />
                      {activeCoach.worksOnHolidays ? 'Disponible jours fériés DZ' : 'Repos jours fériés DZ'}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Phone className="h-3.5 w-3.5" />
                      Contact professionnel affiché sur demande
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {activeCoach.specialties.map((disc) => {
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
                </div>
              </div>

              {/* Independent Stages & Masterclasses */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display text-sm font-bold text-petrol-900 dark:text-white flex items-center gap-1.5">
                    <Sparkles className="h-4 w-4 text-apricot-500" />
                    Stages & Masterclasses publiés ({publicCoachMasterclasses.length})
                  </h3>
                  {onOpenCoachHub && (
                    <button
                      type="button"
                      onClick={onOpenCoachHub}
                      className="text-xs font-bold text-apricot-600 hover:underline cursor-pointer"
                    >
                      Proposer un stage
                    </button>
                  )}
                </div>
                {publicCoachMasterclasses.length === 0 ? (
                  <p className="rounded-2xl border border-dashed border-slate-200 p-4 text-xs text-slate-500 dark:border-slate-700">
                    Aucun stage indépendant publié pour le moment. Publiez un stage ou masterclass pour apparaître dans les publicités et suggestions aux clubs.
                  </p>
                ) : (
                  <div className={`grid gap-2.5 ${device === 'mobile' ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-2'}`}>
                    {publicCoachMasterclasses.map((mc) => {
                      const theme = getDisciplineColor(mc.discipline);
                      return (
                        <div
                          key={mc.id}
                          style={theme.borderLeftStyle}
                          className="rounded-2xl border border-l-4 border-slate-200 p-3.5 dark:border-slate-700"
                        >
                          <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${theme.badgeClass}`}>
                            {mc.format} · {mc.discipline}
                          </span>
                          <p className="mt-1 font-bold text-sm text-slate-900 dark:text-white">
                            {mc.title}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            {formatDateShort(mc.date)} · {mc.startTime}–{mc.endTime} · {formatCurrency(mc.priceDzd, currency)}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Public Schedule */}
              <div className="space-y-2.5">
                <h3 className="font-display text-sm font-bold text-petrol-900 dark:text-white flex items-center gap-1.5">
                  <CalendarDays className="h-4 w-4 text-apricot-500" />
                  Cours visibles du public ({publicCoachEvents.length})
                </h3>
                <div className="space-y-2">
                  {publicCoachEvents.map((ev) => {
                    const theme = getDisciplineColor(ev.discipline);
                    return (
                      <div
                        key={ev.id}
                        style={theme.borderLeftStyle}
                        className="flex items-center justify-between gap-3 rounded-2xl border border-l-4 border-slate-200 px-3.5 py-2.5 dark:border-slate-700"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-slate-900 dark:text-white truncate">{ev.title}</p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400">
                            {formatDateShort(ev.date)} · {ev.startTime}–{ev.endTime} · {ev.discipline}
                          </p>
                        </div>
                        <span className="font-mono text-xs font-bold text-petrol-800 dark:text-apricot-400 whitespace-nowrap">
                          {ev.registeredMemberIds.length}/{ev.capacity}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* 3. CLIENT / ADHERENT PUBLIC PREVIEW */}
          {role === 'client' && activeMember && (
            <div className="space-y-5">
              <div className="flex flex-col sm:flex-row gap-4 items-start">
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
                    Athlète membre · {db.clubs.find((c) => c.id === activeMember.clubId)?.name || 'PulseClub'}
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

              <div className={`grid gap-3 ${device === 'mobile' ? 'grid-cols-2' : 'grid-cols-3'}`}>
                <div className="rounded-2xl bg-slate-50 p-3.5 dark:bg-slate-900">
                  <Award className="h-4 w-4 text-apricot-500" />
                  <p className="mt-1 font-display text-xl font-extrabold text-petrol-900 dark:text-white tabular-nums">
                    {activeMember.performanceScore}
                  </p>
                  <p className="text-[11px] text-slate-500">Indice sportif public</p>
                </div>
                <div className="rounded-2xl bg-slate-50 p-3.5 dark:bg-slate-900">
                  <Users className="h-4 w-4 text-emerald-600" />
                  <p className="mt-1 font-display text-xl font-extrabold text-petrol-900 dark:text-white tabular-nums">
                    {memberGroups.length}
                  </p>
                  <p className="text-[11px] text-slate-500">Groupes rejoints</p>
                </div>
                <div className="rounded-2xl bg-slate-50 p-3.5 dark:bg-slate-900">
                  <Trophy className="h-4 w-4 text-amber-500" />
                  <p className="mt-1 font-display text-xl font-extrabold text-petrol-900 dark:text-white tabular-nums">
                    {activeMember.sessionsGoalPerWeek}
                  </p>
                  <p className="text-[11px] text-slate-500">Objectif / semaine</p>
                </div>
              </div>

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
              <div className="space-y-1.5">
                <span className="inline-flex items-center gap-1 rounded-full bg-apricot-100 px-3 py-0.5 text-xs font-bold text-petrol-900">
                  <Megaphone className="h-3.5 w-3.5" />
                  Partenaire & Annonceur public
                </span>
                <h2 className="font-display text-2xl font-extrabold text-petrol-900 dark:text-white">
                  {userDisplayName || 'Partenaire PulseClub Extra'}
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-300">
                  Voici vos offres, annonces sponsorisées et articles visibles par les visiteurs, clubs et adhérents.
                </p>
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

          {/* 5. ADMIN / FULL NETWORK PUBLIC PREVIEW */}
          {role === 'admin' && (
            <div className="space-y-5">
              <div className="rounded-3xl bg-petrol-900 p-5 text-white">
                <p className="text-[11px] font-bold uppercase tracking-wider text-apricot-300">
                  Vitrine publique du réseau
                </p>
                <PulseClubLogo variant="dark" className="h-[26px] sm:h-[30px] w-auto mt-1.5" alt={db.settings.organizationName} />
                <p className="mt-1 text-xs text-white/80">
                  Aperçu exact de ce qu’un visiteur non connecté consulte avant inscription.
                </p>
                <div className={`mt-4 grid gap-2.5 ${device === 'mobile' ? 'grid-cols-2' : 'grid-cols-4'}`}>
                  <div className="rounded-2xl bg-white/10 p-3">
                    <p className="font-display text-xl font-extrabold tabular-nums">{db.clubs.length}</p>
                    <p className="text-[11px] text-white/75">Clubs ouverts</p>
                  </div>
                  <div className="rounded-2xl bg-white/10 p-3">
                    <p className="font-display text-xl font-extrabold tabular-nums">{db.events.length}</p>
                    <p className="text-[11px] text-white/75">Séances publiques</p>
                  </div>
                  <div className="rounded-2xl bg-white/10 p-3">
                    <p className="font-display text-xl font-extrabold tabular-nums">{coaches.length}</p>
                    <p className="text-[11px] text-white/75">Coachs</p>
                  </div>
                  <div className="rounded-2xl bg-white/10 p-3">
                    <p className="font-display text-xl font-extrabold tabular-nums">{activeAds.length}</p>
                    <p className="text-[11px] text-white/75">Annonces actives</p>
                  </div>
                </div>
              </div>

              <div className={`grid gap-3 ${device === 'mobile' ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-3'}`}>
                {db.clubs.map((club) => (
                  <div key={club.id} className="rounded-2xl border border-slate-200 p-3.5 dark:border-slate-700 space-y-2">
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
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
