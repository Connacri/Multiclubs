import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Building2, Clock, Flag, MapPin, Phone, Plus, Users } from 'lucide-react';
import type { Club, Discipline, PulseClubDatabase } from '../../types/pulseclub';
import { ALL_DISCIPLINES, CLUB_IMAGES } from '../../data/seedData';
import { EASE_SMOOTH, Modal, SafeImage } from '../shared/UiPrimitives';

export function ClubsView({
  db,
  onAddClub,
}: {
  db: PulseClubDatabase;
  onAddClub: (club: Omit<Club, 'id' | 'rating'>) => void;
}) {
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
      managerName: managerName.trim() || 'Responsable club',
      worksOnHolidays,
      holidayHours: worksOnHolidays ? holidayHours.trim() || '09h00 – 14h00' : 'Fermé',
    });
    setName('');
    setCity('');
    setAddress('');
    setPhone('');
    setManagerName('');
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
            {db.clubs.length} établissements actifs · Capacités, horaires et disciplines proposées.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowModal(true)}
          className="inline-flex items-center gap-2 rounded-lg bg-teal-600 px-4 py-2 text-sm font-medium text-white hover:bg-teal-700 cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          <span>Ajouter un club</span>
        </button>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {db.clubs.map((club, idx) => {
          const memberCount = db.members.filter((m) => m.clubId === club.id).length;
          const eventCount = db.events.filter((e) => e.clubId === club.id).length;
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
                <div className="absolute bottom-3 left-4 right-4 text-white">
                  <h2 className="font-display text-lg font-bold">{club.name}</h2>
                  <p className="text-xs text-slate-200">{club.city}</p>
                </div>
              </div>

              <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                <div className="space-y-2.5 text-sm text-slate-600 dark:text-slate-300">
                  <div className="flex items-start gap-2">
                    <MapPin className="h-4 w-4 shrink-0 mt-0.5 text-slate-400" />
                    <span>{club.address}</span>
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

                <div className="flex items-center justify-between text-xs pt-3 border-t border-slate-100 dark:border-slate-800 text-slate-600 dark:text-slate-300">
                  <span className="inline-flex items-center gap-1.5 font-mono tabular-nums">
                    <Users className="h-3.5 w-3.5 text-teal-600" />
                    {memberCount} adhérents / {club.capacity} cap.
                  </span>
                  <span className="font-mono tabular-nums">{eventCount} créneaux</span>
                </div>
              </div>
            </motion.article>
          );
        })}
      </div>

      <Modal
        open={showModal}
        onClose={() => setShowModal(false)}
        title="Ajouter un nouvel établissement"
        subtitle="Intégrez une nouvelle salle à votre réseau multi-clubs"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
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
            <span className="field-label">
              Disciplines disponibles
            </span>
            <div className="flex flex-wrap gap-2">
              {ALL_DISCIPLINES.map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => toggleDisc(d)}
                  className={`min-h-[40px] rounded-xl border px-3.5 text-xs font-semibold cursor-pointer ${
                    disciplines.includes(d)
                      ? 'border-teal-600 bg-teal-600 text-white'
                      : 'border-slate-300 text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300'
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
              className="min-h-[46px] rounded-xl border border-slate-300 px-5 text-sm font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-300 cursor-pointer"
            >
              Annuler
            </button>
            <button
              type="submit"
              className="btn-ghibli min-h-[46px] rounded-xl bg-teal-600 px-6 text-sm font-semibold text-white hover:bg-teal-700 cursor-pointer"
            >
              Créer le club
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
