import { useMemo, useState } from 'react';
import { CheckCircle2, HeartHandshake, Scale, Sparkles, TrendingDown } from 'lucide-react';
import type { Club, Member } from '../../../types/pulseclub';
import {
  computeFairPriceDiscount,
  type MentorSessionLog,
} from '../../../utils/futureLabV3';

interface FairPricePanelProps {
  logs: MentorSessionLog[];
  clubs: Club[];
  activeMember?: Member;
  onLogMentorSession: (log: Omit<MentorSessionLog, 'id' | 'createdAt'>) => void;
}

export function FairPricePanel({
  logs,
  clubs,
  activeMember,
  onLogMentorSession,
}: FairPricePanelProps) {
  const [basePrice, setBasePrice] = useState(1400);
  const [offPeak, setOffPeak] = useState(true);
  const [partnerType, setPartnerType] = useState<MentorSessionLog['partnerType']>('Débutant');
  const [studentOrSenior, setStudentOrSenior] = useState(false);

  const calc = useMemo(
    () =>
      computeFairPriceDiscount({
        offPeak,
        partnerType,
        studentOrSenior,
        basePriceDzd: basePrice,
      }),
    [offPeak, partnerType, studentOrSenior, basePrice]
  );

  const totalSaved = logs.reduce((s, l) => s + l.savingsDzd, 0);

  return (
    <div className="space-y-5">
      <div className="rounded-3xl bg-gradient-to-br from-[#14404E] to-[#1E5E70] p-5 sm:p-6 text-white shadow-lg">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-1.5 max-w-2xl">
            <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest text-[#F5AA46]">
              <Sparkles className="h-3.5 w-3.5" />
              Inédit mondial · Anti-surge pricing solidaire
            </p>
            <h3 className="font-display text-xl sm:text-2xl font-extrabold">
              Tarif Équitable Dynamique
            </h3>
            <p className="text-xs sm:text-sm text-white/80">
              Au lieu d’augmenter les prix aux heures de pointe, PulseClub baisse ton tarif dès que tu
              joues avec un débutant, un senior ou en heure solidaire !
            </p>
          </div>
          <div className="rounded-2xl bg-white/10 px-4 py-3 text-center backdrop-blur-sm shrink-0">
            <p className="text-xl font-extrabold text-[#F5AA46] tabular-nums">
              {totalSaved.toLocaleString('fr-FR')} DZD
            </p>
            <p className="text-[10px] uppercase tracking-wider text-white/75">
              Économisés solidairement
            </p>
          </div>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-12">
        {/* Simulator */}
        <div className="lg:col-span-7 rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm dark:border-white/10 dark:bg-[#112831] space-y-4">
          <h4 className="inline-flex items-center gap-2 font-display text-base font-bold text-[#14404E] dark:text-white">
            <Scale className="h-4 w-4 text-[#F5AA46]" />
            Simulateur transparent de remise équitable
          </h4>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="field-label">Prix normal de la séance (DZD)</label>
              <input
                type="number"
                min={500}
                max={6000}
                step={100}
                value={basePrice}
                onChange={(e) => setBasePrice(Number(e.target.value) || 1200)}
                className="field-input text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="field-label">Partenaire accompagné</label>
              <select
                value={partnerType}
                onChange={(e) => setPartnerType(e.target.value as MentorSessionLog['partnerType'])}
                className="field-select text-sm"
              >
                <option value="Débutant">Débutant (-15%)</option>
                <option value="Senior">Senior (-20%)</option>
                <option value="Étudiant">Étudiant (-10%)</option>
                <option value="Duo mixte">Duo mixte (-10%)</option>
              </select>
            </div>
          </div>

          <div className="grid gap-2.5 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => setOffPeak((v) => !v)}
              className={`flex items-center justify-between rounded-2xl border p-3.5 text-xs font-bold transition cursor-pointer ${
                offPeak
                  ? 'border-emerald-400 bg-emerald-50 text-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-200'
                  : 'border-slate-200 bg-slate-50 text-slate-600 dark:border-white/10 dark:bg-white/5 dark:text-slate-300'
              }`}
            >
              <span>Heures creuses solidaires</span>
              <span className="tabular-nums">-15%</span>
            </button>
            <button
              type="button"
              onClick={() => setStudentOrSenior((v) => !v)}
              className={`flex items-center justify-between rounded-2xl border p-3.5 text-xs font-bold transition cursor-pointer ${
                studentOrSenior
                  ? 'border-emerald-400 bg-emerald-50 text-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-200'
                  : 'border-slate-200 bg-slate-50 text-slate-600 dark:border-white/10 dark:bg-white/5 dark:text-slate-300'
              }`}
            >
              <span>Profil étudiant / senior</span>
              <span className="tabular-nums">-10%</span>
            </button>
          </div>

          <div className="rounded-2xl bg-[#FFF8F0] border border-[#F5AA46]/35 p-4 dark:bg-[#F5AA46]/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Tarif solidaire appliqué (plafonné à -45%)
              </p>
              <div className="flex items-baseline gap-2 mt-0.5">
                <span className="font-display text-3xl font-extrabold text-[#14404E] dark:text-[#F5AA46] font-mono tabular-nums">
                  {calc.finalPriceDzd} DZD
                </span>
                <span className="text-xs line-through text-slate-400 tabular-nums">
                  {basePrice} DZD
                </span>
                <span className="inline-flex items-center gap-0.5 text-xs font-extrabold text-emerald-700 dark:text-emerald-300 tabular-nums">
                  <TrendingDown className="h-3.5 w-3.5" />-{calc.pct}%
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={() =>
                onLogMentorSession({
                  mentorName: activeMember?.fullName || 'Membre solidaire',
                  clubId: activeMember?.clubId || clubs[0]?.id || 'club-centre',
                  partnerType,
                  discountEarnedPct: calc.pct,
                  savingsDzd: calc.savingsDzd,
                })
              }
              className="btn-amber min-h-[46px] inline-flex items-center justify-center gap-2 rounded-2xl bg-[#F5AA46] px-5 text-xs font-extrabold text-[#14404E] shrink-0 cursor-pointer"
            >
              <HeartHandshake className="h-4 w-4" />
              Valider ce créneau solidaire
            </button>
          </div>

          <ul className="space-y-1 text-xs text-slate-600 dark:text-slate-300">
            {calc.reasons.map((r, i) => (
              <li key={i} className="flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                {r}
              </li>
            ))}
          </ul>
        </div>

        {/* History */}
        <div className="lg:col-span-5 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-[#112831] space-y-3">
          <h4 className="font-display text-base font-bold text-[#14404E] dark:text-white">
            Sessions équitables récentes
          </h4>
          <div className="space-y-2.5">
            {logs.slice(0, 6).map((l) => (
              <div
                key={l.id}
                className="flex items-center justify-between gap-2 rounded-2xl bg-slate-50 px-3.5 py-2.5 dark:bg-white/5"
              >
                <div className="min-w-0">
                  <p className="text-xs font-bold text-[#14404E] dark:text-white truncate">
                    {l.mentorName} · {l.partnerType}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Remise -{l.discountEarnedPct}%
                  </p>
                </div>
                <span className="font-mono text-xs font-extrabold text-emerald-700 dark:text-emerald-300 tabular-nums shrink-0">
                  -{l.savingsDzd} DZD
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
