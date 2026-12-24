import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  CalendarClock,
  Check,
  CircleDot,
  Clock,
  Dumbbell,
  Flag,
  Flame,
  Heart,
  ImagePlus,
  MapPin,
  Music,
  Palette,
  Phone,
  Plus,
  Shield,
  Sparkles,
  Swords,
  Target,
  Trash2,
  Trophy,
  User,
  Users,
  Waves,
} from 'lucide-react';
import type { Club, Discipline, PulseClubDatabase } from '../../types/pulseclub';
import type { SaveEventPayload } from '../panels/ScheduleOrganizerPanel';
import { CLUB_IMAGES } from '../../data/seedData';
import { registerCustomDiscipline, useDisciplineCatalog } from '../../hooks/useDisciplineCatalog';
import { DEFAULT_MAP_CENTER, getClubCoords, type LatLngPoint } from '../../utils/geo';
import { getDisciplineColor } from '../../utils/disciplineColors';
import {
  buildProgramTemplatesForDisciplines,
  buildScheduleEventsFromDraft,
  CAPACITY_PRESETS,
  CITY_PRESETS,
  CLUB_WIZARD_STEPS,
  getAvailableDisciplineCatalog,
  HOURS_PRESETS,
  validateClubWizardStep,
  type ClubWizardStepId,
  type DisciplineIconKey,
  type DraftProgramItem,
} from '../../utils/clubWizard';
import { ClubLocationPicker } from '../shared/ClubLocationPicker';
import { MediaGalleryPicker } from '../shared/MediaGalleryPicker';
import { MediaImagePicker } from '../shared/MediaImagePicker';
import { Modal } from '../shared/UiPrimitives';
import { AppearanceSelectorPanel } from '../shared/AppearanceSelector';

import stepIdentityImg from '../../assets/images/club_step_identity_1798065538783.jpg';
import stepDisciplinesImg from '../../assets/images/club_step_disciplines_1798065538141.jpg';
import stepProgramsImg from '../../assets/images/club_step_programs_1798065539352.jpg';
import stepLocationImg from '../../assets/images/club_step_location_1798065539380.jpg';
import stepReadyImg from '../../assets/images/club_step_ready_1798065539587.jpg';

const STEP_ILLUSTRATIONS: Record<ClubWizardStepId, string> = {
  identity: stepIdentityImg,
  disciplines: stepDisciplinesImg,
  programs: stepProgramsImg,
  location: stepLocationImg,
  preview: stepReadyImg,
};

const QUICK_COVER_PRESETS: ReadonlyArray<{ id: string; label: string; url: string }> = [
  { id: 'preset-facade', label: 'Club lumineux', url: stepIdentityImg },
  { id: 'preset-studio', label: 'Studio collectif', url: stepProgramsImg },
  { id: 'preset-community', label: 'Ambiance club', url: stepReadyImg },
  { id: 'preset-centre', label: 'Salle moderne', url: CLUB_IMAGES.centre },
];

export function DisciplineIcon({
  iconKey,
  className = 'h-5 w-5',
}: {
  iconKey: DisciplineIconKey;
  className?: string;
}) {
  switch (iconKey) {
    case 'dumbbell':
      return <Dumbbell className={className} />;
    case 'flame':
      return <Flame className={className} />;
    case 'waves':
      return <Waves className={className} />;
    case 'circle_dot':
      return <CircleDot className={className} />;
    case 'trophy':
      return <Trophy className={className} />;
    case 'swords':
      return <Swords className={className} />;
    case 'heart':
      return <Heart className={className} />;
    case 'shield':
      return <Shield className={className} />;
    case 'target':
      return <Target className={className} />;
    case 'users':
      return <Users className={className} />;
    case 'music':
      return <Music className={className} />;
    default:
      return <Sparkles className={className} />;
  }
}

export interface ClubProfileWizardProps {
  open: boolean;
  onClose: () => void;
  db: PulseClubDatabase;
  editingClub: Club | null;
  initialStep?: ClubWizardStepId;
  prefillCoords?: LatLngPoint | null;
  prefillPlaceId?: string;
  onSaveClub: (
    payload: Omit<Club, 'id' | 'rating'>,
    editingClubId?: string
  ) => string | void;
  onSaveEvent?: (payload: SaveEventPayload) => { ok: boolean; error?: string };
}

