# PulseClub — Registre central des tâches

> Source de vérité pour le suivi du chantier **Connacri/Pulseclub**.
>
> **Dépôt :** https://github.com/Connacri/Pulseclub  
> **Branche de travail :** `main` exclusivement. Ne créer aucune branche de travail.
> **Dernière mise à jour :** 2026-12-21  
> **Périmètre :** application complète, fonctionnalités, règles métier, sécurité, données, qualité, PWA et publication.

## Légende

- [ ] À faire
- [x] Vérifié / terminé
- [/] En cours
- [!] Bloqué
- **P0** : critique / à traiter avant toute nouvelle extension majeure
- **P1** : important
- **P2** : amélioration

Un élément n'est marqué terminé qu'après preuve dans le code, test automatisé ou validation réelle. Un commit ou une description README ne suffit pas à prouver le fonctionnement.

---

## 1. Tableau de bord

| Domaine | État constaté au 2026-12-20 | Priorité |
|---|---|---:|
| Dépôt et branche | Dépôt confirmé, branche par défaut `main`, seule branche remontée par GitHub | — |
| GitHub Actions / Pages | Dernier run contrôlé : run #22, build et deploy réussis | P0 |
| Base path Pages | Workflow utilise `/Pulseclub/`; Vite utilise `VITE_BASE_PATH` | P0 |
| README | Nombreuses références historiques à `Connacri/Multiclubs` et à l'URL `/Multiclubs/` | P0 |
| Scripts npm / documentation | `package.json` déclare `test`, mais README affirme qu'aucun script de test global n'existe | P1 |
| Authentification Firebase | Email/mot de passe et Google présents dans FirebaseContext ; configuration réelle à valider | P0 |
| Firestore / synchronisation | Règles, couche de synchronisation et base locale présentes ; cohérence complète à auditer | P0 |
| Sécurité Firestore | Règles en place, mais divergences visibles avec `security_spec.md` et la spécification de tests | P0 |
| Fonctionnalités métier | Très large couverture annoncée et modules présents ; audit de chaque parcours non terminé | P0 |
| Tests | Tests unitaires Node présents ; exécution CI et couverture à confirmer | P1 |
| PWA / hors-ligne | vite-plugin-pwa, manifest, Workbox et stockage local présents ; scénarios réels à tester | P1 |
| Qualité / accessibilité / mobile | Audit non réalisé | P1 |

## 2. État technique vérifié

### Dépôt et livraison

- [x] Dépôt confirmé : `Connacri/Pulseclub`.
- [x] Branche par défaut : `main`.
- [x] Recherche des branches : seule `main` est remontée.
- [x] Dernier commit observé : `a2d6affe2536c7b6062a3f7ccd6bc43d76639e6c` — ajout de `GEMINI_API_KEY` dans `.env.example`.
- [x] Workflow `.github/workflows/deploy-pages.yml` présent.
- [x] Run GitHub Actions #22 associé au dernier commit : conclusion `success`.
- [x] Jobs `build` et `deploy` terminés avec succès ; étapes d'installation, build, upload et déploiement réussies.
- [ ] Vérifier la page publiée depuis un navigateur réel : https://connacri.github.io/Pulseclub/.
- [ ] Vérifier chargement des assets, navigation profonde, rafraîchissement des routes et installation PWA sur l'URL Pages.
- [ ] Examiner les paramètres Pages et les permissions effectives du dépôt.

### Architecture repérée

- React 19, TypeScript, Vite 8.
- Firebase Authentication et Cloud Firestore.
- Couche de synchronisation distante : `src/lib/firestoreSync.ts`.
- Contexte d'authentification : `src/contexts/FirebaseContext.tsx`.
- Données locales / mode hors-ligne : `src/utils/localDb.ts`.
- Modèles métier : `src/types/pulseclub.ts`.
- Règles métier générales : `src/utils/logic.ts`.
- Orchestration principale : `src/App.tsx`.
- Tests métier : `src/utils/*.test.ts`.
- Règles Firestore : `firestore.rules`.
- Spécification sécurité : `security_spec.md`.
- Tests / cas de sécurité documentés : `firestore.rules.test.ts`.
- PWA : `vite-plugin-pwa`, manifest et Workbox dans `vite.config.ts`.

## 2.1 Migration du catalogue des disciplines — en cours

- [x] Remplacer le type fermé `Discipline` par un libellé extensible afin d’accepter les disciplines ajoutées par Founder.
- [x] Centraliser les choix de disciplines dans `platform_catalogs/disciplines/items`.
- [x] Connecter les écrans principaux de clubs, adhérents, extras, planning, coachs, inscriptions, profils, performances, tournois, groupes, listes imprimables, portail client et planning hebdomadaire au catalogue actif.
- [x] Supprimer les valeurs sportives de secours dans l’hydratation des clubs, séances, tournois, annonces de minutes et échanges de compétences.
- [x] Filtrer les disciplines inactives des nouvelles propositions coach et des suggestions de groupes, sans supprimer les anciennes données.
- [x] Ajouter l’import initial idempotent des huit disciplines historiques : aucune entrée existante n’est écrasée.
- [x] Mutualiser l’écoute du catalogue et mettre en cache les libellés actifs dans le navigateur pour limiter les lectures répétées.
- [x] Conserver l’écoute unique pendant toute la session applicative, même lorsqu’un écran qui consomme le catalogue est démonté, afin d’éviter une nouvelle lecture à chaque navigation.
- [x] Empêcher plusieurs formulaires de créer de nouvelles fiches sans discipline sélectionnée.
- [ ] Vérifier tous les parcours restants, y compris les écrans publics, les formulaires secondaires et les modules expérimentaux.
- [ ] Exécuter TypeScript, tests et build sur GitHub Actions ; corriger toutes les erreurs avant validation.
- [ ] Vérifier avec un compte club et un compte coach qu’une discipline créée par Founder apparaît sans rechargement complet.
- [ ] Vérifier qu’une discipline désactivée disparaît des nouvelles sélections mais reste lisible dans les données historiques.
- [ ] Confirmer l’import initial et les règles d’accès dans l’environnement Cloud réel.

### Validation de la tranche discipline / cartographie — 21 décembre 2026

- [x] Workflow GitHub Actions #187 : installation, build Vite, configuration Pages, upload de l’artefact et déploiement terminés avec succès.
- [x] Corriger le prédicat de recherche textuelle Overpass qui bloquait la compilation.
- [ ] Vérification manuelle des parcours dans un navigateur réel et tests de création/désactivation de disciplines avec plusieurs rôles.
- [ ] Lint et suite de tests automatisés à exécuter séparément : le workflow de déploiement actuel n’exécute que le build.

## 3. Priorités immédiates — P0

### P0.1 — Corriger l'identité du dépôt dans la documentation

- [x] Remplacer dans `README.md` les liens `Connacri/Multiclubs` par `Connacri/Pulseclub`.
- [x] Corriger le lien d'application vers `https://connacri.github.io/Pulseclub/`.
- [x] Corriger le badge GitHub Actions pour viser le workflow du dépôt Pulseclub.
- [x] Corriger le badge dernier commit et le badge taille du dépôt.
- [x] Corriger la commande de clonage et le dossier `cd Pulseclub`.
- [x] Corriger les références `/Multiclubs/` en `/Pulseclub/` dans le README, en distinguant la configuration réellement utilisée par le workflow.
- [ ] Rechercher les autres occurrences `Multiclubs` dans tout le dépôt : liens, images, manifest, PWA, métadonnées, scripts et documentation.
- [ ] Garder l'historique de migration si nécessaire, mais ne pas laisser de liens opérationnels vers l'ancien dépôt.

### P0.2 — Sécuriser les règles Firestore et leur conformité à la spécification

