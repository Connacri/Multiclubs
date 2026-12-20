import { AlertTriangle, CheckCircle2, Clock } from 'lucide-react';
import { getFreshnessMeta, getModerationBadgeMeta } from '../../utils/governance';
import { formatDateShort } from '../../utils/logic';

export function FreshnessBadge({
  label = 'Mis à jour',
  dateIso,
  thresholdDays = 30,
  compact = false,
}: {
  label?: string;
  dateIso?: string | null;
  thresholdDays?: number;
  compact?: boolean;
}) {
  const meta = getFreshnessMeta(dateIso, thresholdDays);
  const formatted = dateIso ? formatDateShort(dateIso) : 'Non renseignée';

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${meta.badgeCls}`}
      title={`${label} : ${formatted} — ${meta.label}`}
    >
      {meta.level === 'fresh' ? (
        <CheckCircle2 className="h-3 w-3 shrink-0" />
      ) : meta.level === 'soon' ? (
        <Clock className="h-3 w-3 shrink-0" />
      ) : (
        <AlertTriangle className="h-3 w-3 shrink-0" />
      )}
      <span className="truncate">
        {compact ? formatted : `${label} : ${formatted}`}
        {!compact && meta.level === 'overdue' && meta.daysAgo !== null
          ? ` (${meta.daysAgo} j)`
          : ''}
      </span>
    </span>
  );
}

export function ModerationStatusPill({ status }: { status?: string }) {
  const meta = getModerationBadgeMeta(status);
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-bold whitespace-nowrap ${meta.cls}`}
    >
      {meta.label}
    </span>
  );
}
