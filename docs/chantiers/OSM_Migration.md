# Chantier — Migration cartographique Google Maps vers OpenStreetMap

**Dépôt :** Connacri/Pulseclub  
**Branche :** main exclusivement  
**Statut :** ouvert — spécification et inventaire initial, intégration à réaliser  
**Priorité :** P1 — réduction de dépendance et de coûts

## 1. Objectif et périmètre

Remplacer Google Maps et Google Places dans tous les parcours : carte des clubs/salles, création et modification d'une fiche club, recherche d'adresse/ville/quartier/lieu sportif, découverte de lieux, positionnement de marqueur et géolocalisation (après permission explicite). Préserver les coordonnées WGS84 lat/lng. Le champ historique googlePlaceId ne doit plus être requis pour créer, modifier, afficher ou rechercher un club ; conserver les anciennes valeurs uniquement pendant une compatibilité transitoire non destructive.

## 2. Socle technique cible

- Carte : Leaflet + React-Leaflet.
- Tuiles : OpenStreetMap avec attribution visible « © OpenStreetMap contributors ».
- Géocodage : adaptateur isolé, fournisseur remplaçable sans modifier les écrans métier.
- Cache : IndexedDB / couche locale existante, clé de recherche normalisée, TTL, limite de taille, déduplication des requêtes en vol.
- Hors ligne : afficher les coordonnées et résultats déjà en cache ; signaler l'indisponibilité des tuiles ou du géocodeur.

Attention : logiciel libre ne signifie pas capacité illimitée des serveurs publics. Respecter la politique du serveur de tuiles OSM (attribution, cache HTTP, pas de préchargement massif ni téléchargement hors ligne en masse) et la politique Nominatim (requêtes limitées, pas de requête à chaque frappe). Prévoir un fournisseur alternatif compatible OSM si le trafic croît ; aucune promesse de SLA ne doit être faite pour les serveurs communautaires.

## 3. Recherche et autocomplétion

1. Temporiser la saisie et imposer un minimum de caractères.
2. Lire d'abord le cache local/session ; ne contacter le géocodeur qu'en cache miss.
3. Dédupliquer les requêtes identiques en cours et limiter la fréquence.
4. Présenter nom, adresse et coordonnées ; l'utilisateur choisit explicitement le résultat.
5. Ignorer les réponses asynchrones obsolètes afin de ne pas écraser un choix récent.
6. Gérer chargement, aucun résultat, erreur, hors ligne et réessai contrôlé.

Le cache des suggestions métier Firestore est transversal et distinct du cache géographique : consulter d'abord les données déjà synchronisées/locales, puis effectuer une requête Firestore bornée (filtres, curseur, limite) en cas de cache miss. Aucun listener global ni lecture complète répétée à chaque frappe/ouverture de formulaire.

## 4. Migration

- Inventorier tous les composants, imports, variables d'environnement et usages Google Maps/Places.
- Créer un composant partagé et un adaptateur de géocodage ; conserver les contrats des formulaires existants.
- Migrer chaque carte et chaque parcours de localisation sans perdre les lat/lng existants.
- Gérer explicitement les clubs sans coordonnées.
- Retirer @vis.gl/react-google-maps, VITE_GOOGLE_MAPS_API_KEY et les références Google Places uniquement après recherche globale confirmant l'absence d'usage.
- Mettre à jour .env.example, README, guides, tutoriels et NotebookLM.
- Vérifier le base path GitHub Pages /Pulseclub/ et l'installation PWA.

## 5. Tests et critères de clôture

- Tests cache : hit/miss, TTL, invalidation, limite, déduplication, hors ligne.
- Tests géocodeur : temporisation, limitation de fréquence, erreurs et résultats vides.
- Tests composants : rendu carte, sélection, déplacement marqueur, coordonnées absentes, refus de géolocalisation.
- Non-régression : création/édition de club, carte publique, carte admin, découverte de lieux.
- Attribution visible et conformité aux politiques des fournisseurs.
- Recherche globale sans dépendance runtime Google Maps/Places ni clé Google requise.
- Build, lint, tests et vérification réelle de l'application publiée.

Ne pas clôturer sur la seule installation de Leaflet : tous les parcours, tests, documents et la recherche globale doivent être vérifiés.

## 6. Documentation obligatoire

Après chaque lot, mettre à jour README.md, docs/Guide_Utilisateur_PulseClub_NotebookLM.md, les tutoriels Clubs & Salles et Découverte Carte & Lieux, ainsi que TASKS.md avec preuves et état réel.