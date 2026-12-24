import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Building2,
  CalendarClock,
  Check,
  ChevronRight,
  Clock,
  Flag,
  LayoutGrid,
  Map as MapIcon,
  MapPin,
  Phone,
  Plus,
  Sparkles,
  Trash2,
  Users,
  Wand2,
} from 'lucide-react';
import type { AppRole, Club, PulseClubDatabase } from '../../types/pulseclub';
import type { SaveEventPayload } from '../panels/ScheduleOrganizerPanel';
import { CLUB_IMAGES } from '../../data/seedData';
import { getClubCoords, hasCustomCoords, type LatLngPoint } from '../../utils/geo';
import { getClubLogo } from '../../utils/seasons';
import { isMemberInClub } from '../../utils/affiliations';
import { formatDateShort } from '../../utils/logic';
import {
  getClubCompletion,
  getDisciplineCardMeta,
  type ClubWizardStepId,
} from '../../utils/clubWizard';
import { ClubLocationPicker } from '../shared/ClubLocationPicker';
import { ClubsMapView } from '../shared/ClubsMapView';
import { FreshnessBadge, ModerationStatusPill, ClubVerificationBadge } from '../shared/FreshnessBadge';
import { EASE_SMOOTH, Modal } from '../shared/UiPrimitives';
import { AutoImageCarousel } from '../shared/AutoImageCarousel';
import { ClubProfileWizard, DisciplineIcon } from './ClubProfileWizard';
import stepIdentityImg from '../../assets/images/club_step_identity_1798065538783.jpg';
import stepReadyImg from '../../assets/images/club_step_ready_1798065539587.jpg';

export interface PrefillClubCoords {
  lat: number;
  lng: number;
  googlePlaceId?: string;
}

