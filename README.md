# PulseClub — Gestion Multi-Clubs

<p align="center">
  <img src="docs/assets/pulseclub-banner.svg" alt="PulseClub — Gestion Multi-Clubs" width="100%" />
</p>

<p align="center">
  <a href="https://connacri.github.io/Multiclubs/"><img src="https://img.shields.io/badge/🌐_Application-en_ligne-16b8a6?style=for-the-badge" alt="Application en ligne" /></a>
  <a href="https://github.com/Connacri/Multiclubs/actions/workflows/deploy-pages.yml"><img src="https://img.shields.io/github/actions/workflow/status/Connacri/Multiclubs/deploy-pages.yml?branch=main&style=for-the-badge&label=Build%20%26%20Deploy" alt="Build et déploiement" /></a>
  <a href="https://github.com/Connacri/Multiclubs"><img src="https://img.shields.io/github/last-commit/Connacri/Multiclubs/main?style=for-the-badge&label=Dernier%20commit" alt="Dernier commit" /></a>
  <a href="https://github.com/Connacri/Multiclubs"><img src="https://img.shields.io/github/repo-size/Connacri/Multiclubs?style=for-the-badge&label=Taille%20du%20repo" alt="Taille du dépôt" /></a>
</p>

<p align="center">
  <strong>🏟️ Clubs · 👥 Adhérents · 📅 Planning · 💳 Paiements · 🏆 Tournois · 📈 Pilotage</strong>
</p>

**PulseClub** est une plateforme web de gestion et d’animation d’un réseau de clubs sportifs. Elle regroupe dans une seule application la gestion des établissements, des adhérents, des abonnements, des séances, des présences, des paiements, des tournois, des activités communautaires et des services proposés aux membres.

L’application est conçue pour un réseau multi-sites : les informations peuvent être consultées à l’échelle du réseau ou dans le périmètre d’un club selon le rôle et les droits accordés.