**Constat initial :** `security_spec.md` décrit des validations strictes, la vérification des clubs parents et la synchronisation atomique des membres de groupes. Dans `firestore.rules` inspecté, les règles visibles pour `groups/{groupId}` et `memberships/{memberUid}` autorisent respectivement la création par le créateur vérifié et la création par l'utilisateur vérifié propriétaire, sans contrôle visible du club parent ni de la mise à jour atomique de `memberCount`. Plusieurs autres règles utilisent des autorisations assez générales. Il faut comparer le fichier complet avant de conclure à une vulnérabilité exploitable.

- [ ] Comparer chaque bloc de `firestore.rules` avec les invariants de `security_spec.md`.
- [ ] Ajouter ou confirmer la validation stricte des champs autorisés, types, longueurs, identifiants et horodatages serveur.
- [ ] Vérifier que les rôles ne peuvent jamais s'auto-attribuer des privilèges.
- [ ] Vérifier les règles de lecture/listing des données personnelles et documents privés.
- [ ] Vérifier que les annonces ne peuvent pas être auto-validées par leur propriétaire.
- [ ] Vérifier les transitions de statut terminales (annonces, feedbacks, inscriptions, commandes).
- [ ] Vérifier les contrôles de propriété et d'appartenance à un club pour toutes les collections.
- [ ] Vérifier l'existence des documents parents lors de la création de données liées.
- [ ] Corriger l'adhésion aux groupes : cohérence transactionnelle de `memberCount`, contrôle du parent et prévention des doubles adhésions.
- [ ] Vérifier les autorisations de mutation des groupes, votes, social beacons, cadeaux karma, moonshot votes, friction pins, trust items, minute offers et skill barter.
- [ ] Tester les règles dans Firebase Emulator Suite avec des comptes admin, club, coach, client, extra et visiteur.
- [ ] Faire correspondre les 12 scénarios « Dirty Dozen » à des tests réellement exécutables et automatisés.
- [ ] Vérifier que le test de sécurité est exécuté par une commande dédiée et/ou dans GitHub Actions.
- [ ] Ne pas déployer de règles modifiées sans tests positifs et négatifs.

### P0.3 — Authentification et gestion des rôles

- [ ] Vérifier inscription, connexion, déconnexion, réinitialisation et vérification e-mail.
- [ ] Tester Google Sign-In sur GitHub Pages avec le domaine `connacri.github.io` autorisé dans Firebase Authentication.
- [ ] Vérifier le traitement des erreurs popup, réseau, compte existant et fournisseur désactivé.
- [ ] Vérifier la synchronisation du profil utilisateur au premier login et aux connexions suivantes.
- [ ] Auditer les rôles réels : admin, club, coach, client, extra/partenaire et visiteur.
- [ ] Vérifier la demande de rôle, sa validation et l'effet sur les permissions.
- [ ] Vérifier les demandes de changement de rôle et les protections contre l'auto-promotion.
- [ ] Vérifier le rôle d'administrateur principal et les administrateurs délégués.
- [ ] Vérifier les écrans accessibles par rôle et les contrôles d'autorisation dans les fonctions de données, pas seulement dans l'interface.
- [ ] Tester les changements de compte, sessions expirées, comptes supprimés et utilisateurs non vérifiés.

### P0.4 — Cohérence des données et synchronisation

- [ ] Cartographier toutes les collections Firestore et leurs interfaces TypeScript.
- [ ] Comparer les structures cloud, la base locale et les données de démonstration.
- [ ] Auditer `firestoreSync.ts` : écritures, transactions, batchs, requêtes, limites, pagination et erreurs.
- [ ] Vérifier les conflits entre données locales et cloud lors du retour en ligne.
- [ ] Vérifier les doublons, identifiants stables, suppressions et migrations de schéma.
- [ ] Vérifier que les opérations financières sont atomiques et idempotentes.
- [ ] Vérifier les montants, arrondis, devises, soldes et journaux comptables.
- [ ] Vérifier les horodatages, fuseaux horaires et dates d'expiration.
- [ ] Définir sauvegarde, export et procédure de restauration Firestore.

## 4. Audit fonctionnel complet — P0/P1

Pour chaque module : vérifier l'écran, les actions, les règles métier, les droits, la persistance locale/cloud, les états d'erreur, les tests et le rendu mobile. Créer des sous-tâches précises au fur et à mesure de l'inspection.

### Administration et réseau

- [ ] Tableau de bord global : indicateurs, calculs, filtres, agrégations et cohérence des chiffres.
- [ ] Clubs : création, modification, suppression, modération, visibilité, responsables, horaires et géolocalisation.
- [ ] Utilisateurs, profils et rôles : cycle de vie et permissions.
- [ ] Paramètres du réseau et paramètres propres à chaque club.

### Catalogue central des disciplines — décision fonctionnelle obligatoire

**Décision validée :** aucune discipline sportive ne doit être définie en dur dans le code (union TypeScript, tableaux constants, options de formulaire, valeurs de secours ou listes dupliquées).

- [ ] Créer dans le profil **Founder** (compte fondateur autorisé : `forslog@gmail.com`) un module d'administration « Disciplines ».
- [ ] Gérer le catalogue central dans Firestore, avec identifiants stables et champs structurés : nom, description, catégorie, icône, statut actif/archivé, dates et auteur des modifications.
- [ ] Permettre au Founder de créer, modifier, activer, désactiver et archiver une discipline ; préserver les références historiques.
- [ ] Charger les disciplines depuis Firestore dans tous les écrans et services concernés ; supprimer les listes codées en dur et les duplications.
- [ ] Les clubs peuvent uniquement sélectionner les disciplines actives du catalogue central et gérer leur propre sélection ; ils ne peuvent pas créer/modifier le catalogue global.
- [ ] Les coachs, adhérents, inscriptions, plannings, présences, performances, groupes, extras, tournois, matchs et statistiques doivent référencer les mêmes identifiants de discipline.
- [ ] Prévoir le chargement, l'état vide, les erreurs réseau, le cache hors ligne et la synchronisation ; ne pas réintroduire de liste statique comme fallback métier.
- [ ] Migrer les données existantes (noms actuels vers IDs stables) sans perdre l'historique, les associations de clubs ni les inscriptions.
- [ ] Protéger les écritures Firestore : seul le Founder vérifié peut administrer le catalogue ; tests positifs/négatifs par rôle obligatoires.
- [ ] Vérifier les données de démonstration, les seeds et les règles Firestore pour qu'aucune initialisation ne réécrase le catalogue réel.
- [ ] Mettre à jour les guides, tutoriels et le guide NotebookLM dans le même chantier.
- [ ] Critères de clôture : recherche globale sans listes de disciplines codées en dur, tests de permissions réussis, migration validée et parcours complet testé sur plusieurs clubs.
- [ ] Demandes de rôle et modération des contenus.
- [ ] Notifications et journal des opérations administratives.

### Console Founder — référentiels et configuration globale

**Décision fonctionnelle validée :** le Founder (compte fondateur autorisé : forslog@gmail.com, identité à confirmer côté serveur / claims de confiance) dispose de pages dédiées pour créer, éditer, activer, désactiver, archiver et, lorsque c'est sûr, restaurer les référentiels globaux. Aucune de ces pages ne doit être une simple liste constante dans le frontend.

Périmètre des pages dédiées Founder :
- [ ] Disciplines sportives, catégories sportives, icônes et valeurs initiales.
- [ ] Modèles et formules d'abonnement : libellé, durée, prix indicatif, avantages, conditions, éligibilité et portée réseau/club.
- [ ] Catégories de recettes et de dépenses de caisse.
- [ ] Moyens de paiement et paramètres associés (activation par club, frais éventuels, instructions et limites).
- [ ] Types d'événements, formats de tournois, types de réservation et règles de disponibilité.
- [ ] Badges, défis, récompenses, points et règles de fidélité.
- [ ] Types de services, catégories de produits, unités, stocks, types de commandes et transitions de statut configurables.
- [ ] Modèles de profils, rôles et permissions : gérer les définitions et délégations sans permettre au Founder UI de contourner les contrôles de sécurité.
- [ ] Paramètres par défaut des nouveaux clubs, modèles de configuration et données de démonstration.
- [ ] Paramètres transversaux supplémentaires découverts pendant l'audit (assurances, extras, publicité, notifications, documents, langues, etc.).

