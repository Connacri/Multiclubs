import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Award,
  Camera,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  FileCheck2,
  FileText,
  Lock,
  Printer,
  ShieldCheck,
  Star,
  Upload,
  UserCheck,
  XCircle,
} from 'lucide-react';
import type {
  AppRole,
  Discipline,
  EnrollmentApplication,
  EnrollmentDocKind,
  EnrollmentDocument,
  MemberGender,
  MembershipPlanType,
  PulseClubDatabase,
} from '../../types/pulseclub';
import { uploadMediaWithFallback } from '../../lib/supabaseStorage';
import { useDisciplineCatalog } from '../../hooks/useDisciplineCatalog';
import { useMergedClubs, useSyncClubId } from '../../hooks/useSyncClubId';
import {
  DOC_SLOTS,
  INSURANCE_PLANS,
  PRIVACY_CLAUSES,
} from '../../data/privacyClauses';
import { computeMemberRank } from '../../utils/badges';
import { DEFAULT_PLANS } from '../../data/seedData';
import { formatCurrency, formatDateShort, getPlanById } from '../../utils/logic';
import { getClubLogo, getMemberAvatar } from '../../utils/seasons';
import { DatePickerField } from './FormWidgets';
import { EASE_SMOOTH, Modal, QrBadge } from './UiPrimitives';
import {
  MembershipRequestsQueue,
  type ClubReviewOptions,
} from './MembershipRequestsQueue';

interface EnrollmentViewProps {
  db: PulseClubDatabase;
  role: AppRole;
  activeClubId?: string;
  activeMemberId?: string;
  userEmail?: string | null;
  initialClubId?: string | null;
  onConsumeInitialClub?: () => void;
  reviewerName: string;
  onSubmitEnrollment: (
    app: Omit<
      EnrollmentApplication,
      'id' | 'referenceCode' | 'insurancePolicyNumber' | 'status' | 'submittedAt'
    >
  ) => void;
  onReviewEnrollment: (
    id: string,
    decision: 'valide' | 'refuse' | 'en_revue',
    reason?: string
  ) => void;
  onOpenMembershipRequest?: () => void;
  onClubReviewMembershipRequest?: (
    requestId: string,
    decision: 'valide' | 'refusee',
    options?: ClubReviewOptions
  ) => void;
  onCoachReviewMembershipRequest?: (
    requestId: string,
    decision: 'valide' | 'refusee',
    reason?: string
  ) => void;
}

function getAvailableMembershipPlans(plans: PulseClubDatabase['plans'] | null | undefined) {
  const validPlans = (Array.isArray(plans) ? plans : [])
    .filter((plan) =>
      Boolean(
        plan && plan.id && plan.label &&
        Number.isFinite(Number(plan.price)) && Number(plan.price) >= 0 &&
        Number.isFinite(Number(plan.durationDays)) && Number(plan.durationDays) > 0
      )
    )
    .map((plan) => ({
      ...plan,
      price: Number(plan.price),
      durationDays: Number(plan.durationDays),
    }));

  return validPlans.length > 0 ? validPlans : DEFAULT_PLANS;
}

function triggerSheetPrint() {
  document.body.classList.add('printing-sheet');
  window.setTimeout(() => {
    window.print();
    window.setTimeout(() => {
      document.body.classList.remove('printing-sheet');
    }, 300);
  }, 60);
}

