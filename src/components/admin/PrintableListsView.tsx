import React, { useEffect, useMemo, useState } from 'react';
import {
  CalendarDays,
  CheckSquare,
  CreditCard,
  Download,
  FileSpreadsheet,
  Printer,
  ShieldCheck,
  UserCog,
  Users,
  UsersRound,
} from 'lucide-react';
import type {
  AppRole,
  Discipline,
  PulseClubDatabase,
  RoleProfileEntry,
} from '../../types/pulseclub';
import { INSURANCE_PLANS } from '../../data/privacyClauses';
import { formatCurrency, formatDateShort, getPlanById } from '../../utils/logic';
import { getClubLogo } from '../../utils/seasons';
import {
  getCoachClubIds,
  getMemberClubIds,
  isCoachInClub,
  isMemberInClub,
} from '../../utils/affiliations';
import { isRoleProfileVisibleForScope } from '../../utils/roleAccess';
import { useFirebase } from '../../contexts/FirebaseContext';
import { fetchRoleProfiles } from '../../lib/firestoreSync';
import { QrBadge } from '../shared/UiPrimitives';

import { useDisciplineCatalog } from '../../hooks/useDisciplineCatalog';
type ListKind =
  | 'members'
  | 'attendance'
  | 'enrollments'
  | 'groups'
  | 'payments'
  | 'schedule'
  | 'roles';

const LIST_DEFS: {
  id: ListKind;
  label: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  {
    id: 'members',
    label: 'Adhérents',
    description: 'Liste complète filtrable par statut, genre et discipline',
    icon: Users,
  },
  {
    id: 'attendance',
    label: 'Feuille d’émargement',
    description: 'Fiche de présence avec cases de signature papier',
    icon: CheckSquare,
  },
  {
    id: 'enrollments',
    label: 'Inscriptions & Assurances',
    description: 'Suivi des dossiers, selfies et polices d’assurance',
    icon: ShieldCheck,
  },
  {
    id: 'groups',
    label: 'Groupes & Effectifs',
    description: 'Répartition par âge, genre, discipline et places',
    icon: UsersRound,
  },
  {
    id: 'payments',
    label: 'Paiements & Cartes',
    description: 'Journal des encaissements espèces et cartes prépayées',
    icon: CreditCard,
  },
  {
    id: 'schedule',
    label: 'Planning & Horaires',
    description: 'Grille des créneaux, salles et coachs',
    icon: CalendarDays,
  },
  {
    id: 'roles',
    label: 'Rôles liés',
    description: 'Admins, responsable et coachs rattachés au club',
    icon: UserCog,
  },
];

interface PrintableListsViewProps {
  db: PulseClubDatabase;
  defaultClubId?: string;
  lockedClubId?: string;
  scopeRole?: AppRole;
}

const ROLE_LABEL_MAP: Record<AppRole, string> = {
  admin: 'Admin',
  club: 'Club',
  coach: 'Coach',
  client: 'Adhérent',
  extra: 'Extra',
  visiteur: 'Visiteur',
};

