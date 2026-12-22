import { HeartHandshake, Music, Palette, Sparkles, Vote } from 'lucide-react';
import { THEME_ASSETS } from '../../data/themeAssets';
import {
  JUKEBOX_OPTIONS,
  SEASON_IDENTITY_OPTIONS,
  playJoyChime,
  type OxytocinProgress,
} from '../../utils/joyLab';

export function OxytocinJukeboxPanel({
  oxytocin,
  jukeboxVotes,
  seasonVotes,
  myJukeboxVoteId,
  mySeasonVoteId,
  onVoteJukebox,
  onVoteSeason,
}: {
  oxytocin: OxytocinProgress;
  jukeboxVotes: Record<string, number>;
  seasonVotes: Record<string, number>;
  myJukeboxVoteId: string | null;
  mySeasonVoteId: string | null;
  onVoteJukebox: (trackId: string) => void;
  onVoteSeason: (themeId: string) => void;
}) {
  const totalJukeboxVotes = JUKEBOX_OPTIONS.reduce(
    (s, o) => s + o.baseVotes + (jukeboxVotes[o.id] || 0),
    0
  );
  const totalSeasonVotes = SEASON_IDENTITY_OPTIONS.reduce(
    (s, o) => s + o.baseVotes + (seasonVotes[o.id] || 0),
    0
  );

  return (
    <div className="space-y-4">
      {/* Quête Coopérative d'Ocytocine */}
      <div className="relative overflow-hidden rounded-3xl bg-[#1E223D] p-5 text-white shadow-sm">
        <img
          src={THEME_ASSETS.joyCommunity}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-40"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#1E223D]/92 via-[#1E223D]/80 to-[#1E223D]/88"
        />
        <div className="relative z-10">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <HeartHandshake className="h-5 w-5 text-[#F54F1B]" />
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#F54F1B]">
                Quête Coopérative d’Ocytocine · Zéro classement toxique
              </p>
              <h3 className="font-display text-lg font-extrabold">{oxytocin.clubName}</h3>
            </div>
          </div>
          <span className="rounded-full bg-white/15 px-3 py-1 text-xs font-extrabold tabular-nums text-[#F54F1B]">
            {oxytocin.current} / {oxytocin.goal}
          </span>
        </div>

        <div
          className="mt-3 h-3 w-full overflow-hidden rounded-full bg-white/15"
          role="progressbar"
          aria-valuenow={oxytocin.current}
          aria-valuemin={0}
          aria-valuemax={oxytocin.goal}
          aria-label="Progression de la quête collective du club"
        >
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#F54F1B] to-[#E6D5B7] transition-all duration-500"
            style={{ width: `${Math.max(4, oxytocin.percent)}%` }}
          />
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-white/80">
          <span className="tabular-nums">
            {oxytocin.breakdown.checkIns} check-ins · {oxytocin.breakdown.karmaAndPings} Karma & pings ·{' '}
            {oxytocin.breakdown.guerrillaUnlocks} QR secrets
          </span>
          <span className="font-bold text-white">
            {oxytocin.remaining > 0
              ? `Encore ${oxytocin.remaining} : ${oxytocin.rewardLabel}`
              : `Débloqué ! ${oxytocin.rewardLabel}`}
          </span>
        </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Jukebox d'Endorphines */}
        <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-[#1E223D]">
          <div className="flex items-center gap-2">
            <Music className="h-5 w-5 text-apricot-600 dark:text-apricot-300" />
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-apricot-700 dark:text-apricot-300">
                Jukebox d’Endorphines (Live)
              </p>
              <h4 className="font-display text-base font-extrabold text-petrol-950 dark:text-white">
                Choisis l’ambiance sonore des 15 prochaines minutes
              </h4>
            </div>
          </div>

          <div className="mt-3.5 space-y-2.5">
            {JUKEBOX_OPTIONS.map((track) => {
              const votes = track.baseVotes + (jukeboxVotes[track.id] || 0);
              const pct = totalJukeboxVotes > 0 ? Math.round((votes / totalJukeboxVotes) * 100) : 0;
              const selected = myJukeboxVoteId === track.id;
              return (
                <button
                  key={track.id}
                  type="button"
                  onClick={() => {
                    playJoyChime('sparkle');
                    onVoteJukebox(track.id);
                  }}
                  className={`relative w-full overflow-hidden rounded-2xl border p-3 text-start transition cursor-pointer ${
                    selected
                      ? 'border-[#1E223D] bg-[#1E223D]/5 dark:border-[#F54F1B] dark:bg-[#F54F1B]/10'
                      : 'border-slate-200 hover:bg-slate-50 dark:border-white/10 dark:hover:bg-white/5'
                  }`}
                >
                  <div
                    className="pointer-events-none absolute inset-y-0 start-0 bg-apricot-200/35 dark:bg-apricot-500/15 transition-all duration-500"
                    style={{ width: `${pct}%` }}
                  />
                  <div className="relative z-10 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-xs sm:text-sm font-extrabold text-petrol-950 dark:text-white">
                        {track.title}
                      </p>
                      <p className="text-[11px] text-slate-600 dark:text-slate-300">
                        {track.mood} · {track.bpm}
                      </p>
                    </div>
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-extrabold tabular-nums text-petrol-900 shadow-sm dark:bg-[#1E223D] dark:text-[#F54F1B]">
                      <Vote className="h-3 w-3" />
                      {votes}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Effet IKEA · Co-création de saison */}
        <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-[#1E223D]">
          <div className="flex items-center gap-2">
            <Palette className="h-5 w-5 text-petrol-700 dark:text-apricot-300" />
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-petrol-700 dark:text-apricot-300">
                Effet IKEA · Sérotonine
              </p>
              <h4 className="font-display text-base font-extrabold text-petrol-950 dark:text-white">
                Co-crée le thème du mois prochain
              </h4>
            </div>
          </div>

          <div className="mt-3.5 space-y-2.5">
            {SEASON_IDENTITY_OPTIONS.map((opt) => {
              const votes = opt.baseVotes + (seasonVotes[opt.id] || 0);
              const pct = totalSeasonVotes > 0 ? Math.round((votes / totalSeasonVotes) * 100) : 0;
              const selected = mySeasonVoteId === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    playJoyChime('unlock');
                    onVoteSeason(opt.id);
                  }}
                  className={`w-full rounded-2xl border p-3.5 text-start transition cursor-pointer ${
                    selected
                      ? 'border-[#1E223D] bg-[#1E223D] text-white dark:border-[#F54F1B]'
                      : 'border-slate-200 bg-slate-50/60 text-petrol-950 hover:bg-white dark:border-white/10 dark:bg-white/5 dark:text-white'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-2 text-xs sm:text-sm font-extrabold">
                      <span
                        className="h-3.5 w-3.5 shrink-0 rounded-full border border-white/60"
                        style={{ backgroundColor: opt.swatch }}
                      />
                      {opt.name}
                    </span>
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold tabular-nums opacity-90">
                      <Sparkles className="h-3 w-3 text-[#F54F1B]" />
                      {pct}% ({votes})
                    </span>
                  </div>
                  <p className={`mt-1 text-[11px] ${selected ? 'text-white/80' : 'text-slate-600 dark:text-slate-300'}`}>
                    {opt.tagline}
                  </p>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
