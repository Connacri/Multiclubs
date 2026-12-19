import React, { useState } from 'react';
import {
  AdvancedMarker,
  Map as GoogleMap,
  Pin,
  useMap,
} from '@vis.gl/react-google-maps';
import { Crosshair, MapPin } from 'lucide-react';
import { DEFAULT_MAP_CENTER, type LatLngPoint } from '../../utils/geo';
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
 * Supports clicking directly on the map, Places API (New) address search, and device GPS.
 */
export function ClubLocationPicker({
  value,
  onChange,
  heightClass = 'h-[260px]',
  darkMode = false,
}: ClubLocationPickerProps) {
  const [statusMsg, setStatusMsg] = useState<string>('');
  const [locating, setLocating] = useState(false);

  const safePoint =
    typeof value?.lat === 'number' && typeof value?.lng === 'number'
      ? value
      : DEFAULT_MAP_CENTER;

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
        setStatusMsg('Accès GPS refusé. Cliquez directement sur la carte pour placer le club.');
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  return (
    <div className="space-y-3">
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
        <span className="inline-flex items-center gap-1.5 font-mono font-semibold">
          <MapPin className="h-3.5 w-3.5 text-apricot-600 shrink-0" />
          {safePoint.lat.toFixed(5)}, {safePoint.lng.toFixed(5)}
        </span>
        <span className="text-petrol-600 dark:text-slate-400 truncate max-w-full">
          {statusMsg || 'Cliquez sur la carte ou recherchez une adresse pour localiser le club.'}
        </span>
      </div>
    </div>
  );
}
