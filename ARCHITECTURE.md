# PulseClub — État, Architecture & Workflow (Guide IA & Ingénierie)

Document de référence unique pour comprendre **l’état réel**, **l’architecture**, **les workflows métier** et **les règles d’intervention** de PulseClub afin que n’importe quelle IA ou développeur puisse reprendre le projet sans casser l’existant ni introduire de doublons.

---

## 1. Vue d’ensemble & État actuel

- **Nom / Produit** : `PulseClub — Gestion Multi-Clubs` (plateforme multi-clubs multidisciplinaires, hors-ligne / PWA).
- **Stack technique** :
  - Frontend : **React 19**, **TypeScript**, **Vite 8**, **Tailwind CSS v4**, **Framer Motion**, **Lucide React**, **Recharts**, **Three.js** (`Companion3D`).
  - Backend / Cloud : **Firebase Auth + Cloud Firestore (Enterprise)** (base dédiée `ai-studio-multiclubs-6c5e6674-01b7-411f-8eac-23dd9ab7c3ec`, projet `resonant-botany-0drm3`) + **Supabase Storage** (upload d’images avec repli local).
  - PWA / Offline : `vite-plugin-pwa`, file de synchronisation locale (`src/utils/offlineQueue.ts`) et sauvegarde locale.
  - Tests : `node:test` via `tsx --test src/utils/*.test.ts`.
  - Langues (`src/i18n/types.ts`) : `fr` (défaut, LTR), `ar` (RTL), `en` (LTR), `es` (LTR), `zh` (LTR).
- **Administrateur principal (Founder)** : défini dans `src/utils/governance.ts` (`PRIMARY_ADMIN_EMAIL = 'forslog@gmail.com'`).
- **Dernier état vérifié (sans erreur)** :
  - `npm test` : **95 / 95 tests passent** (11 suites).
  - `npm run lint` (`tsc --noEmit`) : **0 erreur**.
  - `npm run build` (`vite build`) : **compilation réussie**.
  - **Fichiers orphelins / liens morts** : **0**.

### Chantiers de nettoyage déjà terminés
1. **Édition photo de profil partout** : `MediaImagePicker` gère à la fois l’import fichier (Supabase) et l’URL `https://…` (`showUrlInput`), avec nettoyage explicite via `deleteField()` côté Firestore.
2. **Retrait de l’espace obsolète `extra`** :
   - `EXTRA_NAV` et les branches UI `mode === 'extra'` ont été retirés de `App.tsx`, `AdsView`, `CatalogView`, `TutorialHubView`, `ProfileManagerView`, `adsConfig.ts`, `seedData.ts`, `smartReminders.ts` et `firestoreSync.ts` (seed).
   - Tout **utilisateur connecté** peut désormais créer des annonces / offres partenaire (soumises à paiement et validation admin).
   - Les anciens comptes ou enregistrements `'extra'` sont automatiquement normalisés vers `'visiteur'` (`normalizeActiveRole`), et les helpers de compatibilité (`roleAccess.ts`, `adsPermissions.ts`) restent intacts pour ne pas casser l’historique ni les tests.
3. **Suppression du champ obsolète `Société / Marque (Extra)`** et du sélecteur `Club rattaché` dans **Mon profil personnel** (`ProfileManagerView.tsx`).
4. **Suppression du double annuaire dans la page Profil** : l’ancien CRUD `role_profiles` dupliquait `clubs`, `coaches` et `members`. Il est remplacé par une carte **Annuaires officiels (Source unique)** redirigeant vers `Clubs & Salles`, `Coachs & Stages` et `Adhérents`.
5. **Déduplication `disciplines` vs `specialties` sur les profils Cloud** (`users/{uid}` et `role_profiles/{id}`) :
   - À la lecture : fusion automatique de l’ancien `specialties` dans `disciplines` (max **16** éléments uniques).
   - À l’écriture : seule `disciplines` est sauvegardée ; l’ancien champ `specialties` est supprimé via `deleteField()`.
   - Sur `CoachProfile` (collection `coaches`), `specialties` reste le champ métier distinct des coachs.