export function ClubProfileWizard({
  open,
  onClose,
  db,
  editingClub,
  initialStep = 'identity',
  prefillCoords,
  prefillPlaceId,
  onSaveClub,
  onSaveEvent,
}: ClubProfileWizardProps) {
  const cloudDisciplines = useDisciplineCatalog();
  const dark = Boolean(db.settings.darkMode);

  const [step, setStep] = useState<ClubWizardStepId>(initialStep);
  const [stepError, setStepError] = useState('');

  // Form fields
  const [name, setName] = useState('');
  const [city, setCity] = useState('');
  const [address, setAddress] = useState('');
  const [phone, setPhone] = useState('');
  const [capacity, setCapacity] = useState(120);
  const [managerName, setManagerName] = useState('');
  const [openingHours, setOpeningHours] = useState('08h00 – 22h00');
  const [worksOnHolidays, setWorksOnHolidays] = useState(true);
  const [holidayHours, setHolidayHours] = useState('09h00 – 14h00');
  const [disciplines, setDisciplines] = useState<Discipline[]>([]);
  const [customDisciplineInput, setCustomDisciplineInput] = useState('');
  const [logoUrl, setLogoUrl] = useState('');
  const [logoUploading, setLogoUploading] = useState(false);
  const [coverUrl, setCoverUrl] = useState('');
  const [coverUploading, setCoverUploading] = useState(false);
  const [galleryUrls, setGalleryUrls] = useState<string[]>([]);
  const [galleryUploading, setGalleryUploading] = useState(false);
  const [coords, setCoords] = useState<LatLngPoint>(DEFAULT_MAP_CENTER);
  const [googlePlaceId, setGooglePlaceId] = useState<string | undefined>(undefined);
  const [programs, setPrograms] = useState<DraftProgramItem[]>([]);

  // Custom quick program form
  const [showCustomProgram, setShowCustomProgram] = useState(false);
  const [customProgTitle, setCustomProgTitle] = useState('');
  const [customProgDisc, setCustomProgDisc] = useState('');
  const [customProgStart, setCustomProgStart] = useState('18:00');
  const [customProgEnd, setCustomProgEnd] = useState('19:00');
  const [customProgPrice, setCustomProgPrice] = useState(1000);
  const [showStylePanel, setShowStylePanel] = useState(false);

  // Hydrate when modal opens or switches target club
  useEffect(() => {
    if (!open) return;
    setStep(initialStep);
    setStepError('');
    setShowCustomProgram(false);
    setShowStylePanel(false);
    setCustomDisciplineInput('');

    if (editingClub) {
      setName(editingClub.name);
      setCity(editingClub.city);
      setAddress(editingClub.address);
      setPhone(editingClub.phone === '+213 21 00 00 00' ? '' : editingClub.phone);
      setCapacity(editingClub.capacity || 120);
      setManagerName(editingClub.managerName);
      setOpeningHours(editingClub.openingHours || '08h00 – 22h00');
      setWorksOnHolidays(editingClub.worksOnHolidays !== false);
      setHolidayHours(
        editingClub.worksOnHolidays !== false
          ? editingClub.holidayHours || '09h00 – 14h00'
          : '09h00 – 14h00'
      );
      setDisciplines(editingClub.disciplines || []);
      setLogoUrl(editingClub.logoUrl || '');
      setCoverUrl(editingClub.imageUrl || stepIdentityImg);
      setGalleryUrls(editingClub.galleryUrls || []);
      setCoords(getClubCoords(editingClub));
      setGooglePlaceId(editingClub.googlePlaceId);
      setPrograms(buildProgramTemplatesForDisciplines(editingClub.disciplines || []));
    } else {
      setName('');
      setCity('');
      setAddress('');
      setPhone('');
      setCapacity(120);
      setManagerName('');
      setOpeningHours('08h00 – 22h00');
      setWorksOnHolidays(true);
      setHolidayHours('09h00 – 14h00');
      setDisciplines(['Musculation', 'Fitness & Cardio']);
      setLogoUrl('');
      setCoverUrl(stepIdentityImg);
      setGalleryUrls([]);
      setCoords(prefillCoords || DEFAULT_MAP_CENTER);
      setGooglePlaceId(prefillPlaceId);
      setPrograms(buildProgramTemplatesForDisciplines(['Musculation', 'Fitness & Cardio']));
    }
  }, [open, editingClub, initialStep, prefillCoords, prefillPlaceId]);

  // Keep program template suggestions aligned with selected disciplines
  useEffect(() => {
    if (!open) return;
    setPrograms((prev) => buildProgramTemplatesForDisciplines(disciplines, prev));
    if (!customProgDisc && disciplines.length > 0) {
      setCustomProgDisc(disciplines[0]);
    }
  }, [disciplines, open, customProgDisc]);

  const disciplineCards = useMemo(
    () => getAvailableDisciplineCatalog(cloudDisciplines, disciplines),
    [cloudDisciplines, disciplines]
  );

  const currentStepIndex = CLUB_WIZARD_STEPS.findIndex((s) => s.id === step);
  const currentStepMeta = CLUB_WIZARD_STEPS[currentStepIndex] || CLUB_WIZARD_STEPS[0];
  const selectedPrograms = programs.filter((p) => p.selected);
  const existingEventsCount = editingClub
    ? db.events.filter((e) => e.clubId === editingClub.id).length
    : 0;
  const isUploading = logoUploading || coverUploading || galleryUploading;

  const toggleDiscipline = (discName: string) => {
    setStepError('');
    setDisciplines((prev) =>
      prev.includes(discName)
        ? prev.filter((item) => item !== discName)
        : [...prev, discName]
    );
  };

  const handleAddCustomDiscipline = () => {
    const clean = customDisciplineInput.trim();
    if (!clean) return;
    const saved = registerCustomDiscipline(clean) || clean;
    if (!disciplines.some((d) => d.toLowerCase() === saved.toLowerCase())) {
      setDisciplines((prev) => [...prev, saved]);
    }
    setCustomDisciplineInput('');
    setStepError('');
  };

  const toggleProgramSelection = (templateId: string) => {
    setPrograms((prev) =>
      prev.map((p) => (p.templateId === templateId ? { ...p, selected: !p.selected } : p))
    );
  };

  const updateProgramField = <K extends keyof DraftProgramItem>(
    templateId: string,
    key: K,
    value: DraftProgramItem[K]
  ) => {
    setPrograms((prev) =>
      prev.map((p) => (p.templateId === templateId ? { ...p, [key]: value } : p))
    );
  };

  const handleAddCustomProgram = () => {
    const cleanTitle = customProgTitle.trim();
    const disc = customProgDisc || disciplines[0] || 'Sport';
    if (!cleanTitle) return;
    const id = `custom-${Date.now()}`;
    setPrograms((prev) => [
      ...prev,
      {
        templateId: id,
        selected: true,
        title: cleanTitle,
        discipline: disc,
        kind: 'cours',
        room: 'Salle principale',
        coach: managerName.trim() || 'Équipe du club',
        startTime: customProgStart || '18:00',
        endTime: customProgEnd || '19:00',
        capacity: 20,
        extraPrice: Math.max(0, customProgPrice || 0),
        level: 'Tous niveaux',
        dayOffset: 1,
      },
    ]);
    setCustomProgTitle('');
    setShowCustomProgram(false);
  };

  const goToStep = (targetStep: ClubWizardStepId) => {
    const targetIdx = CLUB_WIZARD_STEPS.findIndex((s) => s.id === targetStep);
    if (!editingClub && targetIdx > currentStepIndex) {
      const check = validateClubWizardStep(step, { name, city, disciplines, openingHours });
      if (!check.ok) {
        setStepError(check.error || 'Complétez les champs demandés.');
        return;
      }
    }
    setStepError('');
    setStep(targetStep);
  };

  const handleNext = () => {
    const check = validateClubWizardStep(step, { name, city, disciplines, openingHours });
    if (!check.ok) {
      setStepError(check.error || 'Complétez les champs demandés.');
      return;
    }
    setStepError('');
    if (currentStepIndex < CLUB_WIZARD_STEPS.length - 1) {
      setStep(CLUB_WIZARD_STEPS[currentStepIndex + 1].id);
    }
  };

  const handleBack = () => {
    setStepError('');
    if (currentStepIndex > 0) {
      setStep(CLUB_WIZARD_STEPS[currentStepIndex - 1].id);
    }
  };

  const handleFinalSave = () => {
    if (isUploading) return;
    const identityCheck = validateClubWizardStep('identity', {
      name,
      city,
      disciplines,
      openingHours,
    });
    if (!identityCheck.ok) {
      setStep('identity');
      setStepError(identityCheck.error || '');
      return;
    }
    const discCheck = validateClubWizardStep('disciplines', {
      name,
      city,
      disciplines,
      openingHours,
    });
    if (!discCheck.ok) {
      setStep('disciplines');
      setStepError(discCheck.error || '');
      return;
    }
    const locCheck = validateClubWizardStep('location', {
      name,
      city,
      disciplines,
      openingHours,
    });
    if (!locCheck.ok) {
      setStep('location');
      setStepError(locCheck.error || '');
      return;
    }

    const payload: Omit<Club, 'id' | 'rating'> = {
      name: name.trim(),
      city: city.trim(),
      address: address.trim() || 'Adresse principale',
      phone: phone.trim() || '+213 21 00 00 00',
      capacity: Math.max(20, Number(capacity) || 120),
      disciplines,
      openingHours: openingHours.trim() || '08h00 – 22h00',
      logoUrl: logoUrl || undefined,
      imageUrl: coverUrl || galleryUrls[0] || stepIdentityImg,
      galleryUrls: galleryUrls.length > 0 ? galleryUrls : undefined,
      managerName: managerName.trim() || 'Responsable club',
      worksOnHolidays,
      holidayHours: worksOnHolidays ? holidayHours.trim() || '09h00 – 14h00' : 'Fermé',
      lat: coords.lat,
      lng: coords.lng,
      googlePlaceId,
    };

    const targetClubId = onSaveClub(payload, editingClub?.id) || editingClub?.id;

    // Create any selected starter program cards as real schedule events
    if (targetClubId && onSaveEvent && selectedPrograms.length > 0) {
      const todayIso = new Date().toISOString().slice(0, 10);
      const eventsToCreate = buildScheduleEventsFromDraft(
        selectedPrograms,
        targetClubId,
        todayIso,
        managerName.trim() || 'Équipe du club'
      );
      eventsToCreate.forEach((ev) => {
        onSaveEvent(ev);
      });
    }

    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editingClub ? `Assistant · ${editingClub.name}` : 'Créer mon club facilement'}
      subtitle="5 étapes visuelles simples avec cartes et aperçu en direct"
      maxWidth="max-w-4xl"
    >
      <div className="space-y-5">
        {/* Stepper Bar (clickable visual cards) */}
        <div
          role="tablist"
          aria-label="Étapes de configuration du club"
          className="grid grid-cols-5 gap-1.5 sm:gap-2"
        >
          {CLUB_WIZARD_STEPS.map((s, idx) => {
            const isActive = s.id === step;
            const isDone = idx < currentStepIndex;
            return (
              <button
                key={s.id}
                role="tab"
                type="button"
                aria-selected={isActive}
                onClick={() => goToStep(s.id)}
                className={`group flex min-h-[44px] flex-col sm:flex-row items-center justify-center gap-1 sm:gap-2 rounded-2xl border px-2 py-2 text-center transition-colors cursor-pointer ${
                  isActive
                    ? 'border-[#073E46] bg-[#073E46] text-white dark:border-apricot-500 dark:bg-apricot-500 dark:text-[#073E46]'
                    : isDone
                    ? 'border-emerald-300 bg-emerald-50 text-emerald-900 dark:border-emerald-700/60 dark:bg-emerald-950/35 dark:text-emerald-200'
                    : 'border-slate-200 bg-slate-50 text-slate-600 hover:border-slate-300 hover:bg-white dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-300'
                }`}
              >
                <span
                  className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold font-mono tabular-nums ${
                    isActive
                      ? 'bg-apricot-500 text-[#073E46] dark:bg-[#073E46] dark:text-white'
                      : isDone
                      ? 'bg-emerald-600 text-white'
                      : 'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-200'
                  }`}
                >
                  {isDone ? <Check className="h-3.5 w-3.5" /> : s.order}
                </span>
                <span className="text-[10px] sm:text-xs font-bold leading-tight truncate max-w-full">
                  {s.shortLabel}
                </span>
              </button>
            );
          })}
        </div>

        {/* Illustrated Step Intro Banner */}
        <div className="overflow-hidden rounded-3xl border border-slate-200/90 bg-[#F7F3EB]/75 dark:border-slate-700/80 dark:bg-slate-800/55 grid grid-cols-1 md:grid-cols-12 items-stretch">
          <div className="md:col-span-4 relative min-h-[140px] md:min-h-[150px] bg-[#E6DFD2] dark:bg-slate-900">
            <img
              src={STEP_ILLUSTRATIONS[step]}
              alt={currentStepMeta.title}
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
            />
          </div>
          <div className="md:col-span-8 p-4 sm:p-5 flex flex-col justify-center gap-1.5">
            <p className="text-xs font-semibold text-apricot-700 dark:text-apricot-300">
              Étape {currentStepMeta.order} sur {CLUB_WIZARD_STEPS.length} · {currentStepMeta.shortLabel}
            </p>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-[#073E46] dark:text-white text-balance">
              {currentStepMeta.title}
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              {currentStepMeta.subtitle}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 pt-1">
              {currentStepMeta.tip}
            </p>
          </div>
        </div>

        {/* Inline Validation Error */}
        {stepError && (
          <div
            role="alert"
            className="rounded-2xl border border-rose-300 bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-800 dark:border-rose-700/60 dark:bg-rose-950/40 dark:text-rose-200"
          >
            {stepError}
          </div>
        )}

        {/* ─── STEP 1: IDENTITY & PHOTOS ─── */}
        {step === 'identity' && (
          <div className="space-y-5">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="wiz-name" className="field-label flex items-center gap-1.5">
                  <Building2 className="h-4 w-4 text-apricot-600" />
                  <span>Nom du club *</span>
                </label>
                <input
                  id="wiz-name"
                  type="text"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    setStepError('');
                  }}
                  placeholder="Ex : Club Énergie Oran"
                  className="field-input min-h-[46px]"
                />
              </div>

              <div>
                <label htmlFor="wiz-manager" className="field-label flex items-center gap-1.5">
                  <User className="h-4 w-4 text-apricot-600" />
                  <span>Nom du responsable</span>
                </label>
                <input
                  id="wiz-manager"
                  type="text"
                  value={managerName}
                  onChange={(e) => setManagerName(e.target.value)}
                  placeholder="Ex : Karim Benali"
                  className="field-input min-h-[46px]"
                />
              </div>
            </div>

            {/* Quick City Cards */}
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label htmlFor="wiz-city" className="field-label flex items-center gap-1.5 mb-0">
                  <MapPin className="h-4 w-4 text-apricot-600" />
                  <span>Votre ville / wilaya *</span>
                </label>
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  Touchez une ville ou tapez la vôtre
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {CITY_PRESETS.map((preset) => {
                  const selected = city.trim().toLowerCase() === preset.label.toLowerCase();
                  return (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => {
                        setCity(preset.label);
                        setCoords(preset.coords);
                        setStepError('');
                      }}
                      className={`min-h-[44px] rounded-2xl border px-3 py-2 text-left text-xs font-bold transition-colors cursor-pointer flex items-center justify-between gap-1.5 ${
                        selected
                          ? 'border-[#073E46] bg-[#073E46] text-white dark:border-apricot-400 dark:bg-apricot-500 dark:text-[#073E46]'
                          : 'border-slate-200 bg-white text-slate-800 hover:border-apricot-400 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100'
                      }`}
                    >
                      <span className="truncate">{preset.label}</span>
                      {selected && <Check className="h-3.5 w-3.5 shrink-0" />}
                    </button>
                  );
                })}
              </div>
              <input
                id="wiz-city"
                type="text"
                value={city}
                onChange={(e) => {
                  setCity(e.target.value);
                  setStepError('');
                }}
                placeholder="Ou écrivez votre ville / quartier…"
                className="field-input min-h-[44px] text-sm"
              />
            </div>

            {/* Phone + Capacity Cards */}
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
              <div className="lg:col-span-4">
                <label htmlFor="wiz-phone" className="field-label flex items-center gap-1.5">
                  <Phone className="h-4 w-4 text-apricot-600" />
                  <span>Téléphone d’accueil</span>
                </label>
                <input
                  id="wiz-phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+213 550 00 00 00"
                  className="field-input min-h-[46px] font-mono tabular-nums"
                />
              </div>

              <div className="lg:col-span-8 space-y-2">
                <span className="field-label flex items-center gap-1.5 mb-0">
                  <Users className="h-4 w-4 text-apricot-600" />
                  <span>Taille de votre club</span>
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {CAPACITY_PRESETS.map((preset) => {
                    const active = capacity === preset.value;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => setCapacity(preset.value)}
                        className={`min-h-[60px] rounded-2xl border p-2.5 text-left transition-colors cursor-pointer ${
                          active
                            ? 'border-[#073E46] bg-[#073E46] text-white dark:border-apricot-400 dark:bg-apricot-500 dark:text-[#073E46]'
                            : 'border-slate-200 bg-white text-slate-800 hover:border-apricot-400 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100'
                        }`}
                      >
                        <p className="text-xs font-bold leading-tight">{preset.label}</p>
                        <p
                          className={`mt-1 text-[11px] font-mono tabular-nums ${
                            active ? 'text-white/80 dark:text-[#073E46]/80' : 'text-slate-500 dark:text-slate-400'
                          }`}
                        >
                          {preset.value} places
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Cover & Logo Pickers with Ready-to-Use Illustration Presets */}
            <div className="space-y-3 pt-2 border-t border-slate-200 dark:border-slate-700">
              <div className="flex items-center gap-1.5 text-sm font-bold text-[#073E46] dark:text-white">
                <ImagePlus className="h-4 w-4 text-apricot-600" />
                <span>Logo & image de couverture (facultatif)</span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {QUICK_COVER_PRESETS.map((preset) => {
                  const active = coverUrl === preset.url;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => setCoverUrl(preset.url)}
                      className={`group relative overflow-hidden rounded-2xl border text-left transition-colors cursor-pointer ${
                        active
                          ? 'border-apricot-500 ring-2 ring-apricot-500/35'
                          : 'border-slate-200 dark:border-slate-700 hover:border-slate-400'
                      }`}
                    >
                      <div className="h-16 w-full bg-slate-100 dark:bg-slate-800">
                        <img
                          src={preset.url}
                          alt={preset.label}
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover"
                        />
                      </div>
                      <div className="flex items-center justify-between gap-1 px-2.5 py-1.5 bg-white dark:bg-slate-900">
                        <span className="text-[11px] font-semibold text-slate-800 dark:text-slate-200 truncate">
                          {preset.label}
                        </span>
                        {active && <Check className="h-3.5 w-3.5 text-apricot-600 shrink-0" />}
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <MediaImagePicker
                  label="Votre logo"
                  helperText="Carré ou rond, affiché sur votre fiche."
                  value={logoUrl}
                  onChange={setLogoUrl}
                  folder="clubs"
                  ownerId={editingClub?.id || name || 'club-logo'}
                  shape="circle"
                  fallbackIcon={<Building2 className="h-6 w-6" />}
                  uploadLabel="Importer mon logo"
                  onUploadingChange={setLogoUploading}
                  compact
                />
                <MediaImagePicker
                  label="Ou importez votre propre photo"
                  helperText="Une photo de votre salle remplace l’illustration."
                  value={coverUrl}
                  onChange={setCoverUrl}
                  folder="clubs"
                  ownerId={editingClub?.id || name || 'club-cover'}
                  shape="landscape"
                  uploadLabel="Importer une photo"
                  onUploadingChange={setCoverUploading}
                  compact
                />
              </div>
            </div>
          </div>
        )}

        {/* ─── STEP 2: DISCIPLINES CARDS ─── */}
        {step === 'disciplines' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-300">
              <span>
                <strong className="font-mono tabular-nums text-[#073E46] dark:text-white">
                  {disciplines.length}
                </strong>{' '}
                discipline{disciplines.length > 1 ? 's' : ''} sélectionnée
                {disciplines.length > 1 ? 's' : ''}
              </span>
              {disciplines.length > 0 && (
                <button
                  type="button"
                  onClick={() => setDisciplines([])}
                  className="font-semibold text-slate-500 hover:text-rose-600 cursor-pointer"
                >
                  Tout décocher
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {disciplineCards.map((card) => {
                const active = disciplines.includes(card.name);
                const theme = getDisciplineColor(card.name);
                return (
                  <button
                    key={card.name}
                    type="button"
                    aria-pressed={active}
                    onClick={() => toggleDiscipline(card.name)}
                    className={`group flex min-h-[76px] items-start gap-3 rounded-2xl border p-3.5 text-left transition-colors cursor-pointer ${
                      active
                        ? 'border-[#073E46] bg-[#073E46] text-white dark:border-apricot-400 dark:bg-apricot-500/20 dark:text-white'
                        : 'border-slate-200 bg-white text-slate-900 hover:border-slate-300 hover:bg-slate-50/70 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100'
                    }`}
                  >
                    <span
                      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${
                        active ? 'bg-apricot-500 text-[#073E46]' : `${theme.cardBg} ${theme.cardText}`
                      }`}
                    >
                      <DisciplineIcon iconKey={card.iconKey} className="h-5 w-5" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-bold truncate">{card.name}</span>
                        <span
                          className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                            active
                              ? 'border-apricot-400 bg-apricot-500 text-[#073E46]'
                              : 'border-slate-300 dark:border-slate-600'
                          }`}
                        >
                          {active && <Check className="h-3 w-3" />}
                        </span>
                      </div>
                      <p
                        className={`mt-1 text-xs leading-snug ${
                          active ? 'text-white/80 dark:text-slate-200' : 'text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        {card.description}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Add custom discipline */}
            <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50/70 p-4 dark:border-slate-700 dark:bg-slate-800/40">
              <label htmlFor="wiz-custom-disc" className="block text-xs font-bold text-[#073E46] dark:text-white mb-2">
                Votre sport n’est pas dans la liste ? Ajoutez-le en 1 clic :
              </label>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  id="wiz-custom-disc"
                  type="text"
                  value={customDisciplineInput}
                  onChange={(e) => setCustomDisciplineInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddCustomDiscipline();
                    }
                  }}
                  placeholder="Ex : Escalade, Athlétisme, Aquabike…"
                  className="field-input min-h-[44px] flex-1"
                />
                <button
                  type="button"
                  onClick={handleAddCustomDiscipline}
                  className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-full bg-[#073E46] px-5 text-xs font-bold text-white hover:bg-[#2a3054] cursor-pointer dark:bg-apricot-500 dark:text-[#073E46] whitespace-nowrap"
                >
                  <Plus className="h-4 w-4" />
                  <span>Ajouter</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ─── STEP 3: PROGRAMS & STARTER SESSIONS ─── */}
        {step === 'programs' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-300">
              <span>
                {existingEventsCount > 0 ? (
                  <>
                    Votre club a déjà{' '}
                    <strong className="font-mono tabular-nums text-[#073E46] dark:text-white">
                      {existingEventsCount}
                    </strong>{' '}
                    séance{existingEventsCount > 1 ? 's' : ''} au planning.
                  </>
                ) : (
                  'Cochez les cartes que vous voulez ajouter automatiquement à votre planning :'
                )}
              </span>
              <span className="font-semibold text-apricot-700 dark:text-apricot-300 font-mono tabular-nums">
                {selectedPrograms.length} sélectionnée{selectedPrograms.length > 1 ? 's' : ''}
              </span>
            </div>

            {programs.length === 0 ? (
              <div className="rounded-2xl border border-slate-200 bg-white p-6 text-center dark:border-slate-700 dark:bg-slate-900">
                <p className="text-sm text-slate-600 dark:text-slate-300">
                  Choisissez d’abord vos disciplines à l’étape 2 pour voir des programmes adaptés.
                </p>
                <button
                  type="button"
                  onClick={() => setStep('disciplines')}
                  className="mt-3 min-h-[42px] rounded-full bg-[#073E46] px-5 text-xs font-bold text-white cursor-pointer dark:bg-apricot-500 dark:text-[#073E46]"
                >
                  Choisir mes disciplines
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {programs.map((prog) => {
                  const discColor = getDisciplineColor(prog.discipline);
                  return (
                    <div
                      key={prog.templateId}
                      className={`rounded-2xl border p-4 transition-colors ${
                        prog.selected
                          ? 'border-[#073E46] bg-[#F7F3EB]/80 dark:border-apricot-400 dark:bg-apricot-500/12'
                          : 'border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900'
                      }`}
                    >
                      <button
                        type="button"
                        aria-pressed={prog.selected}
                        onClick={() => toggleProgramSelection(prog.templateId)}
                        className="w-full flex items-start justify-between gap-3 text-left cursor-pointer"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                            {prog.discipline} · {prog.kind === 'libre' ? 'Accès libre' : 'Cours encadré'}
                          </p>
                          <p className="mt-0.5 text-sm font-bold text-[#073E46] dark:text-white truncate">
                            {prog.title}
                          </p>
                          <p className="mt-1 flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 font-mono tabular-nums">
                            <span className="inline-flex items-center gap-1">
                              <Clock className="h-3.5 w-3.5" style={{ color: discColor.hex }} />
                              {prog.startTime}–{prog.endTime}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{prog.level}</span>
                            <span aria-hidden="true">·</span>
                            <span>{prog.extraPrice} DZD</span>
                          </p>
                        </div>
                        <span
                          className={`mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border ${
                            prog.selected
                              ? 'border-[#073E46] bg-[#073E46] text-white dark:border-apricot-400 dark:bg-apricot-500 dark:text-[#073E46]'
                              : 'border-slate-300 bg-slate-50 text-slate-400 dark:border-slate-600 dark:bg-slate-800'
                          }`}
                        >
                          {prog.selected ? <Check className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                        </span>
                      </button>

                      {prog.selected && (
                        <div className="mt-3 pt-3 border-t border-slate-200 dark:border-slate-700 grid grid-cols-2 gap-2.5">
                          <div className="col-span-2">
                            <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                              Nom affiché
                            </label>
                            <input
                              type="text"
                              value={prog.title}
                              onChange={(e) => updateProgramField(prog.templateId, 'title', e.target.value)}
                              className="field-input min-h-[40px] text-xs"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                              Début
                            </label>
                            <input
                              type="time"
                              value={prog.startTime}
                              onChange={(e) => updateProgramField(prog.templateId, 'startTime', e.target.value)}
                              className="field-input min-h-[40px] text-xs font-mono"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                              Fin
                            </label>
                            <input
                              type="time"
                              value={prog.endTime}
                              onChange={(e) => updateProgramField(prog.templateId, 'endTime', e.target.value)}
                              className="field-input min-h-[40px] text-xs font-mono"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                              Places max
                            </label>
                            <input
                              type="number"
                              min={4}
                              value={prog.capacity}
                              onChange={(e) =>
                                updateProgramField(prog.templateId, 'capacity', Number(e.target.value) || 12)
                              }
                              className="field-input min-h-[40px] text-xs font-mono tabular-nums"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                              Tarif séance (DZD)
                            </label>
                            <input
                              type="number"
                              min={0}
                              step={100}
                              value={prog.extraPrice}
                              onChange={(e) =>
                                updateProgramField(prog.templateId, 'extraPrice', Number(e.target.value) || 0)
                              }
                              className="field-input min-h-[40px] text-xs font-mono tabular-nums"
                            />
                          </div>
                          {prog.templateId.startsWith('custom-') && (
                            <div className="col-span-2 flex justify-end">
                              <button
                                type="button"
                                onClick={() =>
                                  setPrograms((prev) => prev.filter((item) => item.templateId !== prog.templateId))
                                }
                                className="inline-flex items-center gap-1 text-xs font-semibold text-rose-600 hover:underline cursor-pointer"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                                Retirer cette séance
                              </button>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {/* Add custom program card */}
            {showCustomProgram ? (
              <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-4 space-y-3 dark:border-slate-700 dark:bg-slate-800/50">
                <p className="text-xs font-bold text-[#073E46] dark:text-white">
                  Créer une séance personnalisée
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    value={customProgTitle}
                    onChange={(e) => setCustomProgTitle(e.target.value)}
                    placeholder="Ex : Initiation enfants, Cours femmes…"
                    className="field-input min-h-[42px] text-sm"
                  />
                  <select
                    value={customProgDisc}
                    onChange={(e) => setCustomProgDisc(e.target.value)}
                    className="field-input min-h-[42px] text-sm"
                  >
                    {(disciplines.length > 0 ? disciplines : ['Sport']).map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="time"
                      value={customProgStart}
                      onChange={(e) => setCustomProgStart(e.target.value)}
                      className="field-input min-h-[42px] text-sm font-mono"
                    />
                    <input
                      type="time"
                      value={customProgEnd}
                      onChange={(e) => setCustomProgEnd(e.target.value)}
                      className="field-input min-h-[42px] text-sm font-mono"
                    />
                  </div>
                  <input
                    type="number"
                    min={0}
                    step={100}
                    value={customProgPrice}
                    onChange={(e) => setCustomProgPrice(Number(e.target.value) || 0)}
                    placeholder="Tarif séance (DZD)"
                    className="field-input min-h-[42px] text-sm font-mono tabular-nums"
                  />
                </div>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowCustomProgram(false)}
                    className="min-h-[40px] rounded-full border border-slate-300 px-4 text-xs font-semibold text-slate-700 cursor-pointer dark:border-slate-600 dark:text-slate-200"
                  >
                    Annuler
                  </button>
                  <button
                    type="button"
                    onClick={handleAddCustomProgram}
                    className="min-h-[40px] rounded-full bg-[#073E46] px-5 text-xs font-bold text-white cursor-pointer dark:bg-apricot-500 dark:text-[#073E46]"
                  >
                    Ajouter au programme
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setCustomProgDisc(disciplines[0] || 'Musculation');
                  setShowCustomProgram(true);
                }}
                className="w-full min-h-[48px] rounded-2xl border border-dashed border-slate-300 bg-white px-4 text-xs font-bold text-[#073E46] hover:border-apricot-500 hover:bg-[#F7F3EB]/50 transition-colors cursor-pointer flex items-center justify-center gap-2 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              >
                <CalendarClock className="h-4 w-4 text-apricot-600" />
                <span>Ajouter un autre programme personnalisé</span>
              </button>
            )}
          </div>
        )}

        {/* ─── STEP 4: HOURS & MAP LOCATION ─── */}
        {step === 'location' && (
          <div className="space-y-5">
            <div className="space-y-2">
              <span className="field-label flex items-center gap-1.5 mb-0">
                <Clock className="h-4 w-4 text-apricot-600" />
                <span>Vos horaires habituels</span>
              </span>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {HOURS_PRESETS.map((preset) => {
                  const active = openingHours.trim() === preset.value;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => {
                        setOpeningHours(preset.value);
                        setStepError('');
                      }}
                      className={`min-h-[62px] rounded-2xl border p-2.5 text-left transition-colors cursor-pointer ${
                        active
                          ? 'border-[#073E46] bg-[#073E46] text-white dark:border-apricot-400 dark:bg-apricot-500 dark:text-[#073E46]'
                          : 'border-slate-200 bg-white text-slate-800 hover:border-apricot-400 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100'
                      }`}
                    >
                      <p className="text-xs font-bold">{preset.label}</p>
                      <p
                        className={`mt-1 text-[11px] font-mono tabular-nums ${
                          active ? 'text-white/85 dark:text-[#073E46]/85' : 'text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        {preset.value}
                      </p>
                    </button>
                  );
                })}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <div>
                  <label htmlFor="wiz-hours" className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    Horaires personnalisés
                  </label>
                  <input
                    id="wiz-hours"
                    type="text"
                    value={openingHours}
                    onChange={(e) => {
                      setOpeningHours(e.target.value);
                      setStepError('');
                    }}
                    placeholder="Ex : 08h00 – 22h00"
                    className="field-input min-h-[44px] font-mono text-sm"
                  />
                </div>
                <div className="space-y-2">
                  <button
                    type="button"
                    aria-pressed={worksOnHolidays}
                    onClick={() => setWorksOnHolidays((v) => !v)}
                    className={`w-full min-h-[44px] mt-0 sm:mt-5 inline-flex items-center justify-center gap-2 rounded-2xl border px-3 text-xs font-bold cursor-pointer ${
                      worksOnHolidays
                        ? 'border-emerald-600 bg-emerald-50 text-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200'
                        : 'border-amber-400 bg-amber-50 text-amber-900 dark:bg-amber-950/40 dark:text-amber-200'
                    }`}
                  >
                    <Flag className="h-4 w-4 shrink-0" />
                    <span>
                      {worksOnHolidays
                        ? 'Ouvert les jours fériés Algérie'
                        : 'Fermé les jours fériés Algérie'}
                    </span>
                  </button>
                  {worksOnHolidays && (
                    <input
                      type="text"
                      value={holidayHours}
                      onChange={(e) => setHolidayHours(e.target.value)}
                      placeholder="Horaires jours fériés (ex : 09h00 – 14h00)"
                      aria-label="Horaires réduits jours fériés"
                      className="field-input min-h-[40px] text-xs font-mono"
                    />
                  )}
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <label htmlFor="wiz-addr" className="field-label flex items-center gap-1.5 mb-0">
                <MapPin className="h-4 w-4 text-apricot-600" />
                <span>Adresse précise</span>
              </label>
              <input
                id="wiz-addr"
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Ex : 12 Boulevard de la Soummam"
                className="field-input min-h-[44px]"
              />
              <ClubLocationPicker
                value={coords}
                darkMode={dark}
                heightClass="h-[240px] sm:h-[280px]"
                onChange={(pt, meta) => {
                  setCoords(pt);
                  if (meta?.address && !address.trim()) {
                    setAddress(meta.address);
                  }
                  if (meta?.placeId) {
                    setGooglePlaceId(meta.placeId);
                  }
                }}
              />
            </div>
          </div>
        )}

        {/* ─── STEP 5: LIVE PREVIEW & PUBLISH ─── */}
        {step === 'preview' && (
          <div className="space-y-5">
            {/* Live Preview Card */}
            <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900 grid grid-cols-1 md:grid-cols-12 items-stretch">
              <div className="md:col-span-5 relative min-h-[190px] bg-slate-200 dark:bg-slate-800">
                <img
                  src={coverUrl || stepIdentityImg}
                  alt={name || 'Aperçu du club'}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-950/15 to-transparent" />
                <div className="absolute bottom-3 left-4 right-4 flex items-center gap-3 text-white">
                  {logoUrl ? (
                    <img
                      src={logoUrl}
                      alt={`Logo ${name}`}
                      referrerPolicy="no-referrer"
                      className="h-12 w-12 shrink-0 rounded-full border-2 border-white bg-white object-cover"
                    />
                  ) : (
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border-2 border-white/90 bg-[#073E46] text-sm font-bold text-apricot-300">
                      {(name.trim() || 'PC').slice(0, 2).toUpperCase()}
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="font-display text-lg font-bold truncate">
                      {name.trim() || 'Votre club'}
                    </p>
                    <p className="text-xs text-slate-200 truncate">
                      {city.trim() || 'Ville à préciser'}
                    </p>
                  </div>
                </div>
              </div>

              <div className="md:col-span-7 p-5 flex flex-col justify-between gap-4">
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
                    <span className="font-semibold text-[#073E46] dark:text-white">
                      {openingHours || '08h00 – 22h00'}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">{capacity} places</span>
                    <span aria-hidden="true">·</span>
                    <span>{worksOnHolidays ? 'Ouvert jours fériés' : 'Fermé jours fériés'}</span>
                  </div>

                  <p className="text-sm text-slate-600 dark:text-slate-300">
                    {address.trim() || 'Adresse principale'} ·{' '}
                    <span className="font-mono text-xs">{phone.trim() || 'Téléphone à ajouter'}</span>
                  </p>

                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Disciplines :{' '}
                    <strong className="text-slate-800 dark:text-slate-200">
                      {disciplines.join(' · ') || 'Aucune sélectionnée'}
                    </strong>
                  </p>

                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Programmes prêts à ajouter :{' '}
                    <strong className="font-mono tabular-nums text-[#073E46] dark:text-white">
                      {selectedPrograms.length}
                    </strong>{' '}
                    séance{selectedPrograms.length > 1 ? 's' : ''}
                  </p>
                </div>

                {/* Clickable Quick Edit Shortcuts */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                  {CLUB_WIZARD_STEPS.slice(0, 4).map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setStep(item.id)}
                      className="min-h-[38px] rounded-xl border border-slate-200 bg-slate-50 px-2.5 text-[11px] font-bold text-slate-700 hover:border-apricot-400 hover:bg-white cursor-pointer dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 truncate"
                    >
                      Modifier {item.shortLabel.toLowerCase()}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Optional Gallery */}
            <MediaGalleryPicker
              label="Photos supplémentaires de votre salle (carrousel)"
              helperText="Ajoutez plusieurs photos si vous souhaitez montrer les équipements et les vestiaires."
              images={galleryUrls}
              onChange={setGalleryUrls}
              folder="clubs"
              ownerId={editingClub?.id || name || 'club-gallery'}
              onUploadingChange={setGalleryUploading}
            />

            {/* Optional Style Customization (editing existing club only) */}
            {editingClub && (
              <div className="rounded-2xl border border-slate-200 p-4 dark:border-slate-700">
                <button
                  type="button"
                  aria-expanded={showStylePanel}
                  onClick={() => setShowStylePanel((v) => !v)}
                  className="w-full flex items-center justify-between gap-2 text-left text-sm font-bold text-[#073E46] dark:text-white cursor-pointer"
                >
                  <span className="inline-flex items-center gap-2">
                    <Palette className="h-4 w-4 text-apricot-600" />
                    Personnaliser les couleurs de ma fiche (optionnel)
                  </span>
                  <span className="text-xs font-semibold text-apricot-600">
                    {showStylePanel ? 'Masquer' : 'Ouvrir'}
                  </span>
                </button>
                {showStylePanel && (
                  <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800">
                    <AppearanceSelectorPanel scope="club" clubId={editingClub.id} compact />
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Footer Navigation Controls */}
        <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-2.5 pt-4 border-t border-slate-200 dark:border-slate-700">
          <div className="flex items-center gap-2">
            {currentStepIndex > 0 ? (
              <button
                type="button"
                onClick={handleBack}
                className="min-h-[46px] flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 rounded-full border border-slate-300 bg-white px-5 text-sm font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100"
              >
                <ArrowLeft className="h-4 w-4" />
                <span>Précédent</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onClose}
                className="min-h-[46px] flex-1 sm:flex-initial rounded-full border border-slate-300 bg-white px-5 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer dark:border-slate-600 dark:bg-slate-900 dark:text-slate-200"
              >
                Annuler
              </button>
            )}
          </div>

          {currentStepIndex < CLUB_WIZARD_STEPS.length - 1 ? (
            <button
              type="button"
              onClick={handleNext}
              className="btn-amber min-h-[46px] inline-flex items-center justify-center gap-2 rounded-full bg-apricot-500 px-6 text-sm font-bold text-[#073E46] hover:bg-apricot-400 cursor-pointer"
            >
              <span>Étape suivante</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          ) : (
            <button
              type="button"
              disabled={isUploading}
              onClick={handleFinalSave}
              className="btn-amber min-h-[46px] inline-flex items-center justify-center gap-2 rounded-full bg-apricot-500 px-7 text-sm font-bold text-[#073E46] hover:bg-apricot-400 cursor-pointer disabled:opacity-60"
            >
              <Check className="h-4 w-4" />
              <span>
                {editingClub ? 'Enregistrer mon club' : 'Publier mon club'}
              </span>
            </button>
          )}
        </div>
      </div>
    </Modal>
  );
}
