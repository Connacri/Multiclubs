import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Building2,
  Camera,
  CheckCircle2,
  Database,
  Edit3,
  KeyRound,
  LogIn,
  Plus,
  RefreshCw,
  Save,
  Search,
  ShieldCheck,
  Trash2,
  UserCheck,
  Users,
} from 'lucide-react';
import type {
  AppRole,
  Club,
  Discipline,
  MembershipPlanType,
  PulseClubDatabase,
  RoleProfileEntry,
  RoleProfileStatus,
  UserCloudProfile,
} from '../../types/pulseclub';
import { useFirebase } from '../../contexts/FirebaseContext';
import { isQuotaExceededError } from '../../lib/firebase';
import {
  deleteMyUserProfile,
  deleteRoleProfileFromCloud,
  fetchAccessibleClubs,
  fetchMyUserProfile,
  fetchRoleProfiles,
  saveMyUserProfile,
  saveRoleProfileToCloud,
  seedAllDatabasesOnce,
} from '../../lib/firestoreSync';
import { Modal } from './UiPrimitives';
import { AdminAccessManager } from './AdminAccessManager';
import {
  SELECTABLE_ROLES,
  getCreatableDirectoryRoles,
  getVisibleDirectoryRoles,
  isRoleProfileVisibleForScope,
} from '../../utils/roleAccess';
import { useDisciplineCatalog } from '../../hooks/useDisciplineCatalog';
import { ProfileBanner, resolveProfileBannerTone } from './ProfileBanner';
import { MediaImagePicker } from './MediaImagePicker';

const ROLE_META: Record<
  AppRole,
  { label: string; badgeClass: string; desc: string }
> = {
  admin: {
    label: 'Admin',
    badgeClass: 'bg-apricot-100 text-petrol-900 dark:bg-apricot-500/20 dark:text-apricot-200',
    desc: 'Propriétaire et administrateur général : gouvernance, utilisateurs, clubs, coachs, paiements, annonces et modération.',
  },
  club: {
    label: 'Club',
    badgeClass: 'bg-teal-100 text-teal-800 dark:bg-teal-500/20 dark:text-teal-200',
    desc: 'Organisation sportive validée, pouvant gérer plusieurs coachs et plusieurs adhérents.',
  },
  coach: {
    label: 'Coach',
    badgeClass: 'bg-indigo-100 text-indigo-800 dark:bg-indigo-500/20 dark:text-indigo-200',
    desc: 'Coach indépendant (freelance) ou rattaché à un ou plusieurs clubs, avec son propre profil professionnel.',
  },
  client: {
    label: 'Adhérent',
    badgeClass: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200',
    desc: 'Personne qui rejoint un club ou un coach, participe aux séances et suit ses activités.',
  },
  extra: {
    label: 'Utilisateur (ancien Extra)',
    badgeClass: 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-200',
    desc: 'Ancien statut fusionné : tout utilisateur connecté peut désormais publier des annonces après paiement et validation.',
  },
  visiteur: {
    label: 'Visiteur',
    badgeClass: 'bg-slate-100 text-slate-700 dark:bg-white/10 dark:text-slate-200',
    desc: 'Compte personnel standard : consultation, profil et publication d’annonces après paiement et validation.',
  },
};

