import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Building2,
  Clock,
  Flag,
  LayoutGrid,
  Map as MapIcon,
  MapPin,
  Phone,
  Plus,
  Upload,
  Users,
} from 'lucide-react';
import type { Club, Discipline, PulseClubDatabase } from '../../types/pulseclub';
import { ALL_DISCIPLINES, CLUB_IMAGES } from '../../data/seedData';
import { DEFAULT_MAP_CENTER, getClubCoords, type LatLngPoint } from '../../utils/geo';
import { getClubLogo } from '../../utils/seasons';
import { ClubLocationPicker } from '../shared/ClubLocationPicker';
import { ClubsMapView } from '../shared/ClubsMapView';
import { EASE_SMOOTH, Modal, SafeImage } from '../shared/UiPrimitives';

export interface PrefillClubCoords {
  lat: number;
  lng: number;
  googlePlaceId?: string;
}

export function ClubsView({
  db,
  onAddClub,
  onUpdateClubLocation,
  prefillCoords,
  onConsumePrefillCoords,
}: {
  db: PulseClubDatabase;
  onAddClub: (club: Omit<Club, 'id' | 'rating'>) => void;
  onUpdateClubLocation?: (clubId: string, lat: number, lng: number, googlePlaceId?: string) => void;
  prefillCoords?: PrefillClubCoords | null;
  onConsumePrefillCoords?: () => void;
}) {
  const [viewMode, setViewMode] = useState<'grid' | 'map'>('grid');
  const [showModal, setShowModal] = useState(false);
  const [name, setName] = useState('');
  const [city, setCity] = useState('');
  const [address, setAddress] = useState('');
  const [phone, setPhone] = useState('');
  const [capacity, setCapacity] = useState(120);
  const [managerName, setManagerName] = useState('');
  const [openingHours, setOpeningHours] = useState('07h00 – 22h00');
  const [worksOnHolidays, setWorksOnHolidays] = useState(true);
  const [holidayHours, setHolidayHours] = useState('09h00 – 14h00');
  const [disciplines, setDisciplines] = useState<Discipline[]>(['Musculation', 'CrossFit']);
  const [logoUrl, setLogoUrl] = useState<string>('');
  const [coords, setCoords] = useState<LatLngPoint>(DEFAULT_MAP_CENTER);
  const [googlePlaceId, setGooglePlaceId] = useState<string | undefined>(undefined);

  // Relocate existing club modal
  const [relocatingClub, setRelocatingClub] = useState<Club | null>(null);
  const [relocatePoint, setRelocatePoint] = useState<LatLngPoint>(DEFAULT_MAP_CENTER);
  const [relocatePlaceId, setRelocatePlaceId] = useState<string | undefined>(undefined);

  useEffect(() => {
    if (!prefillCoords) return;
    setCoords({ lat: prefillCoords.lat, lng: prefillCoords.lng });
    setGooglePlaceId(prefillCoords.googlePlaceId);
    setShowModal(true);
    onConsumePrefillCoords?.();
  }, [prefillCoords, onConsumePrefillCoords]);

  const handleLogoPick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setLogoUrl(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const toggleDisc = (d: Discipline) => {
    setDisciplines((prev) => (prev.includes(d) ? prev.filter((x) => x !== d) : [...prev, d]));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !city.trim()) return;
    onAddClub({
      name: name.trim(),
      city: city.trim(),
      address: address.trim() || 'Adresse principale',
      phone: phone.trim() || '+213 21 00 00 00',
      capacity: Math.max(20, capacity),
      disciplines: disciplines.length ? disciplines : ['Musculation'],
      openingHours: openingHours.trim() || '07h00 – 22h00',
      imageUrl: CLUB_IMAGES.centre,
      logoUrl: logoUrl || undefined,
      managerName: managerName.trim() || 'Responsable club',
      worksOnHolidays,
      holidayHours: worksOnHolidays ? holidayHours.trim() || '09h00 – 14h00' : 'Fermé',
      lat: coords.lat,
      lng: coords.lng,
      googlePlaceId,
    });
    setName('');
    setCity('');
    setAddress('');
    setPhone('');
    setManagerName('');
    setLogoUrl('');
    setCoords(DEFAULT_MAP_CENTER);
    setGooglePlaceId(undefined);
    setShowModal(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Réseau multi-salles &amp; clubs
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {db.clubs.length} établissements actifs · Localisation GPS, capacités, horaires et disciplines.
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

          <button
            type="button"
            onClick={() => setShowModal(true)}
            className="btn-amber inline-flex min-h-[44px] items-center gap-2 rounded-full bg-apricot-500 px-5 text-sm font-bold text-petrol-950 hover:bg-apricot-400 cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>Ajouter un club</span>
          </button>
        </div>
      </div>

      {viewMode === 'map' ? (
        <ClubsMapView
          db={db}
          heading="Carte de tous les clubs enregistrés"
          subtitle="Visualisez la position exacte de chaque salle du réseau ou ajustez leur repère GPS depuis la vue Liste."
          primaryActionLabel="Modifier la position"
          onSelectClubToJoin={(club) => {
            setRelocatingClub(club);
            setRelocatePoint(getClubCoords(club));
            setRelocatePlaceId(club.googlePlaceId);
          }}
        />
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {db.clubs.map((club, idx) => {
            const memberCount = db.members.filter((m) => m.clubId === club.id).length;
            const eventCount = db.events.filter((e) => e.clubId === club.id).length;
            const c = getClubCoords(club);
            return (
              <motion.article
                key={club.id}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.28, delay: idx * 0.05, ease: EASE_SMOOTH }}
                className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 flex flex-col"
              >
                <div className="relative h-48 w-full">
                  <SafeImage
                    src={club.imageUrl}
                    alt={club.name}
                    className="h-full w-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-950/20 to-transparent" />
                  <div className="absolute bottom-3 left-4 right-4 flex items-center gap-3 text-white">
                    <img
                      src={getClubLogo(club)}
                      alt={`Logo ${club.name}`}
                      className="h-12 w-12 shrink-0 rounded-full border-2 border-white/90 bg-white object-cover shadow-md"
                    />
                    <div className="min-w-0">
                      <h2 className="font-display text-lg font-bold truncate">{club.name}</h2>
                      <p className="text-xs text-slate-200 truncate">{club.city}</p>
                    </div>
                  </div>
                </div>

                <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                  <div className="space-y-2.5 text-sm text-slate-600 dark:text-slate-300">
                    <div className="flex items-start gap-2">
                      <MapPin className="h-4 w-4 shrink-0 mt-0.5 text-apricot-600" />
                      <div className="min-w-0">
                        <p>{club.address}</p>
                        <p className="font-mono text-[11px] text-slate-400">
                          {c.lat.toFixed(4)}, {c.lng.toFixed(4)}
                        </p>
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
                    <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {club.disciplines.join(' · ')}
                      </p>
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

                    {onUpdateClubLocation && (
                      <button
                        type="button"
                        onClick={() => {
                          setRelocatingClub(club);
                          setRelocatePoint(c);
                          setRelocatePlaceId(club.googlePlaceId);
                        }}
                        className="w-full min-h-[38px] inline-flex items-center justify-center gap-1.5 rounded-full border border-petrol-200 bg-petrol-50/70 px-3 text-xs font-bold text-petrol-900 hover:border-apricot-500 cursor-pointer dark:border-white/15 dark:bg-white/5 dark:text-slate-200"
                      >
                        <MapPin className="h-3.5 w-3.5 text-apricot-600" />
                        <span>Localiser sur la carte</span>
                      </button>
                    )}
                  </div>
                </div>
              </motion.article>
            );
          })}
        </div>
      )}

      {/* Register New Club Modal (with Mandatory Interactive Map Location Picker) */}
      <Modal
        open={showModal}
        onClose={() => setShowModal(false)}
        title="Ajouter un nouvel établissement"
        subtitle="Renseignez les informations et placez exactement le club sur la carte"
        maxWidth="max-w-3xl"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Custom Club Logo Upload */}
          <div className="flex items-center gap-3.5 rounded-2xl bg-petrol-50/70 p-3 dark:bg-white/5">
            {logoUrl ? (
              <img
                src={logoUrl}
                alt="Logo sélectionné"
                className="h-14 w-14 shrink-0 rounded-full object-cover ring-2 ring-apricot-400 bg-white"
              />
            ) : (
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-petrol-800 text-apricot-400">
                <Building2 className="h-6 w-6" />
              </div>
            )}
            <div className="min-w-0 flex-1">
              <p className="text-xs font-bold text-petrol-900 dark:text-white">
                Logo officiel du club (circulaire)
              </p>
              <p className="text-[11px] text-petrol-600 dark:text-slate-300">
                Affiché sur la carte interactive, le portail, les attestations et les listes.
              </p>
            </div>
            <label className="inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-full bg-white border border-petrol-200 px-3.5 text-xs font-bold text-petrol-900 hover:bg-petrol-50 cursor-pointer dark:bg-petrol-900 dark:text-white dark:border-white/15">
              <Upload className="h-3.5 w-3.5 text-apricot-600" />
              <span>{logoUrl ? 'Changer' : 'Importer'}</span>
              <input
                type="file"
                accept="image/*"
                onChange={handleLogoPick}
                className="sr-only"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="cl-name" className="field-label">
                Nom du club *
              </label>
              <input
                id="cl-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ex: PulseClub Bab Ezzouar"
                className="field-input"
              />
            </div>
            <div>
              <label htmlFor="cl-city" className="field-label">
                Ville / Quartier (Wilaya) *
              </label>
              <input
                id="cl-city"
                type="text"
                required
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="Ex: Oran (31) ou Hydra, Alger (16)"
                className="field-input"
              />
            </div>
            <div>
              <label htmlFor="cl-addr" className="field-label">
                Adresse
              </label>
              <input
                id="cl-addr"
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Ex: Boulevard de la Soummam"
                className="field-input"
              />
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
              <input
                id="cl-mgr"
                type="text"
                value={managerName}
                onChange={(e) => setManagerName(e.target.value)}
                placeholder="Ex: Sofiane Haddad"
                className="field-input"
              />
            </div>
          </div>

          {/* Interactive Google Maps Location Picker */}
          <div className="rounded-2xl border border-petrol-900/10 bg-petrol-50/40 p-3.5 sm:p-4 space-y-2 dark:border-white/10 dark:bg-white/5">
            <label className="field-label flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5 text-apricot-600" />
              <span>Localisation exacte du club sur la carte *</span>
            </label>
            <ClubLocationPicker
              value={coords}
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
              {ALL_DISCIPLINES.map((d) => (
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

          <div className="flex flex-col-reverse sm:flex-row justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setShowModal(false)}
              className="min-h-[46px] rounded-full border border-petrol-200 px-5 text-sm font-semibold text-petrol-800 dark:border-white/15 dark:text-slate-200 cursor-pointer"
            >
              Annuler
            </button>
            <button
              type="submit"
              className="btn-amber min-h-[46px] rounded-full bg-apricot-500 px-6 text-sm font-bold text-petrol-950 hover:bg-apricot-400 cursor-pointer"
            >
              Enregistrer le club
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
            heightClass="h-[320px]"
            onChange={(pt, meta) => {
              setRelocatePoint(pt);
              if (meta?.placeId) {
                setRelocatePlaceId(meta.placeId);
              }
            }}
          />
          <div className="flex justify-end gap-2">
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
                if (relocatingClub && onUpdateClubLocation) {
                  onUpdateClubLocation(
                    relocatingClub.id,
                    relocatePoint.lat,
                    relocatePoint.lng,
                    relocatePlaceId
                  );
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
    </div>
  );
}