Règles de portée et de gouvernance :
- [ ] Séparer les référentiels globaux gérés par Founder des paramètres locaux propres à chaque club.
- [ ] Un club peut personnaliser ses valeurs locales lorsque le référentiel l'autorise, sans modifier le catalogue global ni les autres clubs.
- [ ] Les coaches et autres rôles ne peuvent proposer/créer que les éléments explicitement autorisés par type de référentiel ; définir le flux de proposition, validation et publication.
- [ ] Pour les disciplines, permettre l'ajout depuis l'autocomplétion par les rôles autorisés ; enregistrer une proposition avec auteur, club, date et statut, puis appliquer la politique de validation globale retenue.
- [ ] Stocker les référentiels dans des collections Firestore structurées avec IDs stables, statut, portée, version, auteur et horodatages.
- [ ] Prévoir recherche, filtres, tri, pagination, formulaire de création/édition, aperçu, validation, historique et journal d'audit.
- [ ] Préserver les références historiques : désactiver/archiver plutôt que supprimer les éléments déjà utilisés dans des transactions, abonnements, réservations ou rapports.
- [ ] Définir une stratégie de migration des valeurs existantes codées en dur vers les IDs Firestore, avec compatibilité temporaire et migration idempotente.
- [ ] Définir des seeds initiaux versionnés et importables une seule fois ; aucun seed ne doit écraser les valeurs modifiées par Founder ou les données réelles d'un club.
- [ ] Appliquer les permissions dans Firestore Security Rules et/ou backend de confiance ; masquer une page côté client ne constitue pas une protection.
- [ ] Tester chaque page et chaque mutation avec Founder, admin, club, coach, membre et visiteur ; vérifier l'isolation stricte entre clubs.
- [ ] Ajouter tests de non-régression sur calculs de prix, caisse, renouvellement, stocks, commandes, tournois et fidélité après remplacement des constantes.
- [ ] Mettre à jour README, guides utilisateur, tutoriels par module et guide NotebookLM à chaque évolution du code ou des règles.
- [ ] Critères de clôture : inventaire complet des constantes métier, zéro dépendance runtime aux listes métier supprimées, données Firestore cohérentes, sécurité testée, migration validée et guides à jour.

### Audit des données codées en dur — inventaire initial à approfondir

- [ ] src/data/seedData.ts : DEFAULT_PLANS, DEFAULT_COACHES, clubs/membres/paiements/réservations de démonstration et autres seeds.
- [ ] src/types/pulseclub.ts : unions fixes Discipline, MembershipPlanType, PaymentMethod et autres catégories métier ; distinguer types techniques et référentiels administrables.
- [ ] src/utils/logic.ts : catégories de recettes et agrégations dépendant de chaînes fixes.
- [ ] src/data/privacyClauses.ts : clauses de confidentialité et offres/niveaux d'assurance à examiner pour versionnement et gestion.
- [ ] src/utils/joyLab.ts : emplacements QR, points, badges, défis et règles de récompenses.
- [ ] src/data/adsConfig.ts et src/utils/adsPermissions.ts : emplacements, formats, audiences et règles publicitaires ; distinguer configuration de contenu et politiques de sécurité.
- [ ] src/utils/governance.ts : identité Founder et paramètres de gouvernance ; déplacer la source d'autorité vers une attribution sécurisée, sans supprimer les contrôles.
- [ ] src/lib/firestoreSync.ts et src/utils/localDb.ts : valeurs fallback et seeds susceptibles de recréer des valeurs statiques.
- [ ] Examiner également tous les composants et formulaires qui dupliquent ces options, les valeurs par défaut, validations, filtres, rapports et règles Firestore.
- [ ] Pour chaque constante, classer : référentiel global Founder, paramètre local club, préférence utilisateur, constante technique/sécurité ou donnée de démonstration.
### Membres, inscriptions et assurances

- [ ] Fiches adhérents : création, recherche, modification, archivage et rattachement club.
- [ ] Abonnements : formules, prix, durée, renouvellement, suspension, expiration et multi-clubs.
- [ ] Préinscriptions : pièces, selfie, consentements, statut et validation.
- [ ] Assurance : options, documents, dates, garanties affichées et traçabilité.
- [ ] Vérifier la confidentialité des dossiers, pièces et informations sensibles.

### Planning, présence et coaching

- [ ] Cours, séances libres, coachs, salles, capacités et réservations.
- [ ] Détection des conflits de coach, salle, adhérent et créneau.
- [ ] Horaires spéciaux, jours fériés et fuseaux horaires.
- [ ] Pointage, absences, excuses, taux de présence et historique.
- [ ] Évaluations, records personnels, plans d'entraînement et notes coach.
- [ ] Vérifier les doubles réservations et les limites de capacité en concurrence.

### Tournois et compétitions

- [ ] Création et édition de tournois, disciplines et formats.
- [ ] Poules, élimination directe, championnat, exemptions et petite finale.
- [ ] Génération des matchs et progression des vainqueurs.
- [ ] Validation des scores, égalités, forfaits, corrections et annulations.
- [ ] Classements, podiums, visibilité publique et partage.
- [ ] Vérifier les cas limites pour 4/8/16 participants et les tournois incomplets.

### Paiements, caisse, cartes et extras

- [ ] Paiement abonnement, extras, tournoi, publicité et catalogue.
- [ ] Espèces, monnaie rendue, reçus et références de transaction.
- [ ] Cartes prépayées : émission, recharge, débit, blocage, expiration et QR.
- [ ] Prévention des doubles débits et des soldes négatifs.
- [ ] Clôtures de caisse, écarts, remises, historique et réimpression.
- [ ] Pass extras : vente, consommation partielle, validité et solde.
- [ ] Vérifier l'auditabilité des opérations et les droits de correction/remboursement.

### Catalogue, commandes et partenaires

- [ ] Catalogue : catégories, visibilité, disponibilité, stock et tarifs.
- [ ] Panier, quantités, validation et paiement.
- [ ] Commandes acheteur/vendeur, transitions de statut et annulations.
- [ ] QR et reçus de commande.
- [ ] Publicités : création, paiement, modération, ciblage, emplacements et périodes.
- [ ] Vérifier le comptage des impressions/clics, la limitation de fréquence et la validation propriétaire.

### Communauté, fidélité et Innovation Hub

- [ ] Groupes : création, règles d'âge/niveau, adhésion, capacité et départ.
- [ ] Fidélité : points, récompenses, parrainage et historique.
- [ ] Badges, niveaux, défis et classements.
- [ ] Carnet d'entraînement et coaching.
- [ ] Auditer chaque panneau Innovation Hub : différencier fonctionnalités réellement opérationnelles, prototypes, simulations et concepts.
- [ ] Vérifier que les fonctions expérimentales ne modifient pas de données métier ou financières sans autorisation.
- [ ] Vérifier confidentialité, modération, abus, spam et signalement communautaire.

### Public, navigation et expérience

- [ ] Pages publiques, catalogue public, clubs, séances, tournois et annonces.
- [ ] Navigation selon rôle, liens profonds et pages de détail.
- [ ] Recherche, filtres, pagination et états vides.
- [ ] Traductions et cohérence des textes dans toutes les langues.
- [ ] Sens RTL, arabe, formats de date et devise.
- [ ] Responsive mobile/tablette/desktop et accessibilité clavier/lecteur d'écran.
- [ ] Vérifier les formulaires, validations, confirmations et messages d'erreur.

## 5. PWA, hors-ligne et installation — P1

