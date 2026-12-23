import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Building2,
  Clock,
  Flag,
  LayoutGrid,
  Map as MapIcon,
  MapPin,
  Pencil,
  Phone,
  Plus,
  Trash2,
  Users,
} from 'lucide-react';
import type { AppRole, Club, Discipline, PulseClubDatabase } from '../../types/pulseclub';
import { CLUB_IMAGES } from '../../data/seedData';
import { useDisciplineCatalog } from '../../hooks/useDisciplineCatalog';
import { DEFAULT_MAP_CENTER, getClubCoords, hasCustomCoords, type LatLngPoint } from '../../utils/geo';
import { getClubLogo } from '../../utils/seasons';
import { isMemberInClub } from '../../utils/affiliations';
import { ProfileBanner } from '../shared/ProfileBanner';
import { formatDateShort } from '../../utils/logic';
import { ClubLocationPicker } from '../shared/ClubLocationPicker';
import { AutocompleteField } from '../shared/AutocompleteField';
import { ClubsMapView } from '../shared/ClubsMapView';
import { FreshnessBadge, ModerationStatusPill, ClubVerificationBadge } from '../shared/FreshnessBadge';
import { EASE_SMOOTH, Modal, SafeImage } from '../shared/UiPrimitives';
import { MediaImagePicker } from '../shared/MediaImagePicker';
import { MediaGalleryPicker } from '../shared/MediaGalleryPicker';
import { AutoImageCarousel } from '../shared/AutoImageCarousel';
import { useAppearance } from '../../contexts/AppearanceContext';
import { AppearanceSelectorPanel } from '../shared/AppearanceSelector';
import { StyledEntityProfileCard } from '../shared/EditorialWidgets';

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
  prefillCoords,
  onConsumePrefillCoords,
}: {
  db: PulseClubDatabase;
  role?: AppRole;
  scopedClubId?: string;
  onAddClub: (club: Omit<Club, 'id' | 'rating'>) => void;
  onUpdateClub?: (clubId: string, patch: Partial<Omit<Club, 'id'>>) => void;
  onDeleteClub?: (clubId: string) => void;
  onUpdateClubLocation?: (clubId: string, lat: number, lng: number, googlePlaceId?: string) => void;
  onUpdateCoachLocation?: (coachId: string, lat: number, lng: number) => void;
  prefillCoords?: PrefillClubCoords | null;
  onConsumePrefillCoords?: () => void;
}) {
  const isClubRole = role === 'club';
  const disciplineOptions = useDisciplineCatalog();
  const dark = Boolean(db.settings.darkMode);

  const visibleClubs =
    isClubRole && scopedClubId
      ? db.clubs.filter((c) => c.id === scopedClubId)
      : db.clubs;

  const [viewMode, setViewMode] = useState<'grid' | 'map'>('grid');
  const [showModal, setShowModal] = useState(false);
  const [editingClub, setEditingClub] = useState<Club | null>(null);
  const { getClubStyle } = useAppearance();
  const [deletingClub, setDeletingClub] = useState<Club | null>(null);

  const [name, setName] = useState('');
  const [city, setCity] = useState('');
  const [address, setAddress] = useState('');
  const [phone, setPhone] = useState('');
  const [capacity, setCapacity] = useState(120);
  const [managerName, setManagerName] = useState('');
  const [openingHours, setOpeningHours] = useState('05h00 – 24h00');
  const [worksOnHolidays, setWorksOnHolidays] = useState(true);
  const [holidayHours, setHolidayHours] = useState('09h00 – 14h00');
  const [disciplines, setDisciplines] = useState<Discipline[]>([]);
  const [logoUrl, setLogoUrl] = useState<string>('');
  const [logoUploading, setLogoUploading] = useState(false);
  const [coverUrl, setCoverUrl] = useState<string>('');
  const [coverUploading, setCoverUploading] = useState(false);
  const [galleryUrls, setGalleryUrls] = useState<string[]>([]);
  const [galleryUploading, setGalleryUploading] = useState(false);
  const [coords, setCoords] = useState<LatLngPoint>(DEFAULT_MAP_CENTER);
  const [googlePlaceId, setGooglePlaceId] = useState<string | undefined>(undefined);

  // Relocate existing club modal
  const [relocatingClub, setRelocatingClub] = useState<Club | null>(null);
  const [relocatePoint, setRelocatePoint] = useState<LatLngPoint>(DEFAULT_MAP_CENTER);
  const [relocateAddress, setRelocateAddress] = useState<string>('');
  const [relocatePlaceId, setRelocatePlaceId] = useState<string | undefined>(undefined);

  const resetForm = () => {
    setEditingClub(null);
    setName('');
    setCity('');
    setAddress('');
    setPhone('');
    setCapacity(120);
    setManagerName('');
    setOpeningHours('05h00 – 24h00');
    setWorksOnHolidays(true);
    setHolidayHours('09h00 – 14h00');
    setDisciplines(disciplineOptions.slice(0, 2));
    setLogoUrl('');
    setCoverUrl('');
    setGalleryUrls([]);
    setCoords(DEFAULT_MAP_CENTER);
    setGooglePlaceId(undefined);
  };

  const openCreateModal = () => {
    resetForm();
    setShowModal(true);
  };

  const openEditModal = (club: Club) => {
    setEditingClub(club);
    setName(club.name);
    setCity(club.city);
    setAddress(club.address);
    setPhone(club.phone);
    setCapacity(club.capacity);
    setManagerName(club.managerName);
    setOpeningHours(club.openingHours);
    setWorksOnHolidays(club.worksOnHolidays !== false);
    setHolidayHours(
      club.worksOnHolidays !== false ? club.holidayHours || '09h00 – 14h00' : '09h00 – 14h00'
    );
    setDisciplines(club.disciplines);
    setLogoUrl(club.logoUrl || '');
    setCoverUrl(club.imageUrl || '');
    setGalleryUrls(club.galleryUrls || []);
    setCoords(getClubCoords(club));
    setGooglePlaceId(club.googlePlaceId);
    setShowModal(true);
  };

  useEffect(() => {
    if (!prefillCoords) return;
    resetForm();
    setCoords({ lat: prefillCoords.lat, lng: prefillCoords.lng });
    setGooglePlaceId(prefillCoords.googlePlaceId);
    setShowModal(true);
    onConsumePrefillCoords?.();
  }, [prefillCoords, onConsumePrefillCoords]);

  const toggleDisc = (d: Discipline) => {
    setDisciplines((prev) => (prev.includes(d) ? prev.filter((x) => x !== d) : [...prev, d]));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !city.trim() || disciplines.length === 0 || logoUploading || coverUploading || galleryUploading) return;

    const payload = {
      name: name.trim(),
      city: city.trim(),
      address: address.trim() || 'Adresse principale',
      phone: phone.trim() || '+213 21 00 00 00',
      capacity: Math.max(20, capacity),
      disciplines,
      openingHours: openingHours.trim() || '05h00 – 24h00',
      logoUrl: logoUrl || undefined,
      imageUrl: coverUrl || galleryUrls[0] || (editingClub ? editingClub.imageUrl : CLUB_IMAGES.centre),
      galleryUrls: galleryUrls.length > 0 ? galleryUrls : undefined,
      managerName: managerName.trim() || 'Responsable club',
      worksOnHolidays,
      holidayHours: worksOnHolidays ? holidayHours.trim() || '09h00 – 14h00' : 'Fermé',
      lat: coords.lat,
      lng: coords.lng,
      googlePlaceId,
    };

    if (editingClub && onUpdateClub) {
      onUpdateClub(editingClub.id, payload);
    } else {
      onAddClub(payload);
    }
    resetForm();
    setShowModal(false);
  };

  return (
    <div className="space-y-6">
      <div className="relative overflow-hidden rounded-3xl bg-[#1E223D] p-5 sm:p-6 text-white shadow-md">
        <img
          src={CLUB_IMAGES.centre}
          alt="Réseau des clubs PulseClub"
          referrerPolicy="no-referrer"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-35"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#111324]/92 via-[#1E223D]/80 to-[#1E223D]/35" />
        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white">
              {isClubRole ? 'Mon club & localisation carte' : 'Réseau multi-salles & clubs'}
            </h1>
            <p className="mt-1 text-sm text-white/85">
              {isClubRole
                ? 'Mettez à jour la position GPS, les horaires, les disciplines et les coordonnées de votre établissement.'
                : `${db.clubs.length} établissements actifs · Localisation GPS, édition, capacités, horaires et disciplines.`}
            </p>
          </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex rounded-full border border-petrol-200 bg-white p-1 dark:border-white/15 dark:bg-petrol-900">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-full px-3.5 text-xs font-bold cursor-pointer ${
                viewMode === 'grid'
                  ? 'bg-petrol-800 text-white'
                  : 'text-petrol-700 dark:text-slate-300'
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              <span>Liste</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('map')}
              className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-full px-3.5 text-xs font-bold cursor-pointer ${
                viewMode === 'map'
                  ? 'bg-petrol-800 text-white'
                  : 'text-petrol-700 dark:text-slate-300'
              }`}
            >
              <MapIcon className="h-3.5 w-3.5" />
              <span>Carte</span>
            </button>
          </div>

          {!isClubRole && (
            <button
              type="button"
              onClick={openCreateModal}
              className="btn-amber inline-flex min-h-[44px] items-center gap-2 rounded-full bg-apricot-500 px-5 text-sm font-bold text-petrol-950 hover:bg-apricot-400 cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              <span>Ajouter un club</span>
            </button>
          )}
        </div>
        </div>
      </div>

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
      ) : (
        <div className="space-y-5">
          {visibleClubs.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {visibleClubs.map((club) => {
                const memberCount = db.members.filter((m) => isMemberInClub(m, club.id)).length;
                const eventCount = db.events.filter((e) => e.clubId === club.id).length;
                return (
                  <StyledEntityProfileCard
                    key={`styled-${club.id}`}
                    styleOverride={getClubStyle(club.id)}
                    name={club.name}
                    subtitle={club.disciplines.join(' · ') || 'Club multi-disciplines'}
                    metaLine={`${club.city} · ${club.openingHours}`}
                    coverUrl={club.imageUrl || CLUB_IMAGES.centre}
                    avatarUrl={getClubLogo(club)}
                    avatarFallback={club.name.slice(0, 2)}
                    verified={club.isVerified}
                    stats={[
                      { label: 'Membres', value: String(memberCount) },
                      { label: 'Capacité', value: String(club.capacity) },
                      { label: 'Créneaux', value: String(eventCount) },
                    ]}
                    ctaLabel={onUpdateClub ? 'Style & fiche' : 'Voir'}
                    onCta={() => {
                      if (onUpdateClub) openEditModal(club);
                      else {
                        setRelocatingClub(club);
                        setRelocatePoint(getClubCoords(club));
                        setRelocateAddress(club.address);
                        setRelocatePlaceId(club.googlePlaceId);
                      }
                    }}
                  />
                );
              })}
            </div>
          )}

          <div
            className={`grid grid-cols-1 gap-5 sm:gap-6 ${
              visibleClubs.length === 1 ? 'lg:grid-cols-2' : 'md:grid-cols-2 xl:grid-cols-3'
            }`}
          >
          {visibleClubs.map((club, idx) => {
            const memberCount = db.members.filter((m) => isMemberInClub(m, club.id)).length;
            const eventCount = db.events.filter((e) => e.clubId === club.id).length;
            const c = getClubCoords(club);
            const hasExactPin = hasCustomCoords(club);
            const canDelete = !isClubRole && Boolean(onDeleteClub) && db.clubs.length > 1;
            return (
              <motion.article
                key={club.id}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.28, delay: idx * 0.05, ease: EASE_SMOOTH }}
                className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 flex flex-col"
              >
                <div className="relative h-48 w-full">
                  <AutoImageCarousel
                    images={[club.imageUrl || CLUB_IMAGES.centre, ...(club.galleryUrls || [])]}
                    alt={club.name}
                    className="h-full w-full"
                    imgClassName="h-full w-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-950/20 to-transparent" />
                  <div className="absolute bottom-3 left-4 right-4 flex items-center gap-3 text-white">
                    <img
referrerPolicy="no-referrer"                       src={getClubLogo(club)}
                      alt={`Logo ${club.name}`}
                      className="h-12 w-12 shrink-0 rounded-full border-2 border-white/90 bg-white object-cover shadow-md"
                    />
                    <div className="min-w-0">
                      <h2 className="font-display text-lg font-bold truncate">{club.name}</h2>
                      <p className="text-xs text-slate-200 truncate">{club.city}</p>
                    </div>
                  </div>
                </div>

                <ProfileBanner
                  tone="club"
                  label="Club sportif"
                  affiliation={club.city}
                  visibility={club.isPublic === false ? 'private' : 'public'}
                  visibilityLabel={club.isPublic === false ? 'Privé' : 'Public'}
                  size="compact"
                />

                <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                  <div className="space-y-2.5 text-sm text-slate-600 dark:text-slate-300">
                    <div className="flex items-start gap-2">
                      <MapPin className="h-4 w-4 shrink-0 mt-0.5 text-apricot-600" />
                      <div className="min-w-0">
                        <p>{club.address}</p>
                        <div className="flex flex-wrap items-center gap-1.5 mt-0.5">
                          <p className="font-mono text-[11px] text-slate-400">
                            {c.lat.toFixed(4)}, {c.lng.toFixed(4)}
                          </p>
                          {!hasExactPin && (
                            <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-800 dark:bg-amber-500/20 dark:text-amber-200">
                              À localiser
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Phone className="h-4 w-4 shrink-0 text-slate-400" />
                      <span className="font-mono text-xs">{club.phone}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Clock className="h-4 w-4 shrink-0 text-slate-400" />
                      <span>{club.openingHours}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Building2 className="h-4 w-4 shrink-0 text-slate-400" />
                      <span>Direction : {club.managerName}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Flag
                        className={`h-4 w-4 shrink-0 ${
                          club.worksOnHolidays !== false ? 'text-emerald-600' : 'text-amber-600'
                        }`}
                      />
                      <span
                        className={`text-xs font-medium ${
                          club.worksOnHolidays !== false
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : 'text-amber-700 dark:text-amber-400'
                        }`}
                      >
                        {club.worksOnHolidays !== false
                          ? `Jours fériés Algérie : ouvert (${club.holidayHours || '09h00 – 14h00'})`
                          : 'Jours fériés Algérie : fermé'}
                      </span>
                    </div>
                    <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2">
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {club.disciplines.join(' · ')}
                      </p>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <ClubVerificationBadge
                          isVerified={club.isVerified}
                          verificationStatus={club.verificationStatus}
                          size={club.isVerified || club.verificationStatus === 'verifie' ? 'lg' : 'md'}
                        />
                        <ModerationStatusPill
                          status={club.moderationStatus || (club.isPublic === false ? 'en_attente' : 'valide')}
                          size={(club.moderationStatus || 'valide') === 'valide' ? 'md' : 'sm'}
                        />
                        <FreshnessBadge
                          label="Données"
                          dateIso={club.lastUpdatedAt}
                          thresholdDays={db.settings.monthlyWarningDaysThreshold || 30}
                        />
                        <FreshnessBadge
                          label="Planning"
                          dateIso={club.scheduleUpdatedAt || club.lastUpdatedAt}
                          thresholdDays={db.settings.monthlyWarningDaysThreshold || 30}
                        />
                      </div>
                      {club.lastWarningAt && (
                        <p className="text-[11px] font-medium text-amber-700 dark:text-amber-300">
                          Dernière mise en garde admin : {formatDateShort(club.lastWarningAt)}
                        </p>
                      )}
                      {club.moderationReason && (
                        <p className="text-[11px] font-medium text-rose-700 dark:text-rose-300">
                          Motif : {club.moderationReason}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="space-y-2.5 pt-3 border-t border-slate-100 dark:border-slate-800">
                    <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-300">
                      <span className="inline-flex items-center gap-1.5 font-mono tabular-nums">
                        <Users className="h-3.5 w-3.5 text-apricot-600" />
                        {memberCount} adhérents / {club.capacity} cap.
                      </span>
                      <span className="font-mono tabular-nums">{eventCount} créneaux</span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {onUpdateClubLocation && (
                        <button
                          type="button"
                          onClick={() => {
                            setRelocatingClub(club);
                            setRelocatePoint(c);
                            setRelocateAddress(club.address);
                            setRelocatePlaceId(club.googlePlaceId);
                          }}
                          className="flex-1 min-h-[38px] inline-flex items-center justify-center gap-1.5 rounded-full border border-petrol-200 bg-petrol-50/70 px-3 text-xs font-bold text-petrol-900 hover:border-apricot-500 cursor-pointer dark:border-white/15 dark:bg-white/5 dark:text-slate-200 whitespace-nowrap"
                        >
                          <MapPin className="h-3.5 w-3.5 text-apricot-600" />
                          <span>Localiser</span>
                        </button>
                      )}
                      {onUpdateClub && (
                        <button
                          type="button"
                          onClick={() => openEditModal(club)}
                          className="min-h-[38px] inline-flex items-center justify-center gap-1.5 rounded-full border border-petrol-200 bg-white px-3.5 text-xs font-bold text-petrol-900 hover:border-petrol-800 cursor-pointer dark:border-white/15 dark:bg-slate-800 dark:text-slate-100"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          <span>Modifier</span>
                        </button>
                      )}
                      {canDelete && (
                        <button
                          type="button"
                          onClick={() => setDeletingClub(club)}
                          aria-label={`Supprimer ${club.name}`}
                          className="min-h-[38px] w-[38px] shrink-0 inline-flex items-center justify-center rounded-full border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 cursor-pointer dark:border-rose-500/30 dark:bg-rose-950/40 dark:text-rose-300"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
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

      {/* Create / Edit Club Modal (with Interactive Map Location Picker) */}
      <Modal
        open={showModal}
        onClose={() => {
          setShowModal(false);
          resetForm();
        }}
        title={editingClub ? `Modifier ${editingClub.name}` : 'Ajouter un nouvel établissement'}
        subtitle={
          editingClub
            ? 'Ajustez les informations, le logo, les disciplines ou la position sur la carte'
            : 'Renseignez les informations et placez exactement le club sur la carte'
        }
        maxWidth="max-w-3xl"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Unified Club Logo & Cover Photo Uploaders */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <MediaImagePicker
              label="Logo officiel du club"
              helperText="Affiché sur la carte, le portail et les attestations."
              value={logoUrl}
              onChange={setLogoUrl}
              folder="clubs"
              ownerId={editingClub?.id || name || 'club-logo'}
              shape="circle"
              fallbackIcon={<Building2 className="h-6 w-6" />}
              uploadLabel="Importer logo"
              onUploadingChange={setLogoUploading}
            />
            <MediaImagePicker
              label="Photo de couverture du club"
              helperText="Bannière affichée sur la fiche publique et l’annuaire."
              value={coverUrl}
              onChange={setCoverUrl}
              folder="clubs"
              ownerId={editingClub?.id || name || 'club-cover'}
              shape="landscape"
              uploadLabel="Importer photo"
              onUploadingChange={setCoverUploading}
            />
          </div>
          <MediaGalleryPicker
            label="Galerie d’images du club (carrousel auto)"
            helperText="Toutes ces images défilent automatiquement dans les cartes du club chez les visiteurs et adhérents."
            images={galleryUrls}
            onChange={setGalleryUrls}
            folder="clubs"
            ownerId={editingClub?.id || name || 'club-gallery'}
            onUploadingChange={setGalleryUploading}
          />

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="cl-name" className="field-label">
                Nom du club *
              </label>
              <AutocompleteField id="cl-name" type="text" required value={name} onChange={setName} options={db.clubs.map((club) => club.name)} placeholder="Ex: PulseClub Bab Ezzouar" />
            </div>
            <div>
              <label htmlFor="cl-city" className="field-label">
                Ville / Quartier (Wilaya) *
              </label>
              <AutocompleteField id="cl-city" type="text" required value={city} onChange={setCity} options={db.clubs.map((club) => club.city)} placeholder="Ex: Oran (31) ou Hydra, Alger (16)" />
            </div>
            <div>
              <label htmlFor="cl-addr" className="field-label">
                Adresse
              </label>
              <AutocompleteField id="cl-addr" type="text" value={address} onChange={setAddress} options={db.clubs.map((club) => club.address)} placeholder="Ex: Boulevard de la Soummam" />
            </div>
            <div>
              <label htmlFor="cl-phone" className="field-label">
                Téléphone (Algérie)
              </label>
              <input
                id="cl-phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+213 21 XX XX XX"
                className="field-input font-mono"
              />
            </div>
            <div>
              <label htmlFor="cl-cap" className="field-label">
                Capacité max
              </label>
              <input
                id="cl-cap"
                type="number"
                value={capacity}
                onChange={(e) => setCapacity(Number(e.target.value) || 100)}
                className="field-input font-mono tabular-nums"
              />
            </div>
            <div>
              <label htmlFor="cl-mgr" className="field-label">
                Responsable
              </label>
              <AutocompleteField id="cl-mgr" type="text" value={managerName} onChange={setManagerName} options={[...(db.coaches || []).map((coach) => coach.name), ...db.clubs.map((club) => club.managerName)]} placeholder="Ex: Sofiane Haddad" />
            </div>
          </div>

          {/* OpenStreetMap location picker */}
          <div className="rounded-2xl border border-petrol-900/10 bg-petrol-50/40 p-3.5 sm:p-4 space-y-2 dark:border-white/10 dark:bg-white/5">
            <label className="field-label flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5 text-apricot-600" />
              <span>Localisation exacte du club sur la carte *</span>
            </label>
            <ClubLocationPicker
              value={coords}
              darkMode={dark}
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

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 items-end">
            <div>
              <label htmlFor="cl-hours" className="field-label">
                Horaires d’ouverture
              </label>
              <input
                id="cl-hours"
                type="text"
                value={openingHours}
                onChange={(e) => setOpeningHours(e.target.value)}
                className="field-input"
              />
            </div>

            <div className="space-y-2">
              <button
                type="button"
                onClick={() => setWorksOnHolidays((v) => !v)}
                className={`w-full min-h-[46px] rounded-xl border px-3 text-xs font-semibold cursor-pointer ${
                  worksOnHolidays
                    ? 'border-emerald-600 bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300'
                    : 'border-amber-400 bg-amber-50 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300'
                }`}
              >
                {worksOnHolidays ? 'Ouvert les jours fériés Algérie ✓' : 'Fermé les jours fériés Algérie'}
              </button>
              {worksOnHolidays && (
                <input
                  type="text"
                  value={holidayHours}
                  onChange={(e) => setHolidayHours(e.target.value)}
                  placeholder="Ex: 09h00 – 14h00"
                  aria-label="Horaires réduits jours fériés"
                  className="field-input text-xs font-mono"
                />
              )}
            </div>
          </div>

          <div>
            <span className="field-label">Disciplines disponibles</span>
            <div className="flex flex-wrap gap-2">
              {disciplineOptions.map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => toggleDisc(d)}
                  className={`min-h-[40px] rounded-full border px-3.5 text-xs font-bold cursor-pointer ${
                    disciplines.includes(d)
                      ? 'border-petrol-800 bg-petrol-800 text-white'
                      : 'border-petrol-200 text-petrol-800 hover:bg-petrol-50 dark:border-white/15 dark:text-slate-200'
                  }`}
                >
                  {d}
                </button>
              ))}
            </div>
          </div>

          {editingClub && (
            <div className="pt-2 border-t border-[#1E223D]/10 dark:border-[#E6D5B7]/12">
              <AppearanceSelectorPanel scope="club" clubId={editingClub.id} compact />
            </div>
          )}

          <div className="flex flex-col-reverse sm:flex-row justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => {
                setShowModal(false);
                resetForm();
              }}
              className="min-h-[46px] rounded-full border border-petrol-200 px-5 text-sm font-semibold text-petrol-800 dark:border-white/15 dark:text-slate-200 cursor-pointer"
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={logoUploading || coverUploading || galleryUploading}
              className="btn-amber min-h-[46px] rounded-full bg-apricot-500 px-6 text-sm font-bold text-petrol-950 hover:bg-apricot-400 cursor-pointer disabled:opacity-60"
            >
              {editingClub ? 'Enregistrer les modifications' : 'Enregistrer le club'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Update Existing Club Location Modal */}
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
              className="min-h-[42px] rounded-full border border-petrol-200 px-4 text-xs font-bold text-petrol-800 cursor-pointer dark:border-white/15 dark:text-slate-200"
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
              className="btn-amber min-h-[42px] rounded-full bg-apricot-500 px-5 text-xs font-bold text-petrol-950 cursor-pointer"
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
              className="min-h-[42px] rounded-full border border-petrol-200 px-4 text-xs font-bold text-petrol-800 cursor-pointer dark:border-white/15 dark:text-slate-200"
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
              className="min-h-[42px] rounded-full bg-rose-600 px-5 text-xs font-bold text-white hover:bg-rose-700 cursor-pointer"
            >
              Confirmer la suppression
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
