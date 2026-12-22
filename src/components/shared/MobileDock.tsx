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
 * Floating pill mobile bottom dock inspired by Reference Image 5 (Iconly Shopping Nav):
 * - Sleek frosted white/dark glass pill container where the active tab expands into a soft capsule
 *   with icon + crisp label, and inactive tabs stay minimal icons.
 * - Paired with a detached circular floating action button (matching the detached cart circle)
 *   carrying PulseClub's warm Apricot accent.
 * - Preserves >= 44px touch targets, safe-area inset, and full RTL support.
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
  const totalBadges = items.reduce((sum, it) => sum + (it.badgeCount || 0), 0);

  return (
    <nav
      aria-label={ariaLabel}
      className="md:hidden fixed inset-x-0 bottom-0 z-40 px-[max(0.75rem,env(safe-area-inset-left))] pt-2 pb-[max(0.65rem,env(safe-area-inset-bottom))] pointer-events-none"
    >
      <motion.div
        initial={{ y: 28, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 380, damping: 32 }}
        className="pointer-events-auto mx-auto flex w-full max-w-md items-center justify-center gap-2.5 min-w-0"
      >
        {/* Main Floating Glass Pill Dock */}
        <div className="bento-dock-glass flex min-w-0 flex-1 items-center justify-between gap-1 rounded-full p-1.5">
          {items.map((item) => {
            const Icon = item.icon;
            const active = activeId === item.id;
            return (
              <motion.button
                key={item.id}
                type="button"
                layout
                whileTap={{ scale: 0.9 }}
                transition={{ type: 'spring', stiffness: 460, damping: 32 }}
                onClick={() => onSelect(item.id)}
                aria-label={item.label}
                aria-current={active ? 'page' : undefined}
                title={item.label}
                className={`relative flex min-h-[46px] items-center justify-center gap-2 rounded-full transition-colors cursor-pointer select-none ${
                  active
                    ? 'px-4 bg-petrol-100/95 text-petrol-950 dark:bg-white/14 dark:text-white shrink-0'
                    : 'flex-1 min-w-[44px] px-2 text-petrol-600/70 hover:text-petrol-950 dark:text-slate-400 dark:hover:text-white'
                }`}
              >
                <span className="relative flex items-center justify-center shrink-0">
                  <Icon
                    className={`h-[20px] w-[20px] shrink-0 ${
                      active ? 'stroke-[2.3]' : 'stroke-[1.85]'
                    }`}
                  />
                  {item.badgeCount && item.badgeCount > 0 ? (
                    <span className="absolute -right-2 -top-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-extrabold text-white ring-2 ring-white dark:ring-[#0D232B] tabular-nums">
                      {item.badgeCount > 9 ? '9+' : item.badgeCount}
                    </span>
                  ) : null}
                </span>

                {active && (
                  <span className="text-xs font-extrabold whitespace-nowrap max-w-[92px] truncate">
                    {item.label}
                  </span>
                )}
              </motion.button>
            );
          })}
        </div>

        {/* Detached Circular Floating Action Button (Ref Image 5 right circle) */}
        {onCenterAction && (
          <div className="relative flex shrink-0 items-center justify-center">
            <motion.span
              key={pulseKey}
              initial={{ scale: 0.9, opacity: 0.45 }}
              animate={{ scale: 1.4, opacity: 0 }}
              transition={{ duration: 0.85, ease: 'easeOut' }}
              className="pointer-events-none absolute inset-0 rounded-full bg-apricot-500/45"
            />
            <motion.button
              type="button"
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.88, rotate: 90 }}
              transition={{ type: 'spring', stiffness: 460, damping: 24 }}
              onClick={() => {
                setPulseKey((k) => k + 1);
                onCenterAction();
              }}
              aria-label={centerActionLabel}
              title={centerActionLabel}
              className="bento-dock-glass relative flex h-[58px] w-[58px] items-center justify-center rounded-full text-petrol-950 dark:text-white cursor-pointer"
            >
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-gradient-to-br from-[#F7B762] to-[#DD8B28] text-petrol-950 shadow-sm">
                <Plus className="h-5 w-5 stroke-[2.6]" />
              </span>
              {totalBadges > 0 && (
                <span className="absolute right-0.5 top-0.5 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-petrol-950 px-1 text-[10px] font-extrabold text-white ring-2 ring-white dark:bg-apricot-500 dark:text-petrol-950 dark:ring-[#0D232B] tabular-nums">
                  {totalBadges > 9 ? '9+' : totalBadges}
                </span>
              )}
            </motion.button>
          </div>
        )}
      </motion.div>
    </nav>
  );
}