- [ ] Vérifier manifest, icônes, nom, thème, scope et start_url sur Pages.
- [ ] Vérifier l'installation Android et desktop.
- [ ] Tester mise à jour automatique du service worker et purge des anciens caches.
- [ ] Tester premier chargement hors ligne, navigation hors ligne et reprise réseau.
- [ ] Définir précisément quelles données peuvent être consultées/modifiées hors ligne.
- [ ] Tester synchronisation différée, conflits, erreurs et reprise après fermeture.
- [ ] Vérifier absence de mise en cache de données privées ou de réponses Firebase sensibles.
- [ ] Tester les mises à jour de version sans écran blanc ni boucle de rechargement.

## 6. Build, tests et qualité — P1

- [x] Le workflow Actions #22 a exécuté `npm install` et `npm run build) avec succès.
- [ ] Exécuter localement `npm ci` si un lockfile npm cohérent est versionné ; sinon décider d'un gestionnaire unique et générer le lockfile correspondant.
- [ ] Vérifier la cohérence entre `package.json`, `package-lock.json` éventuel et `bun.lock`.
- [ ] Exécuter `npm run lint` et traiter toutes les erreurs TypeScript.
- [ ] Exécuter `npm test` et traiter les échecs.
- [ ] Ajouter les tests des parcours critiques et règles métier financières.
- [ ] Ajouter les tests Firebase Emulator des règles Firestore.
- [ ] Ajouter les jobs lint/test/security à GitHub Actions avant le déploiement.
- [ ] Ajouter audit de dépendances et contrôle des vulnérabilités.
- [ ] Mesurer bundle, temps de démarrage, chargement des vues et coût des requêtes Firestore.

## 7. Documentation et configuration — P1

- [ ] Corriger les références historiques du README vers Multiclubs.
- [ ] Mettre à jour la section scripts : le script `test` existe dans `package.json` (`tsx --test src/utils/*.test.ts`).
- [ ] Préciser que `firestore.rules.test.ts` décrit les scénarios de sécurité et vérifier comment ils sont réellement exécutés.
- [ ] Documenter les variables de `.env.example`, notamment `GEMINI_API_KEY`, `FIREBASE_API_KEY` et `VITE_QR_PASS_SALT`.
- [ ] Vérifier qu'aucune clé privée ou secret serveur n'est embarqué dans le bundle client.
- [ ] Clarifier les dépendances à Firebase, OpenStreetMap/Nominatim/Overpass et Gemini.
- [ ] Documenter le déploiement des règles Firestore et la configuration des fournisseurs Auth.
- [ ] Vérifier licence, crédits, politique de confidentialité et conditions d'utilisation.

## 8. Constats / risques à traiter

1. **Documentation du mauvais dépôt :** le README de Pulseclub contient encore plusieurs URL et badges liés à Multiclubs.
2. **Base path documentaire incohérent :** le workflow compile avec `VITE_BASE_PATH=/Pulseclub/`, mais le README décrit encore `/Multiclubs/`.
3. **Documentation des tests périmée :** `package.json` déclare bien `"test": "tsx --test src/utils/*.test.ts"`, contrairement à l'affirmation actuelle du README.
4. **Écart sécurité à investiguer :** `security_spec.md` exige validation stricte, existence des parents et synchronisation atomique des adhésions aux groupes ; les règles inspectées semblent plus permissives sur ces points.
5. **Validation partielle uniquement :** le succès Actions #22 prouve l'installation et le build/deploy de ce commit, mais ne prouve pas le fonctionnement de tous les parcours, règles Firebase ou tests.
6. **Accès public non vérifié ici :** l'ouverture de l'URL Pages n'a pas pu être confirmée par l'outil de consultation ; tester dans un navigateur réel.

## 9. Historique de vérification

| Date | Vérification | Résultat |
|---|---|---|
| 2026-12-20 | Dépôt recherché dans le compte GitHub connecté | `Connacri/Pulseclub`, public, non archivé, branche par défaut `main` |
| 2026-12-20 | Recherche des branches | `main` uniquement dans les résultats |
| 2026-12-20 | Dernier commit | `a2d6affe2536c7b6062a3f7ccd6bc43d76639e6c` |
| 2026-12-20 | Workflow du dernier commit, push | Run #22 : succès |
| 2026-12-20 | Jobs du run #22 | `build` et `deploy` : succès |
| 2026-12-20 | Fichiers inspectés | README, package.json, vite.config.ts, index.html, workflow Pages, firestore.rules, firestore.rules.test.ts, security_spec.md, App.tsx, firestoreSync.ts, FirebaseContext.tsx, logic.test.ts, .env.example, tsconfig.json |
| 2026-12-20 | Création initiale de TASKS.md | À committer dans ce dépôt |

## 10. Journal des sessions

### 2026-12-20 — Identification du bon dépôt et audit initial

- Le dépôt cible est confirmé : `Connacri/Pulseclub`. L'ancien dépôt `Connacri/Multiclubs` n'est pas le dépôt de référence de ce registre.
- Le dépôt utilise `main` comme branche par défaut ; les résultats de recherche ne montrent aucune autre branche.
- Le workflow GitHub Actions #22 associé au dernier commit a réussi pour le build et le déploiement.
- Les incohérences du README, le décalage documentation/tests et les écarts potentiels entre spécification de sécurité et règles Firestore sont inscrits comme priorités.
- L'audit complet des parcours métier, règles et données reste ouvert.

## 11. Prochaine action obligatoire

**Corriger le README pour qu'il référence exclusivement Pulseclub, puis réaliser un audit ligne par ligne de `firestore.rules` contre `security_spec.md` et rendre exécutables les tests « Dirty Dozen ».** Ne pas ajouter de nouvelles fonctionnalités avant d'avoir clarifié les règles d'autorisation et la cohérence des données.

## 12. Procédure de reprise obligatoire

À chaque nouvelle session :
1. Lire `TASKS.md` avant toute intervention.
2. Vérifier le dernier commit de `main` et les derniers workflows GitHub Actions.
3. Vérifier les tâches annoncées comme terminées ; ne pas faire confiance au statut précédent sans preuve récente.
4. Reprendre la « Prochaine action obligatoire ».
5. Après chaque étape, mettre à jour les cases, constats, commits, tests et blocages.
6. Avant de terminer, actualiser le journal et définir une prochaine action concrète.
7. Effectuer tous les changements directement sur `main`, sans créer de branche.
8. **Maintenir la documentation utilisateur à chaque évolution :** toute modification, correction, amélioration ou nouvelle fonctionnalité qui change un écran, un parcours, une règle métier, un droit, un paramètre ou un comportement doit entraîner la mise à jour du ou des guides et tutoriels concernés dans le même chantier.
9. Mettre à jour également `docs/Guide_Utilisateur_PulseClub_NotebookLM.md` lorsqu'une modification affecte les explications générales, les procédures ou les limites décrites dans ce guide. Ajouter un tutoriel dédié lorsqu'une fonctionnalité ou un parcours nouveau le nécessite.
10. Les guides et tutoriels doivent rester alignés sur le comportement réellement livré : ne pas documenter une fonction non implémentée comme disponible. Mentionner les prérequis, les rôles autorisés, les étapes, les résultats attendus, les erreurs connues et les limites pertinentes.
11. Dans chaque tâche/PR/commit de modification fonctionnelle, inclure la documentation correspondante ou indiquer explicitement pourquoi aucune mise à jour n'est nécessaire. Vérifier les liens, captures et étapes décrites avant de clôturer la tâche.


### 2026-12-20 — Création du guide utilisateur NotebookLM

- Analyse de la révision `9ba0ea00abb55b4c37c5f73222c4d796094af136` : navigation, rôles, authentification Firebase, stockage local, synchronisation Firestore, tutoriels intégrés, principaux modules métier et règles Firestore.
- Création de `docs/Guide_Utilisateur_PulseClub_NotebookLM.md` : manuel utilisateur détaillé, procédures par module, formations par profil, FAQ, glossaire, limites de sécurité/synchronisation et prompts NotebookLM.
- Le guide recense les 45 entrées du centre de tutoriels comme base de couverture fonctionnelle, tout en distinguant les descriptions des fonctionnalités dont le comportement doit être testé.
- Commit du guide : `1edbb3a813e02ca15362fefcd3455b21bd73ad3d`.
- Vérification GitHub Actions de ce commit à effectuer après la mise à jour du registre.