export function PrintableListsView({
  db,
  defaultClubId = 'all',
  lockedClubId,
  scopeRole = 'admin',
}: PrintableListsViewProps) {
  const { user, authReady, isAdmin } = useFirebase();
  const disciplineOptions = useDisciplineCatalog();
  const [kind, setKind] = useState<ListKind>('members');
  const [clubId, setClubId] = useState<string>(lockedClubId || defaultClubId);
  const [discipline, setDiscipline] = useState<Discipline | 'all'>('all');
  const [genderFilter, setGenderFilter] = useState<'all' | 'homme' | 'femme'>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [includePhone, setIncludePhone] = useState(true);
  const [includeSignature, setIncludeSignature] = useState(true);
  const [hiddenCols, setHiddenCols] = useState<string[]>([]);
  const [cloudRoles, setCloudRoles] = useState<RoleProfileEntry[]>([]);

  const isClubLocked = Boolean(lockedClubId);
  const effectiveClubId = lockedClubId || clubId;

  useEffect(() => {
    if (kind !== 'roles' || !authReady || !user) return;
    let active = true;
    fetchRoleProfiles(user, isAdmin, 50)
      .then((list) => {
        if (active) setCloudRoles(list);
      })
      .catch(() => {
        if (active) setCloudRoles([]);
      });
    return () => {
      active = false;
    };
  }, [kind, authReady, user, isAdmin]);

  const toggleCol = (col: string) => {
    setHiddenCols((prev) =>
      prev.includes(col) ? prev.filter((c) => c !== col) : [...prev, col]
    );
  };

  const clubMap = useMemo(
    () => Object.fromEntries(db.clubs.map((c) => [c.id, c.name])),
    [db.clubs]
  );
  const selectedClub = db.clubs.find((c) => c.id === effectiveClubId);
  const activeDef = LIST_DEFS.find((d) => d.id === kind)!;
  const todayIso = new Date().toISOString().slice(0, 10);

  const { headers, rows } = useMemo(() => {
    if (kind === 'members') {
      const list = db.members.filter((m) => {
        if (effectiveClubId !== 'all' && !isMemberInClub(m, effectiveClubId)) return false;
        if (discipline !== 'all' && !m.disciplines.includes(discipline)) return false;
        if (genderFilter !== 'all' && m.gender !== genderFilter) return false;
        if (statusFilter !== 'all' && m.status !== statusFilter) return false;
        return true;
      });
      const h = ['Code', 'Nom complet', 'Club(s)', 'Genre / Âge', 'Formule', 'Statut', 'Fin'];
      if (includePhone) h.push('Téléphone');
      if (includeSignature) h.push('Signature');
      const r = list.map((m) => {
        const clubLabel = getMemberClubIds(m)
          .map((id) => (clubMap[id] || id).replace('PulseClub ', ''))
          .join(', ') || 'Coach indépendant';
        const line = [
          m.memberCode,
          m.fullName,
          clubLabel,
          `${m.gender === 'femme' ? 'F' : 'H'}${m.age ? ` · ${m.age} ans` : ''}`,
          getPlanById(db.plans, m.planType)?.label || m.planType,
          m.status,
          formatDateShort(m.endDate),
        ];
        if (includePhone) line.push(m.phone);
        if (includeSignature) line.push('________________');
        return line;
      });
      return { headers: h, rows: r };
    }

    if (kind === 'attendance') {
      const list = db.members.filter((m) => {
        if (effectiveClubId !== 'all' && !isMemberInClub(m, effectiveClubId)) return false;
        if (discipline !== 'all' && !m.disciplines.includes(discipline)) return false;
        if (genderFilter !== 'all' && m.gender !== genderFilter) return false;
        return m.status === 'actif' || m.status === 'expire_bientot';
      });
      return {
        headers: ['N°', 'Adhérent', 'Code', 'Disciplines', ...(includePhone ? ['Téléphone'] : []), 'Présent', 'Absent', 'Émargement'],
        rows: list.map((m, i) => [
          String(i + 1),
          m.fullName,
          m.memberCode,
          m.disciplines.slice(0, 2).join(', '),
          ...(includePhone ? [m.phone] : []),
          '☐',
          '☐',
          '________________',
        ]),
      };
    }

    if (kind === 'enrollments') {
      const list = (db.enrollments || []).filter((e) => {
        if (effectiveClubId !== 'all' && e.clubId !== effectiveClubId) return false;
        if (statusFilter !== 'all' && e.status !== statusFilter) return false;
        return true;
      });
      return {
        headers: ['Référence', 'Titulaire', 'Club', 'Assurance', 'Police N°', 'Pièces', 'Statut', 'Attestation'],
        rows: list.map((e) => [
          e.referenceCode,
          e.fullName,
          (clubMap[e.clubId] || '').replace('PulseClub ', ''),
          e.insuranceIncluded
            ? INSURANCE_PLANS.find((p) => p.id === e.insurancePlan)?.label || 'RC'
            : 'Non',
          e.insuranceIncluded ? e.insurancePolicyNumber : '—',
          `${e.documents.length} doc(s)`,
          e.status,
          e.attestationNumber || '—',
        ]),
      };
    }

    if (kind === 'groups') {
      const list = (db.groups || []).filter((g) =>
        effectiveClubId === 'all' ? true : g.clubId === effectiveClubId
      );
      return {
        headers: ['Groupe', 'Club', 'Politique', 'Tranche d’âge', 'Disciplines', 'Inscrits', 'Horaire'],
        rows: list.map((g) => [
          g.name,
          (clubMap[g.clubId] || '').replace('PulseClub ', ''),
          g.genderPolicy,
          `${g.minAge}–${g.maxAge} ans`,
          g.disciplines.join(', '),
          `${g.memberIds.length} / ${g.maxCapacity}`,
          g.scheduleNote,
        ]),
      };
    }

    if (kind === 'payments') {
      const list = db.payments.filter((p) =>
        effectiveClubId === 'all' ? true : p.clubId === effectiveClubId
      );
      return {
        headers: ['Reçu', 'Date', 'Payeur', 'Catégorie', 'Description', 'Méthode', 'Montant'],
        rows: list.map((p) => [
          p.receiptNumber,
          formatDateShort(p.date.slice(0, 10)),
          p.payerName,
          p.category,
          p.description,
          p.method === 'cash' ? 'Espèces' : 'Prépayé',
          formatCurrency(p.amount, db.settings.currency),
        ]),
      };
    }

    if (kind === 'roles') {
      const roleRows: string[][] = [];
      const seen = new Set<string>();

      const pushRoleRow = (
        key: string,
        roleLabel: string,
        name: string,
        detail: string,
        clubLabel: string,
        specs: string,
        statusLabel: string,
        phone: string
      ) => {
        if (seen.has(key)) return;
        seen.add(key);
        roleRows.push([
          roleLabel,
          name,
          detail,
          clubLabel,
          specs || '—',
          statusLabel,
          ...(includePhone ? [phone || '—'] : []),
        ]);
      };

      // Club managers linked to the scoped club (or all clubs for admin view)
      db.clubs
        .filter((c) => effectiveClubId === 'all' || c.id === effectiveClubId)
        .forEach((c) => {
          pushRoleRow(
            `club:${c.id}:${c.managerName.toLowerCase()}`,
            'Club',
            c.managerName,
            'Responsable Club',
            c.name.replace('PulseClub ', ''),
            c.disciplines.slice(0, 3).join(', '),
            'Actif',
            c.phone
          );
        });

      // Coaches linked to the scoped club (or all clubs for admin view)
      (db.coaches || [])
        .filter((coach) => effectiveClubId === 'all' || isCoachInClub(coach, effectiveClubId))
        .filter((coach) => discipline === 'all' || coach.specialties.includes(discipline))
        .forEach((coach) => {
          const coachClubs = getCoachClubIds(coach);
          const clubLabel = coachClubs
            .map((id) => (clubMap[id] || id).replace('PulseClub ', ''))
            .join(', ') || 'Indépendant';
          pushRoleRow(
            `coach:${coachClubs.join('+') || 'indep'}:${coach.name.toLowerCase()}`,
            'Coach',
            coach.name,
            coach.affiliationType === 'independant' ? 'Coach Indépendant' : 'Coach Club',
            clubLabel,
            coach.specialties.slice(0, 3).join(', '),
            `${coach.weeklyHoursTarget}h/sem`,
            coach.phone
          );
        });

      // Cloud directory role profiles (admins & coaches linked to the club, or all when unlocked)
      cloudRoles
        .filter((rp) => {
          if (isClubLocked || scopeRole === 'club') {
            return isRoleProfileVisibleForScope(rp, 'club', effectiveClubId === 'all' ? undefined : effectiveClubId);
          }
          if (effectiveClubId !== 'all' && rp.clubId && rp.clubId !== 'all' && rp.clubId !== effectiveClubId) {
            return false;
          }
          return true;
        })
        .filter((rp) => discipline === 'all' || rp.disciplines.includes(discipline))
        .forEach((rp) => {
          const cid = rp.clubId || '';
          pushRoleRow(
            `${rp.role}:${cid}:${rp.displayName.toLowerCase()}`,
            ROLE_LABEL_MAP[rp.role] || rp.role,
            rp.displayName,
            rp.title || 'Profil Cloud',
            cid ? (clubMap[cid] || cid).replace('PulseClub ', '') : 'Multi-clubs',
            rp.disciplines.slice(0, 3).join(', '),
            rp.status,
            '—'
          );
        });

      return {
        headers: [
          'Rôle',
          'Nom complet',
          'Fonction / Statut',
          'Club',
          'Disciplines / Spécialités',
          'Disponibilité',
          ...(includePhone ? ['Téléphone'] : []),
        ],
        rows: roleRows,
      };
    }

    const list = db.events
      .filter((e) => {
        if (effectiveClubId !== 'all' && e.clubId !== effectiveClubId) return false;
        if (discipline !== 'all' && e.discipline !== discipline) return false;
        return true;
      })
      .sort((a, b) => `${a.date} ${a.startTime}`.localeCompare(`${b.date} ${b.startTime}`));
    return {
      headers: ['Date', 'Horaire', 'Séance', 'Discipline', 'Salle', 'Coach', 'Inscrits'],
      rows: list.map((ev) => [
        formatDateShort(ev.date),
        `${ev.startTime}–${ev.endTime}`,
        ev.title,
        ev.discipline,
        ev.room,
        ev.coach,
        `${ev.registeredMemberIds.length}/${ev.capacity}`,
      ]),
    };
  }, [
    kind,
    db,
    effectiveClubId,
    isClubLocked,
    scopeRole,
    cloudRoles,
    discipline,
    genderFilter,
    statusFilter,
    clubMap,
    includePhone,
    includeSignature,
  ]);

  const visibleColIndices = useMemo(
    () =>
      headers
        .map((h, i) => ({ h, i }))
        .filter(({ h }) => !hiddenCols.includes(h)),
    [headers, hiddenCols]
  );

  const visibleHeaders = visibleColIndices.map(({ h }) => h);
  const visibleRows = useMemo(
    () => rows.map((r) => visibleColIndices.map(({ i }) => r[i])),
    [rows, visibleColIndices]
  );

  const handlePrint = () => {
    document.body.classList.add('printing-sheet');
    window.setTimeout(() => {
      window.print();
      window.setTimeout(() => {
        document.body.classList.remove('printing-sheet');
      }, 300);
    }, 60);
  };

  const handleExportCsv = () => {
    const esc = (v: string) => `"${v.replace(/"/g, '""')}"`;
    const csv = [visibleHeaders.map(esc).join(';'), ...visibleRows.map((r) => r.map(esc).join(';'))].join('\n');
    const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `pulseclub_${kind}_${selectedClub ? selectedClub.id : 'tous'}_${todayIso}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6 w-full min-w-0">
      {/* Header */}
      <div className="no-print card-peach rounded-[28px] p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1.5 min-w-0">
          <p className="text-xs font-semibold text-apricot-600">
            Centre d’édition &amp; export administratif A4
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-petrol-900 dark:text-white leading-tight">
            Listes imprimables du <span className="text-apricot-600">club</span>
          </h1>
          <p className="text-sm text-petrol-700/85 dark:text-slate-300 max-w-xl">
            {isClubLocked && selectedClub
              ? `Listes réservées à « ${selectedClub.name} » : adhérents, émargements, inscriptions, groupes, paiements, plannings et rôles liés à ce club uniquement.`
              : 'Générez des listes prêtes à imprimer ou à exporter en CSV selon vos besoins : émargements papier, adhérents, assurances, groupes, paiements, plannings ou rôles liés.'}
          </p>
        </div>

        <div className="flex flex-wrap gap-2 shrink-0">
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-petrol-800/20 bg-white px-4 text-xs sm:text-sm font-bold text-petrol-900 hover:bg-petrol-50 cursor-pointer"
          >
            <Download className="h-4 w-4" />
            <span>CSV</span>
          </button>
          <button
            type="button"
            onClick={handlePrint}
            className="btn-amber inline-flex min-h-[44px] items-center gap-2 rounded-full bg-apricot-500 px-5 text-xs sm:text-sm font-bold text-petrol-950 hover:bg-apricot-400 cursor-pointer"
          >
            <Printer className="h-4 w-4" />
            <span>Imprimer (A4)</span>
          </button>
        </div>
      </div>

      {/* Template Picker */}
      <div className="no-print grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-7 gap-2.5 min-w-0">
        {LIST_DEFS.map((item) => {
          const Icon = item.icon;
          const active = kind === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setKind(item.id);
                setStatusFilter('all');
                setHiddenCols([]);
              }}
              className={`flex flex-col items-start gap-1.5 rounded-2xl p-3.5 text-left transition-all cursor-pointer min-w-0 ${
                active
                  ? 'card-petrol text-white'
                  : 'card-porcelain text-petrol-900 hover:border-apricot-400 dark:text-white'
              }`}
            >
              <Icon className={`h-4 w-4 shrink-0 ${active ? 'text-apricot-400' : 'text-petrol-600'}`} />
              <span className="font-display text-xs font-bold leading-snug">{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* Filters Toolbar */}
      <div className="no-print card-porcelain rounded-3xl p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 min-w-0">
        <div>
          <label className="field-label">Club</label>
          <select
            value={effectiveClubId}
            disabled={isClubLocked}
            onChange={(e) => setClubId(e.target.value)}
            className="field-select"
          >
            {isClubLocked && selectedClub ? (
              <option value={selectedClub.id}>{selectedClub.name}</option>
            ) : (
              <>
                <option value="all">Tous les clubs</option>
                {db.clubs.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </>
            )}
          </select>
        </div>

        {(kind === 'members' || kind === 'attendance' || kind === 'schedule' || kind === 'roles') && (
          <div>
            <label className="field-label">Discipline</label>
            <select
              value={discipline}
              onChange={(e) => setDiscipline(e.target.value as Discipline | 'all')}
              className="field-select"
            >
              <option value="all">Toutes</option>
              {disciplineOptions.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>
        )}

        {(kind === 'members' || kind === 'attendance') && (
          <div>
            <label className="field-label">Genre</label>
            <select
              value={genderFilter}
              onChange={(e) => setGenderFilter(e.target.value as 'all' | 'homme' | 'femme')}
              className="field-select"
            >
              <option value="all">Tous</option>
              <option value="femme">Femmes</option>
              <option value="homme">Hommes</option>
            </select>
          </div>
        )}

        {(kind === 'members' || kind === 'enrollments') && (
          <div>
            <label className="field-label">Statut</label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="field-select"
            >
              <option value="all">Tous les statuts</option>
              {kind === 'members' ? (
                <>
                  <option value="actif">Actif</option>
                  <option value="expire_bientot">Expire bientôt</option>
                  <option value="suspendu">Suspendu</option>
                  <option value="expire">Expiré</option>
                </>
              ) : (
                <>
                  <option value="en_attente">En attente</option>
                  <option value="en_revue">En revue</option>
                  <option value="valide">Validé</option>
                  <option value="refuse">Refusé</option>
                </>
              )}
            </select>
          </div>
        )}

        {(kind === 'members' || kind === 'attendance' || kind === 'roles') && (
          <div className="flex flex-wrap items-center gap-4 pt-2 sm:col-span-2 lg:col-span-4 text-xs font-semibold text-petrol-800 dark:text-slate-200">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={includePhone}
                onChange={(e) => setIncludePhone(e.target.checked)}
                className="h-4 w-4 accent-[#14404E]"
              />
              Afficher téléphone
            </label>
            {kind === 'members' && (
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeSignature}
                  onChange={(e) => setIncludeSignature(e.target.checked)}
                  className="h-4 w-4 accent-[#14404E]"
                />
                Ajouter colonne signature
              </label>
            )}
          </div>
        )}
        <div className="sm:col-span-2 lg:col-span-4 space-y-2 pt-2 border-t border-petrol-900/8 dark:border-white/10">
          <p className="text-xs font-bold text-petrol-800 dark:text-slate-200">
            Colonnes à imprimer / exporter ({visibleHeaders.length}/{headers.length})
          </p>
          <div className="flex flex-wrap gap-2">
            {headers.map((col) => {
              const checked = !hiddenCols.includes(col);
              return (
                <button
                  key={col}
                  type="button"
                  onClick={() => toggleCol(col)}
                  className={`min-h-[34px] rounded-full px-3 text-xs font-semibold cursor-pointer transition-colors ${
                    checked
                      ? 'bg-petrol-800 text-white'
                      : 'bg-petrol-50 text-petrol-600 line-through dark:bg-white/5 dark:text-slate-400'
                  }`}
                >
                  {col}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Live A4 Preview Sheet */}
      <section className="print-sheet card-porcelain rounded-[28px] overflow-hidden bg-white text-[#0F2E38] min-w-0">
        <div className="bg-[#14404E] px-5 py-5 sm:px-7 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <img
referrerPolicy="no-referrer"               src={getClubLogo(selectedClub || db.clubs[0])}
              alt={`Logo ${selectedClub?.name || db.settings.organizationName}`}
              className="h-12 w-12 shrink-0 rounded-full border-2 border-[#F5AA46] bg-white object-cover"
            />
            <div className="min-w-0">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#F7B762] truncate">
                {db.settings.organizationName} · {selectedClub ? selectedClub.name : 'Réseau complet'}
              </p>
              <h2 className="font-display text-lg sm:text-xl font-extrabold text-white mt-0.5 flex items-center gap-2">
                <FileSpreadsheet className="h-5 w-5 text-[#F5AA46] shrink-0" />
                <span className="truncate">Liste officielle — {activeDef.label}</span>
              </h2>
            </div>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <div className="text-xs font-mono text-white/85 sm:text-right">
              <p>Édité le {formatDateShort(todayIso)}</p>
              <p>{visibleRows.length} ligne(s)</p>
            </div>
            <QrBadge
              code={`PULSECLUB|LIST:${kind.toUpperCase()}|CLUB:${effectiveClubId}|DATE:${todayIso}|N:${visibleRows.length}`}
              size={52}
            />
          </div>
        </div>
        <div className="h-1 w-full bg-[#F5AA46]" />

        <div className="overflow-x-auto p-4 sm:p-6">
          <table className="w-full min-w-[600px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b-2 border-[#14404E]/20 text-[11px] font-bold uppercase tracking-wider text-[#14404E]">
                {visibleHeaders.map((h) => (
                  <th key={h} className="px-2.5 py-2.5 whitespace-nowrap">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#14404E]/10">
              {visibleRows.length === 0 ? (
                <tr>
                  <td
                    colSpan={Math.max(1, visibleHeaders.length)}
                    className="py-10 text-center text-sm text-[#5A727C]"
                  >
                    Aucune donnée ne correspond aux filtres sélectionnés.
                  </td>
                </tr>
              ) : (
                visibleRows.map((r, rIdx) => (
                  <tr key={rIdx} className={rIdx % 2 === 1 ? 'bg-[#F8FAFB]' : ''}>
                    {r.map((cell, cIdx) => (
                      <td
                        key={cIdx}
                        className="px-2.5 py-2.5 text-[#0F2E38] tabular-nums whitespace-nowrap"
                      >
                        {cell}
                      </td>
                    ))}
                  </tr>
                ))
              )}
            </tbody>
          </table>

          <div className="mt-6 pt-3 border-t border-[#14404E]/12 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-[#607A85]">
            <span>Document confidentiel conforme Loi 18-07 — réservé à l’administration {db.settings.organizationName}.</span>
            <span>Visa direction : __________________________</span>
          </div>
        </div>
      </section>
    </div>
  );
}
