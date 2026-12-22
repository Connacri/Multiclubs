import { useState } from 'react';
import { CheckCircle2, KeyRound, PackageCheck, ShieldCheck } from 'lucide-react';
import type { Club, Member } from '../../../types/pulseclub';
import type { TrustLoanItem } from '../../../utils/futureLabV4';
import { useSyncClubId } from '../../../hooks/useSyncClubId';

interface TrustVaultPanelProps {
  items: TrustLoanItem[];
  trustScore: number;
  clubs: Club[];
  activeMember?: Member;
  onAddItem: (item: Pick<TrustLoanItem, 'itemName' | 'category' | 'clubId' | 'ownerName'>) => void;
  onBorrowItem: (itemId: string) => void;
  onReturnItem: (itemId: string) => void;
}

export function TrustVaultPanel({
  items,
  trustScore,
  clubs,
  activeMember,
  onAddItem,
  onBorrowItem,
  onReturnItem,
}: TrustVaultPanelProps) {
  const [itemName, setItemName] = useState('');
  const [category, setCategory] = useState<TrustLoanItem['category']>('Force / Grip');
  const [clubId, setClubId] = useState(clubs[0]?.id || '');
  useSyncClubId(clubs, clubId, setClubId);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!itemName.trim()) return;
    onAddItem({
      itemName: itemName.trim(),
      category,
      clubId: clubId || clubs[0]?.id || 'club-1',
      ownerName: activeMember?.fullName || 'Membre PulseClub',
    });
    setItemName('');
  };

  const clubName = (id: string) => clubs.find((c) => c.id === id)?.name || 'Club';

  return (
    <div className="grid gap-5 lg:grid-cols-5">
      <form
        onSubmit={handleAdd}
        className="lg:col-span-2 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-[#1e223d] space-y-4"
      >
        <div>
          <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#F54F1B]">
            <ShieldCheck className="h-3.5 w-3.5" />
            Première mondiale · v4
          </p>
          <h3 className="font-display text-lg font-extrabold text-[#1E223D] dark:text-white">
            Coffre de Prêt Mutuel
          </h3>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
            Partagez magnésie, balles, corde à sauter ou rouleau sans caution grâce au code casier éphémère à 4 chiffres.
          </p>
        </div>

        <div className="rounded-2xl bg-[#1E223D] p-4 text-white flex items-center justify-between">
          <div>
            <p className="text-[11px] uppercase tracking-wider text-white/70 font-bold">
              Indice de confiance
            </p>
            <p className="font-display text-2xl font-extrabold tabular-nums text-[#F54F1B]">
              {trustScore}%
            </p>
          </div>
          <PackageCheck className="h-8 w-8 text-[#F54F1B]" />
        </div>

        <label className="block space-y-1">
          <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300">
            Objet à prêter
          </span>
          <input
            type="text"
            value={itemName}
            onChange={(e) => setItemName(e.target.value)}
            placeholder="Ex: Corde à sauter speed, genouillères..."
            className="field-input text-sm"
            required
          />
        </label>

        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block space-y-1">
            <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300">Catégorie</span>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as TrustLoanItem['category'])}
              className="field-select text-sm"
            >
              <option value="Force / Grip">Force / Grip</option>
              <option value="Raquette / Balles">Raquette / Balles</option>
              <option value="Récupération">Récupération</option>
              <option value="Accessoire">Accessoire</option>
            </select>
          </label>
          <label className="block space-y-1">
            <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300">Club</span>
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
          </label>
        </div>

        <button
          type="submit"
          className="w-full rounded-2xl bg-[#F54F1B] px-4 py-2.5 text-sm font-extrabold text-[#1E223D] hover:bg-[#F87447] transition cursor-pointer"
        >
          Déposer dans le coffre
        </button>
      </form>

      <div className="lg:col-span-3 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-[#1e223d] space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h4 className="font-display text-base font-extrabold text-[#1E223D] dark:text-white">
            Équipements disponibles au prêt
          </h4>
          <span className="text-xs font-bold text-slate-500 dark:text-slate-400 tabular-nums">
            {items.length} objets
          </span>
        </div>

        <div className="space-y-3">
          {items.map((item) => (
            <div
              key={item.id}
              className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 dark:border-white/10 dark:bg-white/5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-bold text-sm text-[#1E223D] dark:text-white">
                    {item.itemName}
                  </span>
                  <span className="rounded-full bg-slate-200/70 px-2 py-0.5 text-[11px] font-bold text-slate-700 dark:bg-white/10 dark:text-slate-200">
                    {item.category}
                  </span>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  {clubName(item.clubId)} · {item.ownerName}
                </p>
                <p className="inline-flex items-center gap-1 text-[11px] font-bold text-[#1E223D] dark:text-[#F54F1B] tabular-nums">
                  <KeyRound className="h-3.5 w-3.5" />
                  Code casier : #{item.lockerCode}
                </p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {item.status === 'disponible' ? (
                  <button
                    type="button"
                    onClick={() => onBorrowItem(item.id)}
                    className="rounded-xl bg-[#1E223D] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#343B67] cursor-pointer"
                  >
                    Emprunter
                  </button>
                ) : item.status === 'emprunte' ? (
                  <button
                    type="button"
                    onClick={() => onReturnItem(item.id)}
                    className="rounded-xl bg-amber-500 px-3.5 py-2 text-xs font-bold text-[#1E223D] hover:bg-amber-400 cursor-pointer"
                  >
                    Marquer rendu
                  </button>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-xl bg-emerald-500/15 px-3 py-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-300">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Rendu
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
