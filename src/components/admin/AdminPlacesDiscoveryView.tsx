import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Compass,
  Crosshair,
  ExternalLink,
  Loader2,
  MapPin,
  Plus,
  Search,
} from 'lucide-react';
import {
  DEFAULT_MAP_CENTER,
  formatDistance,
  type LatLngPoint,
} from '../../utils/geo';
import { PlaceSearchInput, type SelectedPlaceResult } from '../shared/PlaceSearchInput';
import { searchOsmSportsPlaces, type OsmSportsCategory, type OsmSportsPlace } from '../../utils/osmSportsDiscovery';

const CATEGORY_OPTIONS: { id: OsmSportsCategory; label: string; desc: string }[] = [
  { id: 'gyms_clubs', label: 'Clubs & Salles de sport', desc: 'fitness, gyms, clubs' },
  { id: 'complexes', label: 'Complexes & Piscines', desc: 'terrains, piscines, stades' },
  { id: 'courses', label: 'Cours, Yoga & Boxe', desc: 'studios, coaching, arts martiaux' },
  { id: 'associations', label: 'Associations sportives', desc: 'associations & académies' },
];
const RADIUS_OPTIONS = [1000, 3000, 5000, 10000, 25000, 50000];

interface AdminPlacesDiscoveryViewProps {
  darkMode?: boolean;
  onPrefillAddClub?: (payload: { lat: number; lng: number; googlePlaceId?: string }) => void;
}