### 2026-12-20 — Règle permanente de synchronisation documentation / produit

- Ajout à la procédure de reprise obligatoire : chaque modification, correction, amélioration ou fonctionnalité qui change l'interface, les parcours, les règles métier, les droits, les paramètres ou le comportement doit entraîner la mise à jour des guides et tutoriels concernés.
- Le guide NotebookLM `docs/Guide_Utilisateur_PulseClub_NotebookLM.md` doit lui aussi être actualisé dès qu'une évolution affecte son contenu ; créer un tutoriel dédié si un nouveau parcours le justifie.
- La documentation doit refléter le comportement réellement livré, et être vérifiée avant clôture de chaque tâche.


## 11. Audit statique approfondi des règles Firestore — 2026-12-20

**Périmètre vérifié :** `firestore.rules`, `security_spec.md`, `firestore.rules.test.ts`, `package.json`, `src/lib/firestoreSync.ts` et les modèles `src/types/pulseclub.ts`.

**État :** audit statique terminé ; aucune règle n'a été modifiée. Les constats ci-dessous sont des écarts vérifiés dans le code, pas encore des exploits reproduits dans l'émulateur. Ne pas considérer la sécurité comme validée.

### Écarts critiques / élevés constatés

1. **Absence des validateurs de schéma prescrits (P0).** La spécification exige des helpers `isValid[Entity]`, des allowlists de champs, des types, des limites de longueur/taille, des regex d'identifiants et des horodatages serveur pour chaque création/mise à jour. Aucun de ces validateurs génériques n'apparaît dans les règles actuelles. Plusieurs collections acceptent donc des documents sans validation structurelle suffisante.
2. **Création de groupes sans contrôle du club parent (P0).** `groups/{groupId}` autorise la création par un utilisateur vérifié qui s'attribue `creatorUid`, sans vérifier `clubId` ni l'existence de `clubs/{clubId}`. Le scénario Dirty Dozen 11 est donc susceptible d'être autorisé.
3. **Adhésion à un groupe sans contrôle du parent ni synchronisation atomique (P0).** `groups/{groupId}/memberships/{memberUid}` autorise `create` si l'utilisateur est vérifié et que l'ID du document correspond à son UID. Il n'y a ni vérification explicite de l'existence du groupe, ni `getAfter()` contrôlant la mise à jour de `memberCount`. Le scénario 12 est susceptible d'être autorisé. Le client doit utiliser une transaction/batch cohérent, mais la règle doit également imposer l'invariant.
4. **Création de feedback sans validation du club parent (P0).** `feedbacks/{id}` vérifie l'auteur et le statut initial, mais ne vérifie pas `clubs/{clubId}` et ne valide pas le schéma ni les timestamps.
5. **Création d'inscription sans validation du club parent (P0).** `enrollments/{id}` vérifie l'identité et le statut initial, mais pas l'existence du club référencé ni le schéma. À rapprocher du master gate de `security_spec.md`.
6. **Mutation des groupes trop permissive (P0).** Le créateur vérifié peut modifier tous les champs du groupe ; aucun découpage des champs modifiables ni protection des champs calculés/administratifs n'est appliqué.
7. **Votes de club modifiables par tout compte vérifié (P0/P1).** `club_votes` autorise `create, update: if isVerified()` sans vérifier propriétaire, identité du votant, cible, unicité ou champs modifiables.
8. **Contenus communautaires publics modifiables par des tiers (P1).** Pour `social_beacons`, `moonshot_votes`, `friction_pins` et certaines branches de `trust_items` / `minute_offers`, le test `resource.data.isPublic == true` permet à tout utilisateur vérifié de modifier le document, sans limiter les champs ni vérifier le propriétaire. Risque de falsification/suppression logique de contenus publics.
9. **Commandes : modification de statut insuffisamment contrainte (P0).** Un vendeur vérifié peut changer `status` via une allowlist d'un seul champ, mais aucune transition autorisée, aucun statut source/cible ni vérification du paiement n'est imposé par la règle. L'acheteur peut créer une commande avec des champs arbitraires et sans contrôle des prix/quantités/produits.
10. **Publicités : mutations propriétaire trop larges (P1).** Le propriétaire peut modifier tout champ tant que `status` reste inchangé ; cela ne protège pas les champs financiers, compteurs, dates, prix, ciblage ou contenu validé. Après refus (`refusee`), la règle ne bloque pas explicitement les modifications du propriétaire, contrairement à la spécification.
11. **Profils et catalogues : propriété/champs insuffisamment protégés (P1).** `role_profiles` permet au propriétaire de modifier presque tout champ (seule la valeur `role == admin` est interdite). `catalog_items` autorise au propriétaire une mise à jour sans allowlist, même pour les champs sensibles comme propriétaire, prix ou visibilité.
12. **Règles de création trop permissives sur plusieurs collections (P1).** `members`, `coaches`, `catalog_items`, `groups`, `club_votes`, `social_beacons`, `karma_gifts`, `moonshot_votes`, `friction_pins`, `trust_items`, `minute_offers`, `skill_barter` et `mood_checkins` ne disposent pas de validateurs complets des champs entrants. La création de certains documents n'exige pas non plus systématiquement une adresse e-mail vérifiée.
13. **Suppression de compte utilisateur (P1 — décision métier requise).** `users/{userId}` autorise le propriétaire à supprimer le document utilisateur, mais les sous-documents privés et documents métier associés ne sont pas supprimés automatiquement par les règles Firestore. Il faut définir un parcours de suppression/archivage cohérent et éviter les données orphelines.

### Contrôle des tests et de l'outillage

- `firestore.rules.test.ts` exporte un tableau de scénarios (`DIRTY_DOZEN_CASES`) ; il ne contient pas de tests exécutables ni d'initialisation de Firebase Emulator / `@firebase/rules-unit-testing`.
- Le tableau comprend 16 cas (les 12 cas initiaux et 4 cas supplémentaires), alors que `security_spec.md` ne documente que les 12 cas initiaux.
- Le script npm `test` exécute uniquement `tsx --test src/utils/*.test.ts` ; il ne cible pas `firestore.rules.test.ts`.
- Les dépendances visibles dans `package.json` ne déclarent ni `@firebase/rules-unit-testing` ni `firebase-tools`. La suite de sécurité n'est donc pas démontrée comme exécutable par le dépôt à ce stade.
- Les cas 3, 4, 5, 6, 11 et 12 ne sont pas garantis bloqués par les règles actuelles, car les contrôles attendus (allowlist, timestamp, regex, limite, parent, getAfter) sont absents. Il faut les reproduire dans l'émulateur avant toute conclusion définitive sur le résultat effectif.

### Plan de remédiation — ordre obligatoire

- [ ] **S0 — Établir une suite exécutable** : installer/configurer Firebase Emulator Suite et `@firebase/rules-unit-testing`, transformer les 16 scénarios descriptifs en tests réels, ajouter des cas positifs et négatifs par rôle et collection.
- [ ] **S1 — Formaliser les schémas réels** : extraire les champs réellement écrits par `firestoreSync.ts` et les types TypeScript ; ne pas inventer d'allowlist qui casserait les flux légitimes.
- [ ] **S2 — Implémenter les validateurs** : types, champs autorisés, longueurs, tableaux bornés, IDs, URL HTTP(S)/chemins relatifs, montants et `request.time` pour les timestamps serveur.
- [ ] **S3 — Corriger les relations** : existence du club parent pour feedbacks, groupes et inscriptions ; existence du groupe et `getAfter()` pour l'adhésion/désadhésion avec synchronisation de `memberCount`.
- [ ] **S4 — Verrouiller les transitions métier** : feedbacks terminaux, inscriptions réservées à la modération admin, annonces refusées, commandes/paiements, votes et contenus communautaires.
- [ ] **S5 — Restreindre chaque update** : `affectedKeys().hasOnly(...)`, propriétaire et rôle, champs immuables, transitions source/cible et contrôles anti-auto-attribution.
- [ ] **S6 — Exécuter toute la suite** : Dirty Dozen + tests de non-régression positifs ; aucune modification de règles ne doit être déployée si un test est rouge.
- [ ] **S7 — Mettre à jour les guides** : documenter les règles finales, les rôles, les commandes d'émulateur, les scénarios et les procédures de déploiement dans le guide NotebookLM et les guides techniques.

