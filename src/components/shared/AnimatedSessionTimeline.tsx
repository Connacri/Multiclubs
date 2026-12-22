import React from 'react';
import { motion } from 'framer-motion';
import {
  Activity,
  AlertTriangle,
  Dumbbell,
  Flame,
  Plus,
  Swords,
  Trophy,
  Users,
  Waves,
  Wind,
} from 'lucide-react';
import type {
  Club,
  Discipline,
  Member,
  ScheduleEvent,
} from '../../types/pulseclub';
import { findMemberEventConflicts, formatCurrency } from '../../utils/logic';
import { getDisciplineColor } from '../../utils/disciplineColors';
import { EASE_SMOOTH } from './UiPrimitives';

function getDisciplineStyle(discipline: Discipline) {
  switch (discipline) {
    case 'Natation':
      return { icon: Waves, bg: 'bg-petrol-100 text-petrol-800 dark:bg-petrol-800/60 dark:text-petrol-100' };
    case 'CrossFit':
      return { icon: Flame, bg: 'bg-apricot-200/70 text-petrol-900 dark:bg-apricot-500/20 dark:text-apricot-400' };
    case 'Musculation':
      return { icon: Dumbbell, bg: 'bg-petrol-100 text-petrol-800 dark:bg-petrol-800/60 dark:text-petrol-100' };
    case 'Boxe & MMA':
      return { icon: Swords, bg: 'bg-apricot-200/70 text-petrol-900 dark:bg-apricot-500/20 dark:text-apricot-400' };
    case 'Yoga & Pilates':
      return { icon: Wind, bg: 'bg-emerald-50 text-petrol-800 dark:bg-emerald-950/60 dark:text-emerald-200' };
    default:
      return { icon: Activity, bg: 'bg-petrol-100 text-petrol-800 dark:bg-petrol-800/60 dark:text-petrol-100' };
  }
}

function getInitials(name: string) {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('');
}

interface AnimatedSessionTimelineProps {
  events: ScheduleEvent[];
  allEvents?: ScheduleEvent[];
  clubs: Club[];
  members: Member[];
  currency: string;
  mode: 'admin' | 'client' | 'readonly';
  activeMemberId?: string;
  onAction: (event: ScheduleEvent) => void;
  onAddOpenSlot?: () => void;
}

/**
 * Editorial timeline inspired by the right screen of the reference mockup:
 * peach-tinted highlighted card, overlapping avatars, crisp amber "now" hairline,
 * and white secondary cards strictly constrained inside mobile viewports.
 */
