import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Plus } from 'lucide-react';

export interface MobileDockItem {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badgeCount?: number;
}

interface MobileDockProps {
  items: MobileDockItem[];
  activeId: string;
  onSelect: (id: string) => void;
  ariaLabel: string;
  onCenterAction?: () => void;
  centerActionLabel?: string;
}

/**
 * Animated floating mobile bottom navigation dock:
 * - Frosted glass pill container with subtle specular top edge and petrol shadow
 * - Spring-animated morphing active pill + bouncing active icon + crisp micro label
 * - Raised warm amber center (+) button with ambient halo and tactile press rotation
 * - Strictly constrained to viewport width with >= 44px touch targets & safe-area inset
 */
export function MobileDock({
  items,
  activeId,
  onSelect,
  ariaLabel,
  onCenterAction,
  centerActionLabel = 'Action rapide',
}: MobileDockProps) {
  const [pulseKey, setPulseKey] = useState(0);
  const half = Math.ceil(items.length / 2);
  const leftItems = onCenterAction ? items.slice(0, half) : items;
  const rightItems = onCenterAction ? items.slice(half) : [];

  const renderBtn = (item: MobileDockItem) => {
    const Icon = item.icon;
    const active = activeId === item.id;
    return (
      <motion.button
        key={item.id}
        type="button"
        whileTap={{ scale: 0.86 }}
        onClick={() => onSelect(item.id)}
        aria-label={item.label}
        aria-current={active ? 'page' : undefined}
        title={item.label}
        className={`relative flex min-h-[52px] min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-full px-0 transition-colors cursor-pointer select-none ${
          active
            ? 'text-petrol-900 dark:text-apricot-300'
            : 'text-slate-600 hover:text-petrol-900 dark:text-slate-300 dark:hover:text-white'
        }`}
      >
        {active && (
          <motion.span
            layoutId={`dock-pill-${ariaLabel}`}
            transition={{ type: 'spring', stiffness: 460, damping: 34 }}
            className="absolute inset-x-1 inset-y-1 rounded-full bg-petrol-800/8 dark:bg-apricot-500/18"
          />
        )}

        <motion.span
          animate={
            active
              ? { y: -1.5, scale: 1.12 }
              : { y: 0, scale: 1 }
          }
          transition={{ type: 'spring', stiffness: 520, damping: 24 }}
          className="relative z-10 flex items-center justify-center"
        >
          <Icon className={`h-[20px] w-[20px] shrink-0 ${active ? 'stroke-[2.3]' : 'stroke-[1.9]'}`} />
          {item.badgeCount && item.badgeCount > 0 ? (
            <motion.span
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: 'spring', stiffness: 500, damping: 22 }}
              className="absolute -right-2 -top-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-apricot-500 px-1 text-[11px] font-extrabold text-petrol-950 ring-2 ring-white dark:ring-[#0E252E] tabular-nums"
            >
              {item.badgeCount > 9 ? '9+' : item.badgeCount}
            </motion.span>
          ) : null}
        </motion.span>

        <span
          className={`relative z-10 text-[11px] leading-none tracking-tight whitespace-nowrap max-w-[clamp(2.25rem,15vw,4.5rem)] truncate transition-opacity ${
            active ? 'font-bold opacity-100' : 'font-semibold opacity-90'
          }`}
        >
          {item.label}
        </span>

        {active && (
          <motion.span
            layoutId={`dock-dot-${ariaLabel}`}
            transition={{ type: 'spring', stiffness: 480, damping: 30 }}
            className="relative z-10 mt-0.5 h-1 w-3.5 rounded-full bg-apricot-500"
          />
        )}
      </motion.button>
    );
  };

  return (
    <nav
      aria-label={ariaLabel}
      className="md:hidden fixed inset-x-0 bottom-0 z-40 px-[max(0.5rem,env(safe-area-inset-left))] pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] pointer-events-none"
    >
      <motion.div
        initial={{ y: 28, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 360, damping: 30 }}
        className="pointer-events-auto relative mx-auto flex w-full min-w-0 max-w-md items-center justify-between gap-0 rounded-[24px] border border-white/70 bg-white/90 px-1.5 py-1.5 shadow-[0_18px_42px_-12px_rgba(11,36,44,0.34),0_2px_10px_-2px_rgba(11,36,44,0.08)] backdrop-blur-xl dark:border-white/12 dark:bg-[#0D232B]/92 dark:shadow-[0_18px_44px_-10px_rgba(0,0,0,0.6)]"
      >
        {leftItems.map(renderBtn)}

        {onCenterAction && (
          <div className="relative mx-0.5 -mt-5 flex shrink-0 items-center justify-center">
            {/* Ambient subtle halo ring */}
            <motion.span
              key={pulseKey}
              initial={{ scale: 0.9, opacity: 0.45 }}
              animate={{ scale: 1.38, opacity: 0 }}
              transition={{ duration: 0.9, ease: 'easeOut' }}
              className="pointer-events-none absolute inset-0 rounded-full bg-apricot-500/45"
            />
            <motion.button
              type="button"
              whileHover={{ scale: 1.06 }}
              whileTap={{ scale: 0.88, rotate: 90 }}
              transition={{ type: 'spring', stiffness: 460, damping: 22 }}
              onClick={() => {
                setPulseKey((k) => k + 1);
                onCenterAction();
              }}
              aria-label={centerActionLabel}
              title={centerActionLabel}
              className="relative flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br from-[#F7B762] via-[#F5AA46] to-[#E29129] text-white shadow-[0_12px_26px_-6px_rgba(245,170,70,0.75)] ring-[4px] ring-white/95 dark:ring-[#0D232B] cursor-pointer"
            >
              <Plus className="h-6 w-6 stroke-[2.7] drop-shadow-sm" />
            </motion.button>
          </div>
        )}

        {rightItems.map(renderBtn)}
      </motion.div>
    </nav>
  );
}
