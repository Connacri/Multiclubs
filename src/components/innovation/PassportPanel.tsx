import { useMemo } from 'react';
import { Award, CheckCircle2, MapPin, Stamp } from 'lucide-react';
import type { Member, PulseClubDatabase } from '../../types/pulseclub';
import { computePassportProgress } from '../../utils/innovationInsights';

interface PassportPanelProps {
  db: PulseClubDatabase;
  activeMember?: Member;
  onClaimTier: (tierId: string, title: string, rewardPts: number) => void;
}

export function PassportPanel({
  db,
  activeMember,
  onClaimTier,
}: PassportPanelProps) {
  const passport = useMemo(
    () => computePassportProgress(db, activeMember),
    [db, activeMember]
  );

  return (
    <div className="space-y-6">
      <div className="rounded-3xl bg-[#14404E] p-6 text-white shadow-lg flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-[#F5AA46]">
            <Stamp className="h-4 w-4" />
            Passeport Tournée Multi-Clubs
          </p>
          <h3 className="mt-1 font-display text-2xl font-bold">
            {passport.visitedIds.length} / {passport.totalClubs} clubs tamponnés
          </h3>
          <p className="text-xs text-white/75 mt-1">
            Chaque passage validé dans un nouveau club du réseau débloque un tampon et des récompenses exclusives.
          </p>
        </div>
        <div className="w-full sm:w-44 space-y-1.5">
          <div className="flex justify-between text-xs font-bold">
            <span>Progression</span>
            <span className="text-[#F5AA46]">{passport.completionPercent}%</span>
          </div>
          <div className="h-3 overflow-hidden rounded-full bg-white/15">
            <div
              className="h-full rounded-full bg-[#F5AA46] transition-all"
              style={{ width: `${passport.completionPercent}%` }}
            />
          </div>
        </div>
      </div>

      {/* Stamp Book */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {passport.stamps.map((stamp) => (
          <div
            key={stamp.clubId}
            className={`rounded-3xl border-2 p-5 transition ${
              stamp.visited
                ? 'border-emerald-400 bg-emerald-50/50'
                : 'border-dashed border-slate-300 bg-white opacity-80'
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <h4 className="font-display text-base font-bold text-[#14404E]">
                  {stamp.clubName}
                </h4>
                <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                  <MapPin className="h-3 w-3 text-[#F5AA46]" />
                  {stamp.city}
                </p>
              </div>
              <div
                className={`flex h-12 w-12 items-center justify-center rounded-full border-2 font-extrabold text-[11px] uppercase tracking-wider -rotate-12 ${
                  stamp.visited
                    ? 'border-emerald-600 bg-emerald-100 text-emerald-800'
                    : 'border-slate-300 bg-slate-100 text-slate-400'
                }`}
              >
                {stamp.visited ? 'VISITÉ' : 'À FAIRE'}
              </div>
            </div>
            <p className="mt-4 text-xs font-semibold text-slate-600">
              {stamp.visited
                ? `${stamp.visitsCount} passage(s) validé(s)`
                : 'Scannez votre Pass QR dans ce club pour tamponner.'}
            </p>
          </div>
        ))}
      </div>

      {/* Reward Tiers */}
      <div className="grid gap-4 md:grid-cols-3">
        {passport.tiers.map((tier) => (
          <div
            key={tier.id}
            className="flex flex-col justify-between rounded-3xl border border-slate-200 bg-white p-5 shadow-sm"
          >
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Palier : {tier.required} club{tier.required > 1 ? 's' : ''}
              </span>
              <h4 className="mt-1 font-display text-lg font-bold text-[#14404E]">
                {tier.title}
              </h4>
              <p className="mt-1 text-sm font-extrabold text-[#F5AA46]">
                +{tier.rewardPts} pts fidélité
              </p>
            </div>
            <div className="mt-4">
              {tier.claimed ? (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1.5 text-xs font-bold text-emerald-800">
                  <CheckCircle2 className="h-4 w-4" />
                  Réclamé
                </span>
              ) : tier.unlocked ? (
                <button
                  type="button"
                  onClick={() => onClaimTier(tier.id, tier.title, tier.rewardPts)}
                  className="btn-amber inline-flex items-center gap-1.5 rounded-full bg-[#F5AA46] px-4 py-2 text-xs font-bold text-[#14404E] hover:bg-[#e59a35] cursor-pointer"
                >
                  <Award className="h-4 w-4" />
                  Débloquer +{tier.rewardPts} pts
                </button>
              ) : (
                <span className="text-xs font-medium text-slate-400">Verrouillé</span>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
