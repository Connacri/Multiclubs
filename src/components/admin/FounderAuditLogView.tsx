import React, { useCallback, useEffect, useMemo, useState } from 'react';
import type { DocumentData, QueryDocumentSnapshot } from 'firebase/firestore';
import {
  AlertTriangle,
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  Cloud,
  Copy,
  Database,
  Download,
  Filter,
  HardDrive,
  Info,
  Lock,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldAlert,
  ShieldCheck,
  User as UserIcon,
} from 'lucide-react';
import { auth } from '../../lib/firebase';
import {
  fetchFounderAuditLogsPage,
  fetchPlatformCatalogAuditLogs,
} from '../../lib/firestoreSync';
import type {
  AuditLogCategory,
  AuditLogEntry,
  AuditLogSeverity,
  Club,
} from '../../types/pulseclub';
import {
  AUDIT_CATEGORIES,
  AUDIT_CATEGORY_LABELS,
  AUDIT_SEVERITY_LABELS,
  computeAuditStats,
  exportAuditLogsCsv,
  filterAuditLogs,
  mergeAuditLogs,
} from '../../utils/auditLog';
import { PRIMARY_ADMIN_EMAIL } from '../../utils/governance';
import { ROLE_LABELS as CANONICAL_ROLE_LABELS } from '../../utils/roleAccess';
import { ProfileBanner } from '../shared/ProfileBanner';

interface FounderAuditLogViewProps {
  localLogs: AuditLogEntry[];
  clubs: Club[];
  isPrimaryAdmin: boolean;
}

const ROLE_LABELS: Record<string, string> = {
  ...CANONICAL_ROLE_LABELS,
  system: 'Système',
};

const CLOUD_PAGE_SIZE = 50;

