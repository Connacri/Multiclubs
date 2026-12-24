import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  CheckCircle2,
  Clock3,
  Compass,
  Dumbbell,
  Edit3,
  Eye,
  HelpCircle,
  LayoutDashboard,
  Mail,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
  UserCheck,
  Users,
  XCircle,
} from 'lucide-react';
import type {
  AppRole,
  Club,
  ClubVerificationDocKind,
  ClubVerificationDocument,
  ClubVerificationDossier,
  ModerationStatus,
  PulseClubDatabase,
  RoleChangeRequest,
} from '../../types/pulseclub';
import { uploadMediaWithFallback } from '../../lib/supabaseStorage';
import { useFirebase } from '../../contexts/FirebaseContext';
import { fetchAccessibleClubs } from '../../lib/firestoreSync';
import { useDisciplineCatalog } from '../../hooks/useDisciplineCatalog';
import { PRIMARY_ADMIN_EMAIL } from '../../utils/governance';
import { formatDateShort } from '../../utils/logic';
import {
  canActorReviewRoleRequest,
  findUserClubRoleRequest,
  findUserRoleRequest,
  isClubDossierComplete,
  REQUIRED_CLUB_DOSSIER_DOCS,
} from '../../utils/roleRequestLogic';
import { ROLE_LABELS as ROLE_NAME } from '../../utils/roleAccess';
import {
  DocumentPreviewModal,
  DocumentThumbnailCard,
  type DocumentPreviewItem,
} from './DocumentPreviewModal';
import { Modal } from './UiPrimitives';
import { MediaImagePicker } from './MediaImagePicker';
import {
  ClubVerificationBadge,
  ModerationStatusPill,
  ValidationHeroBadge,
} from './FreshnessBadge';

export interface RoleRequestPayload {
  requestedRole: AppRole;
  targetType?: 'admin' | 'club' | 'coach';
  targetId?: string;
  targetName?: string;
  clubId?: string;
  clubName?: string;
  city?: string;
  discipline?: string;
  message?: string;
  verificationDossier?: ClubVerificationDossier;
  logoUrl?: string;
  imageUrl?: string;
  applicantName?: string;
  email?: string;
  phone?: string;
}

export interface RoleAssistantModalProps {
  open: boolean;
  onClose: () => void;
  currentRole: AppRole;
  db: PulseClubDatabase;
  isAdmin: boolean;
  isPrimaryAdmin: boolean;
  userId?: string;
  userName?: string | null;
  userEmail?: string | null;
  onActivateRoleImmediately: (role: AppRole) => void;
  onSubmitRoleRequest: (payload: RoleRequestPayload) => void;
  onReviewRoleRequest: (
    requestId: string,
    status: ModerationStatus,
    reason?: string
  ) => void;
  onOpenAds?: () => void;
  onOpenMembershipRequest?: () => void;
}

interface RoleCardInfo {
  role: Exclude<AppRole, 'admin'>;
  title: string;
  subtitle: string;
  badge: string;
  badgeCls: string;
  icon: React.ComponentType<{ className?: string }>;
  approvalSummary: string;
  screens: string[];
  instant: boolean;
}

const ROLE_CARDS: RoleCardInfo[] = [
  {
    role: 'visiteur',
    title: 'Visiteur',
    subtitle: 'Compte personnel standard : consulter son espace, gérer son profil et annoncer après paiement',
    badge: 'Accès immédiat',
    badgeCls: 'bg-slate-100 text-slate-700 dark:bg-white/10 dark:text-slate-200',
    icon: Eye,
    approvalSummary: 'Aucune validation nécessaire. Tout utilisateur connecté peut aussi souscrire une offre publicitaire (validée par l’admin).',
    screens: ['Planning public', 'Tournois', 'Catalogue', 'Publicités', 'Votes & Feedbacks', 'Tutoriel & À propos'],
    instant: true,
  },
  {
    role: 'client',
    title: 'Adhérent',
    subtitle: 'Rejoindre un club ou un coach, participer aux séances et suivre ses activités',
    badge: 'Acceptation Club / Coach',
    badgeCls: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200',
    icon: Users,
    approvalSummary:
      'Vous choisissez le club ou le coach que vous souhaitez rejoindre. Votre statut Adhérent est activé après son acceptation.',
    screens: ['Carte QR & Pass', 'Réservations', 'Entraînement & Défis', 'Groupes', 'Tournois', 'Fidélité', 'Publicités'],
    instant: false,
  },
  {
    role: 'coach',
    title: 'Coach',
    subtitle: 'Intégrer un club existant ou exercer en Coach Indépendant (sans club / freelance)',
    badge: 'Club ou Indépendant',
    badgeCls: 'bg-indigo-100 text-indigo-800 dark:bg-indigo-500/20 dark:text-indigo-200',
    icon: Dumbbell,
    approvalSummary:
      'Choisissez d’intégrer un club existant (validé par ce club) ou de démarrer en Coach Indépendant sans club (validé par l’admin). Vous pourrez toujours rejoindre un club plus tard dès sa création ou rester indépendant.',
    screens: ['Mes horaires', 'Carnet entraînement', 'Présences & Perf.', 'Stages & Recrutement', 'Publicités'],
    instant: false,
  },
  {
    role: 'club',
    title: 'Club',
    subtitle: 'Gérer votre établissement, vos adhérents, coachs et caisse',
    badge: 'Validation Admin',
    badgeCls: 'bg-petrol-100 text-petrol-900 dark:bg-petrol-700/40 dark:text-apricot-300',
    icon: Building2,
    approvalSummary:
      `Toute ouverture ou prise en main d’un espace Club est vérifiée puis validée par l’administrateur principal (${PRIMARY_ADMIN_EMAIL}).`,
    screens: ['Horaires du club', 'Adhérents & Inscriptions', 'Kiosque QR', 'Caisse & Z', 'Recrutement coachs', 'Ads'],
    instant: false,
  },
];

