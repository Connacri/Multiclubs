import type {
  AppRole,
  AuditLogCategory,
  AuditLogEntry,
  AuditLogSeverity,
  AuditLogValue,
  PulseClubDatabase,
} from '../types/pulseclub';

export const MAX_LOCAL_AUDIT_LOGS = 500;
export const MAX_AUDIT_METADATA_KEYS = 16;

export const AUDIT_CATEGORIES: AuditLogCategory[] = [
  'auth',
  'role',
  'club',
  'coach',
  'member',
  'enrollment',
  'payment',
  'cash',
  'ad',
  'schedule',
  'tournament',
  'catalog',
  'governance',
  'feedback',
  'data',
  'settings',
  'security',
  'other',
];

export const AUDIT_CATEGORY_LABELS: Record<AuditLogCategory, string> = {
  auth: 'Authentification',
  role: 'Rôles & accès',
  club: 'Clubs',
  coach: 'Coachs',
  member: 'Adhérents',
  enrollment: 'Inscriptions',
  payment: 'Paiements & cartes',
  cash: 'Caisse & Z',
  ad: 'Publicités',
  schedule: 'Planning',
  tournament: 'Tournois',
  catalog: 'Catalogue & référentiels',
  governance: 'Gouvernance',
  feedback: 'Retours & signalements',
  data: 'Données & import',
  settings: 'Paramètres',
  security: 'Sécurité',
  other: 'Autre',
};

export const AUDIT_SEVERITY_LABELS: Record<AuditLogSeverity, string> = {
  info: 'Info',
  warning: 'Attention',
  critical: 'Critique',
};

export interface CreateAuditLogInput {
  id?: string;
  timestamp?: string;
  category: AuditLogCategory;
  severity?: AuditLogSeverity;
  action: string;
  summary: string;
  reason?: string;
  actorUid?: string;
  actorEmail?: string;
  actorName?: string;
  actorRole: AppRole | 'system';
  targetType?: string;
  targetId?: string;
  targetLabel?: string;
  clubId?: string;
  clubName?: string;
  source?: 'local' | 'cloud' | 'catalog_cloud';
  metadata?: Record<string, unknown>;
}

export interface AuditLogFilters {
  search?: string;
  category?: AuditLogCategory | 'all';
  severity?: AuditLogSeverity | 'all';
  actor?: string;
  clubId?: string;
  dateFrom?: string;
  dateTo?: string;
  source?: 'all' | 'local' | 'cloud' | 'catalog_cloud';
}

export interface AuditLogStats {
  total: number;
  todayCount: number;
  criticalCount: number;
  warningCount: number;
  uniqueActors: number;
}

const SENSITIVE_KEY_RE =
  /(password|passwd|secret|token|apikey|api_key|credential|authorization|cookie|selfie|base64|dataurl|privatekey)/i;

function sanitizeId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
  return cleaned || `evt_${Date.now().toString(36)}`;
}

function clampText(raw: string | undefined, maxLen: number): string {
  if (!raw) return '';
  const trimmed = raw.replace(/\s+/g, ' ').trim();
  if (/^data:[a-z0-9/+.-]+;base64,/i.test(trimmed)) return '[contenu média omis]';
  return trimmed.slice(0, maxLen);
}

export function sanitizeAuditMetadata(
  raw?: Record<string, unknown>
): Record<string, AuditLogValue> | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const out: Record<string, AuditLogValue> = {};
  let count = 0;

  for (const [key, value] of Object.entries(raw)) {
    if (count >= MAX_AUDIT_METADATA_KEYS) break;
    const safeKey = key.replace(/[^a-zA-Z0-9_.-]/g, '_').slice(0, 48);
    if (!safeKey || SENSITIVE_KEY_RE.test(safeKey)) continue;
    if (value === undefined) continue;

    if (value === null) {
      out[safeKey] = null;
      count += 1;
    } else if (typeof value === 'boolean') {
      out[safeKey] = value;
      count += 1;
    } else if (typeof value === 'number') {
      if (Number.isFinite(value)) {
        out[safeKey] = value;
        count += 1;
      }
    } else if (typeof value === 'string') {
      const clamped = clampText(value, 240);
      if (clamped) {
        out[safeKey] = clamped;
        count += 1;
      }
    } else if (Array.isArray(value)) {
      const flat = value
        .slice(0, 8)
        .map((item) =>
          typeof item === 'string' || typeof item === 'number' || typeof item === 'boolean'
            ? String(item)
            : ''
        )
        .filter(Boolean)
        .join(', ');
      if (flat) {
        out[safeKey] = flat.slice(0, 240);
        count += 1;
      }
    }
  }

  return count > 0 ? out : undefined;
}

