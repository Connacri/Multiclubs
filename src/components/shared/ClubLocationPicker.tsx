import React, { useEffect, useRef, useState } from 'react';
import { Crosshair, ExternalLink, MapPin, SlidersHorizontal } from 'lucide-react';
import { CITY_PRESETS, DEFAULT_MAP_CENTER, type LatLngPoint } from '../../utils/geo';
import { PlaceSearchInput, type SelectedPlaceResult } from './PlaceSearchInput';

interface ClubLocationPickerProps {
  value: LatLngPoint;
  onChange: (point: LatLngPoint, meta?: { address?: string; placeId?: string }) => void;
  heightClass?: string;
  darkMode?: boolean;
}

/** OpenStreetMap location picker; coordinates remain the canonical club location. */
export function ClubLocationPicker({
  value,
  onChange,
  heightClass = 'h-[260px] sm:h-[300px]',
  darkMode = false,
}: ClubLocationPickerProps) {
  const [statusMsg, setStatusMsg] = useState('');
  const [locating, setLocating] = useState(false);
  const [showManual, setShowManual] = useState(false);

  const safePoint =
    typeof value?.lat === 'number' && typeof value?.lng === 'number'
      ? value
      : DEFAULT_MAP_CENTER;

  const [latDraft, setLatDraft] = useState(String(safePoint.lat));
  const [lngDraft, setLngDraft] = useState(String(safePoint.lng));
  const autoLocateCanceledRef = useRef(false);
  const initialIsDefaultRef = useRef(
    Math.abs(safePoint.lat - DEFAULT_MAP_CENTER.lat) < 0.0001 &&
      Math.abs(safePoint.lng - DEFAULT_MAP_CENTER.lng) < 0.0001
  );

  useEffect(() => {
    setLatDraft(safePoint.lat.toFixed(6));
    setLngDraft(safePoint.lng.toFixed(6));
  }, [safePoint.lat, safePoint.lng]);

  useEffect(() => {
    if (!initialIsDefaultRef.current || typeof navigator === 'undefined' || !navigator.geolocation) {
      return;
    }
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
        setStatusMsg('Centré sur votre position GPS.');
        onChange(pt);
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

  const handlePlaceSelect = (res: SelectedPlaceResult) => {
    autoLocateCanceledRef.current = true;
    setStatusMsg(res.formattedAddress || 'Lieu sélectionné.');
    onChange(res.location, { address: res.formattedAddress });
  };

  const handleUseGps = () => {
    if (!navigator.geolocation) {
      setStatusMsg('La géolocalisation n’est pas disponible sur cet appareil.');
      return;
    }
    setLocating(true);
    setStatusMsg('Recherche de votre position GPS…');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        const pt = {
          lat: Number(pos.coords.latitude.toFixed(6)),
          lng: Number(pos.coords.longitude.toFixed(6)),
        };
        setStatusMsg('Position GPS enregistrée.');
        onChange(pt);
      },
      () => {
        setLocating(false);
        setStatusMsg('Accès GPS refusé. Recherchez une adresse ou saisissez les coordonnées.');
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const handleApplyManual = () => {
    const parsedLat = Number(latDraft.replace(',', '.'));
    const parsedLng = Number(lngDraft.replace(',', '.'));
    if (
      !Number.isFinite(parsedLat) ||
      !Number.isFinite(parsedLng) ||
      parsedLat < -90 ||
      parsedLat > 90 ||
      parsedLng < -180 ||
      parsedLng > 180
    ) {
      setStatusMsg('Coordonnées invalides (lat : -90 à 90, lng : -180 à 180).');
      return;
    }
    const pt = { lat: Number(parsedLat.toFixed(6)), lng: Number(parsedLng.toFixed(6)) };
    autoLocateCanceledRef.current = true;
    setStatusMsg('Coordonnées manuelles appliquées.');
    onChange(pt);
  };

  const delta = 0.018;
  const bbox = [
    safePoint.lng - delta,
    safePoint.lat - delta,
    safePoint.lng + delta,
    safePoint.lat + delta,
  ].join('%2C');
  const osmEmbedUrl = `https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${safePoint.lat}%2C${safePoint.lng}`;
  const osmOpenUrl = `https://www.openstreetmap.org/?mlat=${safePoint.lat}&mlon=${safePoint.lng}#map=16/${safePoint.lat}/${safePoint.lng}`;

  return (
    <div className="space-y-3 min-w-0">
      <div className="flex flex-col sm:flex-row sm:items-center gap-2">
        <div className="flex-1 min-w-0">
          <PlaceSearchInput
            placeholder="Rechercher l’adresse ou le quartier du club…"
            darkMode={darkMode}
            onSelect={handlePlaceSelect}
            onError={setStatusMsg}
          />
        </div>
        <button
          type="button"
          onClick={handleUseGps}
          disabled={locating}
          className="inline-flex min-h-[42px] shrink-0 items-center justify-center gap-1.5 rounded-xl bg-petrol-800 px-3.5 text-xs font-bold text-white hover:bg-petrol-700 disabled:opacity-60 cursor-pointer whitespace-nowrap"
        >
          <Crosshair className="h-4 w-4 text-apricot-400" />
          <span>{locating ? 'GPS…' : 'Ma position GPS'}</span>
        </button>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <select
            aria-label="Choisir une ville / wilaya rapide"
            defaultValue=""
            onChange={(e) => {
              const found = CITY_PRESETS.find((c) => c.label === e.target.value);
              if (found) {
                autoLocateCanceledRef.current = true;
                setStatusMsg(`Centré sur ${found.label} (${found.wilaya}).`);
                onChange(found.point);
              }
            }}
            className="field-select min-h-[38px] py-1.5 text-xs max-w-[230px]"
          >
            <option value="" disabled>Aller à une ville / wilaya…</option>
            {CITY_PRESETS.map((c) => (
              <option key={c.label} value={c.label}>{c.label} ({c.wilaya})</option>
            ))}
          </select>
        </div>
        <button
          type="button"
          onClick={() => setShowManual((v) => !v)}
          className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-petrol-200 bg-white px-3 text-[11px] font-bold text-petrol-800 hover:bg-petrol-50 cursor-pointer dark:border-white/15 dark:bg-white/5 dark:text-slate-200 whitespace-nowrap"
        >
          <SlidersHorizontal className="h-3.5 w-3.5 text-apricot-600" />
          <span>{showManual ? 'Masquer lat/lng' : 'Saisie manuelle'}</span>
        </button>
      </div>

      {showManual && (
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 rounded-xl border border-petrol-200/80 bg-white p-3 dark:border-white/10 dark:bg-petrol-900/50 items-end">
          <div className="sm:col-span-4 min-w-0">
            <label htmlFor="picker-lat" className="text-[11px] font-semibold text-petrol-700 dark:text-slate-300">Latitude</label>
            <input id="picker-lat" type="text" inputMode="decimal" value={latDraft} onChange={(e) => setLatDraft(e.target.value)} className="field-input mt-0.5 min-h-[38px] font-mono text-xs" />
          </div>
          <div className="sm:col-span-4 min-w-0">
            <label htmlFor="picker-lng" className="text-[11px] font-semibold text-petrol-700 dark:text-slate-300">Longitude</label>
            <input id="picker-lng" type="text" inputMode="decimal" value={lngDraft} onChange={(e) => setLngDraft(e.target.value)} className="field-input mt-0.5 min-h-[38px] font-mono text-xs" />
          </div>
          <div className="sm:col-span-4">
            <button type="button" onClick={handleApplyManual} className="w-full min-h-[38px] rounded-xl bg-petrol-800 px-3 text-xs font-bold text-white hover:bg-petrol-700 cursor-pointer">Appliquer</button>
          </div>
        </div>
      )}

      <div className={`relative w-full ${heightClass} overflow-hidden rounded-2xl border border-petrol-200 dark:border-white/15`}>
        <iframe
          title="Carte OpenStreetMap — position du club"
          src={osmEmbedUrl}
          className="h-full w-full border-0"
          loading="lazy"
          referrerPolicy="strict-origin-when-cross-origin"
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-petrol-700 dark:text-slate-300">
        <div className="flex flex-wrap items-center gap-3 min-w-0">
          <span className="inline-flex items-center gap-1.5 font-mono font-semibold">
            <MapPin className="h-3.5 w-3.5 text-apricot-600 shrink-0" />
            {safePoint.lat.toFixed(5)}, {safePoint.lng.toFixed(5)}
          </span>
          <a href={osmOpenUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-semibold text-petrol-800 hover:text-apricot-600 underline dark:text-apricot-300 whitespace-nowrap">
            <span>Ouvrir sur OpenStreetMap</span>
            <ExternalLink className="h-3 w-3" />
          </a>
        </div>
        <span className="text-petrol-600 dark:text-slate-400 truncate max-w-full">
          {statusMsg || 'Recherchez une adresse, utilisez le GPS ou saisissez les coordonnées.'}
        </span>
      </div>
      <p className="text-[10px] text-slate-500">Carte © OpenStreetMap contributors. Les tuiles sont fournies par le service communautaire OpenStreetMap.</p>
    </div>
  );
}
