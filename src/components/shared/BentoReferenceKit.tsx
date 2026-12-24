import React, { useId, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowUpRight,
  BadgeCheck,
  ChevronDown,
  ChevronRight,
  Copy,
  Check,
  Crown,
  MoreVertical,
  Plus,
  Power,
  Send,
  TrendingUp,
} from 'lucide-react';
import { EASE_SMOOTH } from './UiPrimitives';

/**
 * 1. Greeting Pill Bar (Ref Image 1 top-right)
 * Circular avatar + bright accent pill greeting + action menu button.
 */
export function GreetingPillBar({
  greeting,
  subtitle,
  avatarUrl,
  avatarFallback,
  onAction,
  actionLabel = 'Menu rapide',
}: {
  greeting: string;
  subtitle: string;
  avatarUrl?: string;
  avatarFallback: string;
  onAction?: () => void;
  actionLabel?: string;
}) {
  return (
    <div className="flex items-center gap-3 min-w-0">
      <div className="relative h-12 w-12 sm:h-14 sm:w-14 shrink-0 overflow-hidden rounded-full bg-petrol-100 ring-2 ring-white shadow-sm dark:bg-petrol-800 dark:ring-[#073e46]">
        {avatarUrl ? (
          <img
            src={avatarUrl}
            alt={greeting}
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover"
          />
        ) : (
          <span className="flex h-full w-full items-center justify-center font-display text-base font-extrabold text-petrol-900 dark:text-apricot-300">
            {avatarFallback}
          </span>
        )}
      </div>
      <div className="bento-accent-card flex min-w-0 flex-1 items-center justify-between gap-2 rounded-full px-5 py-2.5 sm:py-3">
        <div className="min-w-0">
          <p className="font-display text-sm sm:text-base font-extrabold text-petrol-950 truncate leading-tight">
            {greeting}
          </p>
          <p className="text-xs font-semibold text-petrol-950/75 truncate leading-tight mt-0.5 tabular-nums">
            {subtitle}
          </p>
        </div>
        {onAction && (
          <button
            type="button"
            onClick={onAction}
            aria-label={actionLabel}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-petrol-950 hover:bg-petrol-950/10 transition-colors cursor-pointer"
          >
            <MoreVertical className="h-4 w-4" />
          </button>
        )}
      </div>
    </div>
  );
}

/**
 * 2. Radial Tick-Mark Arc Gauge Card (Ref Image 1 top-left)
 * Semi-circular gauge with 36 radial ticks, indicator needle, pill toggle, and big tabular value.
 */
