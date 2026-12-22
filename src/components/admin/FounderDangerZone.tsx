import { useMemo, useState } from 'react';
import {
  collection,
  getDocs,
  limit,
  query,
  writeBatch,
  type CollectionReference,
  type DocumentData,
} from 'firebase/firestore';
import {
  AlertTriangle,
  DatabaseZap,
  ExternalLink,
  Loader2,
  ShieldAlert,
  Trash2,
  UserX,
} from 'lucide-react';
import { auth, FIREBASE_PROJECT_ID, firestoreDb, isQuotaExceededError } from '../../lib/firebase';
import { PRIMARY_ADMIN_EMAIL } from '../../utils/governance';
import type { CreateAuditLogInput } from '../../utils/auditLog';
import { Modal } from '../shared/UiPrimitives';

/**
 * Exhaustive list of deletable root Firestore collections (matching firestore.rules).
 * `users` and `admins` are placed last so primary governance stays coherent during the sweep.
 */
const ROOT_COLLECTIONS_TO_WIPE: readonly string[] = [
  'ads',
  'catalog_items',
  'catalog_orders',
  'club_role_requests',
  'club_votes',
  'clubs',
  'coaches',
  'enrollments',
  'feedbacks',
  'friction_pins',
  'groups',
  'holidays',
  'karma_gifts',
  'members',
  'minute_offers',
  'mood_checkins',
  'moonshot_votes',
  'payments',
  'role_profiles',
  'schedule_events',
  'skill_barter',
  'social_beacons',
  'tournaments',
  'trust_items',
  'users',
  'admins',
];

const PROTECTED_AUDIT_COLLECTIONS: readonly string[] = [
  'platform_catalog_audit',
  'founder_audit_logs',
];

const BATCH_SIZE = 150;
const MAX_BATCHES_PER_COLLECTION = 100;
const CONFIRM_COLLECTIONS_PHRASE = 'SUPPRIMER TOUT';

interface CollectionSweepResult {
  name: string;
  deleted: number;
  error?: string;
}

interface SweepSummary {
  totalDeleted: number;
  results: CollectionSweepResult[];
  abortedByQuota: boolean;
}

async function verifyFounderSession() {
  const actor = auth.currentUser;
  if (!actor) {
    throw new Error('Votre session a expiré. Reconnectez-vous avec le compte Founder.');
  }
  await actor.reload();
  await actor.getIdToken(true);
  if (!actor.emailVerified || actor.email?.trim().toLowerCase() !== PRIMARY_ADMIN_EMAIL) {
    throw new Error(
      `Accès refusé : connectez-vous avec ${PRIMARY_ADMIN_EMAIL} et vérifiez son adresse e-mail, puis rechargez votre session.`
    );
  }
  return actor;
}

function formatSweepError(error: unknown): string {
  if (isQuotaExceededError(error)) {
    return 'Quota Cloud dépassé — suppression interrompue pour éviter des requêtes inutiles.';
  }
  const message = error instanceof Error ? error.message : String(error);
  const lower = message.toLowerCase();
  if (lower.includes('permission-denied') || lower.includes('missing or insufficient permissions')) {
    return 'Permission refusée par les règles de sécurité Cloud.';
  }
  return message || 'Erreur inconnue.';
}

async function deleteCollectionInBatches(
  colRef: CollectionReference<DocumentData>,
  onBatchDeleted: (count: number) => void,
  beforeParentDelete?: (parentDocId: string) => Promise<number>
): Promise<{ deleted: number; abortedByQuota: boolean }> {
  let deleted = 0;

  for (let pass = 0; pass < MAX_BATCHES_PER_COLLECTION; pass += 1) {
    const snap = await getDocs(query(colRef, limit(BATCH_SIZE)));
    if (snap.empty) break;

    if (beforeParentDelete) {
      for (const parentDoc of snap.docs) {
        const nestedDeleted = await beforeParentDelete(parentDoc.id);
        deleted += nestedDeleted;
      }
    }

    const batch = writeBatch(firestoreDb);
    snap.docs.forEach((entry) => batch.delete(entry.ref));
    await batch.commit();

    deleted += snap.size;
    onBatchDeleted(snap.size);

    if (snap.size < BATCH_SIZE) break;
  }

  return { deleted, abortedByQuota: false };
}

