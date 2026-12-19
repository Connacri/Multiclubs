import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Download,
  RefreshCw,
  Search,
  UserPlus,
  Users,
} from 'lucide-react';
import type {
  Discipline,
  Member,
  MembershipPlanType,
  PaymentMethod,
  PulseClubDatabase,
} from '../../types/pulseclub';
import { ALL_DISCIPLINES } from '../../data/seedData';
import {
  addDays,
  buildMembersCsv,
  calculateAttendanceRate,
  calculateCashChange,
  formatCurrency,
  formatDateShort,
  getPlanById,
  validatePrepaidDebit,
} from '../../utils/logic';
import { downloadTextFile } from '../../utils/localDb';
import {
  EASE_SMOOTH,
  EmptyState,
  Modal,
  QrBadge,
  SlideOver,
  StatusText,
} from '../shared/UiPrimitives';

export interface NewMemberPayload {
  fullName: string;
  email: string;
  phone: string;
  emergencyContact: string;
  clubId: string;
  disciplines: Discipline[];
  planType: MembershipPlanType;
  paymentMethod: PaymentMethod;
  prepaidCardId?: string;
  cashReceived?: number;
  sessionsGoalPerWeek: number;
  notes?: string;
}

export function MembersView({
  db,
  onAddMember,
  onRenewMember,
  onToggleSuspend,
  showNewModal,
  setShowNewModal,
}: {
  db: PulseClubDatabase;
  onAddMember: (payload: NewMemberPayload) => { ok: boolean; error?: string };
  onRenewMember: (memberId: string, planType: MembershipPlanType, method: PaymentMethod, cardId?: string, cashReceived?: number) => { ok: boolean; error?: string };
  onToggleSuspend: (memberId: string) => void;
  showNewModal: boolean;
  setShowNewModal: (open: boolean) => void;
}) {
  const [search, setSearch] = useState('');
  const [clubFilter, setClubFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedMemberId, setSelectedMemberId] = useState<string | null>(null);
  const [renewPlan, setRenewPlan] = useState<MembershipPlanType>('mensuel');
  const [renewMethod, setRenewMethod] = useState<PaymentMethod>('cash');
  const [renewCardId, setRenewCardId] = useState('');
  const [renewCash, setRenewCash] = useState('');
  const [renewError, setRenewError] = useState('');

  // Form state for new member
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [emergencyContact, setEmergencyContact] = useState('');
  const [clubId, setClubId] = useState(db.clubs[0]?.id || '');
  const [disciplines, setDisciplines] = useState<Discipline[]>(['Musculation']);
  const [planType, setPlanType] = useState<MembershipPlanType>('mensuel');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cash');
  const [prepaidCardId, setPrepaidCardId] = useState(db.prepaidCards[0]?.id || '');
  const [cashReceived, setCashReceived] = useState('50');
  const [sessionsGoal, setSessionsGoal] = useState(3);
  const [notes, setNotes] = useState('');
  const [formError, setFormError] = useState('');

  const currency = db.settings.currency;
  const clubMap = useMemo(
    () => Object.fromEntries(db.clubs.map((c) => [c.id, c.name])),
    [db.clubs]
  );

  const selectedPlanDef = getPlanById(db.plans, planType) || db.plans[0];
  const selectedMember = db.members.find((m) => m.id === selectedMemberId) || null;
  const activeCards = db.prepaidCards.filter((c) => c.status === 'active');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return db.members.filter((m) => {
      if (clubFilter !== 'all' && m.clubId !== clubFilter) return false;
      if (statusFilter !== 'all' && m.status !== statusFilter) return false;
      if (
        q &&
        !m.fullName.toLowerCase().includes(q) &&
        !m.memberCode.toLowerCase().includes(q) &&
        !m.email.toLowerCase().includes(q) &&
        !m.phone.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [db.members, search, clubFilter, statusFilter]);

  const toggleDiscipline = (disc: Discipline) => {
    setDisciplines((prev) =>
      prev.includes(disc) ? prev.filter((d) => d !== disc) : [...prev, disc]
    );
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    if (!fullName.trim() || !phone.trim()) {
      setFormError('Le nom complet et le téléphone sont obligatoires.');
      return;
    }
    if (disciplines.length === 0) {
      setFormError('Sélectionnez au moins une discipline.');
      return;
    }
    if (paymentMethod === 'cash') {
      const cashCheck = calculateCashChange(selectedPlanDef.price, Number(cashReceived));
      if (!cashCheck.ok) {
        setFormError(cashCheck.error || 'Montant espèces insuffisant.');
        return;
      }
    } else {
      const card = db.prepaidCards.find((c) => c.id === prepaidCardId);
      const debit = validatePrepaidDebit(card, selectedPlanDef.price);
      if (!debit.ok) {
        setFormError(debit.reason || 'Paiement carte prépayée impossible.');
        return;
      }
    }

    const res = onAddMember({
      fullName: fullName.trim(),
      email: email.trim() || `${fullName.trim().toLowerCase().replace(/\s+/g, '.')}@pulseclub.fr`,
      phone: phone.trim(),
      emergencyContact: emergencyContact.trim() || 'Non renseigné',
      clubId,
      disciplines,
      planType,
      paymentMethod,
      prepaidCardId: paymentMethod === 'carte_prepayee' ? prepaidCardId : undefined,
      cashReceived: paymentMethod === 'cash' ? Number(cashReceived) : undefined,
      sessionsGoalPerWeek: sessionsGoal,
      notes: notes.trim() || undefined,
    });

    if (!res.ok) {
      setFormError(res.error || 'Impossible de créer l’adhérent.');
      return;
    }

    setFullName('');
    setEmail('');
    setPhone('');
    setEmergencyContact('');
    setNotes('');
    setDisciplines(['Musculation']);
    setShowNewModal(false);
  };

  const handleExportCsv = () => {
    const csv = buildMembersCsv(filtered, clubMap);
    downloadTextFile(`pulseclub-adherents-${new Date().toISOString().slice(0, 10)}.csv`, csv, 'text/csv;charset=utf-8;');
  };

  const handleRenewSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMember) return;
    setRenewError('');
    const plan = getPlanById(db.plans, renewPlan);
    if (!plan) return;
    const res = onRenewMember(
      selectedMember.id,
      renewPlan,
      renewMethod,
      renewMethod === 'carte_prepayee' ? renewCardId || selectedMember.prepaidCardId : undefined,
      renewMethod === 'cash' ? Number(renewCash || plan.price) : undefined
    );
    if (!res.ok) {
      setRenewError(res.error || 'Erreur lors du renouvellement.');
    } else {
      setRenewCash('');
    }
  };

  const cashPreview = calculateCashChange(selectedPlanDef.price, Number(cashReceived));

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Adhérents &amp; abonnements
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {db.members.length} adhérents enregistrés · Enregistrement, badges QR et renouvellements.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <Download className="h-4 w-4" />
            <span>Export CSV</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setFormError('');
              setCashReceived(String(selectedPlanDef.price));
              setShowNewModal(true);
            }}
            className="inline-flex items-center gap-2 rounded-lg bg-teal-600 px-4 py-2 text-sm font-medium text-white hover:bg-teal-700 transition-colors cursor-pointer"
          >
            <UserPlus className="h-4 w-4" />
            <span>Nouvel adhérent</span>
          </button>
        </div>
      </div>

      {/* Filters Toolbar */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
        <div className="relative flex-1 max-w-md">
          <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Rechercher par nom, code ADH, email ou téléphone..."
            aria-label="Rechercher un adhérent"
            className="w-full rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={clubFilter}
            onChange={(e) => setClubFilter(e.target.value)}
            aria-label="Filtrer par club"
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:border-teal-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <option value="all">Tous les clubs</option>
            {db.clubs.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>

          <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-800 overflow-x-auto">
            {[
              { id: 'all', label: 'Tous' },
              { id: 'actif', label: 'Actifs' },
              { id: 'expire_bientot', label: 'À renouveler' },
              { id: 'expire', label: 'Expirés' },
              { id: 'suspendu', label: 'Suspendus' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  statusFilter === tab.id
                    ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-slate-100'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Table */}
      {filtered.length === 0 ? (
        <EmptyState
          icon={Users}
          title="Aucun adhérent trouvé"
          description="Modifiez vos filtres de recherche ou enregistrez une nouvelle adhésion."
          actionLabel="Ajouter un adhérent"
          onAction={() => setShowNewModal(true)}
        />
      ) : (
        <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden dark:border-slate-800 dark:bg-slate-900">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/70 text-xs font-medium text-slate-500 dark:border-slate-800 dark:bg-slate-800/40 dark:text-slate-400">
                  <th className="px-4 py-3">Adhérent</th>
                  <th className="px-4 py-3">Club &amp; Disciplines</th>
                  <th className="px-4 py-3">Formule</th>
                  <th className="px-4 py-3">Échéance</th>
                  <th className="px-4 py-3">Statut</th>
                  <th className="px-4 py-3 text-right">Présence</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                {filtered.map((m) => {
                  const rate = calculateAttendanceRate(db.attendance, m.id);
                  const plan = getPlanById(db.plans, m.planType);
                  return (
                    <motion.tr
                      key={m.id}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ duration: 0.2, ease: EASE_SMOOTH }}
                      className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="px-4 py-3.5">
                        <div className="font-medium text-slate-900 dark:text-slate-100">
                          {m.fullName}
                        </div>
                        <div className="text-xs font-mono text-slate-500 dark:text-slate-400">
                          {m.memberCode} · {m.phone}
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="text-slate-800 dark:text-slate-200">
                          {(clubMap[m.clubId] || m.clubId).replace('PulseClub ', '')}
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400 truncate max-w-[200px]">
                          {m.disciplines.join(' · ')}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-slate-700 dark:text-slate-300 whitespace-nowrap">
                        {plan?.label || m.planType}
                      </td>
                      <td className="px-4 py-3.5 font-mono text-xs tabular-nums text-slate-600 dark:text-slate-300 whitespace-nowrap">
                        {formatDateShort(m.endDate)}
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusText status={m.status} />
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono text-xs tabular-nums text-slate-700 dark:text-slate-300">
                        {rate}%
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedMemberId(m.id);
                            setRenewPlan(m.planType);
                            setRenewCardId(m.prepaidCardId || activeCards[0]?.id || '');
                            setRenewError('');
                          }}
                          className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                        >
                          Dossier
                        </button>
                      </td>
                    </motion.tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* New Member Onboarding Modal */}
      <Modal
        open={showNewModal}
        onClose={() => setShowNewModal(false)}
        title="Enregistrer un nouvel adhérent"
        subtitle="Création de fiche, choix des disciplines et encaissement immédiat"
        maxWidth="max-w-2xl"
      >
        <form onSubmit={handleCreateSubmit} className="space-y-5">
          {formError && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-900/60 dark:bg-red-950/60 dark:text-red-200">
              {formError}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="m-fullname" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Nom complet *
              </label>
              <input
                id="m-fullname"
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Ex: Nadia Benjelloun"
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:border-teal-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>
            <div>
              <label htmlFor="m-phone" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Téléphone *
              </label>
              <input
                id="m-phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="Ex: 06 45 12 88 90"
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:border-teal-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>
            <div>
              <label htmlFor="m-email" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Email
              </label>
              <input
                id="m-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nadia@mail.fr"
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:border-teal-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>
            <div>
              <label htmlFor="m-emergency" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Contact d’urgence
              </label>
              <input
                id="m-emergency"
                type="text"
                value={emergencyContact}
                onChange={(e) => setEmergencyContact(e.target.value)}
                placeholder="Nom · Téléphone"
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:border-teal-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="m-club" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Salle principale
              </label>
              <select
                id="m-club"
                value={clubId}
                onChange={(e) => setClubId(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:border-teal-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                {db.clubs.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.city})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="m-goal" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Objectif séances / semaine
              </label>
              <input
                id="m-goal"
                type="number"
                min={1}
                max={14}
                value={sessionsGoal}
                onChange={(e) => setSessionsGoal(Number(e.target.value) || 3)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-mono tabular-nums focus:border-teal-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>
          </div>

          <div>
            <span className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-2">
              Disciplines choisies *
            </span>
            <div className="flex flex-wrap gap-2">
              {ALL_DISCIPLINES.map((disc) => {
                const active = disciplines.includes(disc);
                return (
                  <button
                    key={disc}
                    type="button"
                    onClick={() => toggleDiscipline(disc)}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                      active
                        ? 'border-teal-600 bg-teal-600 text-white'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                    }`}
                  >
                    {disc}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <span className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-2">
              Formule d’abonnement
            </span>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {db.plans.map((p) => {
                const selected = planType === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      setPlanType(p.id);
                      setCashReceived(String(p.price));
                    }}
                    className={`rounded-xl border p-3.5 text-left transition-colors cursor-pointer ${
                      selected
                        ? 'border-teal-600 bg-teal-50/70 dark:border-teal-500 dark:bg-teal-950/30'
                        : 'border-slate-200 hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800/60'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {p.label}
                      </span>
                      <span className="font-mono text-sm font-semibold tabular-nums text-teal-700 dark:text-teal-400">
                        {formatCurrency(p.price, currency)}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      {p.durationDays} jours · {p.multiClub ? 'Tous clubs' : '1 club'}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Payment */}
          <div className="border-t border-slate-100 pt-4 dark:border-slate-800 space-y-3">
            <div className="flex items-center justify-between gap-4">
              <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                Mode de paiement
              </span>
              <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
                Échéance estimée : {formatDateShort(addDays(new Date().toISOString().slice(0, 10), selectedPlanDef.durationDays))}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setPaymentMethod('cash')}
                className={`rounded-lg border px-3 py-2 text-sm font-medium transition-colors cursor-pointer ${
                  paymentMethod === 'cash'
                    ? 'border-slate-900 bg-slate-900 text-white dark:border-teal-600 dark:bg-teal-600'
                    : 'border-slate-200 text-slate-700 dark:border-slate-700 dark:text-slate-300'
                }`}
              >
                Espèces (Cash)
              </button>
              <button
                type="button"
                onClick={() => setPaymentMethod('carte_prepayee')}
                className={`rounded-lg border px-3 py-2 text-sm font-medium transition-colors cursor-pointer ${
                  paymentMethod === 'carte_prepayee'
                    ? 'border-slate-900 bg-slate-900 text-white dark:border-teal-600 dark:bg-teal-600'
                    : 'border-slate-200 text-slate-700 dark:border-slate-700 dark:text-slate-300'
                }`}
              >
                Carte prépayée
              </button>
            </div>

            {paymentMethod === 'cash' ? (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="m-cash" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                    Montant reçu ({currency})
                  </label>
                  <input
                    id="m-cash"
                    type="number"
                    step="0.5"
                    value={cashReceived}
                    onChange={(e) => setCashReceived(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-mono tabular-nums dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  />
                </div>
                <div className="flex flex-col justify-end rounded-lg bg-slate-50 px-3.5 py-2 dark:bg-slate-800/60">
                  <span className="text-xs text-slate-500 dark:text-slate-400">Monnaie à rendre</span>
                  <span className="font-mono text-base font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                    {cashPreview.ok ? formatCurrency(cashPreview.change, currency) : '—'}
                  </span>
                </div>
              </div>
            ) : (
              <div>
                <label htmlFor="m-card" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Sélectionner une carte prépayée active
                </label>
                <select
                  id="m-card"
                  value={prepaidCardId}
                  onChange={(e) => setPrepaidCardId(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-mono dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                >
                  {activeCards.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.code} — {c.holderName} ({formatCurrency(c.balance, currency)})
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setShowNewModal(false)}
              className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
            >
              Annuler
            </button>
            <button
              type="submit"
              className="rounded-lg bg-teal-600 px-5 py-2 text-sm font-medium text-white hover:bg-teal-700 transition-colors cursor-pointer"
            >
              Valider l’adhésion ({formatCurrency(selectedPlanDef.price, currency)})
            </button>
          </div>
        </form>
      </Modal>

      {/* Member Detail SlideOver */}
      <SlideOver
        open={Boolean(selectedMember)}
        onClose={() => setSelectedMemberId(null)}
        title={selectedMember?.fullName || ''}
        subtitle={selectedMember ? `${selectedMember.memberCode} · ${clubMap[selectedMember.clubId] || ''}` : ''}
      >
        {selectedMember && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row items-center gap-5 rounded-2xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-800/40">
              <QrBadge code={selectedMember.memberCode} size={96} />
              <div className="space-y-1.5 text-center sm:text-left">
                <StatusText status={selectedMember.status} />
                <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {getPlanById(db.plans, selectedMember.planType)?.label}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Valide du {formatDateShort(selectedMember.startDate)} au {formatDateShort(selectedMember.endDate)}
                </p>
                <p className="text-xs font-mono tabular-nums text-slate-600 dark:text-slate-300">
                  Score perf. {selectedMember.performanceScore}/100 · Présence {calculateAttendanceRate(db.attendance, selectedMember.id)}%
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">Téléphone</p>
                <p className="font-medium text-slate-900 dark:text-slate-100">{selectedMember.phone}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">Email</p>
                <p className="font-medium text-slate-900 dark:text-slate-100 truncate">{selectedMember.email}</p>
              </div>
              <div className="col-span-2">
                <p className="text-xs text-slate-500 dark:text-slate-400">Contact d’urgence</p>
                <p className="font-medium text-slate-900 dark:text-slate-100">{selectedMember.emergencyContact}</p>
              </div>
              <div className="col-span-2">
                <p className="text-xs text-slate-500 dark:text-slate-400">Disciplines</p>
                <p className="font-medium text-slate-900 dark:text-slate-100">
                  {selectedMember.disciplines.join(' · ')}
                </p>
              </div>
            </div>

            {/* Quick Renew */}
            <form
              onSubmit={handleRenewSubmit}
              className="space-y-3 border-t border-slate-100 pt-5 dark:border-slate-800"
            >
              <div className="flex items-center gap-2">
                <RefreshCw className="h-4 w-4 text-teal-600" />
                <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Renouveler l’abonnement
                </h3>
              </div>
              {renewError && (
                <p className="text-xs text-red-600 dark:text-red-400">{renewError}</p>
              )}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <select
                  value={renewPlan}
                  onChange={(e) => setRenewPlan(e.target.value as MembershipPlanType)}
                  aria-label="Formule de renouvellement"
                  className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                >
                  {db.plans.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.label} — {formatCurrency(p.price, currency)}
                    </option>
                  ))}
                </select>
                <select
                  value={renewMethod}
                  onChange={(e) => setRenewMethod(e.target.value as PaymentMethod)}
                  aria-label="Mode de paiement du renouvellement"
                  className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                >
                  <option value="cash">Espèces</option>
                  <option value="carte_prepayee">Carte prépayée</option>
                </select>
              </div>
              {renewMethod === 'carte_prepayee' ? (
                <select
                  value={renewCardId}
                  onChange={(e) => setRenewCardId(e.target.value)}
                  aria-label="Carte prépayée"
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-mono dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                >
                  {activeCards.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.code} ({formatCurrency(c.balance, currency)})
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  type="number"
                  value={renewCash}
                  onChange={(e) => setRenewCash(e.target.value)}
                  placeholder={`Montant reçu (défaut ${getPlanById(db.plans, renewPlan)?.price || 49})`}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-mono tabular-nums dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
              )}
              <div className="flex items-center gap-2.5">
                <button
                  type="submit"
                  className="flex-1 rounded-lg bg-teal-600 px-4 py-2 text-sm font-medium text-white hover:bg-teal-700 cursor-pointer"
                >
                  Valider le renouvellement
                </button>
                <button
                  type="button"
                  onClick={() => onToggleSuspend(selectedMember.id)}
                  className="rounded-lg border border-slate-200 px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
                >
                  {selectedMember.status === 'suspendu' ? 'Réactiver' : 'Suspendre'}
                </button>
              </div>
            </form>

            {/* Recent payments */}
            <div className="border-t border-slate-100 pt-5 dark:border-slate-800">
              <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100 mb-3">
                Derniers paiements
              </h3>
              <div className="space-y-2">
                {db.payments
                  .filter((p) => p.memberId === selectedMember.id)
                  .slice(0, 5)
                  .map((p) => (
                    <div
                      key={p.id}
                      className="flex items-center justify-between text-xs py-2 border-b border-slate-100 last:border-b-0 dark:border-slate-800"
                    >
                      <div>
                        <p className="font-medium text-slate-800 dark:text-slate-200">{p.description}</p>
                        <p className="text-slate-500 dark:text-slate-400">
                          {p.receiptNumber} · {p.method === 'cash' ? 'Espèces' : 'Carte prépayée'}
                        </p>
                      </div>
                      <span className="font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                        {formatCurrency(p.amount, currency)}
                      </span>
                    </div>
                  ))}
              </div>
            </div>
          </div>
        )}
      </SlideOver>
    </div>
  );
}
