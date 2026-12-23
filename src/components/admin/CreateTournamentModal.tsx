import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Award,
  BookOpen,
  CalendarClock,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  MapPin,
  ShieldCheck,
  Shuffle,
  Sparkles,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import type {
  Club,
  Discipline,
  PulseClubDatabase,
  Tournament,
  TournamentFormat,
  TournamentParticipant,
} from '../../types/pulseclub';
import { CLUB_IMAGES } from '../../data/seedData';
import { DEFAULT_MAP_CENTER, type LatLngPoint } from '../../utils/geo';
import { formatCurrency } from '../../utils/logic';
import {
  buildKnockoutBracket,
  getFormatLabel,
  getSeedPairOrder,
  INTERNATIONAL_STANDARDS,
  suggestTournamentConfig,
} from '../../utils/tournaments';
import { useDisciplineCatalog } from '../../hooks/useDisciplineCatalog';
import { useSyncClubId } from '../../hooks/useSyncClubId';
import { Modal } from '../shared/UiPrimitives';
import { DatePickerField } from '../shared/FormWidgets';
import { MediaImagePicker } from '../shared/MediaImagePicker';
import { ClubLocationPicker } from '../shared/ClubLocationPicker';

type WizardStep = 1 | 2 | 3 | 4;

interface CreateTournamentModalProps {
  open: boolean;
  onClose: () => void;
  db: PulseClubDatabase;
  availableClubs: Club[];
  lockedClubId?: string;
  loadingClubs?: boolean;
  onCreated: (tournament: Tournament) => void;
}

const DEFAULT_PARTICIPANTS_BY_SIZE = (count: number, memberNames: string[]): string => {
  const pool =
    memberNames.length >= count
      ? memberNames.slice(0, count)
      : [
          ...memberNames,
          ...Array.from(
            { length: Math.max(0, count - memberNames.length) },
            (_, i) => `Équipe Open ${i + 1}`
          ),
        ];
  return pool.slice(0, count).join('\n');
};

const STEP_META: { id: WizardStep; label: string; short: string }[] = [
  { id: 1, label: 'Identité & lieu', short: 'Identité' },
  { id: 2, label: 'Format & normes', short: 'Format' },
  { id: 3, label: 'Arbitrage & budget', short: 'Arbitrage' },
  { id: 4, label: 'Inscrits & tableau', short: 'Tableau' },
];

