# PulseClub — Guide complet d’utilisation, d’aide et de formation
## Document de référence destiné à NotebookLM

> **Version documentaire :** 1.0  
> **Dépôt analysé :** [Connacri/Pulseclub](https://github.com/Connacri/Pulseclub)  
> **Branche :** `main`  
> **Révision analysée :** `9ba0ea00abb55b4c37c5f73222c4d796094af136`  
> **Date de l’analyse :** 20 décembre 2026  
> **Application publiée :** https://connacri.github.io/Pulseclub/

---

# Comment utiliser ce document dans NotebookLM

Ce document est conçu comme une source de connaissance pour créer :
- un guide utilisateur général de PulseClub ;
- des tutoriels séparés par profil (administrateur, responsable de club, coach, adhérent, visiteur et extra/annonceur) ;
- des procédures métier étape par étape ;
- une FAQ et un assistant de support ;
- des scénarios de formation et des supports audio/vidéo.

**Règle de lecture importante :** les explications décrivent l’application telle qu’elle ressort du code du dépôt à la révision indiquée. Une fonctionnalité décrite dans le README ou dans un tutoriel intégré n’est pas automatiquement la preuve que toutes ses opérations sont connectées au Cloud, validées en production ou protégées correctement. Les points nécessitant une vérification sont signalés dans les sections « À savoir » et « Limites et vigilance ».

---

# 1. Présentation générale de PulseClub

PulseClub est une application web de gestion et d’animation d’un réseau de clubs sportifs. Elle centralise les opérations administratives, sportives, commerciales et communautaires de plusieurs établissements.

L’objectif est de faire travailler les différents acteurs sur une même plateforme :
- la direction du réseau supervise les clubs et les indicateurs ;
- les responsables de club organisent les activités et les opérations quotidiennes ;
- les coachs gèrent les séances, les entraînements et l’accompagnement sportif ;
- les adhérents consultent leurs activités et leur progression ;
- les visiteurs découvrent l’offre publique ;
- les extras et annonceurs utilisent les espaces prévus pour les prestations ponctuelles et les annonces.

PulseClub ne se limite donc pas à un agenda sportif. Le modèle de données couvre les clubs, coachs, adhérents, abonnements, présences, performances, réservations, tournois, paiements, cartes prépayées, caisse, extras, catalogue, commandes, publicités, groupes, fidélité, défis, entraînement et modules expérimentaux.

## 1.1 Les grands espaces fonctionnels

| Espace | Finalité |
|---|---|
| Espace public | Découvrir les clubs, activités, tournois, catalogue et annonces publiées. |
| Administration | Superviser le réseau et accéder aux outils de gestion. |
| Espace club | Gérer les opérations d’un établissement. |
| Espace coach | Organiser les activités et accompagner les sportifs. |
| Espace adhérent | Réserver, suivre son dossier, sa carte, ses présences et ses progrès. |
| Espace extra/annonceur | Consulter et gérer les fonctionnalités prévues pour les prestations et annonces. |
| Labo Innovation | Expérimenter des outils communautaires, de motivation et d’organisation. |
| Aide & Tutoriels | Apprendre à utiliser les modules et suivre sa progression. |

## 1.2 Disciplines sportives et catalogue central

Les valeurs ci-dessous sont les disciplines historiques importées lors de la migration initiale. Elles ne constituent plus une liste fixe du programme :
- Musculation ;
- CrossFit ;
- Natation ;
- Padel ;
- Tennis ;
- Boxe & MMA ;
- Yoga & Pilates ;
- Basket-ball.

Les clubs peuvent proposer une ou plusieurs disciplines. Les cours, événements, performances, tournois et profils de coachs peuvent être associés à ces disciplines.

### Gestion centralisée par le Founder

- Le catalogue global des disciplines est administré depuis **Founder → Référentiels & données métier → Disciplines sportives**.
- Le bouton **Importer les valeurs initiales** crée les huit entrées historiques si elles sont absentes. L’import est relançable : un identifiant déjà présent n’est jamais écrasé.
- Le Founder peut ajouter une discipline, modifier son libellé, l’activer, la désactiver ou la restaurer. La désactivation la retire des nouvelles sélections sans effacer les anciennes fiches ni l’historique.
- Les formulaires de clubs, adhérents, coachs, inscriptions, planning, présences, performances, tournois, groupes et modules communautaires lisent le même catalogue actif.
- Le portail adhérent et le planning hebdomadaire utilisent aussi le catalogue actif, tout en conservant les disciplines déjà présentes dans les historiques affichés.
- Le catalogue est chargé avec une écoute unique conservée pendant toute la session applicative et conservé dans un cache local du navigateur. Les changements d’écran ne relancent donc pas une lecture complète ; les valeurs du cache restent disponibles pendant l’actualisation.
- Une discipline historique déjà enregistrée reste affichable dans les fiches et événements même si elle est ensuite désactivée. Elle ne doit simplement plus être proposée pour une nouvelle création.
- Les suggestions de groupes et les nouvelles propositions de coach filtrent également les disciplines inactives ; les données historiques restent conservées.
- Si le catalogue n’a encore aucune discipline active, les formulaires ne doivent pas inventer de valeur par défaut : le Founder doit d’abord ajouter ou réactiver une discipline.



---

### Modules d’innovation et disciplines dynamiques

- Le radar de chimie sportive ne suppose plus que les membres pratiquent le Padel ou le Tennis : il propose des binômes uniquement lorsqu’ils partagent une discipline.
- Les recommandations de récupération et les créneaux flash utilisent les disciplines disponibles dans les fiches des membres et des clubs, au lieu d’une liste sportive figée.

# 2. Comprendre les profils et les droits

Le rôle détermine l’espace de travail et les menus proposés. Le dépôt définit six rôles applicatifs : administrateur, club, coach, client/adhérent, extra et visiteur.

## 2.1 Administrateur

L’administrateur pilote l’ensemble du réseau. Son espace comprend notamment :
- tableau de bord et indicateurs ;
- gouvernance et alertes ;
- horaires et coachs ;
- inscriptions et assurances ;
- clubs et découverte cartographique ;
- adhérents et extras ;
- paiements, cartes et caisse ;
- planning et tournois ;
- catalogue, commandes et publicités ;
- présences et performances ;
- groupes, badges, défis et entraînement ;
- Labo Innovation ;
- notifications, paramètres, profils et aide.

L’administrateur principal est identifié dans le code par l’adresse `forslog@gmail.com`, avec vérification de l’adresse e-mail. D’autres administrateurs peuvent être délégués par le mécanisme de comptes administrateurs Cloud. L’accès administrateur ne doit pas être obtenu en choisissant simplement « Admin » dans un formulaire.

## 2.2 Responsable de club

Le responsable de club travaille sur le périmètre opérationnel d’un établissement :
- horaires et organisation ;
- kiosque d’accueil ;
- adhérents et dossiers ;
- caisse ;
- clubs et carte ;
- catalogue et extras ;
- publicités et partenaires ;
- tournois, groupes, badges et défis ;
- présences, entraînement, jours fériés ;
- listes imprimables, feedbacks et notifications.

Les droits réels doivent correspondre au club attribué à la personne. La visibilité d’un menu n’est pas, à elle seule, une autorisation de consulter ou modifier les données.

## 2.3 Coach

Le coach utilise principalement :
- ses horaires ;
- le hub coachs et stages ;
- le carnet d’entraînement ;
- les présences et performances ;
- les groupes ;
- les tournois ;
- les défis et badges ;
- le catalogue, les annonces, les feedbacks et notifications.

Le profil coach et ses éventuelles candidatures peuvent nécessiter une validation. Une personne qui choisit le rôle Coach à l’inscription ne doit pas être considérée automatiquement comme un coach officiellement validé.

## 2.4 Adhérent / client

L’espace adhérent regroupe quatre familles de navigation :

**Aujourd’hui**
- Accueil et synthèse personnelle.

**Activités**
- Planning ;
- carte des clubs ;
- tournois ;
- défis ;
- catalogue.

**Communauté**
- Groupes ;
- Labo Innovation ;
- badges ;
- annonces ;
- avis/feedbacks.

**Mon espace**
- Ma carte ;
- carnet d’entraînement ;
- suivi des performances ;
- dossier d’inscription ;
- vue publique ;
- profil ;
- tutoriels ;
- contact.

L’adhérent consulte les informations qui le concernent et effectue les actions personnelles prévues par l’application. Les opérations administratives ou financières globales restent réservées aux rôles autorisés.

## 2.5 Extra / annonceur

Le rôle Extra dispose notamment d’un accès aux annonces, aux extras, au planning, au catalogue, aux groupes, aux tournois, aux défis, aux badges, aux feedbacks et aux notifications. Les possibilités de création d’annonces dépendent des règles du module et de la modération.

## 2.6 Visiteur

Le visiteur est un profil de découverte. Il peut accéder aux contenus publics prévus : planning public, clubs, carte, catalogue, tournois, annonces, aperçu public, tutoriels et informations générales.

## 2.7 Changer de rôle

1. Ouvrir le profil ou le sélecteur de rôle.
2. Choisir le profil souhaité parmi les rôles proposés.
3. L’application ajuste l’espace de travail et les menus autorisés par son code de navigation.
4. Si un écran n’est pas autorisé pour le rôle courant, l’application doit revenir à une vue de référence autorisée.

**Attention :** le changement de rôle sert à adapter l’interface. Il ne remplace pas l’authentification, la validation d’un compte ni les contrôles d’accès Firestore.

---

# 3. Première connexion et gestion du compte

## 3.1 Créer un compte

Le module d’authentification comporte les onglets Connexion, Inscription et Mot de passe oublié.

Procédure :
1. Ouvrir le bouton de connexion ou le compte.
2. Choisir « Inscription ».
3. Saisir le nom complet.
4. Saisir une adresse e-mail valide.
5. Créer un mot de passe d’au moins six caractères.
6. Confirmer le mot de passe.
7. Choisir le rôle demandé parmi les rôles proposés.
8. Valider l’inscription.
9. Ouvrir le message de vérification reçu par e-mail et cliquer sur son lien.
10. Revenir dans PulseClub et actualiser l’état de vérification si nécessaire.

Les rôles librement proposés à l’inscription sont Visiteur, Adhérent, Coach, Extra/Annonceur et Responsable Club. Le rôle Admin n’est pas un rôle libre d’auto-inscription.

## 3.2 Se connecter avec e-mail et mot de passe

1. Ouvrir « Connexion ».
2. Saisir l’adresse e-mail.
3. Saisir le mot de passe.
4. Valider.
5. Attendre la confirmation de connexion et l’affichage de l’espace correspondant.

## 3.3 Se connecter avec Google

1. Ouvrir la fenêtre d’authentification.
2. Choisir l’action Google Sign-In.
3. Sélectionner le compte Google.
4. Accepter la fenêtre de consentement si elle apparaît.
5. Revenir à PulseClub.

Si le navigateur affiche `auth/unauthorized-domain`, le domaine de l’application n’est pas autorisé dans Firebase Authentication. L’administrateur technique doit ouvrir la console Firebase, aller dans Authentication puis les paramètres des domaines autorisés, et ajouter le domaine exact utilisé par l’application (par exemple `connacri.github.io`). Il faut également vérifier les domaines utilisés en développement local. Ne jamais publier de clé privée pour résoudre cette erreur.

## 3.4 Mot de passe oublié

1. Ouvrir l’onglet « Oublié ? ».
2. Saisir l’adresse e-mail du compte.
3. Demander l’envoi du lien.
4. Consulter la boîte de réception et les courriers indésirables.
5. Suivre le lien Firebase pour choisir un nouveau mot de passe.

## 3.5 Vérifier son adresse e-mail

L’écran de compte indique si l’adresse est vérifiée. Si elle ne l’est pas :
- demander un nouvel e-mail de vérification ;
- ouvrir le lien reçu ;
- revenir dans PulseClub ;
- utiliser « J’ai vérifié, actualiser ».

Le code prévoit une condition de vérification de l’adresse pour certaines opérations Cloud. Une session ouverte ne signifie donc pas nécessairement que toutes les écritures Cloud sont autorisées.

## 3.6 Profil et profils métier

Le gestionnaire de profil permet notamment de renseigner :
- nom affiché ;
- club associé ;
- téléphone et ville ;
- contact d’urgence ;
- adresse ;
- société, le cas échéant ;
- photo ;
- biographie ;
- profils métier associés.

Avant de quitter l’écran, enregistrer les modifications. Les profils métier publics et les informations privées du compte sont des objets distincts.

---

# 4. Navigation et outils de productivité

## 4.1 Menu latéral et navigation mobile

Les menus varient selon le rôle. Sur mobile, une barre de navigation compacte donne accès aux sections prioritaires et à un menu complémentaire. Le bouton central peut proposer une action rapide différente selon le profil.

## 4.2 Palette de commandes Ctrl+K / Cmd+K

Sur ordinateur :
1. Appuyer sur Ctrl+K (ou Cmd+K sur Mac).
2. Saisir le nom d’un module ou une commande.
3. Choisir le résultat souhaité.

Cette palette permet de rejoindre rapidement une section sans parcourir tout le menu. Certains raccourcis peuvent être indisponibles lorsque le curseur est actif dans un champ de saisie.

## 4.3 Assistant intuitif et alertes

L’interface peut proposer des actions rapides et des alertes. Une alerte doit être comprise comme un signal qui invite à vérifier une situation : expiration, présence, opération ou autre indicateur. Toujours ouvrir le module concerné et vérifier la donnée avant d’effectuer une action importante.

## 4.4 Langues et affichage

L’application intègre un contexte de traduction et un sélecteur de langue. Selon la version des dictionnaires, certaines parties peuvent être plus complètement traduites que d’autres. Les paramètres incluent aussi le thème et des options visuelles.

---

# 5. Clubs, établissements et géolocalisation

Le module Clubs & Salles permet de structurer les établissements du réseau.

## 5.1 Informations d’une fiche club

Une fiche de club peut contenir :
- nom ;
- ville et adresse ;
- téléphone ;
- capacité ;
- disciplines ;
- horaires d’ouverture ;
- responsable ;
- image et logo ;
- coordonnées GPS ;
- identifiant de source cartographique historique (facultatif) ;
- informations relatives aux jours fériés ;
- état de publication ou de modération.

## 5.2 Créer ou modifier un club

1. Ouvrir « Clubs & Salles ».
2. Choisir la création ou ouvrir la fiche existante.
3. Renseigner le nom et la localisation.
4. Ajouter les coordonnées de contact.
5. Définir les disciplines et la capacité.
6. Renseigner les horaires habituels.
7. Ajouter une image ou un logo si disponible.
8. Positionner le club sur la carte et vérifier les coordonnées.
9. Enregistrer.
10. Vérifier le statut de validation/publication.

Un club non public ou en attente de modération peut ne pas apparaître dans l’espace public.

## 5.3 Découverte de nouveaux lieux

Le module « Découverte Carte & Lieux » utilise OpenStreetMap et Overpass pour rechercher les équipements sportifs répertoriés dans une zone. Les résultats sont triés par distance et mis en cache localement. La couverture dépend des contributions OpenStreetMap ; les services publics appliquent des limites d’utilisation.

## 5.4 Bonnes pratiques

- Utiliser une adresse précise.
- Vérifier le point GPS sur la carte.
- Ne pas créer deux fiches pour le même établissement.
- Avant de supprimer un club, réaffecter les adhérents, coachs, séances et autres données qui en dépendent.
- Contrôler le statut public et la modération avant d’annoncer le club.

---

# 6. Adhérents et abonnements

Le module Adhérents permet de suivre le cycle de vie d’un membre.

## 6.1 Informations principales

Une fiche adhérent contient notamment :
- code membre ;
- nom et coordonnées ;
- contact d’urgence ;
- club de rattachement ;
- disciplines ;
- formule ;
- dates de début et de fin ;
- statut ;
- carte prépayée éventuellement associée ;
- objectif hebdomadaire de séances ;
- score de performance ;
- notes et informations de profil.

## 6.2 Ajouter un adhérent

1. Ouvrir « Adhérents ».
2. Cliquer sur « Nouvel adhérent ».
3. Renseigner l’identité et les coordonnées.
4. Choisir le club.
5. Sélectionner les disciplines.
6. Choisir la formule d’abonnement.
7. Vérifier les dates et l’objectif hebdomadaire.
8. Vérifier les informations saisies.
9. Enregistrer.
10. Vérifier que la fiche apparaît dans la liste et que son statut est cohérent.

## 6.3 Formules et statuts

Les types de formule présents dans le modèle sont :
- mensuel ;
- trimestriel ;
- annuel ;
- multi-clubs.

Le statut peut être actif, bientôt expiré, suspendu, expiré, en attente ou révoqué. Il faut distinguer le statut calculé à partir des dates de validité d’un éventuel statut de validation/modération du dossier.

## 6.4 Renouveler un abonnement

1. Rechercher l’adhérent par nom, code, e-mail ou téléphone.
2. Ouvrir sa fiche.
3. Vérifier la formule actuelle et la date de fin.
4. Choisir la nouvelle formule ou la durée prévue.
5. Vérifier le montant et les dates.
6. Effectuer l’opération de paiement selon le processus autorisé.
7. Confirmer le renouvellement.
8. Vérifier le nouveau statut et la nouvelle date de fin.

Ne pas considérer qu’une simple modification de date constitue automatiquement un paiement. Les deux opérations doivent être rapprochées dans le suivi administratif.

## 6.5 Suspension et réactivation

Avant une suspension, vérifier le motif et les conséquences sur les réservations et les accès. Lors d’une réactivation, vérifier que la situation administrative et financière est régularisée et que les dates sont cohérentes.

## 6.6 Recherche et export

Utiliser les filtres de club et de statut pour limiter la liste. Le module prévoit l’export CSV de listes. Vérifier le périmètre du filtre avant d’exporter ou de partager un fichier contenant des données personnelles.

---

# 7. Préinscriptions, dossiers et assurances

Le parcours de préinscription permet de collecter les informations et justificatifs nécessaires à l’entrée dans un club.

## 7.1 Constitution du dossier

Selon le formulaire, les informations peuvent inclure :
- identité et date de naissance ;
- coordonnées ;
- contact d’urgence ;
- club et disciplines ;
- formule ;
- assurance choisie ;
- pièces justificatives ;
- selfie ou photo ;
- consentements et acceptation du règlement.

Les catégories de justificatifs prévues comprennent identité, document médical, photo et justificatifs de résidence/assurance.

## 7.2 Parcours de validation

1. Le candidat remplit le formulaire.
2. Il vérifie les informations et les consentements.
3. Il transmet les pièces demandées.
4. Le dossier reçoit une référence et un statut.
5. Le responsable habilité examine les pièces.
6. Le dossier peut être validé ou refusé avec un motif.
7. Le candidat consulte le résultat et les éventuelles corrections à fournir.

Les statuts modélisés comprennent notamment en attente, en revue, validé et refusé.

## 7.3 Assurances : précaution

Le modèle contient des niveaux ou offres d’assurance. Les garanties, exclusions, montants et obligations doivent provenir du contrat de l’assureur. PulseClub est un outil de gestion du dossier ; il ne remplace ni la police d’assurance ni l’avis médical.

## 7.4 Confidentialité

Les pièces d’identité, documents médicaux, coordonnées et selfies sont des données sensibles au sens pratique. Ne les exporter, partager ou consulter que pour un besoin légitime et avec les autorisations appropriées.

---

# 8. Planning, horaires et réservations

Le planning relie les clubs, coachs, salles, disciplines et adhérents.

## 8.1 Types d’événements

Le modèle distingue :
- cours encadrés ;
- séances libres ;
- événements de tournoi.

## 8.2 Créer une séance

1. Ouvrir « Horaires & Coachs » ou « Planning » selon le rôle.
2. Choisir le club et la date.
3. Saisir le titre et la discipline.
4. Choisir le type d’événement.
5. Affecter un coach et une salle.
6. Définir l’heure de début et l’heure de fin.
7. Définir la capacité.
8. Choisir le niveau sportif.
9. Définir le tarif éventuel pour un accès ponctuel.
10. Enregistrer et contrôler le calendrier.

## 8.3 Prévenir les conflits

Avant publication, contrôler :
- chevauchement du coach ;
- occupation de la salle ;
- capacité ;
- cohérence des horaires ;
- disponibilité du club ;
- jours fériés et horaires spéciaux.

L’application contient des fonctions de détection de conflits et de validation des plages horaires. Le contrôle humain reste nécessaire, en particulier lorsqu’un changement de planning touche plusieurs séances.

## 8.4 Réserver une place comme adhérent

1. Ouvrir « Planning ».
2. Naviguer jusqu’à la date souhaitée.
3. Filtrer par discipline si nécessaire.
4. Ouvrir la séance.
5. Vérifier le club, l’horaire, le coach, le niveau et les places restantes.
6. Confirmer la réservation.
7. Vérifier que la séance apparaît dans ses réservations.

Pour annuler, ouvrir la séance concernée et utiliser l’action de désinscription disponible. Respecter les règles d’annulation du club.

## 8.5 Vues du calendrier

Le code prévoit une vue calendrier mensuelle, un calendrier horizontal et une chronologie des séances. Les vues servent à explorer les mêmes événements sous des angles différents.

---

# 9. Accueil, mode kiosque et contrôle des entrées

Le mode Kiosque est destiné à une tablette ou un poste d’accueil.

Procédure générale :
1. Ouvrir « Mode Kiosque » avec un profil habilité.
2. Rechercher un adhérent ou utiliser le scan du QR prévu.
3. Vérifier l’identité affichée.
4. Lire le résultat du contrôle : accès valide, statut expiré ou situation à traiter.
5. Enregistrer l’entrée selon le résultat.
6. Vérifier la présence dans le module Présences & Performances.

Le pass QR est présenté comme dynamique dans les tutoriels intégrés. Le QR doit être contrôlé depuis l’application et non accepté sur la seule base d’une capture d’écran. En cas de doute, rechercher manuellement le membre.

**Hors-ligne :** le tutoriel du kiosque annonce une file d’attente lors d’une coupure réseau. Le comportement exact, la durée de conservation et la reprise de synchronisation doivent être testés dans la version déployée avant de l’utiliser comme garantie opérationnelle.

---

# 10. Présences, absences et performances

Ce module mesure la fréquentation et permet de documenter la progression sportive.

## 10.1 Enregistrer une présence

1. Ouvrir « Présences & Perf. ».
2. Choisir une date, une séance ou un adhérent.
3. Vérifier le club et la discipline.
4. Marquer le statut correspondant : présent, absent ou excusé.
5. Ajouter une note si nécessaire.
6. Enregistrer et vérifier l’historique.

Le code de type de données distingue explicitement présent, absent et excusé. Toute mention de « retard » dans un ancien tutoriel doit être interprétée avec prudence : ce statut n’apparaît pas dans l’union de types de présence observée.

## 10.2 Enregistrer une performance

1. Choisir l’adhérent.
2. Sélectionner la discipline.
3. Saisir le nom de la mesure (temps, charge, répétitions, distance, score, etc.).
4. Entrer la valeur et son unité.
5. Ajouter la date et le commentaire.
6. Associer le coach évaluateur si le formulaire le prévoit.
7. Enregistrer.

Pour comparer des résultats, utiliser toujours la même unité et des conditions de mesure comparables.

## 10.3 Suivi de l’assiduité

L’application calcule des indicateurs de présence et détecte des séries d’absences consécutives. Ces indicateurs servent à identifier les membres qui pourraient avoir besoin d’un accompagnement, pas à porter un jugement automatique sur leur motivation.

---

# 11. Carnet d’entraînement et coaching

Le carnet permet de structurer un programme et de suivre les résultats.

## 11.1 Ajouter un objectif ou un exercice

1. Ouvrir « Carnet d’entraînement ».
2. Choisir la discipline.
3. Ajouter le nom de l’exercice ou de l’objectif.
4. Définir le jour ou l’organisation prévue.
5. Renseigner les séries, répétitions ou charge cible lorsque ces champs sont disponibles.
6. Enregistrer.
7. Marquer l’élément comme terminé après réalisation.

## 11.2 Enregistrer un record personnel (PR)

1. Ouvrir la zone Records/PR.
2. Sélectionner la discipline et la mesure.
3. Saisir la valeur.
4. Choisir une unité claire (kg, minutes, répétitions, etc.).
5. Ajouter la date et une note de contexte.
6. Enregistrer.
7. Consulter l’évolution dans l’historique ou le PR Wrapped.

Un record n’est comparable que si la mesure, l’unité et les conditions sont cohérentes.

## 11.3 Notes de coach

Les notes servent à préparer les séances suivantes et à garder une trace du suivi. Éviter d’y enregistrer des informations personnelles non nécessaires.

---

# 12. Tournois et compétitions

Le module Tournois permet de créer des compétitions, inscrire les participants et suivre les résultats.

## 12.1 Préparer un tournoi

1. Ouvrir « Tournois & Brackets ».
2. Créer un tournoi.
3. Définir le nom, le club, la discipline et les dates.
4. Choisir le format.
5. Définir les règles d’inscription et les éventuels frais.
6. Ajouter les participants ou équipes.
7. Vérifier l’éligibilité des participants.
8. Générer le tableau ou la structure de compétition.
9. Contrôler les exemptions et l’ordre des rencontres.
10. Publier les informations nécessaires.

Les formats prévus dans les descriptions comprennent l’élimination directe, les poules suivies d’une élimination et le championnat. Le code de tournoi gère des tableaux et matchs, mais le règlement précis dépend de la discipline et de l’organisateur.

## 12.2 Saisir un résultat

1. Ouvrir le match concerné.
2. Vérifier les participants.
3. Saisir le score.
4. Contrôler le vainqueur.
5. Enregistrer le résultat.
6. Vérifier la progression vers le tour suivant.
7. Contrôler le classement et le podium à la fin.

## 12.3 Contrôles indispensables

- Nombre de participants et structure du tableau.
- Exemptions (byes).
- Matchs incomplets.
- Égalités, forfaits et corrections.
- Repos entre les matchs.
- Cohérence du score avec le règlement sportif.
- Visibilité publique des informations personnelles.

Ne pas publier un bracket sans vérifier les participants et les règles de score.

---

# 13. Paiements, cartes prépayées et caisse

Ces modules ont un impact financier direct. Toute opération doit être contrôlée avant validation.

## 13.1 Moyens de paiement

Le modèle de paiement identifie :
- espèces (`cash`) ;
- carte prépayée (`carte_prepayee`).

Les opérations peuvent être associées à un abonnement, un extra, une recharge de carte, un tournoi ou une publicité.

## 13.2 Encaisser en espèces

1. Ouvrir le module de paiement ou de caisse.
2. Identifier le payeur et l’objet du règlement.
3. Vérifier le montant à payer.
4. Saisir le montant reçu.
5. Contrôler la monnaie à rendre.
6. Valider uniquement lorsque le montant reçu est correct.
7. Vérifier le reçu et l’historique.

La monnaie rendue est calculée à partir du montant reçu et du montant dû. Ne pas confondre le montant encaissé avec le montant facturé.

## 13.3 Carte prépayée

Une carte prépayée possède un code, un titulaire, un solde, un total rechargé, un statut et des dates.

Actions prévues :
- émission ;
- association à un membre ;
- recharge ;
- débit pour une opération compatible ;
- blocage et déblocage ;
- contrôle du solde ;
- consultation de l’historique ou de la dernière utilisation ;
- présentation d’un QR associé.

Avant tout débit :
1. vérifier le titulaire ;
2. vérifier le statut de la carte ;
3. vérifier le solde ;
4. vérifier le montant ;
5. confirmer l’opération ;
6. vérifier le nouveau solde.

Une carte bloquée ou expirée ne doit pas être utilisée. Éviter toute opération répétée après un délai d’attente sans vérifier si la première transaction a été enregistrée.

## 13.4 Caisse et rapport Z

Procédure de clôture :
1. Sélectionner le club et la date.
2. Vérifier les encaissements du jour.
3. Distinguer espèces et opérations par carte prépayée.
4. Vérifier les catégories et les reçus.
5. Compter les espèces réellement présentes.
6. Saisir le montant compté.
7. Examiner l’écart calculé.
8. Ajouter une observation en cas de surplus ou de manque.
9. Valider la clôture.
10. Vérifier que la clôture apparaît dans l’historique.

Les paiements par carte prépayée ne correspondent pas à des billets dans le tiroir-caisse. Ils ne doivent pas être ajoutés au comptage physique des espèces.

## 13.5 Contrôle et audit

Les corrections, remboursements, annulations et réimpressions doivent suivre une procédure contrôlée. Ne jamais effacer une opération financière pour masquer un écart. Conserver les justificatifs et faire apparaître les corrections dans un historique traçable.

---

# 14. Extras et accès ponctuels

Les extras permettent de facturer un accès sans abonnement classique, par exemple une séance à l’unité ou une heure d’utilisation.

1. Ouvrir « Extras & Séances ».
2. Choisir le club et la discipline.
3. Renseigner le visiteur.
4. Choisir l’unité : séance ou heure.
5. Définir la quantité et le prix unitaire.
6. Vérifier le total.
7. Choisir le moyen de paiement.
8. Encaisser ou débiter la carte selon les droits.
9. Vérifier le pass et son statut.
10. Lors de l’utilisation, mettre à jour la quantité consommée.

Le suivi doit distinguer quantité achetée et quantité déjà utilisée. Vérifier le solde restant avant d’autoriser un nouvel accès.

---

# 15. Catalogue, panier et commandes

Le catalogue rassemble les articles et prestations commercialisés.

## 15.1 Types de produits

Les catégories prévues comprennent notamment :
- abonnement ;
- pack de séances ;
- coaching ;
- équipement ;
- nutrition ;
- événement.

## 15.2 Ajouter ou modifier une offre

1. Ouvrir « Catalogue » avec un profil habilité.
2. Créer ou sélectionner un article.
3. Renseigner titre et description.
4. Choisir la catégorie.
5. Définir le prix.
6. Ajouter un visuel si disponible.
7. Définir le club et la visibilité.
8. Vérifier le stock ou la disponibilité si le formulaire les propose.
9. Enregistrer.
10. Vérifier l’affichage dans le catalogue public ou membre selon la visibilité choisie.

## 15.3 Passer une commande

1. Parcourir le catalogue.
2. Ouvrir la fiche de l’article.
3. Choisir la quantité.
4. Ajouter au panier ou lancer la commande.
5. Vérifier le récapitulatif.
6. Choisir le mode de paiement proposé.
7. Confirmer la commande.
8. Conserver le reçu ou le QR lorsqu’il est présenté.
9. Suivre l’évolution du statut.

## 15.4 Traiter une commande côté vendeur

Le vendeur habilité consulte les commandes qui le concernent et met à jour le statut selon les étapes réellement proposées dans l’interface. Les statuts du modèle doivent être lus dans l’application : ne pas supposer qu’une commande est livrée ou encaissée simplement parce qu’elle a été créée.

---

# 16. Publicités, sponsors et partenaires

Le module publicitaire gère les annonces et campagnes du réseau.

## 16.1 Informations d’une campagne

Une campagne peut contenir :
- annonceur ;
- titre et description ;
- visuel ;
- code promotionnel ;
- lieu ou zone ciblée ;
- lien de destination ;
- appel à l’action ;
- audience ;
- emplacement ;
- tarif ou format ;
- période ;
- état de modération.

## 16.2 Créer une annonce

1. Ouvrir « Publicités & Ads ».
2. Vérifier que le rôle permet la création.
3. Renseigner les informations de l’annonceur.
4. Ajouter le titre et le contenu.
5. Ajouter un visuel conforme au format demandé.
6. Renseigner le lien ou l’appel à l’action.
7. Choisir l’audience et l’emplacement.
8. Vérifier les dates et les conditions commerciales.
9. Soumettre la campagne.
10. Attendre la modération avant de considérer la campagne comme publique.

## 16.3 Modération

Les statuts observés dans le modèle comprennent en attente, active, en pause et refusée. La validation de la campagne n’est pas équivalente à son simple enregistrement. Une annonce refusée ne doit pas être présentée comme active.

## 16.4 Visuels

Respecter les dimensions et ratios proposés par le guide intégré aux publicités. Préparer des images lisibles sur mobile et ne pas placer de texte essentiel dans les zones susceptibles d’être recadrées.

---

# 17. Groupes, communauté et fidélité

## 17.1 Groupes et cercles

Les groupes réunissent des membres autour d’un sport, d’un horaire, d’un niveau ou d’un intérêt.

Pour créer un groupe :
1. Ouvrir « Groupes & Cercles ».
2. Choisir créer un groupe si l’action est autorisée.
3. Saisir le nom et la description.
4. Définir le club et les disciplines.
5. Préciser les critères d’âge, de niveau et de capacité si disponibles.
6. Choisir les règles d’accès et les préférences de groupe.
7. Ajouter une image ou une note de planning.
8. Enregistrer.
9. Vérifier les membres et la visibilité du groupe.

Pour rejoindre un groupe, ouvrir sa fiche et utiliser l’action d’adhésion. Vérifier la capacité et les critères avant de rejoindre.

## 17.2 Badges et niveaux

Le système de badges valorise les actions et la régularité. Les paliers de progression prévus comprennent bronze, argent, or, platine et légende. Les points d’expérience et badges visibles dépendent des règles de calcul définies dans le code.

## 17.3 Défis inter-clubs

Les défis proposent des objectifs individuels ou collectifs et des classements. Pour participer :
1. ouvrir « Défis » ;
2. consulter les objectifs et les conditions ;
3. vérifier la période et les règles ;
4. effectuer l’activité demandée ;
5. réclamer la récompense lorsqu’elle est disponible ;
6. contrôler la progression et le classement.

## 17.4 Fidélité et récompenses

Le modèle prévoit des points, des récompenses réclamées, des bonus et du parrainage. Toujours vérifier le coût en points et le solde avant une réclamation. Les points ne doivent pas être confondus avec un solde monétaire.

---

# 18. Labo Innovation

Le Labo Innovation regroupe des expériences et des outils de motivation, de récupération, de communauté et de pilotage. Certains modules sont des outils interactifs, d’autres des concepts expérimentaux ou des simulations. Ils ne doivent pas être assimilés à des fonctionnalités médicales ou à des opérations financières certifiées.

## 18.1 Outils opérationnels et communautaires

Le code comprend notamment :
- Matchmaking : proposer des partenaires de jeu ;
- Heatmap & Happy Hour : visualiser ou configurer des périodes d’affluence ;
- Radar Rétention : aider les responsables à repérer les risques de désengagement ;
- Chrono Live : chronomètre de séance ;
- Plan des terrains : représentation des terrains et réservations ;
- PR Wrapped : récapitulatif de records ;
- Passeport Clubs : progression liée à la découverte des clubs ;
- Capsules & Mutants : objectifs différés et règles ludiques ;
- Éco-Watts et pactes : suivi d’actions et engagements collectifs.

## 18.2 Expériences Énergie et récupération

Les panneaux repérés comprennent :
- Sas Sensoriel ;
- Série avec Grâce ;
- Banque de Souffle Collective ;
- Fenêtre d’Or ;
- Météo Biométrique ;
- Symphonie Club ;
- Chimie & Récupération ;
- Flash & Audio 3D.

Ils proposent des expériences de bien-être, de motivation, de respiration, d’ambiance ou d’organisation. Les indications de récupération sont des contenus de bien-être et ne remplacent pas un professionnel de santé. Ne pas utiliser un résultat présenté comme une « météo biométrique » comme un diagnostic médical.

## 18.3 Expériences Social et Entraide

- Silence Social : signaler sa disponibilité ou son souhait de rester dans sa bulle ;
- Karma Fair-Play : valoriser les gestes positifs ;
- Transmission : accompagner les nouveaux membres ;
- Matchmaking : faciliter les rencontres sportives ;
- Relais Fantôme : mécanisme de relais asynchrone ;
- Coffre Confiance : prêt de petit matériel entre membres.

## 18.4 Équité et impact

- Vie du Matériel : suivi d’usure et réemploi ;
- Radar Frictions : signalement des irritants du club ;
- Tarif Équitable : simulation d’un tarif ajusté ;
- Bourse du Temps : échange de disponibilités ;
- Troc A→B→C : échange de compétences ;
- Éco-Watts & Pactes : engagements et suivi d’impact ;
- Vote Moonshots : idées et votes d’innovation.

## 18.5 Utiliser un panneau expérimental

1. Ouvrir le Labo Innovation.
2. Choisir une famille d’outils.
3. Lire l’objectif et les consignes.
4. Saisir les informations demandées.
5. Vérifier les données avant validation.
6. Utiliser l’action de sauvegarde ou de participation.
7. Vérifier le résultat affiché.

Certains panneaux indiquent explicitement que les données sont conservées localement dans le navigateur. Ne pas supposer qu’un résultat expérimental est partagé entre tous les appareils ou tous les utilisateurs.

---

# 19. Notifications, feedbacks et communication

## 19.1 Notifications

La zone Notifications centralise les alertes de l’application. Les catégories de données comprennent notamment abonnement, paiement, absence, tournoi, carte et information.

Procédure :
1. ouvrir la cloche ou le module Notifications ;
2. lire le titre et le détail ;
3. ouvrir l’écran lié si une action est proposée ;
4. marquer comme lu ;
5. vérifier le compteur de notifications non lues.

Les notifications du navigateur nécessitent une autorisation explicite et un navigateur compatible.

## 19.2 Feedbacks et avis

1. Ouvrir « Feedbacks & Avis ».
2. Choisir un thème ou une catégorie.
3. Saisir une note et un commentaire utile.
4. Éviter les données personnelles non nécessaires.
5. Envoyer le retour.
6. Suivre le statut si l’espace le permet.

Les responsables peuvent examiner les retours et les utiliser pour prioriser les améliorations.

## 19.3 Partage

Des fonctions de partage de fiches, annonces ou tickets peuvent produire des liens. Avant de partager, vérifier que le lien ne révèle pas d’informations privées et que le destinataire est autorisé à voir le contenu.

---

# 20. Listes, impressions et documents

Le module « Listes Imprimables » permet de préparer des documents papier :
- feuilles d’émargement ;
- listes d’adhérents ;
- plannings ;
- documents de tournoi ;
- listes d’extras.

Procédure :
1. ouvrir « Listes Imprimables » ;
2. choisir le type de document ;
3. sélectionner le club, la discipline ou la période ;
4. vérifier le contenu et le filtre ;
5. choisir Imprimer ou PDF ;
6. contrôler l’aperçu avant impression.

Les documents imprimés peuvent contenir des données personnelles. Ne pas les laisser visibles à l’accueil et détruire les copies inutiles de manière appropriée.

---

# 21. Paramètres, sauvegardes, données locales et mode hors-ligne

## 21.1 Paramètres généraux

Les paramètres comprennent notamment :
- nom de l’organisation ;
- devise ;
- seuil d’alerte de solde ;
- délai d’alerte avant expiration ;
- thème clair/sombre ;
- club par défaut ;
- options visuelles ;
- préférences d’expérience.

La devise par défaut du modèle est le DZD. Vérifier la devise et les paramètres avant d’utiliser l’application dans un autre pays ou réseau.

## 21.2 Stockage local

Le code utilise IndexedDB pour conserver un instantané local de la base applicative, avec un miroir localStorage en solution de repli. Cette persistance locale permet de retrouver des données sur le même navigateur et le même appareil.

Cela ne signifie pas que toutes les données locales sont automatiquement synchronisées dans Firebase ni qu’elles sont sauvegardées sur un serveur.

## 21.3 Synchronisation Cloud

Firebase Authentication gère les comptes et Firestore stocke certaines données partagées. Le code contient des fonctions de synchronisation et d’abonnement temps réel pour plusieurs collections : clubs publics, catalogue, séances, tournois, annonces, profils, commandes et données communautaires.

La couverture Cloud n’est pas identique pour toutes les tables locales. Il faut vérifier module par module ce qui est synchronisé, ce qui reste local et ce qui est partagé publiquement.

## 21.4 Export et import

Lorsque les paramètres proposent une sauvegarde JSON :
1. effectuer l’export ;
2. enregistrer le fichier dans un emplacement sécurisé ;
3. vérifier la date et le contenu du fichier ;
4. avant import, conserver une copie de l’état courant ;
5. utiliser l’import uniquement avec un fichier de confiance ;
6. vérifier les données après restauration.

Un export JSON peut contenir des informations personnelles ou financières. Le protéger comme un document confidentiel.

## 21.5 Mode hors-ligne : ce qu’il faut comprendre

L’application comporte un stockage local et une file de synchronisation différée. Les tutoriels mentionnent aussi le fonctionnement hors-ligne et le mode kiosque. Toutefois :
- une page déjà chargée n’implique pas que toutes les fonctions soient disponibles hors-ligne ;
- une opération locale n’implique pas qu’elle soit déjà enregistrée dans Firestore ;
- une file d’attente doit être resynchronisée lorsque le réseau revient ;
- des modifications simultanées sur plusieurs appareils peuvent créer des conflits ;
- les opérations financières doivent être vérifiées après reprise réseau.

Pour une utilisation opérationnelle, tester la perte de réseau, la reprise, les doublons et les erreurs de synchronisation avant de compter sur le hors-ligne.

---

# 22. Installer PulseClub comme application (PWA)

Le projet utilise Vite et le plugin PWA. Selon le navigateur et la configuration de déploiement, l’application peut proposer une installation sur l’écran d’accueil ou le bureau.

Sur un navigateur compatible :
1. ouvrir l’adresse de PulseClub ;
2. attendre le chargement complet ;
3. ouvrir le menu du navigateur ;
4. choisir « Installer l’application » ou « Ajouter à l’écran d’accueil » si cette option est proposée ;
5. confirmer ;
6. lancer PulseClub depuis l’icône créée.

Si l’option n’apparaît pas, vérifier que le navigateur prend en charge l’installation PWA et que le site est servi en HTTPS. La disponibilité de l’installation n’est pas identique sur tous les navigateurs.

---

# 23. FAQ — Questions fréquentes et dépannage

## « Je ne peux pas me connecter avec Google »
Vérifier la connexion Internet, le compte Google et le domaine autorisé dans Firebase Authentication. Pour `auth/unauthorized-domain`, faire ajouter le domaine exact de l’application à la liste des domaines autorisés Firebase.

## « Je suis connecté, mais je ne peux pas enregistrer »
Vérifier si l’adresse e-mail est confirmée, si le rôle dispose de l’action et si Firestore autorise l’opération. Une erreur de permission n’est pas nécessairement un problème de mot de passe.

## « Je ne vois pas un club, une annonce ou un produit »
Vérifier son statut de publication, sa visibilité publique, sa modération, les filtres et le rôle courant. Les contenus privés ou en attente ne sont pas nécessairement visibles dans l’espace public.

## « Mon menu ne contient pas toutes les rubriques »
Les menus sont filtrés selon le rôle. Changer de rôle ne confère pas les droits métier. Demander à l’administrateur de vérifier le profil et les validations nécessaires.

## « Une carte ne s’affiche pas »
Vérifier la connexion au fond de carte OpenStreetMap et l’accès aux services publics Nominatim/Overpass. Les recherches récentes peuvent être servies depuis le cache local. En cas de limitation temporaire, réessayer plus tard ou saisir les coordonnées manuellement.

## « Une séance n’accepte plus de réservation »
Vérifier la capacité, la date, le statut, les places restantes, le club, les éventuels conflits et l’éligibilité du membre.

## « Le solde d’une carte ne semble pas correct »
Ne pas répéter le paiement ou le débit immédiatement. Vérifier l’historique, le statut de la carte, les reçus et les opérations récentes. Faire contrôler le journal par une personne habilitée.

## « Une commande n’avance pas »
Vérifier son statut, le vendeur, le paiement et les actions de traitement disponibles. Un statut en attente ne signifie pas que la commande est remise au client.

## « Les données ne sont pas identiques sur deux appareils »
Vérifier si le module est réellement synchronisé dans Firestore, si le compte est connecté et vérifié, si le réseau fonctionne et si la synchronisation est terminée. Les données stockées dans IndexedDB/localStorage restent liées au navigateur local.

## « L’application affiche un écran blanc ou ne se met pas à jour »
Recharger la page, vérifier la connexion, essayer une fenêtre privée et vérifier si une ancienne version PWA/service worker est conservée. Si le problème persiste, transmettre le navigateur, l’appareil, l’heure, l’action précédente et une capture sans données privées à l’équipe technique.

---

# 24. Guide de formation par profil

## Formation administrateur — parcours recommandé

1. Connexion et vérification du compte.
2. Compréhension des rôles et des permissions.
3. Paramétrage de l’organisation et de la devise.
4. Création et validation des clubs.
5. Gestion des responsables et des coachs.
6. Préinscriptions, dossiers et assurances.
7. Gestion des adhérents et abonnements.
8. Création du planning et prévention des conflits.
9. Kiosque et suivi des présences.
10. Paiements, cartes prépayées et caisse.
11. Catalogue, extras, commandes et publicités.
12. Tournois, groupes, défis et fidélité.
13. Gouvernance, alertes et sauvegardes.
14. Vérification des journaux et des opérations sensibles.

**Exercice pratique :** créer un club de démonstration, ajouter un coach, créer une séance, inscrire un membre, pointer sa présence et vérifier les indicateurs.

## Formation responsable de club

1. Vérifier le club attribué.
2. Contrôler les horaires et jours fériés.
3. Ajouter ou traiter un dossier membre.
4. Organiser une séance et affecter un coach.
5. Contrôler les réservations.
6. Utiliser le kiosque.
7. Traiter les extras et la caisse selon les droits.
8. Suivre les commandes et les feedbacks.
9. Produire les listes nécessaires.
10. Remonter les incidents à l’administrateur.

**Exercice pratique :** préparer une journée complète d’activité, de l’ouverture du planning à la clôture de caisse.

## Formation coach

1. Compléter son profil et ses spécialités.
2. Consulter ses horaires.
3. Vérifier les participants.
4. Enregistrer les présences selon les droits.
5. Préparer un plan d’entraînement.
6. Ajouter une note de suivi.
7. Enregistrer les performances et records.
8. Participer aux groupes et tournois.
9. Suivre les notifications et feedbacks.

**Exercice pratique :** préparer une séance, suivre trois participants et documenter leur progression.

## Formation adhérent

1. Créer et vérifier son compte.
2. Compléter son profil.
3. Consulter le club et son dossier.
4. Explorer le planning et réserver.
5. Présenter sa carte ou son QR au kiosque.
6. Consulter ses présences et performances.
7. Tenir son carnet d’entraînement.
8. Rejoindre un groupe et participer à un défi.
9. Consulter les annonces et le catalogue.
10. Gérer ses notifications et demander de l’aide.

**Exercice pratique :** réserver une séance, retrouver la réservation, enregistrer un objectif et consulter son suivi.

## Formation visiteur / extra / annonceur

1. Découvrir les clubs et les disciplines.
2. Explorer le planning public.
3. Consulter les tournois et le catalogue.
4. Comprendre les conditions d’accès ponctuel.
5. Pour un annonceur, compléter les informations de campagne.
6. Soumettre une annonce et attendre sa modération.
7. Vérifier les informations publiques avant partage.

---

# 25. Limites, sécurité et points de vigilance relevés dans le dépôt

Cette section est particulièrement importante pour NotebookLM : elle évite que l’assistant transforme une intention produit en garantie technique.

## 25.1 Interface et autorisation ne sont pas la même chose

Le code de navigation limite les écrans visibles selon le rôle. Les règles Firestore doivent cependant contrôler chaque lecture et écriture côté serveur. Il ne faut jamais considérer qu’un menu caché constitue une protection suffisante.

## 25.2 Écart entre la spécification de sécurité et les règles Firestore observées

Le dépôt contient `security_spec.md`, qui décrit une politique stricte : validation de schéma, existence des clubs parents, intégrité des relations, horodatages serveur, verrouillage des états terminaux et synchronisation atomique des adhésions aux groupes.

Les règles `firestore.rules` présentes à la révision analysée n’implémentent pas visiblement l’ensemble de ces exigences. Exemples à investiguer :
- création de groupes sans contrôle visible de l’existence du club parent ;
- création d’une adhésion de groupe sans contrôle visible du parent et de la synchronisation du compteur dans le même commit ;
- plusieurs collections acceptent des créations avec des validations de champs moins strictes que celles décrites dans la spécification ;
- les règles d’accès aux données doivent être comparées précisément aux parcours réels.

Il s’agit d’un écart de conformité à auditer, pas d’une conclusion selon laquelle toutes les données sont nécessairement exposées. Ne pas utiliser ce guide comme preuve de conformité réglementaire ou comme audit de sécurité certifié.

## 25.3 Données locales et Cloud

La base locale utilise IndexedDB et un repli localStorage. Firestore synchronise certaines collections et certains profils. La couverture est partielle et doit être vérifiée pour chaque type de donnée. Ne jamais promettre une synchronisation universelle ou une sauvegarde Cloud complète sans test.

## 25.4 Modules expérimentaux

Les modules du Labo Innovation peuvent contenir des simulations, des outils locaux et des expériences interactives. Ils ne doivent pas être présentés comme des dispositifs médicaux, des instruments de mesure certifiés, des systèmes de paiement ou des engagements contractuels.

## 25.5 Données personnelles et financières

Les données d’identité, de santé, de contact, de paiement et les justificatifs doivent être protégés. Limiter les accès, les exports et les partages. Les opérations financières nécessitent un historique contrôlable et une validation des droits.

## 25.6 État du build

À la révision analysée, le workflow GitHub Actions associé au commit `9ba0ea00abb55b4c37c5f73222c4d796094af136` est terminé avec succès. Cela confirme que le workflow de build et de déploiement a réussi pour ce commit. Cela ne prouve pas à lui seul que chaque module, test métier, règle Firestore ou parcours utilisateur fonctionne correctement.

---

# 26. Glossaire

| Terme | Définition |
|---|---|
| Adhérent / Client | Personne inscrite dans un club et disposant d’un espace personnel. |
| Extra | Visiteur ou utilisateur de prestations ponctuelles selon le parcours prévu. |
| Coach | Encadrant sportif associé à des disciplines et séances. |
| Club | Établissement sportif du réseau. |
| Abonnement | Formule d’accès avec une durée et des conditions. |
| Pass extra | Droit d’accès ponctuel à une séance ou une durée. |
| Carte prépayée | Support avec un solde monétaire interne pour les opérations compatibles. |
| Kiosque | Interface d’accueil pour rechercher/scanner les adhérents et enregistrer les entrées. |
| Présence | Enregistrement d’une participation à une activité. |
| PR | Personal Record, record personnel d’un adhérent. |
| Bracket | Tableau de progression d’une compétition. |
| Rapport Z | Synthèse de clôture de caisse d’une journée. |
| Modération | Processus de vérification avant publication ou activation. |
| PWA | Progressive Web App, application web installable selon le navigateur. |
| IndexedDB | Stockage local du navigateur utilisé pour conserver des données structurées. |
| Firestore | Base de données Cloud Firebase utilisée pour certaines données partagées. |
| Synchronisation | Transfert et mise à jour des données entre stockage local et Cloud. |
| Labo Innovation | Ensemble de modules expérimentaux et interactifs. |

---

# 27. Prompts conseillés pour NotebookLM

Utiliser ces demandes après avoir ajouté ce document comme source :

1. **Guide général :** « À partir de la source, explique PulseClub à un nouvel utilisateur qui ne connaît pas le logiciel. Présente les espaces, les rôles et les principaux parcours sans inventer de fonctions. »
2. **Guide administrateur :** « Transforme les sections administrateur en manuel de formation détaillé, avec procédures numérotées, prérequis, contrôles et erreurs fréquentes. »
3. **Guide adhérent :** « Crée un tutoriel simple pour un adhérent qui utilise PulseClub depuis son téléphone Android. »
4. **Guide responsable de club :** « Prépare une journée de formation pratique pour un responsable de club, depuis la planification jusqu’à la clôture de caisse. »
5. **Guide coach :** « Explique comment un coach utilise ses horaires, le suivi des présences, les plans d’entraînement et les records personnels. »
6. **FAQ :** « Génère une FAQ classée par thème et par profil, en séparant les réponses confirmées des points à vérifier. »
7. **Scénarios vidéo :** « Crée des scripts de tutoriels vidéo de 2 à 5 minutes, avec introduction, étapes à montrer à l’écran, narration et conclusion. »
8. **Audit de cohérence :** « Liste les affirmations du guide qui sont des descriptions fonctionnelles, celles qui sont des comportements confirmés par le code et celles qui demandent un test en production. »
9. **Support technique :** « Pour chaque problème utilisateur, propose un diagnostic progressif sans demander de mot de passe, de clé API ou de donnée personnelle. »
10. **Quiz de formation :** « Prépare un quiz par rôle avec questions, bonnes réponses et explications, uniquement à partir des informations de la source. »

## Consigne permanente à donner à NotebookLM

> Réponds exclusivement à partir des sources disponibles. Distingue les fonctions décrites, les comportements visibles dans le code et les fonctionnalités qui nécessitent une vérification. Ne fabrique jamais de bouton, d’écran, de permission, de règle de paiement ou de garantie de synchronisation. Lorsque l’information manque, indique clairement « à vérifier dans la version déployée ». Ne présente pas les outils expérimentaux comme des dispositifs médicaux ou des services certifiés.

---

# 28. Références techniques principales du dépôt

Pour approfondir une question, les fichiers les plus utiles sont :

- `README.md` : présentation générale et fonctionnalités annoncées.
- `src/App.tsx` : assemblage de l’application, navigation et orchestration des vues.
- `src/types/pulseclub.ts` : types et structure des données métier.
- `src/utils/roleAccess.ts` : rôles et écrans autorisés par l’interface.
- `src/components/shared/TutorialHubView.tsx` : 45 entrées de tutoriels et visite guidée.
- `src/components/client/ClientPortal.tsx` : espace adhérent.
- `src/components/admin/` : écrans d’administration.
- `src/components/panels/` : outils de planning et de coaching.
- `src/components/innovation/` : panneaux du Labo Innovation.
- `src/contexts/FirebaseContext.tsx` : état de connexion et méthodes d’authentification.
- `src/lib/firebase.ts` : initialisation Firebase.
- `src/lib/firestoreSync.ts` : accès et synchronisation Firestore.
- `src/utils/localDb.ts` : persistance locale IndexedDB/localStorage.
- `firestore.rules` : règles d’autorisation Firestore.
- `security_spec.md` : exigences de sécurité attendues.
- `firestore.rules.test.ts` : scénarios de tests des règles.
- `package.json` : scripts de développement, build, lint et tests.
- `.github/workflows/deploy-pages.yml` : build et déploiement GitHub Pages.

---

**Fin du guide — PulseClub, documentation utilisateur et base de connaissance NotebookLM.**
---

# Console Founder — gestion des référentiels et paramètres

PulseClub doit permettre au Founder de gérer les référentiels de l'application depuis des pages dédiées, sans modifier le code à chaque évolution métier.

## Principes de gouvernance

- Le Founder administre les référentiels globaux et les modèles proposés aux nouveaux clubs.
- Chaque club conserve ses propres paramètres, tarifs et choix locaux, isolés des autres établissements.
- Les administrateurs de club configurent uniquement les éléments autorisés dans leur périmètre.
- Les coaches et autres profils peuvent utiliser les référentiels et proposer de nouveaux éléments lorsque leurs permissions le permettent.
- Une proposition n'est pas automatiquement une donnée globale publiée : son statut et son circuit de validation dépendent du type de référentiel.
- Les droits doivent être appliqués dans Firestore Security Rules ou dans un backend de confiance ; cacher un bouton ne suffit pas.

## Pages d'administration Founder à prévoir

1. **Disciplines sportives** : créer, modifier, classer, activer, désactiver et archiver les disciplines. Les formulaires d'autocomplétion consomment le catalogue central.
2. **Abonnements** : gérer les modèles de formules, durées, avantages, règles d'éligibilité et valeurs suggérées. Les prix appliqués par un club peuvent rester locaux.
3. **Caisse** : gérer les catégories de recettes et dépenses, ainsi que les moyens de paiement autorisés.
4. **Événements et réservations** : gérer les types d'événements, formats de tournoi, types de réservation et règles communes.
5. **Fidélité et gamification** : gérer badges, défis, récompenses, points et règles de fidélité.
6. **Services et commerce** : gérer types de services, catégories de produits, unités, règles de stock, types de commandes et statuts configurables.
7. **Profils et permissions** : administrer les modèles de rôles et les délégations. Les permissions sensibles restent protégées par des contrôles de sécurité non contournables depuis l'interface.
8. **Modèles de clubs** : définir les paramètres par défaut, modules activés, valeurs initiales et données de démonstration.

## Cycle de vie d'un élément de catalogue

Chaque élément administrable devrait avoir un identifiant stable, un nom, une description éventuelle, une portée (globale ou club), un statut, un auteur, une date de création et une date de modification. Selon le besoin, ajouter catégorie, icône, ordre d'affichage et version.

Pour un élément déjà utilisé, privilégier la désactivation ou l'archivage plutôt que la suppression physique. Les historiques de paiement, réservations, abonnements, stocks et rapports doivent continuer à afficher les libellés associés à l'époque de l'opération.

## Données de démonstration et valeurs initiales

Les seeds sont réservés à la démonstration ou à l'initialisation contrôlée. Ils doivent être isolés des données de production, importés de façon idempotente et ne jamais écraser les réglages modifiés par Founder ou les données réelles d'un club.

## À vérifier pendant l'audit technique

L'inventaire initial repère notamment les formules dans src/data/seedData.ts, les unions métier dans src/types/pulseclub.ts, les agrégations de caisse dans src/utils/logic.ts, les clauses et assurances dans src/data/privacyClauses.ts, les règles de récompenses dans src/utils/joyLab.ts, les configurations publicitaires et les valeurs de secours dans les couches locale et Firestore.

Cet inventaire n'est pas une preuve d'exhaustivité. Chaque option visible dans un formulaire, filtre, calcul, rapport, valeur par défaut ou règle de validation doit être reliée à sa source de configuration et classée : globale Founder, locale au club, préférence utilisateur, constante technique/sécurité ou donnée de démonstration.

**Règle documentaire :** toute modification ou amélioration fonctionnelle doit être accompagnée de la mise à jour des guides et tutoriels concernés, y compris ce guide destiné à NotebookLM.

# Gestionnaire Founder — migration Firestore et listes exhaustives à chargement progressif

## Objectif

Les listes métier configurables ne doivent plus dépendre de tableaux et unions codés en dur dans l'application. Firestore devient la source de vérité pour les référentiels configurables. Le Founder dispose de pages dédiées pour consulter, créer et modifier ces données, avec une vue d'inventaire des données existantes.

## Ce que le Founder doit pouvoir parcourir

L'espace Founder doit couvrir, après inventaire réel du dépôt :

- référentiels globaux : disciplines, formules/modèles d'abonnement, catégories de recettes et dépenses, moyens de paiement, types d'événements/réservations, formats et règles de tournoi, badges, défis, récompenses, règles de fidélité, services, catégories de produits, unités, règles de stock, types et statuts de commandes ;
- paramètres et référentiels propres à chaque club, présentés séparément et avec leur club clairement identifié ;
- données opérationnelles existantes (clubs, profils/rôles, coachs, adhérents, inscriptions, abonnements, paiements, cartes, caisse, événements, tournois, présences, réservations, produits, commandes, annonces, demandes et journaux), dans les limites des droits et avec des actions adaptées au type de donnée.

Cette liste est un périmètre fonctionnel à vérifier contre les collections et modèles réellement présents. Une donnée transactionnelle ne doit pas être modifiable comme un simple élément de catalogue : les paiements, soldes, présences et historiques nécessitent des opérations métier contrôlées et auditables.

## Comportement des listes — Lazy loading

1. À l'ouverture d'une page, charger uniquement un premier lot borné (par exemple 25 ou 50 éléments selon le coût et le type de données).
2. Utiliser une pagination Firestore par curseur (limit et startAfter) avec un ordre stable et un champ de tri indexé.
3. Charger le lot suivant à la demande (défilement infini ou bouton « Charger plus »). Ne pas récupérer toute la collection en mémoire.
4. Afficher les états de chargement, erreur, liste vide, nombre connu si disponible et indicateur de fin de liste.
5. Préserver les filtres et le tri pendant la pagination. Les filtres et recherches doivent être exécutés côté Firestore lorsque possible ; une recherche limitée aux éléments déjà chargés doit être explicitement présentée comme locale à la page.
6. Prévoir actualisation, réinitialisation des filtres, pagination sans doublon et rafraîchissement après création/modification.
7. Le Founder peut consulter les éléments actifs, inactifs et archivés. Les éléments archivés restent consultables et ne sont plus proposés dans les formulaires métier.

## Pages de gestion

Chaque famille de référentiels dispose d'une page dédiée avec liste, recherche, filtres, détail et formulaire de création/édition. Les champs communs incluent identifiant stable, libellé, description, portée globale/club, statut, ordre, auteur et dates serveur. Les champs métier spécifiques sont validés selon leur domaine. Les opérations sensibles affichent une confirmation et produisent une entrée d'audit.

## Portée multiclubs

- Global : administré par Founder, disponible comme valeur de référence pour les clubs.
- Club : appartient à un clubId, modifiable uniquement dans ce périmètre par les rôles habilités ; jamais partagé accidentellement entre clubs.
- Utilisateur : préférence personnelle, sans effet sur les autres profils.
- Transactionnel : donnée opérationnelle consultable selon permissions et modifiable uniquement via une action métier sécurisée.
- Technique/sécurité : reste contrôlé par le code, les règles Firestore et les mécanismes d'autorisation fiables.
- Démonstration : isolée de la production et initialisée de façon idempotente.

## Migration sans perte

La migration doit importer les valeurs existantes sans écraser les paramètres déjà modifiés. Les IDs doivent être stables. Les données déjà référencées dans des paiements, abonnements, réservations ou rapports conservent leur signification historique même si le référentiel est renommé ou archivé. Les seeds ne doivent jamais se réexécuter en écrasant les données réelles.

## Sécurité

Le statut Founder doit être validé par une source d'autorité fiable côté Firebase, et non par une simple condition d'affichage ou un email contrôlé uniquement dans le navigateur. Les règles Firestore doivent contrôler chaque lecture et écriture, y compris l'accès aux données de chaque club. Un écran Founder ne doit jamais offrir un CRUD générique sur les données financières ou les permissions.

## État de réalisation

Le dépôt contient déjà quelques collections Firestore (notamment catalogue de produits et profils de rôles) et des constantes métier locales. Le plan de migration et les exigences de lazy loading sont documentés, mais la migration de tous les référentiels et le gestionnaire Founder complet restent à implémenter et tester. Ne pas présenter cette fonctionnalité comme disponible avant validation du code, des règles Firestore et des tests Emulator.
# Première page Founder — Données & Référentiels

Une première page « Données & Référentiels » est accessible dans la navigation du Founder principal. Elle propose des familles globales pour disciplines, abonnements, moyens de paiement, caisse, événements, tournois, fidélité, services, produits et commandes.

Pour chaque famille, le Founder peut créer un élément, modifier son libellé/description/ordre, le désactiver ou le restaurer. Les éléments désactivés restent stockés pour préserver l'historique. Chaque opération ajoute une entrée dans le journal d'audit.

La liste charge 25 éléments au maximum par requête, puis le bouton « Charger la suite » récupère la page suivante à l'aide d'un curseur Firestore. La recherche actuellement affichée filtre uniquement les éléments déjà chargés ; elle ne constitue pas encore une recherche globale sur l'ensemble de la collection.

Les collections utilisées sont platform_catalogs/{categoryId}/items/{itemId} et platform_catalog_audit/{auditId}. Les règles Firestore réservent lecture/écriture de ces données au Founder principal. Cette restriction doit être déployée avec les règles Firebase avant utilisation effective.

**Attention :** cette page constitue la première brique du chantier. Elle ne remplace pas encore les constantes des formulaires et des règles métier existants ; la migration de chaque consommateur, ainsi que l'inventaire paginé des données opérationnelles, doivent être réalisés progressivement et vérifiés avant de supprimer les anciennes valeurs locales.


---

# Mise à jour — Import initial des référentiels Founder (21 décembre 2026)

La page « Données & Référentiels » propose maintenant l'action **Importer les valeurs initiales**.

Cette opération publie dans Firestore les valeurs historiques connues pour les disciplines sportives, les formules d'abonnement, les moyens de paiement, les types d'événements et les formats de tournois.

## Procédure

1. Se connecter avec le compte Founder autorisé.
2. Ouvrir Administration puis « Données & Référentiels ».
3. Cliquer sur « Importer les valeurs initiales ».
4. Attendre le résultat indiquant le nombre d'éléments créés et le nombre d'éléments déjà présents.
5. Sélectionner chaque famille dans la liste pour vérifier les entrées.

## Garantie de préservation

L'import utilise des identifiants déterministes et vérifie chaque document avant création. Si un document portant cet identifiant existe déjà, il est conservé tel quel : son libellé, sa description, son statut et ses réglages ne sont pas écrasés. Chaque nouvelle création est inscrite dans le journal d'audit Founder.

Les formules reçoivent également des champs structurés (type, durée en jours, prix indicatif, devise, accès multi-clubs et cours inclus).

## Limites importantes

Cet import ne migre pas encore les références utilisées par les anciens formulaires, les fiches de clubs, les membres, les coachs, les événements ou les données locales IndexedDB. Les écrans continuent donc à utiliser certaines constantes historiques. L'import du catalogue n'est pas la preuve que tous les parcours consomment déjà Firestore.

La compilation, les tests Firebase et le déploiement doivent être vérifiés séparément. Ne pas déployer les règles Firestore ni considérer la migration comme terminée sans validation sur un projet de test.


---

# Mise à jour — Catalogue de disciplines dans les formulaires de clubs (21 décembre 2026)

Le formulaire de création et de modification d'un club lit maintenant les disciplines actives du catalogue global Firestore (`platform_catalogs/disciplines/items`).

## Fonctionnement

- Les éléments actifs sont lus dans l'ordre du champ `sortOrder`.
- Les valeurs historiques locales sont fusionnées aux valeurs distantes. Les anciens clubs restent donc modifiables même si certaines anciennes disciplines ont été archivées dans le catalogue.
- Si Firestore est indisponible, si l'utilisateur est hors ligne ou si les règles ne sont pas encore déployées, le formulaire conserve les disciplines historiques locales.
- La lecture du catalogue est ouverte aux utilisateurs authentifiés vérifiés ; les créations, modifications et suppressions restent réservées au Founder principal.

## Portée actuelle

Ce premier raccordement concerne uniquement le formulaire des clubs. Les formulaires de planning, tournois, extras, suivi, profils et coachs utilisent encore en partie leurs listes historiques. Les valeurs du catalogue ne doivent pas être considérées comme entièrement propagées à l'application avant la fin de ces raccordements.

La règle Firestore modifiée est dans le dépôt mais doit être testée puis déployée explicitement dans Firebase. Le hook utilise une lecture ponctuelle au montage ; il ne reçoit pas encore les modifications en temps réel. En cas de changement du catalogue, recharger la page ou remonter le formulaire pour récupérer la dernière liste.


---

# Annexe — Navigation mobile, barre inférieure et fenêtres de dialogue (21 décembre 2026)

## Barre inférieure

Sur les espaces administrateur, club, coach et extra, PulseClub affiche une barre de navigation fixe en bas de l'écran. Elle propose des raccourcis vers les sections principales, un bouton Menu et une action centrale contextuelle. Le bouton Menu ouvre le panneau latéral complet ; il ne faut donc pas chercher tous les modules dans les quatre raccourcis du dock.

La barre est conçue pour s'adapter à la largeur disponible et aux zones de sécurité des téléphones (encoche, bords arrondis et barre gestuelle). Si un écran semble trop court, faire défiler le contenu de l'écran plutôt que de tenter de cliquer sous la barre inférieure.

## Actions en bas d'un écran

Le contenu principal réserve désormais un espace inférieur correspondant à la barre fixe et à la zone système. Pour un écran long, faire défiler jusqu'aux actions Enregistrer, Valider, Annuler ou Fermer. Si une action reste masquée, vérifier la hauteur d'affichage du navigateur et remonter/descendre le contenu.

## Fenêtres de dialogue sur mobile

Les fenêtres de dialogue s'ouvrent comme une feuille depuis le bas sur téléphone et restent centrées sur les écrans plus larges. Leur hauteur est calculée à partir de la hauteur dynamique de l'écran, en tenant compte des zones système. La zone centrale du dialogue est défilable indépendamment de l'en-tête.

Procédure :
1. Ouvrir le dialogue et lire son titre.
2. Faire défiler son contenu jusqu'aux boutons d'action.
3. Utiliser le bouton de fermeture de l'en-tête ou l'action prévue dans le formulaire.
4. Ne pas confondre la barre de navigation de l'application avec les commandes du dialogue : une modale ouverte passe visuellement au premier plan.

**Limite de validation :** la compilation ne garantit pas l'absence de chevauchement sur tous les modèles Android. Les tests sur plusieurs tailles d'écran, avec clavier ouvert et navigation gestuelle, restent nécessaires.


---

# Annexe — Dépannage « Famille de données : Missing or insufficient permissions » (21 décembre 2026)

Le catalogue `platform_catalogs/{famille}/items/{élément}` ne contient que des métadonnées globales. Tout compte connecté peut désormais le lire, même si son adresse e-mail n'est pas vérifiée ; un visiteur anonyme reste bloqué. Les créations, modifications et archivages sont réservés au Founder principal (`forslog@gmail.com`) avec adresse vérifiée. Avant chaque écriture Founder, l'application recharge le profil Firebase et force le renouvellement du jeton.

## Publication obligatoire des règles

Un commit GitHub ou un déploiement GitHub Pages ne publie pas les règles Firestore. Les règles doivent être publiées sur le projet `resonant-botany-0drm3`, base nommée `ai-studio-multiclubs-6c5e6674-01b7-411f-8eac-23dd9ab7c3ec`.

Depuis un terminal authentifié avec Firebase CLI, à la racine du dépôt :

```bash
firebase deploy --only firestore:rules --project resonant-botany-0drm3
```

Vérifier dans Firebase Console que la publication cible bien la base nommée PulseClub et non `(default)`.

## Contrôles

1. Un utilisateur connecté peut lire les familles et leurs métadonnées.
2. Le Founder vérifié peut créer, modifier, désactiver et restaurer un élément.
3. Un compte non-Founder peut lire, mais ne peut pas écrire.
4. Un visiteur déconnecté ne peut pas lire le catalogue.
5. Si l'erreur persiste, contrôler le projet et l'ID de base sélectionnés dans Firebase Console et republier les règles du dépôt.

Ne jamais corriger cette erreur en ouvrant les collections privées `users`, `members`, `payments`, `enrollments` ou les données opérationnelles des clubs à tous les utilisateurs.


---

# Correctif — Création d'adhérent et vocabulaire Cloud (21 décembre 2026)

## Création d'un adhérent

Le formulaire ne suppose plus que la base locale contient déjà une formule d'abonnement. Il vérifie la liste des formules, écarte les entrées incomplètes (prix non numérique ou durée invalide), puis utilise les formules standards PulseClub comme solution de secours si aucune formule valide n'est encore disponible. La formule effective est recalculée si la sélection historique n'existe plus. Le contrôle du tarif est effectué avant tout calcul d'espèces, débit de carte ou création de l'adhérent.

Si aucune formule exploitable n'est disponible, l'utilisateur reçoit un message explicite et aucune opération de paiement ou d'adhésion n'est lancée. Les renouvellements utilisent la même liste de formules sécurisée.

## Vocabulaire de l'interface

Tous les textes destinés à l'utilisateur (boutons, titres, descriptions, toasts, erreurs, aides et tutoriels intégrés) doivent parler du **Cloud** : « Enregistrer dans le Cloud », « Synchronisation Cloud », « Compte Cloud », « Espace Cloud ». Les noms des SDK, imports, fichiers et services internes restent des détails techniques de développement et ne doivent pas apparaître dans l'interface.


**Terminologie complémentaire :** le gestionnaire des référentiels et les écrans de présentation emploient maintenant « Cloud » dans les libellés, boutons et messages d'erreur. Les erreurs techniques brutes sont normalisées avant affichage.

**Protection des messages UI :** les erreurs d'authentification et de profil sont maintenant normalisées avant affichage afin de remplacer toute mention accidentelle du nom des fournisseurs par « Cloud ». La présentation publique utilise également « Cloud synchronisation ».


---

# Correctif — Sécurisation des formules dans Inscriptions & Assurance (21 décembre 2026)

Le formulaire d'inscription utilise désormais une liste de formules vérifiée avant affichage et envoi. Les formules sans identifiant, libellé, prix numérique valide ou durée positive sont écartées. Si la liste locale est absente ou vide, les formules standard PulseClub servent de solution de secours. La sélection affichée est recalée sur une formule réellement disponible, y compris lorsque l'ancien dossier contient une sélection devenue indisponible.

Avant l'envoi, l'écran vérifie qu'une formule exploitable existe. Le dossier conserve alors l'identifiant de la formule effective. L'attestation retrouve également le libellé de la formule dans la liste sécurisée et reste consultable même si une ancienne base ne contient plus son catalogue local.

Ce mécanisme évite de confondre une formule manquante avec un prix nul et ne déclenche aucune modification du tarif historique des dossiers déjà enregistrés.


## Contrôle métier central des formules

La vérification ne se limite pas à l'interface. Lorsqu'un nouvel adhérent est enregistré ou qu'un abonnement est renouvelé, le traitement métier résout à nouveau la formule à partir du catalogue local validé. Si le catalogue est absent ou ne contient aucune formule exploitable, il utilise les formules standard de secours. Le paiement, le débit de carte et le calcul d'échéance utilisent uniquement cette formule résolue. Ainsi, une formule de secours proposée par le formulaire n'est pas rejetée simplement parce que l'ancien stockage local n'a pas encore été initialisé.

---

# Annexe — Migration cartographique OpenStreetMap

PulseClub a commencé la migration effective vers OpenStreetMap : recherche d’adresse Nominatim, découverte sportive Overpass et cartes intégrées OpenStreetMap sont maintenant présentes dans les parcours Clubs & Salles et Découverte Carte. Les contrôles de build, tests et validation navigateur restent nécessaires avant clôture définitive.

## Expérience attendue

- Carte des clubs avec marqueurs et attribution « © OpenStreetMap contributors ».
- Sélection d'une adresse ou d'un lieu via autocomplétion.
- Positionnement manuel du marqueur et enregistrement latitude/longitude.
- Géolocalisation uniquement après autorisation du navigateur.
- Consultation des résultats mis en cache lorsque le réseau est indisponible.

## Maîtrise des requêtes

Les recherches doivent être temporisées, dédupliquées et servies d'abord depuis un cache local persistant. Le géocodage distant ne doit pas être appelé à chaque caractère saisi. Les services publics OSM/Nominatim imposent des politiques d'utilisation : respecter attribution, cache HTTP, fréquence et interdiction de préchargement massif. Gratuité ne signifie pas disponibilité ou capacité illimitée.

## État du chantier

Le chantier est suivi dans docs/chantiers/OSM_Migration.md. L'intégration initiale est réalisée ; les validations de non-régression et de déploiement restent ouvertes.

---

# Mise à jour — Autocomplétion et réutilisation du cache local

PulseClub propose désormais des suggestions natives dans plusieurs formulaires. Elles sont alimentées par les données déjà présentes dans l'état local synchronisé avec Firestore et par le cache IndexedDB de l'application. L'objectif est de réutiliser les données déjà lues plutôt que de lancer une nouvelle lecture Firestore à chaque caractère.

## Champs déjà raccordés

- **Clubs & Salles :** nom, ville, adresse et responsable ; suggestions à partir des autres clubs et des coachs déjà chargés.
- **Planning :** titre d'activité, coach et salle/terrain ; suggestions limitées au club sélectionné.
- **Adhérents :** nom, téléphone et e-mail ; suggestions limitées aux membres du club sélectionné.
- **Pass extras :** nom du visiteur et téléphone ; suggestions limitées aux pass du club sélectionné.
- **Disciplines :** catalogue central Firestore, partagé entre les formulaires, avec cache local.

## Fonctionnement et limites actuelles

Le composant utilise le datalist natif du navigateur : la saisie reste libre, les suggestions sont facultatives et aucune valeur n'est imposée. Les listes proposées proviennent du snapshot local déjà chargé. Aucune requête Firestore supplémentaire n'est déclenchée à chaque frappe. Si une donnée existe dans Firestore mais n'a pas encore été synchronisée dans le snapshot local du formulaire, le mécanisme de recherche Firestore à la demande reste à compléter dans le chantier TASKS.md.

Les suggestions membres et pass extras sont filtrées par club afin d'éviter de mélanger les données entre établissements. Les listes se mettent à jour lorsque le snapshot local est actualisé après une modification.
