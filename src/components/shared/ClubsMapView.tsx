import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Car,
  Clock,
  Crosshair,
  ExternalLink,
  Flag,
  Footprints,
  MapPin,
  Navigation,
  Phone,
  RotateCcw,
  Sparkles,
  Users,
} from 'lucide-react';
import type { Club, Discipline, PulseClubDatabase } from '../../types/pulseclub';
import {
  calculateDistanceKm,
  CITY_PRESETS,
  DEFAULT_MAP_CENTER,
  estimateTravelMinutes,
  formatDistance,
  getClubCoords,
  getClubLiveStatus,
  hasCustomCoords,
  type LatLngPoint,
} from '../../utils/geo';
import { getHolidayForDate } from '../../utils/holidays';
import { computeClubOccupancy } from '../../utils/clubInsights';
import { getTodayIsoLocal } from '../../utils/smartReminders';
import { getClubLogo } from '../../utils/seasons';
import { PlaceSearchInput, type SelectedPlaceResult } from './PlaceSearchInput';
import { ProfileBanner } from './ProfileBanner';

import { useDisciplineCatalog } from '../../hooks/useDisciplineCatalog';
interface ClubsMapViewProps {
  db: PulseClubDatabase;
  heading?: string;
  subtitle?: string;
  primaryActionLabel?: string;
  onSelectClubToJoin?: (club: Club) => void;
}

const DISTANCE_OPTIONS: { label: string; km: number | null }[] = [
  { label: 'Tous', km: null },
  { label: '≤ 3 km', km: 3 },
  { label: '≤ 5 km', km: 5 },
  { label: '≤ 10 km', km: 10 },
  { label: '≤ 25 km', km: 25 },
];

