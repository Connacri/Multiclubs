import React from 'react';
import { motion } from 'framer-motion';
import { MessageSquareQuote, PieChart, Target } from 'lucide-react';
import { THEME_ASSETS } from '../../data/themeAssets';
import { EASE_SMOOTH } from './UiPrimitives';

interface TactileGoalCardProps {
  kicker: string;
  bigPrimary: string;
  bigUnit: string;
  spentLabel: string;
  spentValue: string;
  leftLabel: string;
  leftValue: string;
  goalLabel: string;
  goalValue: string;
  quotaLabel: string;
  quotaValue: string;
  feedbackText: string;
  progressRatio: number; // 0 to 1
  rewardTitle?: string;
  rewardText?: string;
}

export function TactileGoalCard({
  kicker,
  bigPrimary,
  bigUnit,
  spentLabel,
  spentValue,
  leftLabel,
  leftValue,
  goalLabel,
  goalValue,
  quotaLabel,
  quotaValue,
  feedbackText,
  progressRatio,
  rewardTitle,
  rewardText,
}: TactileGoalCardProps) {
  const totalTicks = 32;
  const clamped = Math.max(0, Math.min(1, progressRatio));
  const filledCount = Math.round(clamped * totalTicks);

  return (
    <div className="space-y-4">
      {/* Main tactile peach card harmonized with petrol & amber theme */}
      <div className="card-peach rounded-3xl p-5 sm:p-6 shadow-xs">
        <p className="text-center text-[11px] font-bold tracking-[0.14em] uppercase text-apricot-600">
          {kicker}
        </p>

        <div className="mt-3 flex items-baseline justify-center gap-2">
          <span className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-slate-800 dark:text-slate-100 tabular-nums">
            {bigPrimary}
          </span>
          <span className="text-sm font-medium text-slate-500 dark:text-slate-400">
            {bigUnit}
          </span>
        </div>

        {/* Segmented vertical tick progress bar */}
        <div
          className="mt-5 flex items-center justify-between gap-1"
          role="progressbar"
          aria-valuenow={Math.round(clamped * 100)}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          {Array.from({ length: totalTicks }).map((_, i) => {
            const active = i < filledCount;
            return (
              <motion.span
                key={i}
                initial={{ scaleY: 0.3, opacity: 0.4 }}
                animate={{ scaleY: 1, opacity: 1 }}
                transition={{
                  duration: 0.28,
                  delay: Math.min(i * 0.012, 0.35),
                  ease: EASE_SMOOTH,
                }}
                className={`h-6 flex-1 rounded-xs origin-bottom transition-colors ${
                  active
                    ? 'bg-petrol-800 dark:bg-apricot-500'
                    : 'bg-petrol-900/15 dark:bg-white/15'
                }`}
              />
            );
          })}
        </div>

        <div className="mt-2.5 flex items-center justify-between text-xs">
          <div>
            <p className="uppercase tracking-wider text-[11px] text-slate-600 dark:text-slate-300 font-semibold">
              {spentLabel}
            </p>
            <p className="font-mono font-bold tabular-nums text-slate-800 dark:text-slate-100 mt-0.5">
              {spentValue}
            </p>
          </div>
          <div className="text-right">
            <p className="uppercase tracking-wider text-[11px] text-slate-600 dark:text-slate-300 font-semibold">
              {leftLabel}
            </p>
            <p className="font-mono font-bold tabular-nums text-slate-800 dark:text-slate-100 mt-0.5">
              {leftValue}
            </p>
          </div>
        </div>

        {/* Hairline 2-cell breakdown */}
        <div className="mt-5 grid grid-cols-2 border-t border-stone-300/60 dark:border-slate-800 pt-4 gap-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/80 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
              <Target className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <p className="text-[11px] uppercase tracking-wider text-slate-600 dark:text-slate-300 font-semibold">
                {goalLabel}
              </p>
              <p className="text-sm font-bold text-slate-800 dark:text-slate-100 truncate">
                {goalValue}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 pl-3 border-l border-stone-300/60 dark:border-slate-800">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/80 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
              <PieChart className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <p className="text-[11px] uppercase tracking-wider text-slate-600 dark:text-slate-300 font-semibold">
                {quotaLabel}
              </p>
              <p className="text-sm font-bold text-slate-800 dark:text-slate-100 truncate">
                {quotaValue}
              </p>
            </div>
          </div>
        </div>

        {/* Feedback row */}
        <div className="mt-4 pt-3.5 border-t border-stone-300/60 dark:border-slate-800 flex items-center gap-2.5">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/80 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
            <MessageSquareQuote className="h-4 w-4" />
          </span>
          <p className="text-xs font-medium text-slate-700 dark:text-slate-300 leading-snug">
            {feedbackText}
          </p>
        </div>
      </div>

      {/* Deep petrol reward card featuring new Kibo 3D fennec figurine */}
      {rewardTitle && (
        <div className="card-petrol rounded-3xl p-5 text-white shadow-sm flex items-center justify-between gap-4 overflow-hidden">
          <div className="min-w-0">
            <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-apricot-400">
              Récompense du jour
            </p>
            <h3 className="mt-1 font-display text-lg font-bold leading-tight">
              {rewardTitle}
            </h3>
            {rewardText && (
              <p className="mt-1.5 text-xs text-white/80 leading-relaxed">
                {rewardText}
              </p>
            )}
          </div>
          <img
referrerPolicy="no-referrer"             src={THEME_ASSETS.companionKibo}
            alt="Kibo 3D"
            className="h-18 w-18 rounded-2xl object-cover ring-2 ring-apricot-500/60 shrink-0 shadow-md"
          />
        </div>
      )}
    </div>
  );
}
