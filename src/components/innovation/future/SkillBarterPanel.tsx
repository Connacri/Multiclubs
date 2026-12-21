import { useMemo, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  GitBranch,
  Plus,
  Repeat,
  Sparkles,
  Users,
} from 'lucide-react';
import type { Club, Discipline, Member } from '../../../types/pulseclub';
import {
  computeDirectBarterMatches,
  detectTriangularSwapLoops,
  type SkillBarterListing,
} from '../../../utils/worldFirstLab';

import { useDisciplineCatalog } from '../../../hooks/useDisciplineCatalog';
interface SkillBarterPanelProps {
  listings: SkillBarterListing[];
  validatedSwapCodes: string[];
  clubs: Club[];
  activeMember?: Member;
  onAddListing: (listing: Omit<SkillBarterListing, 'id' | 'createdAt' | 'status'>) => void;
  onValidateSwapCode: (code: string) => void;
}

export function SkillBarterPanel({
  listings,
  validatedSwapCodes,
  clubs,
  activeMember,
  onAddListing,
  onValidateSwapCode,
}: SkillBarterPanelProps) {
  const disciplineOptions = useDisciplineCatalog();
  const [offerDiscipline, setOfferDiscipline] = useState<Discipline>('');
  const [wantDiscipline, setWantDiscipline] = useState<Discipline>('');
  const [offerSkill, setOfferSkill] = useState('');
  const [durationMinutes, setDurationMinutes] = useState(30);

  const directMatches = useMemo(() => computeDirectBarterMatches(listings), [listings]);
  const triangularLoops = useMemo(() => detectTriangularSwapLoops(listings), [listings]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!offerSkill.trim() || !offerDiscipline || !wantDiscipline) return;
    onAddListing({
      memberId: activeMember?.id || 'guest',
      memberName: activeMember ? activeMember.fullName : 'Membre PulseClub',
      clubId: activeMember?.clubId || clubs[0]?.id || 'club-centre',
      offerDiscipline,
      offerSkill: offerSkill.trim(),
      wantDiscipline,
      durationMinutes,
    });
    setOfferSkill('');
  };

  return (
    <div className="space-y-5">
      <div className="rounded-3xl bg-gradient-to-br from-[#14404E] to-[#0E313C] p-5 sm:p-6 text-white shadow-lg">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="space-y-1.5 max-w-2xl">
            <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest text-[#F5AA46]">
              <Sparkles className="h-3.5 w-3.5" />
              Inédit mondial · Échange direct + Boucles triangulaires A → B → C
            </p>
            <h3 className="font-display text-xl sm:text-2xl font-extrabold">
              Troc de Compétences Inter-Disciplines
            </h3>
            <p className="text-xs sm:text-sm text-white/80">
              Échange 30 min de ton point fort contre une discipline que tu veux maîtriser — sans
              aucun argent. Le moteur détecte automatiquement les chaînes à 3 membres !
            </p>
          </div>
          <div className="flex gap-2.5 shrink-0">
            <div className="rounded-2xl bg-white/10 px-4 py-2.5 text-center">
              <p className="text-xl font-extrabold text-[#F5AA46] tabular-nums">
                {triangularLoops.length}
              </p>
              <p className="text-[11px] uppercase tracking-wider text-white/75">Boucles A→B→C</p>
            </div>
            <div className="rounded-2xl bg-white/10 px-4 py-2.5 text-center">
              <p className="text-xl font-extrabold tabular-nums">{directMatches.length}</p>
              <p className="text-[11px] uppercase tracking-wider text-white/75">Matchs directs</p>
            </div>
          </div>
        </div>
      </div>

      {/* Triangular loops highlight */}
      {triangularLoops.length > 0 && (
        <div className="rounded-3xl border border-[#F5AA46]/50 bg-[#FFF8F0] p-5 dark:border-[#F5AA46]/30 dark:bg-[#F5AA46]/10 space-y-3">
          <div className="flex items-center gap-2 text-[#14404E] dark:text-[#F5AA46]">
            <GitBranch className="h-5 w-5" />
            <h4 className="font-display text-base font-extrabold">
              Boucles triangulaires détectées automatiquement
            </h4>
          </div>
          <div className="grid gap-3 md:grid-cols-2">
            {triangularLoops.map((loop) => {
              const validated = validatedSwapCodes.includes(loop.exchangeCode);
              const [a, b, c] = loop.members;
              return (
                <div
                  key={loop.id}
                  className="rounded-2xl border border-[#F5AA46]/30 bg-white p-4 dark:bg-[#112831] space-y-3"
                >
                  <div className="flex flex-wrap items-center gap-1.5 text-xs font-bold text-[#14404E] dark:text-white">
                    <span className="rounded-lg bg-[#14404E] px-2 py-0.5 text-white">
                      {a.memberName.split(' ')[0]} · {a.offerDiscipline}
                    </span>
                    <ArrowRight className="h-3.5 w-3.5 text-[#F5AA46]" />
                    <span className="rounded-lg bg-[#1A5263] px-2 py-0.5 text-white">
                      {b.memberName.split(' ')[0]} · {b.offerDiscipline}
                    </span>
                    <ArrowRight className="h-3.5 w-3.5 text-[#F5AA46]" />
                    <span className="rounded-lg bg-[#22667A] px-2 py-0.5 text-white">
                      {c.memberName.split(' ')[0]} · {c.offerDiscipline}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-600 dark:text-slate-300">
                    Chacun enseigne 30 min son point fort et reçoit 30 min la discipline qu’il recherche.
                  </p>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-bold text-[#14404E] dark:text-[#F5AA46]">
                      Code: {loop.exchangeCode}
                    </span>
                    {validated ? (
                      <span className="inline-flex items-center gap-1 rounded-xl bg-emerald-600/15 px-3 py-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-300">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Validée
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onValidateSwapCode(loop.exchangeCode)}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-[#14404E] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#1A5263] cursor-pointer"
                      >
                        <Repeat className="h-3.5 w-3.5 text-[#F5AA46]" />
                        Verrouiller le troc
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div className="grid gap-5 lg:grid-cols-12">
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-4 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-[#112831] space-y-3.5"
        >
          <h4 className="inline-flex items-center gap-2 font-display text-base font-bold text-[#14404E] dark:text-white">
            <Plus className="h-4 w-4 text-[#F5AA46]" />
            Proposer un talent
          </h4>
          <div>
            <label className="field-label">J’enseigne / j’offre</label>
            <select
              value={offerDiscipline}
              onChange={(e) => setOfferDiscipline(e.target.value as Discipline)}
              className="field-select text-sm"
            >
              {disciplineOptions.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="field-label">Ma spécialité précise</label>
            <input
              type="text"
              value={offerSkill}
              onChange={(e) => setOfferSkill(e.target.value)}
              placeholder="Ex: Technique de squat, service kické..."
              className="field-input text-sm"
              required
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="field-label">Je recherche</label>
              <select
                value={wantDiscipline}
                onChange={(e) => setWantDiscipline(e.target.value as Discipline)}
                className="field-select text-sm"
              >
                {disciplineOptions.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="field-label">Durée</label>
              <select
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(Number(e.target.value))}
                className="field-select text-sm"
              >
                <option value={20}>20 min</option>
                <option value={30}>30 min</option>
                <option value={45}>45 min</option>
                <option value={60}>60 min</option>
              </select>
            </div>
          </div>
          <button
            type="submit"
            className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-[#14404E] px-4 py-3 text-sm font-bold text-white hover:bg-[#1A5263] cursor-pointer"
          >
            <Users className="h-4 w-4 text-[#F5AA46]" />
            Publier mon troc
          </button>
        </form>

        <div className="lg:col-span-8 grid gap-3 sm:grid-cols-2 content-start">
          {listings.map((item) => (
            <div
              key={item.id}
              className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm dark:border-white/10 dark:bg-[#112831] space-y-2.5"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="font-bold text-sm text-[#14404E] dark:text-white">
                  {item.memberName}
                </p>
                <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-600 dark:bg-white/10 dark:text-slate-300 tabular-nums">
                  {item.durationMinutes} min
                </span>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300">{item.offerSkill}</p>
              <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold pt-1">
                <span className="rounded-lg bg-emerald-500/15 px-2.5 py-1 text-emerald-800 dark:text-emerald-300">
                  Offre: {item.offerDiscipline}
                </span>
                <ArrowRight className="h-3 w-3 text-slate-400" />
                <span className="rounded-lg bg-[#FFF0DF] px-2.5 py-1 text-[#14404E] dark:bg-[#F5AA46]/20 dark:text-[#F5AA46]">
                  Veut: {item.wantDiscipline}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
