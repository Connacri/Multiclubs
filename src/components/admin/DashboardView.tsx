import React from 'react';
import { motion } from 'framer-motion';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ArrowRight,
  Calendar,
  CreditCard,
  HeartHandshake,
  Trophy,
  TrendingUp,
  UserPlus,
  Users,
} from 'lucide-react';
import type { AdminView, PulseClubDatabase, SeasonEventTheme } from '../../types/pulseclub';
import { computeDashboardMetrics, formatCurrency, formatDateShort } from '../../utils/logic';
import { computeCoachBriefing } from '../../utils/psychology';
import { CLUB_IMAGES } from '../../data/seedData';
import { THEME_ASSETS } from '../../data/themeAssets';
import { getClubLogo } from '../../utils/seasons';
import { EASE_SMOOTH, SafeImage } from '../shared/UiPrimitives';
import { SeasonBanner } from '../shared/SeasonBanner';
import { ProfileBanner } from '../shared/ProfileBanner';
import { ProfileHomeAds } from '../shared/AdSlotBanner';
import {
  BentoScheduleWidget,
  PetrolProgressHeroCard,
} from '../shared/PetrolBentoWidgets';

export function DashboardView({
  db,
  selectedClubId,
  onSelectClub,
  onNavigate,
  onOpenNewMember,
  onChangeSeasonTheme,
  onClickAd,
  onOpenAdDetail,
  notifications,
}: {
  db: PulseClubDatabase;
  selectedClubId: string;
  onSelectClub: (id: string) => void;
  onNavigate: (view: AdminView) => void;
  onOpenNewMember: () => void;
  onChangeSeasonTheme?: (theme: SeasonEventTheme) => void;
  onClickAd?: (adId: string) => void;
  onOpenAdDetail?: (adId: string) => void;
  notifications?: PulseClubDatabase['notifications'];
}) {
  const metrics = computeDashboardMetrics(db, selectedClubId);
  const currency = db.settings.currency;
  const dark = db.settings.darkMode;

  const axisColor = dark ? '#94A3B8' : '#64748B';
  const gridColor = dark ? '#1E293B' : '#E2E8F0';
  const tooltipBg = dark ? '#0F172A' : '#FFFFFF';
  const tooltipBorder = dark ? '#334155' : '#E2E8F0';

  const roleNotifications = notifications ?? db.notifications;
  const unreadRoleNotifications = roleNotifications.filter((n) => !n.read);
  const urgentAlerts = unreadRoleNotifications.slice(0, 4);
  const tournaments = db.events.filter((e) => e.kind === 'tournoi').slice(0, 3);

  const kpis = [
    {
      label: 'Revenus encaissés',
      value: formatCurrency(metrics.totalRevenue, currency),
      detail: `${Math.round(metrics.cashRevenue).toLocaleString('fr-FR')} espèces · ${Math.round(metrics.prepaidRevenue).toLocaleString('fr-FR')} prépayé`,
      icon: TrendingUp,
      action: () => onNavigate('payments'),
    },
    {
      label: 'Adhérents actifs',
      value: `${metrics.activeMembers} / ${metrics.totalMembers}`,
      detail: `${metrics.expiringSoonCount} expirent bientôt · ${metrics.expiredCount} expirés`,
      icon: Users,
      action: () => onNavigate('members'),
    },
    {
      label: 'Taux de présence',
      value: `${metrics.attendanceRate}%`,
      detail: `${metrics.extrasCount} pass extras (${formatCurrency(metrics.extrasRevenue, currency)})`,
      icon: Calendar,
      action: () => onNavigate('tracking'),
    },
    {
      label: 'Solde cartes actives',
      value: formatCurrency(metrics.totalPrepaidFloat, currency),
      detail: `${db.prepaidCards.filter((c) => c.status === 'active').length} cartes actives · ${metrics.upcomingTournaments} tournois`,
      icon: CreditCard,
      action: () => onNavigate('payments'),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header + Club Filter */}
      {(() => {
        const selectedClub =
          selectedClubId === 'all'
            ? undefined
            : db.clubs.find((c) => c.id === selectedClubId);
        return (
          <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
            <ProfileBanner
              tone={selectedClub ? 'club' : 'admin'}
              label={selectedClub ? 'Club sportif' : 'Administrateur'}
              affiliation={selectedClub ? `${selectedClub.name} · ${selectedClub.city}` : 'Pilotage réseau multi-clubs'}
              visibility="private"
              visibilityLabel="Espace privé"
              size="hero"
            />
            <div className="p-4 sm:p-5 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
              <div>
                <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
                  Tableau de bord analytique
                </h1>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                  Vue consolidée multi-salles des adhésions, encaissements, extras et présences.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-2.5 min-w-0 max-w-full">
                <div className="flex items-center gap-1 rounded-2xl border border-petrol-900/10 bg-slate-50/70 p-1 dark:border-white/10 dark:bg-petrol-900 overflow-x-auto no-scrollbar max-w-full">
                  <button
                    type="button"
                    onClick={() => onSelectClub('all')}
                    className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      selectedClubId === 'all'
                        ? 'bg-petrol-800 text-white'
                        : 'text-petrol-700 hover:text-petrol-900 dark:text-slate-300 dark:hover:text-white'
                    }`}
                  >
                    Tous les clubs
                  </button>
                  {db.clubs.map((club) => (
                    <button
                      key={club.id}
                      type="button"
                      onClick={() => onSelectClub(club.id)}
                      className={`inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        selectedClubId === club.id
                          ? 'bg-petrol-800 text-white'
                          : 'text-petrol-700 hover:text-petrol-900 dark:text-slate-300 dark:hover:text-white'
                      }`}
                    >
                      <img
                        referrerPolicy="no-referrer"
                        src={getClubLogo(club)}
                        alt=""
                        className="h-4 w-4 rounded-full object-cover bg-white shrink-0"
                      />
                      <span>{club.name.replace('PulseClub ', '')}</span>
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={onOpenNewMember}
                  className="btn-amber inline-flex min-h-[42px] items-center justify-center gap-2 rounded-full bg-apricot-500 px-4 py-2 text-sm font-bold text-petrol-950 hover:bg-apricot-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <UserPlus className="h-4 w-4" />
                  <span>Nouvel adhérent</span>
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Sponsored Homepage Showcase (top of targeted role homepage) */}
      <ProfileHomeAds
        ads={db.ads}
        audience={selectedClubId === 'all' ? 'admin' : 'club'}
        clubId={selectedClubId === 'all' ? undefined : selectedClubId}
        heading={
          selectedClubId === 'all'
            ? 'Annonces actives sur l’accueil Administrateur'
            : 'Annonces actives pour ce club'
        }
        onClickAd={onClickAd}
        onOpenAdDetail={onOpenAdDetail}
        onOpenAdsSpace={() => onNavigate('ads')}
      />

      {/* Anonymized 15-second Coach Briefing */}
      {(() => {
        const briefing = computeCoachBriefing(db);
        return (
          <section
            aria-label="Briefing coach 15 secondes"
            className="card-porcelain rounded-3xl p-4 sm:p-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between"
          >
            <div className="space-y-1 min-w-0">
              <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-apricot-600 dark:text-apricot-400">
                <HeartHandshake className="size-4 shrink-0" />
                <span>Briefing Coach · 15 secondes</span>
              </p>
              <p className="text-sm font-medium text-petrol-900 dark:text-slate-100">
                {briefing.energyHeadline}
              </p>
            </div>
            <div className="grid grid-cols-3 gap-2 sm:gap-3 shrink-0">
              <div className="rounded-2xl bg-petrol-50 px-3 py-2 text-center dark:bg-white/5">
                <p className="font-display text-base sm:text-lg font-bold text-petrol-900 dark:text-white tabular-nums">
                  {briefing.firstVisitCount}
                </p>
                <p className="text-[11px] font-semibold text-petrol-600 dark:text-slate-300">
                  1re visite
                </p>
              </div>
              <div className="rounded-2xl bg-apricot-50 px-3 py-2 text-center dark:bg-apricot-500/15">
                <p className="font-display text-base sm:text-lg font-bold text-petrol-900 dark:text-apricot-200 tabular-nums">
                  {briefing.returningSoftlyCount}
                </p>
                <p className="text-[11px] font-semibold text-petrol-700 dark:text-apricot-300">
                  Retours doux
                </p>
              </div>
              <div className="rounded-2xl bg-indigo-50 px-3 py-2 text-center dark:bg-indigo-500/15">
                <p className="font-display text-base sm:text-lg font-bold text-indigo-900 dark:text-indigo-200 tabular-nums">
                  {briefing.dignityPauseCount + briefing.busyOrRecoveryCount}
                </p>
                <p className="text-[11px] font-semibold text-indigo-700 dark:text-indigo-300">
                  Rythme doux
                </p>
              </div>
            </div>
          </section>
        );
      })()}

      {/* Seasonal & Event Theme Banner */}
      {onChangeSeasonTheme && (
        <SeasonBanner
          activeTheme={db.settings.seasonTheme}
          onChangeTheme={onChangeSeasonTheme}
        />
      )}

      {/* Signature Petrol Hero + 2x2 Illustrated Bento Grid matching reference image */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 items-stretch min-w-0">
        <div className="lg:col-span-5 flex flex-col gap-4 min-w-0">
          <PetrolProgressHeroCard
            title="Pilotage réseau plus fluide et actif"
            subtitle={`${metrics.activeMembers} adhérents actifs sur ${metrics.totalMembers} · ${(db.enrollments || []).filter((e) => e.status === 'en_attente' && (selectedClubId === 'all' || e.clubId === selectedClubId)).length} dossier(s) à valider`}
            percent={metrics.attendanceRate}
            rightBadgeLabel="présence"
            ctaLabel="Valider dossiers"
            onCta={() => onNavigate('enrollments')}
          />

          <div className="card-peach rounded-[24px] p-4 flex items-center justify-between gap-3">
            <div className="min-w-0 space-y-1.5">
              <p className="font-display text-sm font-bold text-petrol-900 dark:text-white">
                Badges, Étoiles &amp; Listes A4
              </p>
              <p className="text-xs text-petrol-700/80 dark:text-slate-300">
                {metrics.upcomingTournaments} tournois · {(db.groups || []).length} groupes actifs
              </p>
              <div className="flex flex-wrap gap-2 pt-0.5">
                <button
                  type="button"
                  onClick={() => onNavigate('badges')}
                  className="rounded-full bg-petrol-800 px-3 py-1 text-[11px] font-bold text-white cursor-pointer"
                >
                  Badges &amp; Niveaux
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('prints')}
                  className="rounded-full bg-white px-3 py-1 text-[11px] font-bold text-petrol-900 border border-petrol-900/15 cursor-pointer"
                >
                  Imprimer listes
                </button>
              </div>
            </div>
            <img
referrerPolicy="no-referrer"               src={THEME_ASSETS.analytics}
              alt="Statistiques PulseClub"
              className="h-20 w-20 shrink-0 rounded-2xl object-cover shadow-xs"
            />
          </div>
        </div>

        <div className="lg:col-span-7 min-w-0">
          <BentoScheduleWidget
            heading="Accès rapides du jour"
            items={[
              {
                id: 'adm-groups',
                title: 'Groupes & Âges',
                meta: `${(db.groups || []).length} groupes créés`,
                tone: 'peach',
                imageUrl: THEME_ASSETS.groups,
                onClick: () => onNavigate('groups'),
              },
              {
                id: 'adm-feedback',
                title: 'Feedbacks & Avis',
                meta: `${(db.feedbacks || []).length} retours reçus`,
                tone: 'peach',
                imageUrl: THEME_ASSETS.feedback,
                onClick: () => onNavigate('feedback'),
              },
              {
                id: 'adm-tournaments',
                title: 'Tournois & Brackets',
                meta: `${(db.tournaments || []).length} tableaux actifs`,
                tone: 'white',
                imageUrl: THEME_ASSETS.tournament,
                onClick: () => onNavigate('tournaments'),
              },
              {
                id: 'adm-holidays',
                title: 'Jours fériés DZ',
                meta: `${(db.holidays || []).length} dates · voir plus`,
                tone: 'petrol',
                onClick: () => onNavigate('holidays'),
              },
            ]}
          />
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map((kpi, idx) => {
          const Icon = kpi.icon;
          return (
            <motion.button
              key={kpi.label}
              type="button"
              onClick={kpi.action}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.28, delay: idx * 0.04, ease: EASE_SMOOTH }}
              whileHover={{ y: -2 }}
              className="group text-left rounded-2xl border border-slate-200 bg-white p-5 transition-colors hover:border-apricot-400 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-apricot-400 cursor-pointer"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  {kpi.label}
                </span>
                <Icon className="h-4 w-4 text-slate-400 group-hover:text-apricot-600 dark:group-hover:text-apricot-400 transition-colors" />
              </div>
              <div className="mt-2.5 font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100 tabular-nums">
                {kpi.value}
              </div>
              <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400 truncate">
                {kpi.detail}
              </p>
            </motion.button>
          );
        })}
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Revenue Trend */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.32, delay: 0.12, ease: EASE_SMOOTH }}
          className="xl:col-span-7 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 dark:border-slate-800 dark:bg-slate-900"
        >
          <div className="flex items-center justify-between gap-4 mb-5">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                Évolution des revenus
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Abonnements, extras à la séance, tournois et recharges prépayées
              </p>
            </div>
            <span className="text-xs font-mono tabular-nums text-petrol-800 dark:text-apricot-400">
              {formatCurrency(metrics.totalRevenue, currency)} ce mois
            </span>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={metrics.monthlyTrend} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="pulseTealGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#F5AA46" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#F5AA46" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                <XAxis dataKey="month" stroke={axisColor} fontSize={12} tickLine={false} axisLine={false} />
                <YAxis
                  width={48}
                  stroke={axisColor}
                  fontSize={12}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(v: number) => (v >= 1000 ? `${Math.round(v / 1000)}k` : `${v}`)}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: tooltipBg,
                    borderColor: tooltipBorder,
                    borderRadius: '12px',
                    fontSize: '12px',
                  }}
                  formatter={(value: unknown) => [formatCurrency(Number(value), currency), 'Revenus']}
                />
                <Area
                  type="monotone"
                  dataKey="revenus"
                  stroke="#F5AA46"
                  strokeWidth={2.5}
                  fill="url(#pulseTealGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </motion.div>

        {/* Cash vs Prepaid by Club */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.32, delay: 0.16, ease: EASE_SMOOTH }}
          className="xl:col-span-5 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 dark:border-slate-800 dark:bg-slate-900"
        >
          <div className="mb-5">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
              Recettes par salle &amp; mode de paiement
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Comparaison espèces et cartes prépayées
            </p>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={metrics.revenueByClub} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                <XAxis dataKey="name" stroke={axisColor} fontSize={12} tickLine={false} axisLine={false} />
                <YAxis
                  width={48}
                  stroke={axisColor}
                  fontSize={12}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(v: number) => (v >= 1000 ? `${Math.round(v / 1000)}k` : `${v}`)}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: tooltipBg,
                    borderColor: tooltipBorder,
                    borderRadius: '12px',
                    fontSize: '12px',
                  }}
                  formatter={(value: unknown, name: unknown) => [
                    formatCurrency(Number(value), currency),
                    name === 'cash' ? 'Espèces' : 'Carte prépayée',
                  ]}
                />
                <Bar dataKey="cash" name="cash" fill={dark ? '#CBD5E1' : '#0F172A'} radius={[6, 6, 0, 0]} maxBarSize={32} />
                <Bar dataKey="prepaid" name="prepaid" fill="#F5AA46" radius={[6, 6, 0, 0]} maxBarSize={32} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-3 flex items-center justify-center gap-6 text-xs text-slate-500 dark:text-slate-400">
            <span className="inline-flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-sm bg-slate-900 dark:bg-slate-200" />
              Espèces
            </span>
            <span className="inline-flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-sm bg-petrol-800" />
              Carte prépayée
            </span>
          </div>
        </motion.div>
      </div>

      {/* Bottom Split: Disciplines / Alerts / Featured Tournament */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Disciplines breakdown */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
              Disciplines populaires
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('clubs')}
              className="text-xs font-medium text-petrol-800 hover:text-petrol-900 dark:text-apricot-400 cursor-pointer"
            >
              Voir salles
            </button>
          </div>
          <div className="space-y-3.5">
            {metrics.membersByDiscipline.slice(0, 5).map((item) => {
              const pct = metrics.totalMembers > 0 ? Math.round((item.count / metrics.totalMembers) * 100) : 0;
              return (
                <div key={item.discipline}>
                  <div className="flex items-center justify-between text-sm mb-1.5">
                    <span className="font-medium text-slate-800 dark:text-slate-200">{item.discipline}</span>
                    <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                      {item.count} inscrits · {pct}%
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <motion.div
                      initial={{ scaleX: 0 }}
                      animate={{ scaleX: Math.max(0.06, pct / 100) }}
                      transition={{ duration: 0.45, ease: EASE_SMOOTH }}
                      style={{ transformOrigin: 'left center' }}
                      className="h-full w-full rounded-full bg-petrol-800"
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Unread Alerts */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
              Alertes prioritaires
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('notifications')}
              className="text-xs font-medium text-petrol-800 hover:text-petrol-900 dark:text-apricot-400 cursor-pointer"
            >
              Tout voir ({unreadRoleNotifications.length})
            </button>
          </div>
          {urgentAlerts.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-500 dark:text-slate-400">
              Aucune alerte non lue pour le moment.
            </p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {urgentAlerts.map((alert) => (
                <button
                  key={alert.id}
                  type="button"
                  onClick={() => onNavigate((alert.actionView as AdminView) || 'notifications')}
                  className="w-full py-3 text-left first:pt-0 last:pb-0 hover:bg-slate-50 dark:hover:bg-slate-800/50 rounded-lg px-2 -mx-2 transition-colors cursor-pointer"
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-sm font-medium text-slate-900 dark:text-slate-100 leading-snug">
                      {alert.title}
                    </span>
                    <span
                      className={`text-xs shrink-0 mt-0.5 whitespace-nowrap ${
                        alert.severity === 'urgent'
                          ? 'text-red-600 dark:text-red-400 font-medium'
                          : alert.severity === 'warning'
                          ? 'text-amber-600 dark:text-amber-400 font-medium'
                          : 'text-slate-400'
                      }`}
                    >
                      {alert.severity === 'urgent' ? 'Urgent' : alert.severity === 'warning' ? 'À suivre' : 'Info'}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 line-clamp-2">
                    {alert.message}
                  </p>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Upcoming Tournaments spotlight */}
        <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden dark:border-slate-800 dark:bg-slate-900 flex flex-col">
          <div className="relative h-36 w-full shrink-0">
            <SafeImage
              src={CLUB_IMAGES.tournament}
              alt="Tournois inter-clubs PulseClub"
              className="h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/35 to-transparent" />
            <div className="absolute bottom-3 left-4 right-4 text-white">
              <div className="flex items-center gap-1.5 text-xs text-apricot-200">
                <Trophy className="h-3.5 w-3.5" />
                <span>Calendrier compétitions</span>
              </div>
              <h2 className="font-display text-base font-semibold mt-0.5">
                {tournaments.length} tournois programmés
              </h2>
            </div>
          </div>
          <div className="p-4 flex-1 flex flex-col justify-between gap-3">
            <div className="space-y-2.5">
              {tournaments.map((t) => (
                <div key={t.id} className="flex items-center justify-between gap-3 text-sm">
                  <div className="min-w-0">
                    <p className="font-medium text-slate-900 dark:text-slate-100 truncate">{t.title}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {formatDateShort(t.date)} · {t.discipline}
                    </p>
                  </div>
                  <span className="font-mono text-xs tabular-nums text-slate-600 dark:text-slate-300 shrink-0">
                    {t.registeredMemberIds.length}/{t.capacity}
                  </span>
                </div>
              ))}
            </div>
            <button
              type="button"
              onClick={() => onNavigate('schedule')}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <span>Ouvrir le planning &amp; tournois</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
