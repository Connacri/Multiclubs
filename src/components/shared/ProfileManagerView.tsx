import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Building2,
  Camera,
  Database,
  KeyRound,
  LogIn,
  RefreshCw,
  Save,
  ShieldCheck,
  Trash2,
  UserCheck,
  UserPlus,
  Users,
} from 'lucide-react';
import type {
  AdminView,
  AppRole,
  Club,
  Discipline,
  PulseClubDatabase,
  UserCloudProfile,
} from '../../types/pulseclub';
import { useFirebase } from '../../contexts/FirebaseContext';
import { isQuotaExceededError } from '../../lib/firebase';
import {
  deleteMyUserProfile,
  fetchMyUserProfile,
  saveMyUserProfile,
  seedAllDatabasesOnce,
} from '../../lib/firestoreSync';
import { Modal } from './UiPrimitives';
import { AdminAccessManager } from './AdminAccessManager';
import {
  ROLE_LABELS,
  SELECTABLE_ROLES,
  getRoleLabel,
} from '../../utils/roleAccess';
import { useDisciplineCatalog } from '../../hooks/useDisciplineCatalog';
import { isCoachInClub, isMemberInClub } from '../../utils/affiliations';
import { ProfileBanner, resolveProfileBannerTone } from './ProfileBanner';
import { MediaImagePicker } from './MediaImagePicker';
import { AppearanceSelectorPanel } from './AppearanceSelector';
import { resolveUnifiedSessionScope } from '../../utils/identityModel';

const ROLE_META: Record<
  Exclude<AppRole, 'extra'>,
  { label: string; badgeClass: string; desc: string }
> = {
  admin: {
    label: ROLE_LABELS.admin,
    badgeClass: 'bg-apricot-100 text-petrol-900 dark:bg-apricot-500/20 dark:text-apricot-200',
    desc: 'Propriétaire et administrateur général : gouvernance, utilisateurs, clubs, coachs, paiements, annonces et modération.',
  },
  club: {
    label: ROLE_LABELS.club,
    badgeClass: 'bg-petrol-100 text-petrol-900 dark:bg-petrol-700/40 dark:text-apricot-300',
    desc: 'Organisation sportive validée, pouvant proposer plusieurs disciplines et gérer plusieurs coachs et adhérents.',
  },
  coach: {
    label: ROLE_LABELS.coach,
    badgeClass: 'bg-indigo-100 text-indigo-800 dark:bg-indigo-500/20 dark:text-indigo-200',
    desc: 'Coach indépendant (freelance) ou rattaché à un ou plusieurs clubs, avec son propre profil professionnel.',
  },
  client: {
    label: ROLE_LABELS.client,
    badgeClass: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200',
    desc: 'Adhérent pouvant exercer plusieurs disciplines, rejoindre un club ou un coach et suivre ses séances.',
  },
  visiteur: {
    label: ROLE_LABELS.visiteur,
    badgeClass: 'bg-slate-100 text-slate-700 dark:bg-white/10 dark:text-slate-200',
    desc: 'Compte personnel standard : consultation, profil et publication d’annonces ou offres partenaires.',
  },
};

function getRoleBadgeMeta(role: AppRole) {
  if (role === 'extra') {
    return {
      ...ROLE_META.visiteur,
      label: getRoleLabel(role),
    };
  }
  return ROLE_META[role];
}

