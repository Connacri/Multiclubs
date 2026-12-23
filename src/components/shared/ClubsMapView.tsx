import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Building2,
  Car,
  Check,
  Clock,
  Crosshair,
  ExternalLink,
  Flag,
  Footprints,
  MapPin,
  Move,
  Navigation,
  Phone,
  RotateCcw,
  Sparkles,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import type { AppRole, Club, CoachProfile, Discipline, PulseClubDatabase } from '../../types/pulseclub';
import {
  calculateDistanceKm,
  CITY_PRESETS,
  DEFAULT_MAP_CENTER,
  estimateTravelMinutes,
  formatDistance,
  getClubCoords,
  getClubLiveStatus,
  getCoachCoords,
  hasCustomCoords,
  type LatLngPoint,
} from '../../utils/geo';
import { getHolidayForDate } from '../../utils/holidays';
import { computeClubOccupancy } from '../../utils/clubInsights';
import { getTodayIsoLocal } from '../../utils/smartReminders';
import { getClubLogo, getCoachAvatar } from '../../utils/seasons';
import { useDisciplineCatalog } from '../../hooks/useDisciplineCatalog';
import { InteractiveOsmMap, type OsmMapMarker, type OsmMarkerKind } from './InteractiveOsmMap';
import { PlaceSearchInput, type SelectedPlaceResult } from './PlaceSearchInput';
import { ProfileBanner } from './ProfileBanner';

interface ClubsMapViewProps {
  db: PulseClubDatabase;
  heading?: string;
  subtitle?: string;
  primaryActionLabel?: string;
  role?: AppRole;
  activeClubId?: string;
  activeCoachId?: string;
  onSelectClubToJoin?: (club: Club) => void;
  onSaveClubLocation?: (clubId: string, lat: number, lng: number) => void;
  onSaveCoachLocation?: (coachId: string, lat: number, lng: number) => void;
}

type EntityFilter = 'all' | 'clubs' | 'coaches';

