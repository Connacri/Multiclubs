import React, { useRef, useState } from 'react';
import { THEME_ASSETS } from '../../data/themeAssets';
import {
  Ban,
  Bell,
  BellRing,
  CheckCheck,
  CheckCircle2,
  Database,
  Download,
  RotateCcw,
  Send,
  Sparkles,
  Upload,
  Users,
} from 'lucide-react';
import type {
  AppNotification,
  AppSettings,
  CurrencyCode,
  ModerationStatus,
  PulseClubDatabase,
  RoleChangeRequest,
} from '../../types/pulseclub';
import { formatDateShort, formatDateTime, validateImportedDatabase } from '../../utils/logic';
import { downloadTextFile } from '../../utils/localDb';
import {
  getNotificationPermissionState,
  requestBrowserNotificationPermission,
} from '../../utils/smartReminders';
import { Modal, PWAInstallButton } from '../shared/UiPrimitives';
import { ClubVerificationBadge, ModerationStatusPill } from '../shared/FreshnessBadge';

export function NotificationsView({
  notifications,
  incomingRoleRequests = [],
  onReviewRoleRequest,
  onMarkAllRead,
  onMarkRead,
  onSendAnnouncement,
  onScanSmartReminders,
  onNotify,
}: {
  notifications: AppNotification[];
  incomingRoleRequests?: RoleChangeRequest[];
  onReviewRoleRequest?: (requestId: string, status: ModerationStatus, reason?: string) => void;
  onMarkAllRead: () => void;
  onMarkRead: (id: string) => void;
  onSendAnnouncement?: (title: string, message: string, category: AppNotification['category']) => void;
  onScanSmartReminders?: () => number;
  onNotify?: (text: string, tone?: 'success' | 'error' | 'info') => void;
}) {
  const [filter, setFilter] = useState<'all' | 'unread'>('all');
  const [showCompose, setShowCompose] = useState(false);
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [category, setCategory] = useState<AppNotification['category']>('info');
  const [pushPerm, setPushPerm] = useState<NotificationPermission | 'unsupported'>(() =>
    getNotificationPermissionState()
  );

  const items = notifications
    .filter((n) => (filter === 'unread' ? !n.read : true))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  const unreadCount = notifications.filter((n) => !n.read).length;

  const handleTogglePush = async () => {
    const next = await requestBrowserNotificationPermission();
    setPushPerm(next);
    if (next === 'granted') {
      onNotify?.('Notifications navigateur activées pour les rappels urgents.', 'success');
    } else if (next === 'denied') {
      onNotify?.('Autorisation refusée par le navigateur. Vous pouvez l’activer dans les réglages du site.', 'info');
    } else if (next === 'unsupported') {
      onNotify?.('Notifications navigateur non prises en charge dans cet environnement.', 'info');
    }
  };

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!onSendAnnouncement || !title.trim() || !message.trim()) return;
    onSendAnnouncement(title.trim(), message.trim(), category);
    setTitle('');
    setMessage('');
    setShowCompose(false);
  };

  return (
    <div className="space-y-6">
      <div className="relative overflow-hidden rounded-3xl bg-[#073E46] p-5 sm:p-6 text-white shadow-md">
        <img
          src={THEME_ASSETS.feedback}
          alt="Centre de notifications PulseClub"
          referrerPolicy="no-referrer"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-35"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#0D0F11]/92 via-[#073E46]/82 to-[#073E46]/40" />
        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white">
              Centre de notifications
            </h1>
            <p className="mt-1 text-sm text-white/85">
              {unreadCount} non lue(s) · Échéances, soldes faibles, absences et annonces clubs.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
          {pushPerm !== 'unsupported' && (
            <button
              type="button"
              onClick={() => void handleTogglePush()}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-semibold cursor-pointer ${
                pushPerm === 'granted'
                  ? 'border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-500/40 dark:bg-emerald-950/30 dark:text-emerald-200'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'
              }`}
            >
              <BellRing className="h-4 w-4" />
              {pushPerm === 'granted' ? 'Alertes push actives' : 'Activer alertes push'}
            </button>
          )}
          {onScanSmartReminders && (
            <button
              type="button"
              onClick={() => onScanSmartReminders()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-apricot-500 px-3.5 py-2 text-xs font-bold text-petrol-950 hover:bg-apricot-400 cursor-pointer"
            >
              <Sparkles className="h-4 w-4" />
              Analyser mes rappels (3j)
            </button>
          )}
          <button
            type="button"
            onClick={onMarkAllRead}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 cursor-pointer"
          >
            <CheckCheck className="h-4 w-4" />
            Tout marquer lu
          </button>
          {onSendAnnouncement && (
            <button
              type="button"
              onClick={() => setShowCompose(true)}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-[#F88324] px-4 py-2 text-xs font-bold text-[#073E46] hover:bg-[#FA9D52] cursor-pointer"
            >
              <Send className="h-4 w-4" />
              Envoyer une annonce
            </button>
          )}
          </div>
        </div>
      </div>

      <div className="flex items-center gap-1 rounded-xl border border-slate-200 bg-white p-1 w-fit dark:border-slate-800 dark:bg-slate-900">
        <button
          type="button"
          onClick={() => setFilter('all')}
          className={`rounded-lg px-3 py-1.5 text-xs font-medium cursor-pointer ${
            filter === 'all' ? 'bg-slate-900 text-white dark:bg-petrol-600' : 'text-slate-600 dark:text-slate-400'
          }`}
        >
          Toutes ({notifications.length})
        </button>
        <button
          type="button"
          onClick={() => setFilter('unread')}
          className={`rounded-lg px-3 py-1.5 text-xs font-medium cursor-pointer ${
            filter === 'unread' ? 'bg-slate-900 text-white dark:bg-petrol-600' : 'text-slate-600 dark:text-slate-400'
          }`}
        >
          Non lues ({unreadCount})
        </button>
      </div>

      {incomingRoleRequests.length > 0 && (
        <section className="rounded-3xl border border-[#F88324]/35 bg-[#F88324]/5 p-4 sm:p-5 space-y-3 dark:border-[#F88324]/30 dark:bg-[#F88324]/10">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Users className="h-5 w-5 text-[#B04F07] dark:text-[#FA9D52]" />
              <h2 className="font-display text-base sm:text-lg font-extrabold text-[#073E46] dark:text-white">
                Demandes de rôle reçues ({incomingRoleRequests.length})
              </h2>
            </div>
            <span className="text-[11px] font-bold text-[#6A757D] dark:text-slate-300">
              Visibles par le Club & le Fondateur
            </span>
          </div>
          <div className="space-y-2.5">
            {incomingRoleRequests.map((req) => {
              const destLabel =
                req.targetType === 'club'
                  ? `Club : ${req.clubName || req.targetName || req.clubId || 'Votre club'}`
                  : req.targetType === 'coach'
                  ? `Coach : ${req.targetName || 'Coach'}`
                  : req.targetName || 'Validation Admin';
              return (
                <div
                  key={req.id}
                  className="rounded-2xl border border-[#073E46]/10 bg-white p-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between dark:border-white/10 dark:bg-slate-900"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-bold text-sm text-[#073E46] dark:text-white">
                        {req.applicantName} ({req.currentRole}) → {req.requestedRole.toUpperCase()}
                      </p>
                      <ModerationStatusPill status={req.status} />
                    </div>
                    <p className="text-xs text-slate-700 dark:text-slate-200">
                      <strong>De :</strong> {req.applicantName}
                      {req.email ? ` · ${req.email}` : ''}
                      {req.phone ? ` · ${req.phone}` : ''}
                      {' · '}
                      <strong>À :</strong> {destLabel}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      {req.discipline ? `Discipline : ${req.discipline} · ` : ''}
                      Envoyée le {formatDateShort(req.requestedAt)}
                    </p>
                    {req.message && (
                      <p className="text-xs italic text-slate-600 dark:text-slate-300">
                        « {req.message} »
                      </p>
                    )}
                  </div>
                  {onReviewRoleRequest && req.status === 'en_attente' && (
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => onReviewRoleRequest(req.id, 'valide')}
                        className="inline-flex min-h-[36px] items-center gap-1 rounded-full bg-emerald-600 px-3.5 text-xs font-bold text-white hover:bg-emerald-700 cursor-pointer"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" /> Accepter
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onReviewRoleRequest(
                            req.id,
                            'refusee',
                            'Demande refusée par le responsable du club.'
                          )
                        }
                        className="inline-flex min-h-[36px] items-center gap-1 rounded-full bg-rose-100 px-3.5 text-xs font-bold text-rose-800 hover:bg-rose-200 cursor-pointer"
                      >
                        <Ban className="h-3.5 w-3.5" /> Refuser
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      <div className="rounded-2xl border border-slate-200 bg-white divide-y divide-slate-100 dark:border-slate-800 dark:bg-slate-900 dark:divide-slate-800">
        {items.length === 0 ? (
          <div className="py-12 text-center text-sm text-slate-500">
            <Bell className="h-6 w-6 mx-auto mb-2 opacity-40" />
            Aucune notification dans ce filtre.
          </div>
        ) : (
          items.map((n) => {
            const haystack = `${n.title} ${n.message}`.toLowerCase();
            const isVerifiedNotif =
              haystack.includes('vérifié') && !haystack.includes('non vérifié');
            const isValidatedNotif =
              isVerifiedNotif ||
              haystack.includes('validé') ||
              haystack.includes('validée') ||
              haystack.includes('accepté') ||
              haystack.includes('acceptée');
            return (
              <div
                key={n.id}
                className={`px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors ${
                  isValidatedNotif
                    ? 'bg-emerald-50/70 dark:bg-emerald-950/25 border-l-4 border-l-emerald-500'
                    : n.read
                    ? 'opacity-75'
                    : 'bg-petrol-50/30 dark:bg-petrol-900/15'
                }`}
              >
                <div className="min-w-0 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span className="capitalize">{n.category}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono">{formatDateTime(n.createdAt)}</span>
                    {n.severity !== 'normal' && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span
                          className={`font-medium ${
                            n.severity === 'urgent' ? 'text-red-600 dark:text-red-400' : 'text-amber-600 dark:text-amber-400'
                          }`}
                        >
                          {n.severity === 'urgent' ? 'Urgent' : 'Attention'}
                        </span>
                      </>
                    )}
                  </div>
                  {isValidatedNotif && (
                    <div className="flex flex-wrap items-center gap-2 py-0.5">
                      <ModerationStatusPill status="valide" size="lg" />
                      {isVerifiedNotif && <ClubVerificationBadge isVerified size="lg" />}
                    </div>
                  )}
                  <p className="font-bold text-sm text-slate-900 dark:text-slate-100">{n.title}</p>
                  <p className="text-xs text-slate-600 dark:text-slate-300">{n.message}</p>
                </div>
                {!n.read && (
                  <button
                    type="button"
                    onClick={() => onMarkRead(n.id)}
                    className="shrink-0 self-start sm:self-center rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 cursor-pointer"
                  >
                    Marquer lu
                  </button>
                )}
              </div>
            );
          })
        )}
      </div>

      <Modal
        open={showCompose}
        onClose={() => setShowCompose(false)}
        title="Diffuser une annonce aux adhérents"
        subtitle="Publiée dans le centre de notifications Admin et l’application Client"
      >
        <form onSubmit={handleSend} className="space-y-4">
          <div>
            <label htmlFor="nt-cat" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Catégorie
            </label>
            <select
              id="nt-cat"
              value={category}
              onChange={(e) => setCategory(e.target.value as AppNotification['category'])}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            >
              <option value="info">Information générale</option>
              <option value="tournoi">Tournoi / Événement</option>
              <option value="abonnement">Offre / Abonnement</option>
            </select>
          </div>
          <div>
            <label htmlFor="nt-title" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Objet *
            </label>
            <input
              id="nt-title"
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ex: Horaires exceptionnels ce week-end"
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>
          <div>
            <label htmlFor="nt-msg" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Message *
            </label>
            <textarea
              id="nt-msg"
              rows={3}
              required
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Rédigez votre message clair et concis..."
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowCompose(false)}
              className="rounded-lg border border-slate-200 px-4 py-2 text-sm text-slate-700 dark:border-slate-700 dark:text-slate-300 cursor-pointer"
            >
              Annuler
            </button>
            <button
              type="submit"
              className="rounded-lg bg-petrol-800 px-5 py-2 text-sm font-medium text-white hover:bg-petrol-700 cursor-pointer"
            >
              Diffuser
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export function SettingsView({
  db,
  onUpdateSettings,
  onImportDatabase,
  onResetDatabase,
  onClearDatabase,
  onNotify,
}: {
  db: PulseClubDatabase;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onImportDatabase: (next: PulseClubDatabase) => void;
  onResetDatabase: () => void;
  onClearDatabase?: () => void;
  onNotify: (text: string, tone?: 'success' | 'error' | 'info') => void;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [confirmClearAll, setConfirmClearAll] = useState(false);

  const handleExportBackup = () => {
    const payload = JSON.stringify(
      { ...db, settings: { ...db.settings, lastBackupAt: new Date().toISOString() } },
      null,
      2
    );
    downloadTextFile(
      `pulseclub-backup-${new Date().toISOString().slice(0, 10)}.json`,
      payload,
      'application/json'
    );
    onUpdateSettings({ lastBackupAt: new Date().toISOString() });
    onNotify('Sauvegarde locale JSON exportée.', 'success');
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      if (!validateImportedDatabase(parsed)) {
        onNotify('Fichier de sauvegarde invalide.', 'error');
        return;
      }
      onImportDatabase(parsed);
      onNotify('Base de données restaurée avec succès.', 'success');
    } catch {
      onNotify('Impossible de lire le fichier JSON.', 'error');
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="relative overflow-hidden rounded-3xl bg-[#073E46] p-5 sm:p-6 text-white shadow-md">
        <img
          src={THEME_ASSETS.tutorialHub}
          alt="Paramètres et mode hors-ligne PulseClub"
          referrerPolicy="no-referrer"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-30"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#0D0F11]/92 via-[#073E46]/82 to-[#073E46]/45" />
        <div className="relative">
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white">
            Paramètres &amp; mode hors-ligne
          </h1>
          <p className="mt-1 text-sm text-white/85">
            Base de données locale IndexedDB, installation bureau Windows / mobile et préférences.
          </p>
        </div>
      </div>

      {/* Desktop Windows & Mobile PWA */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
              Application Windows Desktop &amp; Mobile
            </h2>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Installez PulseClub en tant qu’application autonome avec cache hors-ligne et stockage local persistant (IndexedDB).
            </p>
          </div>
          <PWAInstallButton />
        </div>
      </section>

      {/* General & Currency */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900 space-y-5">
        <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
          Préférences générales
        </h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="st-org" className="field-label">
              Nom du réseau / club
            </label>
            <input
              id="st-org"
              type="text"
              value={db.settings.organizationName}
              onChange={(e) => onUpdateSettings({ organizationName: e.target.value })}
              className="field-input"
            />
          </div>
          <div>
            <label htmlFor="st-curr" className="field-label">
              Devise d’affichage
            </label>
            <select
              id="st-curr"
              value={db.settings.currency}
              onChange={(e) => onUpdateSettings({ currency: e.target.value as CurrencyCode })}
              className="field-select"
            >
              <option value="DZD">Dinar algérien (DZD)</option>
              <option value="EUR">Euro (€)</option>
              <option value="MAD">Dirham marocain (MAD)</option>
              <option value="CHF">Franc suisse (CHF)</option>
              <option value="CAD">Dollar canadien ($ CA)</option>
            </select>
          </div>
          <div>
            <label htmlFor="st-low" className="field-label">
              Seuil alerte solde faible carte ({db.settings.currency})
            </label>
            <input
              id="st-low"
              type="number"
              min={100}
              step={100}
              value={db.settings.lowBalanceThreshold}
              onChange={(e) => onUpdateSettings({ lowBalanceThreshold: Number(e.target.value) || 2500 })}
              className="field-input font-mono tabular-nums"
            />
          </div>
          <div>
            <label htmlFor="st-exp" className="field-label">
              Jours d’alerte avant expiration
            </label>
            <input
              id="st-exp"
              type="number"
              min={1}
              max={60}
              value={db.settings.expiryAlertDays}
              onChange={(e) => onUpdateSettings({ expiryAlertDays: Number(e.target.value) || 10 })}
              className="field-input font-mono tabular-nums"
            />
          </div>
        </div>

        <div className="space-y-4 pt-4 border-t border-slate-100 dark:border-slate-800">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">Apparence de l’interface</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Automatique selon l’heure (clair de 07h00 à 19h00, sombre de 19h00 à 07h00).
              </p>
            </div>
            <span className="inline-flex min-h-[36px] items-center rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-semibold text-slate-600 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-300 shrink-0">
              Automatique
            </span>
          </div>

          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">Compagnon 3D Kibo (Fennec)</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">Afficher ou masquer la figurine interactive flottante.</p>
            </div>
            <button
              type="button"
              onClick={() => onUpdateSettings({ showCompanion: !(db.settings.showCompanion ?? true) })}
              className={`min-h-[42px] rounded-xl px-4 text-xs font-semibold cursor-pointer shrink-0 ${
                (db.settings.showCompanion ?? true)
                  ? 'bg-petrol-800 text-white'
                  : 'border border-slate-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
              }`}
            >
              {(db.settings.showCompanion ?? true) ? 'Affiché' : 'Masqué'}
            </button>
          </div>
        </div>
      </section>

      {/* Local Database Backup */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900 space-y-4">
        <div className="flex items-center gap-2">
          <Database className="h-4 w-4 text-apricot-600" />
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
            Base de données locale (IndexedDB)
          </h2>
        </div>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Toutes les fiches adhérents, extras, paiements et plannings sont enregistrés localement dans votre navigateur. Exportez régulièrement une sauvegarde JSON pour vos archives Windows.
          {db.settings.lastBackupAt && (
            <span className="block mt-1 font-mono text-xs text-slate-400">
              Dernier export : {formatDateTime(db.settings.lastBackupAt)}
            </span>
          )}
        </p>

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <button
            type="button"
            onClick={handleExportBackup}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-full bg-petrol-800 px-5 text-sm font-semibold text-white hover:bg-petrol-700 cursor-pointer"
          >
            <Download className="h-4 w-4 text-apricot-400" />
            Exporter la sauvegarde (.json)
          </button>
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-full border border-petrol-200 bg-white px-4 text-sm font-semibold text-petrol-900 hover:bg-petrol-50 dark:border-white/15 dark:bg-petrol-900 dark:text-slate-200 cursor-pointer"
          >
            <Upload className="h-4 w-4" />
            Importer (.json)
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json"
            className="hidden"
            onChange={handleImportFile}
          />
          {onClearDatabase && (
            <button
              type="button"
              onClick={() => setConfirmClearAll(true)}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-full bg-red-600 px-4 text-sm font-semibold text-white hover:bg-red-700 cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" />
              Tout effacer (base vierge)
            </button>
          )}
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-full border border-red-200 px-4 text-sm font-semibold text-red-700 hover:bg-red-50 dark:border-red-900/60 dark:text-red-400 dark:hover:bg-red-950/40 cursor-pointer"
          >
            <RotateCcw className="h-4 w-4" />
            Restaurer la démo
          </button>
        </div>

        <div className="rounded-2xl bg-[#F4EAD7] p-4 text-xs leading-relaxed text-petrol-900 dark:bg-apricot-500/12 dark:text-apricot-100">
          <p className="font-bold">Protection des données &amp; confidentialité (Loi 18-07)</p>
          <p className="mt-1">
            En mode local hors-ligne, aucune donnée personnelle (pièces d’identité, selfies, dossiers médicaux, paiements) n’est transmise vers un serveur externe. Utilisez <strong>Exporter (.json)</strong> pour exercer votre droit à la portabilité, <strong>Tout effacer (base vierge)</strong> pour supprimer définitivement toutes les offres et données affichées, ou <strong>Restaurer la démo</strong> pour recharger des exemples.
          </p>
        </div>
      </section>

      <Modal
        open={confirmClearAll}
        onClose={() => setConfirmClearAll(false)}
        title="Tout effacer définitivement ?"
        subtitle="Vide intégralement les clubs, offres, annonces, adhérents, coachs, séances et tournois sans recharger de données démo."
        maxWidth="max-w-md"
      >
        <div className="flex justify-end gap-2.5">
          <button
            type="button"
            onClick={() => setConfirmClearAll(false)}
            className="rounded-lg border border-slate-200 px-4 py-2 text-sm text-slate-700 dark:border-slate-700 dark:text-slate-300 cursor-pointer"
          >
            Annuler
          </button>
          <button
            type="button"
            onClick={() => {
              onClearDatabase?.();
              setConfirmClearAll(false);
            }}
            className="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 cursor-pointer"
          >
            Confirmer la base vierge
          </button>
        </div>
      </Modal>

      <Modal
        open={confirmReset}
        onClose={() => setConfirmReset(false)}
        title="Restaurer les données de démonstration ?"
        subtitle="Cette action remplace la base locale par les clubs, offres, adhérents et paiements d’exemple."
        maxWidth="max-w-md"
      >
        <div className="flex justify-end gap-2.5">
          <button
            type="button"
            onClick={() => setConfirmReset(false)}
            className="rounded-lg border border-slate-200 px-4 py-2 text-sm text-slate-700 dark:border-slate-700 dark:text-slate-300 cursor-pointer"
          >
            Annuler
          </button>
          <button
            type="button"
            onClick={() => {
              onResetDatabase();
              setConfirmReset(false);
            }}
            className="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 cursor-pointer"
          >
            Restaurer la démo
          </button>
        </div>
      </Modal>
    </div>
  );
}
