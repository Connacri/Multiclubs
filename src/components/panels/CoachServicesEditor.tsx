import React, { useState } from 'react';
import {
  Briefcase,
  Building2,
  CheckCircle2,
  Eye,
  MapPin,
  Plus,
  Save,
  Trash2,
} from 'lucide-react';
import type {
  CoachAffiliationType,
  CoachProfile,
  CoachServiceFormat,
  CoachServiceOffer,
  Discipline,
  PulseClubDatabase,
} from '../../types/pulseclub';
import { useDisciplineCatalog } from '../../hooks/useDisciplineCatalog';
import { getCoachClubIds } from '../../utils/affiliations';
import {
  COACH_SERVICE_FORMAT_LABELS,
  formatCoachServiceFormat,
  getCoachAffiliationType,
  parseCommaList,
} from '../../utils/coachProfile';
import { getDisciplineColor } from '../../utils/disciplineColors';
import { getCoachCoords, type LatLngPoint } from '../../utils/geo';
import { formatCurrency } from '../../utils/logic';
import { ClubLocationPicker } from '../shared/ClubLocationPicker';
import { MediaImagePicker } from '../shared/MediaImagePicker';

interface CoachServicesEditorProps {
  db: PulseClubDatabase;
  coach?: CoachProfile;
  userEmail?: string;
  onSaveCoachProfile: (coach: CoachProfile) => void;
  onOpenPublicProfile?: (coachId: string) => void;
}

const SERVICE_FORMATS: CoachServiceFormat[] = [
  'individuel',
  'duo',
  'petit_groupe',
  'domicile',
  'en_ligne',
  'club',
];