/** Nearby sports facility discovery using OpenStreetMap data via Overpass API. */
export function AdminPlacesDiscoveryView({ darkMode = false, onPrefillAddClub }: AdminPlacesDiscoveryViewProps) {
  const [center, setCenter] = useState<LatLngPoint>(DEFAULT_MAP_CENTER);
  const [centerLabel, setCenterLabel] = useState('Alger Centre (point de référence)');
  const [radiusMeters, setRadiusMeters] = useState(5000);
  const [category, setCategory] = useState<OsmSportsCategory>('gyms_clubs');
  const [customQuery, setCustomQuery] = useState('');
  const [locating, setLocating] = useState(false);
  const [results, setResults] = useState<OsmSportsPlace[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [searching, setSearching] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [hasSearched, setHasSearched] = useState(false);
  const autoLocateCanceledRef = useRef(false);

  const selectedPlace = useMemo(() => results.find((item) => item.id === selectedId) || results[0] || null, [results, selectedId]);

  useEffect(() => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) return;
    let active = true;
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        if (!active || autoLocateCanceledRef.current) return;
        setLocating(false);
        setCenter({
          lat: Number(pos.coords.latitude.toFixed(6)),
          lng: Number(pos.coords.longitude.toFixed(6)),
        });
        setCenterLabel('Votre position GPS');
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
      setErrorMsg('Géolocalisation indisponible sur cet appareil.');
      return;
    }
    autoLocateCanceledRef.current = false;
    setLocating(true);
    setErrorMsg('');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        setCenter({ lat: Number(pos.coords.latitude.toFixed(6)), lng: Number(pos.coords.longitude.toFixed(6)) });
        setCenterLabel('Votre position GPS');
      },
      () => {
        setLocating(false);
        setErrorMsg('Accès GPS refusé. Recherchez une ville ou choisissez un autre centre.');
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const handlePlaceCenter = (res: SelectedPlaceResult) => {
    autoLocateCanceledRef.current = true;
    setCenter(res.location);
    setCenterLabel(res.formattedAddress || res.displayName || 'Zone sélectionnée');
  };

  const runSearch = async () => {
    setSearching(true);
    setErrorMsg('');
    setHasSearched(true);
    setSelectedId(null);
    try {
      const found = await searchOsmSportsPlaces(center, radiusMeters, category, customQuery);
      setResults(found);
      setSelectedId(found[0]?.id || null);
      if (!found.length) setErrorMsg('Aucun établissement correspondant dans ce rayon. Essayez un rayon plus large ou un autre mot-clé.');
    } catch {
      setErrorMsg('Le service OpenStreetMap est momentanément indisponible. Les recherches déjà mises en cache restent utilisables.');
      setResults([]);
    } finally {
      setSearching(false);
    }
  };

  const mapPoint = selectedPlace?.location || center;
  const delta = Math.max(0.025, radiusMeters / 100000);
  const bbox = [mapPoint.lng - delta, mapPoint.lat - delta, mapPoint.lng + delta, mapPoint.lat + delta].join('%2C');
  const mapUrl = `https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${mapPoint.lat}%2C${mapPoint.lng}`;
  const openMapUrl = `https://www.openstreetmap.org/?mlat=${mapPoint.lat}&mlon=${mapPoint.lng}#map=14/${mapPoint.lat}/${mapPoint.lng}`;

  return (
    <div className="space-y-5 w-full min-w-0">
      <div className="card-petrol rounded-[28px] p-5 sm:p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5 min-w-0">
            <p className="text-xs font-semibold text-apricot-400 inline-flex items-center gap-1.5">
              <Compass className="h-3.5 w-3.5" />
              <span>Administration · OpenStreetMap / Overpass</span>
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-white leading-tight">Découverte Carte par <span className="text-apricot-400">Distance</span></h1>
            <p className="text-sm text-white/80 max-w-2xl">Repérez les salles, clubs, complexes, piscines et associations enregistrés dans OpenStreetMap. Les résultats sont mis en cache localement pour limiter les requêtes publiques.</p>
          </div>
          <div className="rounded-2xl bg-white/10 px-4 py-3 text-center shrink-0">
            <p className="text-[11px] font-semibold text-white/75">Résultats trouvés</p>
            <p className="font-display text-2xl font-extrabold tabular-nums text-apricot-400">{results.length}</p>
          </div>
        </div>
      </div>

      <div className="card-porcelain rounded-[26px] p-4 sm:p-5 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
          <div className="md:col-span-5 min-w-0">
            <label className="field-label">Zone / ville de recherche</label>
            <PlaceSearchInput placeholder="Rechercher une ville, une wilaya ou un quartier…" darkMode={darkMode} onSelect={handlePlaceCenter} onError={setErrorMsg} />
          </div>
          <div className="md:col-span-4 min-w-0">
            <label className="field-label">Mot-clé libre (optionnel)</label>
            <input type="text" value={customQuery} onChange={(e) => setCustomQuery(e.target.value)} placeholder="Ex. académie padel, boxe, piscine..." className="field-input" />
          </div>
          <div className="md:col-span-3 flex gap-2">
            <button type="button" onClick={handleUseGps} disabled={locating} title="Utiliser ma position GPS" aria-label="Utiliser ma position GPS" className="inline-flex h-[46px] w-[46px] shrink-0 items-center justify-center rounded-xl border border-petrol-200 bg-white text-petrol-900 hover:border-apricot-500 cursor-pointer dark:bg-petrol-900 dark:text-white dark:border-white/15">
              <Crosshair className="h-4 w-4 text-apricot-600" />
            </button>
            <button type="button" onClick={() => void runSearch()} disabled={searching} className="btn-amber flex-1 min-h-[46px] inline-flex items-center justify-center gap-2 rounded-full bg-apricot-500 px-4 text-xs sm:text-sm font-bold text-petrol-950 hover:bg-apricot-400 disabled:opacity-60 cursor-pointer whitespace-nowrap">
              {searching ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
              <span>{searching ? 'Recherche…' : 'Scanner la zone'}</span>
            </button>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {CATEGORY_OPTIONS.map((opt) => {
            const active = category === opt.id && !customQuery.trim();
            return <button key={opt.id} type="button" onClick={() => { setCustomQuery(''); setCategory(opt.id); }} className={`min-h-[38px] rounded-full px-4 text-xs font-bold cursor-pointer transition-colors ${active ? 'bg-petrol-800 text-white' : 'bg-petrol-50 text-petrol-800 hover:bg-petrol-100 dark:bg-white/10 dark:text-slate-200'}`}>{opt.label}</button>;
          })}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-bold text-petrol-700 dark:text-slate-300 mr-1">Rayon :</span>
            {RADIUS_OPTIONS.map((r) => <button key={r} type="button" onClick={() => setRadiusMeters(r)} className={`min-h-[32px] rounded-full px-3 text-xs font-bold cursor-pointer ${radiusMeters === r ? 'bg-apricot-500 text-petrol-950' : 'border border-petrol-200 bg-white text-petrol-800 dark:bg-petrol-900 dark:border-white/15 dark:text-slate-200'}`}>{r >= 1000 ? `${r / 1000} km` : `${r} m`}</button>)}
          </div>
          <p className="text-[11px] text-petrol-600 dark:text-slate-400 truncate max-w-full">Centre : {centerLabel} ({center.lat.toFixed(4)}, {center.lng.toFixed(4)})</p>
        </div>

        {errorMsg && <div className="rounded-2xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs font-semibold text-rose-800 flex items-center gap-2 dark:bg-rose-950/40 dark:border-rose-500/30 dark:text-rose-200"><AlertCircle className="h-4 w-4 shrink-0" /><span>{errorMsg}</span></div>}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start min-w-0">
        <div className="xl:col-span-7 min-w-0 space-y-2">
          <div className="h-[400px] sm:h-[480px] lg:h-[540px] w-full overflow-hidden rounded-[26px] border border-petrol-900/10 dark:border-white/10">
            <iframe title="Carte OpenStreetMap — découverte sportive" src={mapUrl} className="h-full w-full border-0" loading="lazy" referrerPolicy="strict-origin-when-cross-origin" />
          </div>
          <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500">
            <span>© OpenStreetMap contributors · Données communautaires</span>
            <a href={openMapUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-bold underline"><span>Ouvrir OSM</span><ExternalLink className="h-3 w-3" /></a>
          </div>
        </div>

        <div className="xl:col-span-5 space-y-3 xl:max-h-[560px] xl:overflow-y-auto xl:pr-1 min-w-0">
          {!hasSearched ? (
            <div className="card-porcelain rounded-[24px] p-8 text-center space-y-2"><MapPin className="h-6 w-6 mx-auto text-apricot-600" /><p className="font-display text-sm font-bold text-petrol-900 dark:text-white">Prêt à explorer</p><p className="text-xs text-slate-500">Choisissez une zone, un rayon et une catégorie puis lancez la recherche.</p></div>
          ) : results.length === 0 ? (
            <div className="card-porcelain rounded-[24px] p-8 text-center space-y-2"><MapPin className="h-6 w-6 mx-auto text-apricot-600" /><p className="font-display text-sm font-bold text-petrol-900 dark:text-white">Aucun résultat</p><p className="text-xs text-slate-500">Les données dépendent de la couverture OpenStreetMap dans la zone.</p></div>
          ) : results.map((place, index) => (
            <article key={place.id} onClick={() => setSelectedId(place.id)} className={`card-porcelain rounded-[20px] p-4 space-y-2 cursor-pointer transition-all ${selectedPlace?.id === place.id ? 'ring-2 ring-apricot-500' : 'hover:ring-1 hover:ring-petrol-300'}`}>
              <div className="flex items-start justify-between gap-2"><div className="min-w-0"><p className="font-bold text-sm text-petrol-900 dark:text-white">{index + 1}. {place.name}</p><p className="text-[11px] text-slate-500 mt-1">{place.address}</p></div><span className="shrink-0 rounded-full bg-petrol-50 px-2 py-1 text-[10px] font-bold text-petrol-800 dark:bg-white/10 dark:text-slate-200">{formatDistance(place.distanceKm)}</span></div>
              <p className="text-[10px] text-slate-500">{place.primaryType || 'Équipement sportif'}</p>
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={(e) => { e.stopPropagation(); setSelectedId(place.id); onPrefillAddClub?.({ lat: place.location.lat, lng: place.location.lng }); }} className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full bg-petrol-800 px-3.5 text-[11px] font-bold text-white cursor-pointer"><Plus className="h-3.5 w-3.5" />Ajouter comme club</button>
                <a href={`https://www.openstreetmap.org/?mlat=${place.location.lat}&mlon=${place.location.lng}#map=17/${place.location.lat}/${place.location.lng}`} target="_blank" rel="noopener noreferrer" onClick={(e) => e.stopPropagation()} className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-petrol-200 px-3 text-[11px] font-bold text-petrol-800 dark:border-white/15 dark:text-slate-200"><ExternalLink className="h-3.5 w-3.5" />Voir OSM</a>
              </div>
            </article>
          ))}
        </div>
      </div>
      <p className="text-[10px] text-slate-500">Les résultats proviennent des données contributives OpenStreetMap. La couverture et l’exactitude peuvent varier. Les requêtes Overpass sont mises en cache 7 jours et limitées pour préserver le service public ; aucun scraping massif n’est effectué.</p>
    </div>
  );
}
