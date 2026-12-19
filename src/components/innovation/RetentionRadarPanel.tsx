import { useMemo, useState } from 'react';
import { Gift, RefreshCw, ShieldAlert } from 'lucide-react';
import type { PulseClubDatabase } from '../../types/pulseclub';
import { computeRetentionRadar } from '../../utils/innovationInsights';
import { formatCurrency } from '../../utils/logic';

interface RetentionRadarPanelProps {
  db: PulseClubDatabase;
  onQuickRenewMember: (memberId: string, days: number) => void;
  onGrantBonusPoints: (memberId: string, points: number) => void;
}

export function RetentionRadarPanel({
  db,
  onQuickRenewMember,
  onGrantBonusPoints,
}: RetentionRadarPanelProps) {
  const [filter, setFilter] = useState<'all' | 'risque_eleve' | 'a_surveiller' | 'fidele'>('all');
  const items = useMemo(() => computeRetentionRadar(db), [db]);

  const counts = useMemo(
    () => ({
      risque_eleve: items.filter((i) => i.tier === 'risque_eleve').length,
      a_surveiller: items.filter((i) => i.tier === 'a_surveiller').length,
      fidele: items.filter((i) => i.tier === 'fidele').length,
    }),
    [items]
  );

  const visible = items.filter((i) => filter === 'all' || i.tier === filter);

  return (
    <div className="space-y-5">
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-3xl border border-rose-200 bg-rose-50/70 p-4">
          <p className="text-xs font-bold uppercase text-rose-700">Risque élevé</p>
          <p className="mt-1 font-display text-3xl font-extrabold text-rose-900">
            {counts.risque_eleve}
          </p>
        </div>
        <div className="rounded-3xl border border-amber-200 bg-amber-50/70 p-4">
          <p className="text-xs font-bold uppercase text-amber-800">À surveiller</p>
          <p className="mt-1 font-display text-3xl font-extrabold text-amber-900">
            {counts.a_surveiller}
          </p>
        </div>
        <div className="rounded-3xl border border-emerald-200 bg-emerald-50/70 p-4">
          <p className="text-xs font-bold uppercase text-emerald-800">Fidèles</p>
          <p className="mt-1 font-display text-3xl font-extrabold text-emerald-900">
            {counts.fidele}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {(
          [
            ['all', `Tous (${items.length})`],
            ['risque_eleve', `Risque élevé (${counts.risque_eleve})`],
            ['a_surveiller', `À surveiller (${counts.a_surveiller})`],
            ['fidele', `Fidèles (${counts.fidele})`],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setFilter(id)}
            className={`rounded-full px-4 py-1.5 text-xs font-bold cursor-pointer ${
              filter === id
                ? 'bg-[#14404E] text-white'
                : 'bg-white border border-slate-200 text-[#14404E] hover:bg-slate-50'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="space-y-3">
        {visible.map((row) => (
          <div
            key={row.member.id}
            className="flex flex-col gap-3 rounded-3xl border border-slate-200/80 bg-white p-4 shadow-sm lg:flex-row lg:items-center lg:justify-between"
          >
            <div className="space-y-1.5 flex-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <ShieldAlert
                  className={`h-4 w-4 shrink-0 ${
                    row.tier === 'risque_eleve'
                      ? 'text-rose-600'
                      : row.tier === 'a_surveiller'
                      ? 'text-amber-500'
                      : 'text-emerald-600'
                  }`}
                />
                <span className="font-display text-base font-bold text-[#14404E] truncate">
                  {row.member.fullName}
                </span>
                <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-600">
                  {row.clubName}
                </span>
              </div>
              <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
                <span>Présence : {row.attendanceRate}%</span>
                <span>Absences suivies : {row.consecutiveAbsences}</span>
                <span>Solde : {formatCurrency(row.cardBalance, db.settings.currency)}</span>
                <span>Échéance : {row.daysLeft >= 0 ? `${row.daysLeft} j` : 'expiré'}</span>
              </div>
              <div className="flex items-center gap-2 pt-1">
                <div className="h-2 w-36 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className={`h-full rounded-full ${
                      row.tier === 'risque_eleve'
                        ? 'bg-rose-500'
                        : row.tier === 'a_surveiller'
                        ? 'bg-amber-400'
                        : 'bg-emerald-500'
                    }`}
                    style={{ width: `${row.riskScore}%` }}
                  />
                </div>
                <span className="font-mono text-xs font-bold text-[#14404E]">
                  Risque {row.riskScore}/100
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => onGrantBonusPoints(row.member.id, 50)}
                className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#F5AA46] bg-[#F5AA46]/15 px-3.5 text-xs font-bold text-[#14404E] hover:bg-[#F5AA46]/25 cursor-pointer"
              >
                <Gift className="h-3.5 w-3.5" />
                +50 pts
              </button>
              <button
                type="button"
                onClick={() => onQuickRenewMember(row.member.id, 30)}
                className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#14404E] px-3.5 text-xs font-bold text-white hover:bg-[#1a5263] cursor-pointer"
              >
                <RefreshCw className="h-3.5 w-3.5 text-[#F5AA46]" />
                Prolonger +30 j
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