function formatDateTimeFr(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString('fr-FR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

function formatRelativeFr(iso: string): string {
  const ms = Date.parse(iso);
  if (Number.isNaN(ms)) return '';
  const diffSec = Math.floor((Date.now() - ms) / 1000);
  if (diffSec < 60) return 'à l’instant';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `il y a ${diffMin} min`;
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return `il y a ${diffHours} h`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 30) return `il y a ${diffDays} j`;
  return `il y a ${Math.floor(diffDays / 30)} mois`;
}

function severityStyles(severity: AuditLogSeverity) {
  if (severity === 'critical') {
    return {
      border: 'border-l-4 border-l-rose-500',
      badge: 'bg-rose-100 text-rose-800 dark:bg-rose-500/20 dark:text-rose-200',
      icon: ShieldAlert,
    };
  }
  if (severity === 'warning') {
    return {
      border: 'border-l-4 border-l-amber-500',
      badge: 'bg-amber-100 text-amber-900 dark:bg-amber-500/20 dark:text-amber-200',
      icon: AlertTriangle,
    };
  }
  return {
    border: 'border-l-4 border-l-teal-500',
    badge: 'bg-petrol-50 text-petrol-900 dark:bg-petrol-700/35 dark:text-apricot-300',
    icon: Info,
  };
}

function sourceMeta(source?: AuditLogEntry['source']) {
  if (source === 'cloud') {
    return {
      label: 'Cloud',
      icon: Cloud,
      cls: 'bg-sky-50 text-sky-800 dark:bg-sky-500/15 dark:text-sky-200',
    };
  }
  if (source === 'catalog_cloud') {
    return {
      label: 'Référentiel',
      icon: Database,
      cls: 'bg-violet-50 text-violet-800 dark:bg-violet-500/15 dark:text-violet-200',
    };
  }
  return {
    label: 'Local',
    icon: HardDrive,
    cls: 'bg-slate-100 text-slate-700 dark:bg-white/10 dark:text-slate-200',
  };
}

export function FounderAuditLogView({
  localLogs,
  clubs,
  isPrimaryAdmin,
}: FounderAuditLogViewProps) {
  const [cloudLogs, setCloudLogs] = useState<AuditLogEntry[]>([]);
  const [catalogAuditLogs, setCatalogAuditLogs] = useState<AuditLogEntry[]>([]);
  const [cursor, setCursor] = useState<QueryDocumentSnapshot<DocumentData> | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [loadingCloud, setLoadingCloud] = useState(false);
  const [cloudError, setCloudError] = useState('');
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<AuditLogCategory | 'all'>('all');
  const [severity, setSeverity] = useState<AuditLogSeverity | 'all'>('all');
  const [sourceFilter, setSourceFilter] = useState<'all' | 'local' | 'cloud' | 'catalog_cloud'>('all');
  const [clubId, setClubId] = useState<string>('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const isSessionFounder =
    Boolean(isPrimaryAdmin) &&
    Boolean(auth.currentUser?.emailVerified) &&
    auth.currentUser?.email?.trim().toLowerCase() === PRIMARY_ADMIN_EMAIL.toLowerCase();

  const loadCloudLogs = useCallback(
    async (reset = true) => {
      if (!isSessionFounder) {
        setCloudError('Lecture Cloud réservée exclusivement au compte Founder vérifié.');
        return;
      }
      setLoadingCloud(true);
      setCloudError('');
      try {
        const [page, catLogs] = await Promise.all([
          fetchFounderAuditLogsPage(reset ? null : cursor, CLOUD_PAGE_SIZE),
          reset ? fetchPlatformCatalogAuditLogs(50).catch(() => [] as AuditLogEntry[]) : Promise.resolve(null),
        ]);
        setCloudLogs((prev) => (reset ? page.items : [...prev, ...page.items]));
        if (catLogs !== null) setCatalogAuditLogs(catLogs);
        setCursor(page.cursor);
        setHasMore(page.hasMore);
        setLastSyncedAt(new Date().toISOString());
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        if (msg.toLowerCase().includes('permission') || msg.toLowerCase().includes('insufficient')) {
          setCloudError(
            'Accès Cloud refusé. Vérifiez que les règles de sécurité sont déployées et que vous êtes connecté avec ' +
              PRIMARY_ADMIN_EMAIL +
              '.'
          );
        } else {
          setCloudError(
            'Impossible de charger le journal Cloud pour le moment. Les événements locaux restent affichés.'
          );
        }
      } finally {
        setLoadingCloud(false);
      }
    },
    [cursor, isSessionFounder]
  );

  useEffect(() => {
    if (isSessionFounder) {
      void loadCloudLogs(true);
    }
    // Initial one-time load when Founder opens the journal.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isSessionFounder]);

  const allMerged = useMemo(
    () => mergeAuditLogs(localLogs, cloudLogs, catalogAuditLogs),
    [localLogs, cloudLogs, catalogAuditLogs]
  );

  const filtered = useMemo(
    () =>
      filterAuditLogs(allMerged, {
        search,
        category,
        severity,
        clubId,
        dateFrom,
        dateTo,
        source: sourceFilter,
      }),
    [allMerged, search, category, severity, clubId, dateFrom, dateTo, sourceFilter]
  );

  const stats = useMemo(() => computeAuditStats(filtered), [filtered]);

  const hasActiveFilters =
    Boolean(search.trim()) ||
    category !== 'all' ||
    severity !== 'all' ||
    sourceFilter !== 'all' ||
    clubId !== 'all' ||
    Boolean(dateFrom) ||
    Boolean(dateTo);

  const resetFilters = () => {
    setSearch('');
    setCategory('all');
    setSeverity('all');
    setSourceFilter('all');
    setClubId('all');
    setDateFrom('');
    setDateTo('');
  };

  const handleExportCsv = () => {
    if (!filtered.length) return;
    const csv = exportAuditLogsCsv(filtered);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `pulseclub-journal-founder-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleCopyJson = async (entry: AuditLogEntry) => {
    try {
      await navigator.clipboard.writeText(JSON.stringify(entry, null, 2));
      setCopiedId(entry.id);
      window.setTimeout(() => setCopiedId((prev) => (prev === entry.id ? null : prev)), 1800);
    } catch {
      // Clipboard API may be unavailable inside restricted iframes.
    }
  };

  // Strict UI fail-closed guard
  if (!isPrimaryAdmin) {
    return (
      <div className="mx-auto max-w-xl rounded-3xl border border-rose-200 bg-white p-8 text-center shadow-sm dark:border-rose-500/30 dark:bg-[#073e46]">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-200">
          <Lock className="h-7 w-7" />
        </div>
        <h2 className="mt-4 text-xl font-black text-slate-900 dark:text-white">
          Accès strictement réservé au Founder
        </h2>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
          Ce journal des événements est confidentiel et ne peut être consulté que par le compte Fondateur principal vérifié ({PRIMARY_ADMIN_EMAIL}).
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm dark:border-white/10 dark:bg-[#073e46]">
        <ProfileBanner
          tone="admin"
          label="Fondateur · Journal d’audit"
          affiliation="Historique immuable des actions"
          statusText="Lecture seule"
          visibility="private"
          visibilityLabel="Founder uniquement"
          size="hero"
        >
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <h1 className="text-2xl font-black tracking-tight text-white sm:text-3xl">
                Journal des événements
              </h1>
              <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-white/80">
                Suivez en détail qui a fait quoi, quand et pourquoi sur toute la plateforme. Les entrées sont enregistrées en ajout seul (non modifiables) et visibles uniquement par {PRIMARY_ADMIN_EMAIL}.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={loadingCloud || !isSessionFounder}
                onClick={() => void loadCloudLogs(true)}
                className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-white/15 px-4 text-xs font-bold text-white ring-1 ring-white/25 backdrop-blur-sm transition hover:bg-white/25 disabled:opacity-50"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${loadingCloud ? 'animate-spin' : ''}`} />
                Actualiser Cloud
              </button>
              <button
                type="button"
                disabled={filtered.length === 0}
                onClick={handleExportCsv}
                className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-amber-400 px-4 text-xs font-extrabold text-slate-950 transition hover:bg-amber-300 disabled:opacity-50"
              >
                <Download className="h-3.5 w-3.5" />
                Exporter CSV ({filtered.length})
              </button>
            </div>
          </div>
        </ProfileBanner>

        {/* KPI strip */}
        <div className="grid grid-cols-2 gap-3 p-4 sm:grid-cols-4 sm:p-5">
          <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-3.5 dark:border-white/10 dark:bg-white/5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Événements affichés
            </p>
            <p className="mt-1 text-2xl font-black tabular-nums text-slate-900 dark:text-white">
              {stats.total}
            </p>
            <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
              sur {allMerged.length} chargé(s)
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-3.5 dark:border-white/10 dark:bg-white/5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Aujourd’hui
            </p>
            <p className="mt-1 text-2xl font-black tabular-nums text-petrol-900 dark:text-apricot-300">
              {stats.todayCount}
            </p>
            <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
              activité du jour
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-3.5 dark:border-white/10 dark:bg-white/5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Critiques / Alertes
            </p>
            <p className="mt-1 text-2xl font-black tabular-nums text-rose-600 dark:text-rose-300">
              {stats.criticalCount}
              <span className="ml-1.5 text-sm font-bold text-amber-600 dark:text-amber-300">
                / {stats.warningCount}
              </span>
            </p>
            <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
              critiques / attention
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-3.5 dark:border-white/10 dark:bg-white/5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Acteurs distincts
            </p>
            <p className="mt-1 text-2xl font-black tabular-nums text-slate-900 dark:text-white">
              {stats.uniqueActors}
            </p>
            <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
              {lastSyncedAt
                ? `Synchro ${new Date(lastSyncedAt).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}`
                : 'En attente synchro'}
            </p>
          </div>
        </div>
      </div>

      {/* Filters */}
      <section className="space-y-3 rounded-3xl border border-slate-200 bg-white p-4 shadow-sm dark:border-white/10 dark:bg-[#073e46] sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-slate-600 dark:text-slate-300">
            <Filter className="h-3.5 w-3.5 text-amber-500" />
            Filtres d’inspection
          </div>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-600 transition hover:bg-slate-50 dark:border-white/10 dark:text-slate-300 dark:hover:bg-white/5"
            >
              <RotateCcw className="h-3 w-3" />
              Réinitialiser
            </button>
          )}
        </div>

        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-6">
          <label className="relative md:col-span-2">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Rechercher : qui, quoi, pourquoi, email, ID…"
              className="min-h-11 w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 text-sm text-slate-900 outline-none focus:border-amber-400 dark:border-white/10 dark:bg-white/5 dark:text-white"
            />
          </label>

          <select
            aria-label="Catégorie"
            value={category}
            onChange={(e) => setCategory(e.target.value as AuditLogCategory | 'all')}
            className="min-h-11 rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm font-semibold text-slate-800 outline-none focus:border-amber-400 dark:border-white/10 dark:bg-white/5 dark:text-white"
          >
            <option value="all">Toutes catégories</option>
            {AUDIT_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {AUDIT_CATEGORY_LABELS[cat]}
              </option>
            ))}
          </select>

          <select
            aria-label="Sévérité"
            value={severity}
            onChange={(e) => setSeverity(e.target.value as AuditLogSeverity | 'all')}
            className="min-h-11 rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm font-semibold text-slate-800 outline-none focus:border-amber-400 dark:border-white/10 dark:bg-white/5 dark:text-white"
          >
            <option value="all">Toutes sévérités</option>
            <option value="info">Info</option>
            <option value="warning">Attention</option>
            <option value="critical">Critique</option>
          </select>

          <select
            aria-label="Club"
            value={clubId}
            onChange={(e) => setClubId(e.target.value)}
            className="min-h-11 rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm font-semibold text-slate-800 outline-none focus:border-amber-400 dark:border-white/10 dark:bg-white/5 dark:text-white"
          >
            <option value="all">Tous les clubs</option>
            {clubs.map((club) => (
              <option key={club.id} value={club.id}>
                {club.name}
              </option>
            ))}
          </select>

          <select
            aria-label="Source"
            value={sourceFilter}
            onChange={(e) =>
              setSourceFilter(e.target.value as 'all' | 'local' | 'cloud' | 'catalog_cloud')
            }
            className="min-h-11 rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm font-semibold text-slate-800 outline-none focus:border-amber-400 dark:border-white/10 dark:bg-white/5 dark:text-white"
          >
            <option value="all">Toutes sources</option>
            <option value="cloud">Cloud global</option>
            <option value="catalog_cloud">Référentiels Cloud</option>
            <option value="local">Session locale</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <label className="flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300">
            Du
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="min-h-9 rounded-xl border border-slate-200 bg-slate-50 px-2.5 text-xs text-slate-800 outline-none focus:border-amber-400 dark:border-white/10 dark:bg-white/5 dark:text-white"
            />
          </label>
          <label className="flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300">
            Au
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="min-h-9 rounded-xl border border-slate-200 bg-slate-50 px-2.5 text-xs text-slate-800 outline-none focus:border-amber-400 dark:border-white/10 dark:bg-white/5 dark:text-white"
            />
          </label>
          <div className="ml-auto flex items-center gap-1.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
            <ShieldCheck className="h-3.5 w-3.5" />
            Journal protégé · ajout seul (non altérable)
          </div>
        </div>

        {cloudError && (
          <p
            role="alert"
            className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs font-semibold text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200"
          >
            {cloudError}
          </p>
        )}
      </section>

      {/* Event list */}
      <section className="space-y-3">
        {filtered.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-slate-300 bg-white/80 p-10 text-center dark:border-white/15 dark:bg-[#073e46]/60">
            <Clock className="mx-auto h-9 w-9 text-slate-400" />
            <h3 className="mt-3 text-base font-extrabold text-slate-800 dark:text-white">
              {allMerged.length === 0
                ? 'Aucun événement enregistré pour le moment'
                : 'Aucun événement ne correspond à vos filtres'}
            </h3>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {allMerged.length === 0
                ? 'Dès qu’une action importante est effectuée (rôle, club, adhérent, paiement, annonce, modération, paramètre…), elle apparaîtra ici avec son auteur, la date et le motif.'
                : 'Essayez d’élargir la plage de dates ou de réinitialiser les filtres.'}
            </p>
          </div>
        ) : (
          filtered.map((entry) => {
            const sev = severityStyles(entry.severity);
            const SevIcon = sev.icon;
            const src = sourceMeta(entry.source);
            const SrcIcon = src.icon;
            const isExpanded = expandedId === entry.id;
            const metaEntries = entry.metadata ? Object.entries(entry.metadata) : [];

            return (
              <article
                key={entry.id}
                className={`overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition dark:border-white/10 dark:bg-[#073e46] ${sev.border}`}
              >
                <div className="flex flex-col gap-3 p-4 lg:flex-row lg:items-start lg:justify-between">
                  <div className="min-w-0 flex-1 space-y-2">
                    {/* Badges row */}
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-[11px] font-bold ${sev.badge}`}
                      >
                        <SevIcon className="h-3 w-3" />
                        {AUDIT_SEVERITY_LABELS[entry.severity]}
                      </span>
                      <span className="rounded-lg bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-700 dark:bg-white/10 dark:text-slate-200">
                        {AUDIT_CATEGORY_LABELS[entry.category] || entry.category}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-[10px] font-bold ${src.cls}`}
                      >
                        <SrcIcon className="h-3 w-3" />
                        {src.label}
                      </span>
                      {(entry.clubName || entry.clubId) && (
                        <span className="rounded-lg bg-[#073E46]/8 px-2 py-0.5 text-[11px] font-semibold text-[#073E46] dark:bg-white/10 dark:text-amber-200">
                          {entry.clubName || entry.clubId}
                        </span>
                      )}
                    </div>

                    {/* What */}
                    <div>
                      <h3 className="text-sm font-extrabold text-slate-900 dark:text-white sm:text-base">
                        {entry.action}
                      </h3>
                      <p className="mt-0.5 text-sm leading-relaxed text-slate-700 dark:text-slate-200">
                        {entry.summary}
                      </p>
                    </div>

                    {/* Why */}
                    {entry.reason && (
                      <div className="rounded-xl border border-amber-200/80 bg-amber-50/70 px-3 py-2 text-xs text-amber-950 dark:border-amber-500/25 dark:bg-amber-500/10 dark:text-amber-100">
                        <span className="font-extrabold">Pourquoi / Motif : </span>
                        {entry.reason}
                      </div>
                    )}

                    {/* Who & Target */}
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600 dark:text-slate-300">
                      <span className="inline-flex items-center gap-1.5 font-semibold">
                        <UserIcon className="h-3.5 w-3.5 text-petrol-700 dark:text-apricot-300" />
                        <span>{entry.actorName}</span>
                        {entry.actorEmail && (
                          <span className="font-normal text-slate-500 dark:text-slate-400">
                            ({entry.actorEmail})
                          </span>
                        )}
                        <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold uppercase text-slate-600 dark:bg-white/10 dark:text-slate-300">
                          {ROLE_LABELS[entry.actorRole] || entry.actorRole}
                        </span>
                      </span>
                      {(entry.targetLabel || entry.targetId) && (
                        <span className="text-slate-500 dark:text-slate-400">
                          <span className="font-semibold text-slate-700 dark:text-slate-200">
                            Cible :
                          </span>{' '}
                          {entry.targetLabel || entry.targetId}
                          {entry.targetType ? ` (${entry.targetType})` : ''}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* When & Expand */}
                  <div className="flex shrink-0 items-center justify-between gap-3 border-t border-slate-100 pt-2.5 dark:border-white/10 lg:flex-col lg:items-end lg:border-t-0 lg:pt-0">
                    <div className="lg:text-right">
                      <p className="text-xs font-bold tabular-nums text-slate-800 dark:text-slate-100">
                        {formatDateTimeFr(entry.timestamp)}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        {formatRelativeFr(entry.timestamp)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setExpandedId(isExpanded ? null : entry.id)}
                      className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-slate-200 px-3 text-xs font-bold text-slate-700 transition hover:bg-slate-50 dark:border-white/10 dark:text-slate-200 dark:hover:bg-white/5"
                    >
                      {isExpanded ? 'Masquer détails' : 'Voir détails'}
                      {isExpanded ? (
                        <ChevronUp className="h-3.5 w-3.5" />
                      ) : (
                        <ChevronDown className="h-3.5 w-3.5" />
                      )}
                    </button>
                  </div>
                </div>

                {/* Expandable details */}
                {isExpanded && (
                  <div className="space-y-3 border-t border-slate-100 bg-slate-50/80 p-4 dark:border-white/10 dark:bg-black/20">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        Fiche technique de l’événement
                      </p>
                      <button
                        type="button"
                        onClick={() => void handleCopyJson(entry)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-bold text-slate-700 transition hover:bg-slate-100 dark:border-white/10 dark:bg-white/5 dark:text-slate-200 dark:hover:bg-white/10"
                      >
                        {copiedId === entry.id ? (
                          <>
                            <Check className="h-3 w-3 text-emerald-600" />
                            Copié
                          </>
                        ) : (
                          <>
                            <Copy className="h-3 w-3" />
                            Copier JSON
                          </>
                        )}
                      </button>
                    </div>

                    <div className="grid gap-2 text-xs sm:grid-cols-2 lg:grid-cols-3">
                      <div className="rounded-xl bg-white p-2.5 dark:bg-white/5">
                        <span className="block text-[10px] font-bold uppercase text-slate-400">
                          ID événement
                        </span>
                        <span className="mt-0.5 block break-all font-mono text-[11px] text-slate-800 dark:text-slate-200">
                          {entry.id}
                        </span>
                      </div>
                      <div className="rounded-xl bg-white p-2.5 dark:bg-white/5">
                        <span className="block text-[10px] font-bold uppercase text-slate-400">
                          UID acteur
                        </span>
                        <span className="mt-0.5 block break-all font-mono text-[11px] text-slate-800 dark:text-slate-200">
                          {entry.actorUid || '— (session locale)'}
                        </span>
                      </div>
                      <div className="rounded-xl bg-white p-2.5 dark:bg-white/5">
                        <span className="block text-[10px] font-bold uppercase text-slate-400">
                          Horodatage ISO
                        </span>
                        <span className="mt-0.5 block font-mono text-[11px] text-slate-800 dark:text-slate-200">
                          {entry.timestamp}
                        </span>
                      </div>
                      {entry.targetId && (
                        <div className="rounded-xl bg-white p-2.5 dark:bg-white/5">
                          <span className="block text-[10px] font-bold uppercase text-slate-400">
                            Identifiant cible
                          </span>
                          <span className="mt-0.5 block break-all font-mono text-[11px] text-slate-800 dark:text-slate-200">
                            {entry.targetId}
                          </span>
                        </div>
                      )}
                      {entry.clubId && (
                        <div className="rounded-xl bg-white p-2.5 dark:bg-white/5">
                          <span className="block text-[10px] font-bold uppercase text-slate-400">
                            Identifiant club
                          </span>
                          <span className="mt-0.5 block break-all font-mono text-[11px] text-slate-800 dark:text-slate-200">
                            {entry.clubId}
                          </span>
                        </div>
                      )}
                    </div>

                    {metaEntries.length > 0 && (
                      <div>
                        <p className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                          Détails contextuels
                        </p>
                        <div className="grid gap-1.5 sm:grid-cols-2 lg:grid-cols-3">
                          {metaEntries.map(([key, value]) => (
                            <div
                              key={key}
                              className="flex items-start justify-between gap-2 rounded-xl border border-slate-200/70 bg-white px-3 py-2 text-xs dark:border-white/10 dark:bg-white/5"
                            >
                              <span className="font-mono text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                                {key}
                              </span>
                              <span className="break-all text-right font-semibold text-slate-800 dark:text-slate-100">
                                {value === null ? 'null' : String(value)}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </article>
            );
          })
        )}

        {hasMore && (
          <div className="flex justify-center pt-2">
            <button
              type="button"
              disabled={loadingCloud}
              onClick={() => void loadCloudLogs(false)}
              className="min-h-10 rounded-full bg-[#095863] px-6 text-xs font-bold text-white transition hover:bg-[#073E46] disabled:opacity-50"
            >
              {loadingCloud ? 'Chargement…' : 'Charger plus d’événements Cloud'}
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
