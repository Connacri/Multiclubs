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
 * Deep petrol teal (#14404E) container, warm amber pill CTA (#F5AA46),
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
      className="card-petrol relative w-full min-w-0 overflow-hidden rounded-[28px] p-5 sm:p-6"
    >
      {/* Subtle circular architectural motif echoing the reference */}
      <div className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full border-[18px] border-white/[0.04]" />
      <div className="pointer-events-none absolute -left-8 -bottom-12 h-32 w-32 rounded-full bg-apricot-500/10 blur-2xl" />

      <div className="relative z-10 flex items-center justify-between gap-4">
        <div className="min-w-0 flex-1 space-y-3">
          <div>
            <h2 className="font-display text-lg sm:text-xl font-bold leading-snug text-white">
              {title}
            </h2>
            {subtitle && (
              <p className="mt-1 text-xs sm:text-sm text-white/75 line-clamp-2">
                {subtitle}
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={onCta}
            className="btn-amber inline-flex min-h-[42px] items-center gap-2 rounded-full bg-apricot-500 px-5 text-xs sm:text-sm font-bold text-petrol-950 hover:bg-apricot-400 shadow-lg shadow-apricot-500/20 cursor-pointer"
          >
            <span>{ctaLabel}</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Animated Amber Circular Ring */}
        <div className="relative flex h-24 w-24 sm:h-28 sm:w-28 shrink-0 items-center justify-center">
          <svg
            viewBox="0 0 96 96"
            className="h-full w-full -rotate-90"
            aria-label={`${clamped}% accompli`}
          >
            <circle
              cx="48"
              cy="48"
              r={radius}
              fill="none"
              stroke="rgba(255,255,255,0.18)"
              strokeWidth="8"
            />
            <motion.circle
              cx="48"
              cy="48"
              r={radius}
              fill="none"
              stroke="#F5AA46"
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
              <span className="mt-0.5 text-[11px] font-medium uppercase tracking-wide text-white/70">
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
 * 2x2 editorial bento grid matching the user's reference mockup (left screen):
 * crisp white card, soft peach (#FFF0DF) illustrated cards, and petrol teal "Voir plus" tile.
 */
export function BentoScheduleWidget({ heading, items }: BentoScheduleWidgetProps) {
  return (
    <div className="space-y-3 min-w-0">
      <h3 className="font-display text-lg font-bold text-petrol-900 dark:text-slate-100">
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
            className={`relative flex flex-col justify-between overflow-hidden rounded-[24px] p-4 text-left transition-all cursor-pointer min-w-0 ${
              item.tone === 'petrol'
                ? 'card-petrol min-h-[124px] items-center justify-center text-center'
                : item.tone === 'peach'
                ? 'card-peach min-h-[172px]'
                : 'card-porcelain min-h-[124px] hover:border-apricot-400'
            }`}
          >
            <div className="relative z-10 min-w-0 w-full">
              <p
                className={`font-display text-sm sm:text-[15px] font-bold leading-snug ${
                  item.tone === 'petrol' ? 'text-white' : 'text-petrol-900 dark:text-slate-100'
                }`}
              >
                {item.title}
              </p>
              <p
                className={`mt-1 text-xs font-medium tabular-nums ${
                  item.tone === 'petrol'
                    ? 'text-apricot-400'
                    : 'text-petrol-700/75 dark:text-slate-300'
                }`}
              >
                {item.meta}
              </p>
            </div>

            {item.imageUrl && item.tone !== 'petrol' && (
              <div className="mt-3 flex justify-end w-full">
                <img
referrerPolicy="no-referrer"                   src={item.imageUrl}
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