export function CoachServicesEditor({
  db,
  coach,
  userEmail,
  onSaveCoachProfile,
  onOpenPublicProfile,
}: CoachServicesEditorProps) {
  const disciplineOptions = useDisciplineCatalog();
  const initialAffiliation: CoachAffiliationType = coach
    ? getCoachAffiliationType(coach, db.clubs)
    : 'independant';

  const [name, setName] = useState(coach?.name || '');
  const [avatarUrl, setAvatarUrl] = useState(coach?.avatarUrl || '');
  const [avatarUploading, setAvatarUploading] = useState(false);
  const [email, setEmail] = useState(coach?.email || userEmail || '');
  const [phone, setPhone] = useState(coach?.phone || '');
  const [affiliationType, setAffiliationType] = useState<CoachAffiliationType>(initialAffiliation);
  const [selectedClubIds, setSelectedClubIds] = useState<string[]>(() => {
    const existing = coach ? getCoachClubIds(coach) : [];
    if (existing.length > 0) return existing;
    return db.clubs[0]?.id ? [db.clubs[0].id] : [];
  });
  const toggleClubAttachment = (clubId: string) => {
    setSelectedClubIds((prev) =>
      prev.includes(clubId) ? prev.filter((id) => id !== clubId) : [...prev, clubId]
    );
  };
  const [specialties, setSpecialties] = useState<Discipline[]>(coach?.specialties || []);
  const [bio, setBio] = useState(coach?.bio || '');
  const [city, setCity] = useState(coach?.city || '');
  const [address, setAddress] = useState(coach?.address || '');
  const [serviceZone, setServiceZone] = useState(coach?.serviceZone || '');
  const [coords, setCoords] = useState<LatLngPoint>(() =>
    coach ? getCoachCoords(coach, db.clubs) : getCoachCoords({ id: 'new-coach' }, db.clubs)
  );
  const [experienceYears, setExperienceYears] = useState<number>(coach?.experienceYears ?? 3);
  const [hourlyRateDzd, setHourlyRateDzd] = useState<number>(coach?.hourlyRateDzd ?? 2500);
  const [availabilitySummary, setAvailabilitySummary] = useState(
    coach?.availabilitySummary || ''
  );
  const [certificationsText, setCertificationsText] = useState(
    (coach?.certifications || []).join(', ')
  );
  const [languagesText, setLanguagesText] = useState(
    (coach?.languages || ['Français', 'Arabe']).join(', ')
  );
  const [acceptsNewClients, setAcceptsNewClients] = useState<boolean>(
    coach?.acceptsNewClients !== false
  );
  const [worksOnHolidays, setWorksOnHolidays] = useState<boolean>(
    Boolean(coach?.worksOnHolidays)
  );
  const [services, setServices] = useState<CoachServiceOffer[]>(coach?.services || []);

  // Draft new service offer
  const [srvTitle, setSrvTitle] = useState('');
  const [srvDiscipline, setSrvDiscipline] = useState<Discipline | ''>(
    coach?.specialties?.[0] || ''
  );
  const [srvFormat, setSrvFormat] = useState<CoachServiceFormat>('individuel');
  const [srvDuration, setSrvDuration] = useState<number>(60);
  const [srvPrice, setSrvPrice] = useState<number>(2500);
  const [srvDescription, setSrvDescription] = useState('');
  const [feedback, setFeedback] = useState<{ tone: 'ok' | 'error'; text: string } | null>(null);

  const toggleDiscipline = (disc: Discipline) => {
    setSpecialties((prev) =>
      prev.includes(disc) ? prev.filter((d) => d !== disc) : [...prev, disc]
    );
  };

  const handleAddService = () => {
    if (!srvTitle.trim()) {
      setFeedback({ tone: 'error', text: 'Indiquez le titre du service à ajouter.' });
      return;
    }
    const nextOffer: CoachServiceOffer = {
      id: `srv-${Date.now()}`,
      title: srvTitle.trim(),
      discipline: srvDiscipline || undefined,
      format: srvFormat,
      durationMinutes: Math.max(15, Number(srvDuration) || 60),
      priceDzd: Math.max(0, Number(srvPrice) || 0),
      description: srvDescription.trim(),
    };
    setServices((prev) => [...prev, nextOffer]);
    setSrvTitle('');
    setSrvDescription('');
    setFeedback(null);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setFeedback({ tone: 'error', text: 'Le nom complet du coach est requis.' });
      return;
    }
    const nowIso = new Date().toISOString();
    const resolvedId = coach?.id || `coach-${Date.now()}`;
    const updated: CoachProfile = {
      ...(coach || {
        id: resolvedId,
        weeklyHoursTarget: 16,
        status: 'valide' as const,
        isPublic: true,
      }),
      id: resolvedId,
      name: name.trim(),
      avatarUrl: avatarUrl || undefined,
      email: email.trim(),
      phone: phone.trim(),
      affiliationType,
      primaryClubId: affiliationType === 'club' ? selectedClubIds[0] || '' : '',
      clubIds: affiliationType === 'club' ? selectedClubIds : [],
      specialties,
      bio: bio.trim(),
      city: city.trim() || undefined,
      address: address.trim() || undefined,
      serviceZone: serviceZone.trim() || undefined,
      lat: coords.lat,
      lng: coords.lng,
      experienceYears: Math.max(0, Number(experienceYears) || 0),
      hourlyRateDzd: Math.max(0, Number(hourlyRateDzd) || 0),
      availabilitySummary: availabilitySummary.trim() || undefined,
      certifications: parseCommaList(certificationsText),
      languages: parseCommaList(languagesText),
      acceptsNewClients,
      worksOnHolidays,
      services,
      isPublic: true,
      lastUpdatedAt: nowIso,
      scheduleUpdatedAt: coach?.scheduleUpdatedAt || nowIso,
    };
    onSaveCoachProfile(updated);
    setFeedback({
      tone: 'ok',
      text: 'Fiche services publique enregistrée avec succès.',
    });
  };

  return (
    <form onSubmit={handleSave} className="space-y-5">
      <div className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 space-y-5 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-bold text-petrol-950 dark:text-white">
              Ma fiche publique de services
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Précisez si vous êtes indépendant free-lance ou rattaché à un club, ainsi que vos disciplines, tarifs et prestations visibles par le public.
            </p>
          </div>
          {coach && onOpenPublicProfile && (
            <button
              type="button"
              onClick={() => onOpenPublicProfile(coach.id)}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-petrol-200 bg-petrol-50 px-4 text-xs font-bold text-petrol-900 hover:bg-petrol-100 dark:border-white/15 dark:bg-white/10 dark:text-white cursor-pointer shrink-0 self-start sm:self-auto"
            >
              <Eye className="h-4 w-4 text-apricot-600" />
              <span>Voir ma fiche publique</span>
            </button>
          )}
        </div>

        {feedback && (
          <div
            className={`rounded-2xl border px-4 py-3 text-xs font-semibold flex items-center gap-2 ${
              feedback.tone === 'ok'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200'
                : 'border-rose-200 bg-rose-50 text-rose-900 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-200'
            }`}
          >
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{feedback.text}</span>
          </div>
        )}

        {/* Affiliation Selector */}
        <MediaImagePicker
          label="Photo de profil coach (optionnel)"
          helperText="Affichée sur votre fiche publique, les créneaux et les suggestions (fichier ou URL https://…)."
          value={avatarUrl}
          onChange={setAvatarUrl}
          folder="coaches"
          ownerId={coach?.id || name || 'coach'}
          shape="circle"
          uploadLabel="Importer photo"
          showUrlInput
          onUploadingChange={setAvatarUploading}
        />

        <div className="space-y-2">
          <span className="field-label block">Statut d’activité *</span>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setAffiliationType('independant')}
              className={`rounded-2xl border p-4 text-left transition cursor-pointer ${
                affiliationType === 'independant'
                  ? 'border-apricot-500 bg-apricot-50/70 dark:bg-apricot-500/15'
                  : 'border-slate-200 bg-slate-50/60 hover:border-petrol-300 dark:border-white/10 dark:bg-white/5'
              }`}
            >
              <div className="flex items-center gap-2 text-sm font-bold text-petrol-950 dark:text-white">
                <Briefcase className="h-4 w-4 text-apricot-600" />
                <span>Indépendant · Free-lance</span>
              </div>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                Vous proposez vos services en autonomie, pouvez publier des stages et demander à intégrer un club.
              </p>
            </button>

            <button
              type="button"
              onClick={() => setAffiliationType('club')}
              className={`rounded-2xl border p-4 text-left transition cursor-pointer ${
                affiliationType === 'club'
                  ? 'border-emerald-500 bg-emerald-50/70 dark:bg-emerald-950/35'
                  : 'border-slate-200 bg-slate-50/60 hover:border-petrol-300 dark:border-white/10 dark:bg-white/5'
              }`}
            >
              <div className="flex items-center gap-2 text-sm font-bold text-petrol-950 dark:text-white">
                <Building2 className="h-4 w-4 text-emerald-600" />
                <span>Rattaché à un ou plusieurs clubs</span>
              </div>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                Sélectionnez les clubs partenaires auxquels vous êtes rattaché, tout en conservant votre profil unique et vos adhérents.
              </p>
            </button>
          </div>
        </div>

        {affiliationType === 'club' && (
          <div className="space-y-2">
            <span className="field-label">Clubs de rattachement (multi-sélection)</span>
            {db.clubs.length === 0 ? (
              <p className="text-xs text-slate-500">Aucun club disponible pour le moment.</p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {db.clubs.map((c) => {
                  const active = selectedClubIds.includes(c.id);
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => toggleClubAttachment(c.id)}
                      className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold transition-colors cursor-pointer ${
                        active
                          ? 'bg-petrol-800 text-white dark:bg-apricot-500 dark:text-petrol-950'
                          : 'border border-slate-200 bg-slate-50 text-slate-700 hover:border-petrol-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                      }`}
                    >
                      {active && <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />}
                      <span>
                        {c.name} ({c.city})
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Core public identity */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          <div>
            <label htmlFor="cs-name" className="field-label">Nom complet *</label>
            <input
              id="cs-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ex. Amine Benali"
              className="field-input"
            />
          </div>
          <div>
            <label htmlFor="cs-phone" className="field-label">Téléphone professionnel</label>
            <input
              id="cs-phone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="0550 12 34 56"
              className="field-input"
            />
          </div>
          <div>
            <label htmlFor="cs-email" className="field-label">Email professionnel</label>
            <input
              id="cs-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="coach@mail.dz"
              className="field-input"
            />
          </div>
          <div>
            <label htmlFor="cs-city" className="field-label">Ville</label>
            <input
              id="cs-city"
              type="text"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="Ex. Oran, Alger, Constantine"
              className="field-input"
            />
          </div>
          <div>
            <label htmlFor="cs-zone" className="field-label">Zone d’intervention</label>
            <input
              id="cs-zone"
              type="text"
              value={serviceZone}
              onChange={(e) => setServiceZone(e.target.value)}
              placeholder="Ex. Oran centre, domicile & en ligne"
              className="field-input"
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label htmlFor="cs-exp" className="field-label">Exp. (ans)</label>
              <input
                id="cs-exp"
                type="number"
                min={0}
                max={45}
                value={experienceYears}
                onChange={(e) => setExperienceYears(Number(e.target.value) || 0)}
                className="field-input font-mono tabular-nums"
              />
            </div>
            <div>
              <label htmlFor="cs-rate" className="field-label">Tarif/h ({db.settings.currency})</label>
              <input
                id="cs-rate"
                type="number"
                min={0}
                step={100}
                value={hourlyRateDzd}
                onChange={(e) => setHourlyRateDzd(Number(e.target.value) || 0)}
                className="field-input font-mono tabular-nums"
              />
            </div>
          </div>
        </div>

        {/* Interactive OSM Location Picker for Coaches */}
        <div className="rounded-2xl border border-emerald-200/80 bg-emerald-50/40 p-4 space-y-2.5 dark:border-emerald-500/25 dark:bg-emerald-950/20">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
            <label className="field-label flex items-center gap-1.5 text-emerald-950 dark:text-emerald-200 mb-0">
              <MapPin className="h-3.5 w-3.5 text-apricot-600 shrink-0" />
              <span>Localisation exacte sur la carte OpenStreetMap</span>
            </label>
            <span className="text-[11px] text-emerald-800/80 dark:text-emerald-300/80">
              Glissez le pointeur pour aider les adhérents à vous trouver.
            </span>
          </div>
          <ClubLocationPicker
            value={coords}
            darkMode={Boolean(db.settings.darkMode)}
            entityLabel="du coach"
            searchPlaceholder="Rechercher votre quartier, salle habituelle ou ville…"
            heightClass="h-[250px] sm:h-[280px]"
            onChange={(pt, meta) => {
              setCoords(pt);
              if (meta?.address && !address.trim()) {
                setAddress(meta.address);
              }
            }}
          />
          <div>
            <label htmlFor="cs-address" className="field-label">Adresse ou repère affiché</label>
            <input
              id="cs-address"
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Ex. Salle Omnisports Hydra, près du Parc Dounia…"
              className="field-input"
            />
          </div>
        </div>

        {/* Disciplines */}
        <div>
          <span className="field-label block mb-2">Disciplines enseignées</span>
          <div className="flex flex-wrap gap-1.5">
            {disciplineOptions.map((disc) => {
              const active = specialties.includes(disc);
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

        <div>
          <label htmlFor="cs-bio" className="field-label">Présentation &amp; approche pédagogique</label>
          <textarea
            id="cs-bio"
            rows={3}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            placeholder="Décrivez votre parcours, vos méthodes d’entraînement et le public accompagné..."
            className="field-input resize-none"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          <div>
            <label htmlFor="cs-certs" className="field-label">Diplômes / Certifications</label>
            <input
              id="cs-certs"
              type="text"
              value={certificationsText}
              onChange={(e) => setCertificationsText(e.target.value)}
              placeholder="BPJEPS, FIP Niveau 1, CrossFit L1..."
              className="field-input"
            />
          </div>
          <div>
            <label htmlFor="cs-langs" className="field-label">Langues parlées</label>
            <input
              id="cs-langs"
              type="text"
              value={languagesText}
              onChange={(e) => setLanguagesText(e.target.value)}
              placeholder="Français, Arabe, Anglais"
              className="field-input"
            />
          </div>
          <div>
            <label htmlFor="cs-avail" className="field-label">Disponibilités</label>
            <input
              id="cs-avail"
              type="text"
              value={availabilitySummary}
              onChange={(e) => setAvailabilitySummary(e.target.value)}
              placeholder="Lun–Sam 08h–20h"
              className="field-input"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-4">
          <label className="inline-flex items-center gap-2 text-xs font-semibold text-petrol-900 dark:text-slate-200 cursor-pointer">
            <input
              type="checkbox"
              checked={acceptsNewClients}
              onChange={(e) => setAcceptsNewClients(e.target.checked)}
              className="h-4 w-4 accent-[#1E223D]"
            />
            <span>J’accepte de nouveaux clients / adhérents</span>
          </label>
          <label className="inline-flex items-center gap-2 text-xs font-semibold text-petrol-900 dark:text-slate-200 cursor-pointer">
            <input
              type="checkbox"
              checked={worksOnHolidays}
              onChange={(e) => setWorksOnHolidays(e.target.checked)}
              className="h-4 w-4 accent-[#1E223D]"
            />
            <span>Disponible les jours fériés DZ</span>
          </label>
        </div>
      </div>

      {/* Detailed Services & Packages Builder */}
      <div className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4 dark:border-slate-800 dark:bg-slate-900">
        <div>
          <h3 className="font-display text-base font-bold text-petrol-950 dark:text-white">
            Catalogue de mes services &amp; tarifs ({services.length})
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Ajoutez vos prestations détaillées (séance individuelle, duo, petit groupe, suivi en ligne, à domicile…).
          </p>
        </div>

        {services.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {services.map((srv) => (
              <div
                key={srv.id}
                className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5 flex items-start justify-between gap-3 dark:border-white/10 dark:bg-white/5"
              >
                <div className="min-w-0 space-y-0.5">
                  <p className="text-xs sm:text-sm font-bold text-petrol-950 dark:text-white truncate">
                    {srv.title}
                  </p>
                  <p className="text-[11px] text-slate-600 dark:text-slate-300">
                    {formatCoachServiceFormat(srv.format)}
                    {srv.discipline ? ` · ${srv.discipline}` : ''} · {srv.durationMinutes} min ·{' '}
                    <span className="font-mono font-bold text-petrol-900 dark:text-apricot-300">
                      {formatCurrency(srv.priceDzd, db.settings.currency)}
                    </span>
                  </p>
                  {srv.description && (
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-2">
                      {srv.description}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setServices((prev) => prev.filter((item) => item.id !== srv.id))}
                  aria-label={`Supprimer ${srv.title}`}
                  className="text-slate-400 hover:text-rose-600 cursor-pointer shrink-0 p-1"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        )}

        <div className="rounded-2xl border border-dashed border-petrol-300/80 bg-petrol-50/40 p-4 space-y-3 dark:border-white/15 dark:bg-white/5">
          <p className="text-xs font-bold text-petrol-900 dark:text-white">
            Ajouter une prestation
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="sm:col-span-2">
              <label htmlFor="srv-title" className="field-label">Titre du service</label>
              <input
                id="srv-title"
                type="text"
                value={srvTitle}
                onChange={(e) => setSrvTitle(e.target.value)}
                placeholder="Ex. Coaching Padel individuel"
                className="field-input"
              />
            </div>
            <div>
              <label htmlFor="srv-format" className="field-label">Format</label>
              <select
                id="srv-format"
                value={srvFormat}
                onChange={(e) => setSrvFormat(e.target.value as CoachServiceFormat)}
                className="field-select"
              >
                {SERVICE_FORMATS.map((fmt) => (
                  <option key={fmt} value={fmt}>
                    {COACH_SERVICE_FORMAT_LABELS[fmt]}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="srv-disc" className="field-label">Discipline</label>
              <select
                id="srv-disc"
                value={srvDiscipline}
                onChange={(e) => setSrvDiscipline(e.target.value as Discipline | '')}
                className="field-select"
              >
                <option value="">Toutes</option>
                {disciplineOptions.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label htmlFor="srv-dur" className="field-label">Durée (min)</label>
              <input
                id="srv-dur"
                type="number"
                min={15}
                step={15}
                value={srvDuration}
                onChange={(e) => setSrvDuration(Number(e.target.value) || 60)}
                className="field-input font-mono tabular-nums"
              />
            </div>
            <div>
              <label htmlFor="srv-price" className="field-label">Tarif ({db.settings.currency})</label>
              <input
                id="srv-price"
                type="number"
                min={0}
                step={100}
                value={srvPrice}
                onChange={(e) => setSrvPrice(Number(e.target.value) || 0)}
                className="field-input font-mono tabular-nums"
              />
            </div>
            <div>
              <label htmlFor="srv-desc" className="field-label">Détail inclus</label>
              <input
                id="srv-desc"
                type="text"
                value={srvDescription}
                onChange={(e) => setSrvDescription(e.target.value)}
                placeholder="Bilan, matériel, suivi vidéo..."
                className="field-input"
              />
            </div>
          </div>

          <button
            type="button"
            onClick={handleAddService}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-petrol-300 bg-white px-4 text-xs font-bold text-petrol-900 hover:bg-petrol-50 dark:border-white/20 dark:bg-slate-900 dark:text-slate-100 cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Ajouter ce service</span>
          </button>
        </div>

        <div className="flex justify-end pt-1">
          <button
            type="submit"
            disabled={avatarUploading}
            className="btn-amber inline-flex min-h-[46px] items-center gap-2 rounded-full bg-apricot-500 px-6 text-sm font-bold text-petrol-950 hover:bg-apricot-400 cursor-pointer disabled:opacity-60"
          >
            <Save className="h-4 w-4" />
            <span>Enregistrer ma fiche publique</span>
          </button>
        </div>
      </div>
    </form>
  );
}
