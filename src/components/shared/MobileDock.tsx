import React from 'react';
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
 * Floating mobile bottom navigation bar inspired by the user's attached reference image:
 * crisp white pill dock with a raised circular warm amber (+) action button in the center!
 * Strictly constrained to viewport width (max-w-[calc(100vw-24px)]) with >= 44px touch targets.
 */
export function MobileDock({
  items,
  activeId,
  onSelect,
  ariaLabel,
  onCenterAction,
  centerActionLabel = 'Action rapide',
}: MobileDockProps) {
  const half = Math.ceil(items.length / 2);
  const leftItems = onCenterAction ? items.slice(0, half) : items;
  const rightItems = onCenterAction ? items.slice(half) : [];

  const renderBtn = (item: MobileDockItem) => {
    const Icon = item.icon;
    const active = activeId === item.id;
    return (
      <button
        key={item.id}
        type="button"
        onClick={() => onSelect(item.id)}
        aria-label={item.label}
        aria-current={active ? 'page' : undefined}
        title={item.label}
        className={`relative flex min-h-[46px] min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-2xl px-1 transition-colors cursor-pointer ${
          active
            ? 'text-petrol-800 dark:text-apricot-400'
            : 'text-slate-400 hover:text-petrol-800 dark:text-slate-500 dark:hover:text-slate-200'
        }`}
      >
        <span className="relative flex items-center justify-center">
          <Icon className="h-5 w-5 shrink-0" />
          {item.badgeCount && item.badgeCount > 0 ? (
            <span className="absolute -right-1.5 -top-1 h-2.5 w-2.5 rounded-full bg-apricot-500 ring-2 ring-white dark:ring-petrol-900" />
          ) : null}
        </span>
        {active ? (
          <motion.span
            layoutId={`dock-dot-${ariaLabel}`}
            transition={{ type: 'spring', stiffness: 450, damping: 32 }}
            className="h-1.5 w-1.5 rounded-full bg-petrol-800 dark:bg-apricot-400"
          />
        ) : (
          <span className="h-1.5 w-1.5" />
        )}
      </button>
    );
  };

  return (
    <nav
      aria-label={ariaLabel}
      className="md:hidden fixed bottom-2.5 left-3 right-3 z-40 pb-safe pointer-events-none"
    >
      <div className="pointer-events-auto mx-auto flex max-w-md items-center justify-between gap-1 rounded-full border border-petrol-900/8 bg-white/95 px-2.5 py-1.5 shadow-[0_14px_34px_-12px_rgba(20,64,78,0.28)] backdrop-blur-md dark:border-white/10 dark:bg-petrol-900/95">
        {leftItems.map(renderBtn)}

        {onCenterAction && (
          <button
            type="button"
            onClick={onCenterAction}
            aria-label={centerActionLabel}
            title={centerActionLabel}
            className="btn-amber relative -mt-5 mx-1 flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-apricot-500 text-white shadow-[0_10px_24px_-6px_rgba(245,170,70,0.65)] ring-4 ring-white dark:ring-petrol-900 hover:bg-apricot-400 cursor-pointer"
          >
            <Plus className="h-6 w-6 stroke-[2.5]" />
          </button>
        )}

        {rightItems.map(renderBtn)}
      </div>
    </nav>
  );
}
