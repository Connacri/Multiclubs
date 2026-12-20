import React, { useCallback, useEffect, useState } from 'react';
import { RefreshCw, ShieldCheck, Trash2, UserPlus } from 'lucide-react';
import { useFirebase } from '../../contexts/FirebaseContext';
import { BOOTSTRAPPED_ADMIN_EMAIL, isQuotaExceededError } from '../../lib/firebase';
import {
  addCloudAdmin,
  listCloudAdmins,
  removeCloudAdmin,
  type CloudAdminEntry,
} from '../../lib/firestoreSync';
import { Modal } from './UiPrimitives';

interface AdminAccessManagerProps {
  onToast: (message: string, tone?: 'success' | 'info' | 'error') => void;
}

/**
 * Admin-only panel allowing the hardcoded primary admin (forslog@gmail.com)
 * and delegated Firebase admins (/admins/{uid}) to grant or revoke admin access.
 */
export function AdminAccessManager({ onToast }: AdminAccessManagerProps) {
  const { user, isAdmin } = useFirebase();
  const [admins, setAdmins] = useState<CloudAdminEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [uidInput, setUidInput] = useState('');
  const [emailInput, setEmailInput] = useState('');
  const [labelInput, setLabelInput] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [revoking, setRevoking] = useState<CloudAdminEntry | null>(null);

  const loadAdmins = useCallback(async () => {
    if (!user || !isAdmin) return;
    setLoading(true);
    try {
      const list = await listCloudAdmins();
      setAdmins(list);
    } catch (err) {
      onToast(
        isQuotaExceededError(err)
          ? 'Quota Firestore dépassé pour aujourd’hui.'
          : 'Impossible de charger la liste des administrateurs Firebase.',
        'error'
      );
    } finally {
      setLoading(false);
    }
  }, [user, isAdmin, onToast]);

  useEffect(() => {
    void loadAdmins();
  }, [loadAdmins]);

  if (!user || !isAdmin) return null;

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedUid = uidInput.trim();
    if (!/^[a-zA-Z0-9_-]{4,128}$/.test(cleanedUid)) {
      onToast('Saisissez un UID Firebase valide (lettres, chiffres, - ou _).', 'error');
      return;
    }
    setSubmitting(true);
    try {
      await addCloudAdmin(user, {
        uid: cleanedUid,
        email: emailInput.trim() || undefined,
        label: labelInput.trim() || undefined,
      });
      setUidInput('');
      setEmailInput('');
      setLabelInput('');
      onToast('Administrateur délégué ajouté dans Firebase.', 'success');
      await loadAdmins();
    } catch (err) {
      onToast(
        isQuotaExceededError(err)
          ? 'Quota Firestore dépassé pour aujourd’hui.'
          : 'Impossible d’ajouter cet administrateur (vérifiez les règles Firestore).',
        'error'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmRevoke = async () => {
    if (!revoking) return;
    try {
      await removeCloudAdmin(revoking.uid);
      onToast(`Droits admin retirés pour ${revoking.email || revoking.uid}.`, 'info');
      setRevoking(null);
      await loadAdmins();
    } catch (err) {
      onToast(
        isQuotaExceededError(err)
          ? 'Quota Firestore dépassé pour aujourd’hui.'
          : 'Impossible de révoquer cet administrateur.',
        'error'
      );
    }
  };

  return (
    <section className="card-porcelain rounded-[28px] p-5 sm:p-6 space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1 min-w-0">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-apricot-100 px-3 py-1 text-[11px] font-bold text-petrol-900 dark:bg-apricot-500/20 dark:text-apricot-200">
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>Zone protégée · Admin automatique</span>
          </div>
          <h2 className="font-display text-lg font-bold text-petrol-900 dark:text-white">
            Administrateurs Firebase
          </h2>
          <p className="text-xs text-slate-600 dark:text-slate-300 max-w-2xl">
            Le rôle administrateur est masqué aux autres utilisateurs. L’accès principal est
            attribué automatiquement au compte vérifié <strong className="font-mono">{BOOTSTRAPPED_ADMIN_EMAIL}</strong>.
            Ajoutez ici l’UID Firebase d’autres responsables pour leur accorder les mêmes droits.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadAdmins()}
          disabled={loading}
          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-petrol-200 bg-white px-3.5 text-xs font-bold text-petrol-800 hover:bg-petrol-50 disabled:opacity-60 cursor-pointer dark:border-white/15 dark:bg-petrol-900 dark:text-white"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Actualiser</span>
        </button>
      </div>

      {/* Primary Hardcoded Admin */}
      <div className="rounded-2xl bg-petrol-900 p-4 text-white flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-bold uppercase tracking-wider text-apricot-400">
            Administrateur principal (permanent)
          </p>
          <p className="font-mono text-sm font-bold truncate mt-0.5">{BOOTSTRAPPED_ADMIN_EMAIL}</p>
        </div>
        <span className="rounded-full bg-apricot-500 px-3 py-1 text-[11px] font-bold text-petrol-950 shrink-0">
          Protégé
        </span>
      </div>

      {/* Add Delegated Admin Form */}
      <form onSubmit={handleAdd} className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end rounded-2xl bg-petrol-50/70 p-4 dark:bg-white/5">
        <div className="md:col-span-4">
          <label className="field-label" htmlFor="new-admin-uid">
            UID Firebase *
          </label>
          <input
            id="new-admin-uid"
            type="text"
            required
            placeholder="Ex. xK8p2LmQ..."
            value={uidInput}
            onChange={(e) => setUidInput(e.target.value)}
            className="field-input font-mono"
          />
        </div>
        <div className="md:col-span-3">
          <label className="field-label" htmlFor="new-admin-email">
            E-mail (repère)
          </label>
          <input
            id="new-admin-email"
            type="email"
            placeholder="collegue@domaine.dz"
            value={emailInput}
            onChange={(e) => setEmailInput(e.target.value)}
            className="field-input"
          />
        </div>
        <div className="md:col-span-3">
          <label className="field-label" htmlFor="new-admin-label">
            Note / Fonction
          </label>
          <input
            id="new-admin-label"
            type="text"
            placeholder="Co-gérant Alger"
            value={labelInput}
            onChange={(e) => setLabelInput(e.target.value)}
            className="field-input"
          />
        </div>
        <div className="md:col-span-2">
          <button
            type="submit"
            disabled={submitting}
            className="btn-amber w-full min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-full bg-apricot-500 px-4 text-xs font-bold text-petrol-950 hover:bg-apricot-400 disabled:opacity-60 cursor-pointer"
          >
            <UserPlus className="h-3.5 w-3.5" />
            <span>{submitting ? 'Ajout…' : 'Désigner'}</span>
          </button>
        </div>
      </form>

      {/* Delegated Admins List */}
      <div className="space-y-2">
        <p className="text-xs font-bold uppercase tracking-wider text-petrol-700 dark:text-slate-300">
          Administrateurs délégués ({admins.length})
        </p>
        {loading ? (
          <p className="text-xs text-slate-500 py-4">Chargement…</p>
        ) : admins.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-petrol-200 p-4 text-xs text-slate-500 dark:border-white/15 dark:text-slate-400">
            Aucun administrateur délégué enregistré pour le moment dans <span className="font-mono">/admins</span>.
          </div>
        ) : (
          <div className="divide-y divide-petrol-900/8 rounded-2xl border border-petrol-900/10 bg-white dark:divide-white/10 dark:border-white/10 dark:bg-petrol-950/50">
            {admins.map((entry) => (
              <div
                key={entry.uid}
                className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
              >
                <div className="min-w-0">
                  <p className="text-sm font-bold text-petrol-900 dark:text-white truncate">
                    {entry.label || entry.email || 'Admin délégué'}
                  </p>
                  <p className="font-mono text-[11px] text-slate-500 dark:text-slate-400 truncate">
                    UID : {entry.uid}
                    {entry.email ? ` · ${entry.email}` : ''}
                  </p>
                </div>
                {entry.uid !== user.uid && (
                  <button
                    type="button"
                    onClick={() => setRevoking(entry)}
                    className="inline-flex min-h-[34px] items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-3 text-xs font-bold text-rose-700 hover:bg-rose-100 cursor-pointer dark:border-rose-500/30 dark:bg-rose-950/30 dark:text-rose-200"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Révoquer</span>
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      <Modal
        open={Boolean(revoking)}
        onClose={() => setRevoking(null)}
        title="Révoquer cet administrateur ?"
        subtitle={revoking ? revoking.email || revoking.uid : undefined}
        maxWidth="max-w-sm"
      >
        <div className="space-y-4">
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
            Ce compte perdra immédiatement son accès administrateur et reviendra sur son espace standard.
          </p>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setRevoking(null)}
              className="min-h-[40px] rounded-full border border-petrol-200 px-4 text-xs font-bold text-petrol-800 cursor-pointer dark:border-white/15 dark:text-slate-200"
            >
              Annuler
            </button>
            <button
              type="button"
              onClick={() => void handleConfirmRevoke()}
              className="min-h-[40px] rounded-full bg-rose-600 px-5 text-xs font-bold text-white hover:bg-rose-700 cursor-pointer"
            >
              Révoquer
            </button>
          </div>
        </div>
      </Modal>
    </section>
  );
}
