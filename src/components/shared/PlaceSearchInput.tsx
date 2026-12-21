import React, { useEffect, useRef, useState } from 'react';
import { Loader2, MapPin, Search, X } from 'lucide-react';
import { searchOsmPlaces, type OsmPlaceResult } from '../../utils/osmGeocoding';
import type { LatLngPoint } from '../../utils/geo';

export interface SelectedPlaceResult {
  location: LatLngPoint;
  displayName?: string;
  formattedAddress?: string;
  placeId?: string;
}

interface PlaceSearchInputProps {
  onSelect: (result: SelectedPlaceResult) => void;
  placeholder?: string;
  darkMode?: boolean;
  className?: string;
  onError?: (message: string) => void;
}

/**
 * OpenStreetMap/Nominatim address search.
 * Uses a persistent local cache, a 500ms typing debounce and a shared
 * one-request-per-second throttle to respect the public geocoder policy.
 */
export function PlaceSearchInput({
  onSelect,
  placeholder = 'Rechercher une adresse, un quartier ou une ville…',
  darkMode = false,
  className = '',
  onError,
}: PlaceSearchInputProps) {
  const [value, setValue] = useState('');
  const [results, setResults] = useState<OsmPlaceResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const [error, setError] = useState('');
  const requestId = useRef(0);
  const onErrorRef = useRef(onError);
  useEffect(() => { onErrorRef.current = onError; }, [onError]);

  useEffect(() => {
    const query = value.trim();
    if (query.length < 3) {
      setResults([]);
      setLoading(false);
      setError('');
      return;
    }
    const currentRequest = ++requestId.current;
    const timer = window.setTimeout(() => {
      setLoading(true);
      setError('');
      searchOsmPlaces(query)
        .then((items) => {
          if (requestId.current !== currentRequest) return;
          setResults(items);
          setOpen(true);
        })
        .catch(() => {
          if (requestId.current !== currentRequest) return;
          const message = 'Recherche OSM indisponible. Vérifiez la connexion ou réessayez plus tard.';
          setError(message);
          setResults([]);
          onErrorRef.current?.(message);
        })
        .finally(() => {
          if (requestId.current === currentRequest) setLoading(false);
        });
    }, 500);
    return () => window.clearTimeout(timer);
  }, [value]);

  const selectPlace = (place: OsmPlaceResult) => {
    requestId.current += 1;
    setValue(place.displayName);
    setResults([]);
    setOpen(false);
    setError('');
    onSelect({
      location: place.location,
      displayName: place.displayName,
      formattedAddress: place.formattedAddress,
    });
  };

  return (
    <div className={`relative w-full ${className}`}>
      <div className={`flex min-h-[42px] items-center gap-2 rounded-xl border px-3 ${darkMode ? 'border-white/15 bg-petrol-900 text-white' : 'border-petrol-200 bg-white text-petrol-900'}`}>
        {loading ? <Loader2 className="h-4 w-4 shrink-0 animate-spin text-apricot-600" /> : <Search className="h-4 w-4 shrink-0 text-apricot-600" />}
        <input
          type="search"
          value={value}
          onChange={(event) => { setValue(event.target.value); setOpen(true); }}
          onFocus={() => results.length > 0 && setOpen(true)}
          onBlur={() => window.setTimeout(() => setOpen(false), 160)}
          placeholder={placeholder}
          aria-label={placeholder}
          aria-autocomplete="list"
          aria-expanded={open && results.length > 0}
          className="min-w-0 flex-1 bg-transparent py-2 text-sm outline-none placeholder:text-slate-400"
        />
        {value && (
          <button type="button" onMouseDown={(event) => event.preventDefault()} onClick={() => { setValue(''); setResults([]); setError(''); }} aria-label="Effacer la recherche" className="rounded-lg p-1 text-slate-500 hover:bg-slate-100 dark:hover:bg-white/10">
            <X className="h-4 w-4" />
          </button>
        )}
      </div>
      {open && results.length > 0 && (
        <div role="listbox" className="absolute z-[1000] mt-1 max-h-64 w-full overflow-y-auto rounded-xl border border-petrol-200 bg-white p-1 shadow-xl dark:border-white/15 dark:bg-petrol-900">
          {results.map((place) => (
            <button
              key={place.id}
              type="button"
              role="option"
              aria-selected="false"
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => selectPlace(place)}
              className="flex w-full items-start gap-2 rounded-lg px-3 py-2.5 text-left text-xs text-petrol-900 hover:bg-petrol-50 dark:text-slate-100 dark:hover:bg-white/10"
            >
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-apricot-600" />
              <span className="min-w-0">
                <span className="block font-bold">{place.displayName}</span>
                <span className="mt-0.5 block text-slate-500 dark:text-slate-400">{place.formattedAddress}</span>
              </span>
            </button>
          ))}
          <p className="px-3 py-2 text-[10px] text-slate-500">Résultats © OpenStreetMap contributors · Nominatim</p>
        </div>
      )}
      {error && <p role="status" className="mt-1 text-[11px] text-rose-600">{error}</p>}
      {!error && value.trim().length > 0 && value.trim().length < 3 && <p className="mt-1 text-[10px] text-slate-500">Saisissez au moins 3 caractères.</p>}
    </div>
  );
}
