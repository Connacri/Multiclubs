import { useEffect, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { collection, onSnapshot, orderBy, query, where } from 'firebase/firestore';
import { auth, firestoreDb } from '../lib/firebase';

/** Source unique des disciplines actives : aucune liste métier locale de secours. */
export function useDisciplineCatalog(): string[] {
  const [disciplines, setDisciplines] = useState<string[]>([]);

  useEffect(() => {
    let stopCatalog: (() => void) | undefined;
    const stopAuth = onAuthStateChanged(auth, (user) => {
      stopCatalog?.();
      stopCatalog = undefined;
      setDisciplines([]);
      if (!user) return;

      const catalogQuery = query(
        collection(firestoreDb, 'platform_catalogs', 'disciplines', 'items'),
        where('active', '==', true),
        orderBy('sortOrder', 'asc')
      );
      stopCatalog = onSnapshot(
        catalogQuery,
        (snapshot) => {
          const labels = snapshot.docs
            .map((item) => item.data().label)
            .filter((label): label is string => typeof label === 'string' && label.trim().length > 0)
            .map((label) => label.trim());
          setDisciplines(Array.from(new Set(labels)));
        },
        () => setDisciplines([])
      );
    });

    return () => {
      stopCatalog?.();
      stopAuth();
    };
  }, []);

  return disciplines;
}