export function ArcGaugeCard({
  title,
  subtitle,
  icon: Icon,
  badgeText,
  percent,
  valueLabel,
  valueCaption,
  minLabel = '0%',
  maxLabel = '100%',
  markerLabel = 'Actuel',
  toggleActive = true,
  onToggle,
  toggleOnLabel = 'On',
  toggleOffLabel = 'Off',
}: {
  title: string;
  subtitle: string;
  icon: React.ComponentType<{ className?: string }>;
  badgeText?: string;
  percent: number;
  valueLabel: string;
  valueCaption: string;
  minLabel?: string;
  maxLabel?: string;
  markerLabel?: string;
  toggleActive?: boolean;
  onToggle?: () => void;
  toggleOnLabel?: string;
  toggleOffLabel?: string;
}) {
  const clamped = Math.max(0, Math.min(100, Math.round(percent)));
  const totalTicks = 35;
  const activeCount = Math.round((clamped / 100) * totalTicks);
  const cx = 150;
  const cy = 148;
  const innerR = 96;
  const outerR = 118;
  const activeAngleRad = Math.PI + (clamped / 100) * Math.PI;
  const pinX1 = cx + Math.cos(activeAngleRad) * (innerR - 4);
  const pinY1 = cy + Math.sin(activeAngleRad) * (innerR - 4);
  const pinX2 = cx + Math.cos(activeAngleRad) * (outerR + 8);
  const pinY2 = cy + Math.sin(activeAngleRad) * (outerR + 8);

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, ease: EASE_SMOOTH }}
      className="bento-surface rounded-[30px] p-5 sm:p-6 flex flex-col justify-between min-w-0"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-petrol-50 text-petrol-900 dark:bg-white/8 dark:text-apricot-300">
            <Icon className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <h3 className="font-display text-sm sm:text-base font-extrabold text-petrol-950 dark:text-white truncate">
              {title}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{subtitle}</p>
          </div>
        </div>

        {onToggle && (
          <button
            type="button"
            role="switch"
            aria-checked={toggleActive}
            onClick={onToggle}
            className="inline-flex shrink-0 items-center gap-2 rounded-full bg-petrol-50 p-1 ps-3 text-xs font-bold text-petrol-900 transition-colors hover:bg-petrol-100 dark:bg-white/8 dark:text-slate-200 cursor-pointer"
          >
            <span className="whitespace-nowrap">
              {toggleActive ? toggleOnLabel : toggleOffLabel}
            </span>
            <span
              className={`flex h-7 w-7 items-center justify-center rounded-full transition-colors ${
                toggleActive
                  ? 'bg-petrol-950 text-white dark:bg-apricot-500 dark:text-petrol-950'
                  : 'bg-slate-300 text-slate-700 dark:bg-slate-600 dark:text-slate-200'
              }`}
            >
              <Power className="h-3.5 w-3.5" />
            </span>
          </button>
        )}
      </div>

      {badgeText && (
        <div className="mt-3">
          <span className="inline-flex items-center rounded-full bg-petrol-100/90 px-3 py-1 text-[11px] font-bold text-petrol-900 dark:bg-apricot-500/20 dark:text-apricot-200">
            {badgeText}
          </span>
        </div>
      )}

      <div className="relative mx-auto mt-1 w-full max-w-[300px]">
        <svg viewBox="0 0 300 172" className="w-full h-auto overflow-visible" aria-label={`${title}: ${valueLabel}`}>
          {/* Dotted inner guide arc */}
          <path
            d={`M ${cx - 72} ${cy} A 72 72 0 0 1 ${cx + 72} ${cy}`}
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeDasharray="2 6"
            className="text-petrol-200 dark:text-white/15"
          />
          {Array.from({ length: totalTicks + 1 }).map((_, idx) => {
            const angle = Math.PI + (idx / totalTicks) * Math.PI;
            const x1 = cx + Math.cos(angle) * innerR;
            const y1 = cy + Math.sin(angle) * innerR;
            const x2 = cx + Math.cos(angle) * outerR;
            const y2 = cy + Math.sin(angle) * outerR;
            const filled = toggleActive && idx <= activeCount;
            return (
              <line
                key={idx}
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                strokeWidth="2.4"
                strokeLinecap="round"
                className={
                  filled
                    ? idx > activeCount - 6
                      ? 'stroke-apricot-500'
                      : 'stroke-petrol-700 dark:stroke-petrol-300'
                    : 'stroke-slate-200 dark:stroke-white/12'
                }
              />
            );
          })}
          {/* Indicator needle */}
          {toggleActive && (
            <g>
              <line
                x1={pinX1}
                y1={pinY1}
                x2={pinX2}
                y2={pinY2}
                stroke="#f88324"
                strokeWidth="3"
                strokeLinecap="round"
              />
              <circle cx={pinX2} cy={pinY2} r="4.5" fill="#fff" stroke="#073e46" strokeWidth="2.5" />
            </g>
          )}
          <text
            x={cx}
            y={cy - 44}
            textAnchor="middle"
            className="fill-petrol-700 dark:fill-apricot-300 text-[10px] font-bold"
          >
            {markerLabel}
          </text>
          <text
            x="56"
            y={cy + 6}
            textAnchor="middle"
            className="fill-slate-400 dark:fill-slate-400 text-[10px] font-semibold"
          >
            {minLabel}
          </text>
          <text
            x="244"
            y={cy + 6}
            textAnchor="middle"
            className="fill-slate-400 dark:fill-slate-400 text-[10px] font-semibold"
          >
            {maxLabel}
          </text>
        </svg>

        <div className="pointer-events-none absolute inset-x-0 bottom-2 text-center">
          <p className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-petrol-950 dark:text-white tabular-nums leading-none">
            {valueLabel}
          </p>
          <p className="mt-1 text-xs font-medium text-slate-500 dark:text-slate-400">
            {valueCaption}
          </p>
        </div>
      </div>
    </motion.div>
  );
}

/**
 * 3. Analytics Pill List Card (Ref Image 1 right card)
 * Porcelain card with circular dark arrow button and stacked rounded-full inset rows.
 */
export interface PillListRowItem {
  id: string;
  title: string;
  meta: string;
  value?: string;
  icon: React.ComponentType<{ className?: string }>;
  onClick?: () => void;
}

export function PillAnalyticsListCard({
  title,
  subtitle,
  icon: HeaderIcon,
  items,
  onHeaderAction,
  headerActionLabel = 'Tout voir',
}: {
  title: string;
  subtitle: string;
  icon: React.ComponentType<{ className?: string }>;
  items: PillListRowItem[];
  onHeaderAction?: () => void;
  headerActionLabel?: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, delay: 0.05, ease: EASE_SMOOTH }}
      className="bento-surface rounded-[30px] p-5 sm:p-6 flex flex-col gap-4 min-w-0"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-petrol-50 text-petrol-900 dark:bg-white/8 dark:text-apricot-300">
            <HeaderIcon className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <h3 className="font-display text-sm sm:text-base font-extrabold text-petrol-950 dark:text-white truncate">
              {title}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{subtitle}</p>
          </div>
        </div>
        {onHeaderAction && (
          <button
            type="button"
            onClick={onHeaderAction}
            aria-label={headerActionLabel}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-petrol-950 text-white hover:bg-petrol-800 dark:bg-apricot-500 dark:text-petrol-950 transition-colors cursor-pointer"
          >
            <ArrowUpRight className="h-4 w-4" />
          </button>
        )}
      </div>

      <div className="space-y-2.5">
        {items.map((item) => {
          const RowIcon = item.icon;
          const Tag = item.onClick ? 'button' : 'div';
          return (
            <Tag
              key={item.id}
              {...(item.onClick ? { type: 'button' as const, onClick: item.onClick } : {})}
              className={`bento-pill-row w-full flex items-center justify-between gap-3 rounded-full p-2 pe-4 text-start ${
                item.onClick ? 'cursor-pointer active:scale-[0.99]' : ''
              }`}
            >
              <span className="flex items-center gap-3 min-w-0">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white text-petrol-900 shadow-xs dark:bg-[#072c32] dark:text-apricot-300">
                  <RowIcon className="h-4 w-4" />
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-bold text-petrol-950 dark:text-white truncate">
                    {item.title}
                  </span>
                  <span className="block text-xs text-slate-500 dark:text-slate-400 truncate tabular-nums">
                    {item.meta}
                    {item.value ? `  |  ${item.value}` : ''}
                  </span>
                </span>
              </span>
              {item.onClick && (
                <ChevronRight className="h-4 w-4 shrink-0 text-petrol-900/70 dark:text-slate-300 rtl:rotate-180" />
              )}
            </Tag>
          );
        })}
      </div>
    </motion.div>
  );
}