### Fichiers de référence et empreintes au moment de l'audit

| Fichier | SHA observé |
|---|---|
| `firestore.rules` | `c612f547baf9abab743ab541ce6e20b521dd4d9c` |
| `security_spec.md` | `40934c4c259f39b90f25d40a8ec32ae13b1aef92` |
| `firestore.rules.test.ts` | `c28e4117fffe8c7fa2980361d7d2fd493e91a31e` |
| `package.json` | `b553c22348ba2053ce255896349cba62edaaf771` |
| `src/lib/firestoreSync.ts` | `95cd83977398f26b168f6284db9669f9ee8ae6be` |
| `src/types/pulseclub.ts` | `28f576cacf543ae784d7dda4b81a449a94f602fe` |

**Décision de sécurité :** ne pas modifier les règles en aveugle. La suite d'émulateur et la cartographie exacte des écritures applicatives sont des prérequis à la correction, afin de préserver les parcours métiers tout en fermant les accès excessifs.


### 2026-12-20 — Reprise, audit Firestore et correction README

- Reprise sur `main` exclusivement ; aucun changement de branche.
- Audit statique approfondi des règles Firestore et comparaison avec `security_spec.md`, les 16 scénarios de `firestore.rules.test.ts`, `firestoreSync.ts` et les types métier.
- Résultats détaillés, niveaux de priorité et plan de remédiation ajoutés à la section 11 de ce registre. Aucune règle de sécurité n'a été modifiée ; les tests Emulator restent un prérequis.
- Correction du README : 15 références historiques détectées à la première lecture ; liens du dépôt, de l'application Pages, badges et commandes corrigés vers Pulseclub. Une nouvelle lecture confirme l'absence de références opérationnelles `Connacri/Multiclubs` ou `/Multiclubs/` dans README.
- Guide NotebookLM contrôlé : aucune ancienne URL de dépôt/Pages à corriger ; son contenu reste cohérent avec le nom PulseClub.
- Commits : audit TASKS `e406e0dd1800fddd9a5eeaa3bd2f8734c71b82f5` ; README `fc16def300e7a6d71773e60992a600b19b397e8f`.
- À poursuivre : recherche globale des anciennes références dans les autres fichiers, suite de tests Firestore exécutable, cartographie des écritures, puis remédiation progressive et mise à jour du guide à chaque changement.


### 2026-12-21 — Décision produit : catalogue dynamique des disciplines

- Décision confirmée : les disciplines ne doivent jamais être codées en dur.
- Leur création et leur administration doivent être disponibles dans le profil Founder associé au compte autorisé `forslog@gmail.com`.
- Firestore devient la source centrale du catalogue ; les clubs sélectionnent les disciplines actives sans pouvoir administrer le catalogue global.
- Ajout d'un chantier dédié dans l'audit fonctionnel : schéma, droits, intégration à tous les modules, migration des données existantes, tests et documentation.
- Aucun changement applicatif ni déploiement n'est déclaré à ce stade ; l'implémentation reste à réaliser et à vérifier.

### 2026-12-21 — Exigence renforcée : migration Firestore et gestionnaire Founder exhaustif

**Décision produit confirmée :** les données métier configurables actuellement codées en dur doivent être migrées vers Firestore. Le Founder doit disposer d'un espace d'administration avec des pages dédiées de création et de modification, et de listes couvrant toutes les données existantes pertinentes de PulseClub. Les listes doivent être chargées progressivement (lazy loading), sans charger toute la base au premier affichage.

#### Périmètre de migration

- [ ] Inventorier toutes les constantes/options métier dans les types, seeds, fichiers data, utilitaires, composants, formulaires, filtres, validations, calculs, rapports et valeurs de secours.
- [ ] Classer chaque donnée avant migration : référentiel global Founder, configuration locale club, préférence utilisateur, donnée opérationnelle/transactionnelle, donnée de démonstration, constante technique ou règle de sécurité.
- [ ] Migrer vers Firestore les référentiels métier configurables : disciplines, formules/modèles d'abonnement, catégories de caisse, moyens de paiement, types d'événements et de réservations, formats/règles de tournoi, badges, défis, récompenses, règles de fidélité, services, catégories/produits/unités, types/statuts de commande et autres listes de sélection identifiées par l'audit.
- [ ] Garder dans le code uniquement les constantes techniques indispensables, les invariants de calcul et les garde-fous de sécurité ; ne jamais rendre une permission sensible configurable au seul moyen d'une valeur client.
- [ ] Séparer explicitement référentiels globaux et surcharges/configurations propres à chaque club. Une modification d'un club ne doit jamais affecter un autre club.
- [ ] Préserver les valeurs historiques dans les opérations déjà créées (libellés/identifiants historiques) ; désactiver ou archiver plutôt que supprimer les éléments utilisés.
- [ ] Créer une migration initiale idempotente : import des valeurs historiques, identifiants stables, détection des doublons, version de schéma et rapport de migration. Ne jamais écraser les données réelles ou les modifications déjà faites par Founder/club.

#### Espace Founder — pages et listes

- [ ] Créer un tableau de bord Founder et une page dédiée par famille de référentiels ; chaque page propose liste, détail, création, édition, activation/désactivation et archivage/restauration selon le type.
- [ ] Inclure les référentiels globaux et, dans un espace distinct et autorisé, les paramètres et données de chaque club ; rendre le périmètre (global/club) visible dans chaque vue.
- [ ] Fournir une vue d'inventaire des collections/données existantes avec recherche, filtres, tri, pagination et compteurs ; ne pas se limiter aux seuls éléments actifs ni aux valeurs seed.
- [ ] Implémenter le chargement paresseux côté Firestore avec pagination par curseur (limit + startAfter), chargement au défilement ou bouton « Charger plus », états de chargement/erreur/vide, et requêtes bornées. Éviter getDocs(collection) sans limite pour les listes volumineuses.
- [ ] Prévoir recherche/filtrage côté serveur ou stratégie indexée adaptée ; ne pas prétendre que la recherche est exhaustive si elle ne porte que sur la page déjà chargée.
- [ ] Ajouter historique des changements/audit trail (acteur, date serveur, action, ancienne/nouvelle valeur, portée) et confirmations pour actions sensibles.
- [ ] Les données transactionnelles (membres, paiements, réservations, commandes, présences, etc.) sont consultables dans des vues Founder autorisées, mais ne deviennent pas des référentiels modifiables librement. Toute correction doit respecter les règles métier et laisser une trace.

#### Sécurité et architecture

- [ ] Vérifier l'identité Founder depuis une source d'autorité fiable (custom claims ou document de rôle protégé) ; l'email côté interface ne suffit pas à autoriser les opérations.
- [ ] Définir les règles Firestore pour lecture globale Founder, écriture de référentiels globaux, lecture des données par club et opérations limitées aux administrateurs de ce club.
- [ ] Protéger les rôles, permissions, paiements, soldes et journaux : pas de modification arbitraire depuis un CRUD générique.
- [ ] Créer des services typés communs pour lecture paginée, écoute temps réel si nécessaire, validation, écriture et archivage ; gérer les erreurs, l'absence de réseau et le cache local sans écraser Firestore.
- [ ] Définir les index Firestore requis et documenter leur déploiement.

#### Tests et documentation

