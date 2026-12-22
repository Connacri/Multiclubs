import { useMemo, useState } from 'react';
import { Flame, Percent, Sparkles, TrendingUp, Zap } from 'lucide-react';
import type { HappyHourConfig, PulseClubDatabase } from '../../types/pulseclub';
import { computeWeeklyHeatmap } from '../../utils/innovationInsights';
import { formatCurrency } from '../../utils/logic';
import { useSyncClubId } from '../../hooks/useSyncClubId';

interface HeatmapHappyHourPanelProps {
  db: PulseClubDatabase;
  canEditHappyHour: boolean;
  onUpdateHappyHour: (cfg: HappyHourConfig) => void;
}

export function HeatmapHappyHourPanel({
  db,
  canEditHappyHour,
  onUpdateHappyHour,
}: HeatmapHappyHourPanelProps) {
  const [selectedClubId, setSelectedClubId] = useState(db.clubs[0]?.id || '');
  useSyncClubId(db.clubs, selectedClubId, setSelectedClubId);
  const currentCfg: HappyHourConfig = db.happyHourConfig || {
    enabled: true,
    discountPercent: 20,
    pointsMultiplier: 2,
    maxOccupancyThreshold: 35,
    windowsLabel: 'Lun–Jeu · 14h–16h30',
  };

  const [avgTicket, setAvgTicket] = useState(1800);
  const [expectedExtraBookings, setExpectedExtraBookings] = useState(18);

  const heatmap = useMemo(
    () => computeWeeklyHeatmap(db, selectedClubId),
    [db, selectedClubId]
  );

  const projectedMonthlyRevenue = useMemo(() => {
    const netUnitPrice = currentCfg.enabled
      ? avgTicket * (1 - currentCfg.discountPercent / 100)
      : avgTicket;
    return Math.round(netUnitPrice * expectedExtraBookings * 4);
  }, [avgTicket, expectedExtraBookings, currentCfg]);

  return (
    <div className="space-y-6">
      {/* Heatmap 7j x 15h */}
      <section className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="font-display text-lg font-bold text-[#1E223D] flex items-center gap-2">
              <Flame className="h-5 w-5 text-[#F54F1B]" />
              Carte thermique d’affluence (7 j × 15 h)
            </h3>
            <p className="text-xs text-slate-500">
              {heatmap.calmestCount} créneaux calmes (&lt; 35 %) identifiés cette semaine.
            </p>
          </div>
          <select
            value={selectedClubId}
            onChange={(e) => setSelectedClubId(e.target.value)}
            className="rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold text-[#1E223D] outline-none focus:border-[#1E223D]"
          >
            {db.clubs.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        <div className="overflow-x-auto pb-1">
          <div className="min-w-[640px]">
            <div className="grid grid-cols-[44px_repeat(15,minmax(0,1fr))] gap-1 text-[11px] font-bold text-slate-400 mb-1.5">
              <div />
              {heatmap.hours.map((h) => (
                <div key={h} className="text-center">
                  {h}h
                </div>
              ))}
            </div>
            <div className="space-y-1">
              {heatmap.days.map((dayLabel, dIdx) => (
                <div key={dayLabel} className="grid grid-cols-[44px_repeat(15,minmax(0,1fr))] gap-1 items-center">
                  <div className="text-xs font-bold text-[#1E223D] pr-1">{dayLabel}</div>
                  {heatmap.hours.map((h) => {
                    const cell = heatmap.cells.find(
                      (c) => c.dayIndex === dIdx && c.hour === h
                    );
                    const pct = cell?.percent ?? 0;
                    const colorClass =
                      cell?.level === 'sature'
                        ? 'bg-rose-500 text-white'
                        : cell?.level === 'charge'
                        ? 'bg-[#F54F1B] text-[#1E223D]'
                        : cell?.level === 'fluide'
                        ? 'bg-sky-200 text-[#1E223D]'
                        : 'bg-emerald-100 text-emerald-900';
                    const isHappy = currentCfg.enabled && pct <= currentCfg.maxOccupancyThreshold;
                    return (
                      <div
                        key={`${dIdx}-${h}`}
                        title={`${dayLabel} ${h}h : ${pct}% d'affluence${isHappy ? ' (Happy Hour)' : ''}`}
                        className={`flex h-7 items-center justify-center rounded-md text-[11px] font-bold transition ${colorClass} ${
                          isHappy ? 'ring-1 ring-emerald-500/70' : ''
                        }`}
                      >
                        {pct}
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-[11px] font-semibold text-slate-600 pt-1">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 rounded bg-emerald-100 ring-1 ring-emerald-400" />
            Calme (&lt;35%)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 rounded bg-sky-200" />
            Fluide (35–55%)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 rounded bg-[#F54F1B]" />
            Chargé (56–77%)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 rounded bg-rose-500" />
            Saturé (78%+)
          </span>
        </div>
      </section>

      {/* Happy Hour Dynamic Pricing + Revenue Simulator */}
      <section className="rounded-3xl bg-[#1E223D] p-6 text-white shadow-lg space-y-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-[#F54F1B]">
              <Zap className="h-4 w-4" />
              Tarification dynamique « Happy Hour »
            </p>
            <h3 className="mt-1 font-display text-xl font-bold">
              {currentCfg.enabled
                ? `Active : -${currentCfg.discountPercent}% · ×${currentCfg.pointsMultiplier} pts fidélité`
                : 'Offre Happy Hour actuellement en pause'}
            </h3>
            <p className="text-xs text-white/75">
              Appliquée sur les créneaux &lt; {currentCfg.maxOccupancyThreshold}% d’affluence ({currentCfg.windowsLabel}).
            </p>
          </div>
          {canEditHappyHour && (
            <button
              type="button"
              onClick={() => onUpdateHappyHour({ ...currentCfg, enabled: !currentCfg.enabled })}
              className={`min-h-[42px] rounded-full px-5 text-xs font-bold cursor-pointer transition ${
                currentCfg.enabled
                  ? 'bg-white/15 text-white hover:bg-white/25'
                  : 'bg-[#F54F1B] text-[#1E223D] hover:bg-[#e04413]'
              }`}
            >
              {currentCfg.enabled ? 'Mettre en pause' : 'Activer Happy Hour'}
            </button>
          )}
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          <div className="rounded-2xl bg-white/10 p-4 space-y-2">
            <label className="flex items-center gap-1.5 text-xs font-semibold text-white/80">
              <Percent className="h-3.5 w-3.5 text-[#F54F1B]" />
              Remise heures creuses (%)
            </label>
            <input
              type="range"
              min={5}
              max={40}
              step={5}
              disabled={!canEditHappyHour}
              value={currentCfg.discountPercent}
              onChange={(e) =>
                onUpdateHappyHour({
                  ...currentCfg,
                  discountPercent: Number(e.target.value),
                })
              }
              className="w-full accent-[#F54F1B]"
            />
            <div className="font-mono text-lg font-extrabold text-[#F54F1B]">
              -{currentCfg.discountPercent}%
            </div>
          </div>

          <div className="rounded-2xl bg-white/10 p-4 space-y-2">
            <label className="flex items-center gap-1.5 text-xs font-semibold text-white/80">
              <Sparkles className="h-3.5 w-3.5 text-[#F54F1B]" />
              Séances suppl. / semaine (simu.)
            </label>
            <input
              type="range"
              min={5}
              max={80}
              step={1}
              value={expectedExtraBookings}
              onChange={(e) => setExpectedExtraBookings(Number(e.target.value))}
              className="w-full accent-[#F54F1B]"
            />
            <div className="flex items-center justify-between text-sm font-mono font-bold">
              <span>{expectedExtraBookings} résa/sem</span>
              <input
                type="number"
                min={500}
                step={100}
                value={avgTicket}
                onChange={(e) => setAvgTicket(Number(e.target.value) || 1000)}
                className="w-24 rounded-lg bg-white/15 px-2 py-1 text-right text-xs text-white outline-none"
                title="Panier moyen"
              />
            </div>
          </div>

          <div className="rounded-2xl bg-[#F54F1B] p-4 text-[#1E223D] flex flex-col justify-between">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider">
              <TrendingUp className="h-4 w-4" />
              Gain mensuel simulé
            </span>
            <div className="font-display text-2xl font-extrabold font-mono mt-2">
              +{formatCurrency(projectedMonthlyRevenue, db.settings.currency)}
            </div>
            <span className="text-[11px] font-semibold opacity-80">
              Sur la base de ×{currentCfg.pointsMultiplier} pts fidélité
            </span>
          </div>
        </div>
      </section>
    </div>
  );
}
