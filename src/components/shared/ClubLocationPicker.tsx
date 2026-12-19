import React, { useEffect, useState } from 'react';
import {
  AdvancedMarker,
  Map as GoogleMap,
  Pin,
  useMap,
} from '@vis.gl/react-google-maps';
import { Crosshair, ExternalLink, MapPin, SlidersHorizontal } from 'lucide-react';
import { CITY_PRESETS, DEFAULT_MAP_CENTER, type LatLngPoint } from '../../utils/geo';
import { PlaceSearchInput, type SelectedPlaceResult } from './PlaceSearchInput';

interface ClubLocationPickerProps {
  value: LatLngPoint;
  onChange: (point: LatLngPoint, meta?: { address?: string; placeId?: string }) => void;
  heightClass?: string;
  darkMode?: boolean;
}

function MapPanController({ target }: { target: LatLngPoint }) {
  const map = useMap();
  React.useEffect(() => {
    if (!map) return;
    map.panTo(target);
  }, [map, target.lat, target.lng]);
  return null;
}

/**
 * Interactive Google Map pin picker used when registering or updating a club location.
 * Supports clicking directly on the map, Places API (New) address search, device GPS,
 * Wilaya quick presets, and manual latitude/longitude entry.
 */
export function ClubLocationPicker({
  value,
  onChange,
  heightClass = 'h-[260px] sm:h-[300px]',
  darkMode = false,
}: ClubLocationPickerProps) {
  const [statusMsg, setStatusMsg] = useState<string>('');
  const [locating, setLocating] = useState(false);
  const [showManual, setShowManual] = useState(false);

  const safePoint =
    typeof value?.lat === 'number' && typeof value?.lng === 'number'
      ? value
      : DEFAULT_MAP_CENTER;

  const [latDraft, setLatDraft] = useState(String(safePoint.lat));
  const [lngDraft, setLngDraft] = useState(String(safePoint.lng));

  useEffect(() => {
    setLatDraft(safePoint.lat.toFixed(6));
    setLngDraft(safePoint.lng.toFixed(6));
  }, [safePoint.lat, safePoint.lng]);

  const handlePlaceSelect = (res: SelectedPlaceResult) => {
    setStatusMsg(res.formattedAddress || 'Lieu sélectionné sur la carte.');
    onChange(res.location, {
      address: res.formattedAddress,
      placeId: res.placeId,
    });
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
        setStatusMsg('Position GPS enregistrée sur la carte.');
        onChange(pt);
      },
      () => {
        setLocating(false);
        setStatusMsg('Accès GPS refusé. Choisissez une ville ou cliquez sur la carte.');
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
    const pt = {
      lat: Number(parsedLat.toFixed(6)),
      lng: Number(parsedLng.toFixed(6)),
    };
    setStatusMsg('Coordonnées manuelles appliquées sur la carte.');
    onChange(pt);
  };

  const externalMapsUrl = `https://www.google.com/maps/search/?api=1&query=${safePoint.lat},${safePoint.lng}`;

  return (
    <div className="space-y-3 min-w-0">
      <div className="flex flex-col sm:flex-row sm:items-center gap-2">
        <div className="flex-1 min-w-0">
          <PlaceSearchInput
            placeholder="Rechercher l’adresse ou le quartier du club…"
            darkMode={darkMode}
            onSelect={handlePlaceSelect}
            onError={(msg) => setStatusMsg(msg)}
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

      {/* Quick City / Wilaya preset & manual coords toggle */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <select
            aria-label="Choisir une ville / wilaya rapide"
            defaultValue=""
            onChange={(e) => {
              const found = CITY_PRESETS.find((c) => c.label === e.target.value);
              if (found) {
                setStatusMsg(`Centré sur ${found.label} (${found.wilaya}). Affinez le repère si besoin.`);
                onChange(found.point);
              }
            }}
            className="field-select min-h-[38px] py-1.5 text-xs max-w-[230px]"
          >
            <option value="" disabled>
              Aller à une ville / wilaya…
            </option>
            {CITY_PRESETS.map((c) => (
              <option key={c.label} value={c.label}>
                {c.label} ({c.wilaya})
              </option>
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
            <label htmlFor="picker-lat" className="text-[11px] font-semibold text-petrol-700 dark:text-slate-300">
              Latitude
            </label>
            <input
              id="picker-lat"
              type="text"
              inputMode="decimal"
              value={latDraft}
              onChange={(e) => setLatDraft(e.target.value)}
              className="field-input mt-0.5 min-h-[38px] font-mono text-xs"
            />
          </div>
          <div className="sm:col-span-4 min-w-0">
            <label htmlFor="picker-lng" className="text-[11px] font-semibold text-petrol-700 dark:text-slate-300">
              Longitude
            </label>
            <input
              id="picker-lng"
              type="text"
              inputMode="decimal"
              value={lngDraft}
              onChange={(e) => setLngDraft(e.target.value)}
              className="field-input mt-0.5 min-h-[38px] font-mono text-xs"
            />
          </div>
          <div className="sm:col-span-4">
            <button
              type="button"
              onClick={handleApplyManual}
              className="w-full min-h-[38px] rounded-xl bg-petrol-800 px-3 text-xs font-bold text-white hover:bg-petrol-700 cursor-pointer"
            >
              Appliquer
            </button>
          </div>
        </div>
      )}

      <div className={`relative w-full ${heightClass} overflow-hidden rounded-2xl border border-petrol-200 dark:border-white/15`}>
        <GoogleMap
          mapId="DEMO_MAP_ID"
          internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
          defaultCenter={safePoint}
          defaultZoom={13}
          gestureHandling="greedy"
          streetViewControl={false}
          mapTypeControl={false}
          onClick={(e) => {
            const ll = e.detail.latLng;
            if (!ll) return;
            const pt = {
              lat: Number(ll.lat.toFixed(6)),
              lng: Number(ll.lng.toFixed(6)),
            };
            setStatusMsg('Repère placé ! Vous pouvez ajuster en cliquant ailleurs.');
            onChange(pt);
          }}
        >
          <MapPanController target={safePoint} />
          <AdvancedMarker position={safePoint} title="Position du club">
            <Pin background="#14404E" borderColor="#F5AA46" glyphColor="#F5AA46" scale={1.15} />
          </AdvancedMarker>
        </GoogleMap>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-petrol-700 dark:text-slate-300">
        <div className="flex flex-wrap items-center gap-3 min-w-0">
          <span className="inline-flex items-center gap-1.5 font-mono font-semibold">
            <MapPin className="h-3.5 w-3.5 text-apricot-600 shrink-0" />
            {safePoint.lat.toFixed(5)}, {safePoint.lng.toFixed(5)}
          </span>
          <a
            href={externalMapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 font-semibold text-petrol-800 hover:text-apricot-600 underline dark:text-apricot-300 whitespace-nowrap"
          >
            <span>Vérifier sur Maps</span>
            <ExternalLink className="h-3 w-3" />
          </a>
        </div>
        <span className="text-petrol-600 dark:text-slate-400 truncate max-w-full">
          {statusMsg || 'Cliquez sur la carte ou recherchez une adresse pour localiser le club.'}
        </span>
      </div>
    </div>
  );
}