export function generateAuditLogId(nowMs = Date.now()): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return sanitizeId(`evt-${nowMs.toString(36)}-${rand}`);
}

export function createAuditLogEntry(input: CreateAuditLogInput): AuditLogEntry {
  const nowIso =
    input.timestamp && !Number.isNaN(Date.parse(input.timestamp))
      ? new Date(input.timestamp).toISOString()
      : new Date().toISOString();

  const category: AuditLogCategory = AUDIT_CATEGORIES.includes(input.category)
    ? input.category
    : 'other';

  const severity: AuditLogSeverity =
    input.severity === 'critical' || input.severity === 'warning' || input.severity === 'info'
      ? input.severity
      : 'info';

  const entry: AuditLogEntry = {
    id: sanitizeId(input.id || generateAuditLogId()),
    timestamp: nowIso,
    category,
    severity,
    action: clampText(input.action, 120) || 'Action système',
    summary: clampText(input.summary, 500) || 'Événement enregistré.',
    actorName: clampText(input.actorName, 120) || (input.actorRole === 'system' ? 'Système' : 'Utilisateur'),
    actorRole: input.actorRole || 'visiteur',
    source: input.source || 'local',
  };

  const reason = clampText(input.reason, 500);
  if (reason) entry.reason = reason;

  if (input.actorUid?.trim()) entry.actorUid = sanitizeId(input.actorUid);
  const actorEmail = clampText(input.actorEmail, 200).toLowerCase();
  if (actorEmail) entry.actorEmail = actorEmail;

  const targetType = clampText(input.targetType, 60);
  if (targetType) entry.targetType = targetType;

  if (input.targetId?.trim()) entry.targetId = clampText(input.targetId, 128);
  const targetLabel = clampText(input.targetLabel, 160);
  if (targetLabel) entry.targetLabel = targetLabel;

  if (input.clubId?.trim()) entry.clubId = clampText(input.clubId, 128);
  const clubName = clampText(input.clubName, 120);
  if (clubName) entry.clubName = clubName;

  const metadata = sanitizeAuditMetadata(input.metadata);
  if (metadata) entry.metadata = metadata;

  return entry;
}

export function appendAuditLogEntry(
  prev: PulseClubDatabase,
  entry: AuditLogEntry,
  maxEntries = MAX_LOCAL_AUDIT_LOGS
): PulseClubDatabase {
  const existing = prev.auditLogs || [];
  const nextLogs = [entry, ...existing.filter((item) => item.id !== entry.id)].slice(
    0,
    Math.max(50, maxEntries)
  );
  return {
    ...prev,
    auditLogs: nextLogs,
  };
}

export function appendAuditLog(
  prev: PulseClubDatabase,
  input: CreateAuditLogInput,
  maxEntries = MAX_LOCAL_AUDIT_LOGS
): PulseClubDatabase {
  return appendAuditLogEntry(prev, createAuditLogEntry(input), maxEntries);
}

export function mergeAuditLogs(
  ...lists: (AuditLogEntry[] | undefined)[]
): AuditLogEntry[] {
  const byId = new Map<string, AuditLogEntry>();
  for (const list of lists) {
    if (!list) continue;
    for (const entry of list) {
      if (!entry || !entry.id) continue;
      const prev = byId.get(entry.id);
      if (!prev) {
        byId.set(entry.id, entry);
      } else if (prev.source === 'local' && entry.source === 'cloud') {
        byId.set(entry.id, { ...prev, ...entry, source: 'cloud' });
      }
    }
  }
  return Array.from(byId.values()).sort((a, b) => b.timestamp.localeCompare(a.timestamp));
}

