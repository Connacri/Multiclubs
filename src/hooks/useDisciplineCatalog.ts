import { useEffect, useState } from 'react';
import { collection, getDocs, orderBy, query, where } from 'firebase/firestore';
import type { Discipline } from '../types/pulseclub';
import { ALL_DISCIPLINES } from '../data/seedData';
import { auth, firestoreDb } from '../lib/firebase';

/**
 * Lit le référentiel global des disciplines.
 * Les constantes locales restent un fallback hors ligne / avant import.
 * Les valeurs Firestore sont des libellés, compatibles avec le modèle historique.
 */
export function useDisciplineCatalog(): Discipline[] {
  const [disciplines, setDisciplines] = useState<Discipline[]>(ALL_DISCIPLINES);

  useEffect(() => {
    if (!auth.currentUser) return;
    let active = true;
    const catalogQuery = query(
      collection(firestoreDb, 'platform_catalogs', 'disciplines', 'items'),
      where('active', '==', true),
      orderBy('sortOrder', 'asc')
    );

    getDocs(catalogQuery)
      .then((snapshot) => {
        if (!active || snapshot.empty) return;
        const remote = snapshot.docs
          .map((item) => item.data().label)
          .filter((label): label is string => typeof label === 'string' && label.trim().length > 0);
        if (remote.length) {
          // Keep old labels available so existing clubs and records remain selectable.
          setDisciplines(Array.from(new Set([...remote, ...ALL_DISCIPLINES])) as Discipline[]);
        }
      })
      .catch(() => {
        // The app remains usable offline and before Firestore rules are deployed.
      });

    return () => {
      active = false;
    };
  }, []);

  return disciplines;
}