/**
 * 4. Compact Square Scene Quick Tile (Ref Image 1 middle-left)
 */
export function SceneQuickTile({
  title,
  subtitle,
  icon: Icon,
  tone = 'petrol',
  onClick,
}: {
  title: string;
  subtitle: string;
  icon: React.ComponentType<{ className?: string }>;
  tone?: 'petrol' | 'white' | 'apricot';
  onClick: () => void;
}) {
  const surfaceClass =
    tone === 'petrol'
      ? 'bg-petrol-100/90 text-petrol-950 hover:bg-petrol-200/80 dark:bg-petrol-800/80 dark:text-white dark:hover:bg-petrol-700/80'
      : tone === 'apricot'
      ? 'bento-accent-card text-petrol-950'
      : 'bento-surface text-petrol-950 dark:text-white hover:border-apricot-400';

  const iconBubble =
    tone === 'petrol'
      ? 'bg-white text-petrol-900 dark:bg-petrol-950/50 dark:text-apricot-300'
      : tone === 'apricot'
      ? 'bg-white text-petrol-950'
      : 'bg-apricot-100 text-petrol-950 dark:bg-apricot-500/20 dark:text-apricot-200';

  return (
    <motion.button
      type="button"
      whileHover={{ y: -2 }}
      whileTap={{ scale: 0.98 }}
      onClick={onClick}
      className={`rounded-[28px] p-4 sm:p-5 flex min-h-[144px] flex-col justify-between text-start transition-colors cursor-pointer min-w-0 ${surfaceClass}`}
    >
      <div className="flex items-start justify-between gap-2 w-full">
        <span className={`flex h-11 w-11 items-center justify-center rounded-full shadow-xs ${iconBubble}`}>
          <Icon className="h-5 w-5" />
        </span>
        <span className="flex items-center gap-1 pt-2" aria-hidden="true">
          <span className="h-1.5 w-1.5 rounded-full bg-current opacity-85" />
          <span className="h-1.5 w-1.5 rounded-full bg-current opacity-40" />
        </span>
      </div>
      <div className="min-w-0 pt-4">
        <p className="font-display text-sm sm:text-base font-extrabold leading-snug truncate">
          {title}
        </p>
        <p className="mt-0.5 text-xs font-medium opacity-75 truncate tabular-nums">{subtitle}</p>
      </div>
    </motion.button>
  );
}

/**
 * 5. Summary Action Pill Bar (Ref Image 1 bottom-left)
 */
export function SummaryActionPillBar({
  title,
  subtitle,
  actionLabel,
  onAction,
  onAdd,
  addLabel = 'Ajouter',
}: {
  title: string;
  subtitle: string;
  actionLabel: string;
  onAction: () => void;
  onAdd?: () => void;
  addLabel?: string;
}) {
  return (
    <div className="bento-surface flex items-center justify-between gap-3 rounded-full p-2.5 pe-3 min-w-0">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onAdd || onAction}
          aria-label={addLabel}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-petrol-50 text-petrol-900 hover:bg-petrol-100 dark:bg-white/8 dark:text-apricot-300 transition-colors cursor-pointer"
        >
          <Plus className="h-5 w-5" />
        </button>
        <div className="min-w-0">
          <p className="font-display text-sm font-extrabold text-petrol-950 dark:text-white truncate">
            {title}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 truncate tabular-nums">
            {subtitle}
          </p>
        </div>
      </div>
      <button
        type="button"
        onClick={onAction}
        className="min-h-[40px] shrink-0 rounded-full bg-petrol-950 px-5 text-xs font-bold text-white hover:bg-petrol-800 dark:bg-apricot-500 dark:text-petrol-950 transition-colors whitespace-nowrap cursor-pointer"
      >
        {actionLabel}
      </button>
    </div>
  );
}

/**
 * 6. Framed Soft-Aura Wallet Card (Ref Image 2)
 * Outer tray + inner porcelain card + soft mesh-gradient balance plate + 2 pill action buttons.
 */
