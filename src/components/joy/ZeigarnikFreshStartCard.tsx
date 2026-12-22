import { ArrowRight, Gift, Sparkles, Sun } from 'lucide-react';
import { THEME_ASSETS } from '../../data/themeAssets';
import {
  FRESH_START_INTENTIONS,
  computeZeigarnikLoop,
  getIsoWeekKey,
  isFreshStartMoment,
  type JoyLabState,
} from '../../utils/joyLab';

export function ZeigarnikFreshStartCard({
  memberVisits,
  birthDate,
  joyState,
  onSelectIntention,
  onOpenWheel,
  onOpenJoySection,
}: {
  memberVisits: number;
  birthDate?: string;
  joyState: JoyLabState;
  onSelectIntention: (intentionId: string) => void;
  onOpenWheel: () => void;
  onOpenJoySection: (section: 'guerrilla' | 'jukebox') => void;
}) {
  const todayIso = new Date().toISOString().slice(0, 10);
  const weekKey = getIsoWeekKey(new Date());
  const canSpinToday = joyState.lastSpinDate !== todayIso;
  const landmark = isFreshStartMoment(new Date(), birthDate);
  const activeIntentionId =
    joyState.freshStartWeekKey === weekKey ? joyState.freshStartIntentionId : null;

  const loop = computeZeigarnikLoop({
    memberVisits,
    unlockedSpotsCount: joyState.unlockedSpotIds.length,
    hasVotedSeason: Boolean(joyState.localSeasonVoteId),
    canSpinToday,
  });

  const handleLoopCta = () => {
    if (loop.ctaTarget === 'wheel') onOpenWheel();
    else if (loop.ctaTarget === 'guerrilla') onOpenJoySection('guerrilla');
    else if (loop.ctaTarget === 'jukebox') onOpenJoySection('jukebox');
  };

  return (
    <section
      aria-label="Nouveau départ et boucle de curiosité"
      className="grid grid-cols-1 gap-3 lg:grid-cols-2"
    >
      {/* Ardoise Fresh Start */}
      <div className="rounded-3xl border border-slate-200/80 bg-white p-4 sm:p-5 shadow-sm dark:border-white/10 dark:bg-[#1E223D]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-apricot-100 text-apricot-700 dark:bg-apricot-500/20 dark:text-apricot-300">
              <Sun className="h-4 w-4" />
            </span>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-apricot-700 dark:text-apricot-300">
                {landmark.active ? landmark.reason : 'Ardoise Fresh Start'}
              </p>
              <h3 className="font-display text-sm sm:text-base font-extrabold text-petrol-950 dark:text-white">
                Une seule intention légère cette semaine
              </h3>
            </div>
          </div>
          <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
            Zéro échec affiché
          </span>
        </div>

        <div className="mt-3 grid grid-cols-2 gap-2">
          {FRESH_START_INTENTIONS.map((opt) => {
            const selected = activeIntentionId === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => onSelectIntention(opt.id)}
                className={`flex min-h-[52px] flex-col items-start justify-center rounded-2xl border px-3 py-2 text-start transition cursor-pointer ${
                  selected
                    ? 'border-petrol-800 bg-petrol-800 text-white shadow-sm dark:border-apricot-400 dark:bg-apricot-500 dark:text-petrol-950'
                    : 'border-slate-200 bg-slate-50/70 text-petrol-900 hover:bg-apricot-50/60 dark:border-white/10 dark:bg-white/5 dark:text-slate-100 dark:hover:bg-white/10'
                }`}
              >
                <span className="text-xs font-extrabold leading-tight">
                  <span aria-hidden="true" className="me-1">
                    {opt.emoji}
                  </span>
                  {opt.label}
                </span>
                <span
                  className={`mt-0.5 text-[11px] leading-tight ${
                    selected
                      ? 'text-white/80 dark:text-petrol-950/80'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {opt.sublabel}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Fil de Cliffhanger Zeigarnik + Bouton Roue d'Élan */}
      <div className="relative flex flex-col justify-between overflow-hidden rounded-3xl bg-[#1E223D] p-4 sm:p-5 text-white shadow-sm">
        <img
          src={THEME_ASSETS.joyGuerrilla}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-35"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-br from-[#1E223D]/90 via-[#1E223D]/80 to-[#111324]/92"
        />
        <div className="relative z-10">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-2.5 py-1 text-[11px] font-bold text-[#F54F1B]">
              <Sparkles className="h-3.5 w-3.5" />
              {loop.hormoneHint}
            </span>
            <span className="text-[11px] font-bold tabular-nums text-white/80">
              {loop.percent}%
            </span>
          </div>
          <h3 className="mt-2.5 font-display text-base sm:text-lg font-extrabold leading-snug">
            {loop.title}
          </h3>
          <p className="mt-1 text-xs text-white/80 leading-relaxed">{loop.remainingLabel}</p>
          <div
            className="mt-3 h-2 w-full overflow-hidden rounded-full bg-white/15"
            role="progressbar"
            aria-valuenow={loop.percent}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label={loop.title}
          >
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#F54F1B] to-[#E6D5B7] transition-all duration-500"
              style={{ width: `${Math.max(8, loop.percent)}%` }}
            />
          </div>
        </div>

        <div className="relative z-10 mt-4 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleLoopCta}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-full bg-[#F54F1B] px-4 text-xs font-extrabold text-[#111324] hover:bg-[#F87447] transition cursor-pointer"
          >
            <span>{loop.ctaLabel}</span>
            <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" />
          </button>
          <button
            type="button"
            onClick={onOpenWheel}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-full border border-white/25 bg-white/10 px-4 text-xs font-bold text-white hover:bg-white/20 transition cursor-pointer"
          >
            <Gift className="h-3.5 w-3.5 text-[#F54F1B]" />
            <span>{canSpinToday ? 'Roue d’Élan prête' : 'Voir mon cadeau'}</span>
          </button>
        </div>
      </div>
    </section>
  );
}