interface RelocateDraft {
  kind: 'club' | 'coach';
  id: string;
  name: string;
  point: LatLngPoint;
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
  subtitle = 'Localisez votre quartier ou activez le GPS pour trouver le club ou le coach le plus proche.',
  primaryActionLabel = 'Adhérer à ce club',
  role,
  activeClubId,
  activeCoachId,
  onSelectClubToJoin,
  onSaveClubLocation,
  onSaveCoachLocation,
}: ClubsMapViewProps) {
  const disciplineOptions = useDisciplineCatalog();
  const [userPoint, setUserPoint] = useState<LatLngPoint | null>(null);
  const [userLabel, setUserLabel] = useState<string>('');
  const [locating, setLocating] = useState(false);
  const [maxKm, setMaxKm] = useState<number | null>(null);
  const [openNowOnly, setOpenNowOnly] = useState(false);
  const [disciplineFilter, setDisciplineFilter] = useState<'all' | Discipline>('all');
  const [entityFilter, setEntityFilter] = useState<EntityFilter>('all');
  const [selectedEntity, setSelectedEntity] = useState<{ kind: 'club' | 'coach'; id: string } | null>(null);
  const [focusState, setFocusState] = useState<{ pt: LatLngPoint; zoom: number; seq: number }>({
    pt: DEFAULT_MAP_CENTER,
    zoom: 12,
    seq: 1,
  });
  const [relocateDraft, setRelocateDraft] = useState<RelocateDraft | null>(null);
  const autoLocateCanceledRef = useRef(false);

  const referencePoint = userPoint || DEFAULT_MAP_CENTER;
  const clubs = db.clubs || [];
  const coaches = db.coaches || [];

  const bumpFocus = (pt: LatLngPoint, zoom = 14) => {
    setFocusState((prev) => ({ pt, zoom, seq: prev.seq + 1 }));
  };

  const canEditClub = (club: Club): boolean => {
    if (!onSaveClubLocation) return false;
    if (role === 'admin') return true;
    if (role === 'club') return Boolean(activeClubId && activeClubId === club.id);
    return false;
  };

  const canEditCoach = (coach: CoachProfile): boolean => {
    if (!onSaveCoachLocation) return false;
    if (role === 'admin') return true;
    if (role === 'coach') return Boolean(activeCoachId && activeCoachId === coach.id);
    return false;
  };

  const ownClub =
    role === 'club' && onSaveClubLocation && activeClubId
      ? clubs.find((c) => c.id === activeClubId) || null
      : null;

  const ownCoach =
    role === 'coach' && onSaveCoachLocation && activeCoachId
      ? coaches.find((c) => c.id === activeCoachId) || null
      : null;

  const enrichedClubs = useMemo(() => {
    const todayIso = getTodayIsoLocal();
    const now = new Date();
    return clubs
      .map((club) => {
        const coords = getClubCoords(club);
        const distanceKm = calculateDistanceKm(referencePoint, coords);
        const memberCount = (db.members || []).filter((m) => m.clubId === club.id).length;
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
  }, [clubs, db.members, db.holidays, referencePoint, disciplineFilter, maxKm, openNowOnly]);

  const enrichedCoaches = useMemo(() => {
    return coaches
      .filter((c) => c.isPublic !== false || role === 'admin' || c.id === activeCoachId)
      .map((coach) => {
        const coords = getCoachCoords(coach, clubs);
        const distanceKm = calculateDistanceKm(referencePoint, coords);
        const travel = estimateTravelMinutes(distanceKm);
        const primaryClub = clubs.find((c) => c.id === coach.primaryClubId);
        return {
          coach,
          coords,
          distanceKm,
          travel,
          primaryClub,
          hasExactPin: hasCustomCoords(coach),
        };
      })
      .filter((item) => {
        if (disciplineFilter !== 'all' && !(item.coach.specialties || []).includes(disciplineFilter)) {
          return false;
        }
        if (maxKm !== null && item.distanceKm > maxKm) {
          return false;
        }
        return true;
      })
      .sort((a, b) => a.distanceKm - b.distanceKm);
  }, [coaches, clubs, referencePoint, disciplineFilter, maxKm, role, activeCoachId]);

  const showClubs = entityFilter === 'all' || entityFilter === 'clubs';
  const showCoaches = entityFilter === 'all' || entityFilter === 'coaches';

  const visibleClubItems = showClubs ? enrichedClubs : [];
  const visibleCoachItems = showCoaches ? enrichedCoaches : [];

  const mapMarkers: OsmMapMarker[] = useMemo(() => {
    const list: OsmMapMarker[] = [];

    for (const item of visibleClubItems) {
      const isEditing =
        relocateDraft?.kind === 'club' && relocateDraft.id === item.club.id;
      const isSelected =
        isEditing ||
        (selectedEntity?.kind === 'club' && selectedEntity.id === item.club.id);
      list.push({
        id: item.club.id,
        kind: 'club',
        position: isEditing ? relocateDraft.point : item.coords,
        label: item.club.name,
        subtitle: `Club · ${item.club.city} · ${formatDistance(item.distanceKm)}`,
        selected: isSelected,
        draggable: isEditing,
        approximate: !hasCustomCoords(item.club),
      });
    }

    for (const item of visibleCoachItems) {
      const isEditing =
        relocateDraft?.kind === 'coach' && relocateDraft.id === item.coach.id;
      const isSelected =
        isEditing ||
        (selectedEntity?.kind === 'coach' && selectedEntity.id === item.coach.id);
      list.push({
        id: item.coach.id,
        kind: 'coach',
        position: isEditing ? relocateDraft.point : item.coords,
        label: item.coach.name,
        subtitle: `Coach${item.coach.city ? ` · ${item.coach.city}` : ''} · ${formatDistance(item.distanceKm)}`,
        selected: isSelected,
        draggable: isEditing,
        approximate: !item.hasExactPin,
      });
    }

    // Ensure the actively relocated target stays visible even if filters changed
    if (
      relocateDraft &&
      !list.some((m) => m.kind === relocateDraft.kind && m.id === relocateDraft.id)
    ) {
      list.push({
        id: relocateDraft.id,
        kind: relocateDraft.kind,
        position: relocateDraft.point,
        label: relocateDraft.name,
        subtitle: relocateDraft.kind === 'club' ? 'Club (édition)' : 'Coach (édition)',
        selected: true,
        draggable: true,
      });
    }

    return list;
  }, [visibleClubItems, visibleCoachItems, selectedEntity, relocateDraft]);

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
        if (!relocateDraft) {
          bumpFocus(pt, 13);
        }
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
        if (relocateDraft) {
          setRelocateDraft((prev) => (prev ? { ...prev, point: pt } : null));
        }
        bumpFocus(pt, 15);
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
    if (relocateDraft) {
      setRelocateDraft((prev) => (prev ? { ...prev, point: res.location } : null));
      bumpFocus(res.location, 16);
    } else {
      setSelectedEntity(null);
      bumpFocus(res.location, 14);
    }
  };

  const startRelocateClub = (club: Club) => {
    if (!canEditClub(club)) return;
    autoLocateCanceledRef.current = true;
    const pt = getClubCoords(club);
    setSelectedEntity({ kind: 'club', id: club.id });
    setRelocateDraft({ kind: 'club', id: club.id, name: club.name, point: pt });
    bumpFocus(pt, 16);
  };

  const startRelocateCoach = (coach: CoachProfile) => {
    if (!canEditCoach(coach)) return;
    autoLocateCanceledRef.current = true;
    const pt = getCoachCoords(coach, clubs);
    setSelectedEntity({ kind: 'coach', id: coach.id });
    setRelocateDraft({ kind: 'coach', id: coach.id, name: coach.name, point: pt });
    bumpFocus(pt, 16);
  };

  const handleSaveRelocate = () => {
    if (!relocateDraft) return;
    const { kind, id, point } = relocateDraft;
    if (kind === 'club') {
      onSaveClubLocation?.(id, point.lat, point.lng);
    } else {
      onSaveCoachLocation?.(id, point.lat, point.lng);
    }
    setRelocateDraft(null);
  };

  const handleMarkerClick = (id: string, kind: OsmMarkerKind) => {
    if (kind !== 'club' && kind !== 'coach') return;
    if (relocateDraft && (relocateDraft.id !== id || relocateDraft.kind !== kind)) {
      return;
    }
    setSelectedEntity({ kind, id });
    if (kind === 'club') {
      const target = enrichedClubs.find((c) => c.club.id === id);
      if (target) bumpFocus(target.coords, 15);
    } else {
      const target = enrichedCoaches.find((c) => c.coach.id === id);
      if (target) bumpFocus(target.coords, 15);
    }
  };

  const activePointForLink =
    relocateDraft?.point ||
    (selectedEntity?.kind === 'club'
      ? enrichedClubs.find((e) => e.club.id === selectedEntity.id)?.coords
      : selectedEntity?.kind === 'coach'
      ? enrichedCoaches.find((e) => e.coach.id === selectedEntity.id)?.coords
      : null) ||
    focusState.pt;

  const osmOpenUrl = `https://www.openstreetmap.org/?mlat=${activePointForLink.lat}&mlon=${activePointForLink.lng}#map=15/${activePointForLink.lat}/${activePointForLink.lng}`;

  return (
    <div className="space-y-5 w-full min-w-0">
      {/* Header */}
      <div className="card-petrol overflow-hidden rounded-[28px]">
        <ProfileBanner
          tone={role === 'coach' ? 'coach' : 'club'}
          label={role === 'coach' ? 'Carte & Coach' : 'Clubs & Carte'}
          affiliation={`${clubs.length} clubs · ${enrichedCoaches.length} coachs`}
          visibility="public"
          visibilityLabel="Carte OpenStreetMap"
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
            {ownClub && !relocateDraft && (
              <button
                type="button"
                onClick={() => startRelocateClub(ownClub)}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full border border-apricot-300/60 bg-apricot-500/20 px-4 text-xs font-bold text-apricot-100 hover:bg-apricot-500/35 cursor-pointer whitespace-nowrap"
              >
                <Move className="h-4 w-4 text-apricot-300" />
                <span>Ajuster ma position</span>
              </button>
            )}
            {ownCoach && !relocateDraft && (
              <button
                type="button"
                onClick={() => startRelocateCoach(ownCoach)}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full border border-emerald-300/60 bg-emerald-500/20 px-4 text-xs font-bold text-emerald-100 hover:bg-emerald-500/35 cursor-pointer whitespace-nowrap"
              >
                <Move className="h-4 w-4 text-emerald-300" />
                <span>Ajuster ma position</span>
              </button>
            )}
            {userPoint && (
              <button
                type="button"
                onClick={() => {
                  autoLocateCanceledRef.current = true;
                  setUserPoint(null);
                  setUserLabel('');
                  setSelectedEntity(null);
                  bumpFocus(DEFAULT_MAP_CENTER, 12);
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
            <label className="field-label">
              {relocateDraft
                ? `Rechercher l’adresse pour déplacer « ${relocateDraft.name} »`
                : 'Où souhaitez-vous vous entraîner ?'}
            </label>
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

        {/* Entity Filter + Wilaya Quick Presets */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex rounded-full border border-petrol-200 bg-white p-1 dark:border-white/15 dark:bg-petrol-900/60">
            {(
              [
                { id: 'all', label: `Tous (${enrichedClubs.length + enrichedCoaches.length})` },
                { id: 'clubs', label: `Clubs (${enrichedClubs.length})` },
                { id: 'coaches', label: `Coachs (${enrichedCoaches.length})` },
              ] as { id: EntityFilter; label: string }[]
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setEntityFilter(opt.id)}
                className={`min-h-[32px] rounded-full px-3 text-[11px] font-bold cursor-pointer whitespace-nowrap transition-colors ${
                  entityFilter === opt.id
                    ? 'bg-petrol-800 text-white'
                    : 'text-petrol-700 hover:bg-petrol-50 dark:text-slate-300 dark:hover:bg-white/10'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-0.5 items-center max-w-full">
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
                    if (relocateDraft) {
                      setRelocateDraft((prev) => (prev ? { ...prev, point: city.point } : null));
                      bumpFocus(city.point, 14);
                    } else {
                      setSelectedEntity(null);
                      bumpFocus(city.point, 12);
                    }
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
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-0.5 items-center">
            {showClubs && (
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
            )}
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
            {visibleClubItems.length} club{visibleClubItems.length > 1 ? 's' : ''} ·{' '}
            {visibleCoachItems.length} coach{visibleCoachItems.length > 1 ? 's' : ''} ·{' '}
            {userLabel
              ? `Depuis : ${userLabel}`
              : 'Référence : Alger Centre'}
          </p>
        </div>
      </div>

      {/* Main Split: Interactive Leaflet OSM Map + Sorted Cards */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start min-w-0">
        <div className="xl:col-span-7 min-w-0">
          <div className="relative h-[380px] sm:h-[460px] lg:h-[520px] xl:h-[580px] w-full overflow-hidden rounded-[26px] border border-petrol-900/10 shadow-sm dark:border-white/10">
            <InteractiveOsmMap
              center={focusState.pt}
              zoom={focusState.zoom}
              focusKey={`main-${focusState.seq}`}
              markers={mapMarkers}
              userPosition={userPoint}
              darkMode={db.settings.darkMode}
              ariaLabel="Carte OpenStreetMap interactive des clubs et coachs"
              onMarkerClick={handleMarkerClick}
              onMarkerDragEnd={(id, pt) => {
                setRelocateDraft((prev) =>
                  prev && prev.id === id ? { ...prev, point: pt } : prev
                );
              }}
              onMapClick={
                relocateDraft
                  ? (pt) => {
                      setRelocateDraft((prev) => (prev ? { ...prev, point: pt } : null));
                    }
                  : undefined
              }
            />

            {/* Top Legend & External Link */}
            <div className="pointer-events-none absolute inset-x-3 top-3 z-10 flex flex-wrap items-start justify-between gap-2">
              <div className="pointer-events-auto flex flex-wrap items-center gap-2 rounded-2xl bg-white/95 px-3 py-2 text-[11px] font-semibold text-petrol-900 shadow-md ring-1 ring-petrol-900/10 backdrop-blur-xs">
                <span className="inline-flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded-full bg-petrol-900" />
                  Clubs
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-600" />
                  Coachs
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded-full bg-amber-500" />
                  Approx.
                </span>
              </div>

              <a
                href={osmOpenUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="pointer-events-auto inline-flex items-center gap-1.5 rounded-full bg-white/95 px-3 py-1.5 text-[11px] font-bold text-petrol-900 shadow-md ring-1 ring-petrol-900/10 hover:bg-apricot-100 transition-colors"
              >
                <span>Ouvrir OSM</span>
                <ExternalLink className="h-3 w-3 shrink-0" />
              </a>
            </div>

            {/* Active Drag/Reposition Action Bar */}
            {relocateDraft ? (
              <div className="absolute inset-x-3 bottom-3 z-10 rounded-2xl border border-apricot-400/80 bg-petrol-950/95 p-3.5 text-white shadow-xl backdrop-blur-xs">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="min-w-0 space-y-0.5">
                    <p className="text-xs font-bold flex items-center gap-1.5 text-apricot-300">
                      <Move className="h-3.5 w-3.5 shrink-0" />
                      <span className="truncate">Positionnement : {relocateDraft.name}</span>
                    </p>
                    <p className="text-[11px] text-white/80">
                      Glissez le pointeur orange ou touchez la carte ·{' '}
                      <span className="font-mono text-white">
                        {relocateDraft.point.lat.toFixed(5)}, {relocateDraft.point.lng.toFixed(5)}
                      </span>
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setRelocateDraft(null)}
                      className="inline-flex min-h-[38px] items-center justify-center gap-1 rounded-full border border-white/25 bg-white/10 px-3.5 text-xs font-bold text-white hover:bg-white/20 cursor-pointer whitespace-nowrap"
                    >
                      <X className="h-3.5 w-3.5" />
                      <span>Annuler</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleSaveRelocate}
                      className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-full bg-apricot-500 px-4 text-xs font-bold text-petrol-950 hover:bg-apricot-400 cursor-pointer whitespace-nowrap"
                    >
                      <Check className="h-3.5 w-3.5" />
                      <span>Enregistrer</span>
                    </button>
                  </div>
                </div>
              </div>
            ) : (ownClub && !hasCustomCoords(ownClub)) || (ownCoach && !hasCustomCoords(ownCoach)) ? (
              <div className="absolute inset-x-3 bottom-3 z-10 rounded-2xl border border-amber-300 bg-amber-50/95 px-3.5 py-2.5 text-amber-950 shadow-md flex flex-wrap items-center justify-between gap-2">
                <p className="text-[11px] font-semibold">
                  Votre position est approximative. Placez votre pointeur pour que les membres vous trouvent facilement.
                </p>
                <button
                  type="button"
                  onClick={() =>
                    ownClub ? startRelocateClub(ownClub) : ownCoach ? startRelocateCoach(ownCoach) : null
                  }
                  className="inline-flex min-h-[32px] items-center gap-1 rounded-full bg-amber-600 px-3 text-[11px] font-bold text-white hover:bg-amber-700 cursor-pointer whitespace-nowrap"
                >
                  <Move className="h-3 w-3" />
                  <span>Placer mon pointeur</span>
                </button>
              </div>
            ) : null}
          </div>
        </div>

        {/* Sorted Clubs & Coaches List */}
        <div className="xl:col-span-5 space-y-3 xl:max-h-[580px] xl:overflow-y-auto xl:pr-1 min-w-0">
          {visibleClubItems.length === 0 && visibleCoachItems.length === 0 ? (
            <div className="card-porcelain rounded-[24px] p-8 text-center space-y-2">
              <MapPin className="h-6 w-6 mx-auto text-apricot-600" />
              <p className="font-display text-sm font-bold text-petrol-900 dark:text-white">
                Aucun résultat dans ce rayon
              </p>
              <button
                type="button"
                onClick={() => {
                  setMaxKm(null);
                  setDisciplineFilter('all');
                  setOpenNowOnly(false);
                  setEntityFilter('all');
                }}
                className="text-xs font-bold text-apricot-600 hover:underline cursor-pointer"
              >
                Afficher tous les clubs et coachs
              </button>
            </div>
          ) : (
            <>
              {visibleClubItems.map(
                ({ club, coords, distanceKm, memberCount, liveStatus, travel, occupancy }, index) => {
                  const active =
                    selectedEntity?.kind === 'club' && selectedEntity.id === club.id;
                  const isNearest = index === 0;
                  const hasExactPin = hasCustomCoords(club);
                  const editable = canEditClub(club);
                  const directionsUrl = `https://www.openstreetmap.org/directions?engine=fossgis_osrm_car&route=${referencePoint.lat}%2C${referencePoint.lng}%3B${coords.lat}%2C${coords.lng}`;
                  return (
                    <article
                      key={`club-${club.id}`}
                      onClick={() => {
                        setSelectedEntity({ kind: 'club', id: club.id });
                        bumpFocus(coords, 15);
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
                              referrerPolicy="no-referrer"
                              src={getClubLogo(club)}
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
                          <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-apricot-100 px-2.5 py-1 text-[11px] font-bold text-[#C8380B] whitespace-nowrap">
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
                          {editable && (
                            <button
                              type="button"
                              onClick={() => startRelocateClub(club)}
                              className="flex-1 min-h-[40px] inline-flex items-center justify-center gap-1.5 rounded-full bg-petrol-900 px-4 text-xs font-bold text-white hover:bg-petrol-800 cursor-pointer whitespace-nowrap"
                            >
                              <Move className="h-3.5 w-3.5 text-apricot-400" />
                              <span>Déplacer le pointeur</span>
                            </button>
                          )}
                          {onSelectClubToJoin && (
                            <button
                              type="button"
                              onClick={() => onSelectClubToJoin(club)}
                              className={`btn-amber ${editable ? '' : 'flex-1'} min-h-[40px] inline-flex items-center justify-center gap-1.5 rounded-full bg-apricot-500 px-4 text-xs font-bold text-petrol-950 cursor-pointer whitespace-nowrap`}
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
                }
              )}

              {visibleCoachItems.map(
                ({ coach, coords, distanceKm, travel, primaryClub, hasExactPin }) => {
                  const active =
                    selectedEntity?.kind === 'coach' && selectedEntity.id === coach.id;
                  const editable = canEditCoach(coach);
                  const directionsUrl = `https://www.openstreetmap.org/directions?engine=fossgis_osrm_car&route=${referencePoint.lat}%2C${referencePoint.lng}%3B${coords.lat}%2C${coords.lng}`;
                  return (
                    <article
                      key={`coach-${coach.id}`}
                      onClick={() => {
                        setSelectedEntity({ kind: 'coach', id: coach.id });
                        bumpFocus(coords, 15);
                      }}
                      className={`card-porcelain overflow-hidden rounded-[24px] transition-all cursor-pointer min-w-0 ${
                        active ? 'ring-2 ring-emerald-500' : 'hover:ring-1 hover:ring-emerald-300'
                      }`}
                    >
                      <ProfileBanner
                        tone="coach"
                        label="Coach certifié"
                        affiliation={coach.city || primaryClub?.city || 'Indépendant'}
                        visibility={coach.isPublic === false ? 'private' : 'public'}
                        visibilityLabel={coach.affiliationType === 'independant' ? 'Free-lance' : 'Coach'}
                        size="compact"
                      />
                      <div className="p-4 space-y-3">
                        <div className="flex items-start justify-between gap-3 min-w-0">
                          <div className="flex items-center gap-3 min-w-0">
                            <img
                              referrerPolicy="no-referrer"
                              src={getCoachAvatar(coach)}
                              alt={coach.name}
                              className="h-12 w-12 shrink-0 rounded-full object-cover border border-emerald-200 bg-white"
                            />
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <h3 className="font-display text-base font-bold text-petrol-900 dark:text-white truncate">
                                  {coach.name}
                                </h3>
                                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-bold text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200 whitespace-nowrap">
                                  <UserCheck className="h-2.5 w-2.5" />
                                  Coach
                                </span>
                                {!hasExactPin && (
                                  <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-800 dark:bg-amber-500/20 dark:text-amber-200 whitespace-nowrap">
                                    Position approx.
                                  </span>
                                )}
                              </div>
                              <p className="text-xs text-petrol-600 dark:text-slate-300 truncate">
                                {coach.address || coach.serviceZone || primaryClub?.name || 'Coaching personnalisé'}
                              </p>
                            </div>
                          </div>
                          <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-1 text-[11px] font-bold text-emerald-900 whitespace-nowrap">
                            <Navigation className="h-3 w-3" />
                            {formatDistance(distanceKm)}
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-semibold text-petrol-800 dark:text-slate-200">
                          <span className="inline-flex items-center gap-1">
                            <Footprints className="h-3.5 w-3.5 text-emerald-600" />
                            {travel.walkLabel} à pied
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Car className="h-3.5 w-3.5 text-petrol-500" />
                            {travel.driveLabel} en voiture
                          </span>
                          {primaryClub && (
                            <span className="inline-flex items-center gap-1">
                              <Building2 className="h-3.5 w-3.5 text-petrol-500" />
                              {primaryClub.name}
                            </span>
                          )}
                        </div>

                        {(coach.specialties || []).length > 0 && (
                          <div className="flex flex-wrap gap-1.5">
                            {coach.specialties.slice(0, 5).map((s) => (
                              <span
                                key={s}
                                className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-900 dark:bg-emerald-500/15 dark:text-emerald-200"
                              >
                                {s}
                              </span>
                            ))}
                          </div>
                        )}

                        <div
                          className="flex flex-wrap items-center gap-2 pt-1"
                          onClick={(e) => e.stopPropagation()}
                        >
                          {editable && (
                            <button
                              type="button"
                              onClick={() => startRelocateCoach(coach)}
                              className="flex-1 min-h-[40px] inline-flex items-center justify-center gap-1.5 rounded-full bg-emerald-700 px-4 text-xs font-bold text-white hover:bg-emerald-800 cursor-pointer whitespace-nowrap"
                            >
                              <Move className="h-3.5 w-3.5" />
                              <span>Déplacer le pointeur</span>
                            </button>
                          )}
                          <a
                            href={directionsUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-full border border-petrol-200 bg-white px-3.5 text-xs font-bold text-petrol-900 hover:border-emerald-500 dark:bg-petrol-900 dark:text-white dark:border-white/15 whitespace-nowrap"
                          >
                            <span>Itinéraire</span>
                            <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                        </div>
                      </div>
                    </article>
                  );
                }
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