export function AnimatedSessionTimeline({
  events,
  allEvents,
  clubs,
  members,
  currency,
  mode,
  activeMemberId,
  onAction,
  onAddOpenSlot,
}: AnimatedSessionTimelineProps) {
  const clubMap = Object.fromEntries(clubs.map((c) => [c.id, c.name]));
  const memberMap = Object.fromEntries(members.map((m) => [m.id, m.fullName]));

  if (events.length === 0) {
    return (
      <div className="rounded-3xl border border-dashed border-petrol-600/30 bg-white/80 p-8 text-center dark:border-petrol-600/40 dark:bg-petrol-900/40">
        <p className="text-sm font-medium text-petrol-800 dark:text-slate-200">
          Aucun créneau programmé sur cette journée.
        </p>
        {onAddOpenSlot && (
          <button
            type="button"
            onClick={onAddOpenSlot}
            className="btn-amber mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-full bg-apricot-500 px-5 text-sm font-bold text-petrol-950 hover:bg-apricot-400 cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>Ajouter un créneau libre</span>
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="relative space-y-3.5 w-full min-w-0">
      {events.map((ev, idx) => {
        const isPeachHighlight = idx === 0;
        const booked = ev.registeredMemberIds.length;
        const remaining = Math.max(0, ev.capacity - booked);
        const isFull = remaining === 0;
        const isMine = activeMemberId ? ev.registeredMemberIds.includes(activeMemberId) : false;
        const conflicts =
          mode === 'client' && activeMemberId && !isMine
            ? findMemberEventConflicts(allEvents || events, activeMemberId, ev)
            : [];
        const hasConflict = conflicts.length > 0;
        const fillPct = ev.capacity > 0 ? Math.min(100, Math.round((booked / ev.capacity) * 100)) : 0;
        const style = getDisciplineStyle(ev.discipline);
        const discTheme = getDisciplineColor(ev.discipline);
        const DiscIcon = ev.kind === 'tournoi' ? Trophy : style.icon;
        const avatarNames = ev.registeredMemberIds.slice(0, 3).map((id) => memberMap[id] || 'AD');
        const extraCount = Math.max(0, booked - 3);

        return (
          <React.Fragment key={ev.id}>
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.24, delay: Math.min(idx * 0.04, 0.2), ease: EASE_SMOOTH }}
              className="grid grid-cols-[46px_minmax(0,1fr)] sm:grid-cols-[58px_minmax(0,1fr)] gap-2.5 sm:gap-4 items-stretch min-w-0"
            >
              {/* Left-rail time */}
              <div className="pt-3 text-right shrink-0">
                <p className="font-mono text-xs sm:text-sm font-bold tabular-nums text-petrol-900 dark:text-slate-100 leading-none">
                  {ev.startTime}
                </p>
                <p className="font-mono text-[11px] tabular-nums text-petrol-600/70 dark:text-slate-400 mt-1">
                  {ev.endTime}
                </p>
              </div>

              {/* Event Card: Soft peach (#F4EAD7) for primary card, crisp white for subsequent */}
              <div
                style={discTheme.borderLeftStyle}
                className={`min-w-0 overflow-hidden rounded-[24px] border-l-4 p-4 sm:p-5 transition-all ${
                  isPeachHighlight
                    ? 'card-peach shadow-sm'
                    : 'card-porcelain hover:border-apricot-400'
                }`}
              >
                <div className="flex items-start gap-3 min-w-0">
                  <div
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl ${
                      ev.kind === 'tournoi'
                        ? 'bg-apricot-500 text-petrol-950'
                        : discTheme.badgeClass
                    }`}
                  >
                    <DiscIcon className="h-4.5 w-4.5" />
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-start justify-between gap-x-2 gap-y-1">
                      <div className="min-w-0 flex-1">
                        <span
                          className={`mb-1 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${discTheme.badgeClass}`}
                        >
                          <span className={`h-1.5 w-1.5 rounded-full ${discTheme.dotClass}`} />
                          {ev.discipline}
                        </span>
                        <h3 className="font-display text-sm sm:text-base font-bold text-petrol-900 dark:text-slate-100 leading-snug">
                          {ev.title}
                        </h3>
                        <p className="mt-0.5 text-xs text-petrol-700/80 dark:text-slate-300 truncate">
                          {ev.startTime} – {ev.endTime} · {(clubMap[ev.clubId] || '').replace('PulseClub ', '')} · {ev.room}
                        </p>
                      </div>
                      <span className="font-mono text-xs font-bold tabular-nums text-petrol-900 dark:text-apricot-400 whitespace-nowrap shrink-0">
                        {formatCurrency(ev.extraPrice, currency as 'DZD')}
                      </span>
                    </div>

                    {/* Progress bar */}
                    <div className="mt-3">
                      <div className="flex items-center justify-between text-[11px] mb-1">
                        <span className={`font-semibold ${isFull ? 'text-rose-600' : 'text-petrol-800 dark:text-apricot-400'}`}>
                          {isFull ? 'Complet' : `${remaining} place${remaining > 1 ? 's' : ''} libre${remaining > 1 ? 's' : ''}`}
                        </span>
                        <span className="font-mono tabular-nums text-petrol-600 dark:text-slate-400">
                          {booked}/{ev.capacity}
                        </span>
                      </div>
                      <div className="h-1.5 w-full rounded-full overflow-hidden bg-petrol-900/10 dark:bg-white/10">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${fillPct}%` }}
                          transition={{ duration: 0.45, ease: EASE_SMOOTH }}
                          className={`h-full rounded-full ${
                            isFull ? 'bg-rose-500' : discTheme.barClass
                          }`}
                        />
                      </div>
                    </div>

                    {hasConflict && (
                      <div className="mt-2.5 flex items-start gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-[11px] font-semibold text-rose-800 dark:border-rose-800 dark:bg-rose-950/45 dark:text-rose-200">
                        <AlertTriangle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                        <span>
                          Chevauchement avec « {conflicts[0].title} » ({conflicts[0].discipline}, {conflicts[0].startTime}–{conflicts[0].endTime})
                        </span>
                      </div>
                    )}

                    {/* Footer: avatars + CTA */}
                    <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2.5">
                      <div className="flex items-center gap-2 min-w-0">
                        <div className="flex -space-x-2 shrink-0">
                          {avatarNames.length > 0 ? (
                            avatarNames.map((n, i) => (
                              <span
                                key={`${ev.id}-av-${i}`}
                                title={n}
                                className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-petrol-800 text-[11px] font-bold text-white ring-2 ring-[#f4ead7] dark:bg-apricot-500 dark:text-petrol-950 dark:ring-petrol-900"
                              >
                                {getInitials(n)}
                              </span>
                            ))
                          ) : (
                            <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-petrol-100 text-petrol-700">
                              <Users className="h-3.5 w-3.5" />
                            </span>
                          )}
                          {extraCount > 0 && (
                            <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-apricot-500 text-[11px] font-bold text-petrol-950 ring-2 ring-white">
                              +{extraCount}
                            </span>
                          )}
                        </div>
                        <span className="text-[11px] font-medium text-petrol-700/80 dark:text-slate-300 truncate">
                          Coach {ev.coach}
                        </span>
                      </div>

                      {mode !== 'readonly' && (
                        <button
                          type="button"
                          disabled={mode === 'client' && !isMine && (isFull || hasConflict)}
                          onClick={() => onAction(ev)}
                          className={`min-h-[38px] shrink-0 rounded-full px-4 text-xs font-bold transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                            mode === 'client'
                              ? isMine
                                ? 'border border-petrol-800 bg-white text-petrol-900 hover:bg-petrol-50'
                                : hasConflict
                                ? 'bg-rose-100 text-rose-700'
                                : isFull
                                ? 'bg-slate-200 text-slate-500'
                                : 'bg-petrol-800 text-white hover:bg-petrol-700'
                              : 'bg-petrol-800 text-white hover:bg-petrol-700'
                          }`}
                        >
                          {mode === 'client'
                            ? isMine
                              ? 'Annuler'
                              : hasConflict
                              ? 'Conflit horaire'
                              : isFull
                              ? 'Complet'
                              : 'Réserver'
                            : `Gérer (${booked})`}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>

            {/* Amber horizontal timeline divider matching reference right screen */}
            {idx === 0 && (
              <div className="flex items-center gap-2 py-0.5 min-w-0">
                <span className="h-3 w-3 shrink-0 rounded-full border-2 border-apricot-500 bg-white dark:bg-petrol-950" />
                <span className="h-[2px] flex-1 rounded-full bg-apricot-400/70" />
                {onAddOpenSlot && (
                  <button
                    type="button"
                    onClick={onAddOpenSlot}
                    className="inline-flex min-h-[34px] shrink-0 items-center gap-1 rounded-full border border-dashed border-apricot-500 bg-apricot-50 px-3 text-[11px] font-bold text-petrol-900 hover:bg-apricot-200/70 dark:bg-petrol-900 dark:text-apricot-400 cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Créneau libre</span>
                  </button>
                )}
              </div>
            )}
          </React.Fragment>
        );
      })}
    </div>
  );
}
