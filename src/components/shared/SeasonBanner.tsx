import React from 'react';
import { CalendarHeart } from 'lucide-react';
import type { SeasonEventTheme } from '../../types/pulseclub';
import { SEASON_THEMES, resolveSeasonTheme } from '../../utils/seasons';

interface SeasonBannerProps {
  activeTheme?: SeasonEventTheme;
  onChangeTheme: (theme: SeasonEventTheme) => void;
}

const CHOICES: { id: SeasonEventTheme; label: string }[] = [
  { id: 'auto', label: 'Auto' },
  { id: 'printemps', label: SEASON_THEMES.printemps.label },
  { id: 'ete', label: SEASON_THEMES.ete.label },
  { id: 'automne', label: SEASON_THEMES.automne.label },
  { id: 'hiver', label: SEASON_THEMES.hiver.label },
  { id: 'ramadan', label: SEASON_THEMES.ramadan.label },
  { id: 'tournoi_open', label: SEASON_THEMES.tournoi_open.label },
  { id: 'rentree', label: SEASON_THEMES.rentree.label },
];

export function SeasonBanner({ activeTheme = 'auto', onChangeTheme }: SeasonBannerProps) {
  const resolved = resolveSeasonTheme(activeTheme);

  return (
    <section className="card-peach overflow-hidden rounded-[28px] min-w-0">
      <div className={`h-1.5 w-full bg-gradient-to-r ${resolved.stripClass}`} />
      <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
        <div className="lg:col-span-6 p-4 sm:p-5 flex flex-col justify-between gap-3 min-w-0">
          <div className="space-y-1">
            <p className={`inline-flex items-center gap-1.5 text-[11px] font-bold ${resolved.accentText}`}>
              <CalendarHeart className="h-3.5 w-3.5 shrink-0" />
              <span>{resolved.badgeText}</span>
            </p>
            <h2 className="font-display text-base sm:text-lg font-extrabold text-petrol-900 dark:text-white leading-snug">
              {resolved.headline}
            </h2>
            <p className="text-xs text-petrol-700/80 dark:text-slate-300">
              {resolved.subtitle}
            </p>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5 -mx-1 px-1">
            {CHOICES.map((c) => {
              const selected = activeTheme === c.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => onChangeTheme(c.id)}
                  className={`min-h-[30px] shrink-0 rounded-full px-3 text-[11px] font-bold whitespace-nowrap cursor-pointer transition-colors ${
                    selected
                      ? 'bg-petrol-800 text-white'
                      : 'bg-white/85 text-petrol-800 hover:bg-white dark:bg-white/10 dark:text-slate-200'
                  }`}
                >
                  {c.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-6 relative min-h-[120px] sm:min-h-[144px] lg:min-h-0">
          <img
referrerPolicy="no-referrer"             src={resolved.bannerUrl}
            alt={resolved.headline}
            className="absolute inset-0 h-full w-full object-cover"
          />
        </div>
      </div>
    </section>
  );
}
