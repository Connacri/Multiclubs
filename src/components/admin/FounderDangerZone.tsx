import { useMemo, useState } from 'react';
import {
  collection,
  collectionGroup,
  deleteDoc,
  getDocs,
  limit,
  query,
  writeBatch,
  type CollectionReference,
  type DocumentData,
  type Query,
  type QueryDocumentSnapshot,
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
import { isPrimaryAdminEmail } from '../../utils/roleAccess';
import {
  ALL_DATA_COLLECTIONS,
  CONFIRM_FORCE_WIPE_PHRASE,
  FOUNDER_AUDIT_COLLECTIONS,
  SUBCOLLECTION_GROUP_NAMES,
  canTriggerFounderForceWipe,
  deleteBatchWithForceFallback,
  getCollectionsToWipe,
} from '../../utils/founderWipe';
import type { CreateAuditLogInput } from '../../utils/auditLog';
import { Modal } from '../shared/UiPrimitives';

const BATCH_SIZE = 150;
const MAX_BATCHES_PER_COLLECTION = 100;

interface CollectionSweepResult {
  name: string;
  deleted: number;
  failed: number;
  error?: string;
}

interface SweepSummary {
  totalDeleted: number;
  totalFailed: number;
  results: CollectionSweepResult[];
  abortedByQuota: boolean;
  includeAuditLogs: boolean;
  resetLocal: boolean;
}

async function verifyFounderSession() {
  const actor = auth.currentUser;
  if (!actor) {
    throw new Error('Votre session a expiré. Reconnectez-vous avec le compte Founder.');
  }
  await actor.reload();
  await actor.getIdToken(true);
  if (!actor.emailVerified || !isPrimaryAdminEmail(actor.email, PRIMARY_ADMIN_EMAIL)) {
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
    return 'Permission refusée par les règles Cloud (publiez les règles mises à jour dans votre console Firebase).';
  }
  if (lower.includes('failed-precondition') || lower.includes('requires an index')) {
    return 'Index ou prérequis manquant côté Cloud.';
  }
  return message || 'Erreur inconnue.';
}

async function forceDeleteQueryInBatches(
  targetQuery: Query<DocumentData> | CollectionReference<DocumentData>,
  onBatchDeleted: (count: number) => void,
  beforeParentDelete?: (parentDocId: string) => Promise<{ deleted: number; failed: number }>
): Promise<{ deleted: number; failed: number; abortedByQuota: boolean; firstError?: unknown }> {
  let deleted = 0;
  let failed = 0;
  let abortedByQuota = false;
  let firstError: unknown;
  const skippedIds = new Set<string>();

  for (let pass = 0; pass < MAX_BATCHES_PER_COLLECTION; pass += 1) {
    const snap = await getDocs(query(targetQuery, limit(BATCH_SIZE)));
    if (snap.empty) break;

    const candidates: QueryDocumentSnapshot<DocumentData>[] = snap.docs.filter(
      (entry) => !skippedIds.has(entry.ref.path)
    );
    if (candidates.length === 0) break;

    if (beforeParentDelete) {
      for (const parentDoc of candidates) {
        const nested = await beforeParentDelete(parentDoc.id);
        deleted += nested.deleted;
        failed += nested.failed;
      }
    }

    const batchOutcome = await deleteBatchWithForceFallback({
      items: candidates,
      commitBatch: async (items) => {
        const batch = writeBatch(firestoreDb);
        items.forEach((entry) => batch.delete(entry.ref));
        await batch.commit();
      },
      deleteOne: async (entry) => {
        await deleteDoc(entry.ref);
      },
      isQuotaError: isQuotaExceededError,
    });

    deleted += batchOutcome.deleted;
    failed += batchOutcome.failed;
    if (batchOutcome.deleted > 0) {
      onBatchDeleted(batchOutcome.deleted);
    }
    if (batchOutcome.firstError && !firstError) {
      firstError = batchOutcome.firstError;
    }
    if (batchOutcome.abortedByQuota) {
      abortedByQuota = true;
      break;
    }
    if (batchOutcome.failed > 0) {
      // Mark un-deletable docs in this pass so we never loop infinitely on the same doc.
      candidates.forEach((entry) => skippedIds.add(entry.ref.path));
      if (batchOutcome.deleted === 0) break;
    }
    if (snap.size < BATCH_SIZE) break;
  }

  return { deleted, failed, abortedByQuota, firstError };
}

export interface FounderDangerZoneProps {
  isPrimaryAdmin: boolean;
  catalogCategoryIds: readonly string[];
  onLogAuditEvent?: (
    input: Omit<CreateAuditLogInput, 'actorUid' | 'actorEmail' | 'actorName' | 'actorRole'>
  ) => void;
  onDataWiped?: (options?: { resetLocal?: boolean }) => void;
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
  const [includeAuditLogs, setIncludeAuditLogs] = useState(true);
  const [resetLocalAfterWipe, setResetLocalAfterWipe] = useState(true);
  const [wiping, setWiping] = useState(false);
  const [currentTarget, setCurrentTarget] = useState('');
  const [liveDeletedCount, setLiveDeletedCount] = useState(0);
  const [sweepError, setSweepError] = useState('');
  const [summary, setSummary] = useState<SweepSummary | null>(null);

  const authUsersConsoleUrl = useMemo(
    () => `https://console.firebase.google.com/project/${FIREBASE_PROJECT_ID}/authentication/users`,
    []
  );

  const targetCollections = useMemo(
    () => getCollectionsToWipe({ includeAuditLogs }),
    [includeAuditLogs]
  );

  if (!isPrimaryAdmin) {
    return null;
  }

  const canConfirmWipe = canTriggerFounderForceWipe({
    isPrimaryAdmin,
    confirmPhrase: confirmText,
    wiping,
  });

  const openCollectionsModal = () => {
    setConfirmText('');
    setSweepError('');
    setSummary(null);
    setLiveDeletedCount(0);
    setCurrentTarget('');
    setIncludeAuditLogs(true);
    setResetLocalAfterWipe(true);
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
    let totalFailed = 0;
    let abortedByQuota = false;

    try {
      await verifyFounderSession();

      // 1. Sweep orphaned nested subcollections via collectionGroup first
      for (const groupName of SUBCOLLECTION_GROUP_NAMES) {
        if (abortedByQuota) break;
        const label = `**/${groupName}`;
        setCurrentTarget(label);
        try {
          const outcome = await forceDeleteQueryInBatches(
            collectionGroup(firestoreDb, groupName),
            (delta) => setLiveDeletedCount((prev) => prev + delta)
          );
          totalDeleted += outcome.deleted;
          totalFailed += outcome.failed;
          results.push({
            name: label,
            deleted: outcome.deleted,
            failed: outcome.failed,
            error: outcome.firstError ? formatSweepError(outcome.firstError) : undefined,
          });
          if (outcome.abortedByQuota) {
            abortedByQuota = true;
            break;
          }
        } catch (err) {
          results.push({ name: label, deleted: 0, failed: 0, error: formatSweepError(err) });
          if (isQuotaExceededError(err)) {
            abortedByQuota = true;
            break;
          }
        }
      }

      // 2. Explicit platform_catalogs/{categoryId}/items fallback pass
      for (const categoryId of catalogCategoryIds) {
        if (abortedByQuota) break;
        const label = `platform_catalogs/${categoryId}/items`;
        setCurrentTarget(label);
        try {
          const outcome = await forceDeleteQueryInBatches(
            collection(firestoreDb, 'platform_catalogs', categoryId, 'items'),
            (delta) => setLiveDeletedCount((prev) => prev + delta)
          );
          totalDeleted += outcome.deleted;
          totalFailed += outcome.failed;
          results.push({
            name: label,
            deleted: outcome.deleted,
            failed: outcome.failed,
            error: outcome.firstError ? formatSweepError(outcome.firstError) : undefined,
          });
          if (outcome.abortedByQuota) {
            abortedByQuota = true;
            break;
          }
        } catch (err) {
          results.push({ name: label, deleted: 0, failed: 0, error: formatSweepError(err) });
          if (isQuotaExceededError(err)) {
            abortedByQuota = true;
            break;
          }
        }
      }

      // 3. Force-delete every root collection (users, optional audit logs, and admins last)
      for (const colName of targetCollections) {
        if (abortedByQuota) break;
        setCurrentTarget(colName);
        try {
          const beforeDelete =
            colName === 'groups'
              ? async (groupId: string) => {
                  const nested = await forceDeleteQueryInBatches(
                    collection(firestoreDb, 'groups', groupId, 'memberships'),
                    (delta) => setLiveDeletedCount((prev) => prev + delta)
                  );
                  return { deleted: nested.deleted, failed: nested.failed };
                }
              : colName === 'users'
              ? async (userId: string) => {
                  const nested = await forceDeleteQueryInBatches(
                    collection(firestoreDb, 'users', userId, 'private'),
                    (delta) => setLiveDeletedCount((prev) => prev + delta)
                  );
                  return { deleted: nested.deleted, failed: nested.failed };
                }
              : undefined;

          const outcome = await forceDeleteQueryInBatches(
            collection(firestoreDb, colName),
            (delta) => setLiveDeletedCount((prev) => prev + delta),
            beforeDelete
          );
          totalDeleted += outcome.deleted;
          totalFailed += outcome.failed;
          results.push({
            name: colName,
            deleted: outcome.deleted,
            failed: outcome.failed,
            error: outcome.firstError ? formatSweepError(outcome.firstError) : undefined,
          });
          if (outcome.abortedByQuota) {
            abortedByQuota = true;
            break;
          }
        } catch (err) {
          results.push({ name: colName, deleted: 0, failed: 0, error: formatSweepError(err) });
          if (isQuotaExceededError(err)) {
            abortedByQuota = true;
            break;
          }
        }
      }

      setSummary({
        totalDeleted,
        totalFailed,
        results,
        abortedByQuota,
        includeAuditLogs,
        resetLocal: resetLocalAfterWipe,
      });
      setCurrentTarget('');

      if (!includeAuditLogs) {
        onLogAuditEvent?.({
          category: 'security',
          severity: 'critical',
          action: 'Purge forcée des collections Cloud',
          summary: `${totalDeleted} document(s) supprimé(s) sur ${results.length} collection(s)${abortedByQuota ? ' (interrompu : quota)' : ''}.`,
          targetType: 'database',
          metadata: {
            totalDeleted,
            totalFailed,
            collectionsProcessed: results.length,
            errorCount: results.filter((r) => Boolean(r.error)).length,
            abortedByQuota,
          },
        });
      }

      onDataWiped?.({ resetLocal: resetLocalAfterWipe });
    } catch (err) {
      setSweepError(formatSweepError(err));
    } finally {
      setWiping(false);
    }
  };

  const errorResults = summary?.results.filter((r) => Boolean(r.error) || r.failed > 0) ?? [];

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
            Réinitialisation & suppression forcée globale
          </h2>
          <p className="mt-1 max-w-3xl text-xs leading-relaxed text-rose-900/80 dark:text-rose-100/80 sm:text-sm">
            Actions irréversibles réservées au compte Fondateur vérifié ({PRIMARY_ADMIN_EMAIL}).
            Un basculement automatique document par document est appliqué si un lot rencontre une erreur.
          </p>
        </div>
      </div>

      <div className="mt-5 grid gap-4 md:grid-cols-2">
        <article className="flex flex-col justify-between gap-4 rounded-2xl border border-rose-200/90 bg-white p-4 dark:border-rose-500/25 dark:bg-[#073e46]">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-rose-700 dark:text-rose-300">
              <DatabaseZap className="h-4 w-4 shrink-0" />
              <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                Supprimer toutes les collections en force
              </h3>
            </div>
            <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              Purge en force {ALL_DATA_COLLECTIONS.length} collections racines, les journaux d’audit
              ({FOUNDER_AUDIT_COLLECTIONS.length}), les sous-collections orphelines et{' '}
              {catalogCategoryIds.length} familles de référentiels, puis réinitialise le cache local
              si souhaité.
            </p>
          </div>
          <button
            type="button"
            onClick={openCollectionsModal}
            className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-rose-600 px-4 text-xs font-extrabold text-white shadow-sm transition hover:bg-rose-700 active:scale-[0.99] sm:text-sm cursor-pointer"
          >
            <Trash2 className="h-4 w-4" />
            Supprimer toutes les collections en force
          </button>
        </article>

        <article className="flex flex-col justify-between gap-4 rounded-2xl border border-amber-200/90 bg-white p-4 dark:border-amber-500/25 dark:bg-[#073e46]">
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
            className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-amber-600 px-4 text-xs font-extrabold text-white shadow-sm transition hover:bg-amber-700 active:scale-[0.99] sm:text-sm cursor-pointer"
          >
            <UserX className="h-4 w-4" />
            Supprimer tous les utilisateurs Auth
          </button>
        </article>
      </div>

      {/* Modal 1 : Force wipe all Firestore collections */}
      <Modal
        open={collectionsModalOpen}
        onClose={closeCollectionsModal}
        title="Suppression forcée de toutes les collections"
        subtitle="Action définitive et irréversible — vérification Founder requise."
        maxWidth="max-w-2xl"
      >
        <div className="space-y-4">
          <div className="rounded-2xl border border-rose-200 bg-rose-50 p-3.5 text-xs leading-relaxed text-rose-900 dark:border-rose-500/30 dark:bg-rose-950/35 dark:text-rose-100">
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600 dark:text-rose-300" />
              <div className="space-y-1">
                <p className="font-extrabold">
                  Cette opération efface définitivement tous les documents de la base Cloud, y
                  compris les sous-collections orphelines.
                </p>
                <p>
                  Si un lot échoue, la suppression bascule automatiquement document par document
                  pour continuer jusqu’à la fin. Votre compte Founder reste protégé par votre
                  connexion vérifiée ({PRIMARY_ADMIN_EMAIL}).
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3 dark:border-white/10 dark:bg-white/5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-300">
              Collections ciblées ({targetCollections.length} racines + sous-collections)
            </p>
            <p className="mt-1.5 break-words font-mono text-[11px] leading-relaxed text-slate-700 dark:text-slate-200">
              {targetCollections.join(', ')}, platform_catalogs/*/items, groups/*/memberships, users/*/private
            </p>
          </div>

          {!summary && (
            <div className="space-y-3">
              <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-rose-200/80 bg-rose-50/60 p-3 text-xs font-semibold text-rose-950 dark:border-rose-500/25 dark:bg-rose-950/25 dark:text-rose-100">
                <input
                  type="checkbox"
                  checked={includeAuditLogs}
                  disabled={wiping}
                  onChange={(event) => setIncludeAuditLogs(event.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-rose-300 text-rose-600 focus:ring-rose-500"
                />
                <span>
                  Mode forcé : supprimer aussi les journaux d’audit ({FOUNDER_AUDIT_COLLECTIONS.join(', ')})
                </span>
              </label>

              <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-slate-200 bg-white p-3 text-xs font-semibold text-slate-800 dark:border-white/10 dark:bg-white/5 dark:text-slate-200">
                <input
                  type="checkbox"
                  checked={resetLocalAfterWipe}
                  disabled={wiping}
                  onChange={(event) => setResetLocalAfterWipe(event.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-slate-300 text-rose-600 focus:ring-rose-500"
                />
                <span>
                  Réinitialiser aussi le cache local de cet appareil après la purge Cloud
                </span>
              </label>

              <label className="block space-y-1.5">
                <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                  Pour confirmer, saisissez exactement :{' '}
                  <strong className="font-mono text-rose-700 dark:text-rose-300">
                    {CONFIRM_FORCE_WIPE_PHRASE}
                  </strong>
                </span>
                <input
                  type="text"
                  value={confirmText}
                  disabled={wiping}
                  onChange={(event) => setConfirmText(event.target.value)}
                  placeholder={CONFIRM_FORCE_WIPE_PHRASE}
                  autoComplete="off"
                  className="min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm font-bold text-slate-900 outline-none focus:border-rose-500 disabled:opacity-60 dark:border-white/15 dark:bg-white/5 dark:text-white"
                />
              </label>
            </div>
          )}

          {wiping && (
            <div
              role="status"
              className="flex items-center gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-3.5 text-xs font-semibold text-amber-900 dark:border-amber-500/30 dark:bg-amber-950/30 dark:text-amber-100"
            >
              <Loader2 className="h-4 w-4 shrink-0 animate-spin" />
              <div className="min-w-0">
                <p className="truncate font-bold">
                  Purge forcée en cours : {currentTarget || 'Vérification de session…'}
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
                Purge forcée terminée : {summary.totalDeleted} document(s) supprimé(s) sur{' '}
                {summary.results.length} cible(s)
                {summary.totalFailed > 0 ? ` (${summary.totalFailed} échec(s))` : ''}.
              </p>
              {summary.resetLocal && (
                <p className="font-semibold text-emerald-800 dark:text-emerald-200">
                  Le cache local de cet appareil a également été vidé.
                </p>
              )}
              {summary.abortedByQuota && (
                <p className="font-semibold text-amber-800 dark:text-amber-200">
                  La suppression a été arrêtée car le quota Cloud a été atteint.
                </p>
              )}
              {errorResults.length > 0 && (
                <div className="space-y-1 pt-1 text-rose-800 dark:text-rose-200">
                  <p className="font-bold">Cibles ayant signalé une erreur :</p>
                  <ul className="list-disc space-y-0.5 pl-4">
                    {errorResults.map((item) => (
                      <li key={item.name}>
                        <span className="font-mono">{item.name}</span>
                        {item.failed > 0 ? ` (${item.failed} bloqué(s))` : ''} : {item.error || 'Échec'}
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
              className="min-h-11 rounded-xl border border-slate-200 bg-white px-4 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:border-white/15 dark:bg-white/5 dark:text-slate-200 cursor-pointer"
            >
              {summary ? 'Fermer' : 'Annuler'}
            </button>
            {!summary && (
              <button
                type="button"
                disabled={!canConfirmWipe}
                onClick={() => void handleWipeAllCollections()}
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-rose-600 px-5 text-xs font-extrabold text-white shadow-sm transition hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-45 cursor-pointer"
              >
                {wiping ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Trash2 className="h-4 w-4" />
                )}
                {wiping ? 'Purge forcée…' : 'Confirmer la suppression forcée'}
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
            className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#073E46] px-4 text-xs font-extrabold text-white shadow-sm transition hover:bg-[#095863] sm:text-sm"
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
              className="min-h-10 rounded-xl border border-slate-200 bg-white px-4 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-white/15 dark:bg-white/5 dark:text-slate-200 cursor-pointer"
            >
              Fermer
            </button>
          </div>
        </div>
      </Modal>
    </section>
  );
}
