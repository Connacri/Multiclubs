import React, { useEffect, useRef, useState } from 'react';
import {
  AdvancedMarker,
  InfoWindow,
  Map as GoogleMap,
  Pin,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import {
  AlertCircle,
  Compass,
  Crosshair,
  ExternalLink,
  Loader2,
  MapPin,
  Navigation,
  Plus,
  Search,
  Star,
} from 'lucide-react';
import {
  calculateDistanceKm,
  DEFAULT_MAP_CENTER,
  formatDistance,
  isMapsQuotaError,
  type LatLngPoint,
} from '../../utils/geo';
import { PlaceSearchInput, type SelectedPlaceResult } from '../shared/PlaceSearchInput';

type DiscoveryCategory = 'gyms_clubs' | 'complexes' | 'courses' | 'associations';

interface DiscoveredPlace {
  id: string;
  name: string;
  address: string;
  location: LatLngPoint;
  distanceKm: number;
  rating?: number;
  userRatingCount?: number;
  primaryType?: string;
  googleMapsURI?: string;
  businessStatus?: string;
}

const CATEGORY_OPTIONS: { id: DiscoveryCategory; label: string; desc: string }[] = [
  { id: 'gyms_clubs', label: 'Clubs & Salles de sport', desc: 'fitness, gyms, clubs' },
  { id: 'complexes', label: 'Complexes & Piscines', desc: 'terrains, piscines, stades' },
  { id: 'courses', label: 'Cours, Yoga & Boxe', desc: 'studios, coaching, arts martiaux' },
  { id: 'associations', label: 'Associations sportives', desc: 'associations & académies' },
];

const RADIUS_OPTIONS = [1000, 3000, 5000, 10000, 25000, 50000];

function RadiusCircleOverlay({
  center,
  radiusMeters,
}: {
  center: LatLngPoint;
  radiusMeters: number;
}) {
  const map = useMap();
  const circleRef = useRef<google.maps.Circle | null>(null);

  useEffect(() => {
    if (!map) return;
    if (!circleRef.current) {
      circleRef.current = new google.maps.Circle({
        map,
        center,
        radius: radiusMeters,
        strokeColor: '#F5AA46',
        strokeOpacity: 0.9,
        strokeWeight: 2,
        fillColor: '#F5AA46',
        fillOpacity: 0.12,
        clickable: false,
      });
    } else {
      circleRef.current.setCenter(center);
      circleRef.current.setRadius(radiusMeters);
      circleRef.current.setMap(map);
    }
    const bounds = circleRef.current.getBounds();
    if (bounds) {
      map.fitBounds(bounds, 32);
    }
    return () => {
      circleRef.current?.setMap(null);
    };
  }, [map, center.lat, center.lng, radiusMeters]);

  return null;
}

function MapCenterSync({
  center,
  selectedLocation,
}: {
  center: LatLngPoint;
  selectedLocation?: LatLngPoint | null;
}) {
  const map = useMap();
  useEffect(() => {
    if (!map || !selectedLocation) return;
    map.panTo(selectedLocation);
    const z = map.getZoom();
    if (typeof z === 'number' && z < 14) {
      map.setZoom(14);
    }
  }, [map, selectedLocation?.lat, selectedLocation?.lng]);

  useEffect(() => {
    if (!map) return;
    map.panTo(center);
  }, [map, center.lat, center.lng]);
  return null;
}

interface AdminPlacesDiscoveryViewProps {
  darkMode?: boolean;
  onPrefillAddClub?: (payload: {
    lat: number;
    lng: number;
    googlePlaceId: string;
  }) => void;
}

/**
 * ToS-compliant Admin Nearby Discovery Console powered by live Google Places API (New).
 * Allows searching sports clubs, complexes, courses, and associations by distance radius
 * without unauthorized scraping or bulk downloading of Google Maps content.
 */
export function AdminPlacesDiscoveryView({
  darkMode = false,
  onPrefillAddClub,
}: AdminPlacesDiscoveryViewProps) {
  const placesLib = useMapsLibrary('places');

  const [center, setCenter] = useState<LatLngPoint>(DEFAULT_MAP_CENTER);
  const [centerLabel, setCenterLabel] = useState('Alger Centre (point de référence)');
  const [radiusMeters, setRadiusMeters] = useState<number>(5000);
  const [category, setCategory] = useState<DiscoveryCategory>('gyms_clubs');
  const [customQuery, setCustomQuery] = useState('');
  const [locating, setLocating] = useState(false);

  const [results, setResults] = useState<DiscoveredPlace[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [searching, setSearching] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [hasSearched, setHasSearched] = useState(false);

  const handleUseGps = () => {
    if (!navigator.geolocation) {
      setErrorMsg('Géolocalisation indisponible sur cet appareil.');
      return;
    }
    setLocating(true);
    setErrorMsg('');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        const pt = {
          lat: Number(pos.coords.latitude.toFixed(6)),
          lng: Number(pos.coords.longitude.toFixed(6)),
        };
        setCenter(pt);
        setCenterLabel('Votre position GPS');
      },
      () => {
        setLocating(false);
        setErrorMsg('Accès GPS refusé. Cliquez sur la carte ou recherchez une ville.');
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const handlePlaceCenter = (res: SelectedPlaceResult) => {
    setCenter(res.location);
    setCenterLabel(res.formattedAddress || res.displayName || 'Zone sélectionnée');
  };

  const runLiveSearch = async () => {
    if (!placesLib) {
      setErrorMsg('Le module Google Places est en cours de chargement. Réessayez dans un instant.');
      return;
    }
    setSearching(true);
    setErrorMsg('');
    setHasSearched(true);
    setSelectedId(null);

    try {
      const { Place, SearchNearbyRankPreference } = placesLib;
      let places: google.maps.places.Place[] = [];

      const fields = [
        'id',
        'displayName',
        'location',
        'formattedAddress',
        'rating',
        'userRatingCount',
        'primaryTypeDisplayName',
        'googleMapsURI',
        'businessStatus',
      ];

      if (customQuery.trim()) {
        const res = await Place.searchByText({
          textQuery: customQuery.trim(),
          fields,
          locationBias: { center, radius: radiusMeters },
          language: 'fr',
          maxResultCount: 20,
        });
        places = res.places || [];
      } else if (category === 'gyms_clubs') {
        const res = await Place.searchNearby({
          fields,
          locationRestriction: { center, radius: radiusMeters },
          includedPrimaryTypes: ['gym', 'fitness_center', 'sports_club'],
          maxResultCount: 20,
          rankPreference: SearchNearbyRankPreference.DISTANCE,
          language: 'fr',
        });
        places = res.places || [];
      } else if (category === 'complexes') {
        const res = await Place.searchNearby({
          fields,
          locationRestriction: { center, radius: radiusMeters },
          includedPrimaryTypes: ['sports_complex', 'swimming_pool', 'athletic_field'],
          maxResultCount: 20,
          rankPreference: SearchNearbyRankPreference.DISTANCE,
          language: 'fr',
        });
        places = res.places || [];
      } else if (category === 'courses') {
        const res = await Place.searchByText({
          textQuery: 'cours de sport yoga pilates boxe arts martiaux coaching',
          fields,
          locationBias: { center, radius: radiusMeters },
          language: 'fr',
          maxResultCount: 20,
        });
        places = res.places || [];
      } else {
        const res = await Place.searchByText({
          textQuery: 'association sportive club sportif académie',
          fields,
          locationBias: { center, radius: radiusMeters },
          language: 'fr',
          maxResultCount: 20,
        });
        places = res.places || [];
      }

      const mapped: DiscoveredPlace[] = places
        .filter((p) => Boolean(p.location))
        .map((p) => {
          const loc: LatLngPoint = {
            lat: p.location!.lat(),
            lng: p.location!.lng(),
          };
          return {
            id: p.id,
            name: p.displayName || 'Établissement sportif',
            address: p.formattedAddress || 'Adresse non précisée',
            location: loc,
            distanceKm: calculateDistanceKm(center, loc),
            rating: typeof p.rating === 'number' ? p.rating : undefined,
            userRatingCount:
              typeof p.userRatingCount === 'number' ? p.userRatingCount : undefined,
            primaryType: p.primaryTypeDisplayName || undefined,
            googleMapsURI: p.googleMapsURI || undefined,
            businessStatus: p.businessStatus || undefined,
          };
        })
        .filter((item) => item.distanceKm <= radiusMeters / 1000 + 2)
        .sort((a, b) => a.distanceKm - b.distanceKm);

      setResults(mapped);
      if (mapped.length > 0) {
        setSelectedId(mapped[0].id);
      }
    } catch (err: unknown) {
      if (isMapsQuotaError(err)) {
        window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        setErrorMsg('Quota Google Maps atteint. Vérifiez les limites de votre projet.');
      } else {
        setErrorMsg('Impossible de charger les lieux à proximité. Vérifiez votre connexion ou les paramètres API.');
      }
      setResults([]);
    } finally {
      setSearching(false);
    }
  };

  const selectedPlace = results.find((r) => r.id === selectedId) || null;

  return (
    <div className="space-y-5 w-full min-w-0">
      {/* Header */}
      <div className="card-petrol rounded-[28px] p-5 sm:p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5 min-w-0">
            <p className="text-xs font-semibold text-apricot-400 inline-flex items-center gap-1.5">
              <Compass className="h-3.5 w-3.5" />
              <span>Administration · Places API (New) en direct</span>
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-white leading-tight [text-wrap:balance]">
              Découverte Carte par <span className="text-apricot-400">Distance</span>
            </h1>
            <p className="text-sm text-white/80 max-w-2xl">
              Explorez en temps réel les clubs, salles de sport, complexes, cours et associations sportives dans un rayon défini via l’API officielle Google Places (New). Conforme aux conditions d’utilisation (aucun export massif ni extraction non autorisée).
            </p>
          </div>
          <div className="rounded-2xl bg-white/10 px-4 py-3 text-center shrink-0">
            <p className="text-[11px] font-semibold text-white/75">Résultats trouvés</p>
            <p className="font-display text-2xl font-extrabold tabular-nums text-apricot-400">
              {results.length}
            </p>
          </div>
        </div>
      </div>

      {/* Search Controls */}
      <div className="card-porcelain rounded-[26px] p-4 sm:p-5 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
          <div className="md:col-span-5 min-w-0">
            <label className="field-label">Zone / ville de recherche</label>
            <PlaceSearchInput
              placeholder="Rechercher une ville, une wilaya ou un quartier…"
              darkMode={darkMode}
              onSelect={handlePlaceCenter}
              onError={(msg) => setErrorMsg(msg)}
            />
          </div>
          <div className="md:col-span-4 min-w-0">
            <label className="field-label">Mot-clé libre (optionnel)</label>
            <input
              type="text"
              value={customQuery}
              onChange={(e) => setCustomQuery(e.target.value)}
              placeholder="Ex. académie padel, boxe, piscine..."
              className="field-input"
            />
          </div>
          <div className="md:col-span-3 flex gap-2">
            <button
              type="button"
              onClick={handleUseGps}
              disabled={locating}
              title="Utiliser ma position GPS"
              aria-label="Utiliser ma position GPS"
              className="inline-flex h-[46px] w-[46px] shrink-0 items-center justify-center rounded-xl border border-petrol-200 bg-white text-petrol-900 hover:border-apricot-500 cursor-pointer dark:bg-petrol-900 dark:text-white dark:border-white/15"
            >
              <Crosshair className="h-4 w-4 text-apricot-600" />
            </button>
            <button
              type="button"
              onClick={() => void runLiveSearch()}
              disabled={searching}
              className="btn-amber flex-1 min-h-[46px] inline-flex items-center justify-center gap-2 rounded-full bg-apricot-500 px-4 text-xs sm:text-sm font-bold text-petrol-950 hover:bg-apricot-400 disabled:opacity-60 cursor-pointer whitespace-nowrap"
            >
              {searching ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Search className="h-4 w-4" />
              )}
              <span>{searching ? 'Recherche…' : 'Scanner la zone'}</span>
            </button>
          </div>
        </div>

        {/* Category Pills */}
        <div className="flex flex-wrap gap-2">
          {CATEGORY_OPTIONS.map((opt) => {
            const active = category === opt.id && !customQuery.trim();
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  setCustomQuery('');
                  setCategory(opt.id);
                }}
                className={`min-h-[38px] rounded-full px-4 text-xs font-bold cursor-pointer transition-colors ${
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

        {/* Radius Selector */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-bold text-petrol-700 dark:text-slate-300 mr-1">
              Rayon :
            </span>
            {RADIUS_OPTIONS.map((r) => {
              const active = radiusMeters === r;
              return (
                <button
                  key={r}
                  type="button"
                  onClick={() => setRadiusMeters(r)}
                  className={`min-h-[32px] rounded-full px-3 text-xs font-bold cursor-pointer ${
                    active
                      ? 'bg-apricot-500 text-petrol-950'
                      : 'border border-petrol-200 bg-white text-petrol-800 dark:bg-petrol-900 dark:border-white/15 dark:text-slate-200'
                  }`}
                >
                  {r >= 1000 ? `${r / 1000} km` : `${r} m`}
                </button>
              );
            })}
          </div>
          <p className="text-[11px] text-petrol-600 dark:text-slate-400 truncate max-w-full">
            Centre : {centerLabel} ({center.lat.toFixed(4)}, {center.lng.toFixed(4)})
          </p>
        </div>

        {errorMsg && (
          <div className="rounded-2xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs font-semibold text-rose-800 flex items-center gap-2 dark:bg-rose-950/40 dark:border-rose-500/30 dark:text-rose-200">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}
      </div>

      {/* Map + Live Results Split */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start min-w-0">
        <div className="xl:col-span-7 min-w-0">
          <div className="h-[400px] sm:h-[480px] lg:h-[540px] w-full overflow-hidden rounded-[26px] border border-petrol-900/10 dark:border-white/10">
            <GoogleMap
              mapId="DEMO_MAP_ID"
              internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
              defaultCenter={center}
              defaultZoom={12}
              gestureHandling="greedy"
              streetViewControl={false}
              onClick={(e) => {
                const ll = e.detail.latLng;
                if (!ll) return;
                const pt = {
                  lat: Number(ll.lat.toFixed(6)),
                  lng: Number(ll.lng.toFixed(6)),
                };
                setCenter(pt);
                setCenterLabel(`${pt.lat.toFixed(4)}, ${pt.lng.toFixed(4)}`);
              }}
            >
              <MapCenterSync center={center} selectedLocation={selectedPlace?.location || null} />
              <RadiusCircleOverlay center={center} radiusMeters={radiusMeters} />

              <AdvancedMarker position={center} title="Centre de recherche">
                <Pin background="#14404E" borderColor="#FFFFFF" glyphColor="#F5AA46" scale={1.1} />
              </AdvancedMarker>

              {results.map((place, idx) => {
                const isSelected = place.id === selectedId;
                return (
                  <AdvancedMarker
                    key={place.id}
                    position={place.location}
                    title={place.name}
                    zIndex={isSelected ? 40 : 10}
                    onClick={() => setSelectedId(place.id)}
                  >
                    <div
                      className={`h-8 w-8 rounded-full flex items-center justify-center text-xs font-extrabold shadow-md border-2 transition-transform ${
                        isSelected
                          ? 'scale-125 bg-apricot-500 text-petrol-950 border-white'
                          : 'bg-white text-petrol-900 border-petrol-800'
                      }`}
                    >
                      {idx + 1}
                    </div>
                  </AdvancedMarker>
                );
              })}

              {selectedPlace && (
                <InfoWindow
                  position={selectedPlace.location}
                  pixelOffset={[0, -34]}
                  onCloseClick={() => setSelectedId(null)}
                >
                  <div className="max-w-[230px] p-1 space-y-1 text-slate-900">
                    <p className="font-bold text-sm leading-tight">{selectedPlace.name}</p>
                    <p className="text-[11px] text-slate-600">
                      {formatDistance(selectedPlace.distanceKm)}
                      {selectedPlace.primaryType ? ` · ${selectedPlace.primaryType}` : ''}
                    </p>
                    <p className="text-[11px] text-slate-600 leading-snug">
                      {selectedPlace.address}
                    </p>
                    {typeof selectedPlace.rating === 'number' && (
                      <p className="text-[11px] font-semibold text-amber-700">
                        ★ {selectedPlace.rating.toFixed(1)} ({selectedPlace.userRatingCount || 0})
                      </p>
                    )}
                    {selectedPlace.googleMapsURI && (
                      <a
                        href={selectedPlace.googleMapsURI}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[11px] font-bold text-[#14404E] underline mt-0.5"
                      >
                        Voir sur Google Maps
                      </a>
                    )}
                  </div>
                </InfoWindow>
              )}
            </GoogleMap>
          </div>
        </div>

        {/* Results List */}
        <div className="xl:col-span-5 space-y-3 max-h-[540px] overflow-y-auto pr-1 min-w-0">
          {!hasSearched ? (
            <div className="card-porcelain rounded-[24px] p-8 text-center space-y-2">
              <Compass className="h-7 w-7 mx-auto text-apricot-600" />
              <p className="font-display text-base font-bold text-petrol-900 dark:text-white">
                Prêt à explorer la carte
              </p>
              <p className="text-xs text-petrol-600 dark:text-slate-300">
                Choisissez un centre (adresse, GPS ou clic sur la carte), un rayon et une catégorie, puis cliquez sur « Scanner la zone ».
              </p>
            </div>
          ) : results.length === 0 && !searching ? (
            <div className="card-porcelain rounded-[24px] p-8 text-center space-y-2">
              <MapPin className="h-6 w-6 mx-auto text-apricot-600" />
              <p className="font-display text-sm font-bold text-petrol-900 dark:text-white">
                Aucun établissement trouvé dans ce rayon
              </p>
              <p className="text-xs text-petrol-600 dark:text-slate-300">
                Essayez d’augmenter la distance ou de modifier le mot-clé.
              </p>
            </div>
          ) : (
            results.map((place, idx) => {
              const active = place.id === selectedId;
              return (
                <article
                  key={place.id}
                  onClick={() => setSelectedId(place.id)}
                  className={`card-porcelain rounded-[22px] p-4 space-y-2.5 cursor-pointer transition-all min-w-0 ${
                    active ? 'ring-2 ring-apricot-500' : 'hover:ring-1 hover:ring-petrol-300'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2.5 min-w-0">
                    <div className="flex items-start gap-2.5 min-w-0">
                      <span className="h-7 w-7 shrink-0 rounded-full bg-petrol-800 text-apricot-400 text-xs font-extrabold flex items-center justify-center">
                        {idx + 1}
                      </span>
                      <div className="min-w-0">
                        <h3 className="font-display text-sm font-bold text-petrol-900 dark:text-white leading-snug">
                          {place.name}
                        </h3>
                        {place.primaryType && (
                          <p className="text-[11px] font-semibold text-apricot-600 truncate">
                            {place.primaryType}
                          </p>
                        )}
                      </div>
                    </div>
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-petrol-50 px-2.5 py-1 text-[11px] font-bold text-petrol-800 whitespace-nowrap dark:bg-white/10 dark:text-apricot-300">
                      <Navigation className="h-3 w-3" />
                      {formatDistance(place.distanceKm)}
                    </span>
                  </div>

                  <p className="text-xs text-petrol-700/85 dark:text-slate-300 flex items-start gap-1.5">
                    <MapPin className="h-3.5 w-3.5 mt-0.5 shrink-0 text-petrol-500" />
                    <span>{place.address}</span>
                  </p>

                  {typeof place.rating === 'number' && (
                    <p className="inline-flex items-center gap-1 text-xs font-bold text-amber-700 dark:text-amber-300">
                      <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-500" />
                      <span>{place.rating.toFixed(1)}</span>
                      <span className="font-normal text-petrol-600 dark:text-slate-400">
                        ({place.userRatingCount || 0} avis)
                      </span>
                    </p>
                  )}

                  <div
                    className="flex flex-wrap items-center gap-2 pt-1"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {place.googleMapsURI && (
                      <a
                        href={place.googleMapsURI}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-petrol-200 bg-white px-3 text-xs font-bold text-petrol-900 hover:border-apricot-500 dark:bg-petrol-900 dark:text-white dark:border-white/15"
                      >
                        <span>Google Maps</span>
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                    {onPrefillAddClub && (
                      <button
                        type="button"
                        onClick={() =>
                          onPrefillAddClub({
                            lat: place.location.lat,
                            lng: place.location.lng,
                            googlePlaceId: place.id,
                          })
                        }
                        className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full bg-petrol-800 px-3 text-xs font-bold text-white hover:bg-petrol-700 cursor-pointer"
                      >
                        <Plus className="h-3.5 w-3.5 text-apricot-400" />
                        <span>Créer un club ici</span>
                      </button>
                    )}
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