export interface ProfileManagerViewProps {
  currentRole: AppRole;
  clubs: Club[];
  db: PulseClubDatabase;
  activeClubId?: string;
  onOpenAuthModal: () => void;
  onSwitchRole: (role: AppRole) => void;
  onOpenRoleAssistant?: () => void;
  onNavigateView?: (view: AdminView) => void;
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
  onNavigateView,
  onToast,
}: ProfileManagerViewProps) {
  const disciplineOptions = useDisciplineCatalog();
  const {
    user,
    authReady,
    isAdmin,
    sendPasswordReset,
    updateAuthProfile,
    deleteAuthAccount,
    signOutUser,
  } = useFirebase();

  const currentRoleMeta = getRoleBadgeMeta(currentRole);
  const canOpenDirectories = currentRole === 'admin' || currentRole === 'club';

  // My Personal Cloud Profile
  const [loadingProfile, setLoadingProfile] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [profilePhotoUploading, setProfilePhotoUploading] = useState(false);
  const [profileForm, setProfileForm] = useState<UserCloudProfile>({
    uid: '',
    displayName: '',
    photoURL: '',
    preferredRole: currentRole === 'extra' ? 'visiteur' : currentRole,
    bio: '',
    city: '',
    disciplines: [],
    email: '',
    phone: '',
    emergencyContact: '',
    address: '',
  });
  const [deleteMyModalOpen, setDeleteMyModalOpen] = useState(false);
  const [alsoDeleteAuth, setAlsoDeleteAuth] = useState(false);
  const [deletingMyProfile, setDeletingMyProfile] = useState(false);
  const [seedingAll, setSeedingAll] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const onToastRef = useRef(onToast);
  const photoPickerRef = useRef<HTMLDivElement | null>(null);
  const profileReqIdRef = useRef(0);

  useEffect(() => {
    onToastRef.current = onToast;
  }, [onToast]);

  const buildCleanProfileForm = useCallback(
    (u: typeof user): UserCloudProfile => ({
      uid: u?.uid || '',
      displayName: u?.displayName || '',
      photoURL: u?.photoURL || '',
      preferredRole: currentRole === 'extra' ? 'visiteur' : currentRole,
      bio: '',
      city: '',
      disciplines: [],
      email: u?.email || '',
      phone: '',
      emergencyContact: '',
      address: '',
    }),
    [currentRole]
  );

  const loadProfile = useCallback(async () => {
    if (!authReady || !user) return;
    const reqId = ++profileReqIdRef.current;
    const targetUid = user.uid;
    setLoadingProfile(true);
    setLoadError(null);
    setProfileForm(buildCleanProfileForm(user));
    try {
      const mine = await fetchMyUserProfile(user);
      if (reqId !== profileReqIdRef.current || targetUid !== user.uid) return;
      if (mine) {
        setProfileForm({
          ...mine,
          uid: targetUid,
          preferredRole: mine.preferredRole === 'extra' ? 'visiteur' : mine.preferredRole,
        });
      }
    } catch (err) {
      if (reqId !== profileReqIdRef.current) return;
      const msg = isQuotaExceededError(err)
        ? 'Quota Cloud dépassé pour aujourd’hui.'
        : 'Impossible de charger votre profil Cloud pour le moment.';
      setLoadError(msg);
      onToastRef.current(msg, 'error');
    } finally {
      if (reqId === profileReqIdRef.current) {
        setLoadingProfile(false);
      }
    }
  }, [authReady, user, buildCleanProfileForm]);

  useEffect(() => {
    if (authReady && user) {
      void loadProfile();
    } else {
      profileReqIdRef.current += 1;
      setLoadError(null);
      setProfileForm(buildCleanProfileForm(null));
    }
  }, [authReady, user?.uid, loadProfile, buildCleanProfileForm]);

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
      const preferred =
        !isAdmin && profileForm.preferredRole === 'admin'
          ? ('visiteur' as AppRole)
          : profileForm.preferredRole === 'extra'
          ? ('visiteur' as AppRole)
          : profileForm.preferredRole;
      const safeForm: UserCloudProfile = {
        ...profileForm,
        preferredRole: preferred,
      };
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
      await loadProfile();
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

  const scopedClubsCount =
    currentRole === 'club'
      ? activeClubId
        ? clubs.filter((c) => c.id === activeClubId).length
        : 0
      : clubs.length;
  const scopedCoachesCount =
    currentRole === 'club'
      ? activeClubId
        ? (db.coaches || []).filter((ch) => isCoachInClub(ch, activeClubId)).length
        : 0
      : (db.coaches || []).length;
  const scopedMembersCount =
    currentRole === 'club'
      ? activeClubId
        ? db.members.filter((m) => isMemberInClub(m, activeClubId)).length
        : 0
      : db.members.length;

  const directoryShortcuts: {
    id: AdminView;
    label: string;
    desc: string;
    count: number;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    {
      id: 'clubs',
      label: currentRole === 'club' ? 'Mon Club & Salles' : 'Clubs & Salles',
      desc: 'Fiches officielles des clubs et leurs disciplines multiples.',
      count: scopedClubsCount,
      icon: Building2,
    },
    {
      id: 'coach_hub',
      label: 'Coachs & Stages',
      desc: 'Coachs certifiés, candidatures et rattachements clubs.',
      count: scopedCoachesCount,
      icon: UserPlus,
    },
    {
      id: 'members',
      label: 'Adhérents',
      desc: 'Dossiers membres, abonnements et disciplines pratiquées.',
      count: scopedMembersCount,
      icon: Users,
    },
  ];

  if (!user) {
    return (
      <div className="space-y-6">
        <div className="card-petrol overflow-hidden rounded-3xl">
          <ProfileBanner
            tone="visiteur"
            label="Profils & Statuts"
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
              Mon Profil &amp; Statut
            </h1>
            <p className="mx-auto max-w-xl text-sm text-white/80 leading-relaxed">
              Connectez-vous (E-mail/Mot de passe ou Google Sign-In) pour gérer votre profil personnel synchronisé dans le Cloud. Chaque utilisateur peut également publier des annonces et offres partenaires.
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
          {SELECTABLE_ROLES.map((role) => {
            const meta = getRoleBadgeMeta(role);
            return (
              <div key={role} className="card-porcelain overflow-hidden rounded-2xl flex flex-col">
                <ProfileBanner
                  tone={resolveProfileBannerTone(role)}
                  label={meta.label}
                  visibility="public"
                  visibilityLabel="Espace"
                  size="compact"
                />
                <p className="p-4 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  {meta.desc}
                </p>
              </div>
            );
          })}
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
          label={currentRoleMeta.label}
          affiliation={isAdmin ? 'Administrateur complet' : 'Espace personnel'}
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
                Mon Profil &amp; Paramètres
              </h1>
              <p className="text-xs sm:text-sm text-white/80 truncate">
                {user.email} · {currentRoleMeta.label}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => void loadProfile()}
              disabled={loadingProfile}
              className="min-h-[42px] inline-flex items-center gap-2 rounded-full bg-white/10 px-4 text-xs font-bold text-white hover:bg-white/20 cursor-pointer disabled:opacity-60"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loadingProfile ? 'animate-spin' : ''}`} />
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
            onClick={() => void loadProfile()}
            className="shrink-0 rounded-full bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-700 cursor-pointer"
          >
            Réessayer
          </button>
        </div>
      )}

      {/* My Personal Cloud Profile CRUD */}
      <form
        onSubmit={handleSaveMyProfile}
        className="card-porcelain overflow-hidden rounded-3xl"
      >
        <ProfileBanner
          tone={resolveProfileBannerTone(currentRole)}
          label="Mon profil personnel"
          affiliation={currentRoleMeta.label}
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
                Vos coordonnées privées (e-mail, téléphone, contact d’urgence, adresse) sont strictement isolées et réservées à votre compte.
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
                <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${currentRoleMeta.badgeClass}`}>
                  {currentRoleMeta.label}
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
            <div ref={photoPickerRef} className="md:col-span-2 lg:col-span-3">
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
            <div>
              <span className="field-label">Disciplines (choix multiple)</span>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Un club, un coach ou un adhérent peut sélectionner plusieurs disciplines (jusqu’à 16).
              </p>
            </div>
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

      {/* Unified Linked Profiles Summary (strictly scoped to the current account & role) */}
      {(() => {
        const unifiedScope = resolveUnifiedSessionScope({
          role: currentRole,
          isAdmin,
          userUid: user.uid,
          userEmail: user.email,
          userDisplayName: user.displayName,
          userPhotoUrl: user.photoURL,
          clubs,
          coaches: db.coaches || [],
          members: db.members,
          preferredClubId: activeClubId ?? db.settings.activeClubManagerId,
          preferredCoachId: db.settings.activeCoachId,
          preferredMemberId: db.settings.activeClientMemberId,
        });
        const ownCards =
          currentRole === 'admin' && isAdmin
            ? []
            : unifiedScope.profiles;
        if (ownCards.length === 0) return null;
        return (
          <section className="card-porcelain rounded-3xl p-5 sm:p-6 space-y-4">
            <div>
              <h2 className="font-display text-lg font-bold text-petrol-900 dark:text-white flex items-center gap-2">
                <UserCheck className="h-5 w-5 text-apricot-500" />
                Mes profils liés (Modèle unifié)
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Seules les fiches rattachées à votre compte apparaissent ici, séparées par rôle.
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {ownCards.map((card) => {
                const roleMeta = getRoleBadgeMeta(card.role);
                const statusLabel =
                  card.status === 'valide'
                    ? 'Actif'
                    : card.status === 'en_attente'
                    ? 'En attente'
                    : card.status === 'suspendu'
                    ? 'Suspendu'
                    : card.status === 'pause'
                    ? 'En pause'
                    : 'Refusé';
                return (
                  <div
                    key={`${card.entityType}:${card.id}`}
                    className="flex flex-col gap-2 rounded-2xl border border-petrol-900/10 bg-white p-4 dark:border-white/10 dark:bg-[#1A1E36]"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${roleMeta.badgeClass}`}>
                        {roleMeta.label}
                      </span>
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600 dark:bg-white/10 dark:text-slate-300">
                        {statusLabel}
                      </span>
                    </div>
                    <div>
                      <p className="font-display text-sm font-bold text-petrol-900 dark:text-white truncate">
                        {card.displayName}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                        {card.subtitle}
                        {card.city ? ` · ${card.city}` : ''}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        );
      })()}

      {/* Personal Appearance Studio — Profiles, Clubs, Cards, Widgets, Ads & Animated Backgrounds */}
      <AppearanceSelectorPanel scope="all" />

      {/* Admin-only Cloud Admin Delegation Panel */}
      {isAdmin && <AdminAccessManager onToast={onToast} />}

      {/* Single-source-of-truth Directory Navigation (replaces duplicate role_profiles CRUD) */}
      {canOpenDirectories && (
        <section className="card-porcelain rounded-3xl p-5 sm:p-6 space-y-4">
          <div>
            <h2 className="font-display text-lg font-bold text-petrol-900 dark:text-white flex items-center gap-2">
              <Users className="h-5 w-5 text-apricot-500" />
              Annuaires officiels (Source unique)
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Pour éviter tout doublon entre fiches, gérez chaque profil directement dans sa collection dédiée.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {directoryShortcuts.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigateView?.(item.id)}
                  disabled={!onNavigateView}
                  className="group flex flex-col justify-between gap-3 rounded-2xl border border-petrol-900/10 bg-white p-4 text-left transition-colors hover:border-apricot-500/60 dark:border-white/10 dark:bg-[#1A1E36] cursor-pointer disabled:cursor-default disabled:opacity-75"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-petrol-50 text-petrol-800 dark:bg-white/10 dark:text-apricot-300">
                      <Icon className="h-5 w-5" />
                    </div>
                    <span className="rounded-full bg-petrol-50 px-2.5 py-0.5 text-xs font-bold tabular-nums text-petrol-800 dark:bg-white/10 dark:text-slate-200">
                      {item.count}
                    </span>
                  </div>
                  <div className="space-y-1">
                    <p className="font-display text-sm font-bold text-petrol-900 dark:text-white flex items-center justify-between gap-2">
                      <span>{item.label}</span>
                      {onNavigateView && (
                        <ArrowRight className="h-4 w-4 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-apricot-500" />
                      )}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                      {item.desc}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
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
