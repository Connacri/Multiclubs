import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Check, Plus, Ticket } from 'lucide-react';
import type {
  Discipline,
  ExtraPassUnit,
  PaymentMethod,
  PulseClubDatabase,
} from '../../types/pulseclub';
import { ALL_DISCIPLINES } from '../../data/seedData';
import {
  calculateExtraTotal,
  formatCurrency,
  formatDateTime,
} from '../../utils/logic';
import { EASE_SMOOTH, EmptyState, Modal } from '../shared/UiPrimitives';

export interface NewExtraPayload {
  guestName: string;
  phone: string;
  clubId: string;
  discipline: Discipline;
  unit: ExtraPassUnit;
  quantity: number;
  unitPrice: number;
  paymentMethod: PaymentMethod;
  prepaidCardId?: string;
  notes?: string;
}

const DEFAULT_RATES: Record<Discipline, { seance: number; heure: number }> = {
  Musculation: { seance: 12, heure: 10 },
  CrossFit: { seance: 18, heure: 15 },
  Natation: { seance: 14, heure: 12 },
  Padel: { seance: 20, heure: 28 },
  Tennis: { seance: 18, heure: 24 },
  'Boxe & MMA': { seance: 16, heure: 14 },
  'Yoga & Pilates': { seance: 15, heure: 13 },
  'Basket-ball': { seance: 12, heure: 20 },
};