export function ClubsMapView({
  db,
  heading = 'Carte des clubs PulseClub',
  subtitle = 'Localisez votre quartier ou activez le GPS pour trouver le club le plus proche et adhérer.',
  primaryActionLabel = 'Adhérer à ce club',
  onSelectClubToJoin,
}: ClubsMapViewProps) {
  const disciplineOptions = useDisciplineCatalog();
  const [userPoint, setUserPoint] = useState<LatLngPoint | null>(null);
  const [userLabel, setUserLabel] = useState<string>('');
  const [locating, setLocating] = useState(false);
  const [maxKm, setMaxKm] = useState<number | null>(null);
  const [openNowOnly, setOpenNowOnly] = useState(false);
  const [disciplineFilter, setDisciplineFilter] = useState<'all' | Discipline>('all');
  const [selectedClubId, setSelectedClubId] = useState<string | null>(null);
  const [focusTarget, setFocusTarget] = useState<{ pt: LatLngPoint; zoom?: number }>({
    pt: DEFAULT_MAP_CENTER,
    zoom: 12,
  });
  const autoLocateCanceledRef = useRef(false);

  const referencePoint = userPoint || DEFAULT_MAP_CENTER;

  const enrichedClubs = useMemo(() => {
    const todayIso = getTodayIsoLocal();
    const now = new Date();
    return db.clubs
      .map((club) => {
        const coords = getClubCoords(club);
        const distanceKm = userPoint
          ? calculateDistanceKm(userPoint, coords)
          : calculateDistanceKm(DEFAULT_MAP_CENTER, coords);
        const memberCount = db.members.filter((m) => m.clubId === club.id).length;
        const holiday = getHolidayForDate(db.holidays, todayIso, club.id);
        const liveStatus = getClubLiveStatus(club, holiday, now);
        const travel = estimateTravelMinutes(distanceKm);
        const occupancy = computeClubOccupancy(db, club.id, now);
        return { club, coords, distanceKm, memberCount, liveStatus, travel, occupancy };
      })
      .filter((item) => {
        if (disciplineFilter !== 'all' && !item.club.disciplines.includes(disciplineFilter)) {
          return false;
        }
        if (maxKm !== null && item.distanceKm > maxKm) {
          return false;
        }
        if (openNowOnly && !item.liveStatus.isOpen) {
          return false;
        }
        return true;
      })
      .sort((a, b) => a.distanceKm - b.distanceKm);
  }, [db.clubs, db.members, db.holidays, userPoint, disciplineFilter, maxKm, openNowOnly]);

  const selectedEntry = enrichedClubs.find((e) => e.club.id === selectedClubId) || null;

  useEffect(() => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) return;
    let active = true;
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        if (!active || autoLocateCanceledRef.current) return;
        setLocating(false);
        const pt = {
          lat: Number(pos.coords.latitude.toFixed(6)),
          lng: Number(pos.coords.longitude.toFixed(6)),
        };
        setUserPoint(pt);
        setUserLabel('Ma position GPS actuelle');
        setSelectedClubId(null);
        setFocusTarget({ pt, zoom: 13 });
      },
      () => {
        if (!active) return;
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
    return () => {
      active = false;
    };
  }, []);

  const handleUseGps = () => {
    if (!navigator.geolocation) {
      setUserLabel('Géolocalisation non disponible sur cet appareil.');
      return;
    }
    autoLocateCanceledRef.current = false;
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        const pt = {
          lat: Number(pos.coords.latitude.toFixed(6)),
          lng: Number(pos.coords.longitude.toFixed(6)),
        };
        setUserPoint(pt);
        setUserLabel('Ma position GPS actuelle');
        setSelectedClubId(null);
        setFocusTarget({ pt, zoom: 13 });
      },
      () => {
        setLocating(false);
        setUserLabel('Accès GPS refusé. Recherchez une adresse ou cliquez sur la carte.');
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const handlePlaceSelect = (res: SelectedPlaceResult) => {
    autoLocateCanceledRef.current = true;
    setUserPoint(res.location);
    setUserLabel(res.formattedAddress || res.displayName || 'Position choisie');
    setSelectedClubId(null);
    setFocusTarget({ pt: res.location, zoom: 13 });
  };

  return (
    <div className="space-y-5 w-full min-w-0">
      {/* Header */}
      <div className="card-petrol overflow-hidden rounded-[28px]">
        <ProfileBanner
          tone="club"
          label="Clubs & Carte"
          affiliation={`${db.clubs.length} salles actives`}
          visibility="public"
          visibilityLabel="Profils publics"
          size="strip"
        />
        <div className="p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5 min-w-0">
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-white leading-tight [text-wrap:balance]">
              {heading}
            </h1>
            <p className="text-sm text-white/80 max-w-2xl">{subtitle}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {userPoint && (
              <button
                type="button"
                onClick={() => {
                  autoLocateCanceledRef.current = true;
                  setUserPoint(null);
                  setUserLabel('');
                  setSelectedClubId(null);
                  setFocusTarget({ pt: DEFAULT_MAP_CENTER, zoom: 12 });
                }}
                className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full border border-white/25 bg-white/10 px-4 text-xs font-bold text-white hover:bg-white/20 cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Réinitialiser</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleUseGps}
              disabled={locating}
              className="btn-amber inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-full bg-apricot-500 px-5 text-sm font-bold text-petrol-950 hover:bg-apricot-400 disabled:opacity-60 cursor-pointer whitespace-nowrap"
            >
              <Crosshair className="h-4 w-4" />
              <span>{locating ? 'Localisation…' : 'Me localiser (GPS)'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Filters & Address Search */}
      <div className="card-porcelain rounded-[24px] p-4 space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
          <div className="md:col-span-7 min-w-0">
            <label className="field-label">Où souhaitez-vous vous entraîner ?</label>
            <PlaceSearchInput
              placeholder="Rechercher un quartier, une ville ou une adresse…"
              darkMode={db.settings.darkMode}
              onSelect={handlePlaceSelect}
              onError={(msg) => setUserLabel(msg)}
            />
          </div>
          <div className="md:col-span-5 min-w-0">
            <label className="field-label">Discipline</label>
            <select
              value={disciplineFilter}
              onChange={(e) => setDisciplineFilter(e.target.value as 'all' | Discipline)}
              className="field-select"
            >
              <option value="all">Toutes les disciplines</option>
              {disciplineOptions.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Quick Wilaya / City proximity pills */}
        <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-0.5 items-center">
          <span className="shrink-0 text-[11px] font-bold text-petrol-600 dark:text-slate-400 pr-1">
            Villes :
          </span>
          {CITY_PRESETS.map((city) => {
            const isCurrent = userLabel.startsWith(city.label);
            return (
              <button
                key={city.label}
                type="button"
                onClick={() => {
                  autoLocateCanceledRef.current = true;
                  setUserPoint(city.point);
                  setUserLabel(`${city.label} (${city.wilaya})`);
                  setSelectedClubId(null);
                  setFocusTarget({ pt: city.point, zoom: 12 });
                }}
                className={`min-h-[32px] shrink-0 rounded-full border px-3 text-[11px] font-bold whitespace-nowrap cursor-pointer transition-colors ${
                  isCurrent
                    ? 'border-apricot-500 bg-apricot-100 text-petrol-950'
                    : 'border-petrol-200/80 bg-white text-petrol-800 hover:bg-petrol-50 dark:border-white/15 dark:bg-white/5 dark:text-slate-200'
                }`}
              >
                {city.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-0.5 items-center">
            <button
              type="button"
              onClick={() => setOpenNowOnly((v) => !v)}
              className={`min-h-[36px] shrink-0 inline-flex items-center gap-1.5 rounded-full px-3.5 text-xs font-bold whitespace-nowrap cursor-pointer border transition-colors ${
                openNowOnly
                  ? 'border-emerald-600 bg-emerald-600 text-white'
                  : 'border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100 dark:border-emerald-500/30 dark:bg-emerald-950/40 dark:text-emerald-200'
              }`}
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  openNowOnly ? 'bg-white animate-pulse' : 'bg-emerald-500'
                }`}
              />
              <span>Ouvert maintenant</span>
            </button>
            {DISTANCE_OPTIONS.map((opt) => {
              const active = maxKm === opt.km;
              return (
                <button
                  key={opt.label}
                  type="button"
                  onClick={() => setMaxKm(opt.km)}
                  className={`min-h-[36px] shrink-0 rounded-full px-3.5 text-xs font-bold whitespace-nowrap cursor-pointer ${
                    active
                      ? 'bg-petrol-800 text-white'
                      : 'bg-petrol-50 text-petrol-800 hover:bg-petrol-100 dark:bg-white/10 dark:text-slate-200'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
          <p className="text-[11px] font-medium text-petrol-600 dark:text-slate-400 truncate max-w-full">
            {enrichedClubs.length} club{enrichedClubs.length > 1 ? 's' : ''} ·{' '}
            {userLabel
              ? `Depuis : ${userLabel}`
              : 'Référence : Alger Centre — activez le GPS ou recherchez une adresse.'}
          </p>
        </div>
      </div>

      {/* Main Split: Interactive Map + Sorted Club Cards */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start min-w-0">
        <div className="xl:col-span-7 min-w-0">
          <div className="h-[340px] sm:h-[440px] lg:h-[520px] xl:h-[560px] w-full overflow-hidden rounded-[26px] border border-petrol-900/10 shadow-sm dark:border-white/10">
            {(() => {
            const mapPoint = selectedEntry?.coords || focusTarget.pt || referencePoint;
            const delta = maxKm ? Math.max(0.025, maxKm / 55) : 0.035;
            const bbox = [
              mapPoint.lng - delta,
              mapPoint.lat - delta,
              mapPoint.lng + delta,
              mapPoint.lat + delta,
            ].join('%2C');
            const src = `https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${mapPoint.lat}%2C${mapPoint.lng}`;
            const openUrl = `https://www.openstreetmap.org/?mlat=${mapPoint.lat}&mlon=${mapPoint.lng}#map=14/${mapPoint.lat}/${mapPoint.lng}`;
            return (
              <div className="relative h-full w-full">
                <iframe
                  title={selectedEntry ? `Carte OpenStreetMap — ${selectedEntry.club.name}` : 'Carte OpenStreetMap des clubs'}
                  src={src}
                  className="h-full w-full border-0"
                  loading="lazy"
                  referrerPolicy="strict-origin-when-cross-origin"
                />
                <a
                  href={openUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="absolute top-3 end-3 inline-flex items-center gap-1.5 rounded-full bg-white/95 px-3 py-1.5 text-[11px] font-bold text-petrol-900 shadow-md ring-1 ring-petrol-900/10 hover:bg-apricot-100 transition-colors"
                >
                  <span>Ouvrir la carte OSM</span>
                  <ExternalLink className="h-3 w-3 shrink-0" />
                </a>
                <div className="absolute start-3 top-3 max-w-[52%] rounded-xl bg-white/95 px-3 py-2 text-[11px] font-semibold text-petrol-900 shadow-md ring-1 ring-petrol-900/10">
                  <div className="truncate">{selectedEntry?.club.name || userLabel || (locating ? 'Localisation GPS…' : 'Position de référence')}</div>
                  <div className="font-mono text-[10px] font-normal">{mapPoint.lat.toFixed(5)}, {mapPoint.lng.toFixed(5)}</div>
                </div>
              </div>
            );
          })()}
          </div>
        </div>

        {/* Sorted Clubs List */}
        <div className="xl:col-span-5 space-y-3 xl:max-h-[560px] xl:overflow-y-auto xl:pr-1 min-w-0">
          {enrichedClubs.length === 0 ? (
            <div className="card-porcelain rounded-[24px] p-8 text-center space-y-2">
              <MapPin className="h-6 w-6 mx-auto text-apricot-600" />
              <p className="font-display text-sm font-bold text-petrol-900 dark:text-white">
                Aucun club dans ce rayon
              </p>
              <button
                type="button"
                onClick={() => {
                  setMaxKm(null);
                  setDisciplineFilter('all');
                  setOpenNowOnly(false);
                }}
                className="text-xs font-bold text-apricot-600 hover:underline cursor-pointer"
              >
                Afficher tous les clubs
              </button>
            </div>
          ) : (
            enrichedClubs.map(({ club, coords, distanceKm, memberCount, liveStatus, travel, occupancy }, index) => {
              const active = club.id === selectedClubId;
              const isNearest = index === 0;
              const hasExactPin = hasCustomCoords(club);
              const directionsUrl = `https://www.openstreetmap.org/directions?engine=fossgis_osrm_car&route=${referencePoint.lat}%2C${referencePoint.lng}%3B${coords.lat}%2C${coords.lng}`;
              return (
                <article
                  key={club.id}
                  onClick={() => {
                    setSelectedClubId(club.id);
                    setFocusTarget({ pt: coords, zoom: 14 });
                  }}
                  className={`card-porcelain overflow-hidden rounded-[24px] transition-all cursor-pointer min-w-0 ${
                    active ? 'ring-2 ring-apricot-500' : 'hover:ring-1 hover:ring-petrol-300'
                  }`}
                >
                  <ProfileBanner
                    tone="club"
                    label="Club sportif"
                    affiliation={club.city}
                    visibility={club.isPublic === false ? 'private' : 'public'}
                    visibilityLabel={club.isPublic === false ? 'Privé' : 'Public'}
                    size="compact"
                  />
                  <div className="p-4 space-y-3">
                  <div className="flex items-start justify-between gap-3 min-w-0">
                    <div className="flex items-center gap-3 min-w-0">
                      <img
referrerPolicy="no-referrer"                         src={getClubLogo(club)}
                        alt={`Logo ${club.name}`}
                        className="h-12 w-12 shrink-0 rounded-full object-cover border border-petrol-200 bg-white"
                      />
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <h3 className="font-display text-base font-bold text-petrol-900 dark:text-white truncate">
                            {club.name}
                          </h3>
                          {isNearest && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-bold text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200 whitespace-nowrap">
                              <Sparkles className="h-2.5 w-2.5" />
                              Le plus proche
                            </span>
                          )}
                          <span
                            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold whitespace-nowrap ${
                              liveStatus.state === 'open'
                                ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200'
                                : liveStatus.state === 'closing_soon'
                                ? 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-200'
                                : 'bg-slate-200 text-slate-700 dark:bg-white/10 dark:text-slate-300'
                            }`}
                          >
                            {liveStatus.label}
                          </span>
                          {!hasExactPin && (
                            <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-800 dark:bg-amber-500/20 dark:text-amber-200 whitespace-nowrap">
                              Position approx.
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-petrol-600 dark:text-slate-300 truncate">
                          {club.city}
                        </p>
                      </div>
                    </div>
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-apricot-100 px-2.5 py-1 text-[11px] font-bold text-[#9A5B0B] whitespace-nowrap">
                      <Navigation className="h-3 w-3" />
                      {formatDistance(distanceKm)}
                    </span>
                  </div>

                  <div className="space-y-1 text-xs text-petrol-700/90 dark:text-slate-300">
                    <p className="flex items-start gap-1.5">
                      <MapPin className="h-3.5 w-3.5 mt-0.5 shrink-0 text-apricot-600" />
                      <span>{club.address}</span>
                    </p>
                    <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-semibold text-petrol-800 dark:text-slate-200">
                      <span className="inline-flex items-center gap-1">
                        <Footprints className="h-3.5 w-3.5 text-apricot-600" />
                        {travel.walkLabel} à pied
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Car className="h-3.5 w-3.5 text-petrol-500" />
                        {travel.driveLabel} en voiture
                      </span>
                    </p>
                    <p className="flex flex-wrap items-center gap-x-3 gap-y-1">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5 text-petrol-500" />
                        {liveStatus.hours}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Phone className="h-3.5 w-3.5 text-petrol-500" />
                        {club.phone}
                      </span>
                      <span className="inline-flex items-center gap-1 font-mono">
                        <Users className="h-3.5 w-3.5 text-petrol-500" />
                        {memberCount}/{club.capacity}
                      </span>
                    </p>
                    <p className="inline-flex items-center gap-1 text-[11px]">
                      <Flag
                        className={`h-3 w-3 ${
                          club.worksOnHolidays !== false ? 'text-emerald-600' : 'text-amber-600'
                        }`}
                      />
                      <span>
                        {club.worksOnHolidays !== false
                          ? `Jours fériés : ouvert (${club.holidayHours || '09h00 – 14h00'})`
                          : 'Jours fériés : fermé'}
                      </span>
                    </p>
                  </div>

                  {/* Live Occupancy & Peak Hours */}
                  <div className="rounded-2xl bg-petrol-50/70 dark:bg-white/5 p-2.5 space-y-1.5">
                    <div className="flex items-center justify-between text-[11px] font-bold">
                      <span
                        className={
                          occupancy.level === 'forte'
                            ? 'text-rose-700 dark:text-rose-300'
                            : occupancy.level === 'moderee'
                            ? 'text-amber-700 dark:text-amber-300'
                            : 'text-emerald-700 dark:text-emerald-300'
                        }
                      >
                        {occupancy.label} · {occupancy.percent}%
                      </span>
                      <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                        {occupancy.recommendation}
                      </span>
                    </div>
                    <div className="flex items-end gap-1 h-7">
                      {occupancy.hourlyBars.map((bar) => (
                        <div key={bar.hour} className="flex-1 flex flex-col items-center gap-0.5">
                          <div
                            className={`w-full rounded-t-sm transition-all ${
                              bar.isCurrent ? 'bg-apricot-500' : 'bg-petrol-300/70 dark:bg-white/20'
                            }`}
                            style={{ height: `${Math.max(4, Math.round(bar.percent * 0.24))}px` }}
                            title={`${bar.hour} : ${bar.percent}%`}
                          />
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {club.disciplines.map((d) => (
                      <span
                        key={d}
                        className="rounded-full bg-petrol-50 px-2.5 py-0.5 text-[11px] font-semibold text-petrol-800 dark:bg-white/10 dark:text-slate-200"
                      >
                        {d}
                      </span>
                    ))}
                  </div>

                  <div
                    className="flex flex-wrap items-center gap-2 pt-1"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {onSelectClubToJoin && (
                      <button
                        type="button"
                        onClick={() => onSelectClubToJoin(club)}
                        className="btn-amber flex-1 min-h-[40px] inline-flex items-center justify-center gap-1.5 rounded-full bg-apricot-500 px-4 text-xs font-bold text-petrol-950 cursor-pointer whitespace-nowrap"
                      >
                        <span>{primaryActionLabel}</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    )}
                    <a
                      href={directionsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-full border border-petrol-200 bg-white px-3.5 text-xs font-bold text-petrol-900 hover:border-apricot-500 dark:bg-petrol-900 dark:text-white dark:border-white/15 whitespace-nowrap"
                    >
                      <span>Itinéraire</span>
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </div>
                  </div>
                </article>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
