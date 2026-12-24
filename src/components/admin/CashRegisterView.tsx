import React, { useMemo, useState } from 'react';
import {
  Banknote,
  Calendar,
  CheckCircle2,
  CreditCard,
  Download,
  Lock,
  Printer,
  Receipt,
} from 'lucide-react';
import type { DailyClosing, PulseClubDatabase } from '../../types/pulseclub';
import { formatCurrency, formatDateShort } from '../../utils/logic';
import { THEME_ASSETS } from '../../data/themeAssets';

interface CashRegisterViewProps {
  db: PulseClubDatabase;
  actorName: string;
  scopedClubId?: string;
  canSelectAllClubs?: boolean;
  onSaveDailyClosing: (closing: Omit<DailyClosing, 'id' | 'createdAt'>) => void;
}

export function CashRegisterView({
  db,
  actorName,
  scopedClubId,
  canSelectAllClubs = true,
  onSaveDailyClosing,
}: CashRegisterViewProps) {
  const todayIso = new Date().toISOString().slice(0, 10);
  const [selectedDate, setSelectedDate] = useState(todayIso);
  const [selectedClubId, setSelectedClubId] = useState(scopedClubId || 'all');
  const effectiveClubId = scopedClubId || (canSelectAllClubs ? selectedClubId : '__none__');
  const [notes, setNotes] = useState('');

  const filteredPayments = useMemo(() => {
    return db.payments.filter((p) => {
      const sameDay = p.date.slice(0, 10) === selectedDate;
      const sameClub = effectiveClubId === 'all' || p.clubId === effectiveClubId;
      return sameDay && sameClub;
    });
  }, [db.payments, selectedDate, effectiveClubId]);

  const filteredOrders = useMemo(() => {
    return (db.catalogOrders || []).filter((o) => {
      const sameDay = o.createdAt.slice(0, 10) === selectedDate;
      const sameClub = effectiveClubId === 'all' || o.clubId === effectiveClubId;
      return sameDay && sameClub && o.status !== 'annulee';
    });
  }, [db.catalogOrders, selectedDate, effectiveClubId]);

  const stats = useMemo(() => {
    let cashTotal = 0;
    let prepaidTotal = 0;
    const byCategory = new Map<string, number>();

    filteredPayments.forEach((p) => {
      if (p.method === 'cash') cashTotal += p.amount;
      else prepaidTotal += p.amount;
      byCategory.set(p.category, (byCategory.get(p.category) || 0) + p.amount);
    });

    filteredOrders.forEach((o) => {
      if (o.paymentMethod === 'cash') cashTotal += o.totalPrice;
      else prepaidTotal += o.totalPrice;
      byCategory.set('catalogue', (byCategory.get('catalogue') || 0) + o.totalPrice);
    });

    return {
      cashTotal,
      prepaidTotal,
      grandTotal: cashTotal + prepaidTotal,
      count: filteredPayments.length + filteredOrders.length,
      byCategory: Array.from(byCategory.entries()),
    };
  }, [filteredPayments, filteredOrders]);

  const clubName = (id: string) =>
    id === 'all' ? 'Tous les clubs' : db.clubs.find((c) => c.id === id)?.name || id;

  const handleExportCsv = () => {
    const header = ['Date', 'Reçu', 'Source', 'Club', 'Catégorie', 'Méthode', 'Montant'];
    const rows: string[][] = [];

    filteredPayments.forEach((p) => {
      rows.push([
        selectedDate,
        p.receiptNumber,
        'Paiement',
        clubName(p.clubId),
        p.category,
        p.method,
        String(p.amount),
      ]);
    });

    filteredOrders.forEach((o) => {
      rows.push([
        selectedDate,
        o.receiptNumber,
        'Catalogue',
        clubName(o.clubId),
        'catalogue',
        o.paymentMethod,
        String(o.totalPrice),
      ]);
    });

    const csv = [header, ...rows]
      .map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(';'))
      .join('\n');

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `caisse-pulseclub-${selectedDate}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const handleCloseRegister = () => {
    onSaveDailyClosing({
      date: selectedDate,
      clubId: selectedClubId,
      cashTotal: stats.cashTotal,
      prepaidTotal: stats.prepaidTotal,
      grandTotal: stats.grandTotal,
      transactionsCount: stats.count,
      closedBy: actorName,
      notes: notes.trim() || undefined,
    });
    setNotes('');
  };

  const closings = (db.dailyClosings || []).slice().sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  return (
    <div className="space-y-6">
      <div className="relative overflow-hidden rounded-3xl bg-[#073E46] p-6 text-white shadow-lg print:bg-white print:text-[#073E46] print:shadow-none">
        <img
          src={THEME_ASSETS.analytics}
          alt="Caisse journalière PulseClub"
          referrerPolicy="no-referrer"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-25 print:hidden"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#0D0F11]/92 via-[#073E46]/82 to-[#073E46]/45 print:hidden" />
        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-[#F88324]">
              Comptabilité &amp; Z de caisse
            </p>
            <h2 className="mt-1 text-2xl font-bold">Caisse journalière multi-clubs</h2>
            <p className="mt-1 text-sm text-white/80 print:text-slate-500">
              Ventilation espèces / carte prépayée, export CSV comptable et clôture archivée.
            </p>
          </div>
          <div className="flex flex-wrap gap-2 print:hidden">
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 rounded-xl bg-white/15 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-white/25"
            >
              <Download className="h-4 w-4" />
              Export CSV
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#F88324] px-3.5 py-2 text-xs font-bold text-[#073E46] transition hover:bg-[#e56f14]"
            >
              <Printer className="h-4 w-4" />
              Imprimer Z
            </button>
          </div>
        </div>

        <div className="mt-5 grid gap-3 border-t border-white/15 pt-4 sm:grid-cols-2 print:hidden">
          <label className="flex items-center gap-2 rounded-xl bg-white/10 px-3 py-2 text-sm">
            <Calendar className="h-4 w-4 text-[#F88324]" />
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="w-full bg-transparent text-white outline-none"
            />
          </label>
          {canSelectAllClubs && !scopedClubId && (
            <select
              value={selectedClubId}
              onChange={(e) => setSelectedClubId(e.target.value)}
              className="rounded-xl border border-white/20 bg-white/10 px-3 py-2 text-sm text-white outline-none focus:border-[#F88324]"
            >
              <option value="all" className="text-[#073E46]">
                Tous les clubs
              </option>
              {db.clubs.map((c) => (
                <option key={c.id} value={c.id} className="text-[#073E46]">
                  {c.name}
                </option>
              ))}
            </select>
          )}
        </div>
      </div>

      {/* Totals */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
            <Banknote className="h-4 w-4 text-emerald-600" />
            Espèces
          </div>
          <div className="mt-2 text-2xl font-extrabold text-[#073E46]">
            {formatCurrency(stats.cashTotal, db.settings.currency)}
          </div>
        </div>
        <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
            <CreditCard className="h-4 w-4 text-[#F88324]" />
            Carte prépayée
          </div>
          <div className="mt-2 text-2xl font-extrabold text-[#073E46]">
            {formatCurrency(stats.prepaidTotal, db.settings.currency)}
          </div>
        </div>
        <div className="rounded-3xl border border-[#073E46]/20 bg-[#073E46]/5 p-5 shadow-sm">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#073E46]/75">
            <Receipt className="h-4 w-4 text-[#073E46]" />
            Total journée ({stats.count})
          </div>
          <div className="mt-2 text-2xl font-extrabold text-[#073E46]">
            {formatCurrency(stats.grandTotal, db.settings.currency)}
          </div>
        </div>
      </div>

      {/* Category breakdown + Closing form */}
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
          <h3 className="mb-3 font-bold text-[#073E46]">Ventilation par catégorie</h3>
          {stats.byCategory.length === 0 ? (
            <p className="rounded-2xl bg-slate-50 px-4 py-6 text-center text-sm text-slate-500">
              Aucune transaction enregistrée le {formatDateShort(selectedDate)} pour{' '}
              {clubName(selectedClubId)}.
            </p>
          ) : (
            <ul className="space-y-2.5">
              {stats.byCategory.map(([cat, amount]) => {
                const pct = stats.grandTotal > 0 ? Math.round((amount / stats.grandTotal) * 100) : 0;
                return (
                  <li key={cat} className="space-y-1">
                    <div className="flex justify-between text-sm">
                      <span className="font-semibold capitalize text-[#073E46]">
                        {cat.replace(/_/g, ' ')}
                      </span>
                      <span className="font-bold text-[#073E46]">
                        {formatCurrency(amount, db.settings.currency)} ({pct}%)
                      </span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-[#073E46]"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm print:hidden">
          <div className="mb-3 flex items-center gap-2">
            <Lock className="h-5 w-5 text-[#073E46]" />
            <h3 className="font-bold text-[#073E46]">Clôturer la caisse du jour</h3>
          </div>
          <p className="text-xs text-slate-500">
            Enregistre un arrêté de caisse daté pour {clubName(selectedClubId)} au{' '}
            {formatDateShort(selectedDate)}.
          </p>
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={3}
            placeholder="Observations (écart de caisse, remise banque, etc.)..."
            className="mt-3 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#073E46]"
          />
          <button
            type="button"
            onClick={handleCloseRegister}
            className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#073E46] px-4 py-2.5 text-sm font-bold text-white transition hover:bg-[#0b7f8c]"
          >
            <CheckCircle2 className="h-4 w-4 text-[#F88324]" />
            Valider la clôture Z ({formatCurrency(stats.grandTotal, db.settings.currency)})
          </button>
        </section>
      </div>

      {/* History */}
      <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
        <h3 className="mb-3 font-bold text-[#073E46]">Historique des clôtures Z</h3>
        {closings.length === 0 ? (
          <p className="text-sm text-slate-500">Aucune clôture enregistrée pour l’instant.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[540px] text-left text-sm">
              <thead className="border-b border-slate-100 text-xs uppercase text-slate-400">
                <tr>
                  <th className="py-2 pr-3">Date</th>
                  <th className="py-2 pr-3">Club</th>
                  <th className="py-2 pr-3">Espèces</th>
                  <th className="py-2 pr-3">Prépayé</th>
                  <th className="py-2 pr-3">Total</th>
                  <th className="py-2">Par</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {closings.map((cl) => (
                  <tr key={cl.id}>
                    <td className="py-2.5 pr-3 font-medium text-[#073E46]">
                      {formatDateShort(cl.date)}
                    </td>
                    <td className="py-2.5 pr-3 text-slate-600">{clubName(cl.clubId)}</td>
                    <td className="py-2.5 pr-3 text-slate-600">
                      {formatCurrency(cl.cashTotal, db.settings.currency)}
                    </td>
                    <td className="py-2.5 pr-3 text-slate-600">
                      {formatCurrency(cl.prepaidTotal, db.settings.currency)}
                    </td>
                    <td className="py-2.5 pr-3 font-bold text-[#073E46]">
                      {formatCurrency(cl.grandTotal, db.settings.currency)}
                    </td>
                    <td className="py-2.5 text-slate-500">{cl.closedBy}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