/** Corporate-grade Official Registration & Insurance Attestation Modal */
function AttestationModal({
  application,
  db,
  onClose,
}: {
  application: EnrollmentApplication | null;
  db: PulseClubDatabase;
  onClose: () => void;
}) {
  if (!application) return null;
  const club = db.clubs.find((c) => c.id === application.clubId) || db.clubs[0];
  const plan = getPlanById(getAvailableMembershipPlans(db.plans), application.planType);
  const insurance = INSURANCE_PLANS.find((p) => p.id === application.insurancePlan);
  const member = db.members.find(
    (m) =>
      m.id === application.memberId ||
      m.email.toLowerCase() === application.email.toLowerCase()
  );
  const rank = member ? computeMemberRank(db, member) : null;
  const issueDate = application.reviewedAt?.slice(0, 10) || new Date().toISOString().slice(0, 10);
  const validUntil = member?.endDate || issueDate;
  const attNo = application.attestationNumber || `ATT-DZ-${application.referenceCode.slice(-4)}`;

  return (
    <Modal
      open={Boolean(application)}
      onClose={onClose}
      title="Attestation officielle d’inscription"
      subtitle={`Document certifié · Réf. ${attNo}`}
      maxWidth="max-w-3xl"
    >
      <div className="space-y-4">
        {/* Action bar (hidden on print) */}
        <div className="no-print flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-petrol-50 p-3 dark:bg-white/5">
          <p className="text-xs font-medium text-petrol-800 dark:text-slate-200">
            Format A4 prêt pour impression ou enregistrement PDF haute qualité.
          </p>
          <button
            type="button"
            onClick={triggerSheetPrint}
            className="btn-amber inline-flex min-h-[42px] items-center gap-2 rounded-full bg-apricot-500 px-5 text-xs sm:text-sm font-bold text-petrol-950 hover:bg-apricot-400 cursor-pointer"
          >
            <Printer className="h-4 w-4" />
            <span>Imprimer / PDF officiel</span>
          </button>
        </div>

        {/* Printable Corporate Attestation Sheet */}
        <article className="print-sheet relative overflow-hidden rounded-2xl border border-petrol-900/15 bg-white text-[#1E223D] shadow-lg">
          {/* Executive Petrol & Amber Header Band */}
          <div className="bg-[#1E223D] px-6 py-6 sm:px-8 text-white">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <img
referrerPolicy="no-referrer"                   src={getClubLogo(club)}
                  alt={`Logo ${club.name}`}
                  className="h-14 w-14 shrink-0 rounded-full border-2 border-[#F54F1B] bg-white object-cover shadow-md"
                />
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#F87447]">
                    {db.settings.organizationName} · Réseau Multi-Clubs
                  </p>
                  <h2 className="font-display text-xl sm:text-2xl font-extrabold tracking-tight text-white">
                    Attestation d’Inscription &amp; Assurance
                  </h2>
                  <p className="text-xs text-white/75 mt-0.5">
                    {club.name} — {club.address}, {club.city}
                  </p>
                </div>
              </div>
              <div className="text-left sm:text-right font-mono text-[11px] leading-relaxed text-white/85 shrink-0">
                <p className="text-[#F87447] font-bold">N° {attNo}</p>
                <p>Dossier : {application.referenceCode}</p>
                <p>Émis le : {formatDateShort(issueDate)}</p>
              </div>
            </div>
          </div>

          {/* Accent divider stripe */}
          <div className="h-1.5 w-full bg-gradient-to-r from-[#F54F1B] via-[#F87447] to-[#1E223D]" />

          {/* Body */}
          <div className="p-6 sm:p-8 space-y-6">
            {/* Declaration + Portrait */}
            <div className="flex flex-col-reverse sm:flex-row items-start justify-between gap-5">
              <div className="space-y-2.5 flex-1 min-w-0">
                <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#E04413]">
                  Certificat de conformité administrative
                </p>
                <p className="text-sm leading-relaxed text-[#1E223D]">
                  La direction de <strong>{club.name}</strong> atteste par la présente que{' '}
                  <strong>{application.fullName}</strong> a complété avec succès la procédure
                  d’inscription réglementaire, comprenant le dépôt des pièces justificatives, la
                  vérification d’identité biométrique par selfie et l’acceptation formelle des
                  clauses de confidentialité.
                </p>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-semibold text-[#343B67] pt-1">
                  <span>Statut : Dossier validé</span>
                  <span>·</span>
                  <span>Identité : Selfie vérifié</span>
                  {rank && (
                    <>
                      <span>·</span>
                      <span className="inline-flex items-center gap-1">
                        Niveau {rank.level} ({rank.levelTitle})
                        <Star className="h-3.5 w-3.5 fill-[#F54F1B] text-[#F54F1B]" />
                        {rank.stars.toFixed(1)}
                      </span>
                    </>
                  )}
                </div>
              </div>

              {/* Member Photo / Verified Placeholder */}
              <div className="shrink-0 flex flex-col items-center gap-1.5">
                {application.selfieDataUrl ? (
                  <img
referrerPolicy="no-referrer"                     src={application.selfieDataUrl}
                    alt={`Portrait vérifié de ${application.fullName}`}
                    className="h-24 w-24 rounded-2xl object-cover ring-2 ring-[#1E223D]/20"
                  />
                ) : (
                  <div className="flex h-24 w-24 items-center justify-center rounded-2xl bg-[#F4EAD7] text-[#1E223D] ring-2 ring-[#1E223D]/15 font-display text-2xl font-extrabold">
                    {application.fullName
                      .split(' ')
                      .map((p) => p[0])
                      .slice(0, 2)
                      .join('')}
                  </div>
                )}
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#1E223D]/75">
                  Portrait vérifié
                </span>
              </div>
            </div>

            {/* Structured Corporate Dossier Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 rounded-2xl border border-[#1E223D]/12 bg-[#FAF7F1] p-4 sm:p-5 text-xs">
              <div className="space-y-2.5">
                <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#464F85]">
                  Identité &amp; Adhésion
                </p>
                <div className="flex justify-between gap-2 border-b border-[#1E223D]/8 pb-1.5">
                  <span className="text-[#6A6D85]">Titulaire</span>
                  <span className="font-bold text-[#1E223D] text-right">{application.fullName}</span>
                </div>
                <div className="flex justify-between gap-2 border-b border-[#1E223D]/8 pb-1.5">
                  <span className="text-[#6A6D85]">Contact</span>
                  <span className="font-medium text-right">{application.phone}</span>
                </div>
                <div className="flex justify-between gap-2 border-b border-[#1E223D]/8 pb-1.5">
                  <span className="text-[#6A6D85]">Formule</span>
                  <span className="font-bold text-right">{plan?.label || application.planType}</span>
                </div>
                <div className="flex justify-between gap-2 border-b border-[#1E223D]/8 pb-1.5">
                  <span className="text-[#6A6D85]">Disciplines</span>
                  <span className="font-medium text-right">{application.disciplines.join(', ')}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-[#6A6D85]">Échéance adhésion</span>
                  <span className="font-mono font-bold tabular-nums">{formatDateShort(validUntil)}</span>
                </div>
              </div>

              <div className="space-y-2.5">
                <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#464F85]">
                  Assurance &amp; Conformité
                </p>
                <div className="flex justify-between gap-2 border-b border-[#1E223D]/8 pb-1.5">
                  <span className="text-[#6A6D85]">Police d’assurance</span>
                  <span className="font-mono font-bold text-[#1E223D]">
                    {application.insuranceIncluded ? application.insurancePolicyNumber : 'Non souscrite'}
                  </span>
                </div>
                <div className="flex justify-between gap-2 border-b border-[#1E223D]/8 pb-1.5">
                  <span className="text-[#6A6D85]">Couverture</span>
                  <span className="font-semibold text-right">
                    {application.insuranceIncluded ? insurance?.label || 'RC Sportive' : 'À charge adhérent'}
                  </span>
                </div>
                <div className="flex justify-between gap-2 border-b border-[#1E223D]/8 pb-1.5">
                  <span className="text-[#6A6D85]">Pièces archivées</span>
                  <span className="font-bold">{application.documents.length} document(s)</span>
                </div>
                <div className="flex justify-between gap-2 border-b border-[#1E223D]/8 pb-1.5">
                  <span className="text-[#6A6D85]">Confidentialité</span>
                  <span className="font-semibold text-[#1E223D]">
                    Signée le {formatDateShort(application.privacyConsents.acceptedAt.slice(0, 10))}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-[#6A6D85]">Validé par</span>
                  <span className="font-bold">{application.reviewedBy || club.managerName}</span>
                </div>
              </div>
            </div>

            {/* Footer: QR Verification + Seal + Signature */}
            <div className="flex flex-col sm:flex-row items-center sm:items-end justify-between gap-6 pt-2">
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-3.5">
                <QrBadge
                  code={`PULSECLUB|ATT:${attNo}|DOS:${application.referenceCode}|NOM:${application.fullName}|CLUB:${club.name}|ASSUR:${application.insurancePolicyNumber}`}
                  size={168}
                />
                <div className="text-xs leading-relaxed text-[#4C6570] max-w-[210px]">
                  <p className="font-bold text-[#1E223D]">Contrôle d’authenticité</p>
                  <p className="font-mono text-[11px] mt-0.5">{attNo}</p>
                  <p className="mt-1">
                    QR code vérifiable à l’accueil ou lors de tout tournoi officiel.
                  </p>
                </div>
              </div>

              {/* Official Club Circular Seal Stamp */}
              <div className="flex items-end gap-5">
                <div className="flex flex-col items-center justify-center rounded-full border-2 border-dashed border-[#1E223D]/45 h-24 w-24 text-center -rotate-6">
                  <Award className="h-5 w-5 text-[#E04413]" />
                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#1E223D] mt-0.5 leading-tight px-2">
                    Cachet Officiel
                  </span>
                  <span className="text-[11px] font-mono text-[#1E223D]/80">{club.city}</span>
                </div>

                <div className="text-right min-w-[140px]">
                  <p className="text-[11px] uppercase tracking-wider text-[#6A6D85]">
                    Pour la direction
                  </p>
                  <p className="mt-3 font-display text-base italic font-bold text-[#1E223D]">
                    {application.reviewedBy || club.managerName}
                  </p>
                  <div className="mt-1 border-t border-[#1E223D]/30 pt-1 text-[11px] text-[#6A6D85]">
                    {club.name} · Direction
                  </div>
                </div>
              </div>
            </div>

            {/* Legal Privacy Footer */}
            <div className="border-t border-[#1E223D]/10 pt-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11px] text-[#607A85]">
              <span>
                Document confidentiel — Conformité protection des données (Loi 18-07). Usage strictement administratif et sportif.
              </span>
              <span className="font-mono shrink-0">{club.phone}</span>
            </div>
          </div>
        </article>
      </div>
    </Modal>
  );
}

const STATUS_STYLE = {
  en_attente: { label: 'En attente', cls: 'bg-apricot-100 text-[#C8380B]' },
  en_revue: { label: 'En revue', cls: 'bg-petrol-100 text-petrol-800' },
  valide: { label: 'Validé & Certifié', cls: 'bg-emerald-100 text-emerald-800' },
  refuse: { label: 'Refusé', cls: 'bg-rose-100 text-rose-800' },
};

export function EnrollmentView({
  db,
  role,
  activeClubId,
  activeMemberId,
  userEmail,
  initialClubId,
  onConsumeInitialClub,
  reviewerName,
  onSubmitEnrollment,
  onReviewEnrollment,
  onOpenMembershipRequest,
  onClubReviewMembershipRequest,
  onCoachReviewMembershipRequest,
}: EnrollmentViewProps) {
  const disciplineOptions = useDisciplineCatalog();
  const isStaff = role === 'admin' || role === 'club';
  const enrollments = db.enrollments || [];
  const activeMember = activeMemberId
    ? db.members.find((m) => m.id === activeMemberId)
    : undefined;
  const scopedClubId =
    role === 'club' ? activeClubId || db.settings.activeClubManagerId : undefined;

  const [tab, setTab] = useState<'form' | 'queue'>(isStaff ? 'queue' : 'form');
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [statusFilter, setStatusFilter] = useState<'all' | EnrollmentApplication['status']>('all');
  const [attestationTarget, setAttestationTarget] = useState<EnrollmentApplication | null>(null);
  const [reviewTarget, setReviewTarget] = useState<EnrollmentApplication | null>(null);
  const [rejectReason, setRejectReason] = useState('');

  // Step 1: Personal, Plan & Insurance
  const [fullName, setFullName] = useState(role === 'client' && activeMember ? activeMember.fullName : '');
  const [email, setEmail] = useState(role === 'client' && activeMember ? activeMember.email : '');
  const [phone, setPhone] = useState(role === 'client' && activeMember ? activeMember.phone : '');
  const [birthDate, setBirthDate] = useState('1998-06-15');
  const [gender, setGender] = useState<MemberGender>(
    role === 'client' && activeMember?.gender ? activeMember.gender : 'homme'
  );
  const [emergencyContact, setEmergencyContact] = useState(
    role === 'client' && activeMember ? activeMember.emergencyContact : ''
  );
  const { clubs: availableClubs } = useMergedClubs(db.clubs);
  const [clubId, setClubId] = useState(
    initialClubId ||
      (role === 'client' && activeMember ? activeMember.clubId : availableClubs[0]?.id || '')
  );
  useSyncClubId(
    availableClubs,
    clubId,
    setClubId,
    initialClubId || (role === 'client' && activeMember ? activeMember.clubId : undefined)
  );

  useEffect(() => {
    if (!initialClubId) return;
    setClubId(initialClubId);
    setTab('form');
    setStep(1);
    onConsumeInitialClub?.();
  }, [initialClubId, onConsumeInitialClub]);

  const [disciplines, setDisciplines] = useState<Discipline[]>(
    role === 'client' && activeMember ? activeMember.disciplines : []
  );

  const createdDisciplines = disciplineOptions;
  const [planType, setPlanType] = useState<MembershipPlanType>(
    role === 'client' && activeMember ? activeMember.planType : 'trimestriel'
  );
  const availablePlans = useMemo(() => getAvailableMembershipPlans(db.plans), [db.plans]);
  const effectivePlanType = availablePlans.some((plan) => plan.id === planType)
    ? planType
    : availablePlans[0].id;
  const [insuranceIncluded, setInsuranceIncluded] = useState(true);
  const [insurancePlan, setInsurancePlan] = useState<
    'basique_rc' | 'confort_corporelle' | 'premium_competition'
  >('confort_corporelle');

  // Step 2: Documents picker
  const [documents, setDocuments] = useState<EnrollmentDocument[]>([]);

  // Step 3: Selfie verification stepper
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const [selfieDataUrl, setSelfieDataUrl] = useState<string | undefined>(undefined);
  const [selfieMethod, setSelfieMethod] = useState<'camera' | 'upload' | undefined>(undefined);

  // Step 4: Privacy clauses consent
  const [consents, setConsents] = useState({
    dataProcessing: false,
    biometricSelfie: false,
    medicalInsurance: false,
    clubRules: false,
  });
  const [expandedClause, setExpandedClause] = useState<string | null>('dataProcessing');
  const [formError, setFormError] = useState('');

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  };

  useEffect(() => {
    return () => stopCamera();
  }, []);

  const startCamera = async () => {
    setCameraError('');
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setCameraError('Caméra indisponible dans ce navigateur. Utilisez l’import photo ci-dessous.');
        return;
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
      });
      streamRef.current = stream;
      setCameraActive(true);
      window.setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          void videoRef.current.play();
        }
      }, 60);
    } catch {
      setCameraError('Autorisation caméra refusée ou absente. Importez votre selfie depuis la galerie.');
    }
  };

  const captureSelfie = () => {
    const video = videoRef.current;
    if (!video) return;
    const canvas = document.createElement('canvas');
    canvas.width = 480;
    canvas.height = 480;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const vw = video.videoWidth || 480;
    const vh = video.videoHeight || 480;
    const side = Math.min(vw, vh);
    const sx = (vw - side) / 2;
    const sy = (vh - side) / 2;
    ctx.drawImage(video, sx, sy, side, side, 0, 0, 480, 480);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.8);
    setSelfieDataUrl(dataUrl);
    setSelfieMethod('camera');
    stopCamera();
    canvas.toBlob(
      (blob) => {
        if (!blob) return;
        const file = new File([blob], `selfie-${Date.now()}.jpg`, { type: 'image/jpeg' });
        void uploadMediaWithFallback(file, 'enrollments', {
          ownerId: fullName || email || 'member',
          maxFallbackBytes: 1024 * 1024,
        })
          .then((res) => {
            if (res.url) setSelfieDataUrl(res.url);
          })
          .catch(() => {
            // Keep instant local capture preview
          });
      },
      'image/jpeg',
      0.8
    );
  };

  const handleSelfieUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    void uploadMediaWithFallback(file, 'enrollments', {
      ownerId: fullName || email || 'member',
      maxFallbackBytes: 1024 * 1024,
    })
      .then((res) => {
        if (res.url) {
          setSelfieDataUrl(res.url);
          setSelfieMethod('upload');
          stopCamera();
        }
      })
      .catch(() => {
        // Keep previous selfie if upload fails
      });
  };

  const handleDocPick = (
    kind: EnrollmentDocKind,
    label: string,
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const saveDoc = (url?: string) => {
      const nextDoc: EnrollmentDocument = {
        kind,
        label,
        fileName: file.name,
        fileSizeKb: Math.max(1, Math.round(file.size / 1024)),
        mimeType: file.type || 'application/octet-stream',
        dataUrl: url,
        uploadedAt: new Date().toISOString(),
      };
      setDocuments((prev) => [...prev.filter((d) => d.kind !== kind), nextDoc]);
    };
    void uploadMediaWithFallback(file, 'enrollments', {
      ownerId: fullName || email || 'member',
      allowPdf: true,
      maxFallbackBytes: 350 * 1024,
    })
      .then((res) => saveDoc(res.url || undefined))
      .catch(() => saveDoc(undefined));
  };

  const computeAge = (iso: string) => {
    const dob = new Date(iso);
    if (Number.isNaN(dob.getTime())) return 25;
    const diff = Date.now() - dob.getTime();
    return Math.max(10, Math.floor(diff / (365.25 * 24 * 60 * 60 * 1000)));
  };

  const requiredDocsPresent = DOC_SLOTS.filter((s) => s.required).every((slot) =>
    documents.some((d) => d.kind === slot.kind)
  );
  const allConsentsAccepted =
    consents.dataProcessing &&
    consents.biometricSelfie &&
    consents.medicalInsurance &&
    consents.clubRules;

  const canAdvanceFromStep = (s: 1 | 2 | 3 | 4) => {
    if (s === 1) return Boolean(fullName.trim() && phone.trim() && email.trim() && disciplines.length > 0);
    if (s === 2) return requiredDocsPresent;
    if (s === 3) return Boolean(selfieDataUrl);
    return false;
  };

  const handleSubmit = () => {
    setFormError('');
    if (!availablePlans.length || !effectivePlanType) {
      setFormError('Aucune formule d’abonnement valide n’est disponible. Réessayez après l’initialisation des formules.');
      return;
    }
    if (!requiredDocsPresent) {
      setFormError('Veuillez joindre les 3 pièces obligatoires du dossier.');
      setStep(2);
      return;
    }
    if (!selfieDataUrl) {
      setFormError('Veuillez effectuer la vérification selfie avant l’envoi.');
      setStep(3);
      return;
    }
    if (!allConsentsAccepted) {
      setFormError('Toutes les clauses de confidentialité doivent être acceptées.');
      return;
    }

    onSubmitEnrollment({
      memberId: role === 'client' ? activeMember?.id : undefined,
      fullName: fullName.trim(),
      email: email.trim(),
      phone: phone.trim(),
      birthDate,
      age: computeAge(birthDate),
      gender,
      emergencyContact: emergencyContact.trim() || phone.trim(),
      clubId,
      disciplines,
      planType: effectivePlanType,
      insuranceIncluded,
      insurancePlan,
      documents,
      selfieDataUrl,
      selfieVerifiedAt: new Date().toISOString(),
      selfieMethod: selfieMethod || 'upload',
      privacyConsents: {
        ...consents,
        acceptedAt: new Date().toISOString(),
      },
    });

    setStep(1);
    setDocuments([]);
    setSelfieDataUrl(undefined);
    setConsents({
      dataProcessing: false,
      biometricSelfie: false,
      medicalInsurance: false,
      clubRules: false,
    });
    setTab('queue');
  };

  const filteredQueue = useMemo(() => {
    const normalizedEmail = (userEmail || activeMember?.email || '').trim().toLowerCase();
    const base =
      role === 'admin'
        ? enrollments
        : role === 'club'
        ? scopedClubId
          ? enrollments.filter((e) => e.clubId === scopedClubId)
          : []
        : enrollments.filter((e) => {
            if (activeMember?.id && e.memberId && e.memberId === activeMember.id) {
              return true;
            }
            if (normalizedEmail && e.email && e.email.trim().toLowerCase() === normalizedEmail) {
              return true;
            }
            return false;
          });
    return base.filter((e) => (statusFilter === 'all' ? true : e.status === statusFilter));
  }, [enrollments, role, scopedClubId, activeMember, userEmail, statusFilter]);

  const clubMap = useMemo(
    () => Object.fromEntries(db.clubs.map((c) => [c.id, c.name])),
    [db.clubs]
  );

  const selectedPlan = getPlanById(availablePlans, effectivePlanType);
  const selectedIns = INSURANCE_PLANS.find((p) => p.id === insurancePlan);
  const estimatedTotal =
    (selectedPlan?.price || 0) + (insuranceIncluded ? selectedIns?.annualPriceDzd || 0 : 0);

  return (
    <div className="space-y-6 w-full min-w-0">
      {/* Hero Banner */}
      <div className="card-petrol rounded-[28px] p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-2 min-w-0">
            <p className="text-xs font-semibold text-apricot-400">
              Procédure certifiée · Dossier + Selfie + Assurance + Confidentialité
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-white leading-tight [text-wrap:balance]">
              Inscriptions, Assurance &amp; <span className="text-apricot-400">Attestations</span>
            </h1>
            <p className="text-sm text-white/80 max-w-2xl">
              Toute inscription et souscription d’assurance passe par le dépôt sécurisé des pièces justificatives, la vérification selfie et l’acceptation des clauses de confidentialité. Une fois validée par le club, l’attestation officielle A4 est générée automatiquement.
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2 rounded-2xl bg-white/10 p-1.5 self-start sm:self-center">
            <button
              type="button"
              onClick={() => setTab('form')}
              className={`min-h-[40px] rounded-xl px-4 text-xs font-bold whitespace-nowrap cursor-pointer transition-colors ${
                tab === 'form' ? 'bg-apricot-500 text-petrol-950' : 'text-white hover:bg-white/10'
              }`}
            >
              Nouveau dossier
            </button>
            <button
              type="button"
              onClick={() => setTab('queue')}
              className={`min-h-[40px] rounded-xl px-4 text-xs font-bold whitespace-nowrap cursor-pointer transition-colors ${
                tab === 'queue' ? 'bg-apricot-500 text-petrol-950' : 'text-white hover:bg-white/10'
              }`}
            >
              {isStaff ? `Validation (${enrollments.length})` : `Mes dossiers (${enrollments.length})`}
            </button>
          </div>
        </div>
        {onOpenMembershipRequest && (
          <div className="mt-4 pt-4 border-t border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <p className="text-xs text-white/80">
              Besoin d’intégrer un créneau précis ou d’être suivi par un coach personnel ?
            </p>
            <button
              type="button"
              onClick={onOpenMembershipRequest}
              className="btn-amber shrink-0 self-start sm:self-auto inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-apricot-500 px-4 text-xs font-bold text-petrol-950 hover:bg-apricot-400 cursor-pointer"
            >
              <UserCheck className="h-3.5 w-3.5" />
              <span>Demande Créneau / Coach</span>
            </button>
          </div>
        )}
      </div>

      {isStaff && onClubReviewMembershipRequest && onCoachReviewMembershipRequest && (
        <MembershipRequestsQueue
          db={db}
          scope={role === 'admin' ? 'admin' : 'club'}
          activeClubId={scopedClubId}
          activeCoachId={db.settings.activeCoachId}
          onClubReview={onClubReviewMembershipRequest}
          onCoachReview={onCoachReviewMembershipRequest}
        />
      )}

      {/* Stepper Enrollment Form */}
      {tab === 'form' && (
        <div className="card-porcelain rounded-[28px] p-4 sm:p-6 space-y-6 min-w-0">
          {/* 4-Step Progress Bar (scrollable safe on tiny mobile) */}
          <div className="grid grid-cols-4 gap-2 sm:gap-3">
            {[
              { n: 1 as const, label: 'Profil', icon: FileText },
              { n: 2 as const, label: 'Dossier', icon: Upload },
              { n: 3 as const, label: 'Selfie', icon: Camera },
              { n: 4 as const, label: 'Clauses', icon: Lock },
            ].map((s) => {
              const Icon = s.icon;
              const active = step === s.n;
              const done = step > s.n;
              return (
                <button
                  key={s.n}
                  type="button"
                  onClick={() => (s.n <= step ? setStep(s.n) : undefined)}
                  className={`flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-2 rounded-2xl p-2.5 sm:px-3 sm:py-3 text-xs font-bold transition-colors cursor-pointer min-w-0 ${
                    active
                      ? 'bg-petrol-800 text-white'
                      : done
                      ? 'bg-apricot-100 text-petrol-900 dark:bg-apricot-500/20 dark:text-apricot-200'
                      : 'bg-petrol-50 text-petrol-600 dark:bg-white/5 dark:text-slate-400'
                  }`}
                >
                  {done ? (
                    <Check className="h-4 w-4 text-apricot-600 shrink-0" />
                  ) : (
                    <Icon className={`h-4 w-4 shrink-0 ${active ? 'text-apricot-400' : ''}`} />
                  )}
                  <span className="truncate text-[11px] sm:text-xs">
                    {s.n}. {s.label}
                  </span>
                </button>
              );
            })}
          </div>

          {formError && (
            <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-800">
              {formError}
            </div>
          )}

          {/* STEP 1: Profile + Plan + Insurance */}
          {step === 1 && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2, ease: EASE_SMOOTH }}
              className="space-y-5"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                <div>
                  <label className="field-label">Nom complet *</label>
                  <input
                    type="text"
                    autoComplete="name"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Ex. Yacine Mansouri"
                    className="field-input"
                  />
                </div>
                <div>
                  <label className="field-label">Email *</label>
                  <input
                    type="email"
                    inputMode="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="yacine@mail.dz"
                    className="field-input"
                  />
                </div>
                <div>
                  <label className="field-label">Téléphone *</label>
                  <input
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+213 550 00 00 00"
                    className="field-input"
                  />
                </div>
                <div>
                  <DatePickerField
                    id="enr-birthdate"
                    label="Date de naissance"
                    value={birthDate}
                    onChange={setBirthDate}
                    maxIso={new Date().toISOString().slice(0, 10)}
                    showYearSelector
                    showQuickShortcuts={false}
                  />
                </div>
                <div>
                  <label className="field-label">Genre</label>
                  <select
                    value={gender}
                    onChange={(e) => setGender(e.target.value as MemberGender)}
                    className="field-select"
                  >
                    <option value="homme">Homme</option>
                    <option value="femme">Femme</option>
                  </select>
                </div>
                <div>
                  <label className="field-label">Contact d’urgence</label>
                  <input
                    type="text"
                    autoComplete="off"
                    value={emergencyContact}
                    onChange={(e) => setEmergencyContact(e.target.value)}
                    placeholder="Nom & téléphone"
                    className="field-input"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="field-label">Club</label>
                  <select
                    value={clubId}
                    onChange={(e) => setClubId(e.target.value)}
                    className="field-select"
                  >
                    {availableClubs.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} ({c.city})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="field-label">Formule d’abonnement</label>
                  <select
                    value={effectivePlanType}
                    onChange={(e) => setPlanType(e.target.value as MembershipPlanType)}
                    className="field-select"
                  >
                    {availablePlans.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.label} — {formatCurrency(p.price, db.settings.currency)} ({p.durationDays} j)
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="field-label">Disciplines souhaitées *</label>
                <div className="flex flex-wrap gap-2">
                  {createdDisciplines.map((d) => {
                    const active = disciplines.includes(d);
                    return (
                      <button
                        key={d}
                        type="button"
                        onClick={() =>
                          setDisciplines((prev) =>
                            prev.includes(d) ? prev.filter((x) => x !== d) : [...prev, d]
                          )
                        }
                        className={`min-h-[38px] rounded-full px-3.5 text-xs font-bold cursor-pointer transition-colors ${
                          active
                            ? 'bg-petrol-800 text-white'
                            : 'bg-petrol-50 text-petrol-800 hover:bg-petrol-100 dark:bg-white/10 dark:text-slate-200'
                        }`}
                      >
                        {d}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Insurance Selector */}
              <div className="rounded-3xl bg-[#F4EAD7] p-4 sm:p-5 space-y-3 dark:bg-apricot-500/12">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="font-display text-sm sm:text-base font-bold text-petrol-900 dark:text-white">
                      Assurance sportive (RC &amp; Accidents corporels)
                    </h3>
                    <p className="text-xs text-petrol-700/80 dark:text-slate-300">
                      Protège l’adhérent pendant les entraînements et tournois officiels.
                    </p>
                  </div>
                  <label className="inline-flex items-center gap-2 text-xs font-bold text-petrol-900 dark:text-white cursor-pointer">
                    <input
                      type="checkbox"
                      checked={insuranceIncluded}
                      onChange={(e) => setInsuranceIncluded(e.target.checked)}
                      className="h-4 w-4 accent-[#1E223D]"
                    />
                    Inclure l’assurance
                  </label>
                </div>

                {insuranceIncluded && (
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    {INSURANCE_PLANS.map((ins) => {
                      const active = insurancePlan === ins.id;
                      return (
                        <button
                          key={ins.id}
                          type="button"
                          onClick={() => setInsurancePlan(ins.id)}
                          className={`rounded-2xl border p-3.5 text-left transition-all cursor-pointer ${
                            active
                              ? 'border-petrol-800 bg-petrol-800 text-white shadow-sm'
                              : 'border-petrol-200 bg-white text-petrol-900 hover:border-apricot-500 dark:bg-petrol-900 dark:text-white dark:border-white/15'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-display text-sm font-bold">{ins.label}</span>
                            <span className={`font-mono text-xs font-bold tabular-nums ${active ? 'text-apricot-400' : 'text-apricot-600'}`}>
                              {formatCurrency(ins.annualPriceDzd, db.settings.currency)}/an
                            </span>
                          </div>
                          <p className={`mt-1 text-[11px] ${active ? 'text-white/80' : 'text-petrol-600 dark:text-slate-300'}`}>
                            {ins.coverageSummary}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                )}

                <div className="flex items-center justify-between pt-2 border-t border-petrol-900/10 text-xs sm:text-sm">
                  <span className="font-medium text-petrol-800 dark:text-slate-200">
                    Estimation totale dossier (abonnement {insuranceIncluded ? '+ assurance' : 'seul'})
                  </span>
                  <span className="font-mono font-extrabold tabular-nums text-petrol-900 dark:text-apricot-400">
                    {formatCurrency(estimatedTotal, db.settings.currency)}
                  </span>
                </div>
              </div>
            </motion.div>
          )}

          {/* STEP 2: Document Dossier Picker */}
          {step === 2 && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2, ease: EASE_SMOOTH }}
              className="space-y-4"
            >
              <div>
                <h2 className="font-display text-lg font-bold text-petrol-900 dark:text-white">
                  Dépôt des pièces justificatives
                </h2>
                <p className="text-xs sm:text-sm text-petrol-700/80 dark:text-slate-300">
                  Importez vos documents directement depuis votre appareil (PDF, JPG ou PNG). Les 3 premiers documents sont obligatoires.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {DOC_SLOTS.map((slot) => {
                  const uploaded = documents.find((d) => d.kind === slot.kind);
                  return (
                    <label
                      key={slot.kind}
                      className={`group flex flex-col justify-between gap-3 rounded-2xl border-2 border-dashed p-4 transition-colors cursor-pointer ${
                        uploaded
                          ? 'border-emerald-500/60 bg-emerald-50/70 dark:bg-emerald-950/25'
                          : 'border-petrol-200 bg-petrol-50/50 hover:border-apricot-500 dark:border-white/15 dark:bg-white/5'
                      }`}
                    >
                      <input
                        type="file"
                        accept="image/*,.pdf"
                        onChange={(e) => handleDocPick(slot.kind, slot.label, e)}
                        className="sr-only"
                      />
                      <div className="flex items-start gap-3">
                        <div
                          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                            uploaded
                              ? 'bg-emerald-600 text-white'
                              : 'bg-white text-petrol-800 shadow-xs dark:bg-petrol-900 dark:text-apricot-400'
                          }`}
                        >
                          {uploaded ? (
                            <FileCheck2 className="h-5 w-5" />
                          ) : (
                            <Upload className="h-5 w-5" />
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-bold text-petrol-900 dark:text-white leading-snug">
                            {slot.label} {slot.required ? '*' : ''}
                          </p>
                          <p className="text-xs text-petrol-600 dark:text-slate-300 mt-0.5">
                            {uploaded
                              ? `${uploaded.fileName} (${uploaded.fileSizeKb} Ko)`
                              : slot.description}
                          </p>
                        </div>
                      </div>
                      {uploaded?.dataUrl && (
                        <img
referrerPolicy="no-referrer"                           src={uploaded.dataUrl}
                          alt={slot.label}
                          className="h-24 w-full rounded-xl object-cover"
                        />
                      )}
                      <span className="text-xs font-bold text-apricot-600">
                        {uploaded ? 'Remplacer le fichier' : 'Choisir un fichier'}
                      </span>
                    </label>
                  );
                })}
              </div>
            </motion.div>
          )}

          {/* STEP 3: Selfie Verification Stepper */}
          {step === 3 && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2, ease: EASE_SMOOTH }}
              className="space-y-4"
            >
              <div>
                <h2 className="font-display text-lg font-bold text-petrol-900 dark:text-white">
                  Vérification d’identité par selfie
                </h2>
                <p className="text-xs sm:text-sm text-petrol-700/80 dark:text-slate-300">
                  Placez votre visage dans le cadre ovale puis capturez un selfie net, ou importez une photo de face depuis votre galerie.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-center">
                <div className="relative mx-auto w-full max-w-xs aspect-square overflow-hidden rounded-[28px] bg-[#111324] ring-4 ring-apricot-500/25 flex items-center justify-center">
                  {selfieDataUrl ? (
                    <img
referrerPolicy="no-referrer"                       src={selfieDataUrl}
                      alt="Selfie vérifié"
                      className="h-full w-full object-cover"
                    />
                  ) : cameraActive ? (
                    <>
                      <video
                        ref={videoRef}
                        autoPlay
                        playsInline
                        muted
                        className="h-full w-full object-cover scale-x-[-1]"
                      />
                      <div className="pointer-events-none absolute inset-6 rounded-full border-2 border-dashed border-apricot-400" />
                    </>
                  ) : (
                    <div className="text-center p-6 space-y-2 text-white/80">
                      <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border-2 border-dashed border-apricot-400/70">
                        <UserCheck className="h-7 w-7 text-apricot-400" />
                      </div>
                      <p className="text-xs font-medium">
                        Aperçu selfie en attente
                      </p>
                    </div>
                  )}
                </div>

                <div className="space-y-3">
                  {cameraError && (
                    <p className="rounded-xl bg-apricot-100 p-3 text-xs font-medium text-petrol-900">
                      {cameraError}
                    </p>
                  )}

                  {!cameraActive ? (
                    <button
                      type="button"
                      onClick={startCamera}
                      className="btn-amber w-full inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full bg-apricot-500 px-5 text-sm font-bold text-petrol-950 cursor-pointer"
                    >
                      <Camera className="h-4 w-4" />
                      <span>{selfieDataUrl ? 'Reprendre via caméra' : 'Ouvrir la caméra selfie'}</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={captureSelfie}
                      className="btn-amber w-full inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full bg-apricot-500 px-5 text-sm font-bold text-petrol-950 cursor-pointer"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      <span>Capturer ce selfie</span>
                    </button>
                  )}

                  <label className="w-full inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full border border-petrol-300 bg-white px-5 text-sm font-bold text-petrol-900 hover:bg-petrol-50 cursor-pointer dark:bg-white/10 dark:text-white dark:border-white/20">
                    <Upload className="h-4 w-4" />
                    <span>Importer un selfie depuis l’appareil</span>
                    <input
                      type="file"
                      accept="image/*"
                      capture="user"
                      onChange={handleSelfieUpload}
                      className="sr-only"
                    />
                  </label>

                  {selfieDataUrl && (
                    <div className="flex items-center gap-2 text-xs font-bold text-emerald-700 dark:text-emerald-300 pt-1">
                      <CheckCircle2 className="h-4 w-4 shrink-0" />
                      <span>
                        Selfie enregistré ({selfieMethod === 'camera' ? 'caméra directe' : 'import fichier'}) — prêt pour l’étape finale.
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          )}

          {/* STEP 4: Confidentiality Clauses & Submit */}
          {step === 4 && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2, ease: EASE_SMOOTH }}
              className="space-y-4"
            >
              <div>
                <h2 className="font-display text-lg font-bold text-petrol-900 dark:text-white">
                  Clauses de confidentialité &amp; validation finale
                </h2>
                <p className="text-xs sm:text-sm text-petrol-700/80 dark:text-slate-300">
                  Veuillez lire et accepter chaque clause obligatoire avant de transmettre votre dossier à la direction du club.
                </p>
              </div>

              <div className="space-y-2.5">
                {PRIVACY_CLAUSES.map((clause) => {
                  const checked = consents[clause.id];
                  const expanded = expandedClause === clause.id;
                  return (
                    <div
                      key={clause.id}
                      className={`rounded-2xl border p-4 transition-colors ${
                        checked
                          ? 'border-petrol-800 bg-petrol-50/70 dark:border-apricot-400/50 dark:bg-white/8'
                          : 'border-petrol-200 bg-white dark:border-white/15 dark:bg-petrol-950/60'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <input
                          type="checkbox"
                          id={`clause-${clause.id}`}
                          checked={checked}
                          onChange={(e) =>
                            setConsents((prev) => ({
                              ...prev,
                              [clause.id]: e.target.checked,
                            }))
                          }
                          className="mt-0.5 h-5 w-5 shrink-0 accent-[#1E223D] cursor-pointer"
                        />
                        <div className="min-w-0 flex-1">
                          <label
                            htmlFor={`clause-${clause.id}`}
                            className="block text-sm font-bold text-petrol-900 dark:text-white cursor-pointer"
                          >
                            {clause.title}
                          </label>
                          <p className="text-xs text-petrol-600 dark:text-slate-300 mt-0.5">
                            {clause.summary}
                          </p>
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedClause(expanded ? null : clause.id)
                            }
                            className="mt-1.5 text-[11px] font-bold text-apricot-600 hover:underline cursor-pointer"
                          >
                            {expanded ? 'Masquer le détail légal' : 'Lire la clause complète'}
                          </button>
                          {expanded && (
                            <p className="mt-2 rounded-xl bg-white/80 dark:bg-black/20 p-3 text-xs leading-relaxed text-petrol-800 dark:text-slate-200">
                              {clause.detail}
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </motion.div>
          )}

          {/* Stepper Navigation Footer */}
          <div className="flex items-center justify-between gap-3 pt-4 border-t border-petrol-900/10 dark:border-white/10">
            <button
              type="button"
              disabled={step === 1}
              onClick={() => setStep((s) => (s > 1 ? ((s - 1) as 1 | 2 | 3 | 4) : s))}
              className="inline-flex min-h-[46px] items-center gap-1.5 rounded-full border border-petrol-200 px-4 text-xs sm:text-sm font-bold text-petrol-800 disabled:opacity-40 cursor-pointer dark:border-white/15 dark:text-white"
            >
              <ChevronLeft className="h-4 w-4" />
              <span>Précédent</span>
            </button>

            {step < 4 ? (
              <button
                type="button"
                disabled={!canAdvanceFromStep(step)}
                onClick={() => {
                  setFormError('');
                  setStep((s) => (s < 4 ? ((s + 1) as 1 | 2 | 3 | 4) : s));
                }}
                className="btn-amber inline-flex min-h-[46px] items-center gap-1.5 rounded-full bg-apricot-500 px-6 text-xs sm:text-sm font-bold text-petrol-950 disabled:opacity-45 cursor-pointer"
              >
                <span>Étape suivante</span>
                <ChevronRight className="h-4 w-4" />
              </button>
            ) : (
              <button
                type="button"
                disabled={!allConsentsAccepted}
                onClick={handleSubmit}
                className="btn-amber inline-flex min-h-[46px] items-center gap-2 rounded-full bg-apricot-500 px-6 text-xs sm:text-sm font-bold text-petrol-950 disabled:opacity-45 cursor-pointer"
              >
                <ShieldCheck className="h-4 w-4" />
                <span>Soumettre le dossier</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* Validation Queue / My Dossiers */}
      {tab === 'queue' && (
        <div className="space-y-4 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            {(['all', 'en_attente', 'en_revue', 'valide', 'refuse'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`min-h-[38px] rounded-full px-4 text-xs font-bold cursor-pointer transition-colors ${
                  statusFilter === st
                    ? 'bg-petrol-800 text-white'
                    : 'bg-white border border-petrol-200 text-petrol-800 hover:bg-petrol-50 dark:bg-petrol-900 dark:text-slate-200 dark:border-white/10'
                }`}
              >
                {st === 'all' ? 'Tous' : STATUS_STYLE[st].label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 min-w-0">
            {filteredQueue.length === 0 ? (
              <div className="card-porcelain col-span-full rounded-3xl p-10 text-center text-sm text-petrol-600">
                Aucun dossier trouvé pour ce filtre.
              </div>
            ) : (
              filteredQueue.map((item) => {
                const st = STATUS_STYLE[item.status];
                const ins = INSURANCE_PLANS.find((p) => p.id === item.insurancePlan);
                return (
                  <article
                    key={item.id}
                    className="card-porcelain rounded-[26px] p-4 sm:p-5 space-y-4 min-w-0"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <img
referrerPolicy="no-referrer"                           src={
                            item.selfieDataUrl ||
                            getMemberAvatar({ gender: item.gender })
                          }
                          alt={item.fullName}
                          className="h-12 w-12 shrink-0 rounded-full object-cover ring-2 ring-apricot-400/70"
                        />
                        <div className="min-w-0">
                          <h3 className="font-display text-base font-bold text-petrol-900 dark:text-white truncate">
                            {item.fullName}
                          </h3>
                          <p className="text-xs text-petrol-600 dark:text-slate-300 truncate">
                            {item.referenceCode} · {(clubMap[item.clubId] || '').replace('PulseClub ', '')}
                          </p>
                        </div>
                      </div>
                      <span className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold ${st.cls}`}>
                        {st.label}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5 text-xs">
                      <div className="rounded-xl bg-petrol-50 p-2.5 dark:bg-white/5">
                        <p className="text-[11px] font-semibold text-petrol-600 dark:text-slate-400">
                          Pièces &amp; Selfie
                        </p>
                        <p className="font-bold text-petrol-900 dark:text-white mt-0.5">
                          {item.documents.length} doc(s) · {item.selfieVerifiedAt ? 'Selfie OK' : 'Manquant'}
                        </p>
                      </div>
                      <div className="rounded-xl bg-[#F4EAD7] p-2.5 dark:bg-apricot-500/12">
                        <p className="text-[11px] font-semibold text-petrol-700 dark:text-apricot-200">
                          Assurance
                        </p>
                        <p className="font-bold text-petrol-900 dark:text-white mt-0.5 truncate">
                          {item.insuranceIncluded ? ins?.label || 'Active' : 'Non souscrite'}
                        </p>
                      </div>
                    </div>

                    {item.rejectionReason && (
                      <p className="rounded-xl bg-rose-50 px-3 py-2 text-xs text-rose-800">
                        Motif du refus : {item.rejectionReason}
                      </p>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-petrol-900/8 dark:border-white/10">
                      <span className="inline-flex items-center gap-1 text-[11px] text-petrol-600 dark:text-slate-400">
                        <Clock className="h-3.5 w-3.5" />
                        Déposé le {formatDateShort(item.submittedAt.slice(0, 10))}
                      </span>

                      <div className="flex flex-wrap items-center gap-2">
                        {item.status === 'valide' && (
                          <button
                            type="button"
                            onClick={() => setAttestationTarget(item)}
                            className="btn-amber inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-apricot-500 px-3.5 text-xs font-bold text-petrol-950 cursor-pointer"
                          >
                            <Printer className="h-3.5 w-3.5" />
                            <span>Attestation officielle</span>
                          </button>
                        )}
                        {isStaff && item.status !== 'valide' && (
                          <button
                            type="button"
                            onClick={() => {
                              setReviewTarget(item);
                              setRejectReason('');
                            }}
                            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-petrol-800 px-3.5 text-xs font-bold text-white cursor-pointer"
                          >
                            <ShieldCheck className="h-3.5 w-3.5 text-apricot-400" />
                            <span>Examiner &amp; valider</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* Club Validation Review Modal */}
      <Modal
        open={Boolean(reviewTarget)}
        onClose={() => setReviewTarget(null)}
        title={`Examen du dossier · ${reviewTarget?.fullName || ''}`}
        subtitle={`Vérifiez les pièces, le selfie et les clauses de confidentialité avant décision`}
        maxWidth="max-w-2xl"
      >
        {reviewTarget && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-start">
              <div className="sm:col-span-1 text-center">
                {reviewTarget.selfieDataUrl ? (
                  <img
referrerPolicy="no-referrer"                     src={reviewTarget.selfieDataUrl}
                    alt={reviewTarget.fullName}
                    className="mx-auto h-32 w-32 rounded-2xl object-cover ring-2 ring-petrol-200"
                  />
                ) : (
                  <div className="mx-auto flex h-32 w-32 items-center justify-center rounded-2xl bg-[#F4EAD7] text-petrol-900 font-display text-2xl font-bold">
                    <UserCheck className="h-10 w-10 text-petrol-700" />
                  </div>
                )}
                <p className="mt-1.5 text-[11px] font-semibold text-petrol-700">
                  Selfie {reviewTarget.selfieMethod === 'camera' ? 'caméra' : 'upload'}
                </p>
              </div>
              <div className="sm:col-span-2 space-y-2 text-xs">
                <p className="font-bold text-petrol-900 dark:text-white">
                  Pièces jointes ({reviewTarget.documents.length})
                </p>
                {reviewTarget.documents.map((doc) => (
                  <div
                    key={doc.kind}
                    className="flex items-center justify-between gap-2 rounded-xl bg-petrol-50 px-3 py-2 dark:bg-white/5"
                  >
                    <span className="font-medium truncate">{doc.label}</span>
                    <span className="font-mono text-[11px] text-petrol-600 shrink-0">
                      {doc.fileName}
                    </span>
                  </div>
                ))}
                <div className="rounded-xl bg-emerald-50 px-3 py-2 text-emerald-800 font-semibold flex items-center gap-1.5">
                  <Lock className="h-3.5 w-3.5 shrink-0" />
                  4/4 clauses de confidentialité acceptées ({formatDateShort(reviewTarget.privacyConsents.acceptedAt.slice(0, 10))})
                </div>
              </div>
            </div>

            <div>
              <label className="field-label">Motif (uniquement en cas de refus)</label>
              <input
                type="text"
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                placeholder="Ex. Certificat médical illisible ou expiré"
                className="field-input"
              />
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  onReviewEnrollment(
                    reviewTarget.id,
                    'refuse',
                    rejectReason.trim() || 'Pièce justificative à renouveler.'
                  );
                  setReviewTarget(null);
                }}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-rose-50 px-4 text-xs font-bold text-rose-700 hover:bg-rose-100 cursor-pointer"
              >
                <XCircle className="h-4 w-4" />
                <span>Refuser</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onReviewEnrollment(reviewTarget.id, 'en_revue');
                  setReviewTarget(null);
                }}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-petrol-100 px-4 text-xs font-bold text-petrol-900 cursor-pointer"
              >
                <Clock className="h-4 w-4" />
                <span>Mettre en revue</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onReviewEnrollment(reviewTarget.id, 'valide');
                  setReviewTarget(null);
                }}
                className="btn-amber inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-apricot-500 px-5 text-xs font-bold text-petrol-950 cursor-pointer"
              >
                <CheckCircle2 className="h-4 w-4" />
                <span>Approuver &amp; émettre attestation</span>
              </button>
            </div>
            <p className="text-[11px] text-petrol-600/80 text-right">
              Validation signée par : <strong>{reviewerName}</strong>
            </p>
          </div>
        )}
      </Modal>

      {/* Official Printable Attestation Modal */}
      <AttestationModal
        application={attestationTarget}
        db={db}
        onClose={() => setAttestationTarget(null)}
      />

    </div>
  );
}
