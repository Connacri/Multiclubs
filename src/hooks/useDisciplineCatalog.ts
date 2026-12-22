import { useSyncExternalStore } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { collection, onSnapshot, query, where } from 'firebase/firestore';
import { auth, firestoreDb } from '../lib/firebase';

const CACHE_KEY = 'pulseclub:catalog:disciplines:v1';
const CUSTOM_CACHE_KEY = 'pulseclub:catalog:disciplines:custom:v1';
let activeDisciplines: string[] = [];
let listeners = new Set<() => void>();
let stopAuth: (() => void) | undefined;
let stopCatalog: (() => void) | undefined;

function readArrayCache(key: string): string[] {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((value): value is string => typeof value === 'string' && value.trim().length > 0);
  } catch {
    return [];
  }
}

function readCache(): string[] {
  return [...readArrayCache(CACHE_KEY), ...readArrayCache(CUSTOM_CACHE_KEY)];
}

function publish(values: string[], persist = false) {
  const custom = readArrayCache(CUSTOM_CACHE_KEY);
  activeDisciplines = Array.from(
    new Set([...values, ...custom].map((value) => value.trim()).filter(Boolean))
  );
  if (persist) {
    try { localStorage.setItem(CACHE_KEY, JSON.stringify(values.map((v) => v.trim()).filter(Boolean))); } catch { /* cache facultatif */ }
  }
  listeners.forEach((listener) => listener());
}

/** Register a club-created discipline so it is immediately available across all dropdowns. */
export function registerCustomDiscipline(label: string): string {
  const clean = label.trim();
  if (!clean) return '';
  const currentCustom = readArrayCache(CUSTOM_CACHE_KEY);
  const exists = currentCustom.some((d) => d.toLowerCase() === clean.toLowerCase());
  const nextCustom = exists ? currentCustom : [...currentCustom, clean];
  try {
    localStorage.setItem(CUSTOM_CACHE_KEY, JSON.stringify(nextCustom));
  } catch {
    /* cache facultatif */
  }
  publish(activeDisciplines);
  return clean;
}

function startCatalogSubscription() {
  if (stopAuth) return;
  stopAuth = onAuthStateChanged(auth, (user) => {
    stopCatalog?.();
    stopCatalog = undefined;
    const cached = readCache();
    if (cached.length) publish(cached);
    if (!user) return;

    // Une seule écoute partagée entre tous les écrans, puis cache local
    // pour éviter de relire le catalogue à chaque navigation.
    const catalogQuery = query(
      collection(firestoreDb, 'platform_catalogs', 'disciplines', 'items'),
      where('active', '==', true)
    );
    stopCatalog = onSnapshot(
      catalogQuery,
      (snapshot) => {
        const values = snapshot.docs
          .map((item) => {
            const data = item.data();
            return {
              label: typeof data.label === 'string' ? data.label.trim() : '',
              sortOrder: Number.isFinite(Number(data.sortOrder)) ? Number(data.sortOrder) : 0,
            };
          })
          .filter((item) => item.label.length > 0)
          .sort((a, b) => a.sortOrder - b.sortOrder || a.label.localeCompare(b.label, 'fr'))
          .map((item) => item.label);
        publish(values, true);
      },
      () => {
        // En cas de refus réseau/droits, le dernier cache reste disponible.
        if (!cached.length) publish([]);
      }
    );
  });
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  startCatalogSubscription();
  listener();
  // Keep the single session-level listener alive across route changes.
  // This prevents each screen remount from triggering another catalogue read.
  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot() {
  return activeDisciplines;
}

/** Catalogue central partagé et mis en cache localement entre les écrans. */
export function useDisciplineCatalog(): string[] {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}
