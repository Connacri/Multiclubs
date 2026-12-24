import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Ban,
  BellRing,
  Building2,
  CalendarClock,
  CheckCircle2,
  Megaphone,
  PauseCircle,
  Pencil,
  PlayCircle,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
  Trash2,
  Trophy,
  UserCheck,
  Users,
  UsersRound,
  ShoppingBag,
} from 'lucide-react';
import type {
  AdCampaign,
  AdStatus,
  CatalogItem,
  Club,
  ClubRoleRequest,
  CoachProfile,
  InterestGroup,
  Member,
  ModerationStatus,
  PulseClubDatabase,
  RoleChangeRequest,
  ScheduleEvent,
  Tournament,
} from '../../types/pulseclub';
import {
  PRIMARY_ADMIN_EMAIL,
  buildGovernanceSummary,
  MONTHLY_UPDATE_INTERVAL_DAYS,
} from '../../utils/governance';
import { formatDateShort } from '../../utils/logic';
import { FreshnessBadge, ModerationStatusPill, ClubVerificationBadge } from '../shared/FreshnessBadge';
import { isClubDossierComplete } from '../../utils/roleRequestLogic';
import { Modal } from '../shared/UiPrimitives';
import {
  DocumentPreviewModal,
  DocumentThumbnailCard,
  type DocumentPreviewItem,
} from '../shared/DocumentPreviewModal';
import type { FeatureVisibilityConfig } from '../../types/pulseclub';
import { countTotalHiddenFeatures } from '../../utils/featureVisibility';
import { FounderFeatureVisibilityPanel } from './FounderFeatureVisibilityPanel';

export type GovernableEntityKind =
  | 'club'
  | 'club_role'
  | 'ad'
  | 'coach'
  | 'member'
  | 'event'
  | 'tournament'
  | 'group'
  | 'catalog';

export interface GovernanceActions {
  onModerateClub: (clubId: string, status: ModerationStatus, reason?: string) => void;
  onEditClub: (clubId: string, patch: Partial<Club>) => void;
  onDeleteClub: (clubId: string) => void;
  onModerateClubRole: (requestId: string, status: ModerationStatus, reason?: string) => void;
  onDeleteClubRole: (requestId: string) => void;
  onModerateRoleRequest?: (requestId: string, status: ModerationStatus, reason?: string) => void;
  onDeleteRoleRequest?: (requestId: string) => void;
  onModerateAd: (adId: string, status: AdStatus, reason?: string) => void;
  onEditAd: (adId: string, patch: Partial<AdCampaign>) => void;
  onDeleteAd: (adId: string) => void;
  onModerateCoach: (coachId: string, status: ModerationStatus, reason?: string) => void;
  onEditCoach: (coachId: string, patch: Partial<CoachProfile>) => void;
  onDeleteCoach: (coachId: string) => void;
  onModerateMember: (memberId: string, status: ModerationStatus, reason?: string) => void;
  onEditMember: (memberId: string, patch: Partial<Member>) => void;
  onDeleteMember: (memberId: string) => void;
  onModerateEvent: (eventId: string, status: 'actif' | 'pause' | 'suspendu' | 'revoque', reason?: string) => void;
  onEditEvent: (eventId: string, patch: Partial<ScheduleEvent>) => void;
  onDeleteEvent: (eventId: string) => void;
  onModerateTournament: (id: string, status: 'actif' | 'pause' | 'suspendu' | 'revoque', reason?: string) => void;
  onEditTournament: (id: string, patch: Partial<Tournament>) => void;
  onDeleteTournament: (id: string) => void;
  onModerateGroup: (id: string, status: 'actif' | 'pause' | 'suspendu' | 'revoque', reason?: string) => void;
  onEditGroup: (id: string, patch: Partial<InterestGroup>) => void;
  onDeleteGroup: (id: string) => void;
  onModerateCatalog: (id: string, status: 'actif' | 'pause' | 'suspendu' | 'revoque', reason?: string) => void;
  onEditCatalog: (id: string, patch: Partial<CatalogItem>) => void;
  onDeleteCatalog: (id: string) => void;
  onSendMonthlyWarning: (
    target: { kind: 'club' | 'coach'; id: string } | 'all_overdue',
    customMessage?: string
  ) => void;
  onUpdateThresholdDays: (days: number) => void;
  onSaveFeatureVisibility?: (next: FeatureVisibilityConfig) => void;
}

export type GovernanceTab = 'validations' | 'freshness' | 'people' | 'content' | 'visibility';

interface PendingActionModal {
  kind: GovernableEntityKind;
  id: string;
  label: string;
  action: 'pause' | 'suspendu' | 'revoque' | 'refusee' | 'delete';
}

interface EditTarget {
  kind: Exclude<GovernableEntityKind, 'club_role'>;
  id: string;
  title: string;
  field1Label: string;
  field1Value: string;
  field2Label?: string;
  field2Value?: string;
  field3Label?: string;
  field3Value?: string;
}

