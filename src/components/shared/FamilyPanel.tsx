import React, { useState } from 'react';
import { Plus, QrCode, ShieldCheck, Trash2 } from 'lucide-react';
import type { CurrencyCode, FamilyMember, PrepaidCard } from '../../types/pulseclub';
import { formatCurrency } from '../../utils/logic';
import { Modal, QrBadge } from './UiPrimitives';
import { THEME_ASSETS } from '../../data/themeAssets';

interface FamilyPanelProps {
  familyMembers: FamilyMember[];
  monthlyCap: number;
  card?: PrepaidCard;
  currency: CurrencyCode;
  onAddFamilyMember: (data: {
    fullName: string;
    relation: FamilyMember['relation'];
    birthYear?: number;
  }) => void;
  onRemoveFamilyMember: (id: string) => void;
  onUpdateMonthlyCap: (cap: number) => void;
}

const RELATION_LABELS: Record<FamilyMember['relation'], string> = {
  conjoint: 'Conjoint(e)',
  enfant: 'Enfant',
  parent: 'Parent',
  fratrie: 'Frère / Sœur',
};

export function FamilyPanel({
  familyMembers,
  monthlyCap,
  card,
  currency,
  onAddFamilyMember,
  onRemoveFamilyMember,
  onUpdateMonthlyCap,
}: FamilyPanelProps) {
  const [fullName, setFullName] = useState('');
  const [relation, setRelation] = useState<FamilyMember['relation']>('conjoint');
  const [birthYear, setBirthYear] = useState('');
  const [capInput, setCapInput] = useState(String(monthlyCap));
  const [selectedQr, setSelectedQr] = useState<FamilyMember | null>(null);

  const totalSpent = familyMembers.reduce((sum, f) => sum + (f.spentThisMonth || 0), 0);
  const capPercent = monthlyCap > 0 ? Math.min(100, Math.round((totalSpent / monthlyCap) * 100)) : 0;

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim()) return;
    const yearNum = birthYear ? Number(birthYear) : undefined;
    onAddFamilyMember({
      fullName: fullName.trim(),
      relation,
      birthYear: yearNum && Number.isFinite(yearNum) ? yearNum : undefined,
    });
    setFullName('');
    setBirthYear('');
  };

  const handleSaveCap = (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(capInput);
    if (!Number.isFinite(num) || num < 0) return;
    onUpdateMonthlyCap(Math.round(num));
  };

  return (
    <section className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3.5">
          <img
            src={THEME_ASSETS.familyClub}
            alt="Famille au club PulseClub"
            referrerPolicy="no-referrer"
            className="h-16 w-20 shrink-0 rounded-2xl object-cover shadow-sm ring-1 ring-[#1E223D]/10"
          />
          <div>
            <h3 className="font-bold text-[#1E223D]">Abonnement famille &amp; solde partagé</h3>
            <p className="text-xs text-slate-500">
              Rattachez vos proches à votre carte prépayée avec plafond mensuel maîtrisé.
            </p>
          </div>
        </div>
        {card && (
          <div className="rounded-2xl bg-[#1E223D]/5 px-3.5 py-2 text-right">
            <div className="text-[11px] uppercase tracking-wider text-slate-500">Solde commun</div>
            <div className="text-sm font-extrabold text-[#1E223D]">
              {formatCurrency(card.balance, currency)}
            </div>
          </div>
        )}
      </div>

      {/* Spending Cap Progress */}
      <div className="mt-4 rounded-2xl bg-slate-50 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-[#1E223D]">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="h-4 w-4 text-emerald-600" />
            Plafond mensuel famille
          </span>
          <span>
            {formatCurrency(totalSpent, currency)} / {formatCurrency(monthlyCap, currency)} (
            {capPercent}%)
          </span>
        </div>
        <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-slate-200">
          <div
            className={`h-full rounded-full transition-all duration-300 ${
              capPercent >= 85 ? 'bg-rose-500' : 'bg-[#F54F1B]'
            }`}
            style={{ width: `${capPercent}%` }}
          />
        </div>
        <form onSubmit={handleSaveCap} className="mt-3 flex flex-wrap items-center gap-2">
          <input
            type="number"
            min="0"
            step="500"
            value={capInput}
            onChange={(e) => setCapInput(e.target.value)}
            className="w-40 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-sm outline-none focus:border-[#1E223D]"
          />
          <button
            type="submit"
            className="rounded-xl bg-[#1E223D] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#343b67]"
          >
            Mettre à jour le plafond
          </button>
        </form>
      </div>

      {/* Family Members List */}
      <div className="mt-4 space-y-2.5">
        {familyMembers.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-slate-200 px-4 py-5 text-center text-sm text-slate-500">
            Aucun proche rattaché pour l’instant. Ajoutez un membre de votre famille ci-dessous.
          </p>
        ) : (
          familyMembers.map((fm) => (
            <div
              key={fm.id}
              className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 px-4 py-3"
            >
              <div className="min-w-0">
                <div className="truncate text-sm font-bold text-[#1E223D]">{fm.fullName}</div>
                <div className="text-xs text-slate-500">
                  {RELATION_LABELS[fm.relation]}
                  {fm.birthYear ? ` · Né(e) en ${fm.birthYear}` : ''} · Code{' '}
                  <span className="font-mono font-semibold text-[#1E223D]">{fm.code}</span>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedQr(fm)}
                  className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-[#1E223D] transition hover:border-[#1E223D]"
                >
                  <QrCode className="h-3.5 w-3.5" />
                  Pass
                </button>
                <button
                  type="button"
                  onClick={() => onRemoveFamilyMember(fm.id)}
                  aria-label="Retirer ce membre"
                  className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Add Dependent Form */}
      <form onSubmit={handleAdd} className="mt-4 grid gap-2 border-t border-slate-100 pt-4 sm:grid-cols-4">
        <input
          type="text"
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          placeholder="Nom complet du proche"
          className="rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#1E223D] sm:col-span-2"
          required
        />
        <select
          value={relation}
          onChange={(e) => setRelation(e.target.value as FamilyMember['relation'])}
          className="rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#1E223D]"
        >
          <option value="conjoint">Conjoint(e)</option>
          <option value="enfant">Enfant</option>
          <option value="parent">Parent</option>
          <option value="fratrie">Frère / Sœur</option>
        </select>
        <div className="flex gap-2">
          <input
            type="number"
            min="1930"
            max="2026"
            value={birthYear}
            onChange={(e) => setBirthYear(e.target.value)}
            placeholder="Année"
            className="w-20 rounded-xl border border-slate-200 px-2.5 py-2 text-sm outline-none focus:border-[#1E223D]"
          />
          <button
            type="submit"
            className="inline-flex flex-1 items-center justify-center gap-1 rounded-xl bg-[#F54F1B] px-3 py-2 text-xs font-bold text-[#1E223D] transition hover:bg-[#e04413]"
          >
            <Plus className="h-4 w-4" />
            Lier
          </button>
        </div>
      </form>

      <Modal
        open={Boolean(selectedQr)}
        onClose={() => setSelectedQr(null)}
        title={selectedQr ? `Pass famille — ${selectedQr.fullName}` : 'Pass famille'}
      >
        {selectedQr && (
          <div className="flex flex-col items-center gap-4 py-2 text-center">
            <QrBadge code={`PULSECLUB-FAMILY:${selectedQr.code}`} size={160} />
            <div>
              <div className="font-mono text-base font-extrabold text-[#1E223D]">
                {selectedQr.code}
              </div>
              <p className="mt-1 text-xs text-slate-500">
                {RELATION_LABELS[selectedQr.relation]} · Lié au solde partagé principal
              </p>
            </div>
          </div>
        )}
      </Modal>
    </section>
  );
}