> Dépôt : [Connacri/Multiclubs](https://github.com/Connacri/Multiclubs)  
> Application : [PulseClub sur GitHub Pages](https://connacri.github.io/Multiclubs/)  
> Branche de référence : `main`

## ⚡ PulseClub en un coup d’œil

<table>
  <tr>
    <td align="center" width="33%">
      <h3>🏢 Multi-clubs</h3>
      Réseau centralisé, établissements, équipes et géolocalisation.
    </td>
    <td align="center" width="33%">
      <h3>🧑‍🤝‍🧑 Membres</h3>
      Adhésions, abonnements, dossiers, présences et fidélité.
    </td>
    <td align="center" width="33%">
      <h3>📆 Activités</h3>
      Cours, réservations, coachs, salles et calendrier.
    </td>
  </tr>
  <tr>
    <td align="center">
      <h3>💳 Finance</h3>
      Paiements, caisse, cartes prépayées et commandes.
    </td>
    <td align="center">
      <h3>🏆 Compétitions</h3>
      Tournois, tableaux, scores et classements.
    </td>
    <td align="center">
      <h3>🚀 Innovation</h3>
      Communauté, défis, coaching et Innovation Hub.
    </td>
  </tr>
</table>

<p align="center">
  <a href="#-fonctionnalités">Explorer les fonctionnalités</a> ·
  <a href="#-installation-et-développement">Installer le projet</a> ·
  <a href="#-architecture-technique">Voir l’architecture</a> ·
  <a href="https://connacri.github.io/Multiclubs/">Ouvrir PulseClub</a>
</p>

---

**PulseClub** est une plateforme web de gestion et d’animation d’un réseau de clubs sportifs. Elle regroupe dans une seule application la gestion des établissements, des adhérents, des abonnements, des séances, des présences, des paiements, des tournois, des activités communautaires et des services proposés aux membres.

L’application est conçue pour un réseau multi-sites : les informations peuvent être consultées à l’échelle du réseau ou dans le périmètre d’un club selon le rôle et les droits accordés.

> Dépôt : [Connacri/Multiclubs](https://github.com/Connacri/Multiclubs)  
> Application : [PulseClub sur GitHub Pages](https://connacri.github.io/Multiclubs/)  
> Branche de référence : `main`

---

## Sommaire

- [Objectifs](#-objectifs)
- [Profils et rôles](#-profils-et-rôles)
- [Fonctionnalités](#-fonctionnalités)
  - [Espace public](#1-espace-public)
  - [Tableau de bord et gestion du réseau](#2-tableau-de-bord-et-gestion-du-réseau)
  - [Clubs et géolocalisation](#3-clubs-et-géolocalisation)
  - [Adhérents et abonnements](#4-adhérents-et-abonnements)
  - [Préinscriptions et assurances](#5-préinscriptions-et-assurances)
  - [Planning et réservation des séances](#6-planning-et-réservation-des-séances)
  - [Présences et performances](#7-présences-et-performances)
  - [Tournois](#8-tournois)
  - [Paiements, cartes et caisse](#9-paiements-cartes-prépayées-et-caisse)
  - [Pass extras](#10-pass-extras-et-accès-occasionnels)
  - [Catalogue et commandes](#11-catalogue-et-commandes)
  - [Publicités et partenaires](#12-publicités-et-partenaires)
  - [Groupes et communauté](#13-groupes-et-communauté)
  - [Fidélité, badges et défis](#14-fidélité-badges-et-défis)
  - [Carnet d’entraînement](#15-carnet-d’entraînement-et-coaching)
  - [Innovation Hub](#16-laboratoire-d’innovation)
  - [Notifications et communication](#17-notifications-et-communication)
  - [Documents et impressions](#18-rapports-listes-et-impressions)
  - [Paramètres, langues et expérience](#19-paramètres-et-expérience-utilisateur)
- [Disciplines prises en charge](#-disciplines-sportives)
- [Architecture technique](#-architecture-technique)
- [Données et synchronisation](#-données-et-synchronisation)
- [Sécurité](#-sécurité)
- [Installation et développement](#-installation-et-développement)
- [Configuration](#-configuration)
- [Compilation et qualité](#-compilation-et-qualité)
- [Déploiement GitHub Pages](#-déploiement-github-pages)
- [Structure du dépôt](#-structure-du-dépôt)
- [État et limites à connaître](#-état-et-limites-à-connaître)

---

## 🎯 Objectifs

PulseClub vise à :

- Centraliser l’administration de plusieurs clubs et salles sportives.
- Simplifier les adhésions, renouvellements et encaissements.
- Donner aux membres un espace personnel pour suivre leurs activités.
- Faciliter l’organisation des cours, créneaux libres et compétitions.
- Encourager la pratique sportive grâce aux groupes, défis et récompenses.
- Mettre à disposition un catalogue de prestations et d’offres partenaires.
- Fournir aux responsables des indicateurs opérationnels et financiers.
- Proposer une expérience utilisable sur ordinateur, tablette et mobile.

## 👥 Profils et rôles

Le modèle applicatif distingue cinq rôles :

| Rôle | Utilisation principale |
|---|---|
| **Admin** | Administration générale, gestion du réseau et supervision des données. |
| **Club** | Gestion opérationnelle d’un établissement dans le périmètre autorisé. |
| **Coach** | Suivi des séances, présences, performances et accompagnement des adhérents. |
| **Client / Adhérent** | Consultation de son espace personnel, inscriptions, planning et services. |
| **Extra / Partenaire** | Profil destiné aux invités, visiteurs occasionnels et annonceurs partenaires. |

L’inscription publique permet de créer un compte adhérent, coach, responsable de club ou extra/partenaire. Le rôle administrateur n’est pas proposé comme rôle libre à l’auto-inscription.

Les droits effectifs doivent toujours être contrôlés côté Firebase/Firestore ; le choix d’un rôle dans l’interface ne constitue pas à lui seul une autorisation.

---

# ✨ Fonctionnalités

## 1. Espace public

Les visiteurs peuvent découvrir les informations publiées du réseau sans devoir ouvrir un compte :

- Accueil présentant PulseClub et ses contenus publics.
- Répertoire des clubs et carte du réseau.
- Consultation du catalogue public.
- Consultation des séances et créneaux publiés.
- Consultation des tournois.
- Consultation des annonces publicitaires actives.
- Ouverture du détail d’une annonce.
- Partage de liens et de tickets d’invitation.
- Accès à l’authentification pour rejoindre la plateforme.

Les annonces en attente, refusées ou en pause ne sont pas présentées comme des campagnes actives aux visiteurs.

## 2. Tableau de bord et gestion du réseau

Le tableau de bord administratif rassemble des indicateurs de pilotage, notamment :

- Revenus encaissés.
- Nombre d’adhérents actifs.
- Taux de présence.
- Solde des cartes prépayées actives.
- Indicateurs par club et par réseau.
- Graphiques et synthèses d’activité.
- Accès rapide aux principales opérations.
- Informations relatives aux groupes, âges, retours et tournois.

Les vues peuvent être filtrées selon le club sélectionné lorsque la fonctionnalité le prévoit.

## 3. Clubs et géolocalisation

Gestion des établissements du réseau :

- Création, consultation, modification et suppression d’un club.
- Nom, ville, adresse et coordonnées téléphoniques.
- Responsable du club et capacité.
- Disciplines proposées.
- Horaires habituels d’ouverture.
- Gestion des horaires spécifiques aux jours fériés.
- Image et logo du club.
- Coordonnées GPS (latitude/longitude).
- Identifiant Google Places lorsqu’il est disponible.
- Sélection ou ajustement de la position sur une carte.
- Carte des clubs et découverte géographique du réseau.
- Recherche de lieux pour faciliter l’ajout d’un établissement.

## 4. Adhérents et abonnements

Gestion du cycle de vie des membres :

- Création d’une fiche adhérent.
- Code adhérent unique.
- Coordonnées et contact d’urgence.
- Club de rattachement et disciplines pratiquées.
- Formule d’abonnement et dates de validité.
- Objectif hebdomadaire de séances.
- Notes internes et informations de profil.
- Recherche par nom, code, e-mail ou téléphone.
- Filtres par club et statut.
- Statuts : actif, expire bientôt, suspendu ou expiré.
- Renouvellement d’un abonnement.
- Suspension et réactivation.
- Calcul du taux de présence.
- Export de listes d’adhérents au format CSV.

Les formules de base modélisées sont mensuelle, trimestrielle, annuelle et multi-clubs. Les définitions de formule contiennent notamment la durée, le tarif, l’éligibilité multi-clubs et l’inclusion éventuelle de cours.

## 5. Préinscriptions et assurances

Un parcours d’inscription permet de constituer un dossier avant validation :

- Informations d’identité et coordonnées.
- Date de naissance, âge et genre.
- Contact d’urgence.
- Choix du club et des disciplines.
- Choix de la formule.
- Choix d’une couverture d’assurance.
- Téléversement des pièces justificatives.
- Capture ou import d’un selfie.
- Consentements relatifs aux données, au selfie, à l’assurance et au règlement du club.
- Référence de dossier.
- Suivi des statuts : en attente, en revue, validé ou refusé.
- Motif de refus et informations de révision.
- Attestation d’inscription après validation.

Les catégories de pièces prévues comprennent l’identité, le document médical, la photo et les justificatifs de résidence/assurance.

Les plans d’assurance présents dans le modèle sont : responsabilité civile de base, confort corporelle et premium compétition. Les garanties contractuelles réelles doivent être définies par l’organisme assureur ; l’application ne remplace pas le contrat d’assurance.

## 6. Planning et réservation des séances

Organisation des activités par club :

- Création de cours encadrés.
- Création de créneaux de pratique libre.
- Création de créneaux associés aux tournois.
- Affectation d’une discipline, d’un coach et d’une salle.
- Date, heure de début et heure de fin.
- Capacité maximale.
- Niveau : tous niveaux, débutant, intermédiaire ou avancé.
- Tarif éventuel pour les accès ponctuels.
- Inscription et désinscription d’un adhérent.
- Filtrage par club et discipline.
- Vue calendrier mensuelle.
- Calendrier horizontal et frise chronologique.
- Vue tableau des séances disponibles.
- Détection des conflits de salle et de coach.
- Vérification de la cohérence des horaires.
- Prise en compte des jours fériés et horaires particuliers.

Les séances publiées sont également exploitées dans l’espace membre et dans les vues publiques prévues à cet effet.

## 7. Présences et performances

Suivi de la fréquentation et de la progression sportive :

- Enregistrement des présences.
- Statuts présent, absent ou excusé.
- Date, club, discipline et heure de pointage.
- Association possible à une séance planifiée.
- Notes de suivi.
- Calcul du taux de présence.
- Détection des absences consécutives.
- Historique par adhérent.
- Évaluations de performance par discipline.
- Mesure, valeur, unité et score normalisé.
- Commentaire et coach évaluateur.
- Historique graphique des performances.

## 8. Tournois

Outils de création et de suivi des compétitions :

- Création d’un tournoi par club et discipline.
- Formats : élimination directe, poules puis élimination, championnat.
- Tableaux de 4, 8 ou 16 participants pour les formats à bracket prévus.
- Gestion des participants, clubs et adhérents.
- Têtes de série.
- Option de match pour la troisième place.
- Génération du tableau de compétition.
- Enregistrement des scores et détails de match.
- Propagation automatique du vainqueur vers le tour suivant.
- Gestion des exemptions (byes).
- Suivi des matchs en attente, prêts ou terminés.
- Références de standards sportifs internationaux.
- Suggestions de configuration selon la discipline.
- Frais d’inscription et dotation.
- Suivi du champion, finaliste et troisième.
- Consultation publique et partage du tournoi.

Les règles de score et formats proposés sont des aides de configuration ; l’organisateur doit confirmer le règlement officiel applicable à chaque compétition.

## 9. Paiements, cartes prépayées et caisse

### Paiements

- Journal des paiements.
- Catégories : abonnement, extra, recharge de carte, tournoi et publicité.
- Paiement en espèces ou par carte prépayée.
- Montant, date, opérateur et club.
- Numéro de reçu.
- Montant reçu et monnaie rendue lorsque le paiement est en espèces.
- Filtres par moyen de paiement.
- Justificatif imprimable.

### Cartes prépayées

- Émission d’une carte avec code unique.
- Association facultative à un adhérent.
- Solde et total rechargé.
- Recharge de carte.
- Débit lors des opérations compatibles.
- Blocage et déblocage.
- Date d’émission et date d’expiration.
- Dernière utilisation.
- Code QR associé à la carte.

### Caisse et clôture journalière

- Consultation des encaissements par date et club.
- Ventilation espèces / cartes prépayées.
- Synthèse par catégorie.
- Prise en compte des commandes du catalogue.
- Enregistrement d’une clôture journalière.
- Observations de caisse (écart, remise bancaire, etc.).
- Historique des clôtures.
- Impression des justificatifs disponibles.

## 10. Pass extras et accès occasionnels

Pour les visiteurs ou clients sans abonnement classique :

- Création d’un pass ponctuel.
- Accès facturé à la séance ou à l’heure.
- Choix du club et de la discipline.
- Quantité achetée et quantité consommée.
- Tarification unitaire et total.
- Paiement en espèces ou par carte prépayée.
- Suivi des pass actifs et consommés.
- Notes associées à l’accès.

## 11. Catalogue et commandes

Catalogue de produits et prestations proposés par les clubs ou partenaires :

- Catégories : abonnement, pack de séances, coaching, équipement, nutrition et événement.
- Fiche détaillée avec titre, description, prix et visuel.
- Offre liée à un club ou visible publiquement selon sa configuration.
- Création et modification d’offres selon les droits.
- Panier et ajustement des quantités.
- Passage de commande.
- Commande réglée par carte prépayée ou à encaisser en espèces selon le flux prévu.
- Reçu de commande avec QR code.
- Historique des commandes côté acheteur.
- Vue des commandes reçues côté vendeur.
- Mise à jour du statut : confirmée/prépayée, en attente d’espèces, encaissée/remise ou annulée.

La validation et le changement de statut d’une commande sont gérés par les actions prévues dans l’application et les transactions Firestore associées.

## 12. Publicités et partenaires

Espace de création et de gestion de campagnes :

- Création d’une annonce ou campagne sponsorisée.
- Nom de l’annonceur et type d’annonceur.
- Titre, résumé et description détaillée.
- Visuel, code promotionnel et informations de localisation.
- Lien cible, appel à l’action et coordonnées.
- Choix du public cible et de l’emplacement publicitaire.
- Tarification selon les formats définis dans la configuration.
- Paiement de la campagne selon les moyens proposés.
- États : en attente, active, en pause ou refusée.
- Modération des annonces.
- Motif de refus.
- Modification et suppression selon les droits.
- Recherche et filtres.
- Lien dédié et partage de l’annonce.
- Suivi des interactions/clics prévus par le module.
- Affichage des campagnes actives dans les espaces public et membre.

## 13. Groupes et communauté

Création de cercles sportifs et sociaux :

- Nom et description du groupe.
- Club et disciplines concernées.
- Centres d’intérêt.
- Politique de groupe : mixte, hommes ou femmes.
- Tranche d’âge minimale et maximale.
- Niveau sportif.
- Capacité maximale.
- Note de planning.
- Image de couverture.
- Sélection de membres et adhésion à un groupe.
- Suggestions de membres selon les critères démographiques et sportifs.
- Filtrage des groupes.
- Gestion des membres et des groupes selon le rôle.

## 14. Fidélité, badges et défis

### Fidélité

- Solde de points par adhérent.
- Récompenses échangeables contre des points.
- Historique des récompenses réclamées.
- Parrainage par code.
- Bonus et attribution de points par les rôles autorisés.

### Badges et niveaux

- Badges pour membres, coachs, clubs ou rôles.
- Paliers : bronze, argent, or, platine et légende.
- Points d’expérience associés.
- Progression et rang du membre.

### Défis inter-clubs

- Défis mensuels liés à l’assiduité.
- Défis de participation multi-clubs.
- Défis liés au catalogue et aux extras.
- Défi ambassadeur/parrainage.
- Récompenses en points.
- Classement des clubs.
- Classement des membres.

Les défis et classements sont calculés à partir des données d’activité disponibles dans l’application.

## 15. Carnet d’entraînement et coaching

- Plans d’entraînement par adhérent.
- Exercices, discipline, séries/répétitions et charge cible.
- Organisation par jour.
- Marquage des éléments terminés.
- Progression du plan.
- Records personnels (PR).
- Valeur, unité, date et notes du record.
- Notes et commentaires du coach.
- Historique des échanges de suivi entre coach et adhérent.

## 16. Laboratoire d’innovation

Le module Innovation Hub rassemble des expériences interactives et des outils complémentaires. Les panneaux présents dans le code comprennent notamment :

### Modules opérationnels

- **Matchmaking** : propositions de partenaires de jeu et compatibilité.
- **Heatmap & Happy Hour** : visualisation de l’occupation et configuration de périodes avantageuses.
- **Radar Rétention** : indicateurs de fidélisation.
- **Chrono Live** : chronomètre de séance.
- **Plan des terrains** : représentation des espaces et réservations.
- **PR Wrapped** : récapitulatif des records et performances.
- **Passeport Clubs** : progression et récompenses liées à la découverte du réseau.

### Expériences et concepts avancés

- Éco-Watts et pactes collectifs.
- Chimie de duo et récupération.
- Capsules temporelles et règles de tournoi mutantes.
- Créneaux Flash et audio 3D.
- Bourse du temps et troc de compétences.
- Météo biorhythmique.
- Tarif équitable.
- Symphonie sonore du club.
- Karma Fair-Play.
- Relais fantôme.
- Souffle collectif.
- Fenêtre d’Or.
- Coffre Confiance.
- Série avec Grâce.
- Silence Social.
- Vie du matériel et sas sensoriel.
- Radar des frictions.
- Vote de concepts (« Moonshots »).

Certains panneaux sont des concepts expérimentaux ou des démonstrations fonctionnelles locales. Leur présence dans l’interface ne signifie pas qu’ils sont tous reliés à un service externe ou à un équipement physique.

## 17. Notifications et communication

- Centre de notifications.
- Catégories : abonnement, paiement, absence, tournoi, carte et information.
- Niveaux de priorité normal, avertissement et urgent.
- Marquage individuel ou global comme lu.
- Annonces diffusées aux adhérents.
- Rappels intelligents liés aux événements suivis par le module.
- Demande d’autorisation de notifications navigateur lorsque disponible.
- Messages de retour, signalements, recommandations et suggestions.
- Réponses de l’administration.
- Suivi des statuts nouveau, en cours et résolu.

Les notifications navigateur nécessitent le support du navigateur et l’autorisation de l’utilisateur.

## 18. Rapports, listes et impressions

Génération de vues imprimables pour :

- Liste des adhérents (filtres par statut, genre et discipline).
- Feuille d’émargement avec cases de signature.
- Inscriptions et assurances.
- Groupes et effectifs.
- Paiements et cartes prépayées.
- Planning, salles et coachs.

Des reçus, QR codes et justificatifs sont également proposés dans les modules concernés. L’export CSV est disponible pour les listes d’adhérents.

## 19. Paramètres et expérience utilisateur

- Profil utilisateur et gestion du compte.
- Changement de rôle lorsque le contexte et les autorisations le permettent.
- Mode clair/sombre.
- Choix de la devise : DZD, EUR, MAD, CHF ou CAD.
- Paramètres d’alertes de solde et d’expiration.
- Club par défaut.
- Thèmes saisonniers et ambiance visuelle.
- Atmosphère illustrée et compagnon visuel activables.
- Assistant intuitif et palette de commandes.
- Tutoriel et centre d’aide intégré.
- Interface responsive avec navigation mobile.
- Installation PWA lorsque le navigateur le permet.
- QR codes et vues plein écran pour les passes et tickets.

### Langues

Les langues prévues dans le sélecteur sont :

- Français (FR)
- Arabe (AR, interface RTL)
- Anglais (EN)
- Espagnol (ES)
- Chinois (ZH)

La couverture des traductions peut varier selon les écrans et les contenus. Le français constitue la langue source des dictionnaires de traduction.

## 🏅 Disciplines sportives

Les disciplines référencées dans le modèle applicatif sont :

1. Musculation
2. CrossFit
3. Natation
4. Padel
5. Tennis
6. Boxe & MMA
7. Yoga & Pilates
8. Basket-ball

---

# 🧱 Architecture technique

| Couche | Technologie |
|---|---|
| Interface | React 19 |
| Langage | TypeScript |
| Build et serveur de développement | Vite 8 |
| Styles | CSS et Tailwind CSS 4 |
| Animations | Framer Motion |
| Graphiques | Recharts |
| Icônes | Lucide React |
| Authentification | Firebase Authentication |
| Base de données distante | Cloud Firestore |
| Stockage local navigateur | IndexedDB avec solution de repli localStorage |
| Cartographie | Composants Google Maps / Places (clé API requise pour les fonctions concernées) |
| Application installable | PWA |
| Hébergement cible | GitHub Pages |
| Automatisation | GitHub Actions |

L’application est une SPA React côté navigateur. Elle ne nécessite pas de serveur Node.js applicatif permanent pour servir l’interface statique publiée sur GitHub Pages. Firebase fournit les services distants utilisés par les fonctionnalités connectées.

## 🔄 Données et synchronisation

### Modèle métier

Le modèle central `PulseClubDatabase` regroupe notamment :

- Clubs et coachs.
- Formules et adhérents.
- Pass extras et cartes prépayées.
- Paiements et clôtures journalières.
- Événements, présences et performances.
- Tournois et jours fériés.
- Inscriptions et dossiers.
- Groupes, feedbacks et notifications.
- Annonces, catalogue et commandes.
- Points de fidélité, récompenses et parrainages.
- Plans d’entraînement, records et notes coach.
- Défis, famille, propositions de matchs et réservations.
- Modules expérimentaux d’innovation.
- Paramètres de l’application.

### Stockage local

Le module `localDb` utilise IndexedDB (base `pulseclub-local-db`) pour conserver un instantané local. Un mécanisme de repli utilise le stockage local du navigateur lorsque IndexedDB n’est pas disponible. Des migrations de version et des données initiales de démonstration sont prévues.

### Firebase / Firestore

Le projet utilise Firebase Authentication et une base Firestore dont l’identifiant est fourni par la configuration Firebase. Le code de synchronisation gère notamment les profils, clubs, membres, coachs, plannings, tournois, annonces, inscriptions, groupes, feedbacks, catalogue et commandes.

Les opérations critiques de commande et d’adhésion à un groupe utilisent des transactions ou écritures atomiques lorsqu’elles sont implémentées par le service correspondant.

> Le stockage local et Firestore sont deux couches distinctes. La disponibilité hors ligne d’une vue ou d’une donnée dépend du module et de son mécanisme de synchronisation ; ne pas considérer chaque opération comme automatiquement synchronisée hors ligne.

---

# 🔐 Sécurité

La sécurité repose sur Firebase Authentication et des règles Firestore dédiées.

Les principes présents dans `firestore.rules` et `security_spec.md` comprennent :

- Refus par défaut pour les chemins non explicitement autorisés.
- Contrôle de l’identité authentifiée.
- Vérification de l’administrateur à partir d’une source de confiance Firestore ou d’un compte administrateur initial vérifié.
- Isolation des informations privées des utilisateurs.
- Validation des champs autorisés, types, longueurs et identifiants.
- Contrôle des mutations autorisées selon l’état des enregistrements.
- Interdiction de l’auto-validation d’une annonce par son propriétaire.
- Protection des inscriptions et de leur validation.
- Vérification de l’existence du club parent pour les données liées.
- Cohérence atomique du nombre de membres d’un groupe.
- Refus des URL d’images en data URI et limitation des URL autorisées.

### Points de vigilance avant mise en production

- Déployer et tester les règles Firestore du projet Firebase réellement utilisé.
- Vérifier les fournisseurs de connexion activés dans Firebase Authentication.
- Vérifier les autorisations de chaque rôle sur un environnement de test.
- Restreindre les clés Google Maps aux API et domaines nécessaires.
- Ne jamais placer de secret serveur ou de clé privée dans le code client.
- Vérifier la conformité des traitements de données personnelles, selfies et documents médicaux avec la réglementation applicable.
- Mettre en place les sauvegardes et procédures de restauration de la base distante.
- Tester les quotas Firebase et les scénarios d’indisponibilité réseau.

Le fichier `.env.example` est un modèle de configuration et ne contient pas de valeurs secrètes.

---

# 💻 Installation et développement

## Prérequis

- Node.js 22 recommandé (la CI utilise Node 22).
- npm.
- Un navigateur moderne.
- Un projet Firebase configuré pour les fonctions cloud utilisées.

## Cloner le dépôt

```bash
git clone https://github.com/Connacri/Multiclubs.git
cd Multiclubs
```

## Installer les dépendances

```bash
npm install
```

Le dépôt contient également un fichier `bun.lock`. Le workflow GitHub Actions actuel utilise cependant `npm install`.

## Démarrer le serveur de développement

```bash
npm run dev
```

Vite démarre sur le port 3000 et écoute sur l’hôte `0.0.0.0`.

## Construire l’application

```bash
npm run build
```

Les fichiers compilés sont générés dans le dossier `dist/`.

## Prévisualiser la compilation

```bash
npm run preview
```

## Vérification TypeScript

```bash
npm run lint
```

Cette commande exécute `tsc --noEmit`.

---

# ⚙️ Configuration

## Firebase

Le dépôt contient `firebase-applet-config.json`, utilisé par `src/lib/firebase.ts` pour initialiser Firebase. Il faut vérifier que ce fichier pointe vers le projet et la base Firestore attendus.

Services utilisés :

- Firebase Authentication.
- Cloud Firestore.

Les fournisseurs Email/Mot de passe et Google doivent être activés et configurés dans Firebase Console si ces méthodes sont utilisées.

## Variables d’environnement

Copier le modèle :

```bash
cp .env.example .env.local
```

Variables documentées :

| Variable | Usage |
|---|---|
| `DISABLE_HMR` | Contrôle lié au Hot Module Replacement en développement. |
| `FIREBASE_API_KEY` | Paramètre Firebase si l’environnement de build le requiert. |
| `VITE_GOOGLE_MAPS_API_KEY` | Clé Google Maps/Places utilisée par les fonctionnalités cartographiques. |

Ne pas committer de secret. Les variables préfixées par `VITE_` sont exposées au code client après compilation : elles ne doivent donc jamais contenir de secret privé.

---

# 🚀 Déploiement GitHub Pages

Le workflow `.github/workflows/deploy-pages.yml` est configuré pour :

1. Se déclencher lors d’un push sur `main` ou manuellement.
2. Récupérer le dépôt.
3. Installer Node.js 22.
4. Installer les dépendances avec `npm install`.
5. Compiler avec `npm run build`.
6. Configurer GitHub Pages.
7. Envoyer le dossier `dist` comme artefact.
8. Déployer l’artefact sur GitHub Pages.

La configuration Vite utilise le chemin de base du dépôt `/Multiclubs/` pour l’hébergement de type projet.

### Configuration GitHub requise

Dans les paramètres du dépôt :

- Ouvrir **Settings → Pages**.
- Choisir **GitHub Actions** comme source de déploiement.
- Vérifier les permissions Actions nécessaires au déploiement Pages.
- Consulter l’onglet **Actions** pour suivre le workflow.

URL cible : https://connacri.github.io/Multiclubs/

La présence du workflow dans le dépôt ne garantit pas à elle seule que le déploiement est terminé : vérifier que le dernier run est en succès et que l’URL publique répond correctement.

---

# 📁 Structure du dépôt

```text
.
├── .github/
│   └── workflows/
│       └── deploy-pages.yml
├── public/
│   ├── assets/
│   ├── icon.svg
│   ├── pwa-192x192.png
│   ├── pwa-512x512.png
│   └── pwa-maskable-512x512.png
├── src/
│   ├── components/
│   │   ├── admin/        # Administration réseau et clubs
│   │   ├── client/       # Portail adhérent
│   │   ├── innovation/   # Modules Innovation Hub
│   │   ├── panels/       # Organisation des horaires
│   │   ├── public/       # Espace visiteur
│   │   └── shared/       # Composants et vues partagés
│   ├── contexts/         # Contextes React (Firebase, etc.)
│   ├── data/             # Données initiales et configuration
│   ├── hooks/            # Hooks applicatifs
│   ├── i18n/             # Langues et dictionnaires
│   ├── lib/              # Firebase et synchronisation Firestore
│   ├── types/            # Modèles TypeScript
│   └── utils/            # Règles métier, calculs et utilitaires
├── firebase-applet-config.json
├── firebase-blueprint.json
├── firestore.rules
├── firestore.rules.test.ts
├── security_spec.md
├── package.json
├── bun.lock
└── vite.config.ts
```

### Modules importants

| Fichier / dossier | Responsabilité |
|---|---|
| `src/App.tsx` | Assemblage de l’application, navigation et orchestration des vues. |
| `src/types/pulseclub.ts` | Types métier et structure centrale des données. |
| `src/lib/firebase.ts` | Initialisation Firebase et utilitaires d’erreur. |
| `src/contexts/FirebaseContext.tsx` | Session, authentification et état de connexion. |
| `src/lib/firestoreSync.ts` | Accès et synchronisation avec Firestore. |
| `src/utils/logic.ts` | Calculs, validations et règles métier générales. |
| `src/utils/localDb.ts` | Persistance locale, migration et données de démonstration. |
| `src/utils/tournaments.ts` | Génération et progression des tableaux de tournoi. |
| `src/utils/community.ts` | Suggestions de groupes et fonctions communautaires. |
| `src/i18n/` | Langues, dictionnaires et direction d’affichage. |
| `src/components/admin/` | Vues d’administration. |
| `src/components/client/` | Portail adhérent. |
| `src/components/public/` | Expérience visiteur. |
| `src/components/innovation/` | Expériences et modules avancés. |

---

# 🧪 Tests et qualité

Le dépôt contient des tests ciblant notamment :

- Les règles Firestore (`firestore.rules.test.ts`).
- Les règles métier générales (`src/utils/logic.test.ts`).
- Les fonctions communautaires (`src/utils/community.test.ts`).
- Les jours fériés (`src/utils/holidays.test.ts`).
- Les fonctions de tournoi (`src/utils/tournaments.test.ts`).

Les scripts déclarés dans `package.json` incluent `build` et `lint`. Aucun script de test automatisé global n’est actuellement déclaré dans les scripts npm ; les tests présents doivent être exécutés avec l’environnement de test adapté.

---

# 📌 État et limites à connaître

Ce README décrit les modules et modèles identifiés dans le code source du dépôt. Il distingue les fonctionnalités intégrées à l’application des concepts expérimentaux du laboratoire d’innovation.

Avant de considérer le produit comme prêt pour une exploitation réelle, il reste indispensable de valider dans l’environnement cible :

- La configuration et les règles Firebase effectivement déployées.
- Les autorisations par rôle et par club.
- Les parcours complets de paiement et de caisse avec des données réelles.
- Les sauvegardes, la restauration et les quotas Firestore.
- La disponibilité des API de cartographie.
- Le comportement hors ligne de chaque module.
- Le résultat du workflow GitHub Actions et l’accessibilité de la page publiée.
- La couverture effective des traductions sur tous les écrans.

Les données initiales fournies par `seedData.ts` servent à initialiser et démontrer l’application. Elles ne doivent pas être confondues avec les données de production d’un club.

---

## 📄 Licence

Aucune licence open source n’est déclarée dans les fichiers du dépôt au moment de la rédaction de ce document. Les conditions de réutilisation doivent être confirmées par le propriétaire du projet.

## 🤝 Contribution

Les contributions doivent être réalisées sur la branche de référence `main` selon les règles du mainteneur. Avant toute livraison, vérifier au minimum :

```bash
npm install
npm run lint
npm run build
```

---

**PulseClub — Gestion Multi-Clubs**  
*Un réseau sportif, une plateforme, une expérience unifiée.*
