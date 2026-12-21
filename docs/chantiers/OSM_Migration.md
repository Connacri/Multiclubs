# Chantier — Migration cartographique Google Maps vers OpenStreetMap

**Dépôt :** Connacri/Pulseclub  
**Branche :** main exclusivement  
**Statut :** intégration initiale réalisée — validation fonctionnelle et qualité encore ouverte  
**Priorité :** P1

## 1. Objectif

Remplacer les cartes, recherches d'adresses et découvertes de lieux basées sur Google Maps/Places par des services OpenStreetMap, sans clé API Google. Préserver les coordonnées WGS84 lat/lng et les données historiques. Le champ googlePlaceId reste uniquement pour compatibilité des anciennes fiches ; les nouveaux parcours n'en dépendent plus.

## 2. Implémentation actuelle

- **Fond de carte :** cartes intégrées OpenStreetMap via l'URL officielle export/embed, avec attribution visible. Aucun package cartographique ni clé API propriétaire n'est nécessaire.
- **Recherche d'adresse :** Nominatim dans `src/utils/osmGeocoding.ts` et `PlaceSearchInput.tsx`.
- **Découverte sportive :** Overpass API dans `src/utils/osmSportsDiscovery.ts` et `AdminPlacesDiscoveryView.tsx`.
- **Localisation de club :** recherche Nominatim, GPS avec permission, villes rapides et saisie manuelle des coordonnées.
- **Carte publique des clubs :** carte OSM centrée sur le club sélectionné et liste des clubs triée/filtrable à côté.
- **Configuration :** APIProvider, dépendance `@vis.gl/react-google-maps`, types Google Maps et variable `VITE_GOOGLE_MAPS_API_KEY` retirés des fichiers de configuration et du démarrage applicatif.

## 3. Cache et limites de requêtes

- Nominatim : cache local persistant de 30 jours, normalisation de la recherche, temporisation de saisie, déduplication et limitation globale des départs de requêtes.
- Overpass : cache local persistant de 7 jours, déduplication et limitation des requêtes.
- Les suggestions métier utilisent d'abord le snapshot local déjà synchronisé avec Firestore ; aucune lecture Firestore par frappe.
- Les données déjà mises en cache restent utilisables si les services distants sont momentanément indisponibles.

Les services publics OSM/Nominatim/Overpass ne sont pas des API à capacité illimitée ni un SLA commercial. Respecter les politiques officielles, l'attribution, les limites de fréquence et le cache. Ne pas précharger massivement les tuiles ni lancer des recherches répétitives inutiles.

## 4. Limites de l'intégration actuelle

Les cartes OSM intégrées affichent un marqueur de position unique. Elles ne reproduisent pas encore toutes les interactions des cartes Google précédentes : déplacement d'un marqueur par clic dans l'iframe, affichage simultané de plusieurs marqueurs et superposition interactive d'un rayon. La sélection d'une position reste possible par recherche d'adresse, GPS, ville rapide et coordonnées manuelles. La carte publique utilise la liste de clubs pour sélectionner le lieu centré.

Si l'usage réel exige plusieurs marqueurs et un placement direct par clic, prévoir une évolution Leaflet avec tuiles OSM, après choix d'un mode d'intégration et de gestion de dépendances cohérent avec le lockfile Bun.

### Correction technique du 21 décembre 2026

Le prédicat de recherche textuelle des résultats Overpass a été corrigé : le filtre nom + tags utilise désormais une expression booléenne valide. La compilation complète reste à confirmer par le workflow après cette correction.

## 5. Validation restante

- [ ] Vérifier les cartes et recherches sur mobile, desktop et GitHub Pages `/Pulseclub/`.
- [ ] Vérifier l'attribution, les politiques des fournisseurs et les états d'erreur/rate-limit.
- [ ] Tester cache hit/miss, TTL, déduplication, hors ligne et reprise réseau.
- [ ] Tester création/édition de club, carte publique et découverte sportive.
- [ ] Exécuter build, lint et tests ; corriger tous les échecs.
- [ ] Vérifier le déploiement publié et clôturer uniquement avec preuves.