export function WalletAuraCard({
  label,
  code,
  balance,
  deltaLabel,
  icons,
  primaryAction,
  secondaryAction,
}: {
  label: string;
  code: string;
  balance: string;
  deltaLabel: string;
  icons: React.ComponentType<{ className?: string }>[];
  primaryAction: { label: string; icon: React.ComponentType<{ className?: string }>; onClick: () => void };
  secondaryAction: { label: string; icon: React.ComponentType<{ className?: string }>; onClick: () => void };
}) {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    try {
      void navigator.clipboard?.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1400);
    } catch {
      // ignore clipboard errors
    }
  };

  const PrimaryIcon = primaryAction.icon;
  const SecondaryIcon = secondaryAction.icon;

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, ease: EASE_SMOOTH }}
      className="bento-tray rounded-[34px] p-2 min-w-0"
    >
      <div className="bento-surface rounded-[28px] p-2.5 space-y-2.5">
        <div className="bento-aura-plate rounded-[22px] p-5 flex flex-col justify-between gap-5">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="text-xs font-medium text-petrol-700/75 dark:text-slate-300">{label}</p>
              <p className="mt-0.5 font-mono text-xs sm:text-sm font-bold text-petrol-950 dark:text-white truncate">
                {code}
              </p>
            </div>
            <button
              type="button"
              onClick={handleCopy}
              aria-label="Copier l'identifiant"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/80 text-petrol-900 hover:bg-white dark:bg-white/10 dark:text-white transition-colors cursor-pointer"
            >
              {copied ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}
            </button>
          </div>

          <p className="font-display text-3xl sm:text-[40px] font-extrabold tracking-tight text-petrol-950 dark:text-white tabular-nums leading-none truncate">
            {balance}
          </p>

          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center -space-x-2 rtl:space-x-reverse">
              {icons.slice(0, 3).map((IconComp, idx) => (
                <span
                  key={idx}
                  className="flex h-8 w-8 items-center justify-center rounded-full bg-petrol-800/85 text-white ring-2 ring-white dark:bg-petrol-600 dark:ring-[#072c32]"
                >
                  <IconComp className="h-3.5 w-3.5" />
                </span>
              ))}
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-petrol-900 ring-2 ring-petrol-100 text-xs font-bold dark:bg-white/15 dark:text-white dark:ring-[#072c32]">
                +
              </span>
            </div>
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100/95 px-3 py-1 text-xs font-extrabold text-emerald-800 tabular-nums dark:bg-emerald-500/20 dark:text-emerald-200">
              {deltaLabel}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={primaryAction.onClick}
            className="bento-pill-row inline-flex min-h-[50px] items-center justify-center gap-2.5 rounded-full px-3 text-xs sm:text-sm font-bold text-petrol-950 dark:text-white cursor-pointer"
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white text-petrol-800 shadow-xs dark:bg-[#072c32] dark:text-apricot-300">
              <PrimaryIcon className="h-4 w-4" />
            </span>
            <span className="truncate">{primaryAction.label}</span>
          </button>
          <button
            type="button"
            onClick={secondaryAction.onClick}
            className="bento-pill-row inline-flex min-h-[50px] items-center justify-center gap-2.5 rounded-full px-3 text-xs sm:text-sm font-bold text-petrol-950 dark:text-white cursor-pointer"
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white text-petrol-800 shadow-xs dark:bg-[#072c32] dark:text-apricot-300">
              <SecondaryIcon className="h-4 w-4" />
            </span>
            <span className="truncate">{secondaryAction.label}</span>
          </button>
        </div>
      </div>
    </motion.div>
  );
}

/**
 * 7. Gradient Progress Ring + Allocation Mini Pills Card (Ref Image 3)
 */
export interface AllocationMiniItem {
  id: string;
  label: string;
  meta: string;
  percent: number;
  icon: React.ComponentType<{ className?: string }>;
  onClick?: () => void;
}

export function AllocationRingCard({
  label,
  value,
  subValue,
  trendLabel,
  ringPercent,
  ringValue,
  ringCaption,
  allocations,
}: {
  label: string;
  value: string;
  subValue: string;
  trendLabel: string;
  ringPercent: number;
  ringValue: string;
  ringCaption: string;
  allocations: AllocationMiniItem[];
}) {
  const gradId = useId();
  const radius = 44;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, ringPercent));
  const dashOffset = circumference - (clamped / 100) * circumference;

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, ease: EASE_SMOOTH }}
      className="bento-surface rounded-[32px] p-5 sm:p-6 flex flex-col justify-between gap-5 overflow-hidden relative min-w-0"
    >
      {/* Subtle bottom atmospheric glow matching Ref Image 3 */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-petrol-100/70 via-apricot-50/35 to-transparent dark:from-petrol-800/30 dark:via-transparent"
      />

      <div className="relative z-10 flex items-center justify-between gap-4">
        <div className="min-w-0 space-y-2">
          <p className="text-xs font-semibold text-slate-500 dark:text-slate-300">{label}</p>
          <p className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-petrol-950 dark:text-white tabular-nums leading-none truncate">
            {value}
          </p>
          <div className="flex flex-wrap items-center gap-2 pt-0.5">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400 tabular-nums">
              {subValue}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-0.5 text-xs font-bold text-petrol-900 shadow-xs ring-1 ring-petrol-900/6 dark:bg-white/10 dark:text-apricot-300 tabular-nums">
              <TrendingUp className="h-3 w-3 text-emerald-600 dark:text-emerald-300" />
              {trendLabel}
            </span>
          </div>
        </div>

        <div className="relative flex h-28 w-28 sm:h-32 sm:w-32 shrink-0 items-center justify-center">
          <svg viewBox="0 0 112 112" className="h-full w-full -rotate-90" aria-label={`${label}: ${ringValue}`}>
            <defs>
              <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#073e46" />
                <stop offset="52%" stopColor="#1398a3" />
                <stop offset="100%" stopColor="#f88324" />
              </linearGradient>
            </defs>
            <circle
              cx="56"
              cy="56"
              r={radius}
              fill="none"
              stroke="currentColor"
              strokeWidth="9"
              className="text-petrol-100 dark:text-white/10"
            />
            <motion.circle
              cx="56"
              cy="56"
              r={radius}
              fill="none"
              stroke={`url(#${gradId})`}
              strokeWidth="9"
              strokeLinecap="round"
              strokeDasharray={circumference}
              initial={{ strokeDashoffset: circumference }}
              animate={{ strokeDashoffset: dashOffset }}
              transition={{ duration: 0.75, ease: EASE_SMOOTH }}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-2">
            <span className="font-display text-base sm:text-lg font-extrabold text-petrol-950 dark:text-white tabular-nums leading-tight">
              {ringValue}
            </span>
            <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">
              {ringCaption}
            </span>
          </div>
        </div>
      </div>

      <div className="relative z-10 flex items-center gap-2.5 overflow-x-auto no-scrollbar pb-0.5">
        {allocations.map((alloc) => {
          const AllocIcon = alloc.icon;
          const r = 16;
          const c = 2 * Math.PI * r;
          const off = c - (Math.max(5, Math.min(100, alloc.percent)) / 100) * c;
          const Tag = alloc.onClick ? 'button' : 'div';
          return (
            <Tag
              key={alloc.id}
              {...(alloc.onClick ? { type: 'button' as const, onClick: alloc.onClick } : {})}
              className={`flex shrink-0 items-center gap-2.5 rounded-full bg-white/95 px-2.5 py-2 pe-4 shadow-xs ring-1 ring-petrol-900/6 dark:bg-[#072c32]/90 dark:ring-white/10 ${
                alloc.onClick ? 'hover:ring-apricot-400 cursor-pointer' : ''
              }`}
            >
              <span className="relative flex h-9 w-9 items-center justify-center shrink-0">
                <svg viewBox="0 0 40 40" className="h-full w-full -rotate-90" aria-hidden="true">
                  <circle cx="20" cy="20" r={r} fill="none" stroke="currentColor" strokeWidth="3" className="text-petrol-100 dark:text-white/10" />
                  <circle
                    cx="20"
                    cy="20"
                    r={r}
                    fill="none"
                    stroke="#f88324"
                    strokeWidth="3"
                    strokeLinecap="round"
                    strokeDasharray={c}
                    strokeDashoffset={off}
                  />
                </svg>
                <AllocIcon className="absolute h-3.5 w-3.5 text-petrol-900 dark:text-apricot-300" />
              </span>
              <span className="text-start">
                <span className="block text-xs font-bold text-petrol-950 dark:text-white leading-tight whitespace-nowrap">
                  {alloc.label}
                </span>
                <span className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 leading-tight tabular-nums whitespace-nowrap">
                  {alloc.meta}
                </span>
              </span>
            </Tag>
          );
        })}
      </div>
    </motion.div>
  );
}

