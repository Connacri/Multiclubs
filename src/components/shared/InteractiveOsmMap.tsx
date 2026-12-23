import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { clampLatLng, DEFAULT_MAP_CENTER, isValidLatLng, type LatLngPoint } from '../../utils/geo';

export type OsmMarkerKind = 'club' | 'coach' | 'picker' | 'user';

export interface OsmMapMarker {
  id: string;
  position: LatLngPoint;
  kind: OsmMarkerKind;
  label: string;
  subtitle?: string;
  selected?: boolean;
  draggable?: boolean;
  approximate?: boolean;
}

interface InteractiveOsmMapProps {
  center: LatLngPoint;
  zoom?: number;
  /** Increment or change when you explicitly want the map camera to pan/zoom to center. */
  focusKey?: string;
  markers: OsmMapMarker[];
  userPosition?: LatLngPoint | null;
  darkMode?: boolean;
  ariaLabel?: string;
  className?: string;
  onMarkerClick?: (id: string, kind: OsmMarkerKind) => void;
  onMarkerDragEnd?: (id: string, point: LatLngPoint) => void;
  onMapClick?: (point: LatLngPoint) => void;
}

function escapeHtml(raw: string): string {
  return raw
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function buildMarkerIcon(marker: OsmMapMarker): L.DivIcon {
  const isEditing = Boolean(marker.draggable);
  const isSelected = Boolean(marker.selected);

  if (marker.kind === 'user') {
    return L.divIcon({
      className: 'pulse-osm-user-icon',
      html: `<div style="position:relative;width:20px;height:20px;display:flex;align-items:center;justify-content:center;">
        <span style="position:absolute;inset:-6px;border-radius:9999px;background:rgba(14,165,233,0.28);"></span>
        <span style="width:14px;height:14px;border-radius:9999px;background:#0284c7;border:2.5px solid #ffffff;box-shadow:0 2px 6px rgba(2,132,199,0.5);"></span>
      </div>`,
      iconSize: [20, 20],
      iconAnchor: [10, 10],
    });
  }

  const size = isEditing ? 42 : isSelected ? 38 : 32;
  const bg = isEditing
    ? '#f97316'
    : marker.kind === 'coach'
    ? '#059669'
    : marker.kind === 'picker'
    ? '#f97316'
    : '#1e223d';
  const border = isEditing || isSelected ? '#fef3c7' : '#ffffff';
  const ring = isEditing
    ? '0 0 0 6px rgba(249,115,22,0.32), 0 8px 18px rgba(15,23,42,0.35)'
    : isSelected
    ? '0 0 0 4px rgba(249,115,22,0.28), 0 6px 14px rgba(15,23,42,0.32)'
    : '0 4px 10px rgba(15,23,42,0.28)';
  const glyph =
    marker.kind === 'coach'
      ? `<svg width="${isEditing ? 20 : 16}" height="${isEditing ? 20 : 16}" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4 20c1.5-4 4.5-6 8-6s6.5 2 8 6"/></svg>`
      : marker.kind === 'picker'
      ? `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s7-6.2 7-12a7 7 0 1 0-14 0c0 5.8 7 12 7 12Z"/><circle cx="12" cy="10" r="2.8"/></svg>`
      : `<svg width="${isEditing ? 19 : 15}" height="${isEditing ? 19 : 15}" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 21h18"/><path d="M6 21V7l6-4 6 4v14"/><path d="M10 12h4"/><path d="M10 16h4"/></svg>`;

  const approxDot = marker.approximate && !isEditing
    ? `<span style="position:absolute;top:-2px;right:-2px;width:10px;height:10px;border-radius:9999px;background:#f59e0b;border:2px solid #fff;"></span>`
    : '';

  const dragBadge = isEditing
    ? `<span style="position:absolute;top:-22px;left:50%;transform:translateX(-50%);white-space:nowrap;border-radius:9999px;background:#1e223d;color:#fef3c7;padding:2px 7px;font-size:10px;font-weight:700;box-shadow:0 2px 6px rgba(0,0,0,0.28);">Glisser</span>`
    : '';

  return L.divIcon({
    className: 'pulse-osm-pin-icon',
    html: `<div style="position:relative;width:${size}px;height:${size + 8}px;display:flex;flex-direction:column;align-items:center;cursor:${isEditing ? 'grab' : 'pointer'};">
      ${dragBadge}
      <div style="position:relative;width:${size}px;height:${size}px;border-radius:9999px;background:${bg};border:2.5px solid ${border};box-shadow:${ring};display:flex;align-items:center;justify-content:center;">
        ${glyph}
        ${approxDot}
      </div>
      <div style="width:0;height:0;margin-top:-2px;border-left:6px solid transparent;border-right:6px solid transparent;border-top:8px solid ${bg};filter:drop-shadow(0 2px 2px rgba(0,0,0,0.2));"></div>
    </div>`,
    iconSize: [size, size + 8],
    iconAnchor: [size / 2, size + 6],
    popupAnchor: [0, -(size + 4)],
  });
}

export function InteractiveOsmMap({
  center,
  zoom = 13,
  focusKey,
  markers,
  userPosition,
  darkMode = false,
  ariaLabel = 'Carte OpenStreetMap interactive',
  className = 'h-full w-full',
  onMarkerClick,
  onMarkerDragEnd,
  onMapClick,
}: InteractiveOsmMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);
  const lastFocusRef = useRef<string>('');
  const callbacksRef = useRef({ onMarkerClick, onMarkerDragEnd, onMapClick });

  useEffect(() => {
    callbacksRef.current = { onMarkerClick, onMarkerDragEnd, onMapClick };
  }, [onMarkerClick, onMarkerDragEnd, onMapClick]);

  // Initialize Leaflet map once
  useEffect(() => {
    const el = containerRef.current;
    if (!el || mapRef.current) return;

    const initialCenter = isValidLatLng(center) ? center : DEFAULT_MAP_CENTER;
    const map = L.map(el, {
      center: [initialCenter.lat, initialCenter.lng],
      zoom,
      zoomControl: true,
      scrollWheelZoom: true,
      attributionControl: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap',
    }).addTo(map);

    map.zoomControl.setPosition('bottomright');

    const group = L.layerGroup().addTo(map);
    mapRef.current = map;
    layerGroupRef.current = group;

    map.on('click', (evt: L.LeafletMouseEvent) => {
      if (!callbacksRef.current.onMapClick) return;
      callbacksRef.current.onMapClick(
        clampLatLng({ lat: evt.latlng.lat, lng: evt.latlng.lng })
      );
    });

    // ResizeObserver fixes tiles when map renders inside modals or newly switched tabs
    const observer =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => {
            map.invalidateSize({ animate: false });
          })
        : null;
    observer?.observe(el);

    const rafId = requestAnimationFrame(() => {
      map.invalidateSize({ animate: false });
    });

    return () => {
      cancelAnimationFrame(rafId);
      observer?.disconnect();
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
    };
  }, []);

  // Toggle pointer cursor when clicking the map repositions a pin
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    el.style.cursor = onMapClick ? 'crosshair' : '';
  }, [onMapClick]);

  // Recenter smoothly only when focusKey or explicit center changes
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !isValidLatLng(center)) return;
    const key = focusKey ?? `${center.lat.toFixed(5)},${center.lng.toFixed(5)},${zoom}`;
    if (lastFocusRef.current === key) return;
    const isFirst = lastFocusRef.current === '';
    lastFocusRef.current = key;
    if (isFirst) {
      map.setView([center.lat, center.lng], zoom, { animate: false });
    } else {
      map.flyTo([center.lat, center.lng], zoom, { duration: 0.45 });
    }
  }, [center.lat, center.lng, zoom, focusKey]);

  // Render markers cleanly
  useEffect(() => {
    const group = layerGroupRef.current;
    if (!group) return;
    group.clearLayers();

    if (userPosition && isValidLatLng(userPosition)) {
      const userMarker = L.marker([userPosition.lat, userPosition.lng], {
        icon: buildMarkerIcon({
          id: '__user__',
          position: userPosition,
          kind: 'user',
          label: 'Ma position',
        }),
        interactive: true,
        zIndexOffset: 200,
      });
      userMarker.bindTooltip('Ma position GPS', { direction: 'top', offset: [0, -10] });
      userMarker.addTo(group);
    }

    for (const item of markers) {
      if (!isValidLatLng(item.position)) continue;
      const leafletMarker = L.marker([item.position.lat, item.position.lng], {
        icon: buildMarkerIcon(item),
        draggable: Boolean(item.draggable),
        autoPan: Boolean(item.draggable),
        zIndexOffset: item.draggable ? 1000 : item.selected ? 600 : 300,
      });

      const tooltipHtml = `<div style="font-family:inherit;line-height:1.25;">
        <div style="font-weight:700;font-size:12px;">${escapeHtml(item.label)}</div>
        ${item.subtitle ? `<div style="font-size:11px;opacity:0.78;">${escapeHtml(item.subtitle)}</div>` : ''}
        ${item.draggable ? `<div style="font-size:10px;color:#ea580c;font-weight:700;margin-top:2px;">Glissez ou cliquez sur la carte</div>` : ''}
      </div>`;

      leafletMarker.bindTooltip(tooltipHtml, {
        direction: 'top',
        offset: [0, item.draggable ? -46 : -34],
        opacity: 0.96,
      });

      leafletMarker.on('click', (evt) => {
        L.DomEvent.stopPropagation(evt);
        callbacksRef.current.onMarkerClick?.(item.id, item.kind);
      });

      if (item.draggable) {
        leafletMarker.on('dragend', () => {
          const next = leafletMarker.getLatLng();
          callbacksRef.current.onMarkerDragEnd?.(
            item.id,
            clampLatLng({ lat: next.lat, lng: next.lng })
          );
        });
      }

      leafletMarker.addTo(group);
    }
  }, [markers, userPosition]);

  return (
    <div
      ref={containerRef}
      role="region"
      aria-label={ariaLabel}
      className={`relative z-0 h-full w-full overflow-hidden bg-slate-100 dark:bg-slate-900 ${
        darkMode ? '[&_.leaflet-tile-pane]:brightness-90 [&_.leaflet-tile-pane]:contrast-105' : ''
      } ${className}`}
    />
  );
}
