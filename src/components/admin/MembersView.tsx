import React, { useEffect, useMemo, useState } from 'react';
import { THEME_ASSETS } from '../../data/themeAssets';
import { DEFAULT_PLANS } from '../../data/seedData';
import { motion } from 'framer-motion';
import {
  Camera,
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
import { useDisciplineCatalog } from '../../hooks/useDisciplineCatalog';
import { useMergedClubs, useSyncClubId } from '../../hooks/useSyncClubId';
import { AutocompleteField } from '../shared/AutocompleteField';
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
import { getMemberAvatar } from '../../utils/seasons';
import { getMemberClubIds, isMemberInClub } from '../../utils/affiliations';
import { ProfileBanner } from '../shared/ProfileBanner';
import {
  EASE_SMOOTH,
  EmptyState,
  Modal,
  QrBadge,
  SlideOver,
  StatusText,
} from '../shared/UiPrimitives';
import { MediaImagePicker } from '../shared/MediaImagePicker';

import { BulkMemberImport } from './BulkMemberImport';
import type { ImportedMemberRow } from '../../utils/memberImport';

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
  avatarUrl?: string;
  notes?: string;
}

export function MembersView({
  onImportMembers,
  db,
  scopedClubId,
  canSelectAllClubs = true,
  onAddMember,
  onRenewMember,
  onToggleSuspend,
  onModerateMember,
  onEditMember,
  onDeleteMember,
  showNewModal,
  setShowNewModal,
}: {
  db: PulseClubDatabase;
  scopedClubId?: string;
  onImportMembers?: (rows: ImportedMemberRow[]) => void;
  canSelectAllClubs?: boolean;
  onAddMember: (payload: NewMemberPayload) => { ok: boolean; error?: string };
  onRenewMember: (memberId: string, planType: MembershipPlanType, method: PaymentMethod, cardId?: string, cashReceived?: number) => { ok: boolean; error?: string };
  onToggleSuspend: (memberId: string) => void;
  onModerateMember?: (memberId: string, status: 'valide' | 'pause' | 'suspendu' | 'revoque' | 'refusee', reason?: string) => void;
  onEditMember?: (memberId: string, patch: Partial<Member>) => void;
  onDeleteMember?: (memberId: string) => void;
  showNewModal: boolean;
  setShowNewModal: (open: boolean) => void;
}) {
  const disciplineOptions = useDisciplineCatalog();
  const { clubs: allClubs } = useMergedClubs(db.clubs, { enabled: !scopedClubId && canSelectAllClubs });
  const visibleClubs = useMemo(
    () => (scopedClubId ? db.clubs.filter((c) => c.id === scopedClubId) : canSelectAllClubs ? allClubs : []),
    [db.clubs, allClubs, scopedClubId, canSelectAllClubs]
  );
  const visibleMembers = useMemo(
    () =>
      scopedClubId
        ? db.members.filter((m) => isMemberInClub(m, scopedClubId))
        : canSelectAllClubs
        ? db.members
        : [],
    [db.members, scopedClubId, canSelectAllClubs]
  );
  const [search, setSearch] = useState('');
  const [clubFilter, setClubFilter] = useState(scopedClubId || 'all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedMemberId, setSelectedMemberId] = useState<string | null>(null);
  const [editingMemberPhoto, setEditingMemberPhoto] = useState(false);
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
  const [clubId, setClubId] = useState(scopedClubId || visibleClubs[0]?.id || '');
  useSyncClubId(visibleClubs, clubId, setClubId, scopedClubId);
  const [disciplines, setDisciplines] = useState<Discipline[]>([]);
  const createdDisciplines = disciplineOptions;
  useEffect(() => {
    if (disciplines.length === 0 && disciplineOptions.length > 0) setDisciplines([disciplineOptions[0]]);
  }, [disciplines.length, disciplineOptions]);
  const [planType, setPlanType] = useState<MembershipPlanType>('mensuel');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cash');
  const [prepaidCardId, setPrepaidCardId] = useState(db.prepaidCards[0]?.id || '');
  const [cashReceived, setCashReceived] = useState('4500');
  const [sessionsGoal, setSessionsGoal] = useState(3);
  const [avatarUrl, setAvatarUrl] = useState('');
  const [avatarUploading, setAvatarUploading] = useState(false);
  const [notes, setNotes] = useState('');
  const [formError, setFormError] = useState('');

  const currency = db.settings.currency;
  const clubMap = useMemo(
    () => Object.fromEntries(db.clubs.map((c) => [c.id, c.name])),
    [db.clubs]
  );

  // Les anciennes bases locales peuvent ne pas encore contenir de formules.
  // Valider les entrées et fournir un catalogue de secours pour éviter price sur undefined.
  const planOptions = (Array.isArray(db.plans) ? db.plans : [])
    .filter((plan) =>
      Boolean(plan && plan.id && plan.label &&
        Number.isFinite(Number(plan.price)) && Number(plan.price) >= 0 &&
        Number.isFinite(Number(plan.durationDays)) && Number(plan.durationDays) > 0)
    )
    .map((plan) => ({
      ...plan,
      price: Number(plan.price),
      durationDays: Number(plan.durationDays),
    }));
  const availablePlans = planOptions.length > 0 ? planOptions : DEFAULT_PLANS;
  const effectivePlanType = availablePlans.some((plan) => plan.id === planType)
    ? planType
    : availablePlans[0].id;
  const effectiveRenewPlan = availablePlans.some((plan) => plan.id === renewPlan)
    ? renewPlan
    : availablePlans[0].id;
  const selectedPlanDef = getPlanById(availablePlans, effectivePlanType) || availablePlans[0];
  const selectedMember = visibleMembers.find((m) => m.id === selectedMemberId) || null;
  const activeCards = db.prepaidCards.filter((c) => c.status === 'active');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return visibleMembers.filter((m) => {
      if (!scopedClubId && clubFilter !== 'all' && !isMemberInClub(m, clubFilter)) return false;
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
  }, [visibleMembers, scopedClubId, search, clubFilter, statusFilter]);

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
    if (!selectedPlanDef || !Number.isFinite(Number(selectedPlanDef.price))) {
      setFormError('Aucune formule d’abonnement valide n’est disponible. Vérifiez les formules du club ou réessayez après leur initialisation.');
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
      email: email.trim() || `${fullName.trim().toLowerCase().replace(/\s+/g, '.')}@pulseclub.dz`,
      phone: phone.trim(),
      emergencyContact: emergencyContact.trim() || 'Non renseigné',
      clubId,
      disciplines,
      planType: selectedPlanDef.id,
      paymentMethod,
      prepaidCardId: paymentMethod === 'carte_prepayee' ? prepaidCardId : undefined,
      cashReceived: paymentMethod === 'cash' ? Number(cashReceived) : undefined,
      sessionsGoalPerWeek: sessionsGoal,
      avatarUrl: avatarUrl || undefined,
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
    setAvatarUrl('');
    setNotes('');
    setDisciplines(disciplineOptions.slice(0, 1));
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
    const plan = getPlanById(availablePlans, effectiveRenewPlan) || availablePlans[0];
    if (!plan) return;
    const res = onRenewMember(
      selectedMember.id,
      plan.id,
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

  const cashPreview = selectedPlanDef ? calculateCashChange(selectedPlanDef.price, Number(cashReceived)) : { ok: false, change: 0 };

  return (
    <div className="space-y-6">
      <div className="relative overflow-hidden rounded-3xl bg-[#073E46] p-5 sm:p-6 text-white shadow-md">
        <img
          src={THEME_ASSETS.groups}
          alt="Adhérents et communauté PulseClub"
          referrerPolicy="no-referrer"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-30"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#0D0F11]/92 via-[#073E46]/82 to-[#073E46]/40" />
        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white">
              Adhérents &amp; abonnements
            </h1>
            <p className="mt-1 text-sm text-white/85">
              {visibleMembers.length} adhérents enregistrés · Enregistrement, badges QR et renouvellements.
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
            className="inline-flex items-center gap-2 rounded-lg bg-petrol-800 px-4 py-2 text-sm font-medium text-white hover:bg-petrol-700 transition-colors cursor-pointer"
          >
            <UserPlus className="h-4 w-4" />
            <span>Nouvel adhérent</span>
          </button>
        </div>
        </div>
      </div>

      {scopedClubId && onImportMembers && (
        <BulkMemberImport
          disciplines={db.clubs.find((c) => c.id === scopedClubId)?.disciplines || []}
          onImport={onImportMembers}
        />
      )}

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
            className="w-full rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-apricot-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {canSelectAllClubs && !scopedClubId && (
            <select
              value={clubFilter}
              onChange={(e) => setClubFilter(e.target.value)}
              aria-label="Filtrer par club"
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:border-apricot-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <option value="all">Tous les clubs</option>
              {visibleClubs.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          )}

          <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-800 overflow-x-auto">
            {[
              { id: 'all', label: 'Tous' },
              { id: 'actif', label: 'Actifs' },
              { id: 'en_attente', label: 'En attente' },
              { id: 'expire_bientot', label: 'À renouveler' },
              { id: 'expire', label: 'Expirés' },
              { id: 'suspendu', label: 'Suspendus' },
              { id: 'revoque', label: 'Révoqués' },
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
                  const plan = getPlanById(availablePlans, m.planType);
                  return (
                    <motion.tr
                      key={m.id}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ duration: 0.2, ease: EASE_SMOOTH }}
                      className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-3 min-w-0">
                          <img
referrerPolicy="no-referrer"                             src={getMemberAvatar(m)}
                            alt={m.fullName}
                            className="h-9 w-9 shrink-0 rounded-full object-cover ring-2 ring-petrol-100 dark:ring-white/15"
                          />
                          <div className="min-w-0">
                            <div className="font-medium text-slate-900 dark:text-slate-100 truncate">
                              {m.fullName}
                            </div>
                            <div className="text-xs font-mono text-slate-500 dark:text-slate-400 truncate">
                              {m.memberCode} · {m.phone}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="text-slate-800 dark:text-slate-200">
                          {getMemberClubIds(m).length > 0
                            ? getMemberClubIds(m)
                                .map((id) => (clubMap[id] || id).replace('PulseClub ', ''))
                                .join(', ')
                            : 'Coach indépendant'}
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

          <MediaImagePicker
            label="Photo de profil de l’adhérent (optionnel)"
            helperText="Affichée sur la fiche membre, le badge d’accès et la liste du club (fichier ou URL https://…)."
            value={avatarUrl}
            onChange={setAvatarUrl}
            folder="avatars"
            ownerId={fullName || phone || 'member'}
            shape="circle"
            fallbackIcon={<Users className="h-5 w-5" />}
            uploadLabel="Importer photo"
            showUrlInput
            onUploadingChange={setAvatarUploading}
          />

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="m-fullname" className="field-label">
                Nom complet *
              </label>
              <AutocompleteField id="m-fullname" type="text" value={fullName} onChange={setFullName} options={db.members.filter((member) => member.clubId === clubId).map((member) => member.fullName)} placeholder="Ex: Nadia Benali" />
            </div>
            <div>
              <label htmlFor="m-phone" className="field-label">
                Téléphone (Algérie) *
              </label>
              <AutocompleteField id="m-phone" type="tel" value={phone} onChange={setPhone} options={db.members.filter((member) => member.clubId === clubId).map((member) => member.phone)} placeholder="Ex: 0550 45 12 88" className="field-input font-mono" />
            </div>
            <div>
              <label htmlFor="m-email" className="field-label">
                Email
              </label>
              <AutocompleteField id="m-email" type="email" value={email} onChange={setEmail} options={db.members.filter((member) => member.clubId === clubId).map((member) => member.email)} placeholder="nadia@mail.dz" />
            </div>
            <div>
              <label htmlFor="m-emergency" className="field-label">
                Contact d’urgence
              </label>
              <input
                id="m-emergency"
                type="text"
                value={emergencyContact}
                onChange={(e) => setEmergencyContact(e.target.value)}
                placeholder="Ex: Karim · 0661 12 34 56"
                className="field-input"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="m-club" className="field-label">
                Salle principale
              </label>
              <select
                id="m-club"
                value={scopedClubId || clubId}
                disabled={!canSelectAllClubs || Boolean(scopedClubId)}
                onChange={(e) => setClubId(e.target.value)}
                className="field-select"
              >
                {visibleClubs.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.city})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="m-goal" className="field-label">
                Objectif séances / semaine
              </label>
              <input
                id="m-goal"
                type="number"
                min={1}
                max={14}
                value={sessionsGoal}
                onChange={(e) => setSessionsGoal(Number(e.target.value) || 3)}
                className="field-input font-mono tabular-nums"
              />
            </div>
          </div>

          <div>
            <span className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-2">
              Disciplines choisies *
            </span>
            <div className="flex flex-wrap gap-2">
              {createdDisciplines.map((disc) => {
                const active = disciplines.includes(disc);
                return (
                  <button
                    key={disc}
                    type="button"
                    onClick={() => toggleDiscipline(disc)}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                      active
                        ? 'border-petrol-800 bg-petrol-800 text-white'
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
              {availablePlans.map((p) => {
                const selected = effectivePlanType === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      setPlanType(p.id);
                      setCashReceived(String(p.price));
                      setFormError('');
                    }}
                    className={`rounded-xl border p-3.5 text-left transition-colors cursor-pointer ${
                      selected
                        ? 'border-petrol-800 bg-petrol-50/70 dark:border-apricot-400 dark:bg-petrol-900/30'
                        : 'border-slate-200 hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800/60'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {p.label}
                      </span>
                      <span className="font-mono text-sm font-semibold tabular-nums text-petrol-800 dark:text-apricot-400">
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
                    ? 'border-slate-900 bg-slate-900 text-white dark:border-apricot-500 dark:bg-petrol-600'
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
                    ? 'border-slate-900 bg-slate-900 text-white dark:border-apricot-500 dark:bg-petrol-600'
                    : 'border-slate-200 text-slate-700 dark:border-slate-700 dark:text-slate-300'
                }`}
              >
                Carte prépayée
              </button>
            </div>

            {paymentMethod === 'cash' ? (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="m-cash" className="field-label">
                    Montant reçu ({currency})
                  </label>
                  <input
                    id="m-cash"
                    type="number"
                    step={100}
                    value={cashReceived}
                    onChange={(e) => setCashReceived(e.target.value)}
                    className="field-input font-mono tabular-nums"
                  />
                </div>
                <div className="flex flex-col justify-end rounded-xl bg-slate-50 px-4 py-2.5 dark:bg-slate-800/60">
                  <span className="text-xs text-slate-500 dark:text-slate-400">Monnaie à rendre</span>
                  <span className="font-mono text-lg font-bold tabular-nums text-slate-900 dark:text-slate-100">
                    {cashPreview.ok ? formatCurrency(cashPreview.change, currency) : '—'}
                  </span>
                </div>
              </div>
            ) : (
              <div>
                <label htmlFor="m-card" className="field-label">
                  Sélectionner une carte prépayée active
                </label>
                <select
                  id="m-card"
                  value={prepaidCardId}
                  onChange={(e) => setPrepaidCardId(e.target.value)}
                  className="field-select font-mono"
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

          <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setShowNewModal(false)}
              className="min-h-[46px] rounded-xl border border-slate-300 px-5 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={avatarUploading}
              className="btn-ghibli min-h-[46px] rounded-xl bg-petrol-800 px-6 text-sm font-semibold text-white hover:bg-petrol-700 transition-colors cursor-pointer disabled:opacity-60"
            >
              Valider l’adhésion ({formatCurrency(selectedPlanDef.price, currency)})
            </button>
          </div>
        </form>
      </Modal>

      {/* Member Detail SlideOver */}
      <SlideOver
        open={Boolean(selectedMember)}
        onClose={() => {
          setSelectedMemberId(null);
          setEditingMemberPhoto(false);
        }}
        title={selectedMember?.fullName || ''}
        subtitle={
          selectedMember
            ? `${selectedMember.memberCode} · ${
                getMemberClubIds(selectedMember).length > 0
                  ? getMemberClubIds(selectedMember)
                      .map((id) => clubMap[id] || id)
                      .join(', ')
                  : 'Coach indépendant'
              }`
            : ''
        }
      >
        {selectedMember && (
          <div className="space-y-6">
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-50/70 dark:border-slate-800 dark:bg-slate-800/40">
              <ProfileBanner
                tone="client"
                label="Adhérent"
                affiliation={
                  getMemberClubIds(selectedMember).length > 0
                    ? getMemberClubIds(selectedMember)
                        .map((id) => clubMap[id] || id)
                        .join(' · ')
                    : 'Coach indépendant'
                }
                visibility="private"
                visibilityLabel="Fiche privée"
                size="compact"
              />
              <div className="flex flex-col sm:flex-row items-center gap-4 p-4">
                {onEditMember ? (
                  <button
                    type="button"
                    onClick={() => setEditingMemberPhoto((v) => !v)}
                    title="Modifier la photo de profil"
                    aria-label="Modifier la photo de profil"
                    className="group relative shrink-0 rounded-full cursor-pointer"
                  >
                    <img
                      referrerPolicy="no-referrer"
                      src={getMemberAvatar(selectedMember)}
                      alt={selectedMember.fullName}
                      className="h-16 w-16 rounded-full object-cover ring-2 ring-apricot-400"
                    />
                    <span
                      aria-hidden="true"
                      className="absolute -bottom-0.5 -right-0.5 flex h-6 w-6 items-center justify-center rounded-full bg-apricot-500 text-petrol-950 ring-2 ring-white dark:ring-slate-900 transition-transform group-hover:scale-110"
                    >
                      <Camera className="h-3.5 w-3.5" />
                    </span>
                  </button>
                ) : (
                  <img
                    referrerPolicy="no-referrer"
                    src={getMemberAvatar(selectedMember)}
                    alt={selectedMember.fullName}
                    className="h-16 w-16 shrink-0 rounded-full object-cover ring-2 ring-apricot-400"
                  />
                )}
                <div className="space-y-1.5 text-center sm:text-left flex-1 min-w-0">
                  <StatusText status={selectedMember.status} />
                  <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {getPlanById(availablePlans, selectedMember.planType)?.label}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Valide du {formatDateShort(selectedMember.startDate)} au {formatDateShort(selectedMember.endDate)}
                  </p>
                  <p className="text-xs font-mono tabular-nums text-slate-600 dark:text-slate-300">
                    Score perf. {selectedMember.performanceScore}/100 · Présence {calculateAttendanceRate(db.attendance, selectedMember.id)}%
                  </p>
                </div>
                <QrBadge code={selectedMember.memberCode} size={168} />
              </div>
              {onEditMember && editingMemberPhoto && (
                <div className="px-4 pb-4">
                  <MediaImagePicker
                    label="Modifier la photo de l’adhérent"
                    helperText="Importez une image ou saisissez une URL https://…"
                    value={selectedMember.avatarUrl || ''}
                    onChange={(url) =>
                      onEditMember(selectedMember.id, { avatarUrl: url || undefined })
                    }
                    folder="avatars"
                    ownerId={selectedMember.id}
                    shape="circle"
                    compact
                    fallbackIcon={<Users className="h-5 w-5" />}
                    uploadLabel="Importer photo"
                    showUrlInput
                  />
                </div>
              )}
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
                <RefreshCw className="h-4 w-4 text-apricot-600" />
                <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Renouveler l’abonnement
                </h3>
              </div>
              {renewError && (
                <p className="text-xs text-red-600 dark:text-red-400">{renewError}</p>
              )}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <select
                  value={effectiveRenewPlan}
                  onChange={(e) => setRenewPlan(e.target.value as MembershipPlanType)}
                  aria-label="Formule de renouvellement"
                  className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                >
                  {availablePlans.map((p) => (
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
                  placeholder={`Montant reçu (défaut ${getPlanById(availablePlans, effectiveRenewPlan)?.price ?? availablePlans[0].price})`}
                  className="field-input font-mono tabular-nums"
                />
              )}
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="submit"
                  className="flex-1 rounded-lg bg-petrol-800 px-4 py-2 text-sm font-medium text-white hover:bg-petrol-700 cursor-pointer"
                >
                  Valider le renouvellement
                </button>
                {onModerateMember && selectedMember.status === 'en_attente' && (
                  <button
                    type="button"
                    onClick={() => onModerateMember(selectedMember.id, 'valide')}
                    className="rounded-lg bg-emerald-600 px-3.5 py-2 text-sm font-medium text-white hover:bg-emerald-700 cursor-pointer"
                  >
                    Valider (club)
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onToggleSuspend(selectedMember.id)}
                  className="rounded-lg border border-slate-200 px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
                >
                  {selectedMember.status === 'suspendu' ? 'Réactiver' : 'Suspendre'}
                </button>
                {onModerateMember && selectedMember.status !== 'revoque' && (
                  <button
                    type="button"
                    onClick={() => onModerateMember(selectedMember.id, 'revoque', 'Accès révoqué par le club/admin')}
                    className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm font-medium text-rose-700 hover:bg-rose-100 cursor-pointer dark:border-rose-500/30 dark:bg-rose-950/40 dark:text-rose-300"
                  >
                    Révoquer
                  </button>
                )}
                {onDeleteMember && (
                  <button
                    type="button"
                    onClick={() => {
                      onDeleteMember(selectedMember.id);
                      setSelectedMemberId(null);
                    }}
                    className="rounded-lg bg-rose-600 px-3 py-2 text-sm font-medium text-white hover:bg-rose-700 cursor-pointer"
                  >
                    Supprimer
                  </button>
                )}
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