6. **Source unique des libellés de rôles** : `ROLE_LABELS` et `getRoleLabel` dans `src/utils/roleAccess.ts` sont réutilisés dans `AuthModal`, `RoleAssistantModal`, `PublicProfilePreview`, `AdsView`, `CatalogView`, `FeedbackView`, `AdDetailPage`, `TutorialHubView`, `FounderAuditLogView`, `PrintableListsView` et `ProfileManagerView`.
7. **Câblage complété** :
   - `onOpenAdsSpace` câblé sur `ProfileHomeAds`, `AdSlotBanner`, `TournamentsView` et `GroupsView` dans `ClientPortal.tsx`, ainsi que sur `ProfileHomeAds` (planning `visiteur`) dans `App.tsx`.
   - `onOpenAds` dans `RoleAssistantModal` redirige désormais aussi les `client` vers `setClientView('ads')`.
   - `onNavigateView` câblé sur `ProfileManagerView` dans `App.tsx`.
   - `TutorialHubView` aligné : rôle `visiteur` exposé, `extra` masqué du filtre, permissions du Labo Innovation alignées sur `['admin', 'client']`, et textes publicités/profil mis à jour.

---

## 2. Arborescence du dépôt

```text
/
├── ARCHITECTURE.md            # Ce document (guide central IA & dev)
├── README.md                  # Présentation rapide & pointeurs de référence
├── security_spec.md           # Spécifications de sécurité Firestore
├── firebase-blueprint.json    # Schéma JSON Schema des entités & chemins Firestore
├── firebase-applet-config.json# Config client Firebase (NE PAS remplacer le databaseId)
├── firestore.rules            # Règles de sécurité Firestore déployées
├── firestore.rules.test.ts    # Tests des règles Firestore
├── eslint.config.js           # Configuration ESLint (dont plugin sécurité rules)
├── package.json               # Scripts dev / build / lint / test
├── .env.example               # Variables d’environnement (aucun secret commité)
└── src/
    ├── App.tsx                # Orchestrateur principal (auth, mode, nav, état global, modales)
    ├── main.tsx               # Point d’entrée React
    ├── index.css              # Tailwind CSS v4 (@import "tailwindcss";)
    ├── contexts/
    │   └── FirebaseContext.tsx# Contexte Auth, résolution admin, preferredRole
    ├── lib/
    │   ├── firebase.ts        # Init Firebase App/Auth/Firestore (avec firestoreDatabaseId)
    │   ├── firestoreSync.ts   # Couche d’accès Cloud unique (CRUD, queries bornées, listeners, seed)
    │   └── supabaseStorage.ts # Upload médias (Supabase + fallback)
    ├── types/
    │   └── pulseclub.ts       # Tous les types métier TS
    ├── data/
    │   ├── adsConfig.ts       # Formats, tarifs, audiences et seeds publicitaires
    │   ├── privacyClauses.ts  # Clauses confidentialité & assurances
    │   ├── seedData.ts        # Données de démonstration locales
    │   └── themeAssets.ts     # Assets visuels thématiques
    ├── hooks/
    │   ├── useDisciplineCatalog.ts
    │   └── usePWAInstall.ts
    ├── i18n/                  # 26 fichiers : contexte + dictionnaires FR/AR/EN/ES/ZH
    ├── utils/                 # 36 modules métier purs + 17 suites *.test.ts
    └── components/
        ├── public/            # 1 composant  (PublicVisitorShell)
        ├── client/            # 1 composant  (ClientPortal)
        ├── admin/             # 18 composants (Dashboard, Governance, Clubs, Members, etc.)
        ├── panels/            # 4 composants (CoachHub, CoachServicesEditor, Organizer, Timetable)
        ├── shared/            # 60 composants réutilisables (ProfileManager, Ads, Catalog, Modales, etc.)
        ├── innovation/        # 29 composants (Labo Innovation v1–v5)
        └── joy/               # 5 composants (Joy Lab, roue, jukebox, QR découverte)
```

---

## 3. Clean Architecture & Principes directeurs

L’application suit une séparation stricte en **4 couches** :