export function GovernanceView({
  db,
  isPrimaryAdmin,
  actorEmail,
  actions,
  initialTab,
  onConsumeInitialTab,
}: {
  db: PulseClubDatabase;
  isPrimaryAdmin: boolean;
  actorEmail?: string | null;
  actions: GovernanceActions;
  initialTab?: GovernanceTab | null;
  onConsumeInitialTab?: () => void;
}) {
  const thresholdDays = db.settings.monthlyWarningDaysThreshold || MONTHLY_UPDATE_INTERVAL_DAYS;
  const summary = useMemo(
    () => buildGovernanceSummary(db, thresholdDays),
    [db, thresholdDays]
  );

  const [tab, setTab] = useState<GovernanceTab>(initialTab || 'validations');
  useEffect(() => {
    if (initialTab) {
      setTab(initialTab);
      onConsumeInitialTab?.();
    }
  }, [initialTab, onConsumeInitialTab]);
  const [warningMessage, setWarningMessage] = useState(
    'Rappel mensuel : veuillez vérifier et mettre à jour vos données et votre planning (horaires, coachs, tarifs) pour garantir leur exactitude auprès des adhérents et du public.'
  );
  const [pendingAction, setPendingAction] = useState<PendingActionModal | null>(null);
  const [docViewer, setDocViewer] = useState<{ items: DocumentPreviewItem[]; index: number } | null>(null);
  const [actionReason, setActionReason] = useState('');
  const [editTarget, setEditTarget] = useState<EditTarget | null>(null);

  const clubMap = useMemo(
    () => Object.fromEntries(db.clubs.map((c) => [c.id, c.name])),
    [db.clubs]
  );

  const clubRoleRequests: ClubRoleRequest[] = db.clubRoleRequests || [];
  const roleRequests: RoleChangeRequest[] = db.roleRequests || [];
  const coaches: CoachProfile[] = db.coaches || [];
  const ads: AdCampaign[] = db.ads || [];
  const tournaments: Tournament[] = db.tournaments || [];
  const groups: InterestGroup[] = db.groups || [];
  const catalogItems: CatalogItem[] = db.catalog || [];

  const canPubliclyApproveClubOrAd = isPrimaryAdmin;

  const executePendingAction = () => {
    if (!pendingAction) return;
    const reason = actionReason.trim() || undefined;
    const { kind, id, action } = pendingAction;

    if (action === 'delete') {
      if (kind === 'club') actions.onDeleteClub(id);
      else if (kind === 'club_role') actions.onDeleteClubRole(id);
      else if (kind === 'ad') actions.onDeleteAd(id);
      else if (kind === 'coach') actions.onDeleteCoach(id);
      else if (kind === 'member') actions.onDeleteMember(id);
      else if (kind === 'event') actions.onDeleteEvent(id);
      else if (kind === 'tournament') actions.onDeleteTournament(id);
      else if (kind === 'group') actions.onDeleteGroup(id);
      else if (kind === 'catalog') actions.onDeleteCatalog(id);
    } else if (kind === 'club') {
      actions.onModerateClub(id, action, reason);
    } else if (kind === 'club_role') {
      actions.onModerateClubRole(id, action, reason);
    } else if (kind === 'ad') {
      actions.onModerateAd(id, action === 'suspendu' ? 'pause' : action, reason);
    } else if (kind === 'coach') {
      actions.onModerateCoach(id, action, reason);
    } else if (kind === 'member') {
      actions.onModerateMember(id, action, reason);
    } else if (kind === 'event') {
      actions.onModerateEvent(id, action === 'refusee' ? 'revoque' : action, reason);
    } else if (kind === 'tournament') {
      actions.onModerateTournament(id, action === 'refusee' ? 'revoque' : action, reason);
    } else if (kind === 'group') {
      actions.onModerateGroup(id, action === 'refusee' ? 'revoque' : action, reason);
    } else if (kind === 'catalog') {
      actions.onModerateCatalog(id, action === 'refusee' ? 'revoque' : action, reason);
    }

    setPendingAction(null);
    setActionReason('');
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editTarget) return;
    const { kind, id, field1Value, field2Value, field3Value } = editTarget;
    if (kind === 'club') {
      actions.onEditClub(id, {
        name: field1Value.trim() || undefined,
        openingHours: field2Value?.trim() || undefined,
        phone: field3Value?.trim() || undefined,
      });
    } else if (kind === 'ad') {
      actions.onEditAd(id, {
        title: field1Value.trim() || undefined,
        subtitle: field2Value?.trim() || undefined,
        promoCode: field3Value?.trim() || undefined,
      });
    } else if (kind === 'coach') {
      actions.onEditCoach(id, {
        name: field1Value.trim() || undefined,
        phone: field2Value?.trim() || undefined,
        bio: field3Value?.trim() || undefined,
      });
    } else if (kind === 'member') {
      actions.onEditMember(id, {
        fullName: field1Value.trim() || undefined,
        phone: field2Value?.trim() || undefined,
        notes: field3Value?.trim() || undefined,
      });
    } else if (kind === 'event') {
      actions.onEditEvent(id, {
        title: field1Value.trim() || undefined,
        room: field2Value?.trim() || undefined,
        coach: field3Value?.trim() || undefined,
      });
    } else if (kind === 'tournament') {
      actions.onEditTournament(id, {
        title: field1Value.trim() || undefined,
        prizePool: field2Value?.trim() || undefined,
      });
    } else if (kind === 'group') {
      actions.onEditGroup(id, {
        name: field1Value.trim() || undefined,
        scheduleNote: field2Value?.trim() || undefined,
      });
    } else if (kind === 'catalog') {
      actions.onEditCatalog(id, {
        title: field1Value.trim() || undefined,
        description: field2Value?.trim() || undefined,
        price: field3Value ? Math.max(0, Number(field3Value) || 0) : undefined,
      });
    }
    setEditTarget(null);
  };

  const renderModerationButtons = (
    kind: GovernableEntityKind,
    id: string,
    label: string,
    currentStatus: string | undefined,
    opts?: {
      requirePrimaryForApprove?: boolean;
      onApprove?: () => void;
      onEdit?: () => void;
    }
  ) => {
    const isActive =
      !currentStatus ||
      currentStatus === 'valide' ||
      currentStatus === 'active' ||
      currentStatus === 'actif';
    const approveDisabled = Boolean(opts?.requirePrimaryForApprove && !canPubliclyApproveClubOrAd);

    return (
      <div className="flex flex-wrap items-center gap-1.5">
        {!isActive && opts?.onApprove && (
          <button
            type="button"
            disabled={approveDisabled}
            title={
              approveDisabled
                ? `Validation publique réservée à ${PRIMARY_ADMIN_EMAIL}`
                : 'Valider et activer'
            }
            onClick={opts.onApprove}
            className="inline-flex min-h-[32px] items-center gap-1 rounded-full bg-emerald-600 px-3 text-[11px] font-bold text-white hover:bg-emerald-700 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
          >
            <PlayCircle className="h-3.5 w-3.5" />
            <span>Valider / Activer</span>
          </button>
        )}
        {opts?.onEdit && (
          <button
            type="button"
            onClick={opts.onEdit}
            className="inline-flex min-h-[32px] items-center gap-1 rounded-full border border-petrol-200 bg-white px-2.5 text-[11px] font-bold text-petrol-900 hover:border-apricot-500 cursor-pointer dark:border-white/15 dark:bg-petrol-900 dark:text-white"
          >
            <Pencil className="h-3 w-3" />
            <span>Éditer</span>
          </button>
        )}
        {currentStatus !== 'pause' && (
          <button
            type="button"
            onClick={() => setPendingAction({ kind, id, label, action: 'pause' })}
            className="inline-flex min-h-[32px] items-center gap-1 rounded-full bg-slate-100 px-2.5 text-[11px] font-bold text-slate-700 hover:bg-slate-200 cursor-pointer dark:bg-white/10 dark:text-slate-200"
          >
            <PauseCircle className="h-3 w-3" />
            <span>Pause</span>
          </button>
        )}
        {currentStatus !== 'suspendu' && (
          <button
            type="button"
            onClick={() => setPendingAction({ kind, id, label, action: 'suspendu' })}
            className="inline-flex min-h-[32px] items-center gap-1 rounded-full bg-amber-100 px-2.5 text-[11px] font-bold text-amber-900 hover:bg-amber-200 cursor-pointer dark:bg-amber-500/20 dark:text-amber-200"
          >
            <ShieldAlert className="h-3 w-3" />
            <span>Suspendre</span>
          </button>
        )}
        {currentStatus !== 'revoque' && (
          <button
            type="button"
            onClick={() => setPendingAction({ kind, id, label, action: 'revoque' })}
            className="inline-flex min-h-[32px] items-center gap-1 rounded-full bg-rose-100 px-2.5 text-[11px] font-bold text-rose-800 hover:bg-rose-200 cursor-pointer dark:bg-rose-500/20 dark:text-rose-200"
          >
            <Ban className="h-3 w-3" />
            <span>Révoquer</span>
          </button>
        )}
        <button
          type="button"
          onClick={() => setPendingAction({ kind, id, label, action: 'delete' })}
          aria-label={`Supprimer ${label}`}
          className="inline-flex h-[32px] w-[32px] items-center justify-center rounded-full border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 cursor-pointer dark:border-rose-500/30 dark:bg-rose-950/40 dark:text-rose-300"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <section className="card-petrol relative overflow-hidden rounded-3xl p-5 sm:p-7 text-white">
        <div className="relative z-10 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="space-y-2 max-w-3xl">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[11px] font-bold text-apricot-300">
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>
                {isPrimaryAdmin
                  ? `Super-Admin vérifié · ${PRIMARY_ADMIN_EMAIL}`
                  : `Admin délégué · Validation publique Clubs & Ads réservée à ${PRIMARY_ADMIN_EMAIL}`}
              </span>
            </span>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight">
              Gouvernance, validations &amp; mises à jour mensuelles
            </h1>
            <p className="text-sm text-white/85 leading-relaxed">
              Validez les rôles clubs et les publicités avant leur mise en ligne ({PRIMARY_ADMIN_EMAIL}), supervisez la validation des coachs et adhérents par les clubs, avertissez chaque mois les retards de mise à jour, et mettez en pause, suspendez, révoquez, éditez ou supprimez n’importe quel profil ou contenu.
            </p>
          </div>

          <button
            type="button"
            onClick={() => actions.onSendMonthlyWarning('all_overdue', warningMessage)}
            disabled={summary.overdueClubs.length + summary.overdueCoaches.length === 0}
            className="btn-amber inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-full bg-apricot-500 px-5 text-xs sm:text-sm font-extrabold text-petrol-950 hover:bg-apricot-400 disabled:opacity-50 cursor-pointer"
          >
            <BellRing className="h-4 w-4" />
            <span>
              Avertir tous les retards ({summary.overdueClubs.length + summary.overdueCoaches.length})
            </span>
          </button>
        </div>

        {/* KPI Row */}
        <div className="relative z-10 mt-6 grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="rounded-2xl bg-white/10 border border-white/15 p-3.5">
            <p className="font-display text-2xl font-extrabold tabular-nums">
              {isPrimaryAdmin
                ? summary.pendingPrimaryAdminClubRoles +
                  summary.pendingPrimaryAdminClubs +
                  summary.pendingPrimaryAdminAds
                : roleRequests.filter(
                    (r) =>
                      r.status === 'en_attente' &&
                      r.requestedRole !== 'club' &&
                      r.requestedRole !== 'visiteur' &&
                      r.requestedRole !== 'admin'
                  ).length}
            </p>
            <p className="text-xs text-white/80">
              {isPrimaryAdmin
                ? `En attente ${PRIMARY_ADMIN_EMAIL}`
                : 'Demandes de rôle déléguées'}
            </p>
          </div>
          <div className="rounded-2xl bg-white/10 border border-white/15 p-3.5">
            <p className="font-display text-2xl font-extrabold tabular-nums text-apricot-300">
              {summary.pendingClubCoaches + summary.pendingClubMembers}
            </p>
            <p className="text-xs text-white/80">En attente validation club</p>
          </div>
          <div className="rounded-2xl bg-white/10 border border-white/15 p-3.5">
            <p className="font-display text-2xl font-extrabold tabular-nums text-rose-300">
              {summary.overdueClubs.length + summary.overdueCoaches.length}
            </p>
            <p className="text-xs text-white/80">Retards mensuels (&gt; {thresholdDays} j)</p>
          </div>
          <div className="rounded-2xl bg-white/10 border border-white/15 p-3.5">
            <p className="font-display text-2xl font-extrabold tabular-nums">
              {summary.suspendedOrRevokedCount}
            </p>
            <p className="text-xs text-white/80">En pause / suspendus / révoqués</p>
          </div>
        </div>
      </section>

      {!isPrimaryAdmin && (
        <div className="rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs sm:text-sm text-amber-950 flex items-start gap-2.5 dark:border-amber-500/40 dark:bg-amber-950/30 dark:text-amber-100">
          <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-amber-600" />
          <p>
            Connecté en tant que <strong>{actorEmail || 'administrateur délégué'}</strong>. Les demandes de <strong>rôles clubs</strong>, de <strong>nouveaux clubs</strong> et de <strong>publicités en attente</strong> sont visibles uniquement par le Fondateur (<strong className="font-mono">{PRIMARY_ADMIN_EMAIL}</strong>).
          </p>
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-2">
        {(
          [
            {
              id: 'validations' as const,
              label: isPrimaryAdmin
                ? `Validations ${PRIMARY_ADMIN_EMAIL.split('@')[0]}`
                : 'Demandes déléguées',
              count: isPrimaryAdmin
                ? summary.pendingPrimaryAdminClubRoles +
                  summary.pendingPrimaryAdminClubs +
                  summary.pendingPrimaryAdminAds
                : roleRequests.filter(
                    (r) =>
                      r.status === 'en_attente' &&
                      r.requestedRole !== 'club' &&
                      r.requestedRole !== 'visiteur' &&
                      r.requestedRole !== 'admin'
                  ).length,
              icon: ShieldCheck,
            },
            {
              id: 'freshness' as const,
              label: 'Mises à jour mensuelles',
              count: summary.overdueClubs.length + summary.overdueCoaches.length,
              icon: BellRing,
            },
            {
              id: 'people' as const,
              label: 'Coachs & Adhérents',
              count: summary.pendingClubCoaches + summary.pendingClubMembers,
              icon: Users,
            },
            {
              id: 'content' as const,
              label: 'Plannings & Contenus',
              count: tournaments.length + groups.length + catalogItems.length,
              icon: CalendarClock,
            },
            ...(isPrimaryAdmin
              ? [
                  {
                    id: 'visibility' as const,
                    label: 'Onglets & Features',
                    count: countTotalHiddenFeatures(db.settings.featureVisibility),
                    icon: SlidersHorizontal,
                  },
                ]
              : []),
          ] as const
        ).map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`inline-flex min-h-[42px] items-center gap-2 rounded-full px-4 text-xs sm:text-sm font-bold transition cursor-pointer ${
                active
                  ? 'bg-petrol-900 text-white shadow-sm dark:bg-apricot-500 dark:text-petrol-950'
                  : 'border border-petrol-200 bg-white text-petrol-800 hover:bg-petrol-50 dark:border-white/15 dark:bg-slate-900 dark:text-slate-200'
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{item.label}</span>
              {item.count > 0 && (
                <span
                  className={`rounded-full px-2 py-0.5 text-[11px] font-extrabold tabular-nums ${
                    active
                      ? 'bg-apricot-400 text-petrol-950 dark:bg-petrol-950 dark:text-white'
                      : 'bg-petrol-100 text-petrol-900 dark:bg-white/15 dark:text-white'
                  }`}
                >
                  {item.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* TAB 1: PRIMARY ADMIN VALIDATIONS (Club Roles, Clubs, Ads) */}
      {tab === 'validations' && (
        <div className="space-y-6">
          {/* Club Role Requests (Founder only) */}
          {isPrimaryAdmin && (() => {
            const sortedClubReqs = [...clubRoleRequests].sort((a, b) =>
              (b.requestedAt || '').localeCompare(a.requestedAt || '')
            );
            const seenPendingApplicants = new Set<string>();
            const seenProcessedKeys = new Set<string>();
            const dedupedClubReqs = sortedClubReqs.filter((r) => {
              const appKey = (r.userId || r.email || '').trim().toLowerCase();
              if (r.status === 'en_attente') {
                if (appKey && seenPendingApplicants.has(appKey)) return false;
                if (appKey) seenPendingApplicants.add(appKey);
                return true;
              }
              const procKey = `${appKey}::${(r.clubId || r.clubName || '').trim().toLowerCase()}`;
              if (procKey !== '::' && seenProcessedKeys.has(procKey)) return false;
              if (procKey !== '::') seenProcessedKeys.add(procKey);
              return true;
            });
            const pendingClubReqs = dedupedClubReqs.filter((r) => r.status === 'en_attente');
            const processedClubReqs = dedupedClubReqs.filter((r) => r.status !== 'en_attente');

            return (
              <section className="card-porcelain rounded-3xl p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <UserCheck className="h-5 w-5 text-apricot-600" />
                    <h2 className="font-display text-lg font-extrabold text-petrol-950 dark:text-white">
                      Demandes de rôle Club en attente ({pendingClubReqs.length})
                    </h2>
                  </div>
                  <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                    Validation obligatoire par {PRIMARY_ADMIN_EMAIL}
                  </span>
                </div>

                {pendingClubReqs.length === 0 ? (
                  <p className="rounded-2xl border border-dashed border-petrol-200 p-4 text-xs text-slate-500 dark:border-white/15">
                    Aucune demande de rôle club en attente. Toute nouvelle demande d’accès Club apparaîtra ici avant d’être publique.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {pendingClubReqs.map((req) => {
                      const previewItems: DocumentPreviewItem[] = [
                        ...(req.verificationDossier?.documents || []).map((doc) => ({
                          label: doc.label,
                          fileName: doc.fileName,
                          url: doc.url,
                          mimeType: doc.mimeType,
                          fileSizeKb: doc.fileSizeKb,
                          uploadedAt: doc.uploadedAt,
                          kind: doc.kind,
                        })),
                        ...(req.logoUrl
                          ? [
                              {
                                label: 'Logo du club',
                                fileName: `${req.clubName}-logo.png`,
                                url: req.logoUrl,
                                mimeType: 'image/png',
                                uploadedAt: req.requestedAt,
                              },
                            ]
                          : []),
                        ...(req.imageUrl
                          ? [
                              {
                                label: 'Photo de couverture',
                                fileName: `${req.clubName}-cover.jpg`,
                                url: req.imageUrl,
                                mimeType: 'image/jpeg',
                                uploadedAt: req.requestedAt,
                              },
                            ]
                          : []),
                      ];
                      return (
                      <div
                        key={req.id}
                        className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between dark:border-white/10 dark:bg-white/5"
                      >
                        <div className="space-y-2 min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="font-bold text-sm text-petrol-950 dark:text-white">
                              {req.clubName}
                            </p>
                            <ModerationStatusPill status={req.status} size={req.status === 'valide' ? 'md' : 'sm'} />
                            <ClubVerificationBadge
                              isVerified={isClubDossierComplete(req.verificationDossier)}
                              size={isClubDossierComplete(req.verificationDossier) ? 'lg' : 'md'}
                            />
                          </div>
                          <p className="text-xs text-slate-600 dark:text-slate-300">
                            Demandeur : <strong>{req.applicantName}</strong> ({req.email})
                            {req.city ? ` · ${req.city}` : ''} · Demandé le {formatDateShort(req.requestedAt)}
                          </p>
                          {req.verificationDossier ? (
                            <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-600 dark:text-slate-300">
                              <span className="font-semibold">
                                Dossier ({req.verificationDossier.documents.length}/4 pièces)
                              </span>
                              {req.verificationDossier.registrationNumber && (
                                <span className="rounded-md bg-white/80 px-1.5 py-0.5 font-mono dark:bg-white/10">
                                  RC {req.verificationDossier.registrationNumber}
                                </span>
                              )}
                              {req.verificationDossier.taxId && (
                                <span className="rounded-md bg-white/80 px-1.5 py-0.5 font-mono dark:bg-white/10">
                                  NIF {req.verificationDossier.taxId}
                                </span>
                              )}
                            </div>
                          ) : (
                            <p className="text-[11px] text-amber-700 dark:text-amber-300">
                              Aucun dossier joint — sera publié avec le badge <strong>Non vérifié</strong>.
                            </p>
                          )}
                          {previewItems.length > 0 && (
                            <div className="flex flex-wrap gap-2 pt-1">
                              {previewItems.map((item, idx) => (
                                <DocumentThumbnailCard
                                  key={`${req.id}-${item.kind || item.label}-${idx}`}
                                  doc={item}
                                  onInspect={() => setDocViewer({ items: previewItems, index: idx })}
                                />
                              ))}
                            </div>
                          )}
                          {req.moderationReason && (
                            <p className="text-[11px] text-rose-700 dark:text-rose-300">
                              Motif : {req.moderationReason}
                            </p>
                          )}
                        </div>
                        {renderModerationButtons('club_role', req.id, req.clubName, req.status, {
                          requirePrimaryForApprove: true,
                          onApprove: () => actions.onModerateClubRole(req.id, 'valide'),
                        })}
                      </div>
                      );
                    })}
                  </div>
                )}

                {processedClubReqs.length > 0 && (
                  <details className="rounded-2xl border border-slate-200/80 bg-white/60 p-3 dark:border-white/10 dark:bg-white/5">
                    <summary className="cursor-pointer text-xs font-bold text-slate-600 dark:text-slate-300">
                      Historique traité ({processedClubReqs.length})
                    </summary>
                    <div className="mt-3 space-y-2">
                      {processedClubReqs.map((req) => {
                        const reqClubNameNorm = (req.clubName || '').trim().toLowerCase();
                        const linkedClub = db.clubs.find(
                          (c) =>
                            (req.clubId && c.id === req.clubId) ||
                            (reqClubNameNorm && (c.name || '').trim().toLowerCase() === reqClubNameNorm)
                        );
                        const needsClubPublish =
                          req.status === 'valide' &&
                          (!linkedClub || linkedClub.isPublic === false || linkedClub.moderationStatus !== 'valide');
                        return (
                          <div
                            key={req.id}
                            className="rounded-xl border border-slate-200/70 bg-slate-50/70 px-3.5 py-2.5 flex flex-col gap-2 lg:flex-row lg:items-center lg:justify-between dark:border-white/10 dark:bg-white/5"
                          >
                            <div className="space-y-0.5 min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                <p className="font-semibold text-xs text-petrol-950 dark:text-white">
                                  {req.clubName}
                                </p>
                                <ModerationStatusPill status={req.status} />
                                {needsClubPublish && (
                                  <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-900 dark:bg-amber-500/20 dark:text-amber-200">
                                    {linkedClub ? 'Club non publié' : 'Club manquant'}
                                  </span>
                                )}
                              </div>
                              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                                {req.applicantName} ({req.email})
                                {req.reviewedAt ? ` · Traité le ${formatDateShort(req.reviewedAt)}` : ''}
                              </p>
                              {(() => {
                                const procItems: DocumentPreviewItem[] = [
                                  ...(req.verificationDossier?.documents || []).map((doc) => ({
                                    label: doc.label,
                                    fileName: doc.fileName,
                                    url: doc.url,
                                    mimeType: doc.mimeType,
                                    fileSizeKb: doc.fileSizeKb,
                                    uploadedAt: doc.uploadedAt,
                                    kind: doc.kind,
                                  })),
                                  ...(req.logoUrl
                                    ? [
                                        {
                                          label: 'Logo du club',
                                          fileName: `${req.clubName}-logo.png`,
                                          url: req.logoUrl,
                                          mimeType: 'image/png',
                                          uploadedAt: req.requestedAt,
                                        },
                                      ]
                                    : []),
                                  ...(req.imageUrl
                                    ? [
                                        {
                                          label: 'Photo de couverture',
                                          fileName: `${req.clubName}-cover.jpg`,
                                          url: req.imageUrl,
                                          mimeType: 'image/jpeg',
                                          uploadedAt: req.requestedAt,
                                        },
                                      ]
                                    : []),
                                ];
                                if (procItems.length === 0) return null;
                                return (
                                  <div className="flex flex-wrap gap-1.5 pt-1">
                                    {procItems.map((item, idx) => (
                                      <DocumentThumbnailCard
                                        key={`${req.id}-proc-${item.kind || item.label}-${idx}`}
                                        doc={item}
                                        compact
                                        onInspect={() => setDocViewer({ items: procItems, index: idx })}
                                      />
                                    ))}
                                  </div>
                                );
                              })()}
                            </div>
                            <div className="flex flex-wrap items-center gap-1.5">
                              {needsClubPublish && canPubliclyApproveClubOrAd && (
                                <button
                                  type="button"
                                  onClick={() => actions.onModerateClubRole(req.id, 'valide')}
                                  className="inline-flex min-h-[32px] items-center gap-1 rounded-full bg-emerald-600 px-3 text-[11px] font-bold text-white hover:bg-emerald-700 cursor-pointer"
                                >
                                  <PlayCircle className="h-3.5 w-3.5" />
                                  <span>{linkedClub ? 'Publier le club' : 'Créer & publier'}</span>
                                </button>
                              )}
                              {renderModerationButtons('club_role', req.id, req.clubName, req.status, {
                                requirePrimaryForApprove: true,
                                onApprove: () => actions.onModerateClubRole(req.id, 'valide'),
                              })}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </details>
                )}
              </section>
            );
          })()}

          {/* General Role Change Requests (deduplicated against clubRoleRequests) */}
          {(() => {
            const clubReqIdentityKeys = new Set(
              clubRoleRequests.map((cr) => (cr.userId || cr.email || '').trim().toLowerCase()).filter(Boolean)
            );
            const dedupedRoleReqs = roleRequests.filter((req) => {
              if (req.requestedRole === 'visiteur' || req.requestedRole === 'admin') return false;
              if (req.requestedRole !== 'club') return true;
              if (!isPrimaryAdmin) return false;
              const key = (req.userId || req.email || '').trim().toLowerCase();
              return !key || !clubReqIdentityKeys.has(key);
            });
            const pendingRoleReqs = dedupedRoleReqs.filter((r) => r.status === 'en_attente');
            const processedRoleReqs = dedupedRoleReqs.filter((r) => r.status !== 'en_attente');

            return (
              <section className="card-porcelain rounded-3xl p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Users className="h-5 w-5 text-apricot-600" />
                    <h2 className="font-display text-lg font-extrabold text-petrol-950 dark:text-white">
                      Demandes de changement de statut en attente ({pendingRoleReqs.length})
                    </h2>
                  </div>
                  <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                    Coach · Adhérent · Extra
                  </span>
                </div>

                {pendingRoleReqs.length === 0 ? (
                  <p className="rounded-2xl border border-dashed border-petrol-200 p-4 text-xs text-slate-500 dark:border-white/15">
                    Aucune demande de changement de statut en attente. Les nouvelles demandes apparaîtront ici.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {pendingRoleReqs.map((req) => {
                      const destLabel =
                        req.targetType === 'club'
                          ? `Club : ${req.clubName || req.targetName || req.clubId || 'Club sélectionné'}`
                          : req.targetType === 'coach'
                          ? `Coach : ${req.targetName || 'Coach PulseClub'}`
                          : req.targetName || 'Validation Admin (Indépendant)';
                      return (
                      <div
                        key={req.id}
                        className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between dark:border-white/10 dark:bg-white/5"
                      >
                        <div className="space-y-1.5 min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="font-bold text-sm text-petrol-950 dark:text-white">
                              {req.applicantName} ({req.currentRole}) → {req.requestedRole.toUpperCase()}
                            </p>
                            <ModerationStatusPill status={req.status} />
                          </div>
                          <div className="flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-slate-700 dark:text-slate-200">
                            <span>
                              <strong>De :</strong> {req.applicantName}
                              {req.email ? ` · ${req.email}` : ''}
                              {req.phone ? ` · ${req.phone}` : ''}
                            </span>
                            <span>
                              <strong>À :</strong> {destLabel}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400">
                            Rôle actuel : {req.currentRole} → Demandé : {req.requestedRole.toUpperCase()}
                            {req.discipline ? ` · Discipline : ${req.discipline}` : ''} · Le {formatDateShort(req.requestedAt)}
                          </p>
                          {req.message && (
                            <p className="text-xs italic text-slate-600 dark:text-slate-300">
                              « {req.message} »
                            </p>
                          )}
                          {req.moderationReason && (
                            <p className="text-[11px] text-rose-700 dark:text-rose-300">
                              Motif : {req.moderationReason}
                            </p>
                          )}
                        </div>
                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          {req.requestedRole === 'club' && !canPubliclyApproveClubOrAd && (
                            <span className="text-[11px] font-bold text-amber-800 dark:text-amber-200">
                              Validation réservée à {PRIMARY_ADMIN_EMAIL}
                            </span>
                          )}
                          {actions.onModerateRoleRequest &&
                            (req.requestedRole !== 'club' || canPubliclyApproveClubOrAd) && (
                              <button
                                type="button"
                                onClick={() => actions.onModerateRoleRequest?.(req.id, 'valide')}
                                className="inline-flex min-h-[36px] items-center gap-1 rounded-full bg-emerald-600 px-3.5 text-xs font-bold text-white hover:bg-emerald-700 cursor-pointer"
                              >
                                <CheckCircle2 className="h-3.5 w-3.5" /> Accepter
                              </button>
                            )}
                          {actions.onModerateRoleRequest && (
                            <button
                              type="button"
                              onClick={() =>
                                actions.onModerateRoleRequest?.(req.id, 'refusee', 'Demande refusée par l’administration.')
                              }
                              className="inline-flex min-h-[36px] items-center gap-1 rounded-full bg-rose-100 px-3.5 text-xs font-bold text-rose-800 hover:bg-rose-200 cursor-pointer"
                            >
                              <Ban className="h-3.5 w-3.5" /> Refuser
                            </button>
                          )}
                          {actions.onDeleteRoleRequest && (
                            <button
                              type="button"
                              onClick={() => actions.onDeleteRoleRequest?.(req.id)}
                              aria-label="Supprimer la demande"
                              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-500 hover:text-rose-600 cursor-pointer dark:border-white/10 dark:bg-white/5"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                      );
                    })}
                  </div>
                )}

                {processedRoleReqs.length > 0 && (
                  <details className="rounded-2xl border border-slate-200/80 bg-white/60 p-3 dark:border-white/10 dark:bg-white/5">
                    <summary className="cursor-pointer text-xs font-bold text-slate-600 dark:text-slate-300">
                      Historique traité ({processedRoleReqs.length})
                    </summary>
                    <div className="mt-3 space-y-2">
                      {processedRoleReqs.map((req) => {
                        const destLabel =
                          req.targetType === 'club'
                            ? `Club : ${req.clubName || req.targetName || req.clubId || 'Club sélectionné'}`
                            : req.targetType === 'coach'
                            ? `Coach : ${req.targetName || 'Coach PulseClub'}`
                            : req.targetName || 'Validation Admin (Indépendant)';
                        return (
                        <div
                          key={req.id}
                          className="rounded-xl border border-slate-200/70 bg-slate-50/70 px-3.5 py-2.5 flex flex-col gap-2 lg:flex-row lg:items-center lg:justify-between dark:border-white/10 dark:bg-white/5"
                        >
                          <div className="space-y-0.5 min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <p className="font-semibold text-xs text-petrol-950 dark:text-white">
                                {req.applicantName} ({req.currentRole}) → {req.requestedRole.toUpperCase()}
                              </p>
                              <ModerationStatusPill status={req.status} />
                            </div>
                            <p className="text-[11px] text-slate-600 dark:text-slate-300">
                              <strong>De :</strong> {req.email}
                              {req.phone ? ` · ${req.phone}` : ''} · <strong>À :</strong> {destLabel}
                              {req.discipline ? ` · ${req.discipline}` : ''}
                              {req.reviewedAt ? ` · Traité le ${formatDateShort(req.reviewedAt)}` : ''}
                            </p>
                          </div>
                          {actions.onDeleteRoleRequest && (
                            <button
                              type="button"
                              onClick={() => actions.onDeleteRoleRequest?.(req.id)}
                              aria-label="Supprimer la demande"
                              className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-500 hover:text-rose-600 cursor-pointer dark:border-white/10 dark:bg-white/5 self-start lg:self-center"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                        );
                      })}
                    </div>
                  </details>
                )}
              </section>
            );
          })()}

          {/* Clubs */}
          {(() => {
            const visibleClubs = isPrimaryAdmin
              ? db.clubs
              : db.clubs.filter((c) => c.moderationStatus !== 'en_attente');
            return (
          <section className="card-porcelain rounded-3xl p-5 space-y-4">
            <div className="flex items-center gap-2">
              <Building2 className="h-5 w-5 text-apricot-600" />
              <h2 className="font-display text-lg font-extrabold text-petrol-950 dark:text-white">
                Clubs du réseau ({visibleClubs.length})
              </h2>
            </div>
            <div className="space-y-3">
              {visibleClubs.map((club) => (
                <div
                  key={club.id}
                  className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between dark:border-white/10 dark:bg-white/5"
                >
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-bold text-sm text-petrol-950 dark:text-white">{club.name}</p>
                      <ClubVerificationBadge
                        isVerified={club.isVerified}
                        verificationStatus={club.verificationStatus}
                        size={club.isVerified || club.verificationStatus === 'verifie' ? 'lg' : 'md'}
                      />
                      <ModerationStatusPill
                        status={club.moderationStatus || (club.isPublic === false ? 'en_attente' : 'valide')}
                        size={(club.moderationStatus || 'valide') === 'valide' ? 'md' : 'sm'}
                      />
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300">
                      {club.city} · Direction : {club.managerName} · {club.openingHours}
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      <FreshnessBadge label="Données" dateIso={club.lastUpdatedAt} thresholdDays={thresholdDays} />
                      <FreshnessBadge label="Planning" dateIso={club.scheduleUpdatedAt || club.lastUpdatedAt} thresholdDays={thresholdDays} />
                    </div>
                    {club.moderationReason && (
                      <p className="text-[11px] text-rose-700 dark:text-rose-300">
                        Motif : {club.moderationReason}
                      </p>
                    )}
                    {(() => {
                      const clubMedia: DocumentPreviewItem[] = [
                        ...(club.logoUrl
                          ? [
                              {
                                label: 'Logo',
                                fileName: `${club.name}-logo.png`,
                                url: club.logoUrl,
                                mimeType: 'image/png',
                              },
                            ]
                          : []),
                        ...(club.imageUrl
                          ? [
                              {
                                label: 'Couverture',
                                fileName: `${club.name}-cover.jpg`,
                                url: club.imageUrl,
                                mimeType: 'image/jpeg',
                              },
                            ]
                          : []),
                      ];
                      if (clubMedia.length === 0) return null;
                      return (
                        <div className="flex flex-wrap gap-1.5 pt-0.5">
                          {clubMedia.map((item, idx) => (
                            <DocumentThumbnailCard
                              key={`${club.id}-${item.label}-${idx}`}
                              doc={item}
                              compact
                              onInspect={() => setDocViewer({ items: clubMedia, index: idx })}
                            />
                          ))}
                        </div>
                      );
                    })()}
                  </div>
                  {renderModerationButtons('club', club.id, club.name, club.moderationStatus || 'valide', {
                    requirePrimaryForApprove: true,
                    onApprove: () => actions.onModerateClub(club.id, 'valide'),
                    onEdit: () =>
                      setEditTarget({
                        kind: 'club',
                        id: club.id,
                        title: `Modifier le club ${club.name}`,
                        field1Label: 'Nom du club',
                        field1Value: club.name,
                        field2Label: 'Horaires d’ouverture',
                        field2Value: club.openingHours,
                        field3Label: 'Téléphone',
                        field3Value: club.phone,
                      }),
                  })}
                </div>
              ))}
            </div>
          </section>
            );
          })()}

          {/* Ads */}
          {(() => {
            const visibleAds = isPrimaryAdmin
              ? ads
              : ads.filter((a) => a.status !== 'en_attente');
            return (
          <section className="card-porcelain rounded-3xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Megaphone className="h-5 w-5 text-apricot-600" />
                <h2 className="font-display text-lg font-extrabold text-petrol-950 dark:text-white">
                  Publicités &amp; Ads ({visibleAds.length})
                </h2>
              </div>
              <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                Activation publique réservée à {PRIMARY_ADMIN_EMAIL}
              </span>
            </div>
            <div className="space-y-3">
              {visibleAds.length === 0 ? (
                <p className="text-xs text-slate-500">Aucune annonce publicitaire.</p>
              ) : (
                visibleAds.map((ad) => (
                  <div
                    key={ad.id}
                    className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between dark:border-white/10 dark:bg-white/5"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-bold text-sm text-petrol-950 dark:text-white truncate">
                          {ad.title}
                        </p>
                        <ModerationStatusPill status={ad.status} />
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-300">
                        {ad.advertiserName} ({ad.advertiserType}) · {ad.referenceCode} ·{' '}
                        {ad.clubId ? clubMap[ad.clubId] || ad.clubId : 'Tout le réseau'}
                      </p>
                      {(ad.moderationReason || ad.rejectionReason) && (
                        <p className="text-[11px] text-rose-700 dark:text-rose-300">
                          Motif : {ad.moderationReason || ad.rejectionReason}
                        </p>
                      )}
                      {ad.imageUrl && (
                        <div className="pt-1">
                          <DocumentThumbnailCard
                            compact
                            doc={{
                              label: 'Visuel publicitaire',
                              fileName: `${ad.referenceCode || ad.id}.jpg`,
                              url: ad.imageUrl,
                              mimeType: 'image/jpeg',
                              fileSizeKb: ad.imageSizeKb,
                              uploadedAt: ad.createdAt,
                            }}
                            onInspect={() =>
                              setDocViewer({
                                items: [
                                  {
                                    label: `Visuel — ${ad.title}`,
                                    fileName: `${ad.referenceCode || ad.id}.jpg`,
                                    url: ad.imageUrl,
                                    mimeType: 'image/jpeg',
                                    fileSizeKb: ad.imageSizeKb,
                                    uploadedAt: ad.createdAt,
                                  },
                                ],
                                index: 0,
                              })
                            }
                          />
                        </div>
                      )}
                    </div>
                    {renderModerationButtons('ad', ad.id, ad.title, ad.status, {
                      requirePrimaryForApprove: true,
                      onApprove: () => actions.onModerateAd(ad.id, 'active'),
                      onEdit: () =>
                        setEditTarget({
                          kind: 'ad',
                          id: ad.id,
                          title: `Modifier l’annonce ${ad.referenceCode}`,
                          field1Label: 'Titre',
                          field1Value: ad.title,
                          field2Label: 'Sous-titre',
                          field2Value: ad.subtitle,
                          field3Label: 'Code promo',
                          field3Value: ad.promoCode || '',
                        }),
                    })}
                  </div>
                ))
              )}
            </div>
          </section>
            );
          })()}
        </div>
      )}

      {/* TAB 2: MONTHLY UPDATE WARNINGS & FRESHNESS */}
      {tab === 'freshness' && (
        <div className="space-y-5">
          <section className="card-porcelain rounded-3xl p-5 space-y-4">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-end">
              <div className="lg:col-span-6">
                <label className="field-label" htmlFor="gov-warning-msg">
                  Message de mise en garde mensuelle
                </label>
                <textarea
                  id="gov-warning-msg"
                  rows={2}
                  value={warningMessage}
                  onChange={(e) => setWarningMessage(e.target.value)}
                  className="field-input"
                />
              </div>
              <div className="lg:col-span-3">
                <label className="field-label" htmlFor="gov-threshold">
                  Délai max avant alerte (jours)
                </label>
                <input
                  id="gov-threshold"
                  type="number"
                  min={7}
                  max={90}
                  value={thresholdDays}
                  onChange={(e) =>
                    actions.onUpdateThresholdDays(Math.min(90, Math.max(7, Number(e.target.value) || 30)))
                  }
                  className="field-input font-mono tabular-nums"
                />
              </div>
              <div className="lg:col-span-3">
                <button
                  type="button"
                  onClick={() => actions.onSendMonthlyWarning('all_overdue', warningMessage)}
                  className="btn-amber w-full min-h-[46px] inline-flex items-center justify-center gap-2 rounded-full bg-apricot-500 px-4 text-xs font-extrabold text-petrol-950 cursor-pointer"
                >
                  <BellRing className="h-4 w-4" />
                  <span>Mettre en garde les retards</span>
                </button>
              </div>
            </div>
            {db.settings.lastGlobalWarningAt && (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Dernière campagne de rappel envoyée le : <strong>{formatDateShort(db.settings.lastGlobalWarningAt)}</strong>
              </p>
            )}
          </section>

          <section className="card-porcelain rounded-3xl p-5 space-y-3">
            <h2 className="font-display text-lg font-extrabold text-petrol-950 dark:text-white">
              Suivi de fraîcheur · Clubs &amp; Coachs
            </h2>
            <div className="divide-y divide-slate-100 dark:divide-white/10">
              {summary.allFreshness.map((entry) => (
                <div
                  key={`${entry.kind}-${entry.id}`}
                  className="py-3.5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between"
                >
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-petrol-100 px-2 py-0.5 text-[10px] font-bold uppercase text-petrol-800 dark:bg-white/10 dark:text-slate-200">
                        {entry.kind === 'club' ? 'Club' : 'Coach'}
                      </span>
                      <p className="font-bold text-sm text-petrol-950 dark:text-white">{entry.name}</p>
                      {entry.warningCount > 0 && (
                        <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-900">
                          {entry.warningCount} mise(s) en garde
                        </span>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      <FreshnessBadge label="Données" dateIso={entry.lastUpdatedAt} thresholdDays={thresholdDays} />
                      <FreshnessBadge label="Planning" dateIso={entry.scheduleUpdatedAt || entry.lastUpdatedAt} thresholdDays={thresholdDays} />
                    </div>
                    {entry.lastWarningAt && (
                      <p className="text-[11px] text-slate-500">
                        Dernier avertissement : {formatDateShort(entry.lastWarningAt)}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        actions.onSendMonthlyWarning({ kind: entry.kind, id: entry.id }, warningMessage)
                      }
                      className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-full px-3.5 text-xs font-bold cursor-pointer ${
                        entry.isOverdue
                          ? 'bg-rose-600 text-white hover:bg-rose-700'
                          : 'border border-petrol-200 bg-white text-petrol-900 hover:bg-petrol-50 dark:border-white/15 dark:bg-petrol-900 dark:text-white'
                      }`}
                    >
                      <BellRing className="h-3.5 w-3.5" />
                      <span>Mettre en garde</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* TAB 3: COACHES & MEMBERS */}
      {tab === 'people' && (
        <div className="space-y-6">
          <section className="card-porcelain rounded-3xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-lg font-extrabold text-petrol-950 dark:text-white">
                Coachs ({coaches.length})
              </h2>
              <span className="text-[11px] font-bold text-slate-500">
                Validation standard par les clubs · Surcharge &amp; sanction admin
              </span>
            </div>
            <div className="space-y-3">
              {coaches.map((coach) => (
                <div
                  key={coach.id}
                  className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between dark:border-white/10 dark:bg-white/5"
                >
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-bold text-sm text-petrol-950 dark:text-white">{coach.name}</p>
                      <ModerationStatusPill status={coach.status || 'valide'} />
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300">
                      {coach.primaryClubId
                        ? clubMap[coach.primaryClubId] || coach.primaryClubId
                        : 'Coach Indépendant'}{' '}
                      · {coach.specialties.join(', ')} · {coach.phone}
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      <FreshnessBadge label="Données" dateIso={coach.lastUpdatedAt} thresholdDays={thresholdDays} />
                      <FreshnessBadge label="Planning" dateIso={coach.scheduleUpdatedAt || coach.lastUpdatedAt} thresholdDays={thresholdDays} />
                    </div>
                    {coach.moderationReason && (
                      <p className="text-[11px] text-rose-700 dark:text-rose-300">
                        Motif : {coach.moderationReason}
                      </p>
                    )}
                  </div>
                  {renderModerationButtons('coach', coach.id, coach.name, coach.status || 'valide', {
                    onApprove: () => actions.onModerateCoach(coach.id, 'valide'),
                    onEdit: () =>
                      setEditTarget({
                        kind: 'coach',
                        id: coach.id,
                        title: `Modifier le coach ${coach.name}`,
                        field1Label: 'Nom complet',
                        field1Value: coach.name,
                        field2Label: 'Téléphone',
                        field2Value: coach.phone,
                        field3Label: 'Biographie',
                        field3Value: coach.bio || '',
                      }),
                  })}
                </div>
              ))}
            </div>
          </section>

          <section className="card-porcelain rounded-3xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-lg font-extrabold text-petrol-950 dark:text-white">
                Adhérents ({db.members.length})
              </h2>
              <span className="text-[11px] font-bold text-slate-500">
                Validation standard par les clubs · Surcharge &amp; sanction admin
              </span>
            </div>
            <div className="space-y-3">
              {db.members.map((m) => {
                const modStatus =
                  m.status === 'revoque'
                    ? 'revoque'
                    : m.status === 'en_attente'
                    ? 'en_attente'
                    : m.approvalStatus || (m.status === 'suspendu' ? 'suspendu' : 'valide');
                return (
                  <div
                    key={m.id}
                    className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between dark:border-white/10 dark:bg-white/5"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-bold text-sm text-petrol-950 dark:text-white">{m.fullName}</p>
                        <ModerationStatusPill status={modStatus} />
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-300">
                        {m.memberCode} · {clubMap[m.clubId] || m.clubId} · {m.phone} · Échéance : {formatDateShort(m.endDate)}
                      </p>
                      {m.moderationReason && (
                        <p className="text-[11px] text-rose-700 dark:text-rose-300">
                          Motif : {m.moderationReason}
                        </p>
                      )}
                    </div>
                    {renderModerationButtons('member', m.id, m.fullName, modStatus, {
                      onApprove: () => actions.onModerateMember(m.id, 'valide'),
                      onEdit: () =>
                        setEditTarget({
                          kind: 'member',
                          id: m.id,
                          title: `Modifier l’adhérent ${m.fullName}`,
                          field1Label: 'Nom complet',
                          field1Value: m.fullName,
                          field2Label: 'Téléphone',
                          field2Value: m.phone,
                          field3Label: 'Notes',
                          field3Value: m.notes || '',
                        }),
                    })}
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {/* TAB 4: ALL CONTENT (Schedule, Tournaments, Groups, Catalog) */}
      {tab === 'content' && (
        <div className="space-y-6">
          <section className="card-porcelain rounded-3xl p-5 space-y-3">
            <h2 className="font-display text-lg font-extrabold text-petrol-950 dark:text-white flex items-center gap-2">
              <CalendarClock className="h-5 w-5 text-apricot-600" />
              <span>Créneaux &amp; plannings ({db.events.length})</span>
            </h2>
            <div className="space-y-2.5 max-h-[420px] overflow-y-auto pr-1">
              {db.events.map((ev) => (
                <div
                  key={ev.id}
                  className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5 flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between dark:border-white/10 dark:bg-white/5"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-bold text-sm text-petrol-950 dark:text-white truncate">{ev.title}</p>
                      <ModerationStatusPill status={ev.status || 'actif'} />
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300">
                      {clubMap[ev.clubId] || ev.clubId} · {ev.date} ({ev.startTime}–{ev.endTime}) · {ev.coach} · {ev.room}
                    </p>
                  </div>
                  {renderModerationButtons('event', ev.id, ev.title, ev.status || 'actif', {
                    onApprove: () => actions.onModerateEvent(ev.id, 'actif'),
                    onEdit: () =>
                      setEditTarget({
                        kind: 'event',
                        id: ev.id,
                        title: `Modifier la séance ${ev.title}`,
                        field1Label: 'Titre',
                        field1Value: ev.title,
                        field2Label: 'Salle',
                        field2Value: ev.room,
                        field3Label: 'Coach',
                        field3Value: ev.coach,
                      }),
                  })}
                </div>
              ))}
            </div>
          </section>

          <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
            <section className="card-porcelain rounded-3xl p-5 space-y-3">
              <h2 className="font-display text-lg font-extrabold text-petrol-950 dark:text-white flex items-center gap-2">
                <Trophy className="h-5 w-5 text-apricot-600" />
                <span>Tournois ({tournaments.length})</span>
              </h2>
              <div className="space-y-2.5">
                {tournaments.map((t) => (
                  <div
                    key={t.id}
                    className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-2 dark:border-white/10 dark:bg-white/5"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-bold text-sm text-petrol-950 dark:text-white">{t.title}</p>
                      <ModerationStatusPill status={t.moderationStatus || 'actif'} />
                    </div>
                    {renderModerationButtons('tournament', t.id, t.title, t.moderationStatus || 'actif', {
                      onApprove: () => actions.onModerateTournament(t.id, 'actif'),
                      onEdit: () =>
                        setEditTarget({
                          kind: 'tournament',
                          id: t.id,
                          title: `Modifier ${t.title}`,
                          field1Label: 'Titre',
                          field1Value: t.title,
                          field2Label: 'Dotation',
                          field2Value: t.prizePool,
                        }),
                    })}
                  </div>
                ))}
              </div>
            </section>

            <section className="card-porcelain rounded-3xl p-5 space-y-3">
              <h2 className="font-display text-lg font-extrabold text-petrol-950 dark:text-white flex items-center gap-2">
                <UsersRound className="h-5 w-5 text-apricot-600" />
                <span>Groupes &amp; cercles ({groups.length})</span>
              </h2>
              <div className="space-y-2.5">
                {groups.map((g) => (
                  <div
                    key={g.id}
                    className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-2 dark:border-white/10 dark:bg-white/5"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-bold text-sm text-petrol-950 dark:text-white">{g.name}</p>
                      <ModerationStatusPill status={g.moderationStatus || 'actif'} />
                    </div>
                    {renderModerationButtons('group', g.id, g.name, g.moderationStatus || 'actif', {
                      onApprove: () => actions.onModerateGroup(g.id, 'actif'),
                      onEdit: () =>
                        setEditTarget({
                          kind: 'group',
                          id: g.id,
                          title: `Modifier ${g.name}`,
                          field1Label: 'Nom du groupe',
                          field1Value: g.name,
                          field2Label: 'Note d’horaire',
                          field2Value: g.scheduleNote,
                        }),
                    })}
                  </div>
                ))}
              </div>
            </section>
          </div>

          <section className="card-porcelain rounded-3xl p-5 space-y-3">
            <h2 className="font-display text-lg font-extrabold text-petrol-950 dark:text-white flex items-center gap-2">
              <ShoppingBag className="h-5 w-5 text-apricot-600" />
              <span>Catalogue &amp; offres ({catalogItems.length})</span>
            </h2>
            <div className="space-y-2.5">
              {catalogItems.length === 0 ? (
                <p className="text-xs text-slate-500">Aucun article catalogue enregistré localement.</p>
              ) : (
                catalogItems.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5 flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between dark:border-white/10 dark:bg-white/5"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-bold text-sm text-petrol-950 dark:text-white">{item.title}</p>
                        <ModerationStatusPill status={item.moderationStatus || (item.isAvailable ? 'actif' : 'pause')} />
                      </div>
                      <p className="text-xs text-slate-500">
                        {item.creatorName} · {item.price} {item.currency}
                      </p>
                    </div>
                    {renderModerationButtons('catalog', item.id, item.title, item.moderationStatus || 'actif', {
                      onApprove: () => actions.onModerateCatalog(item.id, 'actif'),
                      onEdit: () =>
                        setEditTarget({
                          kind: 'catalog',
                          id: item.id,
                          title: `Modifier ${item.title}`,
                          field1Label: 'Titre',
                          field1Value: item.title,
                          field2Label: 'Description',
                          field2Value: item.description,
                          field3Label: 'Prix',
                          field3Value: String(item.price),
                        }),
                    })}
                  </div>
                ))
              )}
            </div>
          </section>
        </div>
      )}

      {/* TAB 5: FOUNDER FEATURE & TAB VISIBILITY CONTROL */}
      {tab === 'visibility' && isPrimaryAdmin && (
        <FounderFeatureVisibilityPanel
          config={db.settings.featureVisibility}
          actorEmail={actorEmail}
          onSaveConfig={(next) => actions.onSaveFeatureVisibility?.(next)}
        />
      )}

      {/* Confirm Pause / Suspend / Revoke / Delete Modal */}
      <Modal
        open={Boolean(pendingAction)}
        onClose={() => {
          setPendingAction(null);
          setActionReason('');
        }}
        title={
          pendingAction?.action === 'delete'
            ? `Supprimer « ${pendingAction.label} » ?`
            : pendingAction?.action === 'revoque'
            ? `Révoquer « ${pendingAction.label} » ?`
            : pendingAction?.action === 'suspendu'
            ? `Suspendre « ${pendingAction.label} » ?`
            : `Mettre en pause « ${pendingAction?.label || ''} » ?`
        }
        subtitle="Une notification sera envoyée et le statut sera appliqué immédiatement."
        maxWidth="max-w-md"
      >
        <div className="space-y-4">
          {pendingAction?.action !== 'delete' && (
            <div>
              <label className="field-label" htmlFor="gov-action-reason">
                Motif (affiché à l’utilisateur / archivé)
              </label>
              <textarea
                id="gov-action-reason"
                rows={3}
                value={actionReason}
                onChange={(e) => setActionReason(e.target.value)}
                placeholder="Ex. Données non mises à jour, contenu non conforme, demande de vérification…"
                className="field-input"
              />
            </div>
          )}
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => {
                setPendingAction(null);
                setActionReason('');
              }}
              className="min-h-[40px] rounded-full border border-petrol-200 px-4 text-xs font-bold text-petrol-800 cursor-pointer dark:border-white/15 dark:text-slate-200"
            >
              Annuler
            </button>
            <button
              type="button"
              onClick={executePendingAction}
              className={`min-h-[40px] rounded-full px-5 text-xs font-bold text-white cursor-pointer ${
                pendingAction?.action === 'delete' || pendingAction?.action === 'revoque'
                  ? 'bg-rose-600 hover:bg-rose-700'
                  : 'bg-petrol-900 hover:bg-petrol-800'
              }`}
            >
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Confirmer
              </span>
            </button>
          </div>
        </div>
      </Modal>

      {/* Quick Edit Modal for ANY Entity */}
      <Modal
        open={Boolean(editTarget)}
        onClose={() => setEditTarget(null)}
        title={editTarget?.title || 'Modifier'}
        maxWidth="max-w-md"
      >
        {editTarget && (
          <form onSubmit={handleSaveEdit} className="space-y-4">
            <div>
              <label className="field-label" htmlFor="gov-edit-1">
                {editTarget.field1Label}
              </label>
              <input
                id="gov-edit-1"
                type="text"
                required
                value={editTarget.field1Value}
                onChange={(e) => setEditTarget({ ...editTarget, field1Value: e.target.value })}
                className="field-input"
              />
            </div>
            {editTarget.field2Label && (
              <div>
                <label className="field-label" htmlFor="gov-edit-2">
                  {editTarget.field2Label}
                </label>
                <input
                  id="gov-edit-2"
                  type="text"
                  value={editTarget.field2Value || ''}
                  onChange={(e) => setEditTarget({ ...editTarget, field2Value: e.target.value })}
                  className="field-input"
                />
              </div>
            )}
            {editTarget.field3Label && (
              <div>
                <label className="field-label" htmlFor="gov-edit-3">
                  {editTarget.field3Label}
                </label>
                <input
                  id="gov-edit-3"
                  type="text"
                  value={editTarget.field3Value || ''}
                  onChange={(e) => setEditTarget({ ...editTarget, field3Value: e.target.value })}
                  className="field-input"
                />
              </div>
            )}
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditTarget(null)}
                className="min-h-[40px] rounded-full border border-petrol-200 px-4 text-xs font-bold text-petrol-800 cursor-pointer dark:border-white/15 dark:text-slate-200"
              >
                Annuler
              </button>
              <button
                type="submit"
                className="btn-amber min-h-[40px] rounded-full bg-apricot-500 px-5 text-xs font-extrabold text-petrol-950 cursor-pointer"
              >
                Enregistrer
              </button>
            </div>
          </form>
        )}
      </Modal>

      {/* In-app Document & Image Inspector Modal (zoom, rotation, PDF, text, download) */}
      <DocumentPreviewModal
        open={Boolean(docViewer)}
        items={docViewer?.items || []}
        initialIndex={docViewer?.index || 0}
        onClose={() => setDocViewer(null)}
      />
    </div>
  );
}
