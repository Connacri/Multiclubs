import React, { useMemo, useState } from 'react';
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
  Activity,
  ArrowRight,
  Banknote,
  Bell,
  Building2,
  Calendar,
  Clock,
  CreditCard,
  Dumbbell,
  Flame,
  HeartHandshake,
  MessageSquarePlus,
  Ticket,
  Trophy,
  TrendingUp,
  UserPlus,
  Users,
  Zap,
} from 'lucide-react';
import type { AdminView, PulseClubDatabase, SeasonEventTheme } from '../../types/pulseclub';
import { computeDashboardMetrics, formatCurrency, formatDateShort } from '../../utils/logic';
import { computeCoachBriefing } from '../../utils/psychology';
import { CLUB_IMAGES } from '../../data/seedData';
import { THEME_ASSETS } from '../../data/themeAssets';
import { getClubLogo } from '../../utils/seasons';
import { EASE_SMOOTH, SafeImage } from '../shared/UiPrimitives';
import { SeasonBanner } from '../shared/SeasonBanner';
import { ProfileHomeAds } from '../shared/AdSlotBanner';
import {
  AllocationRingCard,
  ArcGaugeCard,
  DatePillBadge,
  EfficiencySparklineCard,
  GreetingPillBar,
  NotchedDarkOfferCard,
  NotchedHeroProgressCard,
  PillAnalyticsListCard,
  RoadmapProgressCard,
  SceneQuickTile,
  SoftMetricTile,
  SummaryActionPillBar,
  WalletAuraCard,
} from '../shared/BentoReferenceKit';
import {
  AnimatedWaveFillCard,
  DotMatrixPercentCard,
  HatchedRadialSplitCard,
  HatchedSparkWidgetCard,
  LiquidAreaKpiCard,
  SilhouetteProgressWidgetCard,
} from '../shared/EditorialWidgets';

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
  const [gaugeShowAttendance, setGaugeShowAttendance] = useState(true);
  const metrics = computeDashboardMetrics(db, selectedClubId);
  const currency = db.settings.currency;
  const dark = db.settings.darkMode;

  const axisColor = dark ? '#94A3B8' : '#64748B';
  const gridColor = dark ? '#1E293B' : '#E2E8F0';
  const tooltipBg = dark ? '#1A1E36' : '#FFFFFF';
  const tooltipBorder = dark ? 'rgba(255,255,255,0.12)' : '#E2E8F0';

  const roleNotifications = notifications ?? db.notifications;
  const unreadRoleNotifications = roleNotifications.filter((n) => !n.read);
  const urgentAlerts = unreadRoleNotifications.slice(0, 4);
  const tournaments = db.events.filter((e) => e.kind === 'tournoi').slice(0, 3);
  const featuredTournament = tournaments[0];
  const selectedClub =
    selectedClubId === 'all' ? undefined : db.clubs.find((c) => c.id === selectedClubId);

  const activeMembersPct =
    metrics.totalMembers > 0
      ? Math.round((metrics.activeMembers / metrics.totalMembers) * 100)
      : 0;
  const pendingEnrollmentsCount = (db.enrollments || []).filter(
    (e) => e.status === 'en_attente' && (selectedClubId === 'all' || e.clubId === selectedClubId)
  ).length;

  const revenueSum = Math.max(1, metrics.cashRevenue + metrics.prepaidRevenue + metrics.extrasRevenue);
  const cashPct = Math.round((metrics.cashRevenue / revenueSum) * 100);
  const prepaidPct = Math.round((metrics.prepaidRevenue / revenueSum) * 100);
  const extrasPct = Math.max(0, 100 - cashPct - prepaidPct);

  const todayMeta = useMemo(() => {
    const now = new Date();
    return {
      dayNumber: now.getDate(),
      weekday: new Intl.DateTimeFormat('fr-FR', { weekday: 'short' }).format(now).replace('.', ''),
      monthLabel: new Intl.DateTimeFormat('fr-FR', { month: 'long' }).format(now),
    };
  }, []);

  const sparklinePoints = useMemo(() => {
    const vals = (metrics.monthlyTrend || []).map((p) => Number(p.revenus || 0));
    return vals.length >= 2 ? vals : [12, 24, 20, 38, 32, 46];
  }, [metrics.monthlyTrend]);

  const peakRevenue = useMemo(
    () => Math.max(...sparklinePoints, 0),
    [sparklinePoints]
  );

  const roadmapLanes = useMemo(() => {
    const pool = (tournaments.length ? tournaments : db.events).slice(0, 3);
    if (!pool.length) {
      return [
        {
          id: 'default-1',
          label: 'Adhésions actives',
          percent: activeMembersPct,
          offsetPct: 0,
          widthPct: 58,
          tone: 'petrol' as const,
          onClick: () => onNavigate('members'),
        },
        {
          id: 'default-2',
          label: 'Taux de présence',
          percent: metrics.attendanceRate,
          offsetPct: 16,
          widthPct: 54,
          tone: 'soft' as const,
          onClick: () => onNavigate('tracking'),
        },
        {
          id: 'default-3',
          label: 'Validation dossiers',
          percent: Math.max(15, 100 - pendingEnrollmentsCount * 10),
          offsetPct: 6,
          widthPct: 64,
          tone: 'apricot' as const,
          onClick: () => onNavigate('enrollments'),
        },
      ];
    }
    const tones: ('petrol' | 'soft' | 'apricot')[] = ['petrol', 'soft', 'apricot'];
    const offsets = [0, 18, 4];
    const widths = [52, 48, 66];
    return pool.map((ev, idx) => {
      const cap = Math.max(1, ev.capacity || 1);
      const pct = Math.min(100, Math.round((ev.registeredMemberIds.length / cap) * 100));
      return {
        id: ev.id,
        label: ev.title,
        percent: pct,
        offsetPct: offsets[idx % offsets.length],
        widthPct: widths[idx % widths.length],
        tone: tones[idx % tones.length],
        avatars: db.clubs.slice(0, 2).map((c) => getClubLogo(c)),
        onClick: () => onNavigate('schedule'),
      };
    });
  }, [activeMembersPct, db.clubs, db.events, metrics.attendanceRate, onNavigate, pendingEnrollmentsCount, tournaments]);

  const axisDates = useMemo(() => {
    const base = new Date();
    return [-2, -1, 0, 1, 2].map((delta) => {
      const d = new Date(base);
      d.setDate(base.getDate() + delta);
      return new Intl.DateTimeFormat('fr-FR', { weekday: 'short', day: 'numeric' })
        .format(d)
        .replace('.', '');
    });
  }, []);

  const disciplineIcons = [Dumbbell, Flame, Activity, Trophy];
  const disciplineRows = metrics.membersByDiscipline.slice(0, 4).map((item, idx) => {
    const pct = metrics.totalMembers > 0 ? Math.round((item.count / metrics.totalMembers) * 100) : 0;
    return {
      id: item.discipline,
      title: item.discipline,
      meta: `${item.count} inscrits`,
      value: `${pct}%`,
      icon: disciplineIcons[idx % disciplineIcons.length],
      onClick: () => onNavigate('clubs'),
    };
  });

  const briefing = computeCoachBriefing(db);
  const clubOptions = [
    { value: 'all', label: `Tous les clubs (${db.clubs.length})` },
    ...db.clubs.map((c) => ({ value: c.id, label: c.name })),
  ];

  return (
    <div className="space-y-6">
      {/* Row 0: Greeting Pill Bar (Ref Image 1) + Date Pill (Ref Image 6) + Club Filter */}
      <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center min-w-0 flex-1">
          <div className="min-w-0 flex-1 max-w-xl">
            <GreetingPillBar
              greeting={
                selectedClub
                  ? `Bonjour, ${selectedClub.name.replace('PulseClub ', '')}`
                  : 'Bonjour, Pilotage PulseClub'
              }
              subtitle={`${metrics.activeMembers} adhérents actifs · ${db.clubs.length} clubs · ${pendingEnrollmentsCount} dossier(s)`}
              avatarUrl={selectedClub ? getClubLogo(selectedClub) : THEME_ASSETS.analytics}
              avatarFallback="PC"
              onAction={() => onNavigate('notifications')}
              actionLabel="Ouvrir les notifications"
            />
          </div>
          <DatePillBadge
            dayNumber={todayMeta.dayNumber}
            weekday={todayMeta.weekday}
            monthLabel={todayMeta.monthLabel}
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenNewMember}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full bg-petrol-950 px-5 text-xs sm:text-sm font-bold text-white hover:bg-petrol-800 dark:bg-apricot-500 dark:text-petrol-950 dark:hover:bg-apricot-400 transition-colors whitespace-nowrap cursor-pointer shadow-sm"
          >
            <UserPlus className="h-4 w-4" />
            <span>Nouvel adhérent</span>
          </button>
        </div>
      </div>

      {/* Club Selector Pills */}
      <div className="flex items-center gap-1.5 rounded-full border border-petrol-900/8 bg-white/90 p-1.5 shadow-xs dark:border-white/10 dark:bg-[#073e46] overflow-x-auto no-scrollbar max-w-full w-fit">
        <button
          type="button"
          onClick={() => onSelectClub('all')}
          className={`rounded-full px-4 py-1.5 text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            selectedClubId === 'all'
              ? 'bg-petrol-950 text-white dark:bg-apricot-500 dark:text-petrol-950'
              : 'text-petrol-700 hover:bg-petrol-50 dark:text-slate-300 dark:hover:bg-white/10'
          }`}
        >
          Tous les clubs
        </button>
        {db.clubs.map((club) => (
          <button
            key={club.id}
            type="button"
            onClick={() => onSelectClub(club.id)}
            className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              selectedClubId === club.id
                ? 'bg-petrol-950 text-white dark:bg-apricot-500 dark:text-petrol-950'
                : 'text-petrol-700 hover:bg-petrol-50 dark:text-slate-300 dark:hover:bg-white/10'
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

      {/* Sponsored Homepage Showcase */}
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

      {/* Editorial Animated KPI & Chart Studio (Admin & Club) */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 items-stretch min-w-0">
        <div className="lg:col-span-5 min-w-0 flex flex-col">
          <LiquidAreaKpiCard
            title={selectedClub ? `Chiffre · ${selectedClub.name.replace('PulseClub ', '')}` : 'Revenus réseau'}
            unitLabel={currency}
            onUnitClick={() => onNavigate('payments')}
            className="flex-1"
            series={[
              {
                id: '7d',
                label: '7J',
                value: formatCurrency(Math.round(metrics.totalRevenue * 0.28), currency),
                delta: `${metrics.activeMembers} actifs`,
                trend: `▲ ${metrics.attendanceRate}%`,
                points: [18, 24, 21, 35, 39, 48, 54],
              },
              {
                id: '30d',
                label: '30J',
                value: formatCurrency(metrics.totalRevenue, currency),
                delta: `${metrics.activeMembers}/${metrics.totalMembers} en règle`,
                trend: `▲ ${activeMembersPct}%`,
                points: [14, 26, 22, 42, 49, 63, 74],
              },
              {
                id: '90d',
                label: '90J',
                value: formatCurrency(Math.round(metrics.totalRevenue + metrics.totalPrepaidFloat), currency),
                delta: `Prépayé ${formatCurrency(metrics.totalPrepaidFloat, currency)}`,
                trend: `▲ ${Math.min(99, activeMembersPct + 6)}%`,
                points: [12, 22, 31, 44, 58, 72, 86],
              },
            ]}
          />
        </div>

        <div className="lg:col-span-7 grid grid-cols-2 gap-3.5 sm:gap-4 min-w-0">
          <HatchedSparkWidgetCard
            title="Présence live"
            value={`${metrics.attendanceRate}% taux moyen`}
            points={[38, 52, 44, 68, 62, 84, Math.max(20, metrics.attendanceRate)]}
            icon={Activity}
            tone="dark"
            onClick={() => onNavigate('tracking')}
          />
          <SilhouetteProgressWidgetCard
            title="Couverture membres"
            progressLabel="Adhésions actives"
            percent={activeMembersPct}
            icon={Users}
            onClick={() => onNavigate('members')}
          />
          <DotMatrixPercentCard
            percent={metrics.attendanceRate}
            title="Assiduité séances"
            icon={Flame}
            onClick={() => onNavigate('schedule')}
          />
          <HatchedRadialSplitCard
            title="Répartition flux"
            primaryPercent={Math.max(10, cashPct)}
            secondaryPercent={Math.max(10, prepaidPct)}
            primaryLabel="Espèces"
            secondaryLabel="Prépayé"
            icon={CreditCard}
            onClick={() => onNavigate('cash_register')}
          />
        </div>
      </div>

      {/* Liquid Wave Level Strip (Animated Battery-Style KPIs) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4 min-w-0">
        <AnimatedWaveFillCard
          label="Membres actifs"
          percent={activeMembersPct}
          subLabel={`${metrics.activeMembers}/${metrics.totalMembers}`}
          tone="orange"
          onClick={() => onNavigate('members')}
        />
        <AnimatedWaveFillCard
          label="Taux de présence"
          percent={metrics.attendanceRate}
          subLabel={`${db.attendance.length} pointages`}
          tone="gargoyle"
          onClick={() => onNavigate('tracking')}
        />
        <AnimatedWaveFillCard
          label="Occupation clubs"
          percent={Math.min(
            100,
            Math.round(
              (metrics.totalMembers /
                Math.max(
                  1,
                  db.clubs.reduce((acc, c) => acc + c.capacity, 0)
                )) *
                100
            )
          )}
          subLabel={`${db.clubs.length} clubs`}
          tone="indigo"
          onClick={() => onNavigate('clubs')}
        />
        <AnimatedWaveFillCard
          label="Dossiers traités"
          percent={
            pendingEnrollmentsCount === 0
              ? 100
              : Math.max(15, 100 - pendingEnrollmentsCount * 12)
          }
          subLabel={`${pendingEnrollmentsCount} en attente`}
          tone="orange"
          onClick={() => onNavigate('enrollments')}
        />
      </div>

      {/* Row 1: Wallet Aura Card (Ref 2) + Arc Dial Gauge (Ref 1) + Analytics Pill List (Ref 1) */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 items-stretch min-w-0">
        <div className={`${disciplineRows.length > 0 ? 'lg:col-span-4' : 'lg:col-span-6'} min-w-0`}>
          <WalletAuraCard
            label={selectedClub ? `Portefeuille · ${selectedClub.city}` : 'Revenus réseau'}
            code={`PC-2026-${(selectedClub?.id || 'MULTI').toUpperCase().slice(0, 8)}`}
            balance={formatCurrency(metrics.totalRevenue, currency)}
            deltaLabel={`${metrics.activeMembers}/${metrics.totalMembers} actifs`}
            icons={[Banknote, CreditCard, Ticket]}
            primaryAction={{
              label: 'Paiements',
              icon: CreditCard,
              onClick: () => onNavigate('payments'),
            }}
            secondaryAction={{
              label: 'Caisse',
              icon: Banknote,
              onClick: () => onNavigate('cash_register'),
            }}
          />
        </div>

        <div className={`${disciplineRows.length > 0 ? 'lg:col-span-4' : 'lg:col-span-6'} min-w-0`}>
          <ArcGaugeCard
            title={gaugeShowAttendance ? 'Taux de présence' : 'Adhérents actifs'}
            subtitle={gaugeShowAttendance ? 'Présences enregistrées' : 'Membres en règle'}
            icon={Activity}
            badgeText={`${metrics.extrasCount} pass extras`}
            percent={gaugeShowAttendance ? metrics.attendanceRate : activeMembersPct}
            valueLabel={`${gaugeShowAttendance ? metrics.attendanceRate : activeMembersPct}%`}
            valueCaption={
              gaugeShowAttendance
                ? `${metrics.expiringSoonCount} expirent bientôt`
                : `${metrics.activeMembers} sur ${metrics.totalMembers}`
            }
            markerLabel={gaugeShowAttendance ? 'Présence' : 'Actifs'}
            toggleActive={gaugeShowAttendance}
            onToggle={() => setGaugeShowAttendance((v) => !v)}
            toggleOnLabel="Prés."
            toggleOffLabel="Actifs"
          />
        </div>

        {disciplineRows.length > 0 && (
          <div className="lg:col-span-4 min-w-0">
            <PillAnalyticsListCard
              title="Disciplines populaires"
              subtitle="Répartition des inscriptions"
              icon={Zap}
              items={disciplineRows}
              onHeaderAction={() => onNavigate('clubs')}
              headerActionLabel="Voir les clubs"
            />
          </div>
        )}
      </div>

      {/* Row 2: Notched Apricot Hero (Ref 6) + Allocation Ring Card (Ref 3) + Summary Bar (Ref 1) */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 items-stretch min-w-0">
        <div className="lg:col-span-5 min-w-0">
          <NotchedHeroProgressCard
            avatarUrl={selectedClub ? getClubLogo(selectedClub) : THEME_ASSETS.groups}
            avatarFallback="PC"
            ownerName={selectedClub ? selectedClub.managerName : 'Direction réseau'}
            ownerRole={selectedClub ? selectedClub.name : `${db.clubs.length} clubs connectés`}
            title={selectedClub ? selectedClub.name : 'Activité multi-clubs'}
            subtitle={briefing.energyHeadline}
            progressLabel="Couverture adhésions actives"
            percent={activeMembersPct}
            options={clubOptions}
            selectedValue={selectedClubId}
            onSelectChange={onSelectClub}
            onSubmit={() => onNavigate('enrollments')}
            cornerButtons={[
              {
                icon: Bell,
                label: 'Notifications',
                onClick: () => onNavigate('notifications'),
              },
              {
                icon: Users,
                label: 'Adhérents',
                onClick: () => onNavigate('members'),
              },
            ]}
          />
        </div>

        <div className="lg:col-span-7 flex flex-col justify-between gap-4 min-w-0">
          <AllocationRingCard
            label="Solde cartes prépayées & encaissements"
            value={formatCurrency(metrics.totalPrepaidFloat, currency)}
            subValue={`${db.prepaidCards.filter((c) => c.status === 'active').length} cartes actives`}
            trendLabel={`${metrics.attendanceRate}% présence`}
            ringPercent={prepaidPct || 50}
            ringValue={formatCurrency(metrics.totalRevenue, currency).replace(/\s*DZD|\s*EUR/, '')}
            ringCaption="Total"
            allocations={[
              {
                id: 'cash',
                label: 'Espèces',
                meta: `${cashPct}% part`,
                percent: cashPct,
                icon: Banknote,
                onClick: () => onNavigate('cash_register'),
              },
              {
                id: 'prepaid',
                label: 'Prépayé',
                meta: `${prepaidPct}% part`,
                percent: prepaidPct,
                icon: CreditCard,
                onClick: () => onNavigate('payments'),
              },
              {
                id: 'extras',
                label: 'Extras',
                meta: `${extrasPct}% part`,
                percent: extrasPct,
                icon: Ticket,
                onClick: () => onNavigate('extras'),
              },
            ]}
          />

          <SummaryActionPillBar
            title={`${(db.groups || []).length} groupes · ${metrics.upcomingTournaments} tournois`}
            subtitle={`${briefing.firstVisitCount} 1re visite · ${briefing.returningSoftlyCount} retours doux`}
            actionLabel="Voir tout"
            onAction={() => onNavigate('groups')}
            onAdd={() => onNavigate('groups')}
            addLabel="Gérer les groupes"
          />
        </div>
      </div>

      {/* Row 3: Roadmap Gantt (Ref 6) + Dark Sparkline (Ref 6) + Notched Dark Featured Card (Ref 4) */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 items-stretch min-w-0">
        <div className="lg:col-span-5 min-w-0">
          <RoadmapProgressCard
            title="Feuille de route & séances"
            ctaLabel="Ajouter"
            onCta={() => onNavigate('schedule')}
            items={roadmapLanes}
            axisLabels={axisDates}
          />
        </div>

        <div className="lg:col-span-3 flex flex-col gap-4 min-w-0">
          <EfficiencySparklineCard
            title="Revenus mensuels"
            subtitle="Tendance réseau"
            peakLabel={formatCurrency(peakRevenue, currency).replace(/\s*DZD|\s*EUR/, '')}
            points={sparklinePoints}
          />
          <SoftMetricTile
            label="Dossiers en attente & retours"
            value={String(pendingEnrollmentsCount + unreadRoleNotifications.length)}
            unit="à traiter"
            icon={Clock}
          />
        </div>

        <div className="lg:col-span-4 min-w-0">
          <NotchedDarkOfferCard
            categoryLabel={featuredTournament?.discipline || 'Compétition'}
            organization={selectedClub?.name || 'PulseClub Réseau'}
            title={featuredTournament?.title || 'Planifier le prochain tournoi'}
            logoIcon={Trophy}
            specs={[
              {
                label: 'Format',
                value: featuredTournament ? 'Tournoi' : 'Libre',
              },
              {
                label: 'Ville',
                value: selectedClub?.city || db.clubs[0]?.city || 'Alger',
              },
              {
                label: 'Date',
                value: featuredTournament ? formatDateShort(featuredTournament.date) : 'À fixer',
              },
            ]}
            description={
              featuredTournament
                ? `${featuredTournament.registeredMemberIds.length} inscrits sur ${featuredTournament.capacity} places. Suivez les matchs et brackets en direct.`
                : 'Ouvrez le planning multi-clubs pour programmer un tournoi, une session spéciale ou un stage intensif.'
            }
            footerValue={
              featuredTournament
                ? `${featuredTournament.registeredMemberIds.length} / ${featuredTournament.capacity} places`
                : `${db.clubs.length} clubs`
            }
            ctaLabel="Ouvrir"
            onCta={() => onNavigate('schedule')}
          />
        </div>
      </div>

      {/* Quick Scene Tiles (Ref Image 1) */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <SceneQuickTile
          title="Clubs & Salles"
          subtitle={`${db.clubs.length} sites actifs`}
          icon={Building2}
          tone="petrol"
          onClick={() => onNavigate('clubs')}
        />
        <SceneQuickTile
          title="Feedbacks & Avis"
          subtitle={`${(db.feedbacks || []).length} retours reçus`}
          icon={MessageSquarePlus}
          tone="white"
          onClick={() => onNavigate('feedback')}
        />
        <SceneQuickTile
          title="Tournois & Brackets"
          subtitle={`${(db.tournaments || []).length} tableaux actifs`}
          icon={Trophy}
          tone="apricot"
          onClick={() => onNavigate('tournaments')}
        />
        <SceneQuickTile
          title="Briefing Coach"
          subtitle={`${briefing.dignityPauseCount + briefing.busyOrRecoveryCount} rythme doux`}
          icon={HeartHandshake}
          tone="white"
          onClick={() => onNavigate('coach_hub')}
        />
      </div>

      {/* Seasonal & Event Theme Banner */}
      {onChangeSeasonTheme && (
        <SeasonBanner
          activeTheme={db.settings.seasonTheme}
          onChangeTheme={onChangeSeasonTheme}
        />
      )}

      {/* Charts Grid */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, ease: EASE_SMOOTH }}
          className="xl:col-span-7 bento-surface rounded-[30px] p-5 sm:p-6"
        >
          <div className="flex items-center justify-between gap-4 mb-5">
            <div>
              <h2 className="font-display text-base font-extrabold text-petrol-950 dark:text-slate-100">
                Évolution des revenus
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Abonnements, extras à la séance, tournois et recharges prépayées
              </p>
            </div>
            <span className="inline-flex items-center gap-1 rounded-full bg-petrol-50 px-3 py-1 text-xs font-mono font-bold tabular-nums text-petrol-900 dark:bg-white/8 dark:text-apricot-300">
              <TrendingUp className="h-3.5 w-3.5" />
              {formatCurrency(metrics.totalRevenue, currency)}
            </span>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={metrics.monthlyTrend} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="pulseTealGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#F88324" stopOpacity={0.32} />
                    <stop offset="95%" stopColor="#F88324" stopOpacity={0.02} />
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
                    borderRadius: '16px',
                    fontSize: '12px',
                  }}
                  formatter={(value: unknown) => [formatCurrency(Number(value), currency), 'Revenus']}
                />
                <Area
                  type="monotone"
                  dataKey="revenus"
                  stroke="#F88324"
                  strokeWidth={2.5}
                  fill="url(#pulseTealGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.05, ease: EASE_SMOOTH }}
          className="xl:col-span-5 bento-surface rounded-[30px] p-5 sm:p-6"
        >
          <div className="mb-5">
            <h2 className="font-display text-base font-extrabold text-petrol-950 dark:text-slate-100">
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
                    borderRadius: '16px',
                    fontSize: '12px',
                  }}
                  formatter={(value: unknown, name: unknown) => [
                    formatCurrency(Number(value), currency),
                    name === 'cash' ? 'Espèces' : 'Carte prépayée',
                  ]}
                />
                <Bar dataKey="cash" name="cash" fill={dark ? '#8ed4d4' : '#073e46'} radius={[10, 10, 0, 0]} maxBarSize={32} />
                <Bar dataKey="prepaid" name="prepaid" fill="#F88324" radius={[10, 10, 0, 0]} maxBarSize={32} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-3 flex items-center justify-center gap-6 text-xs text-slate-500 dark:text-slate-400">
            <span className="inline-flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full bg-petrol-800 dark:bg-petrol-300" />
              Espèces
            </span>
            <span className="inline-flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full bg-apricot-500" />
              Carte prépayée
            </span>
          </div>
        </motion.div>
      </div>

      {/* Priority Alerts & Upcoming Competitions */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <div className="bento-surface rounded-[30px] p-5 sm:p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-base font-extrabold text-petrol-950 dark:text-slate-100">
              Alertes prioritaires
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('notifications')}
              className="rounded-full bg-petrol-50 px-3 py-1 text-xs font-bold text-petrol-900 hover:bg-petrol-100 dark:bg-white/8 dark:text-apricot-300 cursor-pointer"
            >
              Tout voir ({unreadRoleNotifications.length})
            </button>
          </div>
          {urgentAlerts.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-500 dark:text-slate-400">
              Aucune alerte non lue pour le moment.
            </p>
          ) : (
            <div className="space-y-2.5">
              {urgentAlerts.map((alert) => (
                <button
                  key={alert.id}
                  type="button"
                  onClick={() => onNavigate((alert.actionView as AdminView) || 'notifications')}
                  className="bento-pill-row w-full flex items-start justify-between gap-3 rounded-2xl p-3.5 text-start cursor-pointer"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-petrol-950 dark:text-slate-100 truncate">
                      {alert.title}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 line-clamp-1">
                      {alert.message}
                    </p>
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold shrink-0 whitespace-nowrap ${
                      alert.severity === 'urgent'
                        ? 'bg-rose-100 text-rose-800 dark:bg-rose-500/20 dark:text-rose-200'
                        : alert.severity === 'warning'
                        ? 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-200'
                        : 'bg-white text-slate-600 dark:bg-white/10 dark:text-slate-300'
                    }`}
                  >
                    {alert.severity === 'urgent' ? 'Urgent' : alert.severity === 'warning' ? 'À suivre' : 'Info'}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="bento-surface rounded-[30px] overflow-hidden flex flex-col">
          <div className="relative h-36 w-full shrink-0">
            <SafeImage
              src={CLUB_IMAGES.tournament}
              alt="Tournois inter-clubs PulseClub"
              className="h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-petrol-950/85 via-petrol-950/35 to-transparent" />
            <div className="absolute bottom-3 inset-x-5 text-white">
              <div className="flex items-center gap-1.5 text-xs text-apricot-200">
                <Calendar className="h-3.5 w-3.5" />
                <span>Calendrier compétitions</span>
              </div>
              <h2 className="font-display text-base font-extrabold mt-0.5">
                {tournaments.length} tournois programmés
              </h2>
            </div>
          </div>
          <div className="p-5 flex-1 flex flex-col justify-between gap-3">
            <div className="space-y-2">
              {tournaments.map((t) => (
                <div key={t.id} className="bento-pill-row flex items-center justify-between gap-3 rounded-full px-4 py-2.5 text-sm">
                  <div className="min-w-0">
                    <p className="font-bold text-petrol-950 dark:text-slate-100 truncate">{t.title}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {formatDateShort(t.date)} · {t.discipline}
                    </p>
                  </div>
                  <span className="font-mono text-xs font-bold tabular-nums text-petrol-900 dark:text-apricot-300 shrink-0">
                    {t.registeredMemberIds.length}/{t.capacity}
                  </span>
                </div>
              ))}
            </div>
            <button
              type="button"
              onClick={() => onNavigate('schedule')}
              className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-full bg-petrol-950 px-5 text-xs font-bold text-white hover:bg-petrol-800 dark:bg-apricot-500 dark:text-petrol-950 transition-colors cursor-pointer"
            >
              <span>Ouvrir le planning &amp; tournois</span>
              <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