export function filterAuditLogs(
  entries: AuditLogEntry[],
  filters: AuditLogFilters
): AuditLogEntry[] {
  const q = (filters.search || '').trim().toLocaleLowerCase('fr');
  const actorFilter = (filters.actor || '').trim().toLocaleLowerCase('fr');
  const fromMs = filters.dateFrom ? Date.parse(`${filters.dateFrom}T00:00:00.000Z`) : NaN;
  const toMs = filters.dateTo ? Date.parse(`${filters.dateTo}T23:59:59.999Z`) : NaN;

  return entries.filter((entry) => {
    if (filters.category && filters.category !== 'all' && entry.category !== filters.category) {
      return false;
    }
    if (filters.severity && filters.severity !== 'all' && entry.severity !== filters.severity) {
      return false;
    }
    if (filters.source && filters.source !== 'all' && (entry.source || 'local') !== filters.source) {
      return false;
    }
    if (filters.clubId && filters.clubId !== 'all' && entry.clubId !== filters.clubId) {
      return false;
    }
    if (actorFilter) {
      const actorHay = `${entry.actorName} ${entry.actorEmail || ''} ${entry.actorUid || ''}`.toLocaleLowerCase('fr');
      if (!actorHay.includes(actorFilter)) return false;
    }
    if (!Number.isNaN(fromMs) || !Number.isNaN(toMs)) {
      const ts = Date.parse(entry.timestamp);
      if (!Number.isNaN(fromMs) && ts < fromMs) return false;
      if (!Number.isNaN(toMs) && ts > toMs) return false;
    }
    if (q) {
      const metaText = entry.metadata
        ? Object.entries(entry.metadata)
            .map(([k, v]) => `${k} ${v ?? ''}`)
            .join(' ')
        : '';
      const haystack = [
        entry.id,
        entry.action,
        entry.summary,
        entry.reason || '',
        entry.actorName,
        entry.actorEmail || '',
        entry.actorRole,
        entry.targetType || '',
        entry.targetId || '',
        entry.targetLabel || '',
        entry.clubName || '',
        entry.clubId || '',
        AUDIT_CATEGORY_LABELS[entry.category] || entry.category,
        metaText,
      ]
        .join(' ')
        .toLocaleLowerCase('fr');
      if (!haystack.includes(q)) return false;
    }
    return true;
  });
}

export function computeAuditStats(entries: AuditLogEntry[], now = new Date()): AuditLogStats {
  const todayIsoPrefix = now.toISOString().slice(0, 10);
  const actors = new Set<string>();
  let todayCount = 0;
  let criticalCount = 0;
  let warningCount = 0;

  for (const entry of entries) {
    if (entry.timestamp.slice(0, 10) === todayIsoPrefix) todayCount += 1;
    if (entry.severity === 'critical') criticalCount += 1;
    if (entry.severity === 'warning') warningCount += 1;
    actors.add((entry.actorEmail || entry.actorUid || entry.actorName || 'inconnu').toLowerCase());
  }

  return {
    total: entries.length,
    todayCount,
    criticalCount,
    warningCount,
    uniqueActors: actors.size,
  };
}

export function csvEscapeFormulaSafe(raw: unknown): string {
  const s = raw === null || raw === undefined ? '' : String(raw);
  const neutralized = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
  const escaped = neutralized.replace(/"/g, '""');
  return `"${escaped}"`;
}

export function exportAuditLogsCsv(entries: AuditLogEntry[]): string {
  const header = [
    'Date/Heure (ISO)',
    'Sévérité',
    'Catégorie',
    'Action',
    'Résumé',
    'Pourquoi / Motif',
    'Acteur',
    'Email acteur',
    'UID acteur',
    'Rôle',
    'Type cible',
    'ID cible',
    'Libellé cible',
    'Club',
    'Source',
    'Détails',
  ].map(csvEscapeFormulaSafe);

  const lines = entries.map((entry) => {
    const details = entry.metadata
      ? Object.entries(entry.metadata)
          .map(([k, v]) => `${k}=${v ?? ''}`)
          .join(' | ')
      : '';
    return [
      entry.timestamp,
      AUDIT_SEVERITY_LABELS[entry.severity] || entry.severity,
      AUDIT_CATEGORY_LABELS[entry.category] || entry.category,
      entry.action,
      entry.summary,
      entry.reason || '',
      entry.actorName,
      entry.actorEmail || '',
      entry.actorUid || '',
      entry.actorRole,
      entry.targetType || '',
      entry.targetId || '',
      entry.targetLabel || '',
      entry.clubName || entry.clubId || '',
      entry.source || 'local',
      details,
    ]
      .map(csvEscapeFormulaSafe)
      .join(',');
  });

  return '\uFEFF' + [header.join(','), ...lines].join('\r\n');
}