export function ClubsView({
  db,
  role = 'admin',
  scopedClubId,
  onAddClub,
  onUpdateClub,
  onDeleteClub,
  onUpdateClubLocation,
  onUpdateCoachLocation,
  onSaveEvent,
  onOpenSchedule,
  prefillCoords,
  onConsumePrefillCoords,
}: {
  db: PulseClubDatabase;
  role?: AppRole;
  scopedClubId?: string;
  onAddClub: (club: Omit<Club, 'id' | 'rating'>) => string | void;
  onUpdateClub?: (clubId: string, patch: Partial<Omit<Club, 'id'>>) => void;
  onDeleteClub?: (clubId: string) => void;
  onUpdateClubLocation?: (clubId: string, lat: number, lng: number, googlePlaceId?: string) => void;
  onUpdateCoachLocation?: (coachId: string, lat: number, lng: number) => void;
  onSaveEvent?: (payload: SaveEventPayload) => { ok: boolean; error?: string };
  onOpenSchedule?: () => void;
  prefillCoords?: PrefillClubCoords | null;
  onConsumePrefillCoords?: () => void;
}) {
  const isClubRole = role === 'club';
  const dark = Boolean(db.settings.darkMode);

  const visibleClubs =
    isClubRole && scopedClubId
      ? db.clubs.filter((c) => c.id === scopedClubId)
      : db.clubs;

  const [viewMode, setViewMode] = useState<'grid' | 'map'>('grid');
  const [wizardOpen, setWizardOpen] = useState(false);
  const [wizardStep, setWizardStep] = useState<ClubWizardStepId>('identity');
  const [editingClub, setEditingClub] = useState<Club | null>(null);
  const [deletingClub, setDeletingClub] = useState<Club | null>(null);
  const [pendingCoords, setPendingCoords] = useState<LatLngPoint | null>(null);
  const [pendingPlaceId, setPendingPlaceId] = useState<string | undefined>(undefined);

  // Relocate existing club modal
  const [relocatingClub, setRelocatingClub] = useState<Club | null>(null);
  const [relocatePoint, setRelocatePoint] = useState<LatLngPoint>({ lat: 36.7538, lng: 3.0588 });
  const [relocateAddress, setRelocateAddress] = useState<string>('');
  const [relocatePlaceId, setRelocatePlaceId] = useState<string | undefined>(undefined);

  const openCreateWizard = (startStep: ClubWizardStepId = 'identity') => {
    setEditingClub(null);
    setPendingCoords(null);
    setPendingPlaceId(undefined);
    setWizardStep(startStep);
    setWizardOpen(true);
  };

  const openEditWizard = (club: Club, startStep: ClubWizardStepId = 'identity') => {
    setEditingClub(club);
    setPendingCoords(null);
    setPendingPlaceId(undefined);
    setWizardStep(startStep);
    setWizardOpen(true);
  };

  useEffect(() => {
    if (!prefillCoords) return;
    setEditingClub(null);
    setPendingCoords({ lat: prefillCoords.lat, lng: prefillCoords.lng });
    setPendingPlaceId(prefillCoords.googlePlaceId);
    setWizardStep('identity');
    setWizardOpen(true);
    onConsumePrefillCoords?.();
  }, [prefillCoords, onConsumePrefillCoords]);

  const handleSaveClubFromWizard = (
    payload: Omit<Club, 'id' | 'rating'>,
    editingClubId?: string
  ): string | void => {
    if (editingClubId && onUpdateClub) {
      onUpdateClub(editingClubId, payload);
      return editingClubId;
    }
    return onAddClub(payload);
  };

  const primaryClub = visibleClubs[0] || null;
  const primaryCompletion = primaryClub ? getClubCompletion(primaryClub, db.events) : null;

  return (
    <div className="space-y-6">
      {/* Welcoming Illustrated Hero Header */}
      <section className="overflow-hidden rounded-3xl bg-[#073E46] text-white grid grid-cols-1 lg:grid-cols-12 items-stretch">
        <div className="lg:col-span-8 p-5 sm:p-7 flex flex-col justify-between gap-4">
          <div className="space-y-2">
            <p className="text-xs font-semibold text-apricot-300">
              {isClubRole ? 'Espace Club guidé' : 'Gestion des clubs'} · Simple et visuel
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white text-balance">
              {isClubRole
                ? 'Gérez votre club en toute simplicité'
                : 'Créez et organisez vos clubs facilement'}
            </h1>
            <p className="text-sm text-white/80 max-w-2xl">
              {isClubRole
                ? 'Complétez vos photos, sports, programmes et horaires grâce aux cartes guidées — aucune compétence technique requise.'
                : `${db.clubs.length} établissement${db.clubs.length > 1 ? 's' : ''} actif${db.clubs.length > 1 ? 's' : ''} · Utilisez l’assistant en 5 étapes pour configurer un club avec ses disciplines et premiers créneaux.`}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() =>
                isClubRole && primaryClub
                  ? openEditWizard(primaryClub, 'identity')
                  : openCreateWizard('identity')
              }
              className="btn-amber inline-flex min-h-[46px] items-center gap-2 rounded-full bg-apricot-500 px-5 text-sm font-bold text-[#073E46] hover:bg-apricot-400 cursor-pointer whitespace-nowrap"
            >
              <Wand2 className="h-4 w-4 shrink-0" />
              <span>
                {isClubRole && primaryClub ? 'Configurer mon club' : 'Créer un club facilement'}
              </span>
            </button>

            <div className="inline-flex rounded-full bg-white/10 p-1">
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-full px-3.5 text-xs font-bold cursor-pointer whitespace-nowrap ${
                  viewMode === 'grid'
                    ? 'bg-white text-[#073E46]'
                    : 'text-white/85 hover:text-white'
                }`}
              >
                <LayoutGrid className="h-3.5 w-3.5" />
                <span>Cartes</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('map')}
                className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-full px-3.5 text-xs font-bold cursor-pointer whitespace-nowrap ${
                  viewMode === 'map'
                    ? 'bg-white text-[#073E46]'
                    : 'text-white/85 hover:text-white'
                }`}
              >
                <MapIcon className="h-3.5 w-3.5" />
                <span>Carte</span>
              </button>
            </div>
          </div>
        </div>

        <div className="hidden lg:block lg:col-span-4 relative min-h-[200px] bg-[#16192f]">
          <img
            src={stepIdentityImg}
            alt="Illustration d'accueil d'un club sportif"
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover"
          />
        </div>
      </section>

      {viewMode === 'map' ? (
        <ClubsMapView
          db={db}
          role={role}
          activeClubId={scopedClubId}
          heading={isClubRole ? 'Position de mon club & réseau' : 'Carte des clubs & coachs enregistrés'}
          subtitle="Glissez le pointeur sur la carte ou cliquez sur « Déplacer le pointeur » pour préciser et enregistrer une localisation exacte."
          primaryActionLabel="Modifier adresse & fiche"
          onSaveClubLocation={(clubId, lat, lng) => {
            if (isClubRole && scopedClubId && clubId !== scopedClubId) return;
            onUpdateClubLocation?.(clubId, lat, lng);
          }}
          onSaveCoachLocation={onUpdateCoachLocation}
          onSelectClubToJoin={(club) => {
            if (isClubRole && scopedClubId && club.id !== scopedClubId) return;
            setRelocatingClub(club);
            setRelocatePoint(getClubCoords(club));
            setRelocateAddress(club.address);
            setRelocatePlaceId(club.googlePlaceId);
          }}
        />
      ) : visibleClubs.length === 0 ? (
        /* Friendly Illustrated Empty State */
        <section className="overflow-hidden rounded-3xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 grid grid-cols-1 md:grid-cols-12 items-stretch">
          <div className="md:col-span-5 relative min-h-[220px] bg-[#F7F3EB] dark:bg-slate-800">
            <img
              src={stepReadyImg}
              alt="Bienvenue sur PulseClub"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
            />
          </div>
          <div className="md:col-span-7 p-6 sm:p-8 flex flex-col justify-center gap-4">
            <h2 className="font-display text-2xl font-bold text-[#073E46] dark:text-white text-balance">
              Prêt à présenter votre salle au monde ?
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300 max-w-lg">
              Notre assistant vous guide pas à pas avec de grandes cartes visuelles : choisissez vos sports, ajoutez vos premiers horaires et placez votre repère sur la carte en moins de 3 minutes.
            </p>
            <div>
              <button
                type="button"
                onClick={() => openCreateWizard('identity')}
                className="btn-amber inline-flex min-h-[48px] items-center gap-2 rounded-full bg-apricot-500 px-6 text-sm font-bold text-[#073E46] hover:bg-apricot-400 cursor-pointer"
              >
                <Plus className="h-4 w-4" />
                <span>Créer mon premier club</span>
              </button>
            </div>
          </div>
        </section>
      ) : (
        <div className="space-y-6">
          {/* Guided Completion Card Strip (for Club role or single club focus) */}
          {primaryClub && primaryCompletion && (isClubRole || !primaryCompletion.isComplete) && (
            <section
              aria-label="Étapes de configuration du club"
              className="rounded-3xl border border-slate-200 bg-white p-5 space-y-4 dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-base sm:text-lg font-bold text-[#073E46] dark:text-white">
                    Parcours guidé · {primaryClub.name}
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
                    Touchez n’importe quelle carte ci-dessous pour compléter ou modifier cette partie.
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-mono text-sm font-bold tabular-nums text-[#073E46] dark:text-white">
                    {primaryCompletion.doneCount} / {primaryCompletion.totalCount} étapes
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                    {primaryCompletion.percent}% prêt
                  </p>
                </div>
              </div>

              <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                <div
                  className="h-full rounded-full bg-apricot-500 transition-all duration-300"
                  style={{ width: `${primaryCompletion.percent}%` }}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
                {primaryCompletion.steps.map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => openEditWizard(primaryClub, st.id)}
                    className={`group flex min-h-[72px] items-start justify-between gap-2 rounded-2xl border p-3 text-left transition-colors cursor-pointer ${
                      st.done
                        ? 'border-emerald-200 bg-emerald-50/70 hover:bg-emerald-50 dark:border-emerald-800/50 dark:bg-emerald-950/25'
                        : 'border-slate-200 bg-slate-50/70 hover:border-apricot-400 hover:bg-white dark:border-slate-700 dark:bg-slate-800/60'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="flex items-center gap-1.5 text-xs font-bold text-[#073E46] dark:text-white">
                        <span
                          className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${
                            st.done
                              ? 'bg-emerald-600 text-white'
                              : 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300'
                          }`}
                        >
                          {st.done ? <Check className="h-3 w-3" /> : <Sparkles className="h-3 w-3" />}
                        </span>
                        <span className="truncate">{st.label}</span>
                      </p>
                      <p className="mt-1.5 text-[11px] text-slate-600 dark:text-slate-300 truncate">
                        {st.detail}
                      </p>
                    </div>
                    <ChevronRight className="h-4 w-4 shrink-0 text-slate-400 group-hover:text-apricot-600 mt-0.5" />
                  </button>
                ))}
              </div>
            </section>
          )}

          {/* Clean Single Club Cards Grid (no duplicate card clutter) */}
          <div
            className={`grid grid-cols-1 gap-5 ${
              visibleClubs.length === 1 ? 'lg:grid-cols-1' : 'md:grid-cols-2 xl:grid-cols-3'
            }`}
          >
            {visibleClubs.map((club, idx) => {
              const memberCount = db.members.filter((m) => isMemberInClub(m, club.id)).length;
              const eventCount = db.events.filter((e) => e.clubId === club.id).length;
              const c = getClubCoords(club);
              const hasExactPin = hasCustomCoords(club);
              const canDelete = !isClubRole && Boolean(onDeleteClub) && db.clubs.length > 1;
              const isSingle = visibleClubs.length === 1;

              return (
                <motion.article
                  key={club.id}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.24, delay: idx * 0.04, ease: EASE_SMOOTH }}
                  className={`overflow-hidden rounded-3xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 ${
                    isSingle ? 'grid grid-cols-1 lg:grid-cols-12 items-stretch' : 'flex flex-col'
                  }`}
                >
                  {/* Visual Cover & Logo */}
                  <div className={`relative ${isSingle ? 'lg:col-span-5 min-h-[240px]' : 'h-48 w-full'}`}>
                    <AutoImageCarousel
                      images={[club.imageUrl || CLUB_IMAGES.centre, ...(club.galleryUrls || [])]}
                      alt={club.name}
                      className="h-full w-full"
                      imgClassName="h-full w-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-950/20 to-transparent" />
                    <div className="absolute bottom-4 left-4 right-4 flex items-center gap-3 text-white">
                      <img
                        referrerPolicy="no-referrer"
                        src={getClubLogo(club)}
                        alt={`Logo ${club.name}`}
                        className="h-14 w-14 shrink-0 rounded-full border-2 border-white bg-white object-cover shadow-md"
                      />
                      <div className="min-w-0">
                        <h2 className="font-display text-xl font-bold truncate">{club.name}</h2>
                        <p className="text-xs text-slate-200 truncate">
                          {club.city} · {club.isPublic === false ? 'En attente de validation' : 'Visible publiquement'}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Body */}
                  <div
                    className={`p-5 sm:p-6 flex flex-col justify-between gap-5 ${
                      isSingle ? 'lg:col-span-7' : 'flex-1'
                    }`}
                  >
                    <div className="space-y-4">
                      {/* Key Practical Info */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-sm text-slate-600 dark:text-slate-300">
                        <div className="flex items-start gap-2.5">
                          <MapPin className="h-4 w-4 shrink-0 mt-0.5 text-apricot-600" />
                          <div className="min-w-0">
                            <p className="truncate font-medium text-slate-800 dark:text-slate-100">
                              {club.address}
                            </p>
                            <p className="text-xs text-slate-500 dark:text-slate-400">
                              {hasExactPin ? 'Position exacte enregistrée' : 'Repère à placer sur la carte'}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-start gap-2.5">
                          <Clock className="h-4 w-4 shrink-0 mt-0.5 text-apricot-600" />
                          <div>
                            <p className="font-medium text-slate-800 dark:text-slate-100">
                              {club.openingHours}
                            </p>
                            <p className="text-xs text-slate-500 dark:text-slate-400">
                              {club.worksOnHolidays !== false
                                ? `Jours fériés : ${club.holidayHours || '09h00 – 14h00'}`
                                : 'Fermé jours fériés'}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2.5">
                          <Phone className="h-4 w-4 shrink-0 text-slate-400" />
                          <span className="font-mono text-xs tabular-nums">{club.phone}</span>
                        </div>

                        <div className="flex items-center gap-2.5">
                          <Building2 className="h-4 w-4 shrink-0 text-slate-400" />
                          <span className="text-xs truncate">Responsable : {club.managerName}</span>
                        </div>
                      </div>

                      {/* Discipline Visual Icons List */}
                      <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                            Disciplines ({club.disciplines.length})
                          </span>
                          {onUpdateClub && (
                            <button
                              type="button"
                              onClick={() => openEditWizard(club, 'disciplines')}
                              className="text-xs font-bold text-apricot-700 hover:underline cursor-pointer dark:text-apricot-300"
                            >
                              Modifier les sports
                            </button>
                          )}
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {club.disciplines.map((d) => {
                            const meta = getDisciplineCardMeta(d);
                            return (
                              <span
                                key={d}
                                className="inline-flex items-center gap-1.5 rounded-xl bg-slate-100 px-2.5 py-1.5 text-xs font-semibold text-slate-800 dark:bg-slate-800 dark:text-slate-100"
                              >
                                <DisciplineIcon iconKey={meta.iconKey} className="h-3.5 w-3.5 text-apricot-600" />
                                <span>{d}</span>
                              </span>
                            );
                          })}
                        </div>
                      </div>

                      {/* Status & Freshness */}
                      <div className="flex flex-wrap items-center gap-1.5">
                        <ClubVerificationBadge
                          isVerified={club.isVerified}
                          verificationStatus={club.verificationStatus}
                          size="md"
                        />
                        <ModerationStatusPill
                          status={club.moderationStatus || (club.isPublic === false ? 'en_attente' : 'valide')}
                          size="sm"
                        />
                        <FreshnessBadge
                          label="Fiche"
                          dateIso={club.lastUpdatedAt}
                          thresholdDays={db.settings.monthlyWarningDaysThreshold || 30}
                        />
                      </div>

                      {club.lastWarningAt && (
                        <p className="text-xs font-medium text-amber-700 dark:text-amber-300">
                          Dernier rappel admin : {formatDateShort(club.lastWarningAt)}
                        </p>
                      )}
                      {club.moderationReason && (
                        <p className="text-xs font-medium text-rose-700 dark:text-rose-300">
                          Motif : {club.moderationReason}
                        </p>
                      )}
                    </div>

                    {/* Bottom Metrics + Friendly Primary Actions */}
                    <div className="space-y-3 pt-3 border-t border-slate-100 dark:border-slate-800">
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600 dark:text-slate-300 font-mono tabular-nums">
                        <span className="inline-flex items-center gap-1.5">
                          <Users className="h-3.5 w-3.5 text-apricot-600" />
                          {memberCount} adhérents / {club.capacity} places
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <CalendarClock className="h-3.5 w-3.5 text-apricot-600" />
                          {eventCount} séance{eventCount > 1 ? 's' : ''}
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <Flag className="h-3.5 w-3.5 text-slate-400" />
                          {club.worksOnHolidays !== false ? 'Fériés ouverts' : 'Fériés fermés'}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {onUpdateClub && (
                          <button
                            type="button"
                            onClick={() => openEditWizard(club, 'identity')}
                            className="flex-1 min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-full bg-[#073E46] px-4 text-xs font-bold text-white hover:bg-[#2a3054] cursor-pointer dark:bg-apricot-500 dark:text-[#073E46] whitespace-nowrap"
                          >
                            <Wand2 className="h-3.5 w-3.5 shrink-0" />
                            <span>Modifier facilement</span>
                          </button>
                        )}
                        {onUpdateClub && (
                          <button
                            type="button"
                            onClick={() => openEditWizard(club, 'programs')}
                            className="min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-full border border-slate-300 bg-white px-3.5 text-xs font-bold text-slate-800 hover:border-apricot-500 cursor-pointer dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 whitespace-nowrap"
                          >
                            <CalendarClock className="h-3.5 w-3.5 text-apricot-600 shrink-0" />
                            <span>+ Programmes</span>
                          </button>
                        )}
                        {onOpenSchedule && isSingle && (
                          <button
                            type="button"
                            onClick={onOpenSchedule}
                            className="min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-full border border-slate-300 bg-white px-3.5 text-xs font-bold text-slate-800 hover:border-apricot-500 cursor-pointer dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 whitespace-nowrap"
                          >
                            <Clock className="h-3.5 w-3.5 shrink-0" />
                            <span>Voir planning</span>
                          </button>
                        )}
                        {onUpdateClubLocation && (
                          <button
                            type="button"
                            onClick={() => {
                              setRelocatingClub(club);
                              setRelocatePoint(c);
                              setRelocateAddress(club.address);
                              setRelocatePlaceId(club.googlePlaceId);
                            }}
                            aria-label={`Localiser ${club.name}`}
                            className="min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-full border border-slate-300 bg-slate-50 px-3.5 text-xs font-bold text-slate-800 hover:border-apricot-500 cursor-pointer dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 whitespace-nowrap"
                          >
                            <MapPin className="h-3.5 w-3.5 text-apricot-600 shrink-0" />
                            <span>Localiser</span>
                          </button>
                        )}
                        {canDelete && (
                          <button
                            type="button"
                            onClick={() => setDeletingClub(club)}
                            aria-label={`Supprimer ${club.name}`}
                            className="min-h-[42px] w-[42px] shrink-0 inline-flex items-center justify-center rounded-full border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 cursor-pointer dark:border-rose-500/30 dark:bg-rose-950/40 dark:text-rose-300"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </motion.article>
              );
            })}
          </div>
        </div>
      )}

      {/* Guided 5-Step Club Profile Wizard */}
      <ClubProfileWizard
        open={wizardOpen}
        onClose={() => setWizardOpen(false)}
        db={db}
        editingClub={editingClub}
        initialStep={wizardStep}
        prefillCoords={pendingCoords}
        prefillPlaceId={pendingPlaceId}
        onSaveClub={handleSaveClubFromWizard}
        onSaveEvent={onSaveEvent}
      />

      {/* Quick Relocate Modal */}
      <Modal
        open={Boolean(relocatingClub)}
        onClose={() => setRelocatingClub(null)}
        title={`Localiser ${relocatingClub?.name || ''}`}
        subtitle="Déplacez le repère sur la carte ou recherchez la nouvelle adresse"
        maxWidth="max-w-2xl"
      >
        <div className="space-y-4">
          <ClubLocationPicker
            value={relocatePoint}
            darkMode={dark}
            heightClass="h-[280px] sm:h-[320px]"
            onChange={(pt, meta) => {
              setRelocatePoint(pt);
              if (meta?.address) {
                setRelocateAddress(meta.address);
              }
              if (meta?.placeId) {
                setRelocatePlaceId(meta.placeId);
              }
            }}
          />
          <div>
            <label htmlFor="relocate-addr" className="field-label">
              Adresse affichée du club
            </label>
            <input
              id="relocate-addr"
              type="text"
              value={relocateAddress}
              onChange={(e) => setRelocateAddress(e.target.value)}
              placeholder="Adresse complète du club"
              className="field-input"
            />
          </div>
          <div className="flex flex-col-reverse sm:flex-row justify-end gap-2">
            <button
              type="button"
              onClick={() => setRelocatingClub(null)}
              className="min-h-[44px] rounded-full border border-slate-300 px-4 text-xs font-bold text-slate-800 cursor-pointer dark:border-slate-600 dark:text-slate-200"
            >
              Annuler
            </button>
            <button
              type="button"
              onClick={() => {
                if (relocatingClub) {
                  if (onUpdateClub && relocateAddress.trim() && relocateAddress.trim() !== relocatingClub.address) {
                    onUpdateClub(relocatingClub.id, {
                      address: relocateAddress.trim(),
                      lat: relocatePoint.lat,
                      lng: relocatePoint.lng,
                      googlePlaceId: relocatePlaceId,
                    });
                  } else if (onUpdateClubLocation) {
                    onUpdateClubLocation(
                      relocatingClub.id,
                      relocatePoint.lat,
                      relocatePoint.lng,
                      relocatePlaceId
                    );
                  }
                }
                setRelocatingClub(null);
              }}
              className="btn-amber min-h-[44px] rounded-full bg-apricot-500 px-5 text-xs font-bold text-[#073E46] cursor-pointer"
            >
              Enregistrer la position
            </button>
          </div>
        </div>
      </Modal>

      {/* Delete Club Confirmation Modal */}
      <Modal
        open={Boolean(deletingClub)}
        onClose={() => setDeletingClub(null)}
        title={`Supprimer ${deletingClub?.name || ''} ?`}
        subtitle="Cette action retire définitivement cet établissement du réseau."
        maxWidth="max-w-md"
      >
        <div className="space-y-4">
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Vérifiez que les adhérents et créneaux rattachés ont bien été transférés avant de confirmer la suppression.
          </p>
          <div className="flex flex-col-reverse sm:flex-row justify-end gap-2">
            <button
              type="button"
              onClick={() => setDeletingClub(null)}
              className="min-h-[44px] rounded-full border border-slate-300 px-4 text-xs font-bold text-slate-800 cursor-pointer dark:border-slate-600 dark:text-slate-200"
            >
              Annuler
            </button>
            <button
              type="button"
              onClick={() => {
                if (deletingClub && onDeleteClub) {
                  onDeleteClub(deletingClub.id);
                }
                setDeletingClub(null);
              }}
              className="min-h-[44px] rounded-full bg-rose-600 px-5 text-xs font-bold text-white hover:bg-rose-700 cursor-pointer"
            >
              Confirmer la suppression
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