1. **Présentation (`src/components/**`)** :
   - Composants fonctionnels React modulaires, sans accès direct à Firestore quand une fonction `firestoreSync.ts` existe.
   - Reçoivent l’état métier (`db`) et des callbacks typés (`onSave*`, `onDelete*`, `onNavigateView`, `onOpenAdsSpace`, `onToast`).
   - Les vues d’entrée selon l’état :
     - Non authentifié : `PublicVisitorShell`.
     - `mode === 'client'` : `ClientPortal` (`ClientView`).
     - `mode` ∈ `{ 'admin', 'club', 'coach', 'visiteur' }` : shell principal dans `App.tsx` (`WorkspaceView = AdminView | 'organizer'`).
2. **Orchestration & État (`src/App.tsx`, `src/contexts/FirebaseContext.tsx`)** :
   - `FirebaseContext` gère la session Auth, la résolution admin (`isAdmin`, `isPrimaryAdmin`) et `preferredRole`.
   - `App.tsx` maintient l’état local `db`, applique la garde de rôle (`isWorkspaceViewAllowed`, `getSafeWorkspaceView`, normalisation `extra` → `visiteur`), orchestre la file hors-ligne et journalise les événements Founder (`emitAudit`).
3. **Domaine pur (`src/utils/*.ts`)** :
   - Logique métier testable **sans React ni Firebase** (contrôle d’accès `roleAccess.ts`, permissions publicités `adsPermissions.ts`, workflows demandes `roleRequestLogic.ts`, notifications/approbations `pendingApprovals.ts`, tournois, caisse, rappels, audit, affiliations).
   - **Règle d’or** : toute nouvelle règle métier non triviale va dans `src/utils/` avec son fichier `*.test.ts`.
4. **Infrastructure & Persistance (`src/lib/*`)** :
   - `firebase.ts` : initialise Firestore avec **impérativement** `firebaseConfig.firestoreDatabaseId` (jamais `(default)`).
   - `firestoreSync.ts` : unique porte d’entrée Cloud (sanitization, troncature défensive alignée sur `firebase-blueprint.json`, `limit(...)` systématique, gestion d’erreurs structurée et détection quota).
   - `supabaseStorage.ts` : upload médias et retour d’URL `https://…` (ne jamais écrire de `data:` / base64 dans Firestore).

---

## 4. Modèle de Rôles & Navigation (Source unique de vérité)

### Rôles actifs (`src/utils/roleAccess.ts`)
| Rôle | Libellé canonique (`ROLE_LABELS`) | Sélectionnable | Description |
|---|---|---|---|
| `visiteur` | `Visiteur` | Oui | Compte standard : consultation, profil, votes, catalogue, et publication d’annonces après paiement & validation. |
| `client` | `Adhérent` | Oui (après accord Club/Coach) | Membre pouvant pratiquer plusieurs disciplines, réserver, suivre ses progrès, utiliser le Labo Innovation et annoncer. |
| `coach` | `Coach` | Oui (après accord Club ou Admin) | Coach rattaché à un/plusieurs clubs ou indépendant (`specialties` sur `CoachProfile`). |
| `club` | `Club` | Oui (validation Founder uniquement) | Établissement gérant ses disciplines multiples, coachs, adhérents, horaires, kiosque QR, caisse Z. |
| `admin` | `Administrateur` | **Masqué** (détecté via Firebase / `/admins/{uid}`) | Supervision réseau, modération globale, délégation admin, audit Founder, données & référentiels. |
| `extra` *(hérité)* | `Utilisateur` | **Non** | Obsolète : conservé uniquement en lecture/compatibilité et normalisé en `visiteur`. |

### Règle de cohérence Navigation ↔ Allowlist
Dans `src/App.tsx`, **chaque menu** (`ADMIN_NAV`, `CLUB_NAV`, `COACH_NAV`, `VISITOR_NAV`) est aligné à 100 % avec `ROLE_ALLOWED_WORKSPACE_VIEWS` dans `src/utils/roleAccess.ts` :
- `admin` : 31 entrées nav + `public_preview` (32 autorisées).
- `club` : 23 entrées nav + `public_preview` (24 autorisées).
- `coach` : 17 entrées nav + `public_preview` (18 autorisées).
- `visiteur` : 9 entrées nav + `public_preview` (10 autorisées).

