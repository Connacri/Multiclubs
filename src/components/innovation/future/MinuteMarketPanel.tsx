import { useMemo, useState } from 'react';
import {
  ArrowDownRight,
  Clock,
  Coins,
  Plus,
  Sparkles,
  TrendingDown,
  CheckCircle2,
  Repeat2,
} from 'lucide-react';
import type { Club, Discipline, Member } from '../../../types/pulseclub';
import type { MinuteOffer } from '../../../utils/worldFirstLab';

import { useDisciplineCatalog } from '../../../hooks/useDisciplineCatalog';
import { useSyncClubId } from '../../../hooks/useSyncClubId';
interface MinuteMarketPanelProps {
  offers: MinuteOffer[];
  clubs: Club[];
  activeMember?: Member;
  savedMinutesTotal: number;
  savedValueDzd: number;
  onPublishOffer: (offer: Omit<MinuteOffer, 'id' | 'createdAt' | 'status'>) => void;
  onClaimOffer: (offerId: string) => void;
  onTickDutchAuction: () => void;
}

export function MinuteMarketPanel({
  offers,
  clubs,
  activeMember,
  savedMinutesTotal,
  savedValueDzd,
  onPublishOffer,
  onClaimOffer,
  onTickDutchAuction,
}: MinuteMarketPanelProps) {
  const disciplineOptions = useDisciplineCatalog();
  const [discipline, setDiscipline] = useState<Discipline>('');
  const [clubId, setClubId] = useState(clubs[0]?.id || '');
  useSyncClubId(clubs, clubId, setClubId);
  const [minutes, setMinutes] = useState(45);
  const [baseValueDzd, setBaseValueDzd] = useState(1000);
  const [reason, setReason] = useState<MinuteOffer['reason']>('Imprévu');

  const openCount = useMemo(() => offers.filter((o) => o.status === 'open').length, [offers]);
  const clubName = (id: string) => clubs.find((c) => c.id === id)?.name || 'Club';

  const handlePublish = (e: React.FormEvent) => {
    e.preventDefault();
    if (!discipline) return;
    onPublishOffer({
      sellerMemberId: activeMember?.id || 'guest',
      sellerName: activeMember ? activeMember.fullName : 'Membre PulseClub',
      clubId,
      discipline,
      minutes,
      baseValueDzd,
      decayPct: 10,
      expiresInHours: 6,
      reason,
    });
  };

  return (
    <div className="space-y-5">
      <div className="rounded-3xl bg-gradient-to-br from-[#1E223D] to-[#1D5B6E] p-5 sm:p-6 text-white shadow-lg">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-1.5 max-w-2xl">
            <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest text-[#F54F1B]">
              <Sparkles className="h-3.5 w-3.5" />
              Inédit mondial · Enchère hollandaise inversée
            </p>
            <h3 className="font-display text-xl sm:text-2xl font-extrabold">
              Bourse des Minutes Dormantes
            </h3>
            <p className="text-xs sm:text-sm text-white/80">
              Un empêchement ? Cède tes minutes d’abonnement au lieu de les perdre. Plus l’heure
              approche, plus la remise grimpe automatiquement jusqu’à ce qu’un membre les sauve.
            </p>
          </div>
          <div className="grid grid-cols-3 gap-2.5 shrink-0">
            <div className="rounded-2xl bg-white/10 px-3.5 py-2.5 text-center backdrop-blur-sm">
              <p className="text-lg font-extrabold tabular-nums text-[#F54F1B]">{openCount}</p>
              <p className="text-[11px] uppercase tracking-wider text-white/75">Offres live</p>
            </div>
            <div className="rounded-2xl bg-white/10 px-3.5 py-2.5 text-center backdrop-blur-sm">
              <p className="text-lg font-extrabold tabular-nums">{savedMinutesTotal}</p>
              <p className="text-[11px] uppercase tracking-wider text-white/75">Min. sauvées</p>
            </div>
            <div className="rounded-2xl bg-white/10 px-3.5 py-2.5 text-center backdrop-blur-sm">
              <p className="text-lg font-extrabold tabular-nums">
                {savedValueDzd.toLocaleString('fr-FR')}
              </p>
              <p className="text-[11px] uppercase tracking-wider text-white/75">DZD sauvés</p>
            </div>
          </div>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-12">
        {/* Publish form */}
        <form
          onSubmit={handlePublish}
          className="lg:col-span-4 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-[#1e223d] space-y-4"
        >
          <div className="flex items-center gap-2 text-[#1E223D] dark:text-white">
            <Plus className="h-4 w-4 text-[#F54F1B]" />
            <h4 className="font-display text-base font-bold">Céder un créneau dormant</h4>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="field-label">Discipline</label>
              <select
                value={discipline}
                onChange={(e) => setDiscipline(e.target.value as Discipline)}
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
              <label className="field-label">Motif</label>
              <select
                value={reason}
                onChange={(e) => setReason(e.target.value as MinuteOffer['reason'])}
                className="field-select text-sm"
              >
                <option value="Imprévu">Imprévu</option>
                <option value="Voyage">Voyage</option>
                <option value="Examens">Examens</option>
                <option value="Récupération">Récupération</option>
              </select>
            </div>
          </div>

          <div>
            <label className="field-label">Club</label>
            <select
              value={clubId}
              onChange={(e) => setClubId(e.target.value)}
              className="field-select text-sm"
            >
              {clubs.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="field-label">Minutes ({minutes})</label>
              <input
                type="number"
                min={15}
                max={180}
                step={15}
                value={minutes}
                onChange={(e) => setMinutes(Number(e.target.value) || 30)}
                className="field-input text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="field-label">Valeur (DZD)</label>
              <input
                type="number"
                min={300}
                max={8000}
                step={50}
                value={baseValueDzd}
                onChange={(e) => setBaseValueDzd(Number(e.target.value) || 800)}
                className="field-input text-sm tabular-nums"
              />
            </div>
          </div>

          <button
            type="submit"
            className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-[#1E223D] px-4 py-3 text-sm font-bold text-white shadow-sm hover:bg-[#343B67] cursor-pointer"
          >
            <Repeat2 className="h-4 w-4 text-[#F54F1B]" />
            Publier sur la bourse
          </button>

          <button
            type="button"
            onClick={onTickDutchAuction}
            className="w-full inline-flex items-center justify-center gap-2 rounded-2xl border border-[#F54F1B]/60 bg-[#F4EAD7] px-4 py-2.5 text-xs font-bold text-[#1E223D] hover:bg-[#E6D5B7] dark:bg-[#F54F1B]/15 dark:text-[#F54F1B] cursor-pointer"
          >
            <TrendingDown className="h-4 w-4" />
            Simuler +1h (baisse hollandaise -10%)
          </button>
        </form>

        {/* Live offers */}
        <div className="lg:col-span-8 space-y-3">
          {offers.map((offer) => {
            const currentPrice = Math.round(offer.baseValueDzd * (1 - offer.decayPct / 100));
            const isOpen = offer.status === 'open';
            return (
              <div
                key={offer.id}
                className={`rounded-3xl border p-4 sm:p-5 transition ${
                  isOpen
                    ? 'border-slate-200 bg-white dark:border-white/10 dark:bg-[#1e223d]'
                    : 'border-emerald-200/70 bg-emerald-50/60 dark:border-emerald-500/20 dark:bg-emerald-950/20'
                }`}
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-lg bg-[#1E223D] px-2.5 py-0.5 text-[11px] font-bold text-white">
                        {offer.discipline}
                      </span>
                      <span className="rounded-lg bg-[#F4EAD7] px-2 py-0.5 text-[11px] font-bold text-[#1E223D] dark:bg-[#F54F1B]/20 dark:text-[#F54F1B]">
                        {offer.minutes} min
                      </span>
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                        <Clock className="h-3 w-3" />
                        Expire dans {offer.expiresInHours}h · {offer.reason}
                      </span>
                    </div>
                    <p className="text-sm font-bold text-[#1E223D] dark:text-white">
                      {offer.sellerName}{' '}
                      <span className="font-normal text-slate-500 dark:text-slate-400">
                        · {clubName(offer.clubId)}
                      </span>
                    </p>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <span className="text-xs line-through text-slate-400 tabular-nums">
                          {offer.baseValueDzd} DZD
                        </span>
                        <span className="inline-flex items-center gap-0.5 rounded-md bg-rose-500/15 px-1.5 py-0.5 text-[11px] font-bold text-rose-700 dark:text-rose-300 tabular-nums">
                          <ArrowDownRight className="h-3 w-3" />-{offer.decayPct}%
                        </span>
                      </div>
                      <p className="font-display text-lg font-extrabold text-[#1E223D] dark:text-[#F54F1B] tabular-nums">
                        {currentPrice} DZD
                      </p>
                    </div>

                    {isOpen ? (
                      <button
                        type="button"
                        onClick={() => onClaimOffer(offer.id)}
                        className="inline-flex items-center gap-1.5 rounded-2xl bg-[#F54F1B] px-4 py-2.5 text-xs font-extrabold text-[#1E223D] hover:bg-[#F87447] cursor-pointer shrink-0"
                      >
                        <Coins className="h-3.5 w-3.5" />
                        Sauver
                      </button>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 rounded-2xl bg-emerald-600/15 px-3 py-2 text-xs font-bold text-emerald-700 dark:text-emerald-300 shrink-0">
                        <CheckCircle2 className="h-4 w-4" />
                        Pris par {offer.claimedByName}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
