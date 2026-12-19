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
  className?: string;
  onError?: (message: string) => void;
}

/**
 * Imperatively mounted Places API (New) PlaceAutocompleteElement wrapper
 * to avoid React JSX attribute stringification issues with Web Components.
 */
export function PlaceSearchInput({
  onSelect,
  className = '',
  onError,
}: PlaceSearchInputProps) {
  const placesLibrary = useMapsLibrary('places');
  const containerRef = useRef<HTMLDivElement>(null);
  const onSelectRef = useRef(onSelect);
  const onErrorRef = useRef(onError);

  useEffect(() => {
    onSelectRef.current = onSelect;
    onErrorRef.current = onError;
  });

  useEffect(() => {
    const container = containerRef.current;
    if (!placesLibrary || !container) return;

    const autocomplete = new placesLibrary.PlaceAutocompleteElement();
    autocomplete.style.width = '100%';
    autocomplete.style.display = 'block';
    container.innerHTML = '';
    container.appendChild(autocomplete);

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
      if (container) {
        container.innerHTML = '';
      }
    };
  }, [placesLibrary]);

  return (
    <div
      ref={containerRef}
      className={`w-full min-h-[42px] rounded-xl border border-petrol-200 bg-white overflow-hidden dark:border-white/15 dark:bg-petrol-900 ${className}`}
    />
  );
}