export function CreateTournamentModal({
  open,
  onClose,
  db,
  availableClubs,
  lockedClubId,
  loadingClubs = false,
  onCreated,
}: CreateTournamentModalProps) {
  const disciplineOptions = useDisciplineCatalog();
  const currency = db.settings.currency || 'DZD';

  const [step, setStep] = useState<WizardStep>(1);
  const [error, setError] = useState('');

  // Step 1 — Identity, Club & Venue
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [discipline, setDiscipline] = useState<Discipline>('');
  const [clubId, setClubId] = useState(lockedClubId || availableClubs[0]?.id || '');
  const [category, setCategory] = useState<NonNullable<Tournament['category']>>('Open');
  const [playMode, setPlayMode] = useState<NonNullable<Tournament['playMode']>>('doubles');
  const [levelRequired, setLevelRequired] =
    useState<NonNullable<Tournament['levelRequired']>>('Tous niveaux');
  const [minAge, setMinAge] = useState(16);
  const [maxAge, setMaxAge] = useState(65);
  const [venueName, setVenueName] = useState('');
  const [venuePoint, setVenuePoint] = useState<LatLngPoint | null>(null);
  const [showMap, setShowMap] = useState(false);
  const [imageUrl, setImageUrl] = useState('');
  const [imageUploading, setImageUploading] = useState(false);

  // Step 2 — Format, Standards & Scheduling
  const [format, setFormat] = useState<TournamentFormat>('poules_elimination');
  const [startDate, setStartDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [endDate, setEndDate] = useState('');
  const [startTime, setStartTime] = useState('09:00');
  const [registrationDeadline, setRegistrationDeadline] = useState('');
  const [courtsCount, setCourtsCount] = useState(2);
  const [scoringRule, setScoringRule] = useState('');
  const [matchDurationLabel, setMatchDurationLabel] = useState('');
  const [restMinutes, setRestMinutes] = useState(30);
  const [includeThirdPlace, setIncludeThirdPlace] = useState(true);
  const [consolationBracket, setConsolationBracket] = useState(false);

  // Step 3 — Fees, Officiating & Safety
  const [entryFee, setEntryFee] = useState(2000);
  const [prizePool, setPrizePool] = useState('40 000 DZD en crédits prépayés + trophées');
  const [refereeName, setRefereeName] = useState('');
  const [organizerPhone, setOrganizerPhone] = useState('');
  const [medicalCertificateRequired, setMedicalCertificateRequired] = useState(true);
  const [insuranceRequired, setInsuranceRequired] = useState(true);
  const [rulesSummary, setRulesSummary] = useState('');

  // Step 4 — Participants & Seeding
  const [participantsText, setParticipantsText] = useState(() =>
    DEFAULT_PARTICIPANTS_BY_SIZE(
      8,
      db.members.slice(0, 8).map((m) => m.fullName)
    )
  );

  // Keep clubId synced when clubs hydrate asynchronously (allow '' for independent events only if unlocked)
  useSyncClubId(
    availableClubs,
    clubId,
    setClubId,
    lockedClubId || availableClubs[0]?.id,
    { allowEmpty: !lockedClubId }
  );

  // Pre-fill defaults when modal opens
  useEffect(() => {
    if (!open) return;
    setStep(1);
    setError('');
    if (!discipline && disciplineOptions.length > 0) {
      const firstDisc = disciplineOptions[0];
      setDiscipline(firstDisc);
      const std = INTERNATIONAL_STANDARDS[firstDisc];
      if (std) {
        setFormat(std.recommendedFormat);
        setScoringRule(std.scoringRule);
        setMatchDurationLabel(std.matchDurationLabel);
        setRestMinutes(std.minRestMinutes);
      }
    }
    if (lockedClubId) {
      setClubId(lockedClubId);
    } else if (!clubId && availableClubs.length > 0) {
      setClubId(availableClubs[0].id);
    }
  }, [open, discipline, disciplineOptions, clubId, availableClubs, lockedClubId]);

  const parsedNames = useMemo(
    () =>
      participantsText
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean)
        .slice(0, 16),
    [participantsText]
  );

  const liveRec = useMemo(
    () => suggestTournamentConfig(discipline, Math.max(2, parsedNames.length), includeThirdPlace),
    [discipline, parsedNames.length, includeThirdPlace]
  );

  const selectedClub = useMemo(
    () => availableClubs.find((c) => c.id === clubId) || null,
    [availableClubs, clubId]
  );

  // Parallel schedule duration accounting for courtsCount + restMinutes
  const estimatedParallelHours = useMemo(() => {
    const safeCourts = Math.max(1, Math.min(16, courtsCount || 1));
    const avgMatchMin =
      discipline === 'Basket-ball'
        ? 18
        : discipline === 'Natation'
        ? 12
        : discipline === 'Boxe & MMA'
        ? 20
        : discipline === 'CrossFit'
        ? 25
        : 60;
    const totalMatches = liveRec.estimatedTotalMatches;
    const waves = Math.ceil(totalMatches / safeCourts);
    const totalMinutes = waves * avgMatchMin + Math.max(0, liveRec.estimatedRounds - 1) * restMinutes;
    return Math.round((totalMinutes / 60) * 10) / 10;
  }, [courtsCount, discipline, liveRec.estimatedTotalMatches, liveRec.estimatedRounds, restMinutes]);

  const estimatedRevenue = Math.max(0, entryFee) * parsedNames.length;

  // Protected first-round seed preview
  const firstRoundPreview = useMemo(() => {
    const pairs = getSeedPairOrder(liveRec.suggestedBracketSize);
    return pairs.map(([seedA, seedB], idx) => ({
      idx: idx + 1,
      seedA,
      nameA: parsedNames[seedA - 1] || null,
      seedB,
      nameB: parsedNames[seedB - 1] || null,
    }));
  }, [liveRec.suggestedBracketSize, parsedNames]);

  const applyOfficialStandard = (targetDisc?: Discipline) => {
    const d = targetDisc || discipline;
    const std = INTERNATIONAL_STANDARDS[d];
    if (std) {
      setFormat(std.recommendedFormat);
      setScoringRule(std.scoringRule);
      setMatchDurationLabel(std.matchDurationLabel);
      setRestMinutes(std.minRestMinutes);
      setIncludeThirdPlace(true);
      setRulesSummary(
        `Règlement officiel ${std.body} (${std.code}). ${std.scoringRule}. Repos minimal : ${std.minRestMinutes} min. Départage : ${std.tieBreakers.join(' → ')}.`
      );
    } else {
      setRulesSummary(
        `Règlement du tournoi ${d || 'multi-sports'} : ponctualité exigée 15 min avant chaque match, arbitrage sportif et respect des décisions du juge-arbitre.`
      );
    }
  };

  const handleShuffle = () => {
    if (parsedNames.length < 2) return;
    const copy = [...parsedNames];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    setParticipantsText(copy.join('\n'));
  };

  const handleImportClubMembers = () => {
    const clubMembers = db.members.filter((m) =>
      clubId ? m.clubId === clubId : true
    );
    const pool = (clubMembers.length > 0 ? clubMembers : db.members)
      .slice(0, 16)
      .map((m) => m.fullName);
    if (pool.length === 0) {
      setError('Aucun adhérent disponible à importer.');
      return;
    }
    setError('');
    setParticipantsText(pool.join('\n'));
  };

  // Readiness checklist for Step 3 & Step 4
  const readinessItems = useMemo(
    () => [
      { label: 'Nom & discipline définis', ok: Boolean(title.trim() && discipline) },
      { label: 'Club hôte ou lieu renseigné', ok: Boolean(clubId || venueName.trim()) },
      { label: 'Date & terrains configurés', ok: Boolean(startDate && courtsCount >= 1) },
      { label: 'Juge-arbitre désigné', ok: Boolean(refereeName.trim()) },
      { label: 'Sécurité (certificat / assurance)', ok: medicalCertificateRequired || insuranceRequired },
      { label: 'Règlement résumé rédigé', ok: Boolean(rulesSummary.trim()) },
      {
        label: `Effectif équilibré (${parsedNames.length}/${liveRec.suggestedBracketSize})`,
        ok: parsedNames.length >= 4 && liveRec.byesCount === 0,
      },
    ],
    [
      title,
      discipline,
      clubId,
      venueName,
      startDate,
      courtsCount,
      refereeName,
      medicalCertificateRequired,
      insuranceRequired,
      rulesSummary,
      parsedNames.length,
      liveRec.suggestedBracketSize,
      liveRec.byesCount,
    ]
  );

  const readinessScore = Math.round(
    (readinessItems.filter((item) => item.ok).length / readinessItems.length) * 100
  );

  const validateStep = (target: WizardStep): boolean => {
    setError('');
    if (target === 1) {
      if (!title.trim()) {
        setError('Veuillez indiquer un nom pour le tournoi.');
        return false;
      }
      if (!discipline) {
        setError('Sélectionnez une discipline du catalogue.');
        return false;
      }
    }
    if (target === 2) {
      if (!startDate) {
        setError('Indiquez la date de début du tournoi.');
        return false;
      }
      if (endDate && endDate < startDate) {
        setError('La date de fin ne peut pas précéder la date de début.');
        return false;
      }
      if (registrationDeadline && registrationDeadline > startDate) {
        setError('La clôture des inscriptions doit être avant ou le jour du début.');
        return false;
      }
    }
    return true;
  };

  const goNext = () => {
    if (!validateStep(step)) return;
    setStep((s) => Math.min(4, s + 1) as WizardStep);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!title.trim()) {
      setStep(1);
      setError('Veuillez indiquer un nom pour le tournoi.');
      return;
    }
    if (!discipline) {
      setStep(1);
      setError('Sélectionnez une discipline active du catalogue.');
      return;
    }
    if (parsedNames.length < 3) {
      setStep(4);
      setError('Ajoutez au moins 3 participants ou équipes pour générer un tableau.');
      return;
    }

    const effectiveClubId = lockedClubId || clubId || '';
    const idPrefix = `tr-${Date.now()}`;
    const participants: TournamentParticipant[] = parsedNames.map((name, idx) => {
      const matchedMember = db.members.find(
        (m) => m.fullName.toLowerCase() === name.toLowerCase()
      );
      return {
        id: `${idPrefix}-p${idx + 1}`,
        name,
        seed: idx + 1,
        clubId: matchedMember?.clubId || effectiveClubId || 'independent',
        memberId: matchedMember?.id,
      };
    });

    const matches = buildKnockoutBracket(
      participants,
      liveRec.suggestedBracketSize,
      includeThirdPlace,
      idPrefix
    );

    const newTournament: Tournament = {
      id: idPrefix,
      title: title.trim(),
      description: description.trim() || undefined,
      clubId: effectiveClubId,
      discipline,
      format,
      bracketSize: liveRec.suggestedBracketSize,
      includeThirdPlace,
      consolationBracket,
      standardRef: liveRec.standard.code,
      scoringRule: scoringRule.trim() || liveRec.standard.scoringRule,
      matchDurationLabel: matchDurationLabel.trim() || liveRec.standard.matchDurationLabel,
      restMinutes: Math.max(0, restMinutes),
      prizePool: prizePool.trim() || 'Trophée du club',
      entryFee: Math.max(0, entryFee),
      startDate,
      endDate: endDate || undefined,
      startTime: startTime || undefined,
      registrationDeadline: registrationDeadline || undefined,
      venueName: venueName.trim() || selectedClub?.name || undefined,
      venueAddress: venueName.trim() || selectedClub?.address || undefined,
      venueLat: venuePoint?.lat,
      venueLng: venuePoint?.lng,
      courtsCount: Math.max(1, courtsCount),
      category,
      playMode,
      minAge: Math.min(minAge, maxAge),
      maxAge: Math.max(minAge, maxAge),
      levelRequired,
      refereeName: refereeName.trim() || undefined,
      organizerPhone: organizerPhone.trim() || undefined,
      medicalCertificateRequired,
      insuranceRequired,
      rulesSummary: rulesSummary.trim() || undefined,
      status: 'en_cours',
      participants,
      matches,
      imageUrl: imageUrl || CLUB_IMAGES.tournament,
      createdAt: new Date().toISOString().slice(0, 10),
    };

    onCreated(newTournament);
    setTitle('');
    setDescription('');
    setVenueName('');
    setVenuePoint(null);
    setShowMap(false);
    setImageUrl('');
    setStep(1);
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Créer un nouveau tournoi (mode expert)"
      subtitle="Configuration complète guidée par les normes fédérales, la capacité des terrains et les têtes de série"
      maxWidth="max-w-3xl"
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        {/* Stepper Bar */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {STEP_META.map((item) => {
            const active = step === item.id;
            const done = step > item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  if (item.id < step || validateStep(step)) {
                    setStep(item.id);
                  }
                }}
                className={`flex items-center gap-2 rounded-2xl border px-3 py-2.5 text-left transition-colors cursor-pointer ${
                  active
                    ? 'border-petrol-800 bg-petrol-800 text-white'
                    : done
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-800/50 dark:bg-emerald-950/30 dark:text-emerald-200'
                    : 'border-petrol-100 bg-white text-petrol-700 hover:bg-petrol-50 dark:border-white/10 dark:bg-white/5 dark:text-slate-300'
                }`}
              >
                <span
                  className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-extrabold ${
                    active
                      ? 'bg-apricot-500 text-petrol-950'
                      : done
                      ? 'bg-emerald-600 text-white'
                      : 'bg-petrol-100 text-petrol-800 dark:bg-white/10 dark:text-slate-200'
                  }`}
                >
                  {done ? <Check className="h-3.5 w-3.5" /> : item.id}
                </span>
                <span className="min-w-0">
                  <span className="block text-[11px] font-bold truncate sm:hidden">
                    {item.short}
                  </span>
                  <span className="hidden sm:block text-xs font-bold truncate">
                    {item.label}
                  </span>
                </span>
              </button>
            );
          })}
        </div>

        {error && (
          <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-medium text-red-700 dark:border-red-900/60 dark:bg-red-950/50 dark:text-red-200">
            <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {/* STEP 1 — Identity, Club & Venue */}
        {step === 1 && (
          <div className="space-y-4">
            <MediaImagePicker
              label="Affiche / bannière du tournoi (facultatif)"
              helperText="Affichée sur la fiche tournoi, les partages et le portail visiteur."
              value={imageUrl}
              onChange={setImageUrl}
              folder="clubs"
              ownerId={clubId || 'tournament'}
              shape="landscape"
              compact
              uploadLabel="Importer affiche"
              onUploadingChange={setImageUploading}
            />

            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label htmlFor="tr-title" className="field-label">
                  Nom officiel du tournoi *
                </label>
                <input
                  id="tr-title"
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Ex : Open de Printemps Padel Alger 2026"
                  className="field-input"
                />
              </div>

              <div>
                <label htmlFor="tr-disc" className="field-label">
                  Discipline *
                </label>
                <select
                  id="tr-disc"
                  value={discipline}
                  onChange={(e) => {
                    const next = e.target.value as Discipline;
                    setDiscipline(next);
                    const std = INTERNATIONAL_STANDARDS[next];
                    if (std) {
                      setFormat(std.recommendedFormat);
                      setScoringRule(std.scoringRule);
                      setMatchDurationLabel(std.matchDurationLabel);
                      setRestMinutes(std.minRestMinutes);
                    }
                  }}
                  className="field-select"
                >
                  {disciplineOptions.length === 0 && (
                    <option value="">Aucune discipline</option>
                  )}
                  {disciplineOptions.map((d) => (
                    <option key={d} value={d}>
                      {d}
                      {INTERNATIONAL_STANDARDS[d]
                        ? ` (${INTERNATIONAL_STANDARDS[d]?.code})`
                        : ''}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="tr-club" className="field-label">
                  Club hôte
                </label>
                <select
                  id="tr-club"
                  value={lockedClubId || clubId}
                  disabled={Boolean(lockedClubId)}
                  onChange={(e) => setClubId(e.target.value)}
                  className="field-select disabled:opacity-75 disabled:cursor-not-allowed"
                >
                  {!lockedClubId && <option value="">Événement indépendant (hors club)</option>}
                  {(lockedClubId
                    ? availableClubs.filter((c) => c.id === lockedClubId)
                    : availableClubs
                  ).map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                      {c.city ? ` — ${c.city}` : ''}
                    </option>
                  ))}
                </select>
                {availableClubs.length === 0 && (
                  <p className="mt-1 text-[11px] text-petrol-600 dark:text-slate-400">
                    {loadingClubs
                      ? 'Chargement des clubs du réseau…'
                      : 'Aucun club validé disponible — indiquez un lieu ci-dessous.'}
                  </p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <label className="field-label">Catégorie</label>
                <select
                  value={category}
                  onChange={(e) =>
                    setCategory(e.target.value as NonNullable<Tournament['category']>)
                  }
                  className="field-select"
                >
                  <option value="Open">Open</option>
                  <option value="Hommes">Hommes</option>
                  <option value="Femmes">Femmes</option>
                  <option value="Mixte">Mixte</option>
                  <option value="Juniors">Juniors</option>
                  <option value="Vétérans">Vétérans</option>
                  <option value="Élite">Élite</option>
                </select>
              </div>
              <div>
                <label className="field-label">Mode</label>
                <select
                  value={playMode}
                  onChange={(e) =>
                    setPlayMode(e.target.value as NonNullable<Tournament['playMode']>)
                  }
                  className="field-select"
                >
                  <option value="individuel">Individuel</option>
                  <option value="doubles">Doubles / Paires</option>
                  <option value="equipes">Équipes</option>
                </select>
              </div>
              <div>
                <label className="field-label">Niveau</label>
                <select
                  value={levelRequired}
                  onChange={(e) =>
                    setLevelRequired(
                      e.target.value as NonNullable<Tournament['levelRequired']>
                    )
                  }
                  className="field-select"
                >
                  <option value="Tous niveaux">Tous niveaux</option>
                  <option value="Débutant">Débutant</option>
                  <option value="Intermédiaire">Intermédiaire</option>
                  <option value="Avancé">Avancé</option>
                  <option value="Compétition">Compétition</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                <div>
                  <label className="field-label">Âge min</label>
                  <input
                    type="number"
                    min={6}
                    max={80}
                    value={minAge}
                    onChange={(e) => setMinAge(Number(e.target.value) || 12)}
                    className="field-input px-2"
                  />
                </div>
                <div>
                  <label className="field-label">max</label>
                  <input
                    type="number"
                    min={10}
                    max={99}
                    value={maxAge}
                    onChange={(e) => setMaxAge(Number(e.target.value) || 65)}
                    className="field-input px-2"
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="field-label">Présentation / description (facultatif)</label>
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Contexte, ambiance, accueil des spectateurs, buvette, streaming…"
                className="field-input min-h-[68px]"
              />
            </div>

            {/* Optional Venue & Map Picker */}
            <div className="rounded-2xl border border-petrol-200/70 bg-petrol-50/50 p-3.5 space-y-2.5 dark:border-white/10 dark:bg-white/5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="field-label mb-0 flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 text-apricot-600" />
                  <span>Lieu / complexe sportif &amp; carte (facultatif)</span>
                </label>
                <div className="flex items-center gap-2">
                  {venuePoint && (
                    <button
                      type="button"
                      onClick={() => setVenuePoint(null)}
                      className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 text-[11px] font-semibold text-rose-600 border border-rose-200 cursor-pointer dark:bg-petrol-900"
                    >
                      <X className="h-3 w-3" />
                      <span>Retirer</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setShowMap((v) => !v)}
                    className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-xs font-bold text-petrol-800 border border-petrol-200 cursor-pointer dark:bg-petrol-900 dark:text-slate-100"
                  >
                    <MapPin className="h-3.5 w-3.5 text-apricot-600" />
                    <span>{showMap ? 'Masquer la carte' : 'Localiser sur la carte'}</span>
                  </button>
                </div>
              </div>
              <input
                type="text"
                value={venueName}
                onChange={(e) => setVenueName(e.target.value)}
                placeholder={
                  selectedClub
                    ? `Par défaut : ${selectedClub.name}${selectedClub.address ? ` (${selectedClub.address})` : ''}`
                    : 'Ex : Complexe sportif, stade, salle couverte…'
                }
                className="field-input bg-white dark:bg-petrol-950/60"
              />
              {venuePoint && (
                <p className="text-[11px] font-medium text-emerald-700 dark:text-emerald-300 flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                  <span>
                    Position GPS : {venuePoint.lat.toFixed(5)}, {venuePoint.lng.toFixed(5)}
                  </span>
                </p>
              )}
              {showMap && (
                <div className="pt-1 w-full min-w-0">
                  <ClubLocationPicker
                    value={venuePoint || DEFAULT_MAP_CENTER}
                    onChange={(pt, meta) => {
                      setVenuePoint(pt);
                      if (meta?.address && !venueName.trim()) {
                        setVenueName(meta.address);
                      }
                    }}
                    heightClass="h-[210px]"
                  />
                </div>
              )}
            </div>
          </div>
        )}

        {/* STEP 2 — Format, Standards & Scheduling */}
        {step === 2 && (
          <div className="space-y-4">
            <div className="rounded-2xl border border-petrol-200/80 bg-petrol-50/80 p-4 space-y-2 dark:border-petrol-700/60 dark:bg-petrol-900/40">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-bold text-petrol-950 dark:text-apricot-200 flex items-center gap-1.5">
                  <BookOpen className="h-4 w-4 text-apricot-600" />
                  Norme officielle · {liveRec.standard.body} ({liveRec.standard.code})
                </p>
                <button
                  type="button"
                  onClick={() => applyOfficialStandard()}
                  className="inline-flex items-center gap-1 rounded-full bg-petrol-800 px-3 py-1 text-[11px] font-bold text-white hover:bg-petrol-700 cursor-pointer"
                >
                  <Sparkles className="h-3 w-3 text-apricot-400" />
                  <span>Appliquer la norme</span>
                </button>
              </div>
              <ul className="space-y-1 text-xs text-petrol-900/90 dark:text-slate-200">
                {liveRec.advice.map((line, i) => (
                  <li key={i}>• {line}</li>
                ))}
              </ul>
              <p className="text-[11px] text-petrol-700 dark:text-apricot-300">
                Départage conseillé :{' '}
                {liveRec.standard.tieBreakers.length > 0
                  ? liveRec.standard.tieBreakers.join(' → ')
                  : 'Confrontation directe'}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <DatePickerField
                id="tr-start-date"
                label="Date de début *"
                value={startDate}
                onChange={setStartDate}
              />
              <DatePickerField
                id="tr-end-date"
                label="Date de fin (facultatif)"
                value={endDate}
                onChange={setEndDate}
              />
              <div>
                <label className="field-label flex items-center gap-1.5">
                  <CalendarClock className="h-3.5 w-3.5" />
                  <span>Heure du 1er match</span>
                </label>
                <input
                  type="time"
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  className="field-input"
                />
              </div>
              <DatePickerField
                id="tr-reg-deadline"
                label="Clôture des inscriptions (facultatif)"
                value={registrationDeadline}
                onChange={setRegistrationDeadline}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              <div>
                <label className="field-label">Format de compétition</label>
                <select
                  value={format}
                  onChange={(e) => setFormat(e.target.value as TournamentFormat)}
                  className="field-select"
                >
                  <option value="elimination_directe">Élimination directe</option>
                  <option value="poules_elimination">Poules + Élimination</option>
                  <option value="championnat">Championnat / Points</option>
                </select>
              </div>
              <div>
                <label className="field-label">Terrains / pistes dispo</label>
                <input
                  type="number"
                  min={1}
                  max={16}
                  value={courtsCount}
                  onChange={(e) => setCourtsCount(Math.max(1, Number(e.target.value) || 1))}
                  className="field-input font-mono tabular-nums"
                />
              </div>
              <div>
                <label className="field-label">Repos min. (minutes)</label>
                <input
                  type="number"
                  min={0}
                  max={240}
                  step={5}
                  value={restMinutes}
                  onChange={(e) => setRestMinutes(Math.max(0, Number(e.target.value) || 0))}
                  className="field-input font-mono tabular-nums"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="field-label">Règle de score officielle</label>
                <input
                  type="text"
                  value={scoringRule}
                  onChange={(e) => setScoringRule(e.target.value)}
                  placeholder={liveRec.standard.scoringRule}
                  className="field-input"
                />
              </div>
              <div>
                <label className="field-label">Durée estimée par match</label>
                <input
                  type="text"
                  value={matchDurationLabel}
                  onChange={(e) => setMatchDurationLabel(e.target.value)}
                  placeholder={liveRec.standard.matchDurationLabel}
                  className="field-input"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <label className="flex items-start gap-2.5 rounded-2xl border border-petrol-100 bg-white p-3 text-xs cursor-pointer dark:border-white/10 dark:bg-white/5">
                <input
                  type="checkbox"
                  checked={includeThirdPlace}
                  onChange={(e) => setIncludeThirdPlace(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-slate-300 text-apricot-600"
                />
                <span>
                  <strong className="block text-petrol-900 dark:text-white">
                    Petite finale (3e place)
                  </strong>
                  <span className="text-petrol-600 dark:text-slate-300">
                    Recommandée par la FIP &amp; la FIBA pour un podium complet.
                  </span>
                </span>
              </label>

              <label className="flex items-start gap-2.5 rounded-2xl border border-petrol-100 bg-white p-3 text-xs cursor-pointer dark:border-white/10 dark:bg-white/5">
                <input
                  type="checkbox"
                  checked={consolationBracket}
                  onChange={(e) => setConsolationBracket(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-slate-300 text-apricot-600"
                />
                <span>
                  <strong className="block text-petrol-900 dark:text-white">
                    Tableau consolante (matchs de classement)
                  </strong>
                  <span className="text-petrol-600 dark:text-slate-300">
                    Garantit au moins 2 matchs aux éliminés du 1er tour.
                  </span>
                </span>
              </label>
            </div>

            {/* Live Duration Forecast */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-petrol-900 px-4 py-3 text-white">
              <div className="text-xs">
                <span className="text-white/75">Étapes générées : </span>
                <strong>{liveRec.stageLabels.join(' → ')}</strong>
              </div>
              <div className="text-xs font-mono tabular-nums text-apricot-300 font-bold">
                ~{estimatedParallelHours} h sur {courtsCount} terrain{courtsCount > 1 ? 's' : ''} ({liveRec.estimatedTotalMatches} matchs)
              </div>
            </div>
          </div>
        )}

        {/* STEP 3 — Fees, Officiating & Safety */}
        {step === 3 && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              <div>
                <label className="field-label">Frais d’inscription ({currency})</label>
                <input
                  type="number"
                  min={0}
                  step={100}
                  value={entryFee}
                  onChange={(e) => setEntryFee(Math.max(0, Number(e.target.value) || 0))}
                  className="field-input font-mono tabular-nums"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="field-label">Dotation / récompenses</label>
                <input
                  type="text"
                  value={prizePool}
                  onChange={(e) => setPrizePool(e.target.value)}
                  placeholder="Ex : 50 000 DZD + coupes & médailles"
                  className="field-input"
                />
              </div>
            </div>

            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs dark:border-emerald-800/50 dark:bg-emerald-950/30">
              <span className="text-emerald-900 dark:text-emerald-200">
                Recettes prévisionnelles ({parsedNames.length} inscrits × {formatCurrency(entryFee, currency)})
              </span>
              <span className="font-mono text-sm font-extrabold tabular-nums text-emerald-800 dark:text-emerald-300">
                {formatCurrency(estimatedRevenue, currency)}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="field-label">Juge-arbitre / directeur sportif</label>
                <input
                  type="text"
                  value={refereeName}
                  onChange={(e) => setRefereeName(e.target.value)}
                  placeholder="Ex : Karim Benali (Arbitre Fédéral)"
                  className="field-input"
                />
              </div>
              <div>
                <label className="field-label">Téléphone organisation / urgence</label>
                <input
                  type="tel"
                  value={organizerPhone}
                  onChange={(e) => setOrganizerPhone(e.target.value)}
                  placeholder="Ex : 0550 12 34 56"
                  className="field-input"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <label className="flex items-center gap-2.5 rounded-2xl border border-petrol-100 bg-white p-3 text-xs font-medium cursor-pointer dark:border-white/10 dark:bg-white/5">
                <input
                  type="checkbox"
                  checked={medicalCertificateRequired}
                  onChange={(e) => setMedicalCertificateRequired(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-apricot-600"
                />
                <ShieldCheck className="h-4 w-4 text-emerald-600 shrink-0" />
                <span>Certificat médical d’aptitude obligatoire</span>
              </label>

              <label className="flex items-center gap-2.5 rounded-2xl border border-petrol-100 bg-white p-3 text-xs font-medium cursor-pointer dark:border-white/10 dark:bg-white/5">
                <input
                  type="checkbox"
                  checked={insuranceRequired}
                  onChange={(e) => setInsuranceRequired(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-apricot-600"
                />
                <Award className="h-4 w-4 text-apricot-600 shrink-0" />
                <span>Assurance / licence sportive obligatoire</span>
              </label>
            </div>

            <div>
              <div className="flex items-center justify-between gap-2 mb-1">
                <label className="field-label mb-0">Règlement résumé &amp; consignes</label>
                <button
                  type="button"
                  onClick={() => applyOfficialStandard()}
                  className="text-[11px] font-bold text-petrol-800 underline hover:text-apricot-600 cursor-pointer dark:text-apricot-300"
                >
                  Pré-remplir depuis la norme {liveRec.standard.code}
                </button>
              </div>
              <textarea
                rows={3}
                value={rulesSummary}
                onChange={(e) => setRulesSummary(e.target.value)}
                placeholder="Tenue, convocation, délai de forfait (WO), fair-play, arbitrage…"
                className="field-input"
              />
            </div>

            {/* Expert Readiness Checklist */}
            <div className="rounded-2xl border border-petrol-100 bg-petrol-50/60 p-4 space-y-2.5 dark:border-white/10 dark:bg-white/5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-bold text-petrol-900 dark:text-white">
                  Checklist de préparation expert
                </p>
                <span className="font-mono text-xs font-extrabold tabular-nums text-petrol-800 dark:text-apricot-300">
                  {readinessScore}% prêt
                </span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-petrol-100 dark:bg-white/10 overflow-hidden">
                <div
                  className="h-full rounded-full bg-emerald-500 transition-all duration-300"
                  style={{ width: `${readinessScore}%` }}
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs">
                {readinessItems.map((item) => (
                  <div
                    key={item.label}
                    className={`flex items-center gap-1.5 ${
                      item.ok
                        ? 'text-emerald-700 dark:text-emerald-300 font-medium'
                        : 'text-amber-700 dark:text-amber-300'
                    }`}
                  >
                    {item.ok ? (
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                    ) : (
                      <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                    )}
                    <span className="truncate">{item.label}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* STEP 4 — Participants, Seeding & Bracket Preview */}
        {step === 4 && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label
                htmlFor="tr-participants"
                className="text-xs font-bold text-petrol-900 dark:text-white flex items-center gap-1.5"
              >
                <Users className="h-4 w-4 text-apricot-600" />
                <span>
                  Participants / Équipes (1 par ligne, ordre = tête de série) — {parsedNames.length}
                </span>
              </label>
              <div className="flex flex-wrap items-center gap-1.5">
                {([4, 8, 16] as const).map((sz) => (
                  <button
                    key={sz}
                    type="button"
                    onClick={() =>
                      setParticipantsText(
                        DEFAULT_PARTICIPANTS_BY_SIZE(
                          sz,
                          db.members.map((m) => m.fullName)
                        )
                      )
                    }
                    className="rounded-lg border border-petrol-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-petrol-800 hover:bg-petrol-50 cursor-pointer dark:border-white/15 dark:bg-white/5 dark:text-slate-100"
                  >
                    Remplir {sz}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={handleImportClubMembers}
                  className="rounded-lg border border-petrol-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-petrol-800 hover:bg-petrol-50 cursor-pointer dark:border-white/15 dark:bg-white/5 dark:text-slate-100"
                >
                  Importer adhérents
                </button>
                <button
                  type="button"
                  onClick={handleShuffle}
                  className="inline-flex items-center gap-1 rounded-lg border border-apricot-300 bg-apricot-50 px-2.5 py-1.5 text-xs font-bold text-petrol-900 hover:bg-apricot-100 cursor-pointer"
                >
                  <Shuffle className="h-3 w-3" />
                  <span>Tirage</span>
                </button>
              </div>
            </div>

            <textarea
              id="tr-participants"
              rows={6}
              value={participantsText}
              onChange={(e) => setParticipantsText(e.target.value)}
              placeholder="Équipe 1&#10;Équipe 2&#10;Équipe 3&#10;..."
              className="field-input font-mono text-sm leading-relaxed py-3"
            />

            {/* First Round Protected Seeding Preview */}
            <div className="rounded-2xl border border-petrol-100 bg-petrol-50/60 p-3.5 space-y-2.5 dark:border-white/10 dark:bg-white/5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <p className="font-bold text-petrol-900 dark:text-white">
                  Aperçu du 1er tour protégé ({liveRec.suggestedBracketSize} places · {liveRec.byesCount} BYE)
                </p>
                <span className="text-[11px] font-semibold text-petrol-600 dark:text-slate-300">
                  {liveRec.standard.code}
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {firstRoundPreview.map((pair) => (
                  <div
                    key={pair.idx}
                    className="flex items-center justify-between gap-2 rounded-xl bg-white px-3 py-2 text-xs border border-petrol-100 dark:bg-petrol-900/70 dark:border-white/10"
                  >
                    <span className="truncate font-semibold text-petrol-900 dark:text-white">
                      #{pair.seedA} {pair.nameA || 'BYE'}
                    </span>
                    <span className="text-[10px] font-bold text-apricot-600 shrink-0">VS</span>
                    <span className="truncate text-right text-petrol-700 dark:text-slate-300">
                      #{pair.seedB} {pair.nameB || 'BYE'}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Final Summary Strip */}
            <div className="rounded-2xl bg-petrol-900 p-4 text-white grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div>
                <p className="text-white/60">Club / Lieu</p>
                <p className="font-bold truncate">
                  {selectedClub?.name || venueName || 'Indépendant'}
                </p>
              </div>
              <div>
                <p className="text-white/60">Format</p>
                <p className="font-bold truncate">{getFormatLabel(format)}</p>
              </div>
              <div>
                <p className="text-white/60">Durée estimée</p>
                <p className="font-bold tabular-nums">
                  ~{estimatedParallelHours} h · {courtsCount} terrain{courtsCount > 1 ? 's' : ''}
                </p>
              </div>
              <div>
                <p className="text-white/60">Budget / Préparation</p>
                <p className="font-bold text-apricot-300 tabular-nums">
                  {formatCurrency(estimatedRevenue, currency)} · {readinessScore}%
                </p>
              </div>
            </div>

            {venuePoint && (
              <a
                href={`https://www.openstreetmap.org/?mlat=${venuePoint.lat}&mlon=${venuePoint.lng}#map=16/${venuePoint.lat}/${venuePoint.lng}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-petrol-800 hover:underline dark:text-apricot-300"
              >
                <MapPin className="h-3.5 w-3.5" />
                <span>Vérifier la localisation du tournoi sur OpenStreetMap</span>
                <ExternalLink className="h-3 w-3" />
              </a>
            )}
          </div>
        )}

        {/* Footer Navigation */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 pt-2 border-t border-petrol-100 dark:border-white/10">
          <button
            type="button"
            onClick={() => (step === 1 ? onClose() : setStep((s) => Math.max(1, s - 1) as WizardStep))}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-petrol-200 px-5 text-sm font-semibold text-petrol-800 hover:bg-petrol-50 cursor-pointer dark:border-white/15 dark:text-slate-200"
          >
            {step > 1 && <ChevronLeft className="h-4 w-4" />}
            <span>{step === 1 ? 'Annuler' : 'Précédent'}</span>
          </button>

          {step < 4 ? (
            <button
              type="button"
              onClick={goNext}
              className="btn-amber inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-apricot-500 px-6 text-sm font-bold text-petrol-950 hover:bg-apricot-400 cursor-pointer"
            >
              <span>Étape suivante</span>
              <ChevronRight className="h-4 w-4" />
            </button>
          ) : (
            <button
              type="submit"
              disabled={imageUploading}
              className="btn-amber inline-flex min-h-[44px] items-center gap-2 rounded-full bg-apricot-500 px-6 text-sm font-bold text-petrol-950 hover:bg-apricot-400 cursor-pointer disabled:opacity-60"
            >
              <Trophy className="h-4 w-4" />
              <span>Générer le tableau officiel</span>
            </button>
          )}
        </div>
      </form>
    </Modal>
  );
}
