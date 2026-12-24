import React from 'react';
import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { EASE_SMOOTH } from './UiPrimitives';

interface PetrolProgressHeroCardProps {
  title: string;
  subtitle?: string;
  percent: number;
  ctaLabel: string;
  onCta: () => void;
  rightBadgeLabel?: string;
}

/**
 * Signature hero card from the user's attached reference mockup (left screen):
 * Deep petrol teal (#073E46) container, warm amber pill CTA (#F88324),
 * and smooth animated circular amber SVG progress ring.
 */
export function PetrolProgressHeroCard({
  title,
  subtitle,
  percent,
  ctaLabel,
  onCta,
  rightBadgeLabel,
}: PetrolProgressHeroCardProps) {
  const clamped = Math.max(0, Math.min(100, Math.round(percent)));
  const radius = 38;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (clamped / 100) * circumference;

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, ease: EASE_SMOOTH }}
      className="bento-dark-card relative w-full min-w-0 overflow-hidden rounded-[30px] p-5 sm:p-6"
    >
      <div className="pointer-events-none absolute -end-10 -top-10 h-40 w-40 rounded-full border-[18px] border-white/[0.04]" />
      <div className="pointer-events-none absolute -start-8 -bottom-12 h-32 w-32 rounded-full bg-apricot-500/12 blur-2xl" />

      <div className="relative z-10 flex items-center justify-between gap-4">
        <div className="min-w-0 flex-1 space-y-3">
          <div>
            <h2 className="font-display text-lg sm:text-xl font-extrabold leading-snug text-white">
              {title}
            </h2>
            {subtitle && (
              <p className="mt-1 text-xs sm:text-sm text-white/70 line-clamp-2">
                {subtitle}
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={onCta}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-full bg-gradient-to-r from-apricot-300 via-apricot-400 to-apricot-500 px-5 text-xs sm:text-sm font-extrabold text-petrol-950 shadow-[0_0_24px_-6px_rgba(248, 131, 36,0.65)] hover:brightness-105 transition cursor-pointer"
          >
            <span>{ctaLabel}</span>
            <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" />
          </button>
        </div>

        {/* Animated Gradient Ring */}
        <div className="relative flex h-24 w-24 sm:h-28 sm:w-28 shrink-0 items-center justify-center">
          <svg
            viewBox="0 0 96 96"
            className="h-full w-full -rotate-90"
            aria-label={`${clamped}% accompli`}
          >
            <defs>
              <linearGradient id="petrolHeroRing" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#6a757d" />
                <stop offset="55%" stopColor="#f88324" />
                <stop offset="100%" stopColor="#e6d5b7" />
              </linearGradient>
            </defs>
            <circle
              cx="48"
              cy="48"
              r={radius}
              fill="none"
              stroke="rgba(255,255,255,0.14)"
              strokeWidth="8"
            />
            <motion.circle
              cx="48"
              cy="48"
              r={radius}
              fill="none"
              stroke="url(#petrolHeroRing)"
              strokeWidth="8"
              strokeLinecap="round"
              strokeDasharray={circumference}
              initial={{ strokeDashoffset: circumference }}
              animate={{ strokeDashoffset: dashOffset }}
              transition={{ duration: 0.85, ease: EASE_SMOOTH }}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
            <span className="font-display text-lg sm:text-xl font-extrabold tabular-nums text-white leading-none">
              {clamped}%
            </span>
            {rightBadgeLabel && (
              <span className="mt-0.5 text-[10px] font-semibold uppercase tracking-wide text-white/65">
                {rightBadgeLabel}
              </span>
            )}
          </div>
        </div>
      </div>
    </motion.div>
  );
}

export interface BentoCardItem {
  id: string;
  title: string;
  meta: string;
  tone: 'white' | 'peach' | 'petrol';
  imageUrl?: string;
  onClick: () => void;
}

interface BentoScheduleWidgetProps {
  heading: string;
  items: BentoCardItem[];
}

/**
 * 2x2 editorial bento grid harmonized with Reference Image 1 scene tiles & PulseClub palette.
 */
export function BentoScheduleWidget({ heading, items }: BentoScheduleWidgetProps) {
  return (
    <div className="space-y-3 min-w-0">
      <h3 className="font-display text-lg font-extrabold text-petrol-950 dark:text-slate-100">
        {heading}
      </h3>
      <div className="grid grid-cols-2 gap-3 sm:gap-4 min-w-0">
        {items.map((item, idx) => (
          <motion.button
            key={item.id}
            type="button"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25, delay: idx * 0.04, ease: EASE_SMOOTH }}
            whileHover={{ y: -2 }}
            whileTap={{ scale: 0.98 }}
            onClick={item.onClick}
            className={`relative flex flex-col justify-between overflow-hidden rounded-[28px] p-4 sm:p-5 text-start transition-all cursor-pointer min-w-0 ${
              item.tone === 'petrol'
                ? 'bento-dark-card min-h-[140px]'
                : item.tone === 'peach'
                ? 'card-peach min-h-[172px]'
                : 'bento-surface min-h-[140px] hover:border-apricot-400'
            }`}
          >
            <div className="relative z-10 flex items-start justify-between gap-2 w-full">
              <div className="min-w-0">
                <p
                  className={`font-display text-sm sm:text-[15px] font-extrabold leading-snug ${
                    item.tone === 'petrol' ? 'text-white' : 'text-petrol-950 dark:text-slate-100'
                  }`}
                >
                  {item.title}
                </p>
                <p
                  className={`mt-1 text-xs font-medium tabular-nums ${
                    item.tone === 'petrol'
                      ? 'text-apricot-300'
                      : 'text-petrol-700/75 dark:text-slate-300'
                  }`}
                >
                  {item.meta}
                </p>
              </div>
              <span
                aria-hidden="true"
                className={`flex items-center gap-1 pt-1 shrink-0 ${
                  item.tone === 'petrol' ? 'text-apricot-300' : 'text-petrol-900/50 dark:text-slate-400'
                }`}
              >
                <span className="h-1.5 w-1.5 rounded-full bg-current" />
                <span className="h-1.5 w-1.5 rounded-full bg-current opacity-40" />
              </span>
            </div>

            {item.imageUrl && item.tone !== 'petrol' && (
              <div className="mt-3 flex justify-end w-full">
                <img
                  referrerPolicy="no-referrer"
                  src={item.imageUrl}
                  alt={item.title}
                  className="h-24 w-24 sm:h-28 sm:w-28 rounded-2xl object-cover shadow-xs"
                />
              </div>
            )}
          </motion.button>
        ))}
      </div>
    </div>
  );
}
