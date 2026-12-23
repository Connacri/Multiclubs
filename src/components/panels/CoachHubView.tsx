import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Briefcase,
  Building2,
  CalendarClock,
  CheckCircle2,
  Download,
  Eye,
  FileText,
  Megaphone,
  Paperclip,
  Send,
  Sparkles,
  Trash2,
  Upload,
  Users,
  XCircle,
} from 'lucide-react';
import type {
  CoachClubApplication,
  CoachDossierFile,
  CoachMasterclassProposal,
  CoachProfile,
  Discipline,
  PulseClubDatabase,
} from '../../types/pulseclub';
import { DEFAULT_COACHES } from '../../data/seedData';
import {
  findMatchingClubsForDiscipline,
  findMatchingMembersForDiscipline,
  validateCoachApplication,
  validateMasterclassProposal,
} from '../../utils/coachMarketplace';
import { getDisciplineColor } from '../../utils/disciplineColors';
import { formatCurrency, formatDateShort } from '../../utils/logic';
import { getClubLogo, getCoachAvatar } from '../../utils/seasons';
import { DatePickerField, TimeSlotField } from '../shared/FormWidgets';
import { FreshnessBadge, ModerationStatusPill } from '../shared/FreshnessBadge';
import { ProfileBanner } from '../shared/ProfileBanner';
import { isSafePreviewUrl } from '../shared/DocumentPreviewModal';
import { Modal } from '../shared/UiPrimitives';
import { useMergedClubs, useSyncClubId } from '../../hooks/useSyncClubId';
import {
  AnimatedWaveFillCard,
  HatchedSparkWidgetCard,
  PulseWaveMicroCard,
  SilhouetteProgressWidgetCard,
} from '../shared/EditorialWidgets';
import {
  MembershipRequestsQueue,
  type ClubReviewOptions,
} from '../shared/MembershipRequestsQueue';
import {
  filterRequestsForClub,
  filterRequestsForCoach,
} from '../../utils/membershipRequests';
import {
  getCoachAffiliationLabel,
  isCoachIndependant,
  parseCommaList,
} from '../../utils/coachProfile';
import { CoachServicesEditor } from './CoachServicesEditor';
import { WeeklyClubTimetable } from './WeeklyClubTimetable';
import { uploadMediaWithFallback } from '../../lib/supabaseStorage';
import { MediaImagePicker } from '../shared/MediaImagePicker';

import { useDisciplineCatalog } from '../../hooks/useDisciplineCatalog';
export interface SubmitCoachApplicationPayload {
  coachName: string;
  email: string;
  phone: string;
  clubId: string;
  proposedDisciplines: Discipline[];
  experienceYears: number;
  hourlyRateDzd: number;
  message: string;
  servicesProposed?: string;
  certifications?: string[];
  city?: string;
  availabilitySummary?: string;
  preferredDate?: string;
  preferredStartTime?: string;
  preferredEndTime?: string;
  dossierFiles: CoachDossierFile[];
}

export interface PublishMasterclassPayload {
  coachName: string;
  email: string;
  phone: string;
  title: string;
  discipline: Discipline;
  format: 'stage' | 'masterclass';
  date: string;
  startTime: string;
  endTime: string;
  priceDzd: number;
  capacity: number;
  locationNote: string;
  description: string;
  imageUrl?: string;
}

interface CoachHubViewProps {
  db: PulseClubDatabase;
  scopeRole: 'admin' | 'club' | 'coach';
  activeClubId?: string;
  activeCoachId?: string;
  userEmail?: string;
  onSubmitApplication: (payload: SubmitCoachApplicationPayload) => { ok: boolean; error?: string };
  onReviewApplication: (
    appId: string,
    status: 'acceptee' | 'refusee',
    reviewNote?: string
  ) => void;
  onPublishMasterclass: (payload: PublishMasterclassPayload) => { ok: boolean; error?: string };
  onToggleMasterclassInterestClub: (masterclassId: string, clubId: string) => void;
  onOpenAdsSpace?: () => void;
  onSaveCoachProfile?: (coach: CoachProfile) => void;
  onOpenCoachPublicProfile?: (coachId: string) => void;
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
  initialManagerTab?: 'applications' | 'suggestions' | 'requests' | null;
  initialCoachTab?: 'join' | 'profile' | 'slots' | 'masterclass' | 'requests' | null;
  onConsumeInitialTab?: () => void;
}

const MAX_INLINE_FILE_BYTES = 250 * 1024; // Keep localStorage safe

function readFileAsDataUrl(file: File): Promise<string | undefined> {
  return uploadMediaWithFallback(file, 'coaches', {
    allowPdf: true,
    maxFallbackBytes: MAX_INLINE_FILE_BYTES,
  })
    .then((res) => res.url || undefined)
    .catch(() => undefined);
}

