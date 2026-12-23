import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  startAfter,
  updateDoc,
  type QueryDocumentSnapshot,
  type DocumentData,
} from 'firebase/firestore';
import { Database, ScrollText } from 'lucide-react';
import { auth, firestoreDb } from '../../lib/firebase';
import { PRIMARY_ADMIN_EMAIL } from '../../utils/governance';
import { DEFAULT_PLANS } from '../../data/seedData';
import type { AuditLogEntry, Club } from '../../types/pulseclub';
import type { CreateAuditLogInput } from '../../utils/auditLog';
import { FounderAuditLogView } from './FounderAuditLogView';
import { FounderDangerZone } from './FounderDangerZone';

type CatalogCategory = {
  id: string;
  label: string;
  description: string;
};

type CatalogEntry = {
  id: string;
  label: string;
  description: string;
  active: boolean;
  sortOrder: number;
  updatedAt?: string;
};

const CATEGORIES: CatalogCategory[] = [
  { id: 'disciplines', label: 'Disciplines sportives', description: 'Sports, activités et disciplines proposées dans les clubs.' },
  { id: 'membership_plans', label: 'Formules d’abonnement', description: 'Modèles globaux de formules et durées.' },
  { id: 'payment_methods', label: 'Moyens de paiement', description: 'Modes de règlement autorisés dans PulseClub.' },
  { id: 'cash_categories', label: 'Catégories de caisse', description: 'Catégories de recettes et de dépenses.' },
  { id: 'event_types', label: 'Types d’événements', description: 'Cours, séances, événements et réservations.' },
  { id: 'tournament_formats', label: 'Formats de tournois', description: 'Formats et modèles de compétition.' },
  { id: 'loyalty_badges', label: 'Badges', description: 'Badges et niveaux de progression.' },
  { id: 'loyalty_challenges', label: 'Défis', description: 'Défis et objectifs de fidélité.' },
  { id: 'loyalty_rewards', label: 'Récompenses', description: 'Récompenses et avantages.' },
  { id: 'services', label: 'Services', description: 'Services proposés par les clubs.' },
  { id: 'product_categories', label: 'Catégories de produits', description: 'Familles du catalogue et du stock.' },
  { id: 'order_statuses', label: 'Statuts de commande', description: 'États de suivi des commandes.' },
];

const PAGE_SIZE = 25;

async function requireVerifiedFounder() {
  const actor = auth.currentUser;
  if (!actor) throw new Error('Votre session a expiré. Reconnectez-vous avec le compte Founder.');
  await actor.reload();
  await actor.getIdToken(true);
  if (!actor.emailVerified || actor.email?.trim().toLowerCase() !== PRIMARY_ADMIN_EMAIL) {
    throw new Error('Accès refusé : connectez-vous avec ' + PRIMARY_ADMIN_EMAIL + ' et vérifiez son adresse e-mail, puis rechargez votre session.');
  }
  return actor;
}

function readableCloudError(error: unknown, action: string): string {
  const message = error instanceof Error ? error.message : String(error);
  if (message.toLowerCase().includes('permission-denied') || message.toLowerCase().includes('missing or insufficient permissions')) {
    return 'Accès Cloud refusé pendant ' + action + '. Vérifiez que les autorisations de votre espace Cloud sont correctement configurées, puis reconnectez le compte Founder si une écriture est refusée.';
  }
  return (message || 'Une erreur Cloud est survenue.').replace(/Firebase/gi, 'Cloud').replace(/Firestore/gi, 'Cloud');
}

type InitialCatalogSeed = {
  categoryId: string;
  id: string;
  label: string;
  description: string;
  sortOrder: number;
  extra?: Record<string, unknown>;
};

/**
 * Import initial des valeurs historiques vers le catalogue global.
 * Chaque identifiant est déterministe et chaque document est créé uniquement
 * s'il est absent : une configuration déjà gérée par Founder n'est jamais écrasée.
 */