- [ ] Tester pagination sans doublon/perte, tri stable, filtres, recherche, gros volumes, reprise réseau, droits Founder/non-Founder et isolation stricte entre clubs.
- [ ] Tester migration idempotente, compatibilité des anciens enregistrements et absence de perte des historiques.
- [ ] Mettre à jour types, services, formulaires consommateurs et règles Firestore en cohérence ; rechercher les anciennes constantes restantes.
- [ ] Mettre à jour le guide NotebookLM, les tutoriels Founder et les guides des modules impactés à chaque livraison.
- [ ] Build, lint, tests unitaires et tests Firestore Emulator obligatoires avant toute annonce de mise en production.

**État au moment de cette décision :** exigence et plan ajoutés à la documentation. L'audit du code montre déjà des unions métier dans src/types/pulseclub.ts, des valeurs seed dans src/data/seedData.ts, des valeurs de repli dans src/lib/firestoreSync.ts et des référentiels Firestore partiels (catalog_items, role_profiles). Aucune migration globale ni page Founder complète n'est encore implémentée ou déployée. L'inventaire doit continuer sur l'ensemble des composants et consommateurs avant de déclarer le chantier terminé.
### Implémentation initiale — console Founder Firestore (2026-12-21)

- [x] Ajouter une première page Founder « Données & Référentiels » avec familles de référentiels globales.
- [x] Ajouter création, édition, désactivation et restauration d'éléments dans Firestore.
- [x] Ajouter pagination paresseuse par curseur Firestore (25 éléments par lot) et chargement explicite de la suite.
- [x] Ajouter journal append-only des actions de création, modification, archivage et restauration.
- [x] Réserver l'entrée de navigation et les règles Firestore au Founder principal.
- [ ] Migrer les constantes et listes déjà consommées par les formulaires vers ces collections ; conserver compatibilité et fallback contrôlé pendant migration.
- [ ] Ajouter les vues paginées d'inventaire des données opérationnelles existantes (clubs, profils, adhérents, paiements, réservations, commandes, etc.) avec actions métier dédiées.
- [ ] Ajouter recherche et filtres serveur complets, index Firestore, tests Emulator et tests de gros volumes.
- [ ] Vérifier le build TypeScript et le déploiement des règles Firestore avant mise en production.

**Limite de cette première livraison :** les collections globales sont créées à la demande par les formulaires Founder. Les référentiels actuels codés en dur ne sont pas encore migrés automatiquement et les listes des autres collections opérationnelles ne sont pas encore toutes présentes dans l'inventaire. Ne pas supprimer les anciennes constantes tant que chaque consommateur n'a pas été migré et testé.

 
### Migration initiale des référentiels — disciplines et abonnements (2026-12-21)
- [x] Ajouter une action Founder d'import initial des disciplines et formules historiques vers `platform_catalogs`.
- [x] Utiliser des identifiants déterministes pour les disciplines et les formules.
- [x] Préserver strictement tout document déjà présent : l'import vérifie l'existence avant création et ne met jamais à jour un élément existant.
- [x] Enregistrer les métadonnées structurées utiles des formules (durée, prix indicatif, devise, portée multi-clubs, cours inclus).
- [x] Importer également les moyens de paiement et les types/formats d'événements historiques connus.
- [x] Tracer chaque création d'import dans le journal d'audit Founder.
- [ ] Vérifier la compilation et les règles Firestore sur un environnement Firebase de test avant toute activation en production.
- [ ] Raccorder les écrans de création/édition de clubs, adhérents, coachs, événements et tournois au catalogue Firestore.
- [ ] Remplacer les chaînes de discipline par des IDs stables dans les modèles et données historiques ; prévoir une migration réversible et conserver l'affichage des anciens libellés.
- [ ] Ne pas retirer les constantes historiques tant que tous les consommateurs et les parcours hors ligne ne sont pas migrés et testés.


