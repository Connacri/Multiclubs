import { useMemo, useState } from 'react';
import {
  Car,
  CheckCircle2,
  Handshake,
  HeartHandshake,
  Leaf,
  Plus,
  Sparkles,
  Trophy,
  Zap,
} from 'lucide-react';
import type {
  DisciplinePact,
  EcoWattsLog,
  Member,
  PulseClubDatabase,
} from '../../../types/pulseclub';

interface EcoWattsPactPanelProps {
  db: PulseClubDatabase;
  activeMember?: Member;
  onLogEcoWatts: (source: EcoWattsLog['source'], watts: number, note: string) => void;
  onCreatePact: (partnerMemberId: string, stakePoints: number, targetSessions: number) => void;
  onProgressPact: (pactId: string, side: 'creator' | 'partner') => void;
  onResolvePact: (pactId: string) => void;
}

const SOLIDARITY_GOAL_WATTS = 2500;

export function EcoWattsPactPanel({
  db,
  activeMember,
  onLogEcoWatts,
  onCreatePact,
  onProgressPact,
  onResolvePact,
}: EcoWattsPactPanelProps) {
  const me = activeMember || db.members[0];
  const otherMembers = useMemo(
    () => db.members.filter((m) => m.id !== me?.id),
    [db.members, me?.id]
  );

  const [partnerId, setPartnerId] = useState(otherMembers[0]?.id || '');
  const [stakePoints, setStakePoints] = useState(60);
  const [targetSessions, setTargetSessions] = useState(3);

  const logs = db.ecoWattsLogs || [];
  const pacts = db.disciplinePacts || [];

  const totalWatts = useMemo(
    () => logs.reduce((sum, l) => sum + l.watts, 0) + 1240,
    [logs]
  );

  const wattsByClub = useMemo(() => {
    const map = new Map<string, number>();
    db.clubs.forEach((c, i) => {
      map.set(c.id, 380 + (db.clubs.length - i) * 140);
    });
    logs.forEach((l) => {
      map.set(l.clubId, (map.get(l.clubId) || 0) + l.watts);
    });
    return db.clubs
      .map((c) => ({ club: c, watts: map.get(c.id) || 0 }))
      .sort((a, b) => b.watts - a.watts);
  }, [db.clubs, logs]);

  const progressPct = Math.min(100, Math.round((totalWatts / SOLIDARITY_GOAL_WATTS) * 100));
  const financedKits = Math.floor(totalWatts / 500);

  return (
    <div className="space-y-6">
      {/* Bourse Éco-Watts Solidaire */}
      <section className="rounded-3xl bg-[#073E46] p-6 text-white shadow-lg space-y-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-[#F88324]">
              <Leaf className="h-4 w-4" />
              Bourse « Éco-Watts » à impact solidaire
            </p>
            <h3 className="mt-1 font-display text-2xl font-extrabold">
              {totalWatts.toLocaleString('fr-FR')} Watts convertis
            </h3>
            <p className="text-xs text-white/75 mt-0.5">
              Chaque séance en heure creuse ou covoiturage finance des pass jeunes &amp; équipements dans le réseau.
            </p>
          </div>
          <div className="rounded-2xl bg-[#F88324] px-4 py-3 text-[#073E46] shrink-0">
            <p className="text-[11px] font-bold uppercase tracking-wider flex items-center gap-1">
              <HeartHandshake className="h-3.5 w-3.5" />
              Impact débloqué
            </p>
            <p className="font-display text-xl font-extrabold font-mono">
              {financedKits} kit{financedKits > 1 ? 's' : ''} jeunes
            </p>
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="flex justify-between text-xs font-semibold text-white/80">
            <span>Cap collectif vers le prochain lot sportif</span>
            <span className="font-mono text-[#F88324]">{progressPct}%</span>
          </div>
          <div className="h-3 w-full overflow-hidden rounded-full bg-white/15">
            <div
              className="h-full rounded-full bg-[#F88324] transition-all duration-500"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={() =>
              onLogEcoWatts('heure_creuse', 60, 'Séance effectuée en heure creuse')
            }
            className="inline-flex min-h-[42px] items-center gap-2 rounded-full bg-white px-4 text-xs font-bold text-[#073E46] hover:bg-slate-100 cursor-pointer transition"
          >
            <Zap className="h-4 w-4 text-[#F88324]" />
            <span>+60 W · Heure creuse</span>
          </button>
          <button
            type="button"
            onClick={() =>
              onLogEcoWatts('covoiturage', 90, 'Trajet partagé vers le club')
            }
            className="inline-flex min-h-[42px] items-center gap-2 rounded-full bg-[#F88324] px-4 text-xs font-bold text-[#073E46] hover:bg-[#e56f14] cursor-pointer transition"
          >
            <Car className="h-4 w-4" />
            <span>+90 W · Covoiturage</span>
          </button>
          <button
            type="button"
            onClick={() =>
              onLogEcoWatts('defi', 120, 'Contribution défi solidaire')
            }
            className="inline-flex min-h-[42px] items-center gap-2 rounded-full bg-white/15 px-4 text-xs font-bold text-white hover:bg-white/25 cursor-pointer transition"
          >
            <Sparkles className="h-4 w-4 text-[#F88324]" />
            <span>+120 W · Défi collectif</span>
          </button>
        </div>

        <div className="grid gap-3 sm:grid-cols-3 pt-1">
          {wattsByClub.slice(0, 3).map((item, idx) => (
            <div
              key={item.club.id}
              className="rounded-2xl bg-white/10 p-3.5 flex items-center justify-between gap-2"
            >
              <div className="min-w-0">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#F88324]">
                  #{idx + 1} Club solidaire
                </p>
                <p className="truncate text-sm font-bold">{item.club.name.replace('PulseClub ', '')}</p>
              </div>
              <span className="font-mono text-sm font-extrabold shrink-0">
                {item.watts} W
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* Pacte de discipline entre binômes */}
      <section className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm space-y-5 dark:border-white/10 dark:bg-[#1A1E36]">
        <div>
          <h3 className="font-display text-lg font-bold text-[#073E46] dark:text-white flex items-center gap-2">
            <Handshake className="h-5 w-5 text-[#F88324]" />
            Pacte de discipline à mise croisée
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Engagez des points fidélité en duo : si les deux tiennent l’objectif hebdomadaire, la cagnotte est doublée ! Si l’un flanche, l’autre remporte la mise.
          </p>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!partnerId) return;
            onCreatePact(partnerId, stakePoints, targetSessions);
          }}
          className="grid gap-3 rounded-2xl bg-slate-50 p-4 sm:grid-cols-4 items-end dark:bg-white/5"
        >
          <div className="space-y-1">
            <label className="text-[11px] font-bold text-[#073E46] dark:text-slate-200">
              Partenaire de pacte
            </label>
            <select
              value={partnerId}
              onChange={(e) => setPartnerId(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-[#073E46] outline-none dark:border-white/15 dark:bg-slate-900 dark:text-white"
            >
              {otherMembers.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.fullName}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1">
            <label className="text-[11px] font-bold text-[#073E46] dark:text-slate-200">
              Mise chacun (pts)
            </label>
            <select
              value={stakePoints}
              onChange={(e) => setStakePoints(Number(e.target.value))}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-[#073E46] outline-none dark:border-white/15 dark:bg-slate-900 dark:text-white"
            >
              {[30, 60, 100, 150].map((v) => (
                <option key={v} value={v}>
                  {v} pts (cagnotte doublée : {v * 4} pts)
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1">
            <label className="text-[11px] font-bold text-[#073E46] dark:text-slate-200">
              Objectif séances
            </label>
            <select
              value={targetSessions}
              onChange={(e) => setTargetSessions(Number(e.target.value))}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-[#073E46] outline-none dark:border-white/15 dark:bg-slate-900 dark:text-white"
            >
              {[2, 3, 4, 5].map((n) => (
                <option key={n} value={n}>
                  {n} séances / 7 j
                </option>
              ))}
            </select>
          </div>
          <button
            type="submit"
            disabled={!partnerId}
            className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-full bg-[#073E46] px-4 text-xs font-bold text-white hover:bg-[#0b7f8c] cursor-pointer disabled:opacity-50"
          >
            <Plus className="h-4 w-4 text-[#F88324]" />
            <span>Sceller le pacte</span>
          </button>
        </form>

        {pacts.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-slate-200 py-8 text-center text-xs text-slate-500 dark:border-white/15">
            Aucun pacte en cours. Choisissez un binôme ci-dessus pour lancer votre premier contrat de régularité.
          </p>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {pacts.map((pact: DisciplinePact) => {
              const creatorPct = Math.min(100, Math.round((pact.creatorSessions / pact.targetSessions) * 100));
              const partnerPct = Math.min(100, Math.round((pact.partnerSessions / pact.targetSessions) * 100));
              const active = pact.status === 'actif';
              return (
                <div
                  key={pact.id}
                  className="rounded-2xl border border-slate-200 p-4 space-y-3 dark:border-white/10"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-bold text-[#073E46] dark:text-white">
                        {pact.creatorName.split(' ')[0]} × {pact.partnerName.split(' ')[0]}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        Mise : {pact.stakePoints} pts chacun · Objectif {pact.targetSessions} séances
                      </p>
                    </div>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold shrink-0 ${
                        pact.status === 'reussi'
                          ? 'bg-emerald-100 text-emerald-800'
                          : pact.status === 'actif'
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-sky-100 text-sky-800'
                      }`}
                    >
                      {pact.status === 'reussi'
                        ? 'Cagnotte doublée !'
                        : pact.status === 'actif'
                        ? 'En cours'
                        : pact.status === 'createur_gagne'
                        ? `${pact.creatorName.split(' ')[0]} gagne`
                        : `${pact.partnerName.split(' ')[0]} gagne`}
                    </span>
                  </div>

                  <div className="space-y-2 text-xs">
                    <div>
                      <div className="flex justify-between mb-1 font-semibold">
                        <span>{pact.creatorName}</span>
                        <span className="font-mono">
                          {pact.creatorSessions}/{pact.targetSessions}
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-slate-100 overflow-hidden dark:bg-white/10">
                        <div className="h-full bg-[#073E46] dark:bg-[#F88324]" style={{ width: `${creatorPct}%` }} />
                      </div>
                    </div>
                    <div>
                      <div className="flex justify-between mb-1 font-semibold">
                        <span>{pact.partnerName}</span>
                        <span className="font-mono">
                          {pact.partnerSessions}/{pact.targetSessions}
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-slate-100 overflow-hidden dark:bg-white/10">
                        <div className="h-full bg-[#F88324]" style={{ width: `${partnerPct}%` }} />
                      </div>
                    </div>
                  </div>

                  {active && (
                    <div className="flex flex-wrap gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => onProgressPact(pact.id, 'creator')}
                        className="rounded-full border border-slate-200 px-3 py-1.5 text-[11px] font-bold text-[#073E46] hover:bg-slate-50 cursor-pointer dark:border-white/15 dark:text-white"
                      >
                        +1 {pact.creatorName.split(' ')[0]}
                      </button>
                      <button
                        type="button"
                        onClick={() => onProgressPact(pact.id, 'partner')}
                        className="rounded-full border border-slate-200 px-3 py-1.5 text-[11px] font-bold text-[#073E46] hover:bg-slate-50 cursor-pointer dark:border-white/15 dark:text-white"
                      >
                        +1 {pact.partnerName.split(' ')[0]}
                      </button>
                      <button
                        type="button"
                        onClick={() => onResolvePact(pact.id)}
                        className="ml-auto inline-flex items-center gap-1 rounded-full bg-[#F88324] px-3 py-1.5 text-[11px] font-bold text-[#073E46] hover:bg-[#e56f14] cursor-pointer"
                      >
                        <Trophy className="h-3.5 w-3.5" />
                        <span>Clôturer</span>
                      </button>
                    </div>
                  )}

                  {!active && (
                    <p className="flex items-center gap-1.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Points fidélité distribués automatiquement.
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