export function ExtrasView({
  db,
  onAddExtra,
  onConsumeExtra,
}: {
  db: PulseClubDatabase;
  onAddExtra: (payload: NewExtraPayload) => { ok: boolean; error?: string };
  onConsumeExtra: (extraId: string) => void;
}) {
  const [filter, setFilter] = useState<'all' | 'actif' | 'consomme'>('all');
  const [showModal, setShowModal] = useState(false);

  const [guestName, setGuestName] = useState('');
  const [phone, setPhone] = useState('');
  const [clubId, setClubId] = useState(db.clubs[0]?.id || '');
  const [discipline, setDiscipline] = useState<Discipline>('Padel');
  const [unit, setUnit] = useState<ExtraPassUnit>('heure');
  const [quantity, setQuantity] = useState(2);
  const [unitPrice, setUnitPrice] = useState(DEFAULT_RATES.Padel.heure);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cash');
  const [prepaidCardId, setPrepaidCardId] = useState(
    db.prepaidCards.find((c) => c.status === 'active')?.id || ''
  );
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');

  const currency = db.settings.currency;
  const activeCards = db.prepaidCards.filter((c) => c.status === 'active');
  const clubMap = useMemo(
    () => Object.fromEntries(db.clubs.map((c) => [c.id, c.name])),
    [db.clubs]
  );

  const filtered = db.extras.filter((ex) => (filter === 'all' ? true : ex.status === filter));
  const totalExtrasRev = db.extras.reduce((sum, e) => sum + e.totalPrice, 0);
  const activePassCount = db.extras.filter((e) => e.status === 'actif').length;
  const previewTotal = calculateExtraTotal(unitPrice, quantity);

  const handleDisciplineOrUnit = (nextDisc: Discipline, nextUnit: ExtraPassUnit) => {
    setDiscipline(nextDisc);
    setUnit(nextUnit);
    setUnitPrice(DEFAULT_RATES[nextDisc][nextUnit]);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!guestName.trim() || !phone.trim()) {
      setError('Veuillez saisir le nom et le téléphone du visiteur.');
      return;
    }
    if (quantity < 1 || unitPrice <= 0) {
      setError('La quantité et le tarif unitaire doivent être positifs.');
      return;
    }
    const res = onAddExtra({
      guestName: guestName.trim(),
      phone: phone.trim(),
      clubId,
      discipline,
      unit,
      quantity,
      unitPrice,
      paymentMethod,
      prepaidCardId: paymentMethod === 'carte_prepayee' ? prepaidCardId : undefined,
      notes: notes.trim() || undefined,
    });
    if (!res.ok) {
      setError(res.error || 'Enregistrement impossible.');
      return;
    }
    setGuestName('');
    setPhone('');
    setNotes('');
    setShowModal(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Extras, séances &amp; heures à la carte
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Vendez et suivez les accès ponctuels sans abonnement pour visiteurs et invités.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setError('');
            setShowModal(true);
          }}
          className="inline-flex items-center gap-2 rounded-lg bg-teal-600 px-4 py-2 text-sm font-medium text-white hover:bg-teal-700 transition-colors cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          <span>Vendre un pass extra</span>
        </button>
      </div>

      {/* Summary Bar */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Revenus extras</p>
          <p className="mt-1.5 font-display text-2xl font-bold tabular-nums text-slate-900 dark:text-slate-100">
            {formatCurrency(totalExtrasRev, currency)}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Pass en cours</p>
          <p className="mt-1.5 font-display text-2xl font-bold tabular-nums text-slate-900 dark:text-slate-100">
            {activePassCount}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Total unités vendues</p>
          <p className="mt-1.5 font-display text-2xl font-bold tabular-nums text-slate-900 dark:text-slate-100">
            {db.extras.reduce((sum, e) => sum + e.quantity, 0)}
          </p>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-1 rounded-xl border border-slate-200 bg-white p-1 w-fit dark:border-slate-800 dark:bg-slate-900">
        {[
          { id: 'all' as const, label: 'Tous' },
          { id: 'actif' as const, label: 'Avec solde restant' },
          { id: 'consomme' as const, label: 'Consommés' },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setFilter(tab.id)}
            className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
              filter === tab.id
                ? 'bg-slate-900 text-white dark:bg-teal-600'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={Ticket}
          title="Aucun pass extra dans cette vue"
          description="Enregistrez un accès à la séance ou à l’heure pour un client de passage."
          actionLabel="Créer un pass extra"
          onAction={() => setShowModal(true)}
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((ex) => {
            const remaining = ex.quantity - ex.usedQuantity;
            const unitLabel = ex.unit === 'heure' ? (ex.quantity > 1 ? 'heures' : 'heure') : ex.quantity > 1 ? 'séances' : 'séance';
            return (
              <motion.div
                key={ex.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.24, ease: EASE_SMOOTH }}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                        {ex.guestName}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        {ex.discipline} · {(clubMap[ex.clubId] || '').replace('PulseClub ', '')}
                      </p>
                    </div>
                    <span className="font-mono text-sm font-semibold tabular-nums text-teal-700 dark:text-teal-400">
                      {formatCurrency(ex.totalPrice, currency)}
                    </span>
                  </div>

                  <div className="mt-4 flex items-center justify-between text-xs text-slate-600 dark:text-slate-300">
                    <span>
                      Utilisé : <strong className="font-mono tabular-nums">{ex.usedQuantity}/{ex.quantity}</strong> {unitLabel}
                    </span>
                    <span className="text-slate-500 dark:text-slate-400">
                      {ex.paymentMethod === 'cash' ? 'Espèces' : 'Carte prépayée'}
                    </span>
                  </div>

                  <div className="mt-2 h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        ex.status === 'consomme' ? 'bg-slate-400' : 'bg-teal-600'
                      }`}
                      style={{ width: `${Math.min(100, (ex.usedQuantity / ex.quantity) * 100)}%` }}
                    />
                  </div>

                  <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
                    {ex.phone} · {formatDateTime(ex.purchasedAt)}
                  </p>
                  {ex.notes && (
                    <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">{ex.notes}</p>
                  )}
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
                  <span
                    className={`text-xs font-medium ${
                      remaining > 0 ? 'text-teal-700 dark:text-teal-400' : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {remaining > 0
                      ? `${remaining} ${ex.unit === 'heure' ? 'h' : 'séance(s)'} restante(s)`
                      : 'Pass entièrement utilisé'}
                  </span>
                  {remaining > 0 && (
                    <button
                      type="button"
                      onClick={() => onConsumeExtra(ex.id)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800 dark:bg-teal-600 dark:hover:bg-teal-700 transition-colors cursor-pointer"
                    >
                      <Check className="h-3.5 w-3.5" />
                      <span>Valider 1 {ex.unit === 'heure' ? 'h' : 'séance'}</span>
                    </button>
                  )}
                </div>
              </motion.div>
            );
          })}
        </div>
      )}

      {/* Create Extra Modal */}
      <Modal
        open={showModal}
        onClose={() => setShowModal(false)}
        title="Nouveau pass extra (séance ou heure)"
        subtitle="Tarification flexible sans engagement mensuel"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-900/60 dark:bg-red-950/60 dark:text-red-200">
              {error}
            </div>
          )}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="ex-name" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Nom du visiteur *
              </label>
              <input
                id="ex-name"
                type="text"
                value={guestName}
                onChange={(e) => setGuestName(e.target.value)}
                placeholder="Ex: Romain Lefort"
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>
            <div>
              <label htmlFor="ex-phone" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Téléphone *
              </label>
              <input
                id="ex-phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="06 12 34 56 78"
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>
            <div>
              <label htmlFor="ex-club" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Club
              </label>
              <select
                id="ex-club"
                value={clubId}
                onChange={(e) => setClubId(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                {db.clubs.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="ex-disc" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Discipline
              </label>
              <select
                id="ex-disc"
                value={discipline}
                onChange={(e) => handleDisciplineOrUnit(e.target.value as Discipline, unit)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                {ALL_DISCIPLINES.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label htmlFor="ex-unit" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Formule
              </label>
              <select
                id="ex-unit"
                value={unit}
                onChange={(e) => handleDisciplineOrUnit(discipline, e.target.value as ExtraPassUnit)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                <option value="seance">À la séance</option>
                <option value="heure">À l’heure</option>
              </select>
            </div>
            <div>
              <label htmlFor="ex-qty" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Quantité
              </label>
              <input
                id="ex-qty"
                type="number"
                min={1}
                max={30}
                value={quantity}
                onChange={(e) => setQuantity(Math.max(1, Number(e.target.value) || 1))}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-mono tabular-nums dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>
            <div>
              <label htmlFor="ex-price" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Tarif / unité
              </label>
              <input
                id="ex-price"
                type="number"
                min={1}
                step="0.5"
                value={unitPrice}
                onChange={(e) => setUnitPrice(Number(e.target.value) || 0)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-mono tabular-nums dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setPaymentMethod('cash')}
              className={`rounded-lg border px-3 py-2 text-sm font-medium cursor-pointer ${
                paymentMethod === 'cash'
                  ? 'border-slate-900 bg-slate-900 text-white dark:border-teal-600 dark:bg-teal-600'
                  : 'border-slate-200 text-slate-700 dark:border-slate-700 dark:text-slate-300'
              }`}
            >
              Paiement Cash
            </button>
            <button
              type="button"
              onClick={() => setPaymentMethod('carte_prepayee')}
              className={`rounded-lg border px-3 py-2 text-sm font-medium cursor-pointer ${
                paymentMethod === 'carte_prepayee'
                  ? 'border-slate-900 bg-slate-900 text-white dark:border-teal-600 dark:bg-teal-600'
                  : 'border-slate-200 text-slate-700 dark:border-slate-700 dark:text-slate-300'
              }`}
            >
              Carte prépayée
            </button>
          </div>

          {paymentMethod === 'carte_prepayee' && (
            <select
              value={prepaidCardId}
              onChange={(e) => setPrepaidCardId(e.target.value)}
              aria-label="Carte prépayée à débiter"
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-mono dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            >
              {activeCards.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.code} — {c.holderName} ({formatCurrency(c.balance, currency)})
                </option>
              ))}
            </select>
          )}

          <div>
            <label htmlFor="ex-notes" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Note (optionnel)
            </label>
            <input
              id="ex-notes"
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Ex: Prêt de matériel, court réservé..."
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800">
            <div>
              <span className="text-xs text-slate-500 dark:text-slate-400">Total à encaisser</span>
              <p className="font-display text-xl font-bold tabular-nums text-slate-900 dark:text-slate-100">
                {formatCurrency(previewTotal, currency)}
              </p>
            </div>
            <button
              type="submit"
              className="rounded-lg bg-teal-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-teal-700 cursor-pointer"
            >
              Encaisser &amp; délivrer
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