const INITIAL_CATALOG_SEED: InitialCatalogSeed[] = [
  ...[
    ['musculation', 'Musculation'],
    ['crossfit', 'CrossFit'],
    ['natation', 'Natation'],
    ['padel', 'Padel'],
    ['tennis', 'Tennis'],
    ['boxe-mma', 'Boxe & MMA'],
    ['yoga-pilates', 'Yoga & Pilates'],
    ['basket-ball', 'Basket-ball'],
  ].map(([id, label], index) => ({
    categoryId: 'disciplines',
    id,
    label,
    description: 'Discipline historique importée lors de la migration du catalogue central.',
    sortOrder: index + 1,
  })),
  ...DEFAULT_PLANS.map((plan, index) => ({
    categoryId: 'membership_plans',
    id: plan.id,
    label: plan.label,
    description: plan.audience,
    sortOrder: index + 1,
    extra: {
      planType: plan.id,
      durationDays: plan.durationDays,
      indicativePrice: plan.price,
      multiClub: plan.multiClub,
      includesClasses: plan.includesClasses,
      highlight: Boolean(plan.highlight),
      currency: 'DZD',
    },
  })),
  { categoryId: 'payment_methods', id: 'cash', label: 'Espèces', description: 'Paiement en espèces.', sortOrder: 1, extra: { methodCode: 'cash' } },
  { categoryId: 'payment_methods', id: 'carte-prepayee', label: 'Carte prépayée', description: 'Paiement via le solde de la carte prépayée.', sortOrder: 2, extra: { methodCode: 'carte_prepayee' } },
  { categoryId: 'event_types', id: 'cours', label: 'Cours', description: 'Séance encadrée par un coach.', sortOrder: 1, extra: { kindCode: 'cours' } },
  { categoryId: 'event_types', id: 'libre', label: 'Accès libre', description: 'Séance en accès libre.', sortOrder: 2, extra: { kindCode: 'libre' } },
  { categoryId: 'event_types', id: 'tournoi', label: 'Tournoi', description: 'Événement compétitif.', sortOrder: 3, extra: { kindCode: 'tournoi' } },
  { categoryId: 'tournament_formats', id: 'elimination-directe', label: 'Élimination directe', description: 'Tableau à élimination directe.', sortOrder: 1, extra: { formatCode: 'elimination_directe' } },
  { categoryId: 'tournament_formats', id: 'poules-elimination', label: 'Poules + élimination', description: 'Phase de poules suivie d’un tableau final.', sortOrder: 2, extra: { formatCode: 'poules_elimination' } },
  { categoryId: 'tournament_formats', id: 'championnat', label: 'Championnat', description: 'Rencontres organisées en championnat.', sortOrder: 3, extra: { formatCode: 'championnat' } },
];

function toEntry(id: string, data: DocumentData): CatalogEntry {
  const updatedAt = data.updatedAt?.toDate?.();
  return {
    id,
    label: typeof data.label === 'string' ? data.label : '',
    description: typeof data.description === 'string' ? data.description : '',
    active: data.active !== false,
    sortOrder: Number.isFinite(data.sortOrder) ? Number(data.sortOrder) : 0,
    updatedAt: updatedAt instanceof Date ? updatedAt.toLocaleString('fr-FR') : undefined,
  };
}

export interface FounderDataManagerViewProps {
  auditLogs?: AuditLogEntry[];
  clubs?: Club[];
  isPrimaryAdmin?: boolean;
  initialTab?: 'referentiels' | 'journal';
  onLogAuditEvent?: (
    input: Omit<CreateAuditLogInput, 'actorUid' | 'actorEmail' | 'actorName' | 'actorRole'>
  ) => void;
  onDataWiped?: (options?: { resetLocal?: boolean }) => void;
}