const STATUS_META: Record<RoleProfileStatus, { label: string; cls: string }> = {
  actif: { label: 'Actif', cls: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200' },
  en_attente: { label: 'En attente', cls: 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-200' },
  suspendu: { label: 'Suspendu', cls: 'bg-rose-100 text-rose-800 dark:bg-rose-500/20 dark:text-rose-200' },
};

const EMPTY_ROLE_FORM = (role: AppRole, ownerUid: string, defaultClubId: string): RoleProfileEntry => ({
  id: '',
  ownerUid,
  role,
  displayName: '',
  title: '',
  clubId: defaultClubId,
  city: 'Alger',
  bio: '',
  photoURL: '',
  disciplines: [],
  specialties: [],
  companyName: '',
  membershipPlan: 'mensuel',
  weeklyHoursTarget: 20,
  hourlyRate: 2000,
  performanceScore: 80,
  status: 'actif',
  isPublic: true,
});

export interface ProfileManagerViewProps {
  currentRole: AppRole;
  clubs: Club[];
  db: PulseClubDatabase;
  activeClubId?: string;
  onOpenAuthModal: () => void;
  onSwitchRole: (role: AppRole) => void;
  onOpenRoleAssistant?: () => void;
  onToast: (message: string, tone?: 'success' | 'info' | 'error') => void;
}

export function ProfileManagerView({
  currentRole,
  clubs,
  db,
  activeClubId,
  onOpenAuthModal,
  onSwitchRole,
  onOpenRoleAssistant,
  onToast,
}: ProfileManagerViewProps) {
  const disciplineOptions = useDisciplineCatalog();
  const {
    user,
    authReady,
    isAdmin,
    isPrimaryAdmin,
    sendPasswordReset,
    updateAuthProfile,
    deleteAuthAccount,
    signOutUser,
  } = useFirebase();

  const [cloudClubs, setCloudClubs] = useState<Club[]>([]);
  const availableClubs = useMemo(() => {
    const byId = new Map<string, Club>();
    clubs.forEach((c) => byId.set(c.id, c));
    cloudClubs.forEach((c) => {
      if (!byId.has(c.id)) byId.set(c.id, c);
    });
    return Array.from(byId.values());
  }, [clubs, cloudClubs]);

  const canManageRoleDirectory = Boolean(isPrimaryAdmin && currentRole === 'admin');
  const isClubScope = currentRole === 'club';
  const scopedClubId = activeClubId || db.settings.activeClubManagerId || availableClubs[0]?.id || '';
  const defaultClubId = isClubScope ? scopedClubId : availableClubs[0]?.id || '';
  const visibleDirectoryRoles = useMemo(
    () => getVisibleDirectoryRoles(currentRole),
    [currentRole]
  );
  const creatableDirectoryRoles = useMemo(
    () => getCreatableDirectoryRoles(currentRole, isAdmin),
    [currentRole, isAdmin]
  );

  // Section A — Own Cloud Profile
  const [loadingProfile, setLoadingProfile] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [profilePhotoUploading, setProfilePhotoUploading] = useState(false);
  const [entryPhotoUploading, setEntryPhotoUploading] = useState(false);
  const [profileForm, setProfileForm] = useState<UserCloudProfile>({
    uid: '',
    displayName: '',
    photoURL: '',
    preferredRole: currentRole,
    bio: '',
    city: '',
    clubId: defaultClubId,
    companyName: '',
    disciplines: [],
    specialties: [],
    email: '',
    phone: '',
    emergencyContact: '',
    address: '',
  });
  const [deleteMyModalOpen, setDeleteMyModalOpen] = useState(false);
  const [alsoDeleteAuth, setAlsoDeleteAuth] = useState(false);
  const [deletingMyProfile, setDeletingMyProfile] = useState(false);

  // Section B — Role Directory CRUD
  const [roleFilter, setRoleFilter] = useState<'all' | AppRole>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [loadingRoles, setLoadingRoles] = useState(false);
  const [roleEntries, setRoleEntries] = useState<RoleProfileEntry[]>([]);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingIsNew, setEditingIsNew] = useState(true);
  const [savingEntry, setSavingEntry] = useState(false);
  const [entryForm, setEntryForm] = useState<RoleProfileEntry>(() =>
    EMPTY_ROLE_FORM(
      currentRole === 'admin' || currentRole === 'club' ? 'coach' : currentRole,
      '',
      defaultClubId
    )
  );
  const [deleteTarget, setDeleteTarget] = useState<RoleProfileEntry | null>(null);
  const [seedingAll, setSeedingAll] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const onToastRef = useRef(onToast);
  const photoPickerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    onToastRef.current = onToast;
  }, [onToast]);

  const loadAll = useCallback(async () => {
    if (!authReady || !user) return;
    setLoadingProfile(true);
    setLoadingRoles(canManageRoleDirectory);
    setLoadError(null);
    const minePromise = fetchMyUserProfile(user);
    const listPromise = canManageRoleDirectory ? fetchRoleProfiles(user, isAdmin, 50) : null;
    const clubsPromise = fetchAccessibleClubs(user, isAdmin, 50);
    const [mineResult, listResult, clubsResult] = await Promise.allSettled([
      minePromise,
      listPromise ?? Promise.resolve(null),
      clubsPromise,
    ]);
    if (clubsResult.status === 'fulfilled' && Array.isArray(clubsResult.value)) {
      setCloudClubs(clubsResult.value);
    }
    if (mineResult.status === 'fulfilled' && mineResult.value) {
      setProfileForm(mineResult.value);
    }
    if (!canManageRoleDirectory) {
      setRoleEntries([]);
    } else if (listResult.status === 'fulfilled' && Array.isArray(listResult.value)) {
      setRoleEntries(listResult.value);
    }
    if (
      mineResult.status === 'rejected' ||
      (canManageRoleDirectory && listResult.status === 'rejected')
    ) {
      const err =
        mineResult.status === 'rejected'
          ? mineResult.reason
          : listResult.status === 'rejected'
          ? listResult.reason
          : null;
      const msg = isQuotaExceededError(err)
        ? 'Quota Cloud dépassé pour aujourd’hui.'
        : 'Impossible de charger les profils Cloud pour le moment.';
      setLoadError(msg);
      onToastRef.current(msg, 'error');
    }
    setLoadingProfile(false);
    setLoadingRoles(false);
  }, [authReady, user, isAdmin, canManageRoleDirectory]);

  useEffect(() => {
    if (authReady && user) {
      void loadAll();
    } else {
      setRoleEntries([]);
      setLoadError(null);
    }
  }, [authReady, user, isAdmin, canManageRoleDirectory, loadAll]);

  useEffect(() => {
    if (roleFilter !== 'all' && !visibleDirectoryRoles.includes(roleFilter)) {
      setRoleFilter('all');
    }
  }, [roleFilter, visibleDirectoryRoles]);

  const toggleDiscipline = (target: Discipline[], item: Discipline): Discipline[] =>
    target.includes(item) ? target.filter((d) => d !== item) : [...target, item];

  const handleSaveMyProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (profileForm.displayName.trim().length < 2) {
      onToast('Le nom d’affichage doit contenir au moins 2 caractères.', 'error');
      return;
    }
    setSavingProfile(true);
    try {
      await updateAuthProfile(profileForm.displayName, profileForm.photoURL);
      const safeForm =
        !isAdmin && profileForm.preferredRole === 'admin'
          ? { ...profileForm, preferredRole: 'visiteur' as AppRole }
          : profileForm;
      await saveMyUserProfile(user, safeForm);
      if (isAdmin && safeForm.preferredRole !== currentRole) {
        onSwitchRole(safeForm.preferredRole);
      }
      onToast('Profil Cloud enregistré avec succès.', 'success');
    } catch (err) {
      onToast(
        isQuotaExceededError(err)
          ? 'Quota Cloud dépassé pour aujourd’hui.'
          : err instanceof Error
          ? err.message.replace(/Firebase/gi, 'Cloud').replace(/Firestore/gi, 'Cloud')
          : 'Erreur lors de la sauvegarde du profil.',
        'error'
      );
    } finally {
      setSavingProfile(false);
    }
  };

  const handleConfirmDeleteMyProfile = async () => {
    if (!user) return;
    setDeletingMyProfile(true);
    try {
      await deleteMyUserProfile(user);
      if (alsoDeleteAuth) {
        const deleted = await deleteAuthAccount();
        if (!deleted) {
          setDeletingMyProfile(false);
          setDeleteMyModalOpen(false);
          onToast('Profil Cloud supprimé. Reconnectez-vous pour supprimer l’identifiant Auth.', 'info');
          return;
        }
      } else {
        await signOutUser();
      }
      setDeleteMyModalOpen(false);
      onToast(
        alsoDeleteAuth ? 'Compte et profil supprimés définitivement.' : 'Données de profil Cloud supprimées.',
        'info'
      );
    } catch (err) {
      onToast(
        err instanceof Error ? err.message : 'Suppression impossible pour le moment.',
        'error'
      );
    } finally {
      setDeletingMyProfile(false);
    }
  };

  const openCreateRoleProfile = (role?: AppRole) => {
    if (!canManageRoleDirectory) return;
    if (!user) {
      onOpenAuthModal();
      return;
    }
    if (!user.emailVerified) {
      onToast('Veuillez vérifier votre adresse e-mail avant de créer un profil Cloud.', 'info');
      onOpenAuthModal();
      return;
    }
    const targetRole: AppRole =
      role && creatableDirectoryRoles.includes(role)
        ? role
        : isClubScope
        ? 'coach'
        : currentRole === 'admin' && isAdmin
        ? 'admin'
        : currentRole === 'admin'
        ? 'client'
        : currentRole;
    setEditingIsNew(true);
    setEntryForm(EMPTY_ROLE_FORM(targetRole, user.uid, defaultClubId));
    setEditorOpen(true);
  };

  const openEditRoleProfile = (entry: RoleProfileEntry) => {
    if (!canManageRoleDirectory) return;
    setEditingIsNew(false);
    setEntryForm({ ...entry });
    setEditorOpen(true);
  };

  const handleSaveRoleEntry = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !canManageRoleDirectory) return;
    if (entryForm.displayName.trim().length < 2) {
      onToast('Veuillez indiquer un nom (minimum 2 caractères).', 'error');
      return;
    }
    setSavingEntry(true);
    try {
      const normalizedForm: RoleProfileEntry =
        entryForm.role === 'visiteur' && entryForm.status === 'en_attente'
          ? { ...entryForm, status: 'actif' }
          : entryForm;
      const savedId = await saveRoleProfileToCloud(user, normalizedForm, editingIsNew, isAdmin);
      const nextEntry: RoleProfileEntry = {
        ...normalizedForm,
        id: savedId,
        ownerUid: editingIsNew ? user.uid : normalizedForm.ownerUid,
      };
      setRoleEntries((prev) =>
        editingIsNew
          ? [nextEntry, ...prev]
          : prev.map((item) => (item.id === savedId ? nextEntry : item))
      );
      setEditorOpen(false);
      onToast(
        editingIsNew ? 'Profil de rôle créé dans le Cloud.' : 'Profil de rôle mis à jour.',
        'success'
      );
    } catch (err) {
      onToast(
        isQuotaExceededError(err)
          ? 'Quota Cloud dépassé pour aujourd’hui.'
          : err instanceof Error
          ? err.message
          : 'Enregistrement impossible.',
        'error'
      );
    } finally {
      setSavingEntry(false);
    }
  };

  const handleConfirmDeleteEntry = async () => {
    if (!deleteTarget || !canManageRoleDirectory) return;
    try {
      await deleteRoleProfileFromCloud(deleteTarget.id);
      setRoleEntries((prev) => prev.filter((item) => item.id !== deleteTarget.id));
      onToast(`Profil « ${deleteTarget.displayName} » supprimé.`, 'info');
      setDeleteTarget(null);
    } catch (err) {
      onToast(
        err instanceof Error ? err.message : 'Impossible de supprimer ce profil.',
        'error'
      );
    }
  };

  const handleSeedAll = async () => {
    if (!user || !isAdmin) return;
    setSeedingAll(true);
    try {
      const summary = await seedAllDatabasesOnce(user, {
        clubs: db.clubs,
        coaches: db.coaches || [],
        members: db.members,
        events: db.events,
        tournaments: db.tournaments || [],
        holidays: db.holidays || [],
        payments: db.payments,
      });
      await loadAll();
      const total =
        summary.clubs +
        summary.coaches +
        summary.members +
        summary.schedule_events +
        summary.tournaments +
        summary.holidays +
        summary.payments +
        summary.role_profiles;
      onToast(
        total > 0
          ? `${total} document(s) initialisé(s) dans le Cloud.`
          : 'Toutes les collections sont déjà peuplées.',
        'success'
      );
    } catch (err) {
      onToast(
        isQuotaExceededError(err)
          ? 'Quota Cloud dépassé pour aujourd’hui.'
          : 'Impossible d’initialiser les bases.',
        'error'
      );
    } finally {
      setSeedingAll(false);
    }
  };

  const filteredEntries = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return roleEntries.filter((entry) => {
      if (!isRoleProfileVisibleForScope(entry, currentRole, isClubScope ? scopedClubId : undefined)) {
        return false;
      }
      if (roleFilter !== 'all' && entry.role !== roleFilter) return false;
      if (!q) return true;
      return (
        entry.displayName.toLowerCase().includes(q) ||
        (entry.title || '').toLowerCase().includes(q) ||
        (entry.city || '').toLowerCase().includes(q) ||
        (entry.companyName || '').toLowerCase().includes(q) ||
        entry.disciplines.some((d) => d.toLowerCase().includes(q))
      );
    });
  }, [roleEntries, roleFilter, searchTerm, currentRole, isClubScope, scopedClubId]);

  const clubName = (id?: string) =>
    availableClubs.find((c) => c.id === id)?.name || (id ? id : 'Non rattaché');

  if (!user) {
    return (
      <div className="space-y-6">
        <div className="card-petrol overflow-hidden rounded-3xl">
          <ProfileBanner
            tone="visiteur"
            label="Profils & Rôles"
            affiliation="Comptes publics & privés"
            visibility="public"
            visibilityLabel="Découverte"
            size="hero"
          />
          <div className="p-8 text-center space-y-4">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-white/10 text-apricot-400">
              <UserCheck className="h-7 w-7" />
            </div>
            <h1 className="font-display text-2xl font-extrabold text-white">
              Profils &amp; Gestion des Rôles (Cloud CRUD)
            </h1>
            <p className="mx-auto max-w-xl text-sm text-white/80 leading-relaxed">
              Connectez-vous (E-mail/Mot de passe ou Google Sign-In) pour créer, consulter, modifier et supprimer votre profil ainsi que les fiches par rôle (Visiteur, Adhérent, Coach, Club) synchronisées dans le Cloud.
            </p>
            <button
              type="button"
              onClick={onOpenAuthModal}
              className="btn-amber inline-flex min-h-[46px] items-center justify-center gap-2 rounded-full bg-apricot-500 px-6 text-sm font-bold text-petrol-950 hover:bg-apricot-400 cursor-pointer"
            >
              <LogIn className="h-4 w-4" />
              <span>Se connecter / Créer un compte</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {SELECTABLE_ROLES.map((role) => (
            <div key={role} className="card-porcelain overflow-hidden rounded-2xl flex flex-col">
              <ProfileBanner
                tone={resolveProfileBannerTone(role)}
                label={ROLE_META[role].label}
                visibility="public"
                visibilityLabel="Espace"
                size="compact"
              />
              <p className="p-4 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                {ROLE_META[role].desc}
              </p>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="card-petrol overflow-hidden rounded-3xl">
        <ProfileBanner
          tone={resolveProfileBannerTone(currentRole)}
          label={ROLE_META[currentRole].label}
          affiliation={isAdmin ? 'Administrateur complet' : 'Propriétaire de vos fiches'}
          visibility="private"
          visibilityLabel="Espace privé"
          size="hero"
          className="border-b border-white/10"
        />
        <div className="p-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="flex items-center gap-4 min-w-0">
          <button
            type="button"
            onClick={() => photoPickerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })}
            title="Modifier la photo de profil"
            aria-label="Modifier la photo de profil"
            className="group relative shrink-0 rounded-2xl cursor-pointer focus-visible:outline-2 focus-visible:outline-apricot-400"
          >
            {profileForm.photoURL || user.photoURL ? (
              <img
                referrerPolicy="no-referrer"
                src={profileForm.photoURL || user.photoURL || ''}
                alt=""
                className="h-14 w-14 rounded-2xl object-cover ring-2 ring-apricot-400 shrink-0"
              />
            ) : (
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white/10 text-apricot-400 font-display text-xl font-extrabold ring-2 ring-white/20">
                {(profileForm.displayName || user.email || 'U')[0].toUpperCase()}
              </div>
            )}
            <span
              aria-hidden="true"
              className="absolute -bottom-1 -right-1 flex h-6 w-6 items-center justify-center rounded-full bg-apricot-500 text-petrol-950 shadow-sm ring-2 ring-petrol-900 transition-transform group-hover:scale-110"
            >
              <Camera className="h-3.5 w-3.5" />
            </span>
          </button>
          <div className="min-w-0">
            <h1 className="font-display text-xl sm:text-2xl font-extrabold text-white truncate">
              Profils &amp; Rôles — CRUD Cloud
            </h1>
            <p className="text-xs sm:text-sm text-white/80 truncate">
              {user.email} · {isAdmin ? 'Administrateur complet' : 'Propriétaire de vos fiches'}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => void loadAll()}
            disabled={loadingProfile || loadingRoles}
            className="min-h-[42px] inline-flex items-center gap-2 rounded-full bg-white/10 px-4 text-xs font-bold text-white hover:bg-white/20 cursor-pointer disabled:opacity-60"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loadingRoles ? 'animate-spin' : ''}`} />
            <span>Actualiser</span>
          </button>
          {isAdmin && (
            <button
              type="button"
              disabled={seedingAll}
              onClick={handleSeedAll}
              className="btn-amber min-h-[42px] inline-flex items-center gap-2 rounded-full bg-apricot-500 px-4 text-xs font-bold text-petrol-950 hover:bg-apricot-400 cursor-pointer disabled:opacity-60"
            >
              <Database className="h-3.5 w-3.5" />
              <span>{seedingAll ? 'Initialisation…' : 'Initialiser les DBs'}</span>
            </button>
          )}
        </div>
        </div>
      </div>

      {!user.emailVerified && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-xs text-amber-900 dark:border-amber-500/30 dark:bg-amber-950/30 dark:text-amber-100">
          <p className="font-medium">
            Votre e-mail n’est pas encore vérifié. Les écritures Cloud nécessitent une adresse vérifiée.
          </p>
          <button
            type="button"
            onClick={onOpenAuthModal}
            className="shrink-0 rounded-full bg-amber-600 px-4 py-2 text-xs font-bold text-white hover:bg-amber-700 cursor-pointer"
          >
            Vérifier mon e-mail
          </button>
        </div>
      )}

      {loadError && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-xs text-rose-900 dark:border-rose-500/30 dark:bg-rose-950/30 dark:text-rose-100">
          <p className="font-medium">{loadError}</p>
          <button
            type="button"
            onClick={() => void loadAll()}
            className="shrink-0 rounded-full bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-700 cursor-pointer"
          >
            Réessayer
          </button>
        </div>
      )}

      {/* Section A: My Personal Cloud Profile CRUD */}
      <form
        onSubmit={handleSaveMyProfile}
        className="card-porcelain overflow-hidden rounded-3xl"
      >
        <ProfileBanner
          tone={resolveProfileBannerTone(currentRole)}
          label="Mon profil personnel"
          affiliation={ROLE_META[currentRole].label}
          visibility="private"
          visibilityLabel="Privé & sécurisé"
          size="strip"
        />
        <div className="p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4 dark:border-white/10">
          <div>
            <h2 className="font-display text-lg font-bold text-petrol-900 dark:text-white flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-apricot-500" />
              Mon profil personnel (Privé &amp; Sécurisé)
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Vos coordonnées privées (e-mail, téléphone, contact d’urgence, adresse) sont strictement isolées dans `/users/{user.uid.slice(0, 8)}…/private/info`.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={async () => {
                if (!user.email) return;
                const ok = await sendPasswordReset(user.email);
                if (ok) onToast('E-mail de changement de mot de passe envoyé.', 'success');
              }}
              className="min-h-[38px] inline-flex items-center gap-1.5 rounded-full border border-petrol-200 bg-petrol-50 px-3.5 text-xs font-semibold text-petrol-800 hover:bg-petrol-100 dark:border-white/15 dark:bg-white/5 dark:text-slate-200 cursor-pointer"
            >
              <KeyRound className="h-3.5 w-3.5" />
              Changer mot de passe
            </button>
            <button
              type="button"
              onClick={() => setDeleteMyModalOpen(true)}
              className="min-h-[38px] inline-flex items-center gap-1.5 rounded-full border border-rose-200 bg-rose-50 px-3.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 dark:border-rose-500/30 dark:bg-rose-950/30 dark:text-rose-200 cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Supprimer mon profil
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <div>
            <label className="field-label" htmlFor="my-display-name">
              Nom complet
            </label>
            <input
              id="my-display-name"
              type="text"
              className="field-input"
              value={profileForm.displayName}
              onChange={(e) => setProfileForm((p) => ({ ...p, displayName: e.target.value }))}
              required
            />
          </div>
          <div>
            <span className="field-label">Statut / Rôle actuel</span>
            <div className="flex items-center justify-between gap-2 min-h-[44px] rounded-xl border border-petrol-200 bg-petrol-50/70 px-3 dark:border-white/15 dark:bg-white/5">
              <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${ROLE_META[currentRole].badgeClass}`}>
                {ROLE_META[currentRole].label}
              </span>
              {onOpenRoleAssistant && (
                <button
                  type="button"
                  onClick={onOpenRoleAssistant}
                  className="text-xs font-bold text-petrol-800 underline hover:text-apricot-600 dark:text-apricot-300 cursor-pointer"
                >
                  Changer (assistant)
                </button>
              )}
            </div>
          </div>
          <div>
            <label className="field-label" htmlFor="my-phone">
              Téléphone (privé)
            </label>
            <input
              id="my-phone"
              type="tel"
              className="field-input"
              placeholder="+213 550 00 00 00"
              value={profileForm.phone || ''}
              onChange={(e) => setProfileForm((p) => ({ ...p, phone: e.target.value }))}
            />
          </div>
          <div>
            <label className="field-label" htmlFor="my-city">
              Ville
            </label>
            <input
              id="my-city"
              type="text"
              className="field-input"
              placeholder="Alger, Oran, Constantine…"
              value={profileForm.city || ''}
              onChange={(e) => setProfileForm((p) => ({ ...p, city: e.target.value }))}
            />
          </div>
          <div>
            <label className="field-label" htmlFor="my-emergency">
              Contact d’urgence (privé)
            </label>
            <input
              id="my-emergency"
              type="text"
              className="field-input"
              placeholder="Nom & téléphone"
              value={profileForm.emergencyContact || ''}
              onChange={(e) => setProfileForm((p) => ({ ...p, emergencyContact: e.target.value }))}
            />
          </div>
          <div>
            <label className="field-label" htmlFor="my-address">
              Adresse (privée)
            </label>
            <input
              id="my-address"
              type="text"
              className="field-input"
              placeholder="Quartier, rue, commune"
              value={profileForm.address || ''}
              onChange={(e) => setProfileForm((p) => ({ ...p, address: e.target.value }))}
            />
          </div>
          <div>
            <label className="field-label" htmlFor="my-company">
              Société / Marque (Extra)
            </label>
            <input
              id="my-company"
              type="text"
              className="field-input"
              placeholder="Optionnel"
              value={profileForm.companyName || ''}
              onChange={(e) => setProfileForm((p) => ({ ...p, companyName: e.target.value }))}
            />
          </div>
          <div ref={photoPickerRef} className="md:col-span-2">
            <MediaImagePicker
              label="Photo de profil"
              helperText="Importez une image ou saisissez une URL https://… synchronisée sur votre compte."
              value={profileForm.photoURL || ''}
              onChange={(url) => setProfileForm((p) => ({ ...p, photoURL: url }))}
              folder="avatars"
              ownerId={user.uid || 'user'}
              shape="circle"
              uploadLabel="Importer photo"
              showUrlInput
              onUploadingChange={setProfilePhotoUploading}
            />
          </div>
          <div className="md:col-span-2 lg:col-span-3">
            <label className="field-label" htmlFor="my-bio">
              Présentation / Bio
            </label>
            <textarea
              id="my-bio"
              rows={2}
              maxLength={600}
              className="field-input"
              placeholder="Votre rôle, vos objectifs sportifs ou votre expertise…"
              value={profileForm.bio || ''}
              onChange={(e) => setProfileForm((p) => ({ ...p, bio: e.target.value }))}
            />
          </div>
        </div>

        <div className="space-y-2">
          <span className="field-label">Disciplines</span>
          <div className="flex flex-wrap gap-2">
            {disciplineOptions.map((disc) => {
              const active = profileForm.disciplines.includes(disc);
              return (
                <button
                  key={disc}
                  type="button"
                  onClick={() =>
                    setProfileForm((p) => ({
                      ...p,
                      disciplines: toggleDiscipline(p.disciplines, disc),
                    }))
                  }
                  className={`rounded-full px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                    active
                      ? 'bg-petrol-800 text-white dark:bg-apricot-500 dark:text-petrol-950'
                      : 'bg-petrol-50 text-petrol-700 hover:bg-petrol-100 dark:bg-white/5 dark:text-slate-300'
                  }`}
                >
                  {disc}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={savingProfile || profilePhotoUploading || !user.emailVerified}
            className="btn-amber min-h-[46px] inline-flex items-center gap-2 rounded-full bg-apricot-500 px-6 text-sm font-bold text-petrol-950 hover:bg-apricot-400 cursor-pointer disabled:opacity-60"
          >
            <Save className="h-4 w-4" />
            <span>{savingProfile ? 'Enregistrement…' : 'Enregistrer mon profil Cloud'}</span>
          </button>
        </div>
        </div>
      </form>

      {/* Admin-only Cloud Admin Delegation Panel */}
      {isAdmin && <AdminAccessManager onToast={onToast} />}

      {/* Section B: Multi-Role Profiles Directory CRUD (Founder only) */}
      {canManageRoleDirectory && (
        <>
          <div className="card-porcelain rounded-3xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-bold text-petrol-900 dark:text-white flex items-center gap-2">
              <Users className="h-5 w-5 text-apricot-500" />
              Annuaire &amp; CRUD des Profils par Rôle
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {isClubScope
                ? `Profils liés à « ${clubName(scopedClubId)} » : Administrateurs & Coachs uniquement.`
                : 'Collection Cloud `role_profiles` (aucune donnée sensible exposée).'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => openCreateRoleProfile()}
            className={`min-h-[44px] inline-flex items-center justify-center gap-2 rounded-full px-5 text-xs sm:text-sm font-bold text-white cursor-pointer ${
              !user.emailVerified
                ? 'bg-petrol-700/70 hover:bg-petrol-700'
                : 'bg-petrol-800 hover:bg-petrol-700'
            }`}
          >
            <Plus className="h-4 w-4 text-apricot-400" />
            <span>Nouveau profil de rôle</span>
          </button>
        </div>

        {/* Filters & Search */}
        <div className="flex flex-col lg:flex-row lg:items-center gap-3">
          <div className="flex flex-wrap gap-1.5">
            {(['all', ...visibleDirectoryRoles] as ReadonlyArray<'all' | AppRole>).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRoleFilter(r)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                  roleFilter === r
                    ? 'bg-petrol-800 text-white dark:bg-apricot-500 dark:text-petrol-950'
                    : 'bg-petrol-50 text-petrol-700 hover:bg-petrol-100 dark:bg-white/5 dark:text-slate-300'
                }`}
              >
                {r === 'all' ? 'Tous' : ROLE_META[r].label}
              </button>
            ))}
          </div>
          <div className="relative flex-1 lg:max-w-xs lg:ml-auto">
            <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              placeholder="Rechercher un profil…"
              className="field-input pl-10"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>

        {/* Grid */}
        {loadingRoles ? (
          <p className="py-10 text-center text-sm text-slate-500">Chargement des profils Cloud…</p>
        ) : filteredEntries.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-petrol-200 p-8 text-center space-y-2 dark:border-white/15">
            <p className="text-sm font-semibold text-petrol-900 dark:text-white">
              Aucun profil trouvé pour ce filtre.
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Créez une nouvelle fiche de rôle ou initialisez les bases Cloud si vous êtes administrateur.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {filteredEntries.map((entry) => {
              const canManage = isAdmin || entry.ownerUid === user.uid;
              const roleInfo = ROLE_META[entry.role] || ROLE_META.client;
              const effectiveStatus =
                entry.role === 'visiteur' && entry.status === 'en_attente'
                  ? 'actif'
                  : entry.status;
              const statusInfo = STATUS_META[effectiveStatus] || STATUS_META.actif;
              return (
                <div
                  key={entry.id}
                  className="overflow-hidden rounded-2xl border border-petrol-900/10 bg-white flex flex-col justify-between shadow-sm dark:border-white/10 dark:bg-[#0F262F]"
                >
                  <ProfileBanner
                    tone={resolveProfileBannerTone(entry.role, {
                      isIndependentCoach: entry.role === 'coach' && !entry.clubId,
                    })}
                    label={roleInfo.label}
                    affiliation={entry.clubId ? clubName(entry.clubId) : entry.role === 'coach' ? 'Indépendant' : undefined}
                    statusText={statusInfo.label}
                    visibility={entry.isPublic ? 'public' : 'private'}
                    visibilityLabel={entry.isPublic ? 'Public' : 'Privé'}
                    size="compact"
                  />
                  <div className="flex flex-1 flex-col justify-between gap-3 p-4">
                  <div className="space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h3 className="font-display text-sm font-bold text-petrol-900 dark:text-white truncate">
                          {entry.displayName}
                        </h3>
                        {entry.title && (
                          <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                            {entry.title}
                          </p>
                        )}
                      </div>
                      {entry.photoURL && (
                        <img
referrerPolicy="no-referrer"                           src={entry.photoURL}
                          alt=""
                          className="h-10 w-10 rounded-full object-cover ring-2 ring-apricot-400/50 shrink-0"
                        />
                      )}
                    </div>

                    {entry.bio && (
                      <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2 leading-relaxed">
                        {entry.bio}
                      </p>
                    )}

                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500 dark:text-slate-400">
                      <span className="inline-flex items-center gap-1">
                        <Building2 className="h-3 w-3" />
                        {clubName(entry.clubId)}
                      </span>
                      {entry.city && <span>• {entry.city}</span>}
                      {entry.companyName && <span>• {entry.companyName}</span>}
                      {entry.role === 'coach' && entry.weeklyHoursTarget ? (
                        <span>• {entry.weeklyHoursTarget}h/sem</span>
                      ) : null}
                      {entry.role === 'client' && entry.membershipPlan ? (
                        <span>• Formule {entry.membershipPlan}</span>
                      ) : null}
                    </div>

                    {entry.disciplines.length > 0 && (
                      <div className="flex flex-wrap gap-1">
                        {entry.disciplines.slice(0, 4).map((d) => (
                          <span
                            key={d}
                            className="rounded-lg bg-petrol-50 px-2 py-0.5 text-[11px] font-semibold text-petrol-700 dark:bg-white/5 dark:text-slate-300"
                          >
                            {d}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-white/10">
                    <span className="inline-flex items-center gap-1 text-[11px] text-slate-400">
                      <CheckCircle2 className="h-3 w-3 text-emerald-500" />
                      {entry.ownerUid === user.uid ? 'Votre fiche' : 'Cloud'}
                    </span>
                    {canManage && (
                      <div className="flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEditRoleProfile(entry)}
                          className="inline-flex items-center gap-1 rounded-full bg-petrol-50 px-3 py-1.5 text-[11px] font-bold text-petrol-800 hover:bg-petrol-100 dark:bg-white/10 dark:text-white cursor-pointer"
                        >
                          <Edit3 className="h-3 w-3" />
                          Modifier
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(entry)}
                          className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-3 py-1.5 text-[11px] font-bold text-rose-700 hover:bg-rose-100 dark:bg-rose-950/40 dark:text-rose-200 cursor-pointer"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    )}
                  </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Create / Edit Role Profile Modal */}
      <Modal
        open={editorOpen}
        onClose={() => setEditorOpen(false)}
        title={editingIsNew ? 'Créer un profil de rôle' : 'Modifier le profil de rôle'}
        subtitle="Synchronisé en temps réel avec le Cloud (`role_profiles`)"
        maxWidth="max-w-lg"
      >
        <form onSubmit={handleSaveRoleEntry} className="space-y-4">
          <MediaImagePicker
            label="Photo du profil (optionnel)"
            helperText="Affichée sur l’annuaire des rôles et la fiche publique (fichier ou URL https://…)."
            value={entryForm.photoURL || ''}
            onChange={(url) => setEntryForm((p) => ({ ...p, photoURL: url }))}
            folder="avatars"
            ownerId={entryForm.id || entryForm.ownerUid || entryForm.role}
            shape="circle"
            compact
            uploadLabel="Importer photo"
            showUrlInput
            onUploadingChange={setEntryPhotoUploading}
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="sm:col-span-2 space-y-1.5">
              <span className="field-label">Rôle de la fiche</span>
              <div className="flex flex-wrap gap-1.5">
                {creatableDirectoryRoles.map((r) => {
                  const active = entryForm.role === r;
                  return (
                    <button
                      key={r}
                      type="button"
                      onClick={() =>
                        setEntryForm((p) => ({
                          ...p,
                          role: r,
                          status: r === 'visiteur' && p.status === 'en_attente' ? 'actif' : p.status,
                        }))
                      }
                      className={`rounded-full px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                        active
                          ? 'bg-petrol-800 text-white dark:bg-apricot-500 dark:text-petrol-950'
                          : 'bg-petrol-50 text-petrol-700 hover:bg-petrol-100 dark:bg-white/10 dark:text-slate-200'
                      }`}
                    >
                      {ROLE_META[r].label}
                    </button>
                  );
                })}
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {ROLE_META[entryForm.role]?.desc || ROLE_META.coach.desc}
              </p>
            </div>
            <div>
              <label className="field-label" htmlFor="rp-status">
                Statut
              </label>
              <select
                id="rp-status"
                className="field-select"
                disabled={!isAdmin && !editingIsNew}
                value={entryForm.status}
                onChange={(e) =>
                  setEntryForm((p) => ({ ...p, status: e.target.value as RoleProfileStatus }))
                }
              >
                <option value="actif">Actif</option>
                {entryForm.role !== 'visiteur' && <option value="en_attente">En attente</option>}
                {isAdmin && <option value="suspendu">Suspendu</option>}
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="field-label" htmlFor="rp-name">
                Nom / Intitulé du profil
              </label>
              <input
                id="rp-name"
                type="text"
                className="field-input"
                value={entryForm.displayName}
                onChange={(e) => setEntryForm((p) => ({ ...p, displayName: e.target.value }))}
                required
              />
            </div>
            <div>
              <label className="field-label" htmlFor="rp-title">
                Titre / Fonction
              </label>
              <input
                id="rp-title"
                type="text"
                className="field-input"
                placeholder="Ex. Coach CrossFit, Manager…"
                value={entryForm.title || ''}
                onChange={(e) => setEntryForm((p) => ({ ...p, title: e.target.value }))}
              />
            </div>
            <div>
              <label className="field-label" htmlFor="rp-club">
                Club rattaché ({availableClubs.length})
              </label>
              <select
                id="rp-club"
                className="field-select"
                disabled={isClubScope && !isAdmin}
                value={isClubScope && !isAdmin ? scopedClubId : entryForm.clubId || ''}
                onChange={(e) => setEntryForm((p) => ({ ...p, clubId: e.target.value }))}
              >
                <option value="">Aucun club (Indépendant)</option>
                {availableClubs.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                    {c.moderationStatus === 'en_attente' ? ' (En attente)' : ''}
                  </option>
                ))}
                {entryForm.clubId && !availableClubs.some((c) => c.id === entryForm.clubId) && (
                  <option value={entryForm.clubId}>{clubName(entryForm.clubId)}</option>
                )}
              </select>
              {availableClubs.length === 0 && (
                <p className="mt-1 text-[11px] text-amber-700 dark:text-amber-300">
                  Aucun club trouvé. Vérifiez la synchronisation Cloud ou créez un club.
                </p>
              )}
            </div>
            <div>
              <label className="field-label" htmlFor="rp-city">
                Ville
              </label>
              <input
                id="rp-city"
                type="text"
                className="field-input"
                value={entryForm.city || ''}
                onChange={(e) => setEntryForm((p) => ({ ...p, city: e.target.value }))}
              />
            </div>

            {entryForm.role === 'coach' && (
              <>
                <div>
                  <label className="field-label" htmlFor="rp-hours">
                    Objectif heures / semaine
                  </label>
                  <input
                    id="rp-hours"
                    type="number"
                    min={0}
                    max={80}
                    className="field-input"
                    value={entryForm.weeklyHoursTarget ?? 20}
                    onChange={(e) =>
                      setEntryForm((p) => ({ ...p, weeklyHoursTarget: Number(e.target.value) }))
                    }
                  />
                </div>
                <div>
                  <label className="field-label" htmlFor="rp-rate">
                    Tarif horaire (DZD)
                  </label>
                  <input
                    id="rp-rate"
                    type="number"
                    min={0}
                    max={500000}
                    className="field-input"
                    value={entryForm.hourlyRate ?? 2000}
                    onChange={(e) =>
                      setEntryForm((p) => ({ ...p, hourlyRate: Number(e.target.value) }))
                    }
                  />
                </div>
              </>
            )}

            {entryForm.role === 'client' && (
              <>
                <div>
                  <label className="field-label" htmlFor="rp-plan">
                    Formule d’abonnement
                  </label>
                  <select
                    id="rp-plan"
                    className="field-select"
                    value={entryForm.membershipPlan || 'mensuel'}
                    onChange={(e) =>
                      setEntryForm((p) => ({
                        ...p,
                        membershipPlan: e.target.value as MembershipPlanType,
                      }))
                    }
                  >
                    <option value="mensuel">Mensuel</option>
                    <option value="trimestriel">Trimestriel</option>
                    <option value="annuel">Annuel</option>
                    <option value="multi_clubs">Multi-Clubs</option>
                  </select>
                </div>
                <div>
                  <label className="field-label" htmlFor="rp-score">
                    Score performance (0-100)
                  </label>
                  <input
                    id="rp-score"
                    type="number"
                    min={0}
                    max={100}
                    className="field-input"
                    value={entryForm.performanceScore ?? 80}
                    onChange={(e) =>
                      setEntryForm((p) => ({ ...p, performanceScore: Number(e.target.value) }))
                    }
                  />
                </div>
              </>
            )}

            {entryForm.role === 'extra' && (
              <div>
                <label className="field-label" htmlFor="rp-company">
                  Société / Marque
                </label>
                <input
                  id="rp-company"
                  type="text"
                  className="field-input"
                  value={entryForm.companyName || ''}
                  onChange={(e) => setEntryForm((p) => ({ ...p, companyName: e.target.value }))}
                />
              </div>
            )}

            <div className="sm:col-span-2">
              <label className="field-label" htmlFor="rp-bio">
                Bio / Description
              </label>
              <textarea
                id="rp-bio"
                rows={2}
                maxLength={600}
                className="field-input"
                value={entryForm.bio || ''}
                onChange={(e) => setEntryForm((p) => ({ ...p, bio: e.target.value }))}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <span className="field-label">Disciplines</span>
            <div className="flex flex-wrap gap-1.5">
              {disciplineOptions.map((d) => {
                const active = entryForm.disciplines.includes(d);
                return (
                  <button
                    key={d}
                    type="button"
                    onClick={() =>
                      setEntryForm((p) => ({
                        ...p,
                        disciplines: toggleDiscipline(p.disciplines, d),
                      }))
                    }
                    className={`rounded-full px-3 py-1 text-[11px] font-semibold cursor-pointer ${
                      active
                        ? 'bg-petrol-800 text-white dark:bg-apricot-500 dark:text-petrol-950'
                        : 'bg-petrol-50 text-petrol-700 dark:bg-white/5 dark:text-slate-300'
                    }`}
                  >
                    {d}
                  </button>
                );
              })}
            </div>
          </div>

          <label className="flex items-center gap-2 text-xs font-medium text-petrol-800 dark:text-slate-200 cursor-pointer">
            <input
              type="checkbox"
              checked={entryForm.isPublic}
              onChange={(e) => setEntryForm((p) => ({ ...p, isPublic: e.target.checked }))}
              className="h-4 w-4 rounded accent-petrol-800"
            />
            Visible dans l’annuaire public des profils (aucune coordonnée privée affichée)
          </label>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setEditorOpen(false)}
              className="min-h-[42px] rounded-full border border-slate-200 px-5 text-xs font-bold text-slate-600 hover:bg-slate-50 cursor-pointer dark:border-white/15 dark:text-slate-300"
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={savingEntry || entryPhotoUploading}
              className="btn-amber min-h-[42px] rounded-full bg-apricot-500 px-5 text-xs font-bold text-petrol-950 hover:bg-apricot-400 cursor-pointer disabled:opacity-60"
            >
              {savingEntry ? 'Enregistrement…' : editingIsNew ? 'Créer' : 'Mettre à jour'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete Role Profile Confirmation */}
      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Supprimer ce profil de rôle ?"
        subtitle="Cette action est définitive dans le Cloud."
        maxWidth="max-w-sm"
      >
        <div className="space-y-4">
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Confirmez la suppression de <strong>{deleteTarget?.displayName}</strong>.
          </p>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setDeleteTarget(null)}
              className="min-h-[40px] rounded-full border border-slate-200 px-4 text-xs font-bold text-slate-600 cursor-pointer dark:border-white/15 dark:text-slate-300"
            >
              Annuler
            </button>
            <button
              type="button"
              onClick={() => void handleConfirmDeleteEntry()}
              className="min-h-[40px] rounded-full bg-rose-600 px-4 text-xs font-bold text-white hover:bg-rose-700 cursor-pointer"
            >
              Supprimer
            </button>
          </div>
        </div>
      </Modal>
        </>
      )}

      {/* Delete My Own Profile Confirmation */}
      <Modal
        open={deleteMyModalOpen}
        onClose={() => setDeleteMyModalOpen(false)}
        title="Supprimer mon profil Cloud"
        subtitle="Supprime vos données personnelles et vos fiches de rôle associées."
        maxWidth="max-w-sm"
      >
        <div className="space-y-4">
          <label className="flex items-start gap-2 text-xs text-slate-700 dark:text-slate-200 cursor-pointer">
            <input
              type="checkbox"
              checked={alsoDeleteAuth}
              onChange={(e) => setAlsoDeleteAuth(e.target.checked)}
              className="mt-0.5 h-4 w-4 accent-rose-600"
            />
            <span>Supprimer également définitivement mon identifiant de connexion Cloud</span>
          </label>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setDeleteMyModalOpen(false)}
              className="min-h-[40px] rounded-full border border-slate-200 px-4 text-xs font-bold text-slate-600 cursor-pointer dark:border-white/15 dark:text-slate-300"
            >
              Annuler
            </button>
            <button
              type="button"
              disabled={deletingMyProfile}
              onClick={() => void handleConfirmDeleteMyProfile()}
              className="min-h-[40px] rounded-full bg-rose-600 px-4 text-xs font-bold text-white hover:bg-rose-700 disabled:opacity-60 cursor-pointer"
            >
              {deletingMyProfile ? 'Suppression…' : 'Confirmer'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
