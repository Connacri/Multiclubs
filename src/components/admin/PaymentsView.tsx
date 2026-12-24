import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Banknote,
  CreditCard,
  Lock,
  Plus,
  Printer,
  Unlock,
} from 'lucide-react';
import type { Payment, PulseClubDatabase } from '../../types/pulseclub';
import { formatCurrency, formatDateTime } from '../../utils/logic';
import { EASE_SMOOTH, Modal, QrBadge } from '../shared/UiPrimitives';
import { PulseClubLogo } from '../shared/PulseClubLogo';
import { THEME_ASSETS } from '../../data/themeAssets';

export function PaymentsView({
  db,
  onCreateCard,
  onRechargeCard,
  onToggleCardStatus,
}: {
  db: PulseClubDatabase;
  onCreateCard: (holderName: string, memberId: string | undefined, initialBalance: number) => void;
  onRechargeCard: (cardId: string, amount: number) => void;
  onToggleCardStatus: (cardId: string) => void;
}) {
  const [tab, setTab] = useState<'ledger' | 'cards'>('cards');
  const [methodFilter, setMethodFilter] = useState<'all' | 'cash' | 'carte_prepayee'>('all');
  const [showNewCardModal, setShowNewCardModal] = useState(false);
  const [rechargeCardId, setRechargeCardId] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<Payment | null>(null);

  // Forms
  const [holderName, setHolderName] = useState('');
  const [linkMemberId, setLinkMemberId] = useState('');
  const [initialAmount, setInitialAmount] = useState('10000');
  const [rechargeAmount, setRechargeAmount] = useState('5000');

  const currency = db.settings.currency;
  const clubMap = useMemo(
    () => Object.fromEntries(db.clubs.map((c) => [c.id, c.name])),
    [db.clubs]
  );

  const cashTotal = db.payments
    .filter((p) => p.method === 'cash')
    .reduce((sum, p) => sum + p.amount, 0);
  const prepaidTotal = db.payments
    .filter((p) => p.method === 'carte_prepayee')
    .reduce((sum, p) => sum + p.amount, 0);
  const totalBalance = db.prepaidCards
    .filter((c) => c.status === 'active')
    .reduce((sum, c) => sum + c.balance, 0);

  const filteredPayments = db.payments
    .filter((p) => (methodFilter === 'all' ? true : p.method === methodFilter))
    .sort((a, b) => b.date.localeCompare(a.date));

  const targetRechargeCard = db.prepaidCards.find((c) => c.id === rechargeCardId) || null;

  const handleIssueCard = (e: React.FormEvent) => {
    e.preventDefault();
    const linked = db.members.find((m) => m.id === linkMemberId);
    const name = holderName.trim() || linked?.fullName || '';
    const amount = Number(initialAmount);
    if (!name || !Number.isFinite(amount) || amount < 0) return;
    onCreateCard(name, linked?.id, amount);
    setHolderName('');
    setLinkMemberId('');
    setInitialAmount('10000');
    setShowNewCardModal(false);
  };

  const handleRecharge = (e: React.FormEvent) => {
    e.preventDefault();
    if (!rechargeCardId) return;
    const amount = Number(rechargeAmount);
    if (!Number.isFinite(amount) || amount <= 0) return;
    onRechargeCard(rechargeCardId, amount);
    setRechargeCardId(null);
  };

  return (
    <div className="space-y-6">
      <div className="relative overflow-hidden rounded-3xl bg-[#073E46] p-5 sm:p-6 text-white shadow-md">
        <img
          src={THEME_ASSETS.analytics}
          alt="Paiements et cartes prépayées PulseClub"
          referrerPolicy="no-referrer"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-30"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#0D0F11]/92 via-[#073E46]/82 to-[#073E46]/45" />
        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white">
              Paiements cash &amp; cartes prépayées
            </h1>
            <p className="mt-1 text-sm text-white/85">
              Caisse centralisée, reçus horodatés et gestion des soldes prépayés.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setShowNewCardModal(true)}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#F88324] px-5 text-sm font-bold text-[#073E46] hover:bg-[#FA9D52] cursor-pointer shrink-0"
          >
            <Plus className="h-4 w-4" />
            <span>Émettre une carte prépayée</span>
          </button>
        </div>
      </div>

      {/* Totals */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Encaissements espèces</span>
            <Banknote className="h-4 w-4" />
          </div>
          <p className="mt-2 font-display text-2xl font-bold tabular-nums text-slate-900 dark:text-slate-100">
            {formatCurrency(cashTotal, currency)}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Paiements par carte prépayée</span>
            <CreditCard className="h-4 w-4" />
          </div>
          <p className="mt-2 font-display text-2xl font-bold tabular-nums text-slate-900 dark:text-slate-100">
            {formatCurrency(prepaidTotal, currency)}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Crédits en circulation</span>
            <CreditCard className="h-4 w-4 text-apricot-600" />
          </div>
          <p className="mt-2 font-display text-2xl font-bold tabular-nums text-petrol-800 dark:text-apricot-400">
            {formatCurrency(totalBalance, currency)}
          </p>
        </div>
      </div>

      {/* View Switch */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-slate-900">
          <button
            type="button"
            onClick={() => setTab('cards')}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
              tab === 'cards'
                ? 'bg-slate-900 text-white dark:bg-petrol-600'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400'
            }`}
          >
            Cartes prépayées ({db.prepaidCards.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('ledger')}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
              tab === 'ledger'
                ? 'bg-slate-900 text-white dark:bg-petrol-600'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400'
            }`}
          >
            Journal des paiements ({db.payments.length})
          </button>
        </div>

        {tab === 'ledger' && (
          <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
            {[
              { id: 'all' as const, label: 'Tous' },
              { id: 'cash' as const, label: 'Cash' },
              { id: 'carte_prepayee' as const, label: 'Prépayée' },
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setMethodFilter(f.id)}
                className={`rounded-md px-3 py-1 text-xs font-medium cursor-pointer ${
                  methodFilter === f.id
                    ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-slate-100'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {tab === 'cards' ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {db.prepaidCards.map((card) => {
            const isLow = card.status === 'active' && card.balance <= db.settings.lowBalanceThreshold;
            return (
              <motion.div
                key={card.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.24, ease: EASE_SMOOTH }}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white overflow-hidden dark:border-slate-800 dark:bg-slate-900"
              >
                <div
                  className={`p-5 text-white ${
                    card.status === 'bloquee'
                      ? 'bg-gradient-to-br from-slate-600 to-slate-800'
                      : 'bg-gradient-to-br from-slate-900 via-slate-800 to-petrol-900'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-display text-xs tracking-wide text-apricot-200">
                      Carte Prépayée PulseClub
                    </span>
                    <span className="text-xs font-medium">
                      {card.status === 'active' ? 'Active' : 'Bloquée'}
                    </span>
                  </div>
                  <p className="mt-4 font-mono text-base tracking-wider text-slate-100">
                    {card.code}
                  </p>
                  <div className="mt-4 flex items-end justify-between">
                    <div>
                      <p className="text-[11px] text-slate-300">Titulaire</p>
                      <p className="text-sm font-medium">{card.holderName}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-[11px] text-slate-300">Solde</p>
                      <p className="font-display text-xl font-bold tabular-nums">
                        {formatCurrency(card.balance, currency)}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="p-4 flex items-center justify-between gap-2">
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    {isLow ? (
                      <span className="font-medium text-amber-700 dark:text-amber-400">
                        Solde faible
                      </span>
                    ) : (
                      <span>Total rechargé : {formatCurrency(card.totalRecharged, currency)}</span>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setRechargeCardId(card.id);
                        setRechargeAmount('5000');
                      }}
                      disabled={card.status === 'bloquee'}
                      className="rounded-lg bg-petrol-800 px-3 py-1.5 text-xs font-medium text-white hover:bg-petrol-700 disabled:opacity-40 cursor-pointer"
                    >
                      Recharger
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleCardStatus(card.id)}
                      aria-label={card.status === 'active' ? `Bloquer ${card.code}` : `Débloquer ${card.code}`}
                      className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      {card.status === 'active' ? <Lock className="h-3.5 w-3.5" /> : <Unlock className="h-3.5 w-3.5" />}
                    </button>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      ) : (
        <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden dark:border-slate-800 dark:bg-slate-900">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/70 text-xs font-medium text-slate-500 dark:border-slate-800 dark:bg-slate-800/40 dark:text-slate-400">
                  <th className="px-4 py-3">Reçu</th>
                  <th className="px-4 py-3">Payeur &amp; Motif</th>
                  <th className="px-4 py-3">Club</th>
                  <th className="px-4 py-3">Mode</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3 text-right">Montant</th>
                  <th className="px-4 py-3 text-right">Justificatif</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                {filteredPayments.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors">
                    <td className="px-4 py-3 font-mono text-xs text-slate-600 dark:text-slate-300 whitespace-nowrap">
                      {p.receiptNumber}
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-900 dark:text-slate-100">{p.payerName}</div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">{p.description}</div>
                    </td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300 whitespace-nowrap">
                      {(clubMap[p.clubId] || '').replace('PulseClub ', '')}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-700 dark:text-slate-300 whitespace-nowrap">
                      {p.method === 'cash' ? 'Espèces' : 'Carte prépayée'}
                    </td>
                    <td className="px-4 py-3 text-xs font-mono text-slate-500 dark:text-slate-400 whitespace-nowrap">
                      {formatDateTime(p.date)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100 whitespace-nowrap">
                      {formatCurrency(p.amount, currency)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => setReceipt(p)}
                        className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        Reçu
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Issue Prepaid Card Modal */}
      <Modal
        open={showNewCardModal}
        onClose={() => setShowNewCardModal(false)}
        title="Émettre une nouvelle carte prépayée"
        subtitle="Génération automatique d’un code unique utilisable dans tous les clubs"
      >
        <form onSubmit={handleIssueCard} className="space-y-4">
          <div>
            <label htmlFor="card-member" className="field-label">
              Lier à un adhérent (optionnel)
            </label>
            <select
              id="card-member"
              value={linkMemberId}
              onChange={(e) => {
                setLinkMemberId(e.target.value);
                const m = db.members.find((x) => x.id === e.target.value);
                if (m) setHolderName(m.fullName);
              }}
              className="field-select"
            >
              <option value="">Porteur libre / visiteur</option>
              {db.members.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.fullName} ({m.memberCode})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="card-holder" className="field-label">
              Nom du titulaire *
            </label>
            <input
              id="card-holder"
              type="text"
              value={holderName}
              onChange={(e) => setHolderName(e.target.value)}
              placeholder="Ex: Yacine Meziane"
              required
              className="field-input"
            />
          </div>
          <div>
            <label htmlFor="card-bal" className="field-label">
              Crédit initial encaissé en cash ({currency})
            </label>
            <input
              id="card-bal"
              type="number"
              min={0}
              step={100}
              value={initialAmount}
              onChange={(e) => setInitialAmount(e.target.value)}
              className="field-input font-mono tabular-nums"
            />
          </div>
          <div className="flex flex-col-reverse sm:flex-row justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setShowNewCardModal(false)}
              className="min-h-[46px] rounded-xl border border-slate-300 px-5 text-sm font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-300 cursor-pointer"
            >
              Annuler
            </button>
            <button
              type="submit"
              className="btn-ghibli min-h-[46px] rounded-xl bg-petrol-800 px-6 text-sm font-semibold text-white hover:bg-petrol-700 cursor-pointer"
            >
              Créer la carte
            </button>
          </div>
        </form>
      </Modal>

      {/* Recharge Modal */}
      <Modal
        open={Boolean(targetRechargeCard)}
        onClose={() => setRechargeCardId(null)}
        title="Recharger la carte prépayée"
        subtitle={targetRechargeCard ? `${targetRechargeCard.code} · ${targetRechargeCard.holderName}` : ''}
        maxWidth="max-w-md"
      >
        {targetRechargeCard && (
          <form onSubmit={handleRecharge} className="space-y-4">
            <p className="text-sm text-slate-600 dark:text-slate-300">
              Solde actuel : <strong className="font-mono tabular-nums">{formatCurrency(targetRechargeCard.balance, currency)}</strong>
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {[2000, 5000, 10000, 20000].map((amt) => (
                <button
                  key={amt}
                  type="button"
                  onClick={() => setRechargeAmount(String(amt))}
                  className={`min-h-[44px] rounded-xl border text-xs font-mono font-semibold cursor-pointer ${
                    rechargeAmount === String(amt)
                      ? 'border-petrol-800 bg-petrol-800 text-white'
                      : 'border-slate-300 text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300'
                  }`}
                >
                  +{amt.toLocaleString('fr-FR')}
                </button>
              ))}
            </div>
            <div>
              <label htmlFor="recharge-amt" className="field-label">
                Montant personnalisé ({currency})
              </label>
              <input
                id="recharge-amt"
                type="number"
                min={500}
                step={100}
                value={rechargeAmount}
                onChange={(e) => setRechargeAmount(e.target.value)}
                aria-label="Montant de recharge"
                className="field-input font-mono font-semibold tabular-nums"
              />
            </div>
            <div className="flex flex-col-reverse sm:flex-row justify-end gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setRechargeCardId(null)}
                className="min-h-[46px] rounded-xl border border-slate-300 px-5 text-sm font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-300 cursor-pointer"
              >
                Annuler
              </button>
              <button
                type="submit"
                className="btn-ghibli min-h-[46px] rounded-xl bg-petrol-800 px-6 text-sm font-semibold text-white hover:bg-petrol-700 cursor-pointer"
              >
                Créditer (+{formatCurrency(Number(rechargeAmount) || 0, currency)})
              </button>
            </div>
          </form>
        )}
      </Modal>

      {/* Receipt Modal */}
      <Modal
        open={Boolean(receipt)}
        onClose={() => setReceipt(null)}
        title={`Reçu ${receipt?.receiptNumber || ''}`}
        subtitle="Justificatif de caisse PulseClub"
        maxWidth="max-w-md"
      >
        {receipt && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4 dark:border-slate-800">
              <div>
                <PulseClubLogo className="h-[20px] sm:h-[22px] w-auto mb-1.5" alt={db.settings.organizationName} />
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {clubMap[receipt.clubId] || ''}
                </p>
                <p className="text-xs font-mono text-slate-500 dark:text-slate-400 mt-1">
                  {formatDateTime(receipt.date)}
                </p>
              </div>
              <QrBadge code={receipt.receiptNumber} size={128} />
            </div>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-500">Payeur</span>
                <span className="font-medium text-slate-900 dark:text-slate-100">{receipt.payerName}</span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-slate-500">Prestation</span>
                <span className="text-right font-medium text-slate-900 dark:text-slate-100">{receipt.description}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Mode</span>
                <span className="font-medium text-slate-900 dark:text-slate-100">
                  {receipt.method === 'cash' ? 'Espèces (Cash)' : 'Carte prépayée'}
                </span>
              </div>
              {receipt.changeGiven !== undefined && (
                <div className="flex justify-between">
                  <span className="text-slate-500">Rendu monnaie</span>
                  <span className="font-mono tabular-nums text-slate-900 dark:text-slate-100">
                    {formatCurrency(receipt.changeGiven, currency)}
                  </span>
                </div>
              )}
              <div className="flex justify-between pt-3 border-t border-slate-100 dark:border-slate-800">
                <span className="font-semibold text-slate-900 dark:text-slate-100">Total réglé</span>
                <span className="font-display text-lg font-bold tabular-nums text-petrol-800 dark:text-apricot-400">
                  {formatCurrency(receipt.amount, currency)}
                </span>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2 no-print">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 cursor-pointer"
              >
                <Printer className="h-3.5 w-3.5" />
                Imprimer
              </button>
              <button
                type="button"
                onClick={() => setReceipt(null)}
                className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white dark:bg-petrol-600 cursor-pointer"
              >
                Fermer
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
