# PulseClub — Gestion Multi-Clubs

Plateforme multi-clubs multidisciplinaire (React 19, TypeScript, Vite 8, Tailwind CSS v4, Firebase Auth & Cloud Firestore Enterprise, PWA hors-ligne).

## Documentation de référence
- **[ARCHITECTURE.md](./ARCHITECTURE.md)** : source unique de vérité (état actuel, architecture 4 couches, rôles actifs, modèle Firestore, workflows et checklist).
- **[security_spec.md](./security_spec.md)** : invariants de sécurité et cas de tests pour `firestore.rules`.

## Rôles actifs
- **Visiteur** (`visiteur`) : consultation, profil personnel, votes, catalogue et publication d’annonces (après paiement et validation).
- **Adhérent** (`client`) : pratique multi-disciplines, réservations, suivi de progression, Labo Innovation et annonces.
- **Coach** (`coach`) : gestion des séances, spécialités et suivi des adhérents.
- **Club** (`club`) : gestion d’établissement multi-disciplines, coachs, adhérents, horaires, kiosque QR et caisse.
- **Administrateur** (`admin`, accès masqué via Firebase / `/admins/{uid}`) : supervision réseau, modération globale, délégation et audit.

## Commandes
```bash
npm run dev      # Serveur de développement (port 3000)
npm test         # Tests unitaires (tsx --test src/utils/*.test.ts)
npm run lint     # Vérification TypeScript (tsc --noEmit)
npm run build    # Build de production (dist/)
```

Les variables d’environnement sont listées dans `.env.example` (aucun secret commité).
