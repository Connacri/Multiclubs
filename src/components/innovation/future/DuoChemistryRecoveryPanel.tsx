import { useMemo } from 'react';
import { useDisciplineCatalog } from '../../../hooks/useDisciplineCatalog';
import { Activity, HeartPulse, RotateCcw, Sparkles, Swords } from 'lucide-react';
import type {
  BodyZoneId,
  MatchProposal,
  Member,
  PulseClubDatabase,
} from '../../../types/pulseclub';
import {
  BODY_ZONES,
  computeDuoChemistry,
  computeRecommendedIntensity,
  createEmptyZoneLevels,
} from '../../../utils/futureLab';

interface DuoChemistryRecoveryPanelProps {
  db: PulseClubDatabase;
  activeMember?: Member;
  onUpdateBodyZone: (zone: BodyZoneId, level: 0 | 1 | 2) => void;
  onResetBodyRecovery: () => void;
  onCreateMatchProposal: (proposal: Omit<MatchProposal, 'id' | 'createdAt' | 'status'>) => void;
}

const ZONE_FILL: Record<0 | 1 | 2, string> = {
  0: '#10B981', // emerald
  1: '#F54F1B', // apricot
  2: '#EF4444', // rose/red
};

export function DuoChemistryRecoveryPanel({
  db,
  activeMember,
  onUpdateBodyZone,
  onResetBodyRecovery,
  onCreateMatchProposal,
}: DuoChemistryRecoveryPanelProps) {
  const disciplineOptions = useDisciplineCatalog();
  const me = activeMember || db.members[0];
  const pairs = useMemo(() => computeDuoChemistry(db, me), [db, me]);

  const savedState = me ? db.bodyRecovery?.[me.id] : undefined;
  const zoneLevels: Record<BodyZoneId, 0 | 1 | 2> =
    savedState?.zoneLevels || createEmptyZoneLevels();

  const rec = useMemo(() => computeRecommendedIntensity(zoneLevels, disciplineOptions.filter((discipline) => me?.disciplines.includes(discipline))), [zoneLevels, disciplineOptions, me?.disciplines]);

  const matchingEvents = useMemo(
    () =>
      db.events
        .filter((ev) => rec.preferredDisciplines.includes(ev.discipline))
        .slice(0, 3),
    [db.events, rec.preferredDisciplines]
  );

  const cycleZone = (zone: BodyZoneId) => {
    const next = ((zoneLevels[zone] + 1) % 3) as 0 | 1 | 2;
    onUpdateBodyZone(zone, next);
  };

  return (
    <div className="space-y-6">
      {/* Radar de Chimie de Duo */}
      <section className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm space-y-4 dark:border-white/10 dark:bg-[#1A1E36]">
        <div>
          <h3 className="font-display text-lg font-bold text-[#1E223D] dark:text-white flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-[#F54F1B]" />
            Radar de « Chimie de Duo »
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Croise les styles (Attaquant / Défenseur / Polyvalent), les scores et le club pour révéler des binômes surprises.
          </p>
        </div>

        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
          {pairs.map((pair) => (
            <div
              key={pair.id}
              className="rounded-2xl border border-slate-200 p-4 flex flex-col justify-between gap-3 dark:border-white/10"
            >
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-full bg-[#1E223D] px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-white">
                    {pair.discipline}
                  </span>
                  <span className="font-mono text-sm font-extrabold text-[#F54F1B]">
                    {pair.chemistryScore}% chimie
                  </span>
                </div>
                <p className="font-display text-sm font-bold text-[#1E223D] dark:text-white">
                  {pair.memberA.fullName.split(' ')[0]} ({pair.roleA}) +{' '}
                  {pair.memberB.fullName.split(' ')[0]} ({pair.roleB})
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {pair.reason}
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  onCreateMatchProposal({
                    clubId: pair.memberA.clubId,
                    discipline: pair.discipline,
                    creatorMemberId: pair.memberA.id,
                    creatorName: pair.memberA.fullName,
                    partnerMemberId: pair.memberB.id,
                    partnerName: pair.memberB.fullName,
                    date: new Date().toISOString().slice(0, 10),
                    timeSlot: '18:30',
                    compatibilityScore: pair.chemistryScore,
                  })
                }
                className="inline-flex min-h-[36px] items-center justify-center gap-1.5 rounded-full bg-[#F54F1B]/20 px-3 text-xs font-bold text-[#1E223D] hover:bg-[#F54F1B]/35 cursor-pointer dark:text-[#F54F1B]"
              >
                <Swords className="h-3.5 w-3.5" />
                <span>Tester ce duo</span>
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Carte corporelle de récupération partagée */}
      <section className="rounded-3xl bg-[#1E223D] p-6 text-white shadow-lg">
        <div className="grid gap-6 lg:grid-cols-12 items-center">
          <div className="lg:col-span-5 flex flex-col items-center gap-3">
            <div className="w-full flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-[#F54F1B]">
                <HeartPulse className="h-4 w-4" />
                Carte de récupération
              </span>
              <button
                type="button"
                onClick={onResetBodyRecovery}
                className="inline-flex items-center gap-1 rounded-full bg-white/10 px-3 py-1 text-[11px] font-bold hover:bg-white/20 cursor-pointer"
              >
                <RotateCcw className="h-3 w-3" />
                Réinit.
              </button>
            </div>

            <div className="w-full max-w-[230px] rounded-3xl bg-white/10 p-4 flex items-center justify-center">
              <svg
                viewBox="0 0 180 300"
                className="w-full h-auto"
                role="img"
                aria-label="Silhouette corporelle interactive"
              >
                {/* Head */}
                <circle cx="90" cy="30" r="19" fill="#CBD5E1" opacity="0.85" />
                {/* Shoulders */}
                <rect
                  x="44"
                  y="56"
                  width="92"
                  height="22"
                  rx="11"
                  fill={ZONE_FILL[zoneLevels.epaules]}
                  onClick={() => cycleZone('epaules')}
                  className="cursor-pointer transition-opacity hover:opacity-85"
                />
                {/* Chest */}
                <rect
                  x="56"
                  y="81"
                  width="68"
                  height="32"
                  rx="10"
                  fill={ZONE_FILL[zoneLevels.torse]}
                  onClick={() => cycleZone('torse')}
                  className="cursor-pointer transition-opacity hover:opacity-85"
                />
                {/* Left & Right Arms */}
                <rect
                  x="22"
                  y="78"
                  width="24"
                  height="72"
                  rx="12"
                  fill={ZONE_FILL[zoneLevels.bras]}
                  onClick={() => cycleZone('bras')}
                  className="cursor-pointer transition-opacity hover:opacity-85"
                />
                <rect
                  x="134"
                  y="78"
                  width="24"
                  height="72"
                  rx="12"
                  fill={ZONE_FILL[zoneLevels.bras]}
                  onClick={() => cycleZone('bras')}
                  className="cursor-pointer transition-opacity hover:opacity-85"
                />
                {/* Abs */}
                <rect
                  x="60"
                  y="116"
                  width="60"
                  height="32"
                  rx="8"
                  fill={ZONE_FILL[zoneLevels.abdos]}
                  onClick={() => cycleZone('abdos')}
                  className="cursor-pointer transition-opacity hover:opacity-85"
                />
                {/* Lower back / hips */}
                <rect
                  x="56"
                  y="151"
                  width="68"
                  height="20"
                  rx="8"
                  fill={ZONE_FILL[zoneLevels.dos]}
                  onClick={() => cycleZone('dos')}
                  className="cursor-pointer transition-opacity hover:opacity-85"
                />
                {/* Quads */}
                <rect
                  x="54"
                  y="174"
                  width="30"
                  height="52"
                  rx="12"
                  fill={ZONE_FILL[zoneLevels.cuisses]}
                  onClick={() => cycleZone('cuisses')}
                  className="cursor-pointer transition-opacity hover:opacity-85"
                />
                <rect
                  x="96"
                  y="174"
                  width="30"
                  height="52"
                  rx="12"
                  fill={ZONE_FILL[zoneLevels.cuisses]}
                  onClick={() => cycleZone('cuisses')}
                  className="cursor-pointer transition-opacity hover:opacity-85"
                />
                {/* Knees */}
                <circle
                  cx="69"
                  cy="236"
                  r="11"
                  fill={ZONE_FILL[zoneLevels.genoux]}
                  onClick={() => cycleZone('genoux')}
                  className="cursor-pointer transition-opacity hover:opacity-85"
                />
                <circle
                  cx="111"
                  cy="236"
                  r="11"
                  fill={ZONE_FILL[zoneLevels.genoux]}
                  onClick={() => cycleZone('genoux')}
                  className="cursor-pointer transition-opacity hover:opacity-85"
                />
                {/* Calves */}
                <rect
                  x="57"
                  y="249"
                  width="24"
                  height="42"
                  rx="10"
                  fill={ZONE_FILL[zoneLevels.mollets]}
                  onClick={() => cycleZone('mollets')}
                  className="cursor-pointer transition-opacity hover:opacity-85"
                />
                <rect
                  x="99"
                  y="249"
                  width="24"
                  height="42"
                  rx="10"
                  fill={ZONE_FILL[zoneLevels.mollets]}
                  onClick={() => cycleZone('mollets')}
                  className="cursor-pointer transition-opacity hover:opacity-85"
                />
              </svg>
            </div>

            <p className="text-[11px] text-white/75 text-center">
              Touchez une zone pour basculer : Vert (frais) → Ambre (sensible) → Rouge (fatigué)
            </p>
          </div>

          <div className="lg:col-span-7 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-display text-2xl font-extrabold">{rec.label}</h3>
                <p className="text-xs text-white/80 mt-0.5">{rec.advice}</p>
              </div>
              <div className="rounded-2xl bg-[#F54F1B] px-4 py-2.5 text-[#1E223D] text-center">
                <p className="text-[11px] font-bold uppercase tracking-wider">Préparation</p>
                <p className="font-mono text-2xl font-extrabold">{rec.readiness}%</p>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {BODY_ZONES.map((z) => {
                const lvl = zoneLevels[z.id];
                return (
                  <button
                    key={z.id}
                    type="button"
                    onClick={() => cycleZone(z.id)}
                    className="rounded-xl bg-white/10 px-3 py-2 text-left text-xs font-semibold hover:bg-white/20 cursor-pointer flex items-center justify-between gap-1.5"
                  >
                    <span className="truncate">{z.label}</span>
                    <span
                      className="h-2.5 w-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: ZONE_FILL[lvl] }}
                    />
                  </button>
                );
              })}
            </div>

            <div className="space-y-2">
              <p className="inline-flex items-center gap-1.5 text-xs font-bold text-[#F54F1B]">
                <Activity className="h-3.5 w-3.5" />
                Séances compatibles aujourd’hui
              </p>
              {matchingEvents.length === 0 ? (
                <p className="text-xs text-white/70">
                  Aucune séance correspondante trouvée dans le planning immédiat.
                </p>
              ) : (
                <div className="grid gap-2 sm:grid-cols-3">
                  {matchingEvents.map((ev) => (
                    <div key={ev.id} className="rounded-2xl bg-white/10 p-3 space-y-0.5">
                      <p className="text-[11px] uppercase font-bold text-[#F54F1B]">
                        {ev.discipline} · {ev.startTime}
                      </p>
                      <p className="text-xs font-bold truncate">{ev.title}</p>
                      <p className="text-[11px] text-white/70 truncate">{ev.coach}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
