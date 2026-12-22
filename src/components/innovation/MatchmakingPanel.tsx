import { useMemo, useState } from 'react';
import { CalendarCheck, CheckCircle2, Handshake, Sparkles, Swords } from 'lucide-react';
import type { Discipline, MatchProposal, Member, PulseClubDatabase } from '../../types/pulseclub';
import { computeMatchCandidates } from '../../utils/innovationInsights';
import { formatDateShort } from '../../utils/logic';

interface MatchmakingPanelProps {
  db: PulseClubDatabase;
  activeMember?: Member;
  onCreateMatchProposal: (proposal: Omit<MatchProposal, 'id' | 'createdAt' | 'status'>) => void;
  onConfirmMatchProposal: (id: string) => void;
}

export function MatchmakingPanel({
  db,
  activeMember,
  onCreateMatchProposal,
  onConfirmMatchProposal,
}: MatchmakingPanelProps) {
  const me = activeMember || db.members[0];
  const [selectedDate, setSelectedDate] = useState(() => new Date().toISOString().slice(0, 10));

  const candidates = useMemo(() => {
    if (!me) return [];
    return computeMatchCandidates(db, me);
  }, [db, me]);

  const proposals = (db.matchRequests || []).slice().sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  if (!me) return null;

  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {candidates.map((cand) => {
          const discipline: Discipline | undefined = cand.sharedDisciplines[0];
          if (!discipline) return null;
          return (
            <article
              key={cand.member.id}
              className="flex flex-col justify-between rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm transition hover:border-apricot-400"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-display text-base font-bold text-[#1E223D]">
                      {cand.member.fullName}
                    </h3>
                    <p className="text-xs text-slate-500">{cand.clubName}</p>
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-extrabold text-emerald-800">
                    <Sparkles className="h-3 w-3" />
                    {cand.compatibilityScore}%
                  </span>
                </div>

                <div className="flex flex-wrap gap-1.5 text-[11px]">
                  {cand.sharedDisciplines.map((d) => (
                    <span
                      key={d}
                      className="rounded-full bg-[#1E223D]/8 px-2.5 py-0.5 font-semibold text-[#1E223D]"
                    >
                      {d}
                    </span>
                  ))}
                  <span className="rounded-full bg-[#F54F1B]/20 px-2.5 py-0.5 font-semibold text-[#1E223D]">
                    Écart niveau : {cand.levelGap} pts
                  </span>
                </div>

                <p className="text-xs text-slate-500">
                  Créneau idéal : <strong className="text-[#1E223D]">{cand.suggestedSlot}</strong> le{' '}
                  {formatDateShort(selectedDate)}
                </p>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() =>
                    onCreateMatchProposal({
                      clubId: cand.member.clubId,
                      discipline,
                      creatorMemberId: me.id,
                      creatorName: me.fullName,
                      partnerMemberId: cand.member.id,
                      partnerName: cand.member.fullName,
                      date: selectedDate,
                      timeSlot: cand.suggestedSlot,
                      compatibilityScore: cand.compatibilityScore,
                    })
                  }
                  className="btn-amber w-full inline-flex min-h-[40px] items-center justify-center gap-2 rounded-full bg-[#F54F1B] px-4 text-xs font-bold text-[#1E223D] hover:bg-[#e04413] cursor-pointer"
                >
                  <Swords className="h-4 w-4" />
                  Proposer un match
                </button>
              </div>
            </article>
          );
        })}
      </div>

      <section className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#1E223D]/10 text-[#1E223D]">
              <Handshake className="h-5 w-5" />
            </div>
            <div>
              <h3 className="font-bold text-[#1E223D]">Matchs proposés ({proposals.length})</h3>
              <p className="text-xs text-slate-500">Confirmez vos rencontres en 1 clic</p>
            </div>
          </div>
          <label className="flex items-center gap-2 text-xs font-semibold text-slate-600">
            <span>Date souhaitée :</span>
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs outline-none focus:border-[#1E223D]"
            />
          </label>
        </div>

        {proposals.length === 0 ? (
          <p className="rounded-2xl bg-slate-50 px-4 py-6 text-center text-sm text-slate-500">
            Aucun match proposé pour l’instant. Choisissez un partenaire compatible ci-dessus !
          </p>
        ) : (
          <div className="space-y-2.5">
            {proposals.map((p) => (
              <div
                key={p.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 px-4 py-3"
              >
                <div>
                  <p className="text-sm font-bold text-[#1E223D]">
                    {p.creatorName} <span className="text-[#F54F1B]">vs</span> {p.partnerName}
                  </p>
                  <p className="text-xs text-slate-500">
                    {p.discipline} · {formatDateShort(p.date)} à {p.timeSlot} · Compatibilité{' '}
                    {p.compatibilityScore}%
                  </p>
                </div>
                {p.status === 'confirme' ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Confirmé
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => onConfirmMatchProposal(p.id)}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#1E223D] px-3.5 py-1.5 text-xs font-bold text-white hover:bg-[#343b67] cursor-pointer"
                  >
                    <CalendarCheck className="h-3.5 w-3.5 text-[#F54F1B]" />
                    Confirmer
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