export interface FounderDangerZoneProps {
  isPrimaryAdmin: boolean;
  catalogCategoryIds: readonly string[];
  onLogAuditEvent?: (
    input: Omit<CreateAuditLogInput, 'actorUid' | 'actorEmail' | 'actorName' | 'actorRole'>
  ) => void;
  onDataWiped?: () => void;
}

export function FounderDangerZone({
  isPrimaryAdmin,
  catalogCategoryIds,
  onLogAuditEvent,
  onDataWiped,
}: FounderDangerZoneProps) {
  const [collectionsModalOpen, setCollectionsModalOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [confirmText, setConfirmText] = useState('');
  const [wiping, setWiping] = useState(false);
  const [currentTarget, setCurrentTarget] = useState('');
  const [liveDeletedCount, setLiveDeletedCount] = useState(0);
  const [sweepError, setSweepError] = useState('');
  const [summary, setSummary] = useState<SweepSummary | null>(null);

  const authUsersConsoleUrl = useMemo(
    () => `https://console.firebase.google.com/project/${FIREBASE_PROJECT_ID}/authentication/users`,
    []
  );

  if (!isPrimaryAdmin) {
    return null;
  }

  const canConfirmWipe = confirmText.trim().toUpperCase() === CONFIRM_COLLECTIONS_PHRASE && !wiping;

  const openCollectionsModal = () => {
    setConfirmText('');
    setSweepError('');
    setSummary(null);
    setLiveDeletedCount(0);
    setCurrentTarget('');
    setCollectionsModalOpen(true);
  };

  const closeCollectionsModal = () => {
    if (wiping) return;
    setCollectionsModalOpen(false);
  };

  const handleWipeAllCollections = async () => {
    if (!canConfirmWipe) return;
    setWiping(true);
    setSweepError('');
    setSummary(null);
    setLiveDeletedCount(0);

    const results: CollectionSweepResult[] = [];
    let totalDeleted = 0;
    let abortedByQuota = false;

    try {
      await verifyFounderSession();

      // 1. Delete platform_catalogs/{categoryId}/items subcollections
      for (const categoryId of catalogCategoryIds) {
        if (abortedByQuota) break;
        const label = `platform_catalogs/${categoryId}/items`;
        setCurrentTarget(label);
        try {
          const outcome = await deleteCollectionInBatches(
            collection(firestoreDb, 'platform_catalogs', categoryId, 'items'),
            (delta) => setLiveDeletedCount((prev) => prev + delta)
          );
          totalDeleted += outcome.deleted;
          results.push({ name: label, deleted: outcome.deleted });
        } catch (err) {
          const msg = formatSweepError(err);
          results.push({ name: label, deleted: 0, error: msg });
          if (isQuotaExceededError(err)) {
            abortedByQuota = true;
            break;
          }
        }
      }

      // 2. Delete all root collections (and known nested subcollections before parent docs)
      for (const colName of ROOT_COLLECTIONS_TO_WIPE) {
        if (abortedByQuota) break;
        setCurrentTarget(colName);
        let colDeleted = 0;
        try {
          const beforeDelete =
            colName === 'groups'
              ? async (groupId: string) => {
                  const nested = await deleteCollectionInBatches(
                    collection(firestoreDb, 'groups', groupId, 'memberships'),
                    (delta) => setLiveDeletedCount((prev) => prev + delta)
                  );
                  return nested.deleted;
                }
              : colName === 'users'
              ? async (userId: string) => {
                  const nested = await deleteCollectionInBatches(
                    collection(firestoreDb, 'users', userId, 'private'),
                    (delta) => setLiveDeletedCount((prev) => prev + delta)
                  );
                  return nested.deleted;
                }
              : undefined;

          const outcome = await deleteCollectionInBatches(
            collection(firestoreDb, colName),
            (delta) => {
              colDeleted += delta;
              setLiveDeletedCount((prev) => prev + delta);
            },
            beforeDelete
          );
          colDeleted = outcome.deleted;
          totalDeleted += colDeleted;
          results.push({ name: colName, deleted: colDeleted });
        } catch (err) {
          const msg = formatSweepError(err);
          totalDeleted += colDeleted;
          results.push({ name: colName, deleted: colDeleted, error: msg });
          if (isQuotaExceededError(err)) {
            abortedByQuota = true;
            break;
          }
        }
      }

      setSummary({ totalDeleted, results, abortedByQuota });
      setCurrentTarget('');
      onLogAuditEvent?.({
        category: 'security',
        severity: 'critical',
        action: 'Purge globale des collections Cloud',
        summary: `${totalDeleted} document(s) supprimé(s) sur ${results.length} collection(s)${abortedByQuota ? ' (interrompu : quota)' : ''}.`,
        targetType: 'database',
        metadata: {
          totalDeleted,
          collectionsProcessed: results.length,
          errorCount: results.filter((r) => Boolean(r.error)).length,
          abortedByQuota,
        },
      });
      onDataWiped?.();
    } catch (err) {
      setSweepError(formatSweepError(err));
    } finally {
      setWiping(false);
    }
  };

  const errorResults = summary?.results.filter((r) => Boolean(r.error)) ?? [];

  return (
    <section
      aria-labelledby="founder-danger-zone-title"
      className="rounded-3xl border border-rose-200 bg-rose-50/70 p-5 shadow-sm dark:border-rose-500/30 dark:bg-rose-950/20 sm:p-6"
    >
      <div className="flex flex-wrap items-start gap-3">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-rose-600 text-white shadow-sm">
          <ShieldAlert className="h-5 w-5" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-rose-700 dark:text-rose-300">
            Zone critique · Founder uniquement
          </p>
          <h2
            id="founder-danger-zone-title"
            className="mt-1 text-lg font-black text-rose-950 dark:text-white sm:text-xl"
          >
            Réinitialisation & suppression globale
          </h2>
          <p className="mt-1 max-w-3xl text-xs leading-relaxed text-rose-900/80 dark:text-rose-100/80 sm:text-sm">
            Actions irréversibles réservées au compte Fondateur vérifié ({PRIMARY_ADMIN_EMAIL}).
            Une double confirmation est exigée avant toute exécution.
          </p>
        </div>
      </div>

      <div className="mt-5 grid gap-4 md:grid-cols-2">
        <article className="flex flex-col justify-between gap-4 rounded-2xl border border-rose-200/90 bg-white p-4 dark:border-rose-500/25 dark:bg-[#1e223d]">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-rose-700 dark:text-rose-300">
              <DatabaseZap className="h-4 w-4 shrink-0" />
              <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                Supprimer toutes les collections
              </h3>
            </div>
            <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              Supprime par lots les documents de toutes les collections de la base de données
              Cloud ({ROOT_COLLECTIONS_TO_WIPE.length} collections racines, sous-collections
              privées/membres et {catalogCategoryIds.length} familles de référentiels). Les
              journaux d’audit immuables restent protégés par les règles de sécurité.
            </p>
          </div>
          <button
            type="button"
            onClick={openCollectionsModal}
            className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-rose-600 px-4 text-xs font-extrabold text-white shadow-sm transition hover:bg-rose-700 active:scale-[0.99] sm:text-sm"
          >
            <Trash2 className="h-4 w-4" />
            Supprimer toutes les collections
          </button>
        </article>

        <article className="flex flex-col justify-between gap-4 rounded-2xl border border-amber-200/90 bg-white p-4 dark:border-amber-500/25 dark:bg-[#1e223d]">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-amber-700 dark:text-amber-300">
              <UserX className="h-4 w-4 shrink-0" />
              <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                Supprimer tous les utilisateurs Auth
              </h3>
            </div>
            <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              La suppression groupée des comptes depuis l’authentification Firebase ne peut pas
              être exécutée directement depuis le navigateur : utilisez la console Firebase ou un
              serveur dédié autorisé.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setAuthModalOpen(true)}
            className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-amber-600 px-4 text-xs font-extrabold text-white shadow-sm transition hover:bg-amber-700 active:scale-[0.99] sm:text-sm"
          >
            <UserX className="h-4 w-4" />
            Supprimer tous les utilisateurs Auth
          </button>
        </article>
      </div>

      {/* Modal 1 : Wipe all Firestore collections */}
      <Modal
        open={collectionsModalOpen}
        onClose={closeCollectionsModal}
        title="Supprimer toutes les collections Cloud"
        subtitle="Action définitive et irréversible — vérification Founder requise."
        maxWidth="max-w-2xl"
      >
        <div className="space-y-4">
          <div className="rounded-2xl border border-rose-200 bg-rose-50 p-3.5 text-xs leading-relaxed text-rose-900 dark:border-rose-500/30 dark:bg-rose-950/35 dark:text-rose-100">
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600 dark:text-rose-300" />
              <div className="space-y-1">
                <p className="font-extrabold">
                  Cette opération efface définitivement toutes les données enregistrées dans les
                  collections autorisées de votre base Cloud.
                </p>
                <p>
                  Les journaux d’audit en ajout seul ({PROTECTED_AUDIT_COLLECTIONS.join(', ')}) sont
                  verrouillés contre la suppression par les règles de sécurité et seront conservés.
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3 dark:border-white/10 dark:bg-white/5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-300">
              Collections ciblées ({ROOT_COLLECTIONS_TO_WIPE.length} + {catalogCategoryIds.length} référentiels)
            </p>
            <p className="mt-1.5 break-words font-mono text-[11px] leading-relaxed text-slate-700 dark:text-slate-200">
              {ROOT_COLLECTIONS_TO_WIPE.join(', ')}, platform_catalogs/*/items
            </p>
          </div>

          {!summary && (
            <label className="block space-y-1.5">
              <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                Pour confirmer, saisissez exactement :{' '}
                <strong className="font-mono text-rose-700 dark:text-rose-300">
                  {CONFIRM_COLLECTIONS_PHRASE}
                </strong>
              </span>
              <input
                type="text"
                value={confirmText}
                disabled={wiping}
                onChange={(event) => setConfirmText(event.target.value)}
                placeholder={CONFIRM_COLLECTIONS_PHRASE}
                autoComplete="off"
                className="min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm font-bold text-slate-900 outline-none focus:border-rose-500 disabled:opacity-60 dark:border-white/15 dark:bg-white/5 dark:text-white"
              />
            </label>
          )}

          {wiping && (
            <div
              role="status"
              className="flex items-center gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-3.5 text-xs font-semibold text-amber-900 dark:border-amber-500/30 dark:bg-amber-950/30 dark:text-amber-100"
            >
              <Loader2 className="h-4 w-4 shrink-0 animate-spin" />
              <div className="min-w-0">
                <p className="truncate font-bold">
                  Suppression en cours : {currentTarget || 'Vérification de session…'}
                </p>
                <p className="tabular-nums opacity-85">
                  {liveDeletedCount} document(s) supprimé(s) pour le moment…
                </p>
              </div>
            </div>
          )}

          {sweepError && (
            <p
              role="alert"
              className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-semibold text-rose-800 dark:border-rose-500/30 dark:bg-rose-950/30 dark:text-rose-200"
            >
              {sweepError}
            </p>
          )}

          {summary && (
            <div
              role="status"
              className="space-y-2 rounded-2xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs text-emerald-950 dark:border-emerald-500/30 dark:bg-emerald-950/30 dark:text-emerald-100"
            >
              <p className="font-extrabold">
                Purge terminée : {summary.totalDeleted} document(s) supprimé(s) sur{' '}
                {summary.results.length} collection(s).
              </p>
              {summary.abortedByQuota && (
                <p className="font-semibold text-amber-800 dark:text-amber-200">
                  La suppression a été arrêtée car le quota Cloud a été atteint.
                </p>
              )}
              {errorResults.length > 0 && (
                <div className="space-y-1 pt-1 text-rose-800 dark:text-rose-200">
                  <p className="font-bold">Collections ayant signalé une erreur :</p>
                  <ul className="list-disc space-y-0.5 pl-4">
                    {errorResults.map((item) => (
                      <li key={item.name}>
                        <span className="font-mono">{item.name}</span> : {item.error}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-end gap-2 pt-2">
            <button
              type="button"
              disabled={wiping}
              onClick={closeCollectionsModal}
              className="min-h-11 rounded-xl border border-slate-200 bg-white px-4 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:border-white/15 dark:bg-white/5 dark:text-slate-200"
            >
              {summary ? 'Fermer' : 'Annuler'}
            </button>
            {!summary && (
              <button
                type="button"
                disabled={!canConfirmWipe}
                onClick={() => void handleWipeAllCollections()}
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-rose-600 px-5 text-xs font-extrabold text-white shadow-sm transition hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-45"
              >
                {wiping ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Trash2 className="h-4 w-4" />
                )}
                {wiping ? 'Suppression…' : 'Confirmer la suppression totale'}
              </button>
            )}
          </div>
        </div>
      </Modal>

      {/* Modal 2 : Firebase Auth bulk user deletion guidance */}
      <Modal
        open={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        title="Supprimer les utilisateurs Firebase Auth"
        subtitle="Protection plateforme : opération impossible depuis le navigateur."
        maxWidth="max-w-xl"
      >
        <div className="space-y-4 text-xs leading-relaxed text-slate-700 dark:text-slate-200 sm:text-sm">
          <div className="rounded-2xl border border-amber-200 bg-amber-50 p-3.5 text-amber-950 dark:border-amber-500/30 dark:bg-amber-950/30 dark:text-amber-100">
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-300" />
              <p>
                Par sécurité, Firebase Auth interdit à une application navigateur de lister ou de
                supprimer les comptes des autres utilisateurs.
              </p>
            </div>
          </div>

          <p>
            Pour supprimer tous les comptes utilisateurs (en pensant à conserver votre compte
            Fondateur <strong className="font-mono">{PRIMARY_ADMIN_EMAIL}</strong> si besoin),
            ouvrez directement la section <strong>Authentication → Users</strong> de votre projet
            Firebase :
          </p>

          <a
            href={authUsersConsoleUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#1E223D] px-4 text-xs font-extrabold text-white shadow-sm transition hover:bg-[#272C4E] sm:text-sm"
          >
            <ExternalLink className="h-4 w-4" />
            Ouvrir la console Firebase Authentication
          </a>

          <p className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-[11px] text-slate-600 dark:border-white/10 dark:bg-white/5 dark:text-slate-300">
            L’automatisation de cette suppression directement depuis ce bouton nécessite un serveur
            sécurisé relié à un projet Google Cloud / Firebase dont vous êtes propriétaire (avec
            facturation et autorisations IAM configurées). Elle n’est pas disponible sur un projet
            hébergé par défaut.
          </p>

          <div className="flex justify-end pt-1">
            <button
              type="button"
              onClick={() => setAuthModalOpen(false)}
              className="min-h-10 rounded-xl border border-slate-200 bg-white px-4 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-white/15 dark:bg-white/5 dark:text-slate-200"
            >
              Fermer
            </button>
          </div>
        </div>
      </Modal>
    </section>
  );
}