export function RoleAssistantModal({
  open,
  onClose,
  currentRole,
  db,
  isAdmin,
  isPrimaryAdmin,
  userId,
  userName,
  userEmail,
  onActivateRoleImmediately,
  onSubmitRoleRequest,
  onReviewRoleRequest,
  onOpenAds,
  onOpenMembershipRequest,
}: RoleAssistantModalProps) {
  const {
    user,
    authReady,
    resendVerificationEmail,
    refreshAuthUser,
    signingIn,
  } = useFirebase();
  const [verifyFeedback, setVerifyFeedback] = useState<string>('');
  const disciplineOptions = useDisciplineCatalog();
  const [selectedRole, setSelectedRole] = useState<Exclude<AppRole, 'admin'> | null>(null);
  const [targetType, setTargetType] = useState<'admin' | 'club' | 'coach'>('club');
  const [targetId, setTargetId] = useState<string>('');
  const [discipline, setDiscipline] = useState<string>('');
  const [clubName, setClubName] = useState('');
  const [clubCity, setClubCity] = useState('');
  const [clubLogoUrl, setClubLogoUrl] = useState('');
  const [clubCoverUrl, setClubCoverUrl] = useState('');
  const [clubMediaUploading, setClubMediaUploading] = useState(false);
  const [dossierOpen, setDossierOpen] = useState(false);
  const [dossierRegNumber, setDossierRegNumber] = useState('');
  const [dossierTaxId, setDossierTaxId] = useState('');
  const [dossierAddress, setDossierAddress] = useState('');
  const [dossierPhone, setDossierPhone] = useState('');
  const [dossierDocs, setDossierDocs] = useState<ClubVerificationDocument[]>([]);
  const [dossierUploadingKind, setDossierUploadingKind] = useState<ClubVerificationDocKind | null>(null);
  const [dossierUploadError, setDossierUploadError] = useState('');
  const [message, setMessage] = useState('');
  const [applicantName, setApplicantName] = useState(userName || '');
  const [email, setEmail] = useState(userEmail || '');
  const [phone, setPhone] = useState('');
  const [cloudClubs, setCloudClubs] = useState<Club[]>([]);
  const [docViewer, setDocViewer] = useState<{ items: DocumentPreviewItem[]; index: number } | null>(null);

  useEffect(() => {
    if (!open || !authReady || !user) return;
    let active = true;
    void fetchAccessibleClubs(user, isAdmin, 50)
      .then((list) => {
        if (active && list.length > 0) setCloudClubs(list);
      })
      .catch(() => {
        // Keep local db.clubs if offline or quota exceeded.
      });
    return () => {
      active = false;
    };
  }, [open, authReady, user, isAdmin]);

  const createdDisciplines = disciplineOptions;

  const activeClubId = db.settings.activeClubManagerId;
  const activeCoachId = db.settings.activeCoachId;
  const allClubs = useMemo(() => {
    const byId = new Map<string, Club>();
    db.clubs.forEach((c) => byId.set(c.id, c));
    cloudClubs.forEach((c) => {
      if (!byId.has(c.id)) byId.set(c.id, c);
    });
    return Array.from(byId.values());
  }, [db.clubs, cloudClubs]);
  const joinableClubs = useMemo(
    () =>
      allClubs.filter(
        (c) => c.moderationStatus !== 'refusee' && c.moderationStatus !== 'revoque'
      ),
    [allClubs]
  );

  const allRoleRequests: RoleChangeRequest[] = db.roleRequests || [];
  const allClubRoleRequests = db.clubRoleRequests || [];

  const existingRequest = useMemo(() => {
    if (!userId && !userEmail) return undefined;
    // Admin accounts validate requests; never show a personal pending role-change banner in admin mode.
    if (currentRole === 'admin' && isAdmin) return undefined;
    const direct = findUserRoleRequest(allRoleRequests, { userId, email: userEmail });
    if (direct && direct.requestedRole !== 'visiteur' && direct.requestedRole !== 'admin') {
      // Only show the request inside the profile/role context where it belongs
      const matchesRoleContext =
        direct.currentRole === currentRole ||
        (direct.status !== 'en_attente' && direct.requestedRole === currentRole);
      if (matchesRoleContext) return direct;
    }
    const clubReq = findUserClubRoleRequest(allClubRoleRequests, { userId, email: userEmail });
    if (!clubReq) return undefined;
    // A club role request belongs to non-club applicants (typically visiteur/client/extra/coach) or when viewing club validation status
    if (clubReq.status !== 'en_attente' && currentRole === 'club') return undefined;
    return {
      id: clubReq.id,
      userId: clubReq.userId,
      applicantName: clubReq.applicantName,
      email: clubReq.email,
      phone: clubReq.phone,
      currentRole,
      requestedRole: 'club' as AppRole,
      targetType: 'admin' as const,
      targetName: `Administration (${PRIMARY_ADMIN_EMAIL})`,
      message: clubReq.message || clubReq.clubName,
      status: clubReq.status,
      requestedAt: clubReq.requestedAt,
      reviewedAt: clubReq.reviewedAt,
      reviewedBy: clubReq.reviewedBy,
      moderationReason: clubReq.moderationReason,
    };
  }, [allRoleRequests, allClubRoleRequests, userId, userEmail, currentRole, isAdmin]);

  const myRequests = useMemo(() => {
    if (existingRequest) return [existingRequest];
    return [];
  }, [existingRequest]);

  const incomingRequests = useMemo(() => {
    const approvable = allRoleRequests.filter(
      (r) => r.status === 'en_attente' && r.requestedRole !== 'visiteur' && r.requestedRole !== 'admin'
    );
    if (currentRole === 'admin' && isAdmin) {
      return isPrimaryAdmin
        ? approvable
        : approvable.filter((r) => r.requestedRole !== 'club');
    }
    if (currentRole === 'club') {
      if (!activeClubId) return [];
      return approvable.filter(
        (r) =>
          (r.requestedRole === 'coach' || r.requestedRole === 'client') &&
          r.targetType === 'club' &&
          r.targetId === activeClubId
      );
    }
    if (currentRole === 'coach') {
      if (!activeCoachId) return [];
      return approvable.filter(
        (r) =>
          r.requestedRole === 'client' &&
          r.targetType === 'coach' &&
          r.targetId === activeCoachId
      );
    }
    return [];
  }, [allRoleRequests, isAdmin, isPrimaryAdmin, currentRole, activeClubId, activeCoachId]);

  const activeCard = ROLE_CARDS.find((c) => c.role === selectedRole) || null;

  const resetForm = () => {
    setSelectedRole(null);
    setTargetId('');
    setDiscipline('');
    setClubName('');
    setClubCity('');
    setClubLogoUrl('');
    setClubCoverUrl('');
    setDossierOpen(false);
    setDossierRegNumber('');
    setDossierTaxId('');
    setDossierAddress('');
    setDossierPhone('');
    setDossierDocs([]);
    setDossierUploadingKind(null);
    setDossierUploadError('');
    setMessage('');
  };

  const handleOpenRole = (role: Exclude<AppRole, 'admin'>) => {
    setSelectedRole(role);
    const sameExisting = existingRequest && existingRequest.requestedRole === role ? existingRequest : null;
    const existingClubReq = findUserClubRoleRequest(allClubRoleRequests, { userId, email: userEmail });
    setApplicantName(existingRequest?.applicantName || userName || '');
    setEmail(existingRequest?.email || userEmail || '');
    setPhone(existingRequest?.phone || '');
    setDiscipline(sameExisting?.discipline || '');
    setMessage(sameExisting?.message || '');
    if (role === 'client') {
      setTargetType(sameExisting?.targetType === 'coach' ? 'coach' : 'club');
      setTargetId(sameExisting?.targetId || allClubs[0]?.id || '');
      setClubName('');
      setClubCity('');
      setDossierOpen(false);
    } else if (role === 'coach') {
      const preferIndependent =
        sameExisting?.targetType === 'admin' || (!sameExisting && joinableClubs.length === 0);
      setTargetType(preferIndependent ? 'admin' : 'club');
      setTargetId(preferIndependent ? '' : sameExisting?.targetId || joinableClubs[0]?.id || '');
      setClubName('');
      setClubCity('');
      setDossierOpen(false);
    } else if (role === 'club') {
      const d = existingClubReq?.verificationDossier;
      setTargetType('admin');
      setTargetId(existingClubReq?.clubId || sameExisting?.targetId || '');
      setClubName(existingClubReq?.clubName || '');
      setClubCity(existingClubReq?.city || '');
      setClubLogoUrl(existingClubReq?.logoUrl || '');
      setClubCoverUrl(existingClubReq?.imageUrl || '');
      setDossierRegNumber(d?.registrationNumber || '');
      setDossierTaxId(d?.taxId || '');
      setDossierAddress(d?.address || '');
      setDossierPhone(d?.phone || '');
      setDossierDocs(d?.documents || []);
      setDossierOpen(Boolean(d && (d.registrationNumber || d.documents.length > 0)));
      setDossierUploadError('');
    }
  };

  const compressImageDataUrl = (file: File, maxDim = 1100, quality = 0.72): Promise<string | null> => {
    if (!file.type.startsWith('image/')) return Promise.resolve(null);
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = () => {
        const img = new Image();
        img.onload = () => {
          const scale = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
          const w = Math.max(1, Math.round((img.width || 1) * scale));
          const h = Math.max(1, Math.round((img.height || 1) * scale));
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          if (!ctx) return resolve(null);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, w, h);
          ctx.drawImage(img, 0, 0, w, h);
          const out = canvas.toDataURL('image/jpeg', quality);
          resolve(out.length <= 215_000 ? out : canvas.toDataURL('image/jpeg', 0.52));
        };
        img.onerror = () => resolve(null);
        img.src = String(reader.result || '');
      };
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(file);
    });
  };

  const handlePickDossierDoc = (
    kind: ClubVerificationDocKind,
    label: string,
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setDossierUploadError('');
    setDossierUploadingKind(kind);
    void uploadMediaWithFallback(file, 'verification', {
      ownerId: userId || email || 'applicant',
      allowPdf: true,
    })
      .then(async (res) => {
        let finalUrl = res.url || undefined;
        // Ensure image previews stay small enough for reliable Firestore sync when Supabase isn't configured.
        if (
          res.storage === 'local_fallback' &&
          file.type.startsWith('image/') &&
          (!finalUrl || finalUrl.length > 200_000)
        ) {
          const compressed = await compressImageDataUrl(file);
          if (compressed && compressed.length <= 215_000) {
            finalUrl = compressed;
          }
        }
        const nextDoc: ClubVerificationDocument = {
          kind,
          label,
          fileName: file.name,
          fileSizeKb: Math.max(1, Math.round(file.size / 1024)),
          mimeType: file.type || 'application/octet-stream',
          url: finalUrl,
          storagePath: res.path,
          uploadedAt: new Date().toISOString(),
        };
        setDossierDocs((prev) => [...prev.filter((item) => item.kind !== kind), nextDoc]);
      })
      .catch((err) => {
        setDossierUploadError(
          err instanceof Error ? err.message : 'Échec de l’envoi du justificatif.'
        );
      })
      .finally(() => {
        setDossierUploadingKind(null);
      });
  };

  const handleRemoveDossierDoc = (kind: ClubVerificationDocKind) => {
    setDossierDocs((prev) => prev.filter((item) => item.kind !== kind));
  };

  const draftDossier: ClubVerificationDossier | undefined = useMemo(() => {
    const hasAnyField = Boolean(
      dossierRegNumber.trim() ||
        dossierTaxId.trim() ||
        dossierAddress.trim() ||
        dossierPhone.trim() ||
        dossierDocs.length > 0
    );
    if (!hasAnyField) return undefined;
    const base: ClubVerificationDossier = {
      registrationNumber: dossierRegNumber.trim() || undefined,
      taxId: dossierTaxId.trim() || undefined,
      managerFullName: applicantName.trim() || userName || undefined,
      address: dossierAddress.trim() || undefined,
      phone: dossierPhone.trim() || phone.trim() || undefined,
      documents: dossierDocs,
      isComplete: false,
      submittedAt: new Date().toISOString(),
    };
    return { ...base, isComplete: isClubDossierComplete(base) };
  }, [dossierRegNumber, dossierTaxId, dossierAddress, dossierPhone, dossierDocs, applicantName, userName, phone]);

  const handleConfirm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRole) return;

    if (selectedRole === 'visiteur') {
      onActivateRoleImmediately('visiteur');
      resetForm();
      onClose();
      return;
    }

    // Verified admin can inspect directly without blocking on request form
    if (isAdmin && !message.trim()) {
      onActivateRoleImmediately(selectedRole);
      resetForm();
      onClose();
      return;
    }

    let resolvedTargetName: string | undefined;
    let resolvedTargetId: string | undefined;
    let resolvedTargetType: 'admin' | 'club' | 'coach' = targetType;
    let resolvedClubId: string | undefined;
    let resolvedClubName: string | undefined;

    if (selectedRole === 'club') {
      resolvedTargetType = 'admin';
      resolvedTargetName = `Administration (${PRIMARY_ADMIN_EMAIL})`;
      const selectedExistingClub = targetId
        ? allClubs.find((c) => c.id === targetId)
        : undefined;
      resolvedClubId = selectedExistingClub?.id;
      resolvedClubName =
        selectedExistingClub?.name || clubName.trim() || message.trim().slice(0, 60) || 'Nouveau Club';
    } else if (selectedRole === 'coach' && targetType === 'admin') {
      resolvedTargetType = 'admin';
      resolvedTargetName = `Coach Indépendant · Validation Admin`;
    } else if (targetType === 'club') {
      const pool = selectedRole === 'coach' ? joinableClubs : allClubs;
      const club = pool.find((c) => c.id === targetId) || pool[0];
      if (selectedRole === 'coach' && !club) {
        resolvedTargetType = 'admin';
        resolvedTargetName = `Coach Indépendant · Validation Admin`;
      } else {
        resolvedTargetId = club?.id || targetId || undefined;
        resolvedTargetName = club?.name || 'Club du réseau';
        resolvedClubId = club?.id || targetId || undefined;
        resolvedClubName = club?.name || undefined;
      }
    } else if (targetType === 'coach') {
      const coach = (db.coaches || []).find((c) => c.id === targetId) || db.coaches?.[0];
      resolvedTargetId = coach?.id || targetId || undefined;
      resolvedTargetName = coach?.name || 'Coach PulseClub';
    } else {
      resolvedTargetName = `Administration (${PRIMARY_ADMIN_EMAIL})`;
    }

    const selectedExistingClub =
      selectedRole === 'club' && targetId
        ? allClubs.find((c) => c.id === targetId)
        : undefined;
    const resolvedClubCity =
      selectedRole === 'club'
        ? selectedExistingClub?.city || clubCity.trim() || undefined
        : undefined;

    onSubmitRoleRequest({
      requestedRole: selectedRole,
      targetType: resolvedTargetType,
      targetId: resolvedTargetType === 'admin' ? undefined : resolvedTargetId,
      targetName: resolvedTargetName,
      clubId: resolvedClubId,
      clubName: resolvedClubName,
      city: resolvedClubCity,
      discipline: discipline || undefined,
      message: message.trim() || undefined,
      verificationDossier: selectedRole === 'club' ? draftDossier : undefined,
      logoUrl: selectedRole === 'club' && !targetId ? clubLogoUrl || undefined : undefined,
      imageUrl: selectedRole === 'club' && !targetId ? clubCoverUrl || undefined : undefined,
      applicantName: applicantName.trim() || userName || 'Utilisateur PulseClub',
      email: email.trim() || userEmail || '',
      phone: phone.trim() || undefined,
    });
    resetForm();
  };

  return (
    <>
    <Modal
      open={open}
      onClose={() => {
        resetForm();
        onClose();
      }}
      title="Assistant de statut & changement de rôle"
      subtitle={`Votre statut actuel : ${ROLE_NAME[currentRole]} · Choisissez votre besoin pour être guidé étape par étape.`}
      maxWidth="max-w-3xl"
    >
      <div className="space-y-5">
        {/* Quick Founder / Admin bar (strictly hidden from non-admins) */}
        {(isAdmin || isPrimaryAdmin) && (
          <div className="rounded-2xl border border-amber-300 bg-amber-50/90 p-3 space-y-2.5 dark:border-amber-500/40 dark:bg-amber-950/35">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-bold text-amber-950 dark:text-amber-200">
                <ShieldCheck className="h-4 w-4 shrink-0" />
                <span>
                  {isPrimaryAdmin
                    ? 'Mode Fondateur : bascule instantanée sans validation'
                    : 'Mode Admin vérifié : aperçu direct disponible'}
                </span>
              </div>
              {isPrimaryAdmin && (
                <span className="rounded-full bg-white/80 px-2.5 py-0.5 text-[11px] font-semibold text-amber-900 dark:bg-white/10 dark:text-amber-100">
                  Fondateur
                </span>
              )}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {(isPrimaryAdmin
                ? (
                    [
                      { role: 'admin', label: 'Admin' },
                      { role: 'club', label: 'Club' },
                      { role: 'coach', label: 'Coach' },
                      { role: 'client', label: 'Adhérent' },
                      { role: 'visiteur', label: 'Visiteur' },
                    ] as const
                  )
                : currentRole !== 'admin'
                ? ([{ role: 'admin', label: 'Tableau de bord Admin' }] as const)
                : ([] as const)
              ).map((entry) => {
                const isCurrent = currentRole === entry.role;
                return (
                  <button
                    key={entry.role}
                    type="button"
                    onClick={() => {
                      onActivateRoleImmediately(entry.role);
                      resetForm();
                      onClose();
                    }}
                    className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-[11px] font-bold transition-colors cursor-pointer ${
                      isCurrent
                        ? 'bg-petrol-950 text-apricot-300 ring-1 ring-apricot-400/60'
                        : 'bg-white text-petrol-900 border border-amber-300/80 hover:bg-petrol-800 hover:text-white dark:bg-white/10 dark:text-amber-100 dark:border-amber-400/30'
                    }`}
                  >
                    {entry.role === 'admin' && <LayoutDashboard className="h-3 w-3 shrink-0" />}
                    <span>{entry.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Step 1: Guided Role Cards */}
        {!activeCard ? (
          <>
            <div className="rounded-2xl bg-petrol-50/80 border border-petrol-200/70 p-3.5 flex items-start gap-2.5 text-xs text-petrol-900 dark:bg-white/5 dark:border-white/10 dark:text-slate-200">
              <HelpCircle className="h-4 w-4 text-apricot-600 shrink-0 mt-0.5" />
              <p className="leading-relaxed">
                <strong>Comment ça fonctionne ?</strong> Cliquez sur le rôle qui correspond à votre objectif.
                Le statut <strong>Visiteur</strong> est actif immédiatement, et tout utilisateur connecté peut
                souscrire une offre publicitaire depuis la section <strong>Publicités</strong> (soumise à paiement
                et validation admin). Pour devenir <strong>Adhérent</strong>, <strong>Coach</strong> ou{' '}
                <strong>Club</strong>, chaque utilisateur dispose d’<strong>une seule demande modifiable à tout moment</strong>,
                soumise à validation des responsables concernés.
              </p>
            </div>

            {existingRequest && existingRequest.requestedRole !== 'admin' && (() => {
              const linkedClubReq =
                existingRequest.requestedRole === 'club'
                  ? allClubRoleRequests.find((cr) =>
                      (existingRequest.userId && cr.userId === existingRequest.userId) ||
                      (cr.email &&
                        existingRequest.email &&
                        cr.email.trim().toLowerCase() === existingRequest.email.trim().toLowerCase())
                    )
                  : undefined;
              const isVerifiedClub =
                existingRequest.status === 'valide' &&
                existingRequest.requestedRole === 'club' &&
                Boolean(linkedClubReq && isClubDossierComplete(linkedClubReq.verificationDossier));
              const isApproved = existingRequest.status === 'valide';
              return (
                <div className="space-y-2.5">
                  {isApproved && (
                    <ValidationHeroBadge
                      variant={isVerifiedClub ? 'verified' : 'accepted'}
                      title={
                        isVerifiedClub
                          ? 'Dossier validé & vérifié'
                          : existingRequest.requestedRole === 'club'
                          ? 'Dossier Club validé & accepté'
                          : `Demande ${ROLE_NAME[existingRequest.requestedRole]} acceptée`
                      }
                      subtitle={
                        isVerifiedClub
                          ? `Votre club « ${linkedClubReq?.clubName || ''} » est officiellement publié avec le badge Vérifié.`
                          : existingRequest.requestedRole === 'club'
                          ? `Votre club « ${linkedClubReq?.clubName || ''} » a été accepté et publié par ${PRIMARY_ADMIN_EMAIL}.`
                          : `Votre nouveau rôle ${ROLE_NAME[existingRequest.requestedRole]} est actif.`
                      }
                    />
                  )}
                  <div className="rounded-2xl border border-petrol-300 bg-petrol-50/90 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 dark:border-apricot-500/35 dark:bg-petrol-950/60">
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-display text-xs font-extrabold text-petrol-950 dark:text-white">
                          Ma demande unique · {ROLE_NAME[existingRequest.requestedRole]}
                        </span>
                        <ModerationStatusPill status={existingRequest.status} size={isApproved ? 'lg' : 'sm'} />
                        {isVerifiedClub && <ClubVerificationBadge isVerified size="lg" />}
                      </div>
                      <p className="text-[11px] leading-relaxed text-petrol-800 dark:text-slate-300">
                        Une seule demande par utilisateur — vous pouvez la modifier à tout moment
                        (toute modification repasse en attente de validation des concernés).
                        {existingRequest.targetName ? ` Validateur : ${existingRequest.targetName}.` : ''}
                      </p>
                      {existingRequest.requestedRole === 'club' && user && !user.emailVerified && (
                        <div className="mt-2 rounded-xl border border-amber-300 bg-amber-50 p-2.5 text-[11px] text-amber-950 space-y-2 dark:border-amber-500/40 dark:bg-amber-950/40 dark:text-amber-100">
                          <p className="font-semibold leading-snug">
                            Demande enregistrée localement uniquement : votre adresse e-mail n’est pas encore vérifiée.
                            Cliquez sur le lien reçu par e-mail pour qu’elle soit transmise à {PRIMARY_ADMIN_EMAIL}.
                          </p>
                          <div className="flex flex-wrap gap-1.5">
                            <button
                              type="button"
                              disabled={signingIn}
                              onClick={async () => {
                                setVerifyFeedback('');
                                const ok = await resendVerificationEmail();
                                setVerifyFeedback(
                                  ok
                                    ? 'Nouvel e-mail de vérification envoyé. Pensez à vérifier vos spams.'
                                    : 'Impossible d’envoyer l’e-mail pour le moment.'
                                );
                              }}
                              className="inline-flex items-center gap-1 rounded-full bg-amber-600 px-3 py-1 font-bold text-white hover:bg-amber-700 disabled:opacity-60 cursor-pointer"
                            >
                              <Mail className="h-3 w-3" />
                              Renvoyer le lien
                            </button>
                            <button
                              type="button"
                              disabled={signingIn}
                              onClick={async () => {
                                setVerifyFeedback('');
                                const fresh = await refreshAuthUser('visiteur');
                                setVerifyFeedback(
                                  fresh?.emailVerified
                                    ? `E-mail vérifié ! Votre demande est en cours de transmission vers ${PRIMARY_ADMIN_EMAIL}.`
                                    : 'E-mail non encore vérifié. Ouvrez le lien de confirmation dans votre boîte mail.'
                                );
                              }}
                              className="inline-flex items-center gap-1 rounded-full border border-amber-300 bg-white px-3 py-1 font-bold text-amber-900 hover:bg-amber-100 disabled:opacity-60 cursor-pointer dark:bg-transparent dark:text-amber-100"
                            >
                              <RefreshCw className="h-3 w-3" />
                              J’ai vérifié, actualiser
                            </button>
                          </div>
                          {verifyFeedback && <p className="font-medium">{verifyFeedback}</p>}
                        </div>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        handleOpenRole(existingRequest.requestedRole as Exclude<AppRole, 'admin'>)
                      }
                      className="shrink-0 self-start sm:self-center inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-petrol-900 px-4 text-xs font-bold text-white hover:bg-petrol-800 dark:bg-apricot-500 dark:text-petrol-950 dark:hover:bg-apricot-400 cursor-pointer"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                      <span>Modifier ma demande</span>
                    </button>
                  </div>
                </div>
              );
            })()}

            {onOpenMembershipRequest && (
              <div className="rounded-2xl border border-apricot-300 bg-apricot-50/70 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 dark:border-apricot-500/35 dark:bg-apricot-500/12">
                <div className="text-xs text-petrol-950 dark:text-slate-100">
                  <p className="font-bold">Rejoindre un créneau ou choisir un coach personnel</p>
                  <p className="text-petrol-800/80 dark:text-slate-300">
                    Utilisez le parcours unifié (créneau en club, coach direct, ou coach attribué par le club).
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenMembershipRequest();
                  }}
                  className="btn-amber shrink-0 self-start sm:self-auto inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-apricot-500 px-4 text-xs font-bold text-petrol-950 hover:bg-apricot-400 cursor-pointer"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>Ouvrir la demande guidée</span>
                </button>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {ROLE_CARDS.map((card) => {
                const Icon = card.icon;
                const isCurrent = currentRole === card.role;
                const hasPending =
                  card.role !== 'visiteur' &&
                  myRequests.some(
                    (r) => r.requestedRole === card.role && r.status === 'en_attente'
                  );
                return (
                  <button
                    key={card.role}
                    type="button"
                    onClick={() => handleOpenRole(card.role)}
                    className={`group text-left rounded-2xl border p-4 transition-all cursor-pointer flex flex-col gap-2.5 ${
                      isCurrent
                        ? 'border-apricot-500 bg-apricot-50/60 dark:bg-apricot-500/10'
                        : 'border-petrol-900/10 bg-white hover:border-petrol-400 hover:shadow-sm dark:border-white/10 dark:bg-white/5 dark:hover:border-apricot-400/60'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-petrol-800 text-apricot-400">
                          <Icon className="h-5 w-5" />
                        </div>
                        <div>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="font-display text-sm font-extrabold text-petrol-950 dark:text-white">
                              {card.title}
                            </span>
                            {isCurrent && (
                              <span className="rounded-full bg-petrol-800 px-2 py-0.5 text-[10px] font-bold text-white">
                                Actuel
                              </span>
                            )}
                            {hasPending && (
                              <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-900">
                                En attente
                              </span>
                            )}
                          </div>
                          <span className={`mt-1 inline-block rounded-full px-2 py-0.5 text-[10px] font-bold ${card.badgeCls}`}>
                            {card.badge}
                          </span>
                        </div>
                      </div>
                      <ArrowRight className="h-4 w-4 text-petrol-400 group-hover:translate-x-0.5 transition-transform shrink-0 mt-1" />
                    </div>

                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                      {card.subtitle}
                    </p>

                    <div className="flex flex-wrap gap-1 pt-1">
                      {card.screens.slice(0, 4).map((sc) => (
                        <span
                          key={sc}
                          className="rounded-lg bg-petrol-50 px-2 py-0.5 text-[10px] font-semibold text-petrol-700 dark:bg-white/10 dark:text-slate-300"
                        >
                          {sc}
                        </span>
                      ))}
                      {card.screens.length > 4 && (
                        <span className="rounded-lg bg-petrol-50 px-2 py-0.5 text-[10px] font-semibold text-petrol-500 dark:bg-white/5 dark:text-slate-400">
                          +{card.screens.length - 4}
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* My Single Editable Request Status */}
            {myRequests.length > 0 && (
              <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-2.5 dark:border-white/10 dark:bg-white/5">
                <h3 className="font-display text-sm font-bold text-petrol-950 dark:text-white flex items-center gap-2">
                  <Compass className="h-4 w-4 text-apricot-600" />
                  <span>Ma demande unique de changement de profil</span>
                </h3>
                <div className="space-y-2">
                  {myRequests.map((req) => {
                    const linkedCr =
                      req.requestedRole === 'club'
                        ? allClubRoleRequests.find((cr) =>
                            (req.userId && cr.userId === req.userId) ||
                            (cr.email && req.email && cr.email.trim().toLowerCase() === req.email.trim().toLowerCase())
                          )
                        : undefined;
                    const verified =
                      req.status === 'valide' &&
                      req.requestedRole === 'club' &&
                      Boolean(linkedCr && isClubDossierComplete(linkedCr.verificationDossier));
                    return (
                    <div
                      key={req.id}
                      className={`flex flex-wrap items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-xs border ${
                        req.status === 'valide'
                          ? 'bg-emerald-50/70 border-emerald-300 dark:bg-emerald-950/30 dark:border-emerald-500/40'
                          : 'bg-white border-slate-100 dark:bg-petrol-950/50 dark:border-white/10'
                      }`}
                    >
                      <div className="min-w-0 space-y-0.5">
                        <p className="font-bold text-petrol-900 dark:text-white">
                          Demande : {ROLE_NAME[req.requestedRole]}
                          {req.targetName ? ` → ${req.targetName}` : ''}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          Mise à jour le {formatDateShort(req.requestedAt)}
                          {req.discipline ? ` · ${req.discipline}` : ''}
                        </p>
                        {req.moderationReason && (
                          <p className="text-[11px] text-rose-700 dark:text-rose-300 mt-0.5">
                            Motif : {req.moderationReason}
                          </p>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <ModerationStatusPill status={req.status} size={req.status === 'valide' ? 'lg' : 'sm'} />
                        {verified && <ClubVerificationBadge isVerified size="lg" />}
                        {req.requestedRole !== 'admin' && (
                          <button
                            type="button"
                            onClick={() =>
                              handleOpenRole(req.requestedRole as Exclude<AppRole, 'admin'>)
                            }
                            className="inline-flex min-h-[34px] items-center gap-1 rounded-full border border-petrol-200 px-3 text-[11px] font-bold text-petrol-900 hover:border-apricot-500 dark:border-white/15 dark:text-slate-100 cursor-pointer"
                          >
                            <Edit3 className="h-3 w-3" />
                            <span>Modifier</span>
                          </button>
                        )}
                      </div>
                    </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Incoming Approvals Queue for Admin / Club / Coach */}
            {incomingRequests.length > 0 && (
              <div className="rounded-2xl border border-amber-300/80 bg-amber-50/70 p-4 space-y-2.5 dark:border-amber-500/30 dark:bg-amber-950/25">
                <h3 className="font-display text-sm font-bold text-petrol-950 dark:text-white flex items-center gap-2">
                  <UserCheck className="h-4 w-4 text-apricot-600" />
                  <span>Demandes à valider ({incomingRequests.length})</span>
                </h3>
                <div className="space-y-2">
                  {incomingRequests.map((req) => (
                    <div
                      key={req.id}
                      className="rounded-xl bg-white p-3 border border-amber-200/70 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 dark:bg-petrol-950/60 dark:border-white/10"
                    >
                      <div className="min-w-0 space-y-0.5">
                        <p className="text-xs font-bold text-petrol-950 dark:text-white">
                          {req.applicantName} souhaite devenir {ROLE_NAME[req.requestedRole]}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          {req.email}
                          {req.targetName ? ` · Cible : ${req.targetName}` : ''}
                          {req.discipline ? ` · ${req.discipline}` : ''}
                        </p>
                        {req.message && (
                          <p className="text-[11px] text-slate-600 dark:text-slate-300 italic">
                            « {req.message} »
                          </p>
                        )}
                        {req.requestedRole === 'club' && (() => {
                          const linkedClubReq = allClubRoleRequests.find(
                            (cr) =>
                              (req.userId && cr.userId === req.userId) ||
                              (cr.email && req.email && cr.email.trim().toLowerCase() === req.email.trim().toLowerCase())
                          );
                          if (!linkedClubReq) return null;
                          const previewItems: DocumentPreviewItem[] = [
                            ...(linkedClubReq.verificationDossier?.documents || []).map((doc) => ({
                              label: doc.label,
                              fileName: doc.fileName,
                              url: doc.url,
                              mimeType: doc.mimeType,
                              fileSizeKb: doc.fileSizeKb,
                              uploadedAt: doc.uploadedAt,
                              kind: doc.kind,
                            })),
                            ...(linkedClubReq.logoUrl
                              ? [
                                  {
                                    label: 'Logo du club',
                                    fileName: `${linkedClubReq.clubName}-logo.png`,
                                    url: linkedClubReq.logoUrl,
                                    mimeType: 'image/png',
                                    uploadedAt: linkedClubReq.requestedAt,
                                  },
                                ]
                              : []),
                            ...(linkedClubReq.imageUrl
                              ? [
                                  {
                                    label: 'Photo de couverture',
                                    fileName: `${linkedClubReq.clubName}-cover.jpg`,
                                    url: linkedClubReq.imageUrl,
                                    mimeType: 'image/jpeg',
                                    uploadedAt: linkedClubReq.requestedAt,
                                  },
                                ]
                              : []),
                          ];
                          if (previewItems.length === 0) return null;
                          return (
                            <div className="flex flex-wrap gap-1.5 pt-1.5">
                              {previewItems.map((item, idx) => (
                                <DocumentThumbnailCard
                                  key={`${req.id}-${item.kind || item.label}-${idx}`}
                                  doc={item}
                                  compact
                                  onInspect={() => setDocViewer({ items: previewItems, index: idx })}
                                />
                              ))}
                            </div>
                          );
                        })()}
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                        {(() => {
                          const canApprove = canActorReviewRoleRequest(
                            req,
                            {
                              userId,
                              email: userEmail,
                              mode: currentRole,
                              isAdmin,
                              isPrimaryAdmin,
                              activeClubId,
                              activeCoachId,
                            },
                            'valide'
                          );
                          if (!canApprove.allowed) {
                            return (
                              <span className="text-[11px] font-bold text-amber-800 dark:text-amber-200 px-2">
                                {req.requestedRole === 'club'
                                  ? `Réservé à ${PRIMARY_ADMIN_EMAIL}`
                                  : 'Validation restreinte'}
                              </span>
                            );
                          }
                          return (
                            <button
                              type="button"
                              onClick={() => onReviewRoleRequest(req.id, 'valide')}
                              className="inline-flex min-h-[34px] items-center gap-1 rounded-full bg-emerald-600 px-3 text-[11px] font-bold text-white hover:bg-emerald-700 cursor-pointer"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" /> Accepter
                            </button>
                          );
                        })()}
                        <button
                          type="button"
                          onClick={() =>
                            onReviewRoleRequest(req.id, 'refusee', 'Demande non retenue pour le moment.')
                          }
                          className="inline-flex min-h-[34px] items-center gap-1 rounded-full bg-rose-100 px-3 text-[11px] font-bold text-rose-800 hover:bg-rose-200 cursor-pointer"
                        >
                          <XCircle className="h-3.5 w-3.5" /> Refuser
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        ) : (
          /* Step 2: Detailed Explanation & Guided Form */
          <form onSubmit={handleConfirm} className="space-y-4">
            <button
              type="button"
              onClick={() => setSelectedRole(null)}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-petrol-700 hover:text-petrol-950 dark:text-apricot-300 cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Revenir aux choix de rôles
            </button>

            <div className="rounded-2xl bg-petrol-900 p-4 text-white space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <activeCard.icon className="h-5 w-5 text-apricot-400" />
                  <h3 className="font-display text-lg font-extrabold">{activeCard.title}</h3>
                </div>
                <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${activeCard.badgeCls}`}>
                  {activeCard.badge}
                </span>
              </div>
              <p className="text-xs text-white/85 leading-relaxed">{activeCard.approvalSummary}</p>
              <div className="flex flex-wrap gap-1.5 pt-1">
                {activeCard.screens.map((sc) => (
                  <span key={sc} className="rounded-lg bg-white/10 px-2 py-0.5 text-[11px] font-semibold text-white/95">
                    {sc}
                  </span>
                ))}
              </div>
            </div>

            {activeCard.role === 'visiteur' && (
              <div className="rounded-2xl bg-petrol-50 p-3.5 text-xs text-petrol-800 dark:bg-white/5 dark:text-slate-200 flex items-start gap-2">
                <Sparkles className="h-4 w-4 text-apricot-600 shrink-0 mt-0.5" />
                <span>
                  L’espace Visiteur affiche les écrans publics essentiels (planning, clubs, carte, catalogue,
                  tournois et publicités). Vous pouvez publier vos propres annonces depuis Publicités (après
                  paiement et validation admin) ou évoluer vers Adhérent, Coach ou Club à tout moment.
                </span>
              </div>
            )}

            {!activeCard.instant && existingRequest && (
              <div className="rounded-2xl border border-amber-300/80 bg-amber-50/80 p-3.5 text-xs text-amber-950 flex items-start gap-2.5 dark:border-amber-500/35 dark:bg-amber-950/30 dark:text-amber-100">
                <Edit3 className="h-4 w-4 shrink-0 text-apricot-600 mt-0.5" />
                <p className="leading-relaxed">
                  <strong>Modification de votre demande unique :</strong> en enregistrant ces changements,
                  votre demande actuelle ({ROLE_NAME[existingRequest.requestedRole]}) sera remplacée et
                  repassera automatiquement en statut <strong>en attente</strong> pour re-validation par les
                  responsables concernés.
                </p>
              </div>
            )}

            {!activeCard.instant && (
              <div className="space-y-4">
                {/* Target validator / club / coach selection using cards (NO select dropdown!) */}
                {(activeCard.role === 'client' || activeCard.role === 'coach') && (
                  <div className="space-y-2.5">
                    <p className="field-label">
                      {activeCard.role === 'client'
                        ? 'À qui souhaitez-vous demander votre adhésion ?'
                        : 'Souhaitez-vous intégrer un club maintenant ?'}
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setTargetType('club');
                          const firstClub =
                            activeCard.role === 'coach' ? joinableClubs[0] : allClubs[0];
                          setTargetId(firstClub?.id || '');
                        }}
                        className={`rounded-xl border p-3 text-left text-xs transition-colors cursor-pointer ${
                          targetType === 'club'
                            ? 'border-petrol-800 bg-petrol-800 text-white'
                            : 'border-petrol-200 bg-white text-petrol-900 dark:border-white/15 dark:bg-white/5 dark:text-slate-200'
                        }`}
                      >
                        <p className="font-bold">
                          {activeCard.role === 'client'
                            ? 'Un club du réseau'
                            : 'Intégrer un club existant'}
                        </p>
                        <p className="opacity-75 mt-0.5">
                          {activeCard.role === 'client'
                            ? 'Transmis au club choisi et au Fondateur (admin)'
                            : 'Transmis au club choisi et au Fondateur (admin)'}
                        </p>
                      </button>
                      {activeCard.role === 'coach' && (
                        <button
                          type="button"
                          onClick={() => {
                            setTargetType('admin');
                            setTargetId('');
                          }}
                          className={`rounded-xl border p-3 text-left text-xs transition-colors cursor-pointer ${
                            targetType === 'admin'
                              ? 'border-petrol-800 bg-petrol-800 text-white'
                              : 'border-petrol-200 bg-white text-petrol-900 dark:border-white/15 dark:bg-white/5 dark:text-slate-200'
                          }`}
                        >
                          <p className="font-bold">Coach Indépendant (sans club)</p>
                          <p className="opacity-75 mt-0.5">
                            Libre / freelance — ou en attente d’un futur club (validé par l’admin)
                          </p>
                        </button>
                      )}
                      {activeCard.role === 'client' && (
                        <button
                          type="button"
                          onClick={() => {
                            setTargetType('coach');
                            setTargetId(db.coaches?.[0]?.id || '');
                          }}
                          className={`rounded-xl border p-3 text-left text-xs transition-colors cursor-pointer ${
                            targetType === 'coach'
                              ? 'border-petrol-800 bg-petrol-800 text-white'
                              : 'border-petrol-200 bg-white text-petrol-900 dark:border-white/15 dark:bg-white/5 dark:text-slate-200'
                          }`}
                        >
                          <p className="font-bold">Un coach personnel</p>
                          <p className="opacity-75 mt-0.5">Suivi individuel validé par le coach</p>
                        </button>
                      )}
                    </div>

                    {activeCard.role === 'coach' && targetType === 'admin' && (
                      <div className="rounded-xl border border-indigo-200 bg-indigo-50/70 p-3 text-xs text-indigo-950 dark:border-indigo-500/30 dark:bg-indigo-950/30 dark:text-indigo-100 leading-relaxed">
                        Vous démarrerez en <strong>Coach Indépendant</strong> (sans club rattaché).
                        Vous pourrez rester libre ou intégrer n’importe quel club existant ou nouvellement
                        créé plus tard depuis <strong>Coach Hub → Rejoindre un club</strong>.
                      </div>
                    )}

                    {targetType === 'club' && (() => {
                      const clubsToDisplay =
                        activeCard.role === 'coach' ? joinableClubs : allClubs;
                      const pendingClubReqs = allClubRoleRequests.filter(
                        (r) => r.status === 'en_attente'
                      );
                      const ownPendingClub = pendingClubReqs.find(
                        (r) =>
                          (userId && r.userId === userId) ||
                          (userEmail && r.email.trim().toLowerCase() === userEmail.trim().toLowerCase())
                      );
                      if (clubsToDisplay.length === 0) {
                        return (
                          <div className="rounded-xl border border-amber-200 bg-amber-50/80 p-3 text-xs text-amber-950 dark:border-amber-500/30 dark:bg-amber-950/30 dark:text-amber-100 space-y-2">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span>
                                {ownPendingClub
                                  ? `Votre demande de club « ${ownPendingClub.clubName} » est en attente de validation par ${PRIMARY_ADMIN_EMAIL}.`
                                  : `Aucun club validé n’est encore publié dans le réseau.`}
                              </span>
                              {activeCard.role === 'coach' && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setTargetType('admin');
                                    setTargetId('');
                                  }}
                                  className="rounded-full bg-petrol-900 px-3 py-1 text-[11px] font-bold text-white cursor-pointer"
                                >
                                  Continuer en Coach Indépendant
                                </button>
                              )}
                            </div>
                            {!ownPendingClub && pendingClubReqs.length > 0 && (
                              <p className="text-[11px] opacity-85">
                                {pendingClubReqs.length} demande{pendingClubReqs.length > 1 ? 's' : ''} de club en cours d’examen par {PRIMARY_ADMIN_EMAIL}. Dès validation, le club apparaîtra ici automatiquement.
                              </p>
                            )}
                            {ownPendingClub && (
                              <p className="text-[11px] opacity-85">
                                Un club n’apparaît publiquement dans la liste qu’après validation de votre dossier par {PRIMARY_ADMIN_EMAIL}. En attendant, vous pouvez démarrer en Coach Indépendant.
                              </p>
                            )}
                          </div>
                        );
                      }
                      return (
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {clubsToDisplay.map((c) => {
                            const active = targetId === c.id;
                            const label = c.name.replace(/^PulseClub\s+/i, '').trim() || c.name;
                            return (
                              <button
                                key={c.id}
                                type="button"
                                onClick={() => setTargetId(c.id)}
                                className={`rounded-full px-3 py-1.5 text-xs font-bold cursor-pointer transition-colors ${
                                  active
                                    ? 'bg-apricot-500 text-petrol-950'
                                    : 'bg-petrol-50 text-petrol-800 hover:bg-petrol-100 dark:bg-white/10 dark:text-slate-200'
                                }`}
                              >
                                {label}
                                {c.moderationStatus === 'en_attente' ? ' · En attente' : ''}
                              </button>
                            );
                          })}
                        </div>
                      );
                    })()}

                    {targetType === 'coach' && (db.coaches || []).length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {(db.coaches || []).map((co) => {
                          const active = targetId === co.id;
                          return (
                            <button
                              key={co.id}
                              type="button"
                              onClick={() => setTargetId(co.id)}
                              className={`rounded-full px-3 py-1.5 text-xs font-bold cursor-pointer transition-colors ${
                                active
                                  ? 'bg-apricot-500 text-petrol-950'
                                  : 'bg-petrol-50 text-petrol-800 hover:bg-petrol-100 dark:bg-white/10 dark:text-slate-200'
                              }`}
                            >
                              {co.name}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}

                {activeCard.role === 'club' && (
                  <div className="space-y-3">
                    {allClubs.length > 0 && (
                      <div className="space-y-2">
                        <p className="field-label">
                          Club concerné (nouveau club ou rattachement existant)
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          <button
                            type="button"
                            onClick={() => setTargetId('')}
                            className={`rounded-full px-3 py-1.5 text-xs font-bold cursor-pointer transition-colors ${
                              !targetId
                                ? 'bg-petrol-800 text-white'
                                : 'bg-petrol-50 text-petrol-800 hover:bg-petrol-100 dark:bg-white/10 dark:text-slate-200'
                            }`}
                          >
                            Nouveau club
                          </button>
                          {allClubs.map((c) => {
                            const active = targetId === c.id;
                            const label = c.name.replace(/^PulseClub\s+/i, '').trim() || c.name;
                            return (
                              <button
                                key={c.id}
                                type="button"
                                onClick={() => setTargetId(c.id)}
                                className={`rounded-full px-3 py-1.5 text-xs font-bold cursor-pointer transition-colors ${
                                  active
                                    ? 'bg-apricot-500 text-petrol-950'
                                    : 'bg-petrol-50 text-petrol-800 hover:bg-petrol-100 dark:bg-white/10 dark:text-slate-200'
                                }`}
                              >
                                {label}
                                {c.moderationStatus === 'en_attente' ? ' · En attente' : ''}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}
                    {!targetId && (
                      <div className="space-y-3">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <label className="field-label">Nom du club</label>
                            <input
                              type="text"
                              value={clubName}
                              onChange={(e) => setClubName(e.target.value)}
                              required={!isAdmin}
                              placeholder="Ex : Atlas Gym Oran"
                              className="field-input"
                            />
                          </div>
                          <div>
                            <label className="field-label">Ville</label>
                            <input
                              type="text"
                              value={clubCity}
                              onChange={(e) => setClubCity(e.target.value)}
                              placeholder="Ex : Oran, Alger…"
                              className="field-input"
                            />
                          </div>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          <MediaImagePicker
                            label="Logo du club (optionnel)"
                            helperText="Affiché sur la carte et l’annuaire."
                            value={clubLogoUrl}
                            onChange={setClubLogoUrl}
                            folder="clubs"
                            ownerId={clubName || userId || 'club-req-logo'}
                            shape="circle"
                            compact
                            uploadLabel="Logo"
                            onUploadingChange={setClubMediaUploading}
                          />
                          <MediaImagePicker
                            label="Photo de couverture (optionnel)"
                            helperText="Visuel principal du club."
                            value={clubCoverUrl}
                            onChange={setClubCoverUrl}
                            folder="clubs"
                            ownerId={clubName || userId || 'club-req-cover'}
                            shape="landscape"
                            compact
                            uploadLabel="Photo"
                            onUploadingChange={setClubMediaUploading}
                          />
                        </div>
                      </div>
                    )}

                    {/* Direct Agrément / Autorisation sportive upload (always visible) */}
                    {(() => {
                      const agrementDoc = dossierDocs.find((d) => d.kind === 'agrement_sportif');
                      const isUploading = dossierUploadingKind === 'agrement_sportif';
                      return (
                        <div className="rounded-2xl border border-emerald-300/80 bg-emerald-50/50 p-3.5 space-y-2.5 dark:border-emerald-500/30 dark:bg-emerald-950/20">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2 text-xs font-extrabold text-petrol-950 dark:text-white">
                              <ShieldCheck className="h-4 w-4 text-emerald-600 shrink-0" />
                              <span>Image de l’agrément / Autorisation sportive</span>
                            </div>
                            <span
                              className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                                agrementDoc
                                  ? 'bg-emerald-600 text-white'
                                  : 'bg-white text-slate-600 border border-slate-200 dark:bg-white/10 dark:text-slate-300 dark:border-white/10'
                              }`}
                            >
                              {agrementDoc ? 'Joint' : 'Recommandé'}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-600 dark:text-slate-300">
                            Joignez votre agrément officiel (Image, PDF, Word, Excel, TXT ou CSV). Il sera transmis à <strong>{PRIMARY_ADMIN_EMAIL}</strong> avec aperçu et zoom pour vérifier votre club.
                          </p>
                          <div className="flex flex-wrap items-center gap-3">
                            {agrementDoc && (
                              <DocumentThumbnailCard
                                doc={{
                                  label: agrementDoc.label,
                                  fileName: agrementDoc.fileName,
                                  url: agrementDoc.url,
                                  mimeType: agrementDoc.mimeType,
                                  fileSizeKb: agrementDoc.fileSizeKb,
                                  uploadedAt: agrementDoc.uploadedAt,
                                  kind: agrementDoc.kind,
                                }}
                                onInspect={() =>
                                  setDocViewer({
                                    items: [
                                      {
                                        label: agrementDoc.label,
                                        fileName: agrementDoc.fileName,
                                        url: agrementDoc.url,
                                        mimeType: agrementDoc.mimeType,
                                        fileSizeKb: agrementDoc.fileSizeKb,
                                        uploadedAt: agrementDoc.uploadedAt,
                                        kind: agrementDoc.kind,
                                      },
                                    ],
                                    index: 0,
                                  })
                                }
                              />
                            )}
                            <div className="flex flex-wrap items-center gap-2">
                              <label className="inline-flex items-center gap-1.5 rounded-full bg-petrol-900 px-3.5 py-2 text-xs font-bold text-white hover:bg-petrol-800 cursor-pointer dark:bg-apricot-500 dark:text-petrol-950">
                                <Upload className="h-3.5 w-3.5" />
                                <span>
                                  {isUploading
                                    ? 'Envoi en cours…'
                                    : agrementDoc
                                    ? 'Remplacer l’agrément'
                                    : 'Joindre l’image / document de l’agrément'}
                                </span>
                                <input
                                  type="file"
                                  accept="image/*,.jfif,application/pdf,.doc,.docx,.xls,.xlsx,.odt,.ods,.rtf,.txt,.csv"
                                  className="hidden"
                                  onChange={(e) =>
                                    handlePickDossierDoc(
                                      'agrement_sportif',
                                      'Agrément / Autorisation sportive',
                                      e
                                    )
                                  }
                                />
                              </label>
                              {agrementDoc && (
                                <button
                                  type="button"
                                  onClick={() => handleRemoveDossierDoc('agrement_sportif')}
                                  className="inline-flex items-center gap-1 rounded-full border border-rose-300 bg-white px-2.5 py-1.5 text-[11px] font-bold text-rose-700 hover:bg-rose-50 cursor-pointer dark:border-rose-500/40 dark:bg-white/5 dark:text-rose-300"
                                >
                                  <Trash2 className="h-3 w-3" />
                                  <span>Retirer</span>
                                </button>
                              )}
                            </div>
                          </div>
                          {agrementDoc && (
                            <p className="text-[11px] font-semibold text-emerald-800 dark:text-emerald-200 truncate">
                              Fichier joint : {agrementDoc.fileName} ({agrementDoc.fileSizeKb} Ko)
                            </p>
                          )}
                          {dossierUploadError && (
                            <p className="text-[11px] font-semibold text-rose-600 dark:text-rose-300">
                              {dossierUploadError}
                            </p>
                          )}
                        </div>
                      );
                    })()}

                    {/* Optional verification dossier for Vérifié vs Non vérifié badge */}
                    <div className="rounded-2xl border border-petrol-200 bg-petrol-50/60 p-3.5 space-y-3 dark:border-white/15 dark:bg-white/5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => setDossierOpen((v) => !v)}
                          className="text-left text-xs font-extrabold text-petrol-950 dark:text-white cursor-pointer flex items-center gap-2"
                        >
                          <ShieldCheck className="h-4 w-4 text-emerald-600 shrink-0" />
                          <span>Dossier de vérification (facultatif)</span>
                        </button>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                            draftDossier?.isComplete
                              ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200'
                              : 'bg-amber-100 text-amber-900 dark:bg-amber-500/20 dark:text-amber-200'
                          }`}
                        >
                          {draftDossier?.isComplete
                            ? 'Complet · Badge Vérifié après validation'
                            : 'Facultatif · Sinon badge Non vérifié'}
                        </span>
                      </div>
                      <p className="text-[11px] leading-relaxed text-slate-600 dark:text-slate-300">
                        Si vous envoyez tout le dossier, votre club obtiendra le badge{' '}
                        <strong>Vérifié</strong> après validation du Founder. Sans dossier complet,
                        il sera publié avec le badge <strong>Non vérifié</strong>.
                      </p>
                      <button
                        type="button"
                        onClick={() => setDossierOpen((v) => !v)}
                        className="text-[11px] font-bold text-petrol-800 underline hover:text-apricot-600 dark:text-apricot-300 cursor-pointer"
                      >
                        {dossierOpen ? 'Masquer le dossier' : 'Compléter et joindre le dossier'}
                      </button>

                      {dossierOpen && (
                        <div className="space-y-3 pt-1">
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                            <div>
                              <label className="field-label">N° Registre de commerce (RC)</label>
                              <input
                                type="text"
                                value={dossierRegNumber}
                                onChange={(e) => setDossierRegNumber(e.target.value)}
                                placeholder="Ex : 31/00-1234567B24"
                                className="field-input"
                              />
                            </div>
                            <div>
                              <label className="field-label">NIF / Fiscal (optionnel)</label>
                              <input
                                type="text"
                                value={dossierTaxId}
                                onChange={(e) => setDossierTaxId(e.target.value)}
                                placeholder="Identifiant fiscal"
                                className="field-input"
                              />
                            </div>
                            <div>
                              <label className="field-label">Adresse complète du club</label>
                              <input
                                type="text"
                                value={dossierAddress}
                                onChange={(e) => setDossierAddress(e.target.value)}
                                placeholder="Rue, quartier, commune…"
                                className="field-input"
                              />
                            </div>
                            <div>
                              <label className="field-label">Téléphone officiel du club</label>
                              <input
                                type="tel"
                                value={dossierPhone}
                                onChange={(e) => setDossierPhone(e.target.value)}
                                placeholder="+213 550 00 00 00"
                                className="field-input"
                              />
                            </div>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            {REQUIRED_CLUB_DOSSIER_DOCS.map((docReq) => {
                              const attached = dossierDocs.find((d) => d.kind === docReq.kind);
                              const uploading = dossierUploadingKind === docReq.kind;
                              return (
                                <label
                                  key={docReq.kind}
                                  className={`flex flex-col gap-1 rounded-xl border border-dashed p-2.5 text-[11px] cursor-pointer transition ${
                                    attached
                                      ? 'border-emerald-400 bg-emerald-50/70 text-emerald-900 dark:border-emerald-500/40 dark:bg-emerald-950/30 dark:text-emerald-200'
                                      : 'border-petrol-300 bg-white text-slate-700 hover:border-apricot-500 dark:border-white/15 dark:bg-white/5 dark:text-slate-200'
                                  }`}
                                >
                                  <span className="font-bold">{docReq.label}</span>
                                  <span className="truncate opacity-80">
                                    {uploading
                                      ? 'Envoi en cours…'
                                      : attached
                                      ? `Joint : ${attached.fileName}`
                                      : 'Image, PDF, Word, Excel, TXT/CSV'}
                                  </span>
                                  <input
                                    type="file"
                                    accept="image/*,.jfif,application/pdf,.doc,.docx,.xls,.xlsx,.odt,.ods,.rtf,.txt,.csv"
                                    className="hidden"
                                    onChange={(e) => handlePickDossierDoc(docReq.kind, docReq.label, e)}
                                  />
                                </label>
                              );
                            })}
                          </div>
                          {dossierUploadError && (
                            <p className="text-[11px] font-semibold text-rose-600 dark:text-rose-300">
                              {dossierUploadError}
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {createdDisciplines.length > 0 && activeCard.role !== 'club' && (
                  <div className="space-y-1.5">
                    <span className="field-label">Discipline concernée (optionnel)</span>
                    <div className="flex flex-wrap gap-1.5">
                      {createdDisciplines.map((disc) => (
                        <button
                          key={disc}
                          type="button"
                          onClick={() => setDiscipline((prev) => (prev === disc ? '' : disc))}
                          className={`rounded-full px-3 py-1 text-xs font-semibold cursor-pointer ${
                            discipline === disc
                              ? 'bg-petrol-800 text-white'
                              : 'bg-petrol-50 text-petrol-800 dark:bg-white/10 dark:text-slate-200'
                          }`}
                        >
                          {disc}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="field-label">Nom complet</label>
                    <input
                      type="text"
                      value={applicantName}
                      onChange={(e) => setApplicantName(e.target.value)}
                      required={!isAdmin}
                      placeholder="Votre nom"
                      className="field-input"
                    />
                  </div>
                  <div>
                    <label className="field-label">Email de contact</label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required={!isAdmin}
                      placeholder="vous@exemple.dz"
                      className="field-input"
                    />
                  </div>
                </div>

                <div>
                  <label className="field-label">Téléphone (optionnel)</label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+213 550 00 00 00"
                    className="field-input"
                  />
                </div>

                <div>
                  <label className="field-label">
                    {activeCard.role === 'club'
                      ? 'Présentation de votre club / ville'
                      : 'Petit message pour le responsable (optionnel)'}
                  </label>
                  <textarea
                    rows={2}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder={
                      activeCard.role === 'coach'
                        ? 'Spécialités, diplômes, disponibilités…'
                        : activeCard.role === 'club'
                        ? 'Nom de la salle, ville, nombre de membres…'
                        : 'Vos objectifs, créneaux souhaités…'
                    }
                    className="field-input"
                  />
                </div>
              </div>
            )}

            {activeCard.role === 'club' && user && !user.emailVerified && (
              <div className="rounded-2xl border border-amber-300 bg-amber-50 p-3 text-xs text-amber-950 space-y-2 dark:border-amber-500/40 dark:bg-amber-950/35 dark:text-amber-100">
                <p className="font-semibold leading-relaxed">
                  Connexion par e-mail/mot de passe détectée : votre adresse ({user.email}) n’est pas encore vérifiée.
                  Pour que votre demande de rôle Club soit transmise au Fondateur ({PRIMARY_ADMIN_EMAIL}), confirmez votre e-mail via le lien reçu.
                </p>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={signingIn}
                    onClick={async () => {
                      setVerifyFeedback('');
                      const ok = await resendVerificationEmail();
                      setVerifyFeedback(
                        ok
                          ? 'Nouvel e-mail de vérification envoyé. Pensez à vérifier vos spams.'
                          : 'Impossible d’envoyer l’e-mail pour le moment.'
                      );
                    }}
                    className="inline-flex items-center gap-1.5 rounded-full bg-amber-600 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-amber-700 disabled:opacity-60 cursor-pointer"
                  >
                    <Mail className="h-3 w-3" />
                    Renvoyer le lien
                  </button>
                  <button
                    type="button"
                    disabled={signingIn}
                    onClick={async () => {
                      setVerifyFeedback('');
                      const fresh = await refreshAuthUser('visiteur');
                      setVerifyFeedback(
                        fresh?.emailVerified
                          ? `E-mail vérifié ! Vous pouvez envoyer la demande vers ${PRIMARY_ADMIN_EMAIL}.`
                          : 'E-mail non encore vérifié. Ouvrez le lien de confirmation dans votre boîte mail.'
                      );
                    }}
                    className="inline-flex items-center gap-1.5 rounded-full border border-amber-300 bg-white px-3 py-1.5 text-[11px] font-bold text-amber-900 hover:bg-amber-100 disabled:opacity-60 cursor-pointer dark:bg-transparent dark:text-amber-100"
                  >
                    <RefreshCw className="h-3 w-3" />
                    J’ai vérifié, actualiser
                  </button>
                </div>
                {verifyFeedback && <p className="text-[11px] font-medium">{verifyFeedback}</p>}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
              {isAdmin && !activeCard.instant && (
                <button
                  type="button"
                  onClick={() => {
                    onActivateRoleImmediately(activeCard.role);
                    resetForm();
                    onClose();
                  }}
                  className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full border border-amber-300 bg-amber-50 px-4 text-xs font-bold text-amber-950 cursor-pointer"
                >
                  Aperçu direct Admin
                </button>
              )}
              <div className="flex items-center gap-2 ml-auto">
                <button
                  type="button"
                  onClick={() => setSelectedRole(null)}
                  className="min-h-[42px] rounded-full border border-petrol-200 px-4 text-xs font-bold text-petrol-800 dark:border-white/15 dark:text-slate-200 cursor-pointer"
                >
                  Retour
                </button>
                <button
                  type="submit"
                  disabled={clubMediaUploading || Boolean(dossierUploadingKind)}
                  className="btn-amber min-h-[42px] inline-flex items-center gap-2 rounded-full bg-apricot-500 px-5 text-xs font-bold text-petrol-950 hover:bg-apricot-400 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  <span>
                    {clubMediaUploading || dossierUploadingKind
                      ? 'Envoi du fichier en cours…'
                      : activeCard.role === 'visiteur'
                      ? 'Passer en mode Visiteur'
                      : existingRequest
                      ? 'Mettre à jour ma demande (re-validation)'
                      : 'Envoyer la demande pour validation'}
                  </span>
                </button>
              </div>
            </div>
          </form>
        )}
      </div>
    </Modal>
    <DocumentPreviewModal
      open={Boolean(docViewer)}
      items={docViewer?.items || []}
      initialIndex={docViewer?.index || 0}
      onClose={() => setDocViewer(null)}
    />
    </>
  );
}