export function FounderDataManagerView({
  auditLogs = [],
  clubs = [],
  isPrimaryAdmin = false,
  initialTab = 'referentiels',
  onLogAuditEvent,
  onDataWiped,
}: FounderDataManagerViewProps = {}) {
  const [activeTab, setActiveTab] = useState<'referentiels' | 'journal'>(initialTab);
  const [categoryId, setCategoryId] = useState(CATEGORIES[0].id);
  const [items, setItems] = useState<CatalogEntry[]>([]);
  const [cursor, setCursor] = useState<QueryDocumentSnapshot<DocumentData> | null>(null);
  const [hasMore, setHasMore] = useState(true);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [search, setSearch] = useState('');
  const [showInactive, setShowInactive] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [label, setLabel] = useState('');
  const [description, setDescription] = useState('');
  const [sortOrder, setSortOrder] = useState('0');

  const category = useMemo(() => CATEGORIES.find((item) => item.id === categoryId) || CATEGORIES[0], [categoryId]);
  const itemsPath = useMemo(() => collection(firestoreDb, 'platform_catalogs', categoryId, 'items'), [categoryId]);

  const loadPage = useCallback(async (reset = false) => {
    if (loading) return;
    setLoading(true);
    setError('');
    try {
      const constraints = [orderBy('updatedAt', 'desc'), limit(PAGE_SIZE)];
      const pageQuery = query(itemsPath, ...(reset || !cursor ? constraints : [orderBy('updatedAt', 'desc'), startAfter(cursor), limit(PAGE_SIZE)]));
      const snapshot = await getDocs(pageQuery);
      const nextItems = snapshot.docs.map((entry) => toEntry(entry.id, entry.data()));
      setItems((previous) => reset ? nextItems : [...previous, ...nextItems]);
      setCursor(snapshot.docs.length ? snapshot.docs[snapshot.docs.length - 1] : reset ? null : cursor);
      setHasMore(snapshot.docs.length === PAGE_SIZE);
    } catch (err) {
      setError(readableCloudError(err, 'le chargement du référentiel'));
    } finally {
      setLoading(false);
    }
  }, [cursor, itemsPath, loading]);

  useEffect(() => {
    setItems([]);
    setCursor(null);
    setHasMore(true);
    setSearch('');
    setShowInactive(false);
    setEditingId(null);
    setError('');
    void loadPage(true);
  // category change intentionally resets the cursor and list.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [categoryId]);

  const resetForm = () => {
    setEditingId(null);
    setLabel('');
    setDescription('');
    setSortOrder('0');
  };

  const saveEntry = async (event: React.FormEvent) => {
    event.preventDefault();
    const cleanLabel = label.trim();
    if (!cleanLabel) {
      setError('Indiquez un libellé.');
      return;
    }
    setSaving(true);
    setError('');
    setNotice('');
    try {
      const actor = await requireVerifiedFounder();
      const payload = {
        label: cleanLabel.slice(0, 120),
        labelLower: cleanLabel.toLocaleLowerCase('fr'),
        description: description.trim().slice(0, 500),
        sortOrder: Math.max(0, Math.min(999999, Number(sortOrder) || 0)),
        scope: 'global',
        updatedBy: actor.uid,
        updatedAt: serverTimestamp(),
      };
      if (editingId) {
        await updateDoc(doc(itemsPath, editingId), payload);
        await addDoc(collection(firestoreDb, 'platform_catalog_audit'), {
          categoryId, itemId: editingId, action: 'update', actorUid: actor.uid,
          actorEmail: actor.email || '', label: cleanLabel, createdAt: serverTimestamp(),
        });
        onLogAuditEvent?.({
          category: 'catalog',
          severity: 'info',
          action: 'Référentiel modifié',
          summary: `Élément « ${cleanLabel} » mis à jour dans « ${category.label} ».`,
          targetType: 'catalog_ref',
          targetId: editingId,
          targetLabel: cleanLabel,
          metadata: { categoryId, sortOrder: payload.sortOrder },
        });
        setNotice('Élément modifié.');
      } else {
        const created = await addDoc(itemsPath, {
          ...payload, active: true, createdBy: actor.uid, createdAt: serverTimestamp(),
        });
        await addDoc(collection(firestoreDb, 'platform_catalog_audit'), {
          categoryId, itemId: created.id, action: 'create', actorUid: actor.uid,
          actorEmail: actor.email || '', label: cleanLabel, createdAt: serverTimestamp(),
        });
        onLogAuditEvent?.({
          category: 'catalog',
          severity: 'info',
          action: 'Référentiel créé',
          summary: `Élément « ${cleanLabel} » ajouté dans « ${category.label} ».`,
          targetType: 'catalog_ref',
          targetId: created.id,
          targetLabel: cleanLabel,
          metadata: { categoryId, sortOrder: payload.sortOrder },
        });
        setNotice('Élément créé dans le référentiel global.');
      }
      resetForm();
      setItems([]);
      setCursor(null);
      setHasMore(true);
      await loadPage(true);
    } catch (err) {
      setError(readableCloudError(err, 'l’enregistrement du référentiel'));
    } finally {
      setSaving(false);
    }
  };

  const editEntry = (entry: CatalogEntry) => {
    setEditingId(entry.id);
    setLabel(entry.label);
    setDescription(entry.description);
    setSortOrder(String(entry.sortOrder));
    setNotice('');
  };

  const toggleActive = async (entry: CatalogEntry) => {
    setError('');
    setNotice('');
    try {
      const actor = await requireVerifiedFounder();
      await updateDoc(doc(itemsPath, entry.id), {
        active: !entry.active,
        updatedBy: actor.uid,
        updatedAt: serverTimestamp(),
      });
      await addDoc(collection(firestoreDb, 'platform_catalog_audit'), {
        categoryId, itemId: entry.id, action: entry.active ? 'archive' : 'restore',
        actorUid: actor.uid, actorEmail: actor.email || '', label: entry.label,
        createdAt: serverTimestamp(),
      });
      onLogAuditEvent?.({
        category: 'catalog',
        severity: entry.active ? 'warning' : 'info',
        action: entry.active ? 'Référentiel désactivé' : 'Référentiel réactivé',
        summary: `Élément « ${entry.label} » ${entry.active ? 'désactivé (historique conservé)' : 'réactivé'} dans « ${category.label} ».`,
        targetType: 'catalog_ref',
        targetId: entry.id,
        targetLabel: entry.label,
        metadata: { categoryId, active: !entry.active },
      });
      setItems((previous) => previous.map((item) => item.id === entry.id ? { ...item, active: !entry.active } : item));
      setNotice(entry.active ? 'Élément désactivé (historique conservé).' : 'Élément réactivé.');
    } catch (err) {
      setError(readableCloudError(err, 'la modification du statut'));
    }
  };

  const importInitialCatalog = async () => {
    setSaving(true);
    setError('');
    setNotice('');
    let createdCount = 0;
    let existingCount = 0;
    try {
      const actor = await requireVerifiedFounder();
      for (const entry of INITIAL_CATALOG_SEED) {
        const ref = doc(firestoreDb, 'platform_catalogs', entry.categoryId, 'items', entry.id);
        const existing = await getDoc(ref);
        if (existing.exists()) {
          existingCount += 1;
          continue;
        }
        await setDoc(ref, {
          label: entry.label,
          labelLower: entry.label.toLocaleLowerCase('fr'),
          description: entry.description,
          sortOrder: entry.sortOrder,
          scope: 'global',
          active: true,
          ...entry.extra,
          createdBy: actor.uid,
          updatedBy: actor.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
          seedVersion: 1,
        });
        await addDoc(collection(firestoreDb, 'platform_catalog_audit'), {
          categoryId: entry.categoryId,
          itemId: entry.id,
          action: 'seed_import',
          actorUid: actor.uid,
          actorEmail: actor.email || '',
          label: entry.label,
          createdAt: serverTimestamp(),
        });
        createdCount += 1;
      }
      onLogAuditEvent?.({
        category: 'data',
        severity: createdCount > 0 ? 'info' : 'info',
        action: 'Import initial des référentiels',
        summary: `${createdCount} élément(s) créé(s), ${existingCount} déjà présent(s) conservé(s).`,
        targetType: 'platform_catalogs',
        metadata: { createdCount, existingCount },
      });
      setNotice(`Import terminé : ${createdCount} élément(s) créé(s), ${existingCount} déjà présent(s) conservé(s). Aucune donnée existante n’a été écrasée.`);
      setItems([]);
      setCursor(null);
      setHasMore(true);
      await loadPage(true);
    } catch (err) {
      setError(readableCloudError(err, 'l’import initial des référentiels'));
    } finally {
      setSaving(false);
    }
  };

  const visibleItems = items.filter((item) =>
    (showInactive || item.active) &&
    (!search.trim() || item.label.toLocaleLowerCase('fr').includes(search.trim().toLocaleLowerCase('fr')))
  );

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6">
      <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-slate-200 bg-white p-1.5 shadow-sm dark:border-white/10 dark:bg-[#1e223d]">
        <button
          type="button"
          onClick={() => setActiveTab('referentiels')}
          className={`inline-flex min-h-10 flex-1 items-center justify-center gap-2 rounded-xl px-4 text-xs font-extrabold transition sm:flex-none ${
            activeTab === 'referentiels'
              ? 'bg-[#1E223D] text-white shadow-sm'
              : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-white/5'
          }`}
        >
          <Database className="h-4 w-4" />
          Données & Référentiels
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('journal')}
          className={`inline-flex min-h-10 flex-1 items-center justify-center gap-2 rounded-xl px-4 text-xs font-extrabold transition sm:flex-none ${
            activeTab === 'journal'
              ? 'bg-[#1E223D] text-white shadow-sm'
              : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-white/5'
          }`}
        >
          <ScrollText className="h-4 w-4" />
          Journal des événements
          {auditLogs.length > 0 && (
            <span className="rounded-full bg-amber-400 px-2 py-0.5 text-[10px] font-black text-slate-950 tabular-nums">
              {auditLogs.length}
            </span>
          )}
        </button>
      </div>

      {activeTab === 'journal' ? (
        <FounderAuditLogView
          localLogs={auditLogs}
          clubs={clubs}
          isPrimaryAdmin={isPrimaryAdmin}
        />
      ) : (
        <>
      <header className="rounded-3xl bg-gradient-to-br from-[#1E223D] to-[#1D5360] p-6 text-white shadow-lg">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#F6B85A]">Founder · gouvernance globale</p>
        <h1 className="mt-2 text-2xl font-black sm:text-3xl">Référentiels & données métier</h1>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-white/75">Gérez les listes communes de PulseClub. Les éléments sont enregistrés dans le Cloud, avec pagination progressive et historique des actions.</p>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button type="button" disabled={saving} onClick={() => void importInitialCatalog()} className="min-h-10 rounded-full bg-amber-400 px-4 text-xs font-extrabold text-slate-950 disabled:opacity-50">
            {saving ? 'Traitement…' : 'Importer les valeurs initiales'}
          </button>
          <span className="text-[11px] text-white/65">Import sûr et relançable : les IDs déjà présents ne sont jamais remplacés.</span>
        </div>
      </header>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_360px]">
        <section className="min-w-0 space-y-4 rounded-3xl border border-slate-200 bg-white p-4 shadow-sm dark:border-white/10 dark:bg-[#1e223d] sm:p-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <label className="min-w-0 flex-1 space-y-1.5">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Famille de données</span>
              <select value={categoryId} onChange={(event) => setCategoryId(event.target.value)} className="min-h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm font-semibold text-slate-800 outline-none focus:border-amber-400 dark:border-white/10 dark:bg-white/5 dark:text-white">
                {CATEGORIES.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
              </select>
            </label>
            <label className="flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300">
              <input type="checkbox" checked={showInactive} onChange={(event) => setShowInactive(event.target.checked)} />
              Inclure les éléments désactivés
            </label>
          </div>
          <div>
            <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">{category.label}</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">{category.description}</p>
          </div>
          <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Filtrer les éléments chargés…" className="min-h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm outline-none focus:border-amber-400 dark:border-white/10 dark:bg-white/5 dark:text-white" />
          <div className="space-y-2">
            {visibleItems.map((entry) => (
              <article key={entry.id} className="flex flex-col gap-3 rounded-2xl border border-slate-200 p-3 dark:border-white/10 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-bold text-slate-900 dark:text-white">{entry.label}</h3>
                    <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${entry.active ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-600'}`}>{entry.active ? 'Actif' : 'Désactivé'}</span>
                  </div>
                  {entry.description && <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{entry.description}</p>}
                  <p className="mt-1 text-[10px] text-slate-400">ID : {entry.id} · Ordre : {entry.sortOrder}{entry.updatedAt ? ` · Modifié : ${entry.updatedAt}` : ''}</p>
                </div>
                <div className="flex shrink-0 gap-2">
                  <button type="button" onClick={() => editEntry(entry)} className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-white/10 dark:text-slate-200 dark:hover:bg-white/5">Modifier</button>
                  <button type="button" onClick={() => void toggleActive(entry)} className="rounded-xl bg-slate-100 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-200 dark:bg-white/10 dark:text-slate-200">{entry.active ? 'Désactiver' : 'Restaurer'}</button>
                </div>
              </article>
            ))}
            {!loading && visibleItems.length === 0 && <p className="rounded-2xl border border-dashed border-slate-200 p-6 text-center text-sm text-slate-500 dark:border-white/10">Aucun élément correspondant dans les lots chargés.</p>}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4 dark:border-white/10">
            <p className="text-xs text-slate-500">{items.length} élément(s) chargé(s) · lots de {PAGE_SIZE}</p>
            <button type="button" disabled={!hasMore || loading} onClick={() => void loadPage(false)} className="min-h-10 rounded-full bg-[#272C4E] px-5 text-xs font-bold text-white disabled:opacity-40">{loading ? 'Chargement…' : hasMore ? 'Charger la suite' : 'Fin de la liste'}</button>
          </div>
          {error && <p role="alert" className="rounded-xl bg-rose-50 p-3 text-xs font-semibold text-rose-700">{error}</p>}
          {notice && <p role="status" className="rounded-xl bg-emerald-50 p-3 text-xs font-semibold text-emerald-800">{notice}</p>}
        </section>

        <aside className="h-fit rounded-3xl border border-slate-200 bg-white p-4 shadow-sm dark:border-white/10 dark:bg-[#1e223d] sm:p-5">
          <p className="text-xs font-bold uppercase tracking-wider text-amber-600">Éditeur</p>
          <h2 className="mt-1 text-lg font-extrabold text-slate-900 dark:text-white">{editingId ? 'Modifier un élément' : 'Créer un élément'}</h2>
          <form onSubmit={(event) => void saveEntry(event)} className="mt-4 space-y-3">
            <label className="block space-y-1"><span className="text-xs font-bold text-slate-600 dark:text-slate-300">Libellé *</span><input required maxLength={120} value={label} onChange={(event) => setLabel(event.target.value)} className="min-h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm dark:border-white/10 dark:bg-white/5 dark:text-white" /></label>
            <label className="block space-y-1"><span className="text-xs font-bold text-slate-600 dark:text-slate-300">Description</span><textarea rows={4} maxLength={500} value={description} onChange={(event) => setDescription(event.target.value)} className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm dark:border-white/10 dark:bg-white/5 dark:text-white" /></label>
            <label className="block space-y-1"><span className="text-xs font-bold text-slate-600 dark:text-slate-300">Ordre d’affichage</span><input type="number" min="0" max="999999" value={sortOrder} onChange={(event) => setSortOrder(event.target.value)} className="min-h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm dark:border-white/10 dark:bg-white/5 dark:text-white" /></label>
            <button disabled={saving} type="submit" className="min-h-11 w-full rounded-xl bg-amber-400 px-4 text-sm font-extrabold text-slate-950 disabled:opacity-50">{saving ? 'Enregistrement…' : editingId ? 'Enregistrer les modifications' : 'Créer dans le Cloud'}</button>
            {editingId && <button type="button" onClick={resetForm} className="min-h-10 w-full rounded-xl border border-slate-200 px-4 text-xs font-bold text-slate-600 dark:border-white/10 dark:text-slate-300">Annuler la modification</button>}
          </form>
          <p className="mt-4 text-[11px] leading-relaxed text-slate-500">Portée : globale PulseClub. Les données des clubs et les opérations financières ne sont pas modifiables depuis ce formulaire générique.</p>
        </aside>
      </div>
      <FounderDangerZone
        isPrimaryAdmin={isPrimaryAdmin}
        catalogCategoryIds={CATEGORIES.map((item) => item.id)}
        onLogAuditEvent={onLogAuditEvent}
        onDataWiped={(options) => {
          setItems([]);
          setCursor(null);
          setHasMore(true);
          onDataWiped?.(options);
          void loadPage(true);
        }}
      />
        </>
      )}
    </div>
  );
}
