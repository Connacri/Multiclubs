import { AlertTriangle, BadgeCheck, CheckCircle2, Clock, ShieldAlert } from 'lucide-react';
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

export function ModerationStatusPill({
  status,
  size = 'sm',
}: {
  status?: string;
  size?: 'sm' | 'md' | 'lg';
}) {
  const meta = getModerationBadgeMeta(status);
  const sizeCls =
    size === 'lg'
      ? 'px-4 py-1.5 text-sm font-extrabold tracking-wide shadow-sm ring-1 ring-inset ring-black/5 dark:ring-white/10 gap-1.5'
      : size === 'md'
      ? 'px-3 py-1 text-xs font-extrabold gap-1'
      : 'px-2.5 py-0.5 text-[11px] font-bold gap-1';
  const iconCls = size === 'lg' ? 'h-4 w-4 shrink-0' : 'h-3 w-3 shrink-0';
  const isApproved = status === 'valide' || status === 'active' || status === 'acceptee';
  return (
    <span
      className={`inline-flex items-center rounded-full whitespace-nowrap ${sizeCls} ${meta.cls}`}
    >
      {isApproved && <CheckCircle2 className={iconCls} />}
      {meta.label}
    </span>
  );
}

export function ClubVerificationBadge({
  isVerified,
  verificationStatus,
  size = 'sm',
}: {
  isVerified?: boolean;
  verificationStatus?: 'verifie' | 'non_verifie';
  size?: 'sm' | 'md' | 'lg';
}) {
  const verified = Boolean(isVerified || verificationStatus === 'verifie');
  const sizeCls =
    size === 'lg'
      ? 'px-4 py-1.5 text-sm font-extrabold tracking-wide shadow-md ring-2 gap-2'
      : size === 'md'
      ? 'px-3 py-1 text-xs font-extrabold gap-1.5'
      : 'px-2.5 py-0.5 text-[11px] font-bold gap-1';
  const iconCls =
    size === 'lg' ? 'h-5 w-5 shrink-0' : size === 'md' ? 'h-4 w-4 shrink-0' : 'h-3.5 w-3.5 shrink-0';

  if (verified) {
    return (
      <span
        className={`inline-flex items-center rounded-full bg-emerald-600 text-white whitespace-nowrap dark:bg-emerald-500 dark:text-emerald-950 ${
          size === 'lg'
            ? 'ring-emerald-300 dark:ring-emerald-300/60'
            : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200'
        } ${sizeCls}`}
        title="Dossier complet vérifié et validé par le Founder"
      >
        <BadgeCheck className={iconCls} />
        <span>{size === 'lg' ? 'Dossier Vérifié' : 'Vérifié'}</span>
      </span>
    );
  }
  return (
    <span
      className={`inline-flex items-center rounded-full bg-slate-100 text-slate-600 whitespace-nowrap dark:bg-white/10 dark:text-slate-300 ${
        size === 'lg' ? 'ring-amber-300/70' : ''
      } ${sizeCls}`}
      title="Dossier de vérification non fourni ou incomplet"
    >
      <ShieldAlert className={`${iconCls} text-amber-600 dark:text-amber-400`} />
      <span>Non vérifié</span>
    </span>
  );
}

export function ValidationHeroBadge({
  variant,
  title,
  subtitle,
}: {
  variant: 'verified' | 'accepted' | 'validated';
  title: string;
  subtitle?: string;
}) {
  const isVerified = variant === 'verified';
  return (
    <div
      className={`flex items-center gap-3.5 rounded-2xl border-2 px-4 py-3 shadow-sm ${
        isVerified
          ? 'border-emerald-500 bg-gradient-to-r from-emerald-600 to-teal-600 text-white'
          : 'border-emerald-400 bg-gradient-to-r from-emerald-500/15 to-teal-500/10 text-emerald-950 dark:border-emerald-500/60 dark:from-emerald-950/70 dark:to-teal-950/50 dark:text-emerald-100'
      }`}
    >
      <div
        className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl shadow-inner ${
          isVerified
            ? 'bg-white/20 text-white'
            : 'bg-emerald-600 text-white dark:bg-emerald-500 dark:text-emerald-950'
        }`}
      >
        {isVerified ? (
          <BadgeCheck className="h-7 w-7" />
        ) : (
          <CheckCircle2 className="h-7 w-7" />
        )}
      </div>
      <div className="min-w-0">
        <p className="font-display text-base sm:text-lg font-extrabold tracking-tight leading-tight uppercase">
          {title}
        </p>
        {subtitle && (
          <p
            className={`mt-0.5 text-xs leading-snug ${
              isVerified ? 'text-emerald-50' : 'text-emerald-900/85 dark:text-emerald-200/90'
            }`}
          >
            {subtitle}
          </p>
        )}
      </div>
    </div>
  );
}