### Consommation du catalogue disciplines — première intégration (2026-12-21)
- [x] Ajouter un hook de lecture du catalogue global des disciplines depuis Firestore.
- [x] Conserver les disciplines historiques en fallback hors ligne et les fusionner aux valeurs distantes pour ne pas rendre les anciens clubs/dossiers impossibles à éditer.
- [x] Raccorder le formulaire de création/modification des clubs à ce catalogue.
- [x] Autoriser la lecture des référentiels aux utilisateurs authentifiés vérifiés ; conserver toutes les écritures réservées au Founder principal.
- [ ] Déployer les règles Firestore après revue et test sur projet Firebase de test.
- [ ] Étendre le hook et le raccordement aux plannings, tournois, extras, suivi, profils et formulaires coachs.
- [ ] Ajouter une proposition de nouvelle discipline par un club avec validation Founder avant publication globale.
- [ ] Ajouter des tests de règles Firestore (lecture vérifiée, refus anonyme, refus d'écriture non-Founder) et tests UI hors ligne.


## 2026-12-21 — Navigation mobile, barre inférieure et dialogues

- [/] Corriger le dock inférieur sur les petits écrans : largeur fluide, prise en compte des encoches latérales, éléments flexibles sans largeur minimale excessive et bouton central réduit.
- [/] Réserver un espace inférieur stable au contenu principal pour éviter que les actions de page soient masquées par la barre fixe et la zone système Android.
- [/] Adapter les dialogues en feuille mobile à la hauteur dynamique du viewport et aux safe areas haut/bas ; conserver une zone de contenu défilable.
- [ ] Vérifier visuellement sur appareils réels (320, 360, 390 et 430 px), Android avec navigation gestuelle et clavier ouvert.
- [ ] Vérifier les vues client, admin, club, coach, extra et visiteur ainsi que les formulaires longs et dialogues avec boutons en bas.
- [ ] Ajouter des tests UI de non-chevauchement / navigation accessible si l'infrastructure E2E est disponible.

**Précaution :** le dock mobile n'est pas rendu dans les dialogues modaux prioritaires (z-index inférieur). Les boutons d'un dialogue doivent rester accessibles par défilement dans son propre conteneur ; ne pas augmenter le z-index du dock au-dessus des modales.


## 2026-12-21 — Correction des permissions « Famille de données »

- [x] Autoriser la lecture des seules métadonnées globales aux utilisateurs authentifiés, même si l'e-mail n'est pas encore vérifié.
- [x] Conserver les écritures du catalogue réservées au Founder principal vérifié.
- [x] Rafraîchir le profil et le jeton Firebase avant les opérations Founder.
- [x] Clarifier le message d'erreur lorsque les règles Firestore ne sont pas publiées.
- [x] Ajouter des cas de référence : lecture connectée, refus anonyme et refus d'écriture non-Founder.
- [x] Configurer Firebase CLI pour cibler explicitement la base Firestore nommée PulseClub.
- [ ] Publier les règles sur le projet Firebase et confirmer les accès réels avec le compte Founder.
- [ ] Exécuter les tests d'émulateur et vérifier les rôles non-Founder.

**Déploiement requis :** GitHub Pages ne publie pas les règles Firestore. Après authentification Firebase CLI, exécuter `firebase deploy --only firestore:rules --project resonant-botany-0drm3`. Cible : base `ai-studio-multiclubs-6c5e6674-01b7-411f-8eac-23dd9ab7c3ec`.


## 2026-12-21 — Création d'adhérent et vocabulaire Cloud

- [x] Protéger le formulaire d'adhésion contre une liste de formules vide, absente ou contenant un prix/durée invalide.
- [x] Utiliser une formule de secours valide lorsque les données locales historiques n'ont pas encore de formule.
- [x] Garantir qu'une formule existante est choisie avant le calcul du paiement et l'enregistrement de l'adhérent.
- [x] Remplacer les mentions techniques visibles dans les écrans par le vocabulaire « Cloud ».
- [ ] Valider le parcours complet avec formules vides, espèces et carte prépayée.
- [ ] Auditer tous les textes UI, traductions et messages d'erreur pour supprimer les noms de fournisseurs techniques affichés.

**Règle UI :** utiliser exclusivement « Cloud », « synchronisation Cloud », « compte Cloud » et « espace Cloud » dans les boutons, toasts, erreurs, aides et tutoriels visibles. Les identifiants techniques internes ne sont pas affichés.

- [x] Harmoniser les textes visibles du gestionnaire de référentiels : aucune mention du nom du fournisseur technique dans les boutons ou messages d'erreur.

- [x] Normaliser les erreurs de connexion et de profil avant affichage : les messages bruts ne doivent pas révéler le nom des services techniques.
- [x] Remplacer également les mentions de base temps réel dans la présentation publique par « Cloud synchronisation ».


## 2026-12-21 — Sécurisation du formulaire Inscriptions & Assurance

- [x] Valider les formules d'abonnement avant de les afficher dans le formulaire d'inscription.
- [x] Écarter les formules incomplètes, avec prix non numérique/négatif ou durée invalide.
- [x] Utiliser les formules standard comme solution de secours lorsque le catalogue local est absent ou vide.
- [x] Recalculer une sélection effective valide si la formule conservée dans l'état du formulaire n'est plus disponible.
- [x] Bloquer l'envoi si aucune formule exploitable n'est disponible et transmettre l'identifiant effectif au dossier.
- [x] Sécuriser également l'affichage des attestations pour les anciennes bases sans catalogue valide.
- [ ] Tester inscription standard, compte adhérent avec formule historique, catalogue vide, formule mal formée et génération d'attestation.
- [ ] Relancer build, lint et tests après intégration.

**Règle de compatibilité :** ne pas réécrire les tarifs ou les formules historiques des dossiers existants ; le fallback sert à permettre la saisie et l'affichage, pas à modifier rétroactivement les données métier.

- [x] Aligner la validation métier centrale de création et de renouvellement sur les formules valides affichées, avec fallback standard lorsque le catalogue local est absent ou vide.

---

## 8. Directive de réalisation — ordre de clôture

**Directive validée le 21 décembre 2026 :** réaliser tous les chantiers fonctionnels, données, expérience, documentation, qualité, PWA et cartographie avant de reprendre le chantier sécurité. La sécurité reste ouverte et constitue la dernière phase ; ne pas modifier les règles de sécurité en parallèle sauf correction urgente bloquant une fonctionnalité ou exposant immédiatement des données.

- [ ] Reprendre l'audit fonctionnel et convertir chaque constat en tâche vérifiable.
- [ ] Achever la console Founder et les référentiels Firestore centralisés.
- [ ] Remplacer les listes métier codées en dur par des référentiels Firestore lorsque leur nature est administrable.
- [ ] Généraliser l'autocomplétion dans les champs pertinents : suggestions d'abord depuis Firestore/cache local ; requêtes Firestore bornées uniquement en cache miss ; création contrôlée si aucun résultat et si le rôle l'autorise.
- [ ] Mettre en place un cache partagé, persistant et invalidable : TTL, version, déduplication, pagination, limite de résultats, invalidation après mutation et mode hors ligne. Éviter les lectures répétées à chaque frappe ou ouverture de formulaire.
- [ ] Préserver les champs libres qui correspondent à une vraie saisie libre ; ne pas transformer chaque texte en référentiel.
- [ ] Produire et intégrer des illustrations originales cohérentes avec l'identité PulseClub dans les états vides, onboarding, aide, catégories et pages publiques où elles améliorent l'expérience.
- [ ] Ouvrir et terminer le chantier OpenStreetMap décrit dans docs/chantiers/OSM_Migration.md.
- [ ] Après chaque évolution, mettre à jour README, guides concernés, tutoriels et guide NotebookLM dans le même lot.
- [ ] Exécuter build, lint, tests et contrôles de déploiement après chaque lot ; consigner les preuves.
- [ ] Quand tous les chantiers non sécurité sont vérifiés, reprendre l'audit sécurité complet, règles Firestore, Firebase Emulator et contrôles CI. La sécurité est la dernière phase et reste un prérequis à toute déclaration de mise en production sûre.

### 8.1 Chantier cartographique OpenStreetMap

- [x] Inventorier les principaux usages Google Maps/Places dans les composants cartographiques, formulaires et configuration.
- [x] Remplacer les cartes de localisation des clubs par un fond OpenStreetMap avec attribution et marqueur de coordonnées.
- [x] Remplacer la carte publique des clubs par OpenStreetMap ; la liste des clubs permet de sélectionner le lieu affiché.
- [x] Remplacer la découverte Google Places par une recherche d'équipements sportifs via OpenStreetMap Overpass.
- [x] Remplacer l'autocomplétion Google Places par Nominatim avec temporisation, cache persistant et limitation de fréquence.
- [x] Corriger le prédicat de recherche textuelle Overpass qui bloquait la compilation du module de découverte sportive.
- [x] Ajouter cache Overpass de 7 jours, déduplication des requêtes et limitation des appels.
- [x] Supprimer APIProvider, les gestionnaires de quotas Google Maps, la dépendance @vis.gl/react-google-maps, les types Google Maps et VITE_GOOGLE_MAPS_API_KEY.
- [x] Préserver les coordonnées latitude/longitude ; conserver googlePlaceId uniquement comme champ historique de compatibilité.
- [x] Mettre à jour README, guide NotebookLM et tutoriel de découverte.
- [ ] Vérifier les parcours cartographiques réels sur mobile, desktop et GitHub Pages ; contrôler attribution, cache, erreurs réseau et qualité des résultats.
- [ ] Exécuter build, lint et tests, corriger tous les échecs et vérifier le déploiement avant clôture.
- [ ] Évaluer la nécessité d'une carte Leaflet auto-hébergée si l'expérience d'intégration OSM par iframe ne suffit pas (sélection par clic et affichage simultané de plusieurs marqueurs).

### 8.2 Autocomplétion et cache Firestore transversaux

- [x] Cartographier et raccorder une première série de champs d'entités/référentiels (club, coach, adhérent, salle, visiteur et discipline).
- [x] Créer le composant réutilisable AutocompleteField basé sur le datalist natif : saisie libre conservée, suggestions facultatives et accessibilité clavier native.
- [x] Lire d'abord les données déjà chargées depuis le snapshot local synchronisé avec Firestore ; aucune lecture Firestore par frappe.
- [x] Utiliser les données locales persistées par la base IndexedDB existante pour réafficher rapidement les suggestions déjà synchronisées.
- [x] Séparer les suggestions membres, coachs, salles et pass extras par club dans les formulaires concernés.
- [x] Réactualiser les suggestions à partir des données d'écran lorsque le snapshot local est modifié.
- [ ] Ajouter une recherche Firestore bornée en cache miss pour les entités absentes du snapshot local, sans lecture complète de collection.
- [ ] Définir les politiques de création de valeurs manquantes selon les rôles et référentiels ; conserver la saisie libre quand elle est appropriée.
- [ ] Tester les suggestions, les changements de club, les mises à jour du snapshot, le mode hors ligne et l'absence de lectures répétées.

### 8.3 Illustrations et identité visuelle

- [ ] Auditer les illustrations existantes et les écrans sans visuel.
- [ ] Définir une direction artistique cohérente avec l'identité PulseClub et les composants existants.
- [ ] Produire des assets optimisés, responsives et accessibles, avec poids maîtrisé et textes alternatifs.
- [ ] Intégrer les visuels dans états vides, onboarding, tutoriels, catégories et pages publiques pertinents.
- [ ] Éviter les illustrations décoratives dans les écrans financiers/denses si elles nuisent à la lisibilité.
- [ ] Mettre à jour le guide de style et les tutoriels concernés.

### 8.4 Dernière phase — sécurité reportée

- [ ] Reprendre l'intégralité de P0.2 et des scénarios Dirty Dozen.
- [ ] Réconcilier firestore.rules, security_spec.md et firestore.rules.test.ts.
- [ ] Tester les rôles et l'isolation multi-clubs avec Firebase Emulator.
- [ ] Vérifier permissions, données privées, mutations financières, modération et transitions d'état.
- [ ] Exécuter tests positifs/négatifs, intégrer les contrôles CI et documenter les résultats.