> **Note** : `map_discovery` (libellé **Découverte OSM**) sert à la recherche OpenStreetMap / découverte de lieux, distinct de `clubs` (**Clubs & Salles**) qui gère les fiches officielles du réseau.

---

## 5. Modèle de Données Firestore (`firebase-blueprint.json`)

Base : **Firestore Enterprise** (`ai-studio-multiclubs-6c5e6674-01b7-411f-8eac-23dd9ab7c3ec`).

### Collections actives (30 chemins blueprint)
- **Identité & Gouvernance** : `/admins/{userId}`, `/users/{userId}`, `/users/{userId}/private/info` (PII strictement isolée), `/users/{userId}/private/lab_state`, `/club_role_requests/{requestId}`, `/founder_audit_logs/{logId}`.
- **Annuaires métiers (Sources uniques)** : `/clubs/{clubId}`, `/coaches/{coachId}`, `/members/{memberId}`.
- **Héritage compatibilité** : `/role_profiles/{profileId}` (ne plus afficher de CRUD dupliqué dans la page Profil ; conserver les exports et le nettoyage dans `FounderDangerZone`).
- **Opérations & Planning** : `/schedule_events/{eventId}`, `/tournaments/{tournamentId}`, `/holidays/{holidayId}`, `/enrollments/{enrollmentId}`, `/payments/{paymentId}`.
- **Catalogue & Publicités** : `/catalog_items/{itemId}`, `/catalog_orders/{orderId}`, `/ads/{adId}`.
- **Communauté & Feedbacks** : `/feedbacks/{feedbackId}`, `/groups/{groupId}`, `/groups/{groupId}/memberships/{memberUid}`, `/club_votes/{voteId}`.
- **Labo Innovation** : `/social_beacons/{beaconId}`, `/karma_gifts/{giftId}`, `/moonshot_votes/{ideaId}`, `/friction_pins/{pinId}`, `/trust_items/{itemId}`, `/minute_offers/{offerId}`, `/skill_barter/{listingId}`, `/mood_checkins/{checkInId}`.

### Règles impératives Firestore (Quota & Sécurité)
- **Enterprise Free Tier** : 50k lectures/j, 40k écritures/j, 50k updates temps réel/j (reset minuit Pacific).
- Toujours borner les requêtes avec `limit(...)`.
- Utiliser `getDoc`/`getDocs` par défaut ; réserver `onSnapshot` au temps réel (toujours avec `return unsubscribe` dans `useEffect`).
- **Jamais** d’écriture Firestore sur keystroke/drag/scroll/tick, ni de `data:` / base64 dans les champs URL (`photoURL`, `imageUrl`).
- Tout changement de modèle doit être reflété dans **3 endroits synchrones** :
  1. `src/types/pulseclub.ts`
  2. `firebase-blueprint.json` + `src/lib/firestoreSync.ts` (troncature défensive)
  3. `firestore.rules` (+ ESLint règles & redéploiement)

---

## 6. Workflows métier clés

1. **Auth & Escalade de rôle** :
   - Visiteur non connecté → `PublicVisitorShell` → connexion via `AuthModal` (Google Sign-In ou e-mail/mot de passe).
   - E-mail vérifié requis pour les écritures Cloud.
   - Changement vers `client`, `coach` ou `club` → `RoleAssistantModal` → création d’une demande unique (`upsertSingleRoleRequest`) → modération par Club / Coach / Founder (`applyRoleRequestModeration`) → création/liaison de la fiche officielle correspondante (`members`, `coaches`, `clubs`).
   - Seul le `PRIMARY_ADMIN_EMAIL` peut valider une demande `club` et gérer la délégation `/admins/{uid}`.
2. **Publicités & Offres partenaires** :
   - Tout utilisateur connecté peut soumettre une campagne (`AdsView`), choisir son emplacement (`hero_banner`, `feed_card`, `square_partner`, `mobile_story`, `schedule_strip`) et son mode d’affichage (`banner_top`, `interstitial`, `fullscreen_timed`).
   - Statut initial `en_attente` → modération admin (`active`, `pause`, `refusee`, `revoque`) → diffusion dans `ProfileHomeAds`, `AdSlotBanner`, `TimedAdOverlay`.
   - Clics sur les emplacements vides redirigent vers l’espace Ads (`onOpenAdsSpace`).
3. **Catalogue & Commandes** :
   - Articles publics synchronisés depuis `catalog_items` ; tout vendeur authentifié peut gérer ses propres articles et suivre ses commandes (`fetchSellerCatalogOrders` / `updateCatalogOrderStatusCloud`).
   - Commande transactionnelle Cloud (`placeCatalogOrderTransaction`) ou locale avec reçu QR.
4. **Offline-First & Résilience** :
   - Mutations mises en file d’attente (`offlineQueue.ts`) si le réseau coupe, puis rejouées au retour en ligne (`flushSyncQueue`).
   - `isQuotaExceededError` intercepté partout pour dégrader proprement vers le cache local sans crash.
5. **Profil personnel** :
   - Coordonnées privées isolées dans `/users/{uid}/private/info`.
   - `photoURL` éditable via fichier (Supabase) ou URL `https://…`, effaçable via `deleteField()`.
   - `disciplines` en choix multiple (max 16) pour tout rôle (club, coach, adhérent, visiteur).

---

## 7. Workflow de Développement & Vérification

### Variables d’environnement (`.env.example`)
```env
DISABLE_HMR=
FIREBASE_API_KEY=
VITE_BASE_PATH=
VITE_QR_PASS_SALT=
VITE_SUPABASE_ANON_KEY=
VITE_SUPABASE_STORAGE_BUCKET=
VITE_SUPABASE_URL=
```
> Ne jamais commiter de clés secrètes dans le dépôt ni exposer de champ « API key » dans l’UI.

### Commandes
```bash
npm run dev      # Lance Vite sur http://0.0.0.0:3000
npm test         # Exécute les 17 suites unitaires (95 tests) via tsx --test
npm run lint     # Vérification TypeScript stricte (tsc --noEmit)
npm run build    # Build de production (dist/)
```

### Checklist obligatoire avant de livrer une modification
1. Vérifier que les nouvelles routes / vues existent à la fois dans `*_NAV` (`src/App.tsx`), dans `ROLE_ALLOWED_WORKSPACE_VIEWS` (`src/utils/roleAccess.ts`), et dans `TutorialHubView.tsx` si pertinent.
2. Vérifier que **tous** les callbacks optionnels passés aux composants (`onOpenAdsSpace`, `onOpenAds`, `onNavigateView`, etc.) sont bien câblés dans `App.tsx`, `ClientPortal.tsx` et `PublicVisitorShell.tsx`.
3. Utiliser exclusivement `ROLE_LABELS` / `getRoleLabel` depuis `src/utils/roleAccess.ts` (ne jamais recréer une map locale de rôles).
4. Ne pas réintroduire d’UI pour `extra`, de champ `Société / Marque (Extra)`, de doublon `specialties` sur les profils Cloud, ni de CRUD `role_profiles`.
5. Exécuter en parallèle en fin de tâche :
   - `npm test`
   - `npm run lint`
   - `npm run build`
6. En cas de modification de `firestore.rules`, mettre à jour `firebase-blueprint.json`, passer ESLint règles et redéployer.

---

## 8. Points d’attention & Dettes techniques connues (à traiter seulement sur demande)

- **`firebase-blueprint.json`** : certaines énumérations héritées mentionnent encore `"extra"` et `"specialties"` pour compatibilité avec d’anciens documents en base. À nettoyer en même temps qu’une migration dédiée de `firestore.rules`.
- **`src/App.tsx` (taille)** : fichier orchestrateur volumineux (~7 900 lignes). Toute nouvelle fonctionnalité complexe doit être extraite dans un module `src/components/` ou `src/utils/` plutôt que grossir `App.tsx`.
- **Upload média sans Supabase configuré** : si `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY` sont absents, `MediaImagePicker` bascule en repli local et avertit l’utilisateur (Firestore rejette les `data:` URLs).
- **Dictionnaires i18n (`src/i18n/`)** : quelques clés textuelles historiques liées à l’ancien champ `Société / Marque (Extra)` ou `Partenaire Extra` subsistent comme clés inoffensives ; ne pas casser les traductions existantes lors d’une retouche mineure.
