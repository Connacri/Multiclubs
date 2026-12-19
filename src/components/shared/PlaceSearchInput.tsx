import React, { useEffect, useRef } from 'react';
import { useMapsLibrary } from '@vis.gl/react-google-maps';
import { isMapsQuotaError, type LatLngPoint } from '../../utils/geo';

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
 * Imperatively mounted Places API (New) PlaceAutocompleteElement wrapper
 * to avoid React JSX attribute stringification issues with Web Components.
 */
export function PlaceSearchInput({
  onSelect,
  placeholder = 'Rechercher une adresse, un quartier ou une ville…',
  darkMode = false,
  className = '',
  onError,
}: PlaceSearchInputProps) {
  const placesLibrary = useMapsLibrary('places');
  const containerRef = useRef<HTMLDivElement>(null);
  const elementRef = useRef<google.maps.places.PlaceAutocompleteElement | null>(null);
  const onSelectRef = useRef(onSelect);
  const onErrorRef = useRef(onError);

  useEffect(() => {
    onSelectRef.current = onSelect;
    onErrorRef.current = onError;
  });

  // Sync placeholder and theme color-scheme without remounting the Web Component
  useEffect(() => {
    const el = elementRef.current;
    if (!el) return;
    el.setAttribute('placeholder', placeholder);
    el.style.colorScheme = darkMode ? 'dark' : 'light';
  }, [placeholder, darkMode]);

  useEffect(() => {
    const container = containerRef.current;
    if (!placesLibrary || !container) return;

    const autocomplete = new placesLibrary.PlaceAutocompleteElement();
    autocomplete.style.width = '100%';
    autocomplete.style.display = 'block';
    autocomplete.style.colorScheme = darkMode ? 'dark' : 'light';
    autocomplete.setAttribute('placeholder', placeholder);
    autocomplete.setAttribute('aria-label', placeholder);
    container.innerHTML = '';
    container.appendChild(autocomplete);
    elementRef.current = autocomplete;

    const handleSelect = (event: Event) => {
      const selectEvent = event as google.maps.places.PlacePredictionSelectEvent;
      const prediction = selectEvent.placePrediction;
      if (!prediction) return;
      const place = prediction.toPlace();
      void place
        .fetchFields({
          fields: ['location', 'displayName', 'formattedAddress', 'id'],
        })
        .then(() => {
          if (!place.location) {
            onErrorRef.current?.('Impossible de récupérer les coordonnées de ce lieu.');
            return;
          }
          onSelectRef.current({
            location: {
              lat: place.location.lat(),
              lng: place.location.lng(),
            },
            displayName: place.displayName || undefined,
            formattedAddress: place.formattedAddress || undefined,
            placeId: place.id || undefined,
          });
        })
        .catch((err: unknown) => {
          if (isMapsQuotaError(err)) {
            window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
          }
          onErrorRef.current?.('Erreur lors de la recherche de l’adresse.');
        });
    };

    autocomplete.addEventListener('gmp-select', handleSelect);
    return () => {
      autocomplete.removeEventListener('gmp-select', handleSelect);
      elementRef.current = null;
      if (container) {
        container.innerHTML = '';
      }
    };
    // Mount only once per placesLibrary instance
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [placesLibrary]);

  return (
    <div
      ref={containerRef}
      className={`w-full min-h-[42px] rounded-xl border border-petrol-200 bg-white overflow-hidden dark:border-white/15 dark:bg-petrol-900 ${className}`}
    />
  );
}