/**
 * 8. Notched Dark Folder-Tab Card (Ref Image 4)
 * Dark petrol card with top-right concave tab cutout badge, 3-col specs, glowing apricot CTA.
 */
export function NotchedDarkOfferCard({
  categoryLabel,
  organization,
  title,
  logoIcon: LogoIcon,
  specs,
  description,
  footerValue,
  ctaLabel,
  onCta,
}: {
  categoryLabel: string;
  organization: string;
  title: string;
  logoIcon: React.ComponentType<{ className?: string }>;
  specs: { label: string; value: string }[];
  description: string;
  footerValue: string;
  ctaLabel: string;
  onCta: () => void;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, ease: EASE_SMOOTH }}
      className="relative pt-2 min-w-0 flex flex-col h-full"
    >
      {/* Top-right notched floating tab badge matching Ref Image 4 */}
      <div className="absolute end-0 top-0 z-10 inline-flex items-center gap-1.5 rounded-full bg-petrol-950 px-3.5 py-1.5 text-[11px] font-extrabold uppercase tracking-wider text-white shadow-md ring-4 ring-[#F7F3EB] dark:ring-[#062328]">
        <Crown className="h-3.5 w-3.5 text-apricot-400" />
        <span>{categoryLabel}</span>
      </div>

      <div className="bento-dark-card relative flex flex-1 flex-col justify-between overflow-hidden rounded-[30px] rounded-tr-[14px] p-5 sm:p-6">
        <div className="space-y-4">
          <div className="flex items-center gap-3 pe-24">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-apricot-400 to-apricot-600 text-petrol-950 shadow-md">
              <LogoIcon className="h-5 w-5" />
            </div>
            <div className="flex items-center gap-1.5 min-w-0">
              <span className="text-sm font-semibold text-white/90 truncate">{organization}</span>
              <BadgeCheck className="h-4 w-4 shrink-0 text-apricot-400" />
            </div>
          </div>

          <h3 className="font-display text-xl sm:text-2xl font-extrabold text-white leading-snug">
            {title}
          </h3>

          <div className="grid grid-cols-3 divide-x divide-white/15 rtl:divide-x-reverse pt-1">
            {specs.slice(0, 3).map((spec, idx) => (
              <div
                key={spec.label}
                className={idx === 0 ? 'pe-3' : idx === 2 ? 'ps-3' : 'px-3'}
              >
                <p className="text-[11px] text-white/55 truncate">{spec.label}</p>
                <p className="mt-0.5 text-xs sm:text-sm font-bold text-white truncate tabular-nums">
                  {spec.value}
                </p>
              </div>
            ))}
          </div>

          <p className="text-xs sm:text-sm leading-relaxed text-white/70 line-clamp-3">
            {description}
          </p>
        </div>

        <div className="mt-6 flex items-center justify-between gap-3 border-t border-white/10 pt-4">
          <p className="font-display text-lg sm:text-xl font-extrabold text-white tabular-nums truncate">
            {footerValue}
          </p>
          <button
            type="button"
            onClick={onCta}
            className="min-h-[44px] shrink-0 rounded-full bg-gradient-to-r from-apricot-300 via-apricot-400 to-apricot-500 px-5 text-xs sm:text-sm font-extrabold text-petrol-950 shadow-[0_0_24px_-4px_rgba(248, 131, 36,0.65)] hover:brightness-105 transition cursor-pointer whitespace-nowrap"
          >
            {ctaLabel}
          </button>
        </div>
      </div>
    </motion.div>
  );
}

/**
 * 9. Notched Accent Hero Progress Card (Ref Image 6 top-left)
 */
export function NotchedHeroProgressCard({
  avatarUrl,
  avatarFallback,
  ownerName,
  ownerRole,
  title,
  subtitle,
  progressLabel,
  percent,
  options,
  selectedValue,
  onSelectChange,
  onSubmit,
  cornerButtons,
}: {
  avatarUrl?: string;
  avatarFallback: string;
  ownerName: string;
  ownerRole: string;
  title: string;
  subtitle: string;
  progressLabel: string;
  percent: number;
  options: { value: string; label: string }[];
  selectedValue: string;
  onSelectChange: (value: string) => void;
  onSubmit: () => void;
  cornerButtons?: { icon: React.ComponentType<{ className?: string }>; label: string; onClick: () => void }[];
}) {
  const clamped = Math.max(0, Math.min(100, Math.round(percent)));

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, ease: EASE_SMOOTH }}
      className="relative min-w-0 flex flex-col h-full"
    >
      {cornerButtons && cornerButtons.length > 0 && (
        <div className="absolute end-0 top-0 z-10 flex items-center gap-1.5 rounded-bl-[24px] bg-[#F7F3EB] pb-2 ps-2 dark:bg-[#062328]">
          {cornerButtons.slice(0, 2).map((btn) => {
            const BtnIcon = btn.icon;
            return (
              <button
                key={btn.label}
                type="button"
                aria-label={btn.label}
                onClick={btn.onClick}
                className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-petrol-900 shadow-xs hover:bg-petrol-50 dark:bg-[#073e46] dark:text-slate-100 cursor-pointer"
              >
                <BtnIcon className="h-4 w-4" />
              </button>
            );
          })}
        </div>
      )}

      <div className="bento-accent-card flex flex-1 flex-col justify-between gap-5 rounded-[30px] p-5 sm:p-6">
        <div className="space-y-4">
          <div className="flex items-center gap-3 pe-24 min-w-0">
            <div className="h-11 w-11 shrink-0 overflow-hidden rounded-full bg-white ring-2 ring-white/80">
              {avatarUrl ? (
                <img
                  src={avatarUrl}
                  alt={ownerName}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              ) : (
                <span className="flex h-full w-full items-center justify-center font-display text-sm font-extrabold text-petrol-950">
                  {avatarFallback}
                </span>
              )}
            </div>
            <div className="min-w-0">
              <p className="text-sm font-extrabold text-petrol-950 truncate">{ownerName}</p>
              <p className="text-xs font-medium text-petrol-950/75 truncate">{ownerRole}</p>
            </div>
          </div>

          <div>
            <h3 className="font-display text-xl sm:text-2xl font-extrabold text-petrol-950 leading-tight">
              {title}
            </h3>
            <p className="mt-1 text-xs sm:text-sm font-medium text-petrol-950/80">{subtitle}</p>
          </div>

          <div className="space-y-1.5">
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/55">
              <motion.div
                initial={{ scaleX: 0 }}
                animate={{ scaleX: Math.max(0.05, clamped / 100) }}
                transition={{ duration: 0.6, ease: EASE_SMOOTH }}
                style={{ transformOrigin: 'left center' }}
                className="h-full w-full rounded-full bg-petrol-950"
              />
            </div>
            <div className="flex items-center justify-between text-xs font-bold text-petrol-950/85 tabular-nums">
              <span>{progressLabel}</span>
              <span>{clamped}%</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="relative flex-1 min-w-0">
            <select
              value={selectedValue}
              onChange={(e) => onSelectChange(e.target.value)}
              aria-label={progressLabel}
              className="min-h-[44px] w-full appearance-none rounded-full border border-petrol-950/20 bg-white/45 ps-4 pe-10 text-xs sm:text-sm font-bold text-petrol-950 outline-none focus:border-petrol-950 cursor-pointer"
            >
              {options.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute end-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-petrol-950" />
          </div>
          <button
            type="button"
            onClick={onSubmit}
            aria-label="Ouvrir"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-petrol-950 text-white hover:bg-petrol-800 transition-colors cursor-pointer"
          >
            <Send className="h-4 w-4" />
          </button>
        </div>
      </div>
    </motion.div>
  );
}

/**
 * 10. Roadmap / Gantt Horizontal Progress Card (Ref Image 6 bottom-left)
 */
export interface RoadmapLaneItem {
  id: string;
  label: string;
  percent: number;
  offsetPct: number;
  widthPct: number;
  tone: 'petrol' | 'soft' | 'apricot';
  avatars?: string[];
  onClick?: () => void;
}

export function RoadmapProgressCard({
  title,
  ctaLabel,
  onCta,
  items,
  axisLabels,
}: {
  title: string;
  ctaLabel: string;
  onCta: () => void;
  items: RoadmapLaneItem[];
  axisLabels: string[];
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, ease: EASE_SMOOTH }}
      className="bento-surface rounded-[30px] p-5 sm:p-6 flex flex-col justify-between gap-5 min-w-0"
    >
      <div className="flex items-center justify-between gap-3">
        <h3 className="font-display text-lg sm:text-xl font-extrabold text-petrol-950 dark:text-white leading-tight">
          {title}
        </h3>
        <button
          type="button"
          onClick={onCta}
          className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-full bg-petrol-950 px-4 text-xs font-bold text-white hover:bg-petrol-800 dark:bg-apricot-500 dark:text-petrol-950 transition-colors cursor-pointer whitespace-nowrap"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>{ctaLabel}</span>
        </button>
      </div>

      <div className="relative space-y-3.5 py-2">
        {/* Subtle vertical Today pin */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 start-[68%] flex flex-col items-center z-10"
        >
          <span className="h-2.5 w-2.5 rounded-full border-2 border-petrol-950 bg-white dark:border-apricot-400 dark:bg-[#073e46]" />
          <span className="w-px flex-1 bg-petrol-950/75 dark:bg-apricot-400/75" />
        </div>

        {items.map((item) => {
          const barClass =
            item.tone === 'apricot'
              ? 'bg-apricot-400 text-petrol-950'
              : item.tone === 'petrol'
              ? 'bg-petrol-700 text-white'
              : 'bg-petrol-100 text-petrol-950 dark:bg-white/12 dark:text-white';
          const Tag = item.onClick ? 'button' : 'div';
          return (
            <div key={item.id} className="relative h-10 w-full rounded-full bento-hatched overflow-hidden">
              <Tag
                {...(item.onClick ? { type: 'button' as const, onClick: item.onClick } : {})}
                style={{
                  insetInlineStart: `${Math.max(0, Math.min(55, item.offsetPct))}%`,
                  width: `${Math.max(36, Math.min(100 - item.offsetPct, item.widthPct))}%`,
                }}
                className={`absolute top-0 bottom-0 flex items-center justify-between gap-2 rounded-full px-3.5 text-xs font-bold shadow-xs transition-transform ${
                  item.onClick ? 'cursor-pointer hover:scale-[1.01]' : ''
                } ${barClass}`}
              >
                <span className="truncate">{item.label}</span>
                <span className="flex items-center gap-1.5 shrink-0">
                  <span className="font-mono text-[11px] tabular-nums opacity-85">
                    {item.percent}%
                  </span>
                  {item.avatars && item.avatars.length > 0 && (
                    <span className="hidden sm:flex items-center -space-x-1.5 rtl:space-x-reverse">
                      {item.avatars.slice(0, 2).map((url, idx) => (
                        <img
                          key={idx}
                          src={url}
                          alt=""
                          referrerPolicy="no-referrer"
                          className="h-6 w-6 rounded-full object-cover ring-2 ring-white bg-white"
                        />
                      ))}
                    </span>
                  )}
                </span>
              </Tag>
            </div>
          );
        })}

        <div className="grid grid-cols-5 pt-2 text-center text-[11px] font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
          {axisLabels.slice(0, 5).map((lbl, idx) => (
            <span
              key={lbl}
              className={idx === 3 ? 'font-extrabold text-petrol-950 dark:text-apricot-300' : ''}
            >
              {lbl}
            </span>
          ))}
        </div>
      </div>
    </motion.div>
  );
}

/**
 * 11. Dark Sparkline Efficiency Card (Ref Image 6 bottom-center)
 */
export function EfficiencySparklineCard({
  title,
  subtitle,
  peakLabel,
  points,
}: {
  title: string;
  subtitle: string;
  peakLabel: string;
  points: number[];
}) {
  const safePts = points.length >= 2 ? points : [20, 45, 38, 72, 60];
  const max = Math.max(...safePts, 1);
  const min = Math.min(...safePts, 0);
  const span = Math.max(1, max - min);
  const width = 220;
  const height = 100;
  const coords = safePts.map((val, idx) => {
    const x = (idx / (safePts.length - 1)) * width;
    const y = height - 16 - ((val - min) / span) * (height - 38);
    return { x, y };
  });

  const linePath = coords
    .map((pt, idx) => {
      if (idx === 0) return `M ${pt.x} ${pt.y}`;
      const prev = coords[idx - 1];
      const cx = (prev.x + pt.x) / 2;
      return `C ${cx} ${prev.y}, ${cx} ${pt.y}, ${pt.x} ${pt.y}`;
    })
    .join(' ');
  const areaPath = `${linePath} L ${width} ${height} L 0 ${height} Z`;
  const peakIdx = safePts.reduce(
    (best, val, idx) => (val >= safePts[best] ? idx : best),
    0
  );
  const peakCoord = coords[peakIdx];
  const gradId = useId();

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, ease: EASE_SMOOTH }}
      className="bento-dark-card rounded-[30px] p-5 flex flex-col justify-between gap-4 overflow-hidden min-w-0"
    >
      <div>
        <h3 className="font-display text-base font-extrabold text-white">{title}</h3>
        <p className="text-xs text-white/60 mt-0.5">{subtitle}</p>
      </div>

      <div className="relative w-full">
        <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-28 overflow-visible" aria-label={`${title} ${peakLabel}`}>
          <defs>
            <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#f88324" stopOpacity="0.38" />
              <stop offset="100%" stopColor="#f88324" stopOpacity="0" />
            </linearGradient>
          </defs>
          <path d={areaPath} fill={`url(#${gradId})`} />
          <path d={linePath} fill="none" stroke="#f88324" strokeWidth="2.8" strokeLinecap="round" />
          <circle cx={peakCoord.x} cy={peakCoord.y} r="5" fill="#062328" stroke="#e6d5b7" strokeWidth="2.5" />
        </svg>
        <span
          style={{
            left: `${Math.max(14, Math.min(86, (peakCoord.x / width) * 100))}%`,
            top: `${Math.max(0, (peakCoord.y / height) * 100 - 28)}%`,
          }}
          className="absolute -translate-x-1/2 rounded-full bg-white px-2.5 py-0.5 text-[11px] font-extrabold text-petrol-950 shadow-md tabular-nums whitespace-nowrap"
        >
          {peakLabel}
        </span>
      </div>
    </motion.div>
  );
}

/**
 * 12. Compact Date Pill Badge & Muted Stat Tile (Ref Image 6 bottom-right)
 */
export function DatePillBadge({
  dayNumber,
  weekday,
  monthLabel,
}: {
  dayNumber: number;
  weekday: string;
  monthLabel: string;
}) {
  return (
    <div className="bento-surface inline-flex items-center gap-3 rounded-full p-1.5 pe-5 shrink-0">
      <span className="flex h-11 w-11 items-center justify-center rounded-full bg-petrol-950 font-display text-base font-extrabold text-white tabular-nums dark:bg-apricot-500 dark:text-petrol-950">
        {dayNumber}
      </span>
      <div className="leading-tight">
        <p className="text-xs font-extrabold text-petrol-950 dark:text-white capitalize">
          {weekday},
        </p>
        <p className="text-xs font-medium text-slate-500 dark:text-slate-400 capitalize">
          {monthLabel}
        </p>
      </div>
    </div>
  );
}

export function SoftMetricTile({
  label,
  value,
  unit,
  icon: Icon,
}: {
  label: string;
  value: string;
  unit?: string;
  icon: React.ComponentType<{ className?: string }>;
}) {
  return (
    <div className="rounded-[28px] bg-petrol-800/12 p-5 flex flex-col justify-between gap-4 dark:bg-white/8 min-w-0">
      <div className="flex items-center gap-3 min-w-0">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white text-petrol-900 shadow-xs dark:bg-[#072c32] dark:text-apricot-300">
          <Icon className="h-4 w-4" />
        </span>
        <p className="text-xs font-semibold leading-snug text-petrol-900/80 dark:text-slate-200 line-clamp-2">
          {label}
        </p>
      </div>
      <p className="font-display text-3xl sm:text-4xl font-light tracking-tight text-petrol-950 dark:text-white tabular-nums leading-none truncate">
        {value}
        {unit && <span className="ms-1 text-lg font-medium opacity-70">{unit}</span>}
      </p>
    </div>
  );
}