export function CoachHubView({
  db,
  scopeRole,
  activeClubId,
  activeCoachId,
  userEmail,
  onSubmitApplication,
  onReviewApplication,
  onPublishMasterclass,
  onToggleMasterclassInterestClub,
  onOpenAdsSpace,
  onSaveCoachProfile,
  onOpenCoachPublicProfile,
  onClubReviewMembershipRequest,
  onCoachReviewMembershipRequest,
  initialManagerTab,
  initialCoachTab,
  onConsumeInitialTab,
}: CoachHubViewProps) {
  const disciplineOptions = useDisciplineCatalog();
  const coaches: CoachProfile[] = db.settings.isClearedEmpty
    ? db.coaches || []
    : Array.isArray(db.coaches)
    ? db.coaches
    : DEFAULT_COACHES;
  const activeClub =
    scopeRole === 'club'
      ? activeClubId
        ? db.clubs.find((c) => c.id === activeClubId)
        : undefined
      : db.clubs.find((c) => c.id === activeClubId) || db.clubs[0];
  const activeCoach =
    scopeRole === 'coach'
      ? activeCoachId
        ? coaches.find((c) => c.id === activeCoachId)
        : undefined
      : coaches.find((c) => c.id === activeCoachId) || coaches[0];
  const today = new Date().toISOString().slice(0, 10);

  const isCoach = scopeRole === 'coach';

  const [coachTab, setCoachTab] = useState<'join' | 'profile' | 'slots' | 'masterclass' | 'requests'>(
    initialCoachTab || 'join'
  );
  const [managerTab, setManagerTab] = useState<'applications' | 'suggestions' | 'requests'>(
    initialManagerTab || 'applications'
  );
  useEffect(() => {
    if (initialManagerTab) {
      setManagerTab(initialManagerTab);
      onConsumeInitialTab?.();
    }
  }, [initialManagerTab, onConsumeInitialTab]);
  useEffect(() => {
    if (initialCoachTab) {
      setCoachTab(initialCoachTab);
      onConsumeInitialTab?.();
    }
  }, [initialCoachTab, onConsumeInitialTab]);

  // Target club selector for coach timetable viewing & application
  const { clubs: availableClubs } = useMergedClubs(db.clubs);
  const [targetClubId, setTargetClubId] = useState<string>(activeClub?.id || availableClubs[0]?.id || '');
  useSyncClubId(availableClubs, targetClubId, setTargetClubId, activeClub?.id);

  // Application Form State
  const [appName, setAppName] = useState<string>(activeCoach?.name || '');
  const [appEmail, setAppEmail] = useState<string>(userEmail || activeCoach?.email || '');
  const [appPhone, setAppPhone] = useState<string>(activeCoach?.phone || '0550 ');
  const [appDisciplines, setAppDisciplines] = useState<Discipline[]>(
    activeCoach?.specialties || []
  );
  const [appExpYears, setAppExpYears] = useState<number>(activeCoach?.experienceYears ?? 3);
  const [appHourlyRate, setAppHourlyRate] = useState<number>(activeCoach?.hourlyRateDzd ?? 2500);
  const [appServicesProposed, setAppServicesProposed] = useState<string>('');
  const [appCertifications, setAppCertifications] = useState<string>(
    (activeCoach?.certifications || []).join(', ')
  );
  const [appCity, setAppCity] = useState<string>(activeCoach?.city || '');
  const [appAvailability, setAppAvailability] = useState<string>(
    activeCoach?.availabilitySummary || ''
  );
  const [appMessage, setAppMessage] = useState<string>('');
  const [prefDate, setPrefDate] = useState<string>('');
  const [prefStart, setPrefStart] = useState<string>('18:00');
  const [prefEnd, setPrefEnd] = useState<string>('19:00');
  const [dossierFiles, setDossierFiles] = useState<CoachDossierFile[]>([]);
  const [appFeedback, setAppFeedback] = useState<{ tone: 'ok' | 'error'; text: string } | null>(null);
  const dossierInputRef = useRef<HTMLInputElement | null>(null);

  // Masterclass / Stage Form State
  const [mcFormat, setMcFormat] = useState<'stage' | 'masterclass'>('masterclass');
  const [mcTitle, setMcTitle] = useState<string>('');
  const [mcDiscipline, setMcDiscipline] = useState<Discipline>(
    activeCoach?.specialties?.[0] || disciplineOptions[0] || ''
  );
  const [mcDate, setMcDate] = useState<string>(today);
  const [mcStart, setMcStart] = useState<string>('15:00');
  const [mcEnd, setMcEnd] = useState<string>('17:30');
  const [mcPrice, setMcPrice] = useState<number>(3500);
  const [mcCapacity, setMcCapacity] = useState<number>(16);
  const [mcLocation, setMcLocation] = useState<string>('Alger · Ouvert aux clubs partenaires');
  const [mcDescription, setMcDescription] = useState<string>('');
  const [mcImageUrl, setMcImageUrl] = useState<string | undefined>(undefined);
  const [mcFeedback, setMcFeedback] = useState<{ tone: 'ok' | 'error'; text: string } | null>(null);

  // Quick proposal modal when clicking a free slot on the horizontal timetable
  const [slotModalOpen, setSlotModalOpen] = useState(false);

  const selectedTargetClub = db.clubs.find((c) => c.id === targetClubId) || db.clubs[0];

  const targetClubEvents = useMemo(
    () => db.events.filter((e) => e.clubId === selectedTargetClub?.id),
    [db.events, selectedTargetClub]
  );

  const matchingClubsForMc = useMemo(
    () => findMatchingClubsForDiscipline(db.clubs, mcDiscipline),
    [db.clubs, mcDiscipline]
  );

  const matchingMembersForMc = useMemo(
    () => findMatchingMembersForDiscipline(db.members, mcDiscipline),
    [db.members, mcDiscipline]
  );

  const applications: CoachClubApplication[] = useMemo(() => {
    const list = db.coachApplications || [];
    if (scopeRole === 'club') {
      return activeClub ? list.filter((a) => a.clubId === activeClub.id) : [];
    }
    if (scopeRole === 'coach') {
      const myEmail = (userEmail || activeCoach?.email || '').trim().toLowerCase();
      const myName = (activeCoach?.name || '').trim().toLowerCase();
      return list.filter((a) => {
        if (myEmail && a.email && a.email.trim().toLowerCase() === myEmail) return true;
        if (myName && a.coachName && a.coachName.trim().toLowerCase() === myName) return true;
        return false;
      });
    }
    return list;
  }, [db.coachApplications, scopeRole, activeClub, userEmail, activeCoach]);

  const masterclasses: CoachMasterclassProposal[] = useMemo(() => {
    const list = db.masterclasses || [];
    if (scopeRole === 'club' && activeClub) {
      return list.filter((mc) =>
        activeClub.disciplines.some((d) => d.toLowerCase() === mc.discipline.toLowerCase())
      );
    }
    return list;
  }, [db.masterclasses, scopeRole, activeClub]);

  const toggleDiscipline = (disc: Discipline) => {
    setAppDisciplines((prev) =>
      prev.includes(disc) ? prev.filter((d) => d !== disc) : [...prev, disc]
    );
  };

  const handleDossierPick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    const loaded: CoachDossierFile[] = [];
    for (const file of files) {
      const dataUrl = await readFileAsDataUrl(file);
      loaded.push({
        name: file.name,
        type: file.type || 'application/octet-stream',
        sizeKb: Math.max(1, Math.round(file.size / 1024)),
        dataUrl,
      });
    }
    setDossierFiles((prev) => [...prev, ...loaded]);
    if (dossierInputRef.current) dossierInputRef.current.value = '';
  };

  const submitApplicationForm = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setAppFeedback(null);
    const selectedDisciplines = appDisciplines.filter((discipline) => disciplineOptions.includes(discipline));
    const check = validateCoachApplication({
      coachName: appName,
      phone: appPhone,
      clubId: targetClubId,
      proposedDisciplines: selectedDisciplines,
      hourlyRateDzd: appHourlyRate,
    });
    if (!check.ok) {
      setAppFeedback({ tone: 'error', text: check.error || 'Champs incomplets.' });
      return;
    }
    const res = onSubmitApplication({
      coachName: appName.trim(),
      email: appEmail.trim(),
      phone: appPhone.trim(),
      clubId: targetClubId,
      proposedDisciplines: appDisciplines,
      experienceYears: Math.max(0, appExpYears),
      hourlyRateDzd: Math.max(0, appHourlyRate),
      message: appMessage.trim(),
      servicesProposed: appServicesProposed.trim() || undefined,
      certifications: parseCommaList(appCertifications),
      city: appCity.trim() || undefined,
      availabilitySummary: appAvailability.trim() || undefined,
      preferredDate: prefDate || undefined,
      preferredStartTime: prefDate ? prefStart : undefined,
      preferredEndTime: prefDate ? prefEnd : undefined,
      dossierFiles,
    });
    if (!res.ok) {
      setAppFeedback({ tone: 'error', text: res.error || 'Envoi impossible.' });
      return;
    }
    setAppFeedback({
      tone: 'ok',
      text: `Demande envoyée à ${selectedTargetClub?.name || 'ce club'} avec ${dossierFiles.length} pièce(s) jointe(s).`,
    });
    setAppMessage('');
    setAppServicesProposed('');
    setDossierFiles([]);
    setSlotModalOpen(false);
  };

  const submitMasterclassForm = (e: React.FormEvent) => {
    e.preventDefault();
    setMcFeedback(null);
    if (!mcDiscipline || !disciplineOptions.includes(mcDiscipline)) {
      setMcFeedback({ tone: 'error', text: 'Sélectionnez une discipline active du catalogue.' });
      return;
    }
    const check = validateMasterclassProposal({
      title: mcTitle,
      coachName: appName || activeCoach?.name || 'Coach',
      date: mcDate,
      startTime: mcStart,
      endTime: mcEnd,
      capacity: mcCapacity,
      priceDzd: mcPrice,
      phone: appPhone,
    });
    if (!check.ok) {
      setMcFeedback({ tone: 'error', text: check.error || 'Vérifiez les champs.' });
      return;
    }
    const res = onPublishMasterclass({
      coachName: (appName || activeCoach?.name || 'Coach').trim(),
      email: (appEmail || activeCoach?.email || '').trim(),
      phone: appPhone.trim(),
      title: mcTitle.trim(),
      discipline: mcDiscipline,
      format: mcFormat,
      date: mcDate,
      startTime: mcStart,
      endTime: mcEnd,
      priceDzd: Math.max(0, mcPrice),
      capacity: Math.max(2, mcCapacity),
      locationNote: mcLocation.trim() || 'Ouvert aux clubs partenaires',
      description: mcDescription.trim() || `${mcFormat === 'masterclass' ? 'Masterclass' : 'Stage'} ${mcDiscipline} animé en indépendant.`,
      imageUrl: mcImageUrl,
    });
    if (!res.ok) {
      setMcFeedback({ tone: 'error', text: res.error || 'Publication impossible.' });
      return;
    }
    setMcFeedback({
      tone: 'ok',
      text: `Publié ! Annonce Ad activée automatiquement + suggéré à ${matchingClubsForMc.length} club(s) ${mcDiscipline} et ${matchingMembersForMc.length} adhérent(s).`,
    });
    setMcTitle('');
    setMcDescription('');
    setMcImageUrl(undefined);
  };

  const openSlotProposal = (isoDate: string, startTime: string) => {
    const startH = Number(startTime.split(':')[0] || 10);
    const endH = Math.min(23, startH + 1);
    setPrefDate(isoDate);
    setPrefStart(startTime);
    setPrefEnd(`${String(endH).padStart(2, '0')}:00`);
    setAppFeedback(null);
    setSlotModalOpen(true);
  };

  const pendingAppsCount = applications.filter((a) => a.status === 'en_attente').length;
  const pendingCoachingRequestsCount = useMemo(() => {
    const all = db.membershipCoachingRequests || [];
    if (scopeRole === 'coach') {
      return filterRequestsForCoach(all, activeCoach?.id).filter(
        (r) => r.status === 'en_attente' || r.status === 'en_attente_coach'
      ).length;
    }
    if (scopeRole === 'club') {
      return filterRequestsForClub(all, activeClub?.id).filter(
        (r) => r.status === 'en_attente'
      ).length;
    }
    return all.filter((r) => r.status === 'en_attente' || r.status === 'en_attente_coach').length;
  }, [db.membershipCoachingRequests, scopeRole, activeCoach?.id, activeClub?.id]);

  return (
    <div className="space-y-6">
      {/* Header */}
      {isCoach && activeCoach ? (
        <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
          <ProfileBanner
            tone={isCoachIndependant(activeCoach, db.clubs) ? 'coach_indep' : 'coach'}
            label={isCoachIndependant(activeCoach, db.clubs) ? 'Coach indépendant' : 'Coach rattaché'}
            affiliation={getCoachAffiliationLabel(activeCoach, db.clubs)}
            visibility={activeCoach.isPublic !== false ? 'public' : 'private'}
            visibilityLabel={activeCoach.isPublic !== false ? 'Fiche publique' : 'Espace privé'}
            size="hero"
          />
          <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-3 text-xs text-slate-600 dark:text-slate-300">
            <div className="flex flex-wrap items-center gap-2">
              <ModerationStatusPill status={activeCoach.status} />
              <FreshnessBadge
                label="Données"
                dateIso={activeCoach.lastUpdatedAt}
                thresholdDays={db.settings.monthlyWarningDaysThreshold || 30}
              />
              <FreshnessBadge
                label="Planning"
                dateIso={activeCoach.scheduleUpdatedAt}
                thresholdDays={db.settings.monthlyWarningDaysThreshold || 30}
              />
            </div>
          </div>
        </div>
      ) : (
        <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
          <ProfileBanner
            tone={scopeRole === 'club' ? 'club' : 'admin'}
            label={scopeRole === 'club' ? 'Club sportif' : 'Administrateur'}
            affiliation={
              scopeRole === 'club'
                ? activeClub?.name || 'Gestion club'
                : 'Recrutement & Masterclasses réseau'
            }
            visibility="private"
            visibilityLabel="Espace privé"
            size="hero"
          />
        </div>
      )}

      {/* Animated Editorial Widgets — Real Coach & Recruitment Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4 min-w-0">
        <AnimatedWaveFillCard
          label="Candidatures actives"
          percent={
            applications.length === 0
              ? 18
              : Math.min(100, Math.round(((applications.length - pendingAppsCount) / Math.max(1, applications.length)) * 100))
          }
          subLabel={`${applications.length} dossier${applications.length > 1 ? 's' : ''}`}
          tone="orange"
        />
        <SilhouetteProgressWidgetCard
          title={isCoach ? 'Profil & visibilité' : 'Demandes traitées'}
          progressLabel={isCoach ? 'Disponibilité' : 'Progression'}
          percent={
            isCoach
              ? activeCoach?.isPublic !== false
                ? 88
                : 46
              : Math.max(15, 100 - pendingCoachingRequestsCount * 15)
          }
          icon={Users}
        />
        <HatchedSparkWidgetCard
          title="Masterclasses"
          value={`${masterclasses.length} publiée${masterclasses.length > 1 ? 's' : ''}`}
          points={[24, 38, 34, 52, 60, 74, Math.max(25, masterclasses.length * 18)]}
          icon={Sparkles}
          tone="dark"
        />
        <PulseWaveMicroCard
          value={String(pendingAppsCount + pendingCoachingRequestsCount)}
          unit="À traiter"
          points={[28, 54, 36, 72, 48, 82, 44, 66]}
        />
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-bold text-apricot-600 dark:text-apricot-400">
            {isCoach ? 'Espace Coach Indépendant & Recrutement' : 'Recrutement Coachs & Suggestions de Stages'}
          </p>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            {isCoach
              ? 'Intégrer un club & Proposer des stages'
              : 'Candidatures coachs & Masterclasses'}
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {isCoach
              ? 'Envoyez votre dossier via sélecteur de fichiers, repérez les créneaux libres dans le tableau club ou publiez un stage indépendant.'
              : 'Examinez les dossiers reçus et découvrez les stages/masterclasses suggérés selon vos disciplines.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          {isCoach && activeCoach && onOpenCoachPublicProfile && (
            <button
              type="button"
              onClick={() => onOpenCoachPublicProfile(activeCoach.id)}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-full border border-petrol-200 bg-white px-4 text-xs font-bold text-petrol-900 hover:bg-petrol-50 dark:border-white/15 dark:bg-slate-900 dark:text-slate-100 cursor-pointer whitespace-nowrap"
            >
              <Eye className="h-4 w-4 text-apricot-600" />
              <span>Ma fiche publique</span>
            </button>
          )}
          {onOpenAdsSpace && (
            <button
              type="button"
              onClick={onOpenAdsSpace}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-full border border-apricot-300 bg-apricot-50 px-4 text-xs font-bold text-petrol-900 hover:bg-apricot-100 dark:border-apricot-500/40 dark:bg-apricot-500/15 dark:text-apricot-200 cursor-pointer whitespace-nowrap"
            >
              <Megaphone className="h-4 w-4 text-apricot-600" />
              <span>Voir les pubs Ads</span>
            </button>
          )}
        </div>
      </div>

      {/* Role Tabs */}
      {isCoach ? (
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar rounded-2xl border border-slate-200 bg-white p-1.5 dark:border-slate-800 dark:bg-slate-900 w-fit max-w-full">
          <button
            type="button"
            onClick={() => setCoachTab('join')}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition whitespace-nowrap cursor-pointer ${
              coachTab === 'join'
                ? 'bg-petrol-800 text-white dark:bg-apricot-500 dark:text-petrol-950'
                : 'text-slate-600 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800'
            }`}
          >
            <Send className="h-3.5 w-3.5 shrink-0" />
            <span>Intégrer un club</span>
          </button>
          {onSaveCoachProfile && (
            <button
              type="button"
              onClick={() => setCoachTab('profile')}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition whitespace-nowrap cursor-pointer ${
                coachTab === 'profile'
                  ? 'bg-petrol-800 text-white dark:bg-apricot-500 dark:text-petrol-950'
                  : 'text-slate-600 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800'
              }`}
            >
              <Briefcase className="h-3.5 w-3.5 shrink-0" />
              <span>Ma fiche services</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setCoachTab('slots')}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition whitespace-nowrap cursor-pointer ${
              coachTab === 'slots'
                ? 'bg-petrol-800 text-white dark:bg-apricot-500 dark:text-petrol-950'
                : 'text-slate-600 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800'
            }`}
          >
            <CalendarClock className="h-3.5 w-3.5 shrink-0" />
            <span>Horaires dispos (Tableau)</span>
          </button>
          <button
            type="button"
            onClick={() => setCoachTab('masterclass')}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition whitespace-nowrap cursor-pointer ${
              coachTab === 'masterclass'
                ? 'bg-petrol-800 text-white dark:bg-apricot-500 dark:text-petrol-950'
                : 'text-slate-600 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800'
            }`}
          >
            <Sparkles className="h-3.5 w-3.5 shrink-0" />
            <span>Stage / Masterclass (Sans club)</span>
          </button>
          {onClubReviewMembershipRequest && onCoachReviewMembershipRequest && (
            <button
              type="button"
              onClick={() => setCoachTab('requests')}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition whitespace-nowrap cursor-pointer ${
                coachTab === 'requests'
                  ? 'bg-petrol-800 text-white dark:bg-apricot-500 dark:text-petrol-950'
                  : 'text-slate-600 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800'
              }`}
            >
              <Users className="h-3.5 w-3.5 shrink-0" />
              <span>Demandes adhérents ({pendingCoachingRequestsCount})</span>
            </button>
          )}
        </div>
      ) : (
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar rounded-2xl border border-slate-200 bg-white p-1.5 dark:border-slate-800 dark:bg-slate-900 w-fit max-w-full">
          <button
            type="button"
            onClick={() => setManagerTab('applications')}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition whitespace-nowrap cursor-pointer ${
              managerTab === 'applications'
                ? 'bg-petrol-800 text-white dark:bg-apricot-500 dark:text-petrol-950'
                : 'text-slate-600 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800'
            }`}
          >
            <FileText className="h-3.5 w-3.5 shrink-0" />
            <span>Candidatures ({pendingAppsCount})</span>
          </button>
          <button
            type="button"
            onClick={() => setManagerTab('suggestions')}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition whitespace-nowrap cursor-pointer ${
              managerTab === 'suggestions'
                ? 'bg-petrol-800 text-white dark:bg-apricot-500 dark:text-petrol-950'
                : 'text-slate-600 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800'
            }`}
          >
            <Sparkles className="h-3.5 w-3.5 shrink-0" />
            <span>Stages suggérés ({masterclasses.length})</span>
          </button>
          {onClubReviewMembershipRequest && onCoachReviewMembershipRequest && (
            <button
              type="button"
              onClick={() => setManagerTab('requests')}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition whitespace-nowrap cursor-pointer ${
                managerTab === 'requests'
                  ? 'bg-petrol-800 text-white dark:bg-apricot-500 dark:text-petrol-950'
                  : 'text-slate-600 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800'
              }`}
            >
              <Users className="h-3.5 w-3.5 shrink-0" />
              <span>Adhésions &amp; Coach ({pendingCoachingRequestsCount})</span>
            </button>
          )}
        </div>
      )}

      {/* === COACH VIEW: TAB 1 — DEMANDE D'INTÉGRATION === */}
      {isCoach && coachTab === 'join' && (
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
          <form
            onSubmit={submitApplicationForm}
            className="lg:col-span-3 rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4 dark:border-slate-800 dark:bg-slate-900"
          >
            <h2 className="font-display text-lg font-bold text-petrol-900 dark:text-white">
              Envoyer ma candidature à un club
            </h2>

            {appFeedback && (
              <div
                className={`rounded-2xl border px-4 py-3 text-xs font-semibold flex items-center gap-2 ${
                  appFeedback.tone === 'ok'
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200'
                    : 'border-rose-200 bg-rose-50 text-rose-900 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-200'
                }`}
              >
                {appFeedback.tone === 'ok' ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                ) : (
                  <AlertTriangle className="h-4 w-4 shrink-0" />
                )}
                <span>{appFeedback.text}</span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="ch-name" className="field-label">Nom complet *</label>
                <input
                  id="ch-name"
                  type="text"
                  value={appName}
                  onChange={(e) => setAppName(e.target.value)}
                  placeholder="Ex: Sofiane Haddad"
                  className="field-input"
                />
              </div>
              <div>
                <label htmlFor="ch-club" className="field-label">Club souhaité *</label>
                <select
                  id="ch-club"
                  value={targetClubId}
                  onChange={(e) => setTargetClubId(e.target.value)}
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
                <label htmlFor="ch-phone" className="field-label">Téléphone Algérie *</label>
                <input
                  id="ch-phone"
                  type="tel"
                  value={appPhone}
                  onChange={(e) => setAppPhone(e.target.value)}
                  placeholder="0550 12 34 56"
                  className="field-input"
                />
              </div>
              <div>
                <label htmlFor="ch-email" className="field-label">Email</label>
                <input
                  id="ch-email"
                  type="email"
                  value={appEmail}
                  onChange={(e) => setAppEmail(e.target.value)}
                  placeholder="coach@exemple.dz"
                  className="field-input"
                />
              </div>
              <div>
                <label htmlFor="ch-exp" className="field-label">Années d’expérience</label>
                <input
                  id="ch-exp"
                  type="number"
                  min={0}
                  max={40}
                  value={appExpYears}
                  onChange={(e) => setAppExpYears(Number(e.target.value) || 0)}
                  className="field-input font-mono tabular-nums"
                />
              </div>
              <div>
                <label htmlFor="ch-rate" className="field-label">Tarif souhaité / heure (DZD)</label>
                <input
                  id="ch-rate"
                  type="number"
                  min={0}
                  step={100}
                  value={appHourlyRate}
                  onChange={(e) => setAppHourlyRate(Number(e.target.value) || 0)}
                  className="field-input font-mono tabular-nums"
                />
              </div>
            </div>

            <div>
              <span className="field-label block mb-2">Disciplines proposées *</span>
              <div className="flex flex-wrap gap-1.5">
                {disciplineOptions.map((disc) => {
                  const active = appDisciplines.includes(disc);
                  const theme = getDisciplineColor(disc);
                  return (
                    <button
                      key={disc}
                      type="button"
                      onClick={() => toggleDiscipline(disc)}
                      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                        active
                          ? theme.legendActiveClass
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50 dark:bg-slate-800 dark:text-slate-200 dark:border-slate-700'
                      }`}
                    >
                      <span className={`h-2 w-2 rounded-full ${active ? 'bg-white' : theme.dotClass}`} />
                      {disc}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Extended freelance details when requesting club integration */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label htmlFor="ch-city" className="field-label">Ville / Zone</label>
                <input
                  id="ch-city"
                  type="text"
                  value={appCity}
                  onChange={(e) => setAppCity(e.target.value)}
                  placeholder="Ex. Oran, Alger"
                  className="field-input"
                />
              </div>
              <div>
                <label htmlFor="ch-certs" className="field-label">Diplômes / Certifications</label>
                <input
                  id="ch-certs"
                  type="text"
                  value={appCertifications}
                  onChange={(e) => setAppCertifications(e.target.value)}
                  placeholder="BPJEPS, FIP N1..."
                  className="field-input"
                />
              </div>
              <div>
                <label htmlFor="ch-avail" className="field-label">Disponibilités</label>
                <input
                  id="ch-avail"
                  type="text"
                  value={appAvailability}
                  onChange={(e) => setAppAvailability(e.target.value)}
                  placeholder="Soirs 18h–21h, week-end"
                  className="field-input"
                />
              </div>
            </div>

            <div>
              <label htmlFor="ch-services" className="field-label">Détail des services proposés au club</label>
              <textarea
                id="ch-services"
                rows={2}
                value={appServicesProposed}
                onChange={(e) => setAppServicesProposed(e.target.value)}
                placeholder="Ex. Cours collectifs débutants, coaching individuel, préparation physique tournoi..."
                className="field-input resize-none"
              />
            </div>

            {/* Preferred slot (optional) */}
            <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4 space-y-3 dark:border-slate-700 dark:bg-slate-800/40">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-bold text-slate-800 dark:text-slate-200">
                  Créneau préféré (optionnel)
                </p>
                <button
                  type="button"
                  onClick={() => setCoachTab('slots')}
                  className="text-xs font-bold text-apricot-600 hover:underline cursor-pointer"
                >
                  Choisir dans le tableau →
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <DatePickerField id="ch-pref-date" label="Date" value={prefDate} onChange={setPrefDate} />
                <TimeSlotField id="ch-pref-start" label="Début" value={prefStart} onChange={setPrefStart} />
                <TimeSlotField id="ch-pref-end" label="Fin" value={prefEnd} onChange={setPrefEnd} />
              </div>
            </div>

            {/* Dossier File Picker */}
            <div className="space-y-2">
              <span className="field-label block">Dossier coach (CV, diplômes, certificats)</span>
              <input
                ref={dossierInputRef}
                type="file"
                multiple
                accept=".pdf,.doc,.docx,image/*"
                onChange={handleDossierPick}
                className="sr-only"
                id="coach-dossier-picker"
              />
              <label
                htmlFor="coach-dossier-picker"
                className="flex flex-col sm:flex-row items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-petrol-300 bg-petrol-50/50 px-4 py-5 text-center hover:border-apricot-500 hover:bg-apricot-50/40 transition cursor-pointer dark:border-white/20 dark:bg-white/5"
              >
                <Upload className="h-5 w-5 text-petrol-700 dark:text-apricot-400" />
                <span className="text-xs sm:text-sm font-bold text-petrol-900 dark:text-slate-100">
                  Sélectionner vos fichiers (PDF, DOC, images)
                </span>
              </label>

              {dossierFiles.length > 0 && (
                <div className="space-y-1.5">
                  {dossierFiles.map((f, idx) => (
                    <div
                      key={`${f.name}-${idx}`}
                      className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <Paperclip className="h-3.5 w-3.5 text-petrol-700 dark:text-apricot-400 shrink-0" />
                        <span className="truncate font-semibold text-slate-800 dark:text-slate-100">{f.name}</span>
                        <span className="font-mono text-[10px] text-slate-500 shrink-0">{f.sizeKb} Ko</span>
                      </span>
                      <button
                        type="button"
                        onClick={() => setDossierFiles((prev) => prev.filter((_, i) => i !== idx))}
                        aria-label={`Retirer ${f.name}`}
                        className="text-slate-400 hover:text-rose-600 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div>
              <label htmlFor="ch-msg" className="field-label">Présentation & services proposés</label>
              <textarea
                id="ch-msg"
                rows={3}
                value={appMessage}
                onChange={(e) => setAppMessage(e.target.value)}
                placeholder="Décrivez votre parcours, vos diplômes et ce que vous proposez aux adhérents..."
                className="field-input resize-none"
              />
            </div>

            <button
              type="submit"
              className="btn-amber w-full sm:w-auto inline-flex min-h-[46px] items-center justify-center gap-2 rounded-full bg-apricot-500 px-6 text-sm font-bold text-petrol-950 hover:bg-apricot-400 cursor-pointer"
            >
              <Send className="h-4 w-4" />
              <span>Envoyer la demande & mon dossier</span>
            </button>
          </form>

          {/* Sent Applications History */}
          <div className="lg:col-span-2 rounded-3xl border border-slate-200 bg-white p-5 space-y-3 dark:border-slate-800 dark:bg-slate-900 h-fit">
            <h3 className="font-display text-base font-bold text-petrol-900 dark:text-white">
              Mes demandes envoyées ({applications.length})
            </h3>
            {applications.length === 0 ? (
              <p className="text-xs text-slate-500 py-4">
                Aucune demande envoyée pour le moment. Sélectionnez un club et joignez votre dossier.
              </p>
            ) : (
              <div className="space-y-2.5">
                {applications.map((app) => {
                  const club = db.clubs.find((c) => c.id === app.clubId);
                  return (
                    <div
                      key={app.id}
                      className="rounded-2xl border border-slate-200 p-3.5 space-y-1.5 dark:border-slate-700"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-xs font-bold text-slate-900 dark:text-white">
                          {club?.name || 'Club'}
                        </p>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                            app.status === 'acceptee'
                              ? 'bg-emerald-100 text-emerald-800'
                              : app.status === 'refusee'
                              ? 'bg-rose-100 text-rose-800'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {app.status === 'acceptee'
                            ? 'Acceptée'
                            : app.status === 'refusee'
                            ? 'Refusée'
                            : 'En attente'}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        {app.proposedDisciplines.join(', ')} · {formatCurrency(app.hourlyRateDzd, db.settings.currency)}/h
                      </p>
                      {app.preferredDate && (
                        <p className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                          Créneau proposé : {formatDateShort(app.preferredDate)} ({app.preferredStartTime}–{app.preferredEndTime})
                        </p>
                      )}
                      {app.dossierFiles.length > 0 && (
                        <p className="text-[11px] text-slate-500 flex items-center gap-1">
                          <Paperclip className="h-3 w-3" />
                          {app.dossierFiles.length} fichier(s) joint(s)
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* === COACH VIEW: TAB 1B — PUBLIC SERVICES PROFILE EDITOR === */}
      {isCoach && coachTab === 'profile' && onSaveCoachProfile && (
        <CoachServicesEditor
          db={db}
          coach={activeCoach}
          userEmail={userEmail}
          onSaveCoachProfile={onSaveCoachProfile}
          onOpenPublicProfile={onOpenCoachPublicProfile}
        />
      )}

      {/* === COACH VIEW: TAB 2 — READ-ONLY CLUB WEEKLY TIMETABLE WITH CLICKABLE FREE SLOTS === */}
      {isCoach && coachTab === 'slots' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 dark:border-emerald-800/70 dark:bg-emerald-950/30">
            <div className="space-y-0.5">
              <p className="text-xs font-bold text-emerald-900 dark:text-emerald-200">
                Repérez les horaires libres et proposez vos services
              </p>
              <p className="text-[11px] text-emerald-800/80 dark:text-emerald-300/80">
                Cliquez sur une case verte « Libre » dans le tableau pour pré-remplir votre demande d’intégration sur ce créneau exact.
              </p>
            </div>
            <select
              value={targetClubId}
              onChange={(e) => setTargetClubId(e.target.value)}
              aria-label="Club à inspecter"
              className="rounded-xl border border-emerald-300 bg-white px-3.5 py-2 text-xs font-bold text-petrol-900 dark:border-emerald-700 dark:bg-slate-900 dark:text-slate-100"
            >
              {availableClubs.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.city})
                </option>
              ))}
            </select>
          </div>

          <WeeklyClubTimetable
            allEvents={db.events}
            scopedEvents={targetClubEvents}
            coaches={coaches}
            holidays={db.holidays || []}
            activeClub={selectedTargetClub}
            conflictIds={new Set()}
            canEdit={false}
            onCreateAtSlot={() => {}}
            onEmptySlotClick={openSlotProposal}
            onEditEvent={() => {}}
            onMoveEvent={() => ({ ok: false })}
            onSwapEvents={() => ({ ok: false })}
            onDeleteEvent={() => {}}
          />
        </div>
      )}

      {/* === COACH VIEW: TAB 3 — INDEPENDENT STAGE / MASTERCLASS (NO CLUB NEEDED) === */}
      {isCoach && coachTab === 'masterclass' && (
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
          <form
            onSubmit={submitMasterclassForm}
            className="lg:col-span-3 rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4 dark:border-slate-800 dark:bg-slate-900"
          >
            <div>
              <span className="inline-flex items-center gap-1 rounded-full bg-apricot-100 px-3 py-0.5 text-[11px] font-bold text-petrol-900">
                Sans intégration club requise
              </span>
              <h2 className="mt-2 font-display text-lg font-bold text-petrol-900 dark:text-white">
                Proposer un stage ou masterclass indépendant
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Votre offre publie automatiquement une annonce publicitaire (Ads) et est suggérée aux clubs de la même discipline et aux adhérents.
              </p>
            </div>

            {mcFeedback && (
              <div
                className={`rounded-2xl border px-4 py-3 text-xs font-semibold flex items-center gap-2 ${
                  mcFeedback.tone === 'ok'
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200'
                    : 'border-rose-200 bg-rose-50 text-rose-900 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-200'
                }`}
              >
                {mcFeedback.tone === 'ok' ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                ) : (
                  <AlertTriangle className="h-4 w-4 shrink-0" />
                )}
                <span>{mcFeedback.text}</span>
              </div>
            )}

            <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
              <button
                type="button"
                onClick={() => setMcFormat('masterclass')}
                className={`rounded-lg py-2 text-xs font-bold cursor-pointer ${
                  mcFormat === 'masterclass'
                    ? 'bg-white text-petrol-900 shadow-xs dark:bg-petrol-800 dark:text-white'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                Masterclass
              </button>
              <button
                type="button"
                onClick={() => setMcFormat('stage')}
                className={`rounded-lg py-2 text-xs font-bold cursor-pointer ${
                  mcFormat === 'stage'
                    ? 'bg-white text-petrol-900 shadow-xs dark:bg-petrol-800 dark:text-white'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                Stage intensif
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label htmlFor="mc-title" className="field-label">Titre du stage / masterclass *</label>
                <input
                  id="mc-title"
                  type="text"
                  value={mcTitle}
                  onChange={(e) => setMcTitle(e.target.value)}
                  placeholder="Ex: Perfectionnement Smash & Tactique Padel"
                  className="field-input"
                />
              </div>

              <div>
                <label htmlFor="mc-disc" className="field-label">Discipline *</label>
                <select
                  id="mc-disc"
                  value={mcDiscipline}
                  onChange={(e) => setMcDiscipline(e.target.value as Discipline)}
                  className="field-select"
                >
                  {disciplineOptions.map((d) => (
                    <option key={d} value={d}>{d}</option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="mc-price" className="field-label">Tarif participant (DZD) *</label>
                <input
                  id="mc-price"
                  type="number"
                  min={0}
                  step={100}
                  value={mcPrice}
                  onChange={(e) => setMcPrice(Number(e.target.value) || 0)}
                  className="field-input font-mono tabular-nums"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <DatePickerField id="mc-date" label="Date" value={mcDate} onChange={setMcDate} />
              <TimeSlotField id="mc-start" label="Début" value={mcStart} onChange={setMcStart} />
              <TimeSlotField id="mc-end" label="Fin" value={mcEnd} onChange={setMcEnd} />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="mc-cap" className="field-label">Nombre de places</label>
                <input
                  id="mc-cap"
                  type="number"
                  min={2}
                  max={200}
                  value={mcCapacity}
                  onChange={(e) => setMcCapacity(Number(e.target.value) || 10)}
                  className="field-input font-mono tabular-nums"
                />
              </div>
              <div>
                <label htmlFor="mc-loc" className="field-label">Lieu / Format</label>
                <input
                  id="mc-loc"
                  type="text"
                  value={mcLocation}
                  onChange={(e) => setMcLocation(e.target.value)}
                  placeholder="Alger · Salle partenaire recherchée"
                  className="field-input"
                />
              </div>
            </div>

            <div>
              <label htmlFor="mc-desc" className="field-label">Programme & objectifs</label>
              <textarea
                id="mc-desc"
                rows={3}
                value={mcDescription}
                onChange={(e) => setMcDescription(e.target.value)}
                placeholder="Détaillez le niveau visé, le matériel et le déroulé..."
                className="field-input resize-none"
              />
            </div>

            {/* Optional Flyer Image Picker (Unified Supabase Picker) */}
            <MediaImagePicker
              label="Flyer / visuel de la masterclass (optionnel)"
              helperText="Diffusé dans le catalogue, les suggestions et la publicité associée."
              value={mcImageUrl || ''}
              onChange={(url) => setMcImageUrl(url || undefined)}
              folder="coaches"
              ownerId={activeCoach?.id || mcTitle || 'masterclass'}
              shape="landscape"
              uploadLabel="Ajouter un flyer"
            />

            {/* Live Automatic Reach Preview */}
            <div className="rounded-2xl border border-apricot-200 bg-apricot-50/70 p-4 dark:border-apricot-500/30 dark:bg-apricot-500/10 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
              <span className="font-bold text-petrol-900 dark:text-apricot-200 flex items-center gap-1.5">
                <Megaphone className="h-4 w-4 text-apricot-600 shrink-0" />
                Diffusion automatique (Ad + Suggestions) :
              </span>
              <span className="font-semibold text-petrol-800 dark:text-slate-200">
                {matchingClubsForMc.length} club(s) {mcDiscipline} · {matchingMembersForMc.length} adhérent(s)
              </span>
            </div>

            <button
              type="submit"
              className="btn-amber w-full sm:w-auto inline-flex min-h-[46px] items-center justify-center gap-2 rounded-full bg-apricot-500 px-6 text-sm font-bold text-petrol-950 hover:bg-apricot-400 cursor-pointer"
            >
              <Sparkles className="h-4 w-4" />
              <span>Publier (Ad + Suggestions auto)</span>
            </button>
          </form>

          {/* Published Masterclasses */}
          <div className="lg:col-span-2 rounded-3xl border border-slate-200 bg-white p-5 space-y-3 dark:border-slate-800 dark:bg-slate-900 h-fit">
            <h3 className="font-display text-base font-bold text-petrol-900 dark:text-white">
              Propositions publiées ({(db.masterclasses || []).length})
            </h3>
            {(db.masterclasses || []).length === 0 ? (
              <p className="text-xs text-slate-500 py-4">
                Publiez votre premier stage ou masterclass pour générer une annonce Ads et alerter les clubs correspondants.
              </p>
            ) : (
              <div className="space-y-2.5">
                {(db.masterclasses || []).map((mc) => {
                  const theme = getDisciplineColor(mc.discipline);
                  return (
                    <div
                      key={mc.id}
                      style={theme.borderLeftStyle}
                      className="rounded-2xl border border-l-4 border-slate-200 p-3.5 space-y-1.5 dark:border-slate-700"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${theme.badgeClass}`}>
                          {mc.format} · {mc.discipline}
                        </span>
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                          <Megaphone className="h-3 w-3" />
                          Ad active
                        </span>
                      </div>
                      <p className="text-xs font-bold text-slate-900 dark:text-white">{mc.title}</p>
                      <p className="text-[11px] text-slate-500">
                        {formatDateShort(mc.date)} · {mc.startTime}–{mc.endTime} · {formatCurrency(mc.priceDzd, db.settings.currency)}
                      </p>
                      <p className="text-[11px] font-semibold text-petrol-700 dark:text-apricot-300 flex items-center gap-1">
                        <Users className="h-3 w-3" />
                        {mc.interestedClubIds.length} club(s) · {mc.interestedMemberIds.length} adhérent(s) intéressé(s)
                      </p>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* === CLUB / ADMIN VIEW: TAB 1 — INCOMING COACH APPLICATIONS === */}
      {!isCoach && managerTab === 'applications' && (
        <div className="space-y-3">
          {applications.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-8 text-center dark:border-slate-700 dark:bg-slate-900">
              <FileText className="h-8 w-8 text-slate-300 mx-auto" />
              <p className="mt-2 text-sm font-bold text-slate-700 dark:text-slate-200">
                Aucune candidature coach reçue
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Les nouveaux coachs peuvent soumettre leur dossier et proposer des créneaux libres depuis l’espace Coach.
              </p>
            </div>
          ) : (
            applications.map((app) => {
              const club = db.clubs.find((c) => c.id === app.clubId);
              return (
                <div
                  key={app.id}
                  className="rounded-3xl border border-slate-200 bg-white p-5 space-y-3 dark:border-slate-800 dark:bg-slate-900"
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                      <img
                        referrerPolicy="no-referrer"
                        src={getCoachAvatar(undefined)}
                        alt={app.coachName}
                        className="h-11 w-11 rounded-full object-cover ring-2 ring-apricot-200 shrink-0 bg-white"
                      />
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="font-display text-base font-bold text-petrol-900 dark:text-white">
                            {app.coachName}
                          </h3>
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                              app.status === 'acceptee'
                                ? 'bg-emerald-100 text-emerald-800'
                                : app.status === 'refusee'
                                ? 'bg-rose-100 text-rose-800'
                                : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            {app.status === 'acceptee'
                              ? 'Acceptée'
                              : app.status === 'refusee'
                              ? 'Refusée'
                              : 'En attente'}
                          </span>
                        </div>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {club?.name || 'Club'} · {app.experienceYears} ans exp. · {formatCurrency(app.hourlyRateDzd, db.settings.currency)}/h · {app.phone}
                        </p>
                      </div>
                    </div>

                    {app.status === 'en_attente' && (
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => onReviewApplication(app.id, 'acceptee')}
                          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 text-xs font-bold text-white hover:bg-emerald-700 cursor-pointer"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          <span>Accepter</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onReviewApplication(app.id, 'refusee')}
                          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-rose-200 px-3.5 text-xs font-bold text-rose-700 hover:bg-rose-50 cursor-pointer dark:border-rose-800 dark:text-rose-300"
                        >
                          <XCircle className="h-3.5 w-3.5" />
                          <span>Refuser</span>
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {app.proposedDisciplines.map((disc) => (
                      <span
                        key={disc}
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${getDisciplineColor(disc).badgeClass}`}
                      >
                        {disc}
                      </span>
                    ))}
                  </div>

                  {app.preferredDate && (
                    <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                      Créneau souhaité : {formatDateShort(app.preferredDate)} ({app.preferredStartTime}–{app.preferredEndTime})
                    </p>
                  )}

                  {(app.city || app.availabilitySummary || (app.certifications && app.certifications.length > 0)) && (
                    <p className="text-xs text-slate-600 dark:text-slate-300">
                      {[
                        app.city ? `Zone : ${app.city}` : '',
                        app.availabilitySummary ? `Dispos : ${app.availabilitySummary}` : '',
                        app.certifications && app.certifications.length > 0
                          ? `Diplômes : ${app.certifications.join(', ')}`
                          : '',
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </p>
                  )}

                  {app.servicesProposed && (
                    <p className="rounded-xl bg-petrol-50/70 px-3 py-2 text-xs text-petrol-900 dark:bg-white/5 dark:text-slate-200">
                      <strong>Services proposés :</strong> {app.servicesProposed}
                    </p>
                  )}

                  {app.message && (
                    <p className="text-xs text-slate-600 dark:text-slate-300">{app.message}</p>
                  )}

                  {app.dossierFiles.length > 0 && (
                    <div className="flex flex-wrap gap-2 pt-1">
                      {app.dossierFiles.map((f, idx) => (
                        f.dataUrl && isSafePreviewUrl(f.dataUrl) ? (
                          <a
                            key={`${f.name}-${idx}`}
                            href={f.dataUrl}
                            download={f.name}
                            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-petrol-800 hover:bg-petrol-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                          >
                            <Download className="h-3.5 w-3.5" />
                            <span>{f.name} ({f.sizeKb} Ko)</span>
                          </a>
                        ) : (
                          <span
                            key={`${f.name}-${idx}`}
                            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                          >
                            <Paperclip className="h-3.5 w-3.5" />
                            <span>{f.name} ({f.sizeKb} Ko)</span>
                          </span>
                        )
                      ))}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}

      {/* === CLUB / ADMIN VIEW: TAB 2 — SUGGESTED STAGES & MASTERCLASSES === */}
      {!isCoach && managerTab === 'suggestions' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {masterclasses.length === 0 ? (
            <div className="md:col-span-2 rounded-3xl border border-dashed border-slate-300 bg-white p-8 text-center dark:border-slate-700 dark:bg-slate-900">
              <Sparkles className="h-8 w-8 text-slate-300 mx-auto" />
              <p className="mt-2 text-sm font-bold text-slate-700 dark:text-slate-200">
                Aucun stage suggéré pour vos disciplines
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Dès qu’un coach indépendant publie une masterclass dans une de vos disciplines, elle apparaît ici.
              </p>
            </div>
          ) : (
            masterclasses.map((mc) => {
              const theme = getDisciplineColor(mc.discipline);
              const clubIdForAction = activeClub?.id || db.clubs[0]?.id || '';
              const isInterested = mc.interestedClubIds.includes(clubIdForAction);
              return (
                <div
                  key={mc.id}
                  style={theme.borderLeftStyle}
                  className="rounded-3xl border border-l-4 border-slate-200 bg-white p-5 space-y-3 dark:border-slate-800 dark:bg-slate-900"
                >
                  {mc.imageUrl && (
                    <img
                      src={mc.imageUrl}
                      alt={mc.title}
                      className="h-32 w-full rounded-2xl object-cover"
                    />
                  )}
                  <div className="flex items-center justify-between gap-2">
                    <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${theme.badgeClass}`}>
                      {mc.format} · {mc.discipline}
                    </span>
                    <span className="font-mono text-xs font-bold text-petrol-900 dark:text-apricot-400">
                      {formatCurrency(mc.priceDzd, db.settings.currency)}
                    </span>
                  </div>
                  <div>
                    <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                      {mc.title}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Coach {mc.coachName} · {formatDateShort(mc.date)} ({mc.startTime}–{mc.endTime}) · {mc.capacity} places
                    </p>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300">{mc.description}</p>
                  <div className="flex items-center justify-between gap-2 pt-1">
                    <span className="text-[11px] text-slate-500">
                      {mc.phone} · {mc.interestedMemberIds.length} adhérent(s) intéressé(s)
                    </span>
                    <button
                      type="button"
                      onClick={() => onToggleMasterclassInterestClub(mc.id, clubIdForAction)}
                      className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-xl px-3.5 text-xs font-bold cursor-pointer transition ${
                        isInterested
                          ? 'bg-emerald-600 text-white'
                          : 'bg-petrol-800 text-white hover:bg-petrol-700'
                      }`}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span>{isInterested ? 'Intéressé' : 'Accueillir ce stage'}</span>
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* === COACH / CLUB / ADMIN: UNIFIED MEMBERSHIP & COACHING REQUESTS QUEUE === */}
      {((isCoach && coachTab === 'requests') || (!isCoach && managerTab === 'requests')) &&
        onClubReviewMembershipRequest &&
        onCoachReviewMembershipRequest && (
          <MembershipRequestsQueue
            db={db}
            scope={scopeRole}
            activeClubId={activeClub?.id}
            activeCoachId={activeCoach?.id}
            onClubReview={onClubReviewMembershipRequest}
            onCoachReview={onCoachReviewMembershipRequest}
          />
        )}

      {/* Modal: Quick Service Proposal on a Clicked Free Timetable Slot */}
      <Modal
        open={slotModalOpen}
        onClose={() => setSlotModalOpen(false)}
        title={`Proposer mes services · ${selectedTargetClub?.name || ''}`}
        subtitle={
          prefDate
            ? `Créneau libre sélectionné : ${formatDateShort(prefDate)} (${prefStart}–${prefEnd})`
            : ''
        }
        maxWidth="max-w-lg"
      >
        <div className="space-y-4">
          <div className="flex items-center gap-3">
            <img
              referrerPolicy="no-referrer"
              src={getClubLogo(selectedTargetClub)}
              alt={selectedTargetClub?.name || ''}
              className="h-10 w-10 rounded-full object-cover bg-white ring-2 ring-emerald-200 shrink-0"
            />
            <p className="text-xs text-slate-600 dark:text-slate-300">
              Cette demande sera transmise directement à <strong>{selectedTargetClub?.name}</strong> avec vos disciplines et le créneau souhaité.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="sm-name" className="field-label">Nom complet *</label>
              <input
                id="sm-name"
                type="text"
                value={appName}
                onChange={(e) => setAppName(e.target.value)}
                className="field-input"
              />
            </div>
            <div>
              <label htmlFor="sm-phone" className="field-label">Téléphone Algérie *</label>
              <input
                id="sm-phone"
                type="tel"
                value={appPhone}
                onChange={(e) => setAppPhone(e.target.value)}
                className="field-input"
              />
            </div>
          </div>
          <div>
            <span className="field-label block mb-1.5">Disciplines</span>
            <div className="flex flex-wrap gap-1.5">
              {disciplineOptions.map((d) => {
                const active = appDisciplines.includes(d);
                return (
                  <button
                    key={d}
                    type="button"
                    onClick={() => toggleDiscipline(d)}
                    className={`rounded-full border px-2.5 py-1 text-[11px] font-bold cursor-pointer ${
                      active
                        ? getDisciplineColor(d).legendActiveClass
                        : 'border-slate-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                    }`}
                  >
                    {d}
                  </button>
                );
              })}
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => setSlotModalOpen(false)}
              className="min-h-[42px] rounded-xl border border-slate-300 px-4 text-xs font-bold text-slate-700 dark:border-slate-700 dark:text-slate-200 cursor-pointer"
            >
              Annuler
            </button>
            <button
              type="button"
              onClick={() => submitApplicationForm()}
              className="min-h-[42px] rounded-xl bg-emerald-600 px-5 text-xs font-bold text-white hover:bg-emerald-700 cursor-pointer"
            >
              Proposer ce créneau
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
