import { useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  AudioWaveform,
  Award,
  Banknote,
  Bell,
  BookOpen,
  Building2,
  CalendarClock,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Circle,
  Compass,
  CreditCard,
  Dumbbell,
  ExternalLink,
  Flag,
  Flame,
  GitBranch,
  GraduationCap,
  Heart,
  HeartHandshake,
  LayoutDashboard,
  Lightbulb,
  MapPin,
  Megaphone,
  MessageSquarePlus,
  MoonStar,
  Play,
  Printer,
  QrCode,
  Radio,
  Recycle,
  Rocket,
  RotateCcw,
  Scale,
  Search,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Sun,
  Ticket,
  Trophy,
  UserCog,
  Users,
  UsersRound,
  Wind,
  X,
} from 'lucide-react';
import type { AdminView, AppRole, ClientView } from '../../types/pulseclub';
import { Modal } from './UiPrimitives';
import { THEME_ASSETS } from '../../data/themeAssets';

type TutorialCategory =
  | 'all'
  | 'operations'
  | 'planning'
  | 'community'
  | 'finance'
  | 'innovation';

interface TutorialEntry {
  id: string;
  title: string;
  shortDesc: string;
  category: Exclude<TutorialCategory, 'all'>;
  roles: AppRole[];
  durationMin: number;
  icon: React.ComponentType<{ className?: string }>;
  adminTarget?: AdminView | 'organizer';
  clientTarget?: ClientView;
  steps: string[];
  proTip: string;
  pitfall: string;
}

const PROGRESS_KEY = 'pulseclub_tutorial_progress_v1';

const CATEGORY_LABELS: Record<TutorialCategory, string> = {
  all: 'Toutes catégories',
  operations: 'Opérations & Accès',
  planning: 'Terrain & Planning',
  community: 'Communauté & Perf.',
  finance: 'Finance & Boutique',
  innovation: 'Labo Innovation & Futur',
};

const ROLE_LABELS: Record<'all' | AppRole, string> = {
  all: 'Tous les rôles',
  admin: 'Admin',
  club: 'Club',
  coach: 'Coach',
  client: 'Adhérent',
  extra: 'Extra / Annonceur',
  visiteur: 'Visiteur',
};

const TUTORIALS: TutorialEntry[] = [
  {
    id: 'dashboard',
    title: 'Tableau de bord KPI & Alertes',
    shortDesc: 'Pilotez les revenus, présences, expirations et santé de chaque club en un regard.',
    category: 'operations',
    roles: ['admin'],
    durationMin: 2,
    icon: LayoutDashboard,
    adminTarget: 'dashboard',
    steps: [
      'Choisissez « Tous les clubs » ou un club précis dans le sélecteur en haut.',
      'Consultez les cartes KPI : membres actifs, extras encaissés, expirations imminentes.',
      'Repérez la barre d’assistant intuitif en haut qui propose des actions rapides.',
      'Cliquez sur une alerte pour ouvrir directement le module concerné.',
    ],
    proTip: 'Utilisez Ctrl+K (ou Cmd+K) n’importe où pour sauter vers un écran en 1 seconde.',
    pitfall: 'Oublier de réinitialiser le filtre de club peut masquer des chiffres d’autres salles.',
  },
  {
    id: 'organizer',
    title: 'Horaires & Coachs (Organisateur)',
    shortDesc: 'Créez des créneaux hebdomadaires, assignez un coach et évitez les conflits.',
    category: 'planning',
    roles: ['admin', 'club', 'coach'],
    durationMin: 3,
    icon: CalendarClock,
    adminTarget: 'organizer',
    steps: [
      'Sélectionnez le jour ou le club dans le panneau Horaires & Coachs.',
      'Ajoutez un créneau avec discipline, heure de début/fin, capacité et coach.',
      'Le détecteur automatique signale tout chevauchement d’horaire ou de salle.',
      'Modifiez ou dupliquez les créneaux récurrents pour gagner du temps.',
    ],
    proTip: 'Définissez toujours la capacité maximale pour que les inscriptions se bloquent automatiquement.',
    pitfall: 'Les plages dont l’heure de fin précède l’heure de début sont refusées par validation.',
  },
  {
    id: 'schedule',
    title: 'Planning Mensuel & Réservations',
    shortDesc: 'Visualisez les séances du mois, filtrez par discipline et réservez une place.',
    category: 'planning',
    roles: ['admin', 'client', 'extra'],
    durationMin: 2,
    icon: CalendarDays,
    adminTarget: 'schedule',
    clientTarget: 'schedule',
    steps: [
      'Naviguez par date avec le calendrier pilules horizontal ou la vue mensuelle.',
      'Filtrez les séances par discipline (Padel, Natation, Boxe, CrossFit…).',
      'Vérifiez le nombre de places restantes avant de valider une réservation.',
      'Consultez la chronologie animée des créneaux de la journée.',
    ],
    proTip: 'Les adhérents voient immédiatement leurs créneaux réservés dans leur portail.',
    pitfall: 'Vérifiez l’impact des jours fériés DZ avant d’ouvrir une série de séances.',
  },
  {
    id: 'members',
    title: 'Adhérents & Pass QR Dynamique',
    shortDesc: 'Créez des fiches membres, gérez les statuts d’abonnement et le QR anti-fraude.',
    category: 'operations',
    roles: ['admin', 'club'],
    durationMin: 3,
    icon: Users,
    adminTarget: 'members',
    steps: [
      'Cliquez sur « Nouvel adhérent » et renseignez identité, club et formule.',
      'Sur chaque fiche, vérifiez le statut automatique (Actif, Bientôt expiré, Expiré).',
      'Ouvrez le bouton « Pass » en haut à droite pour afficher le QR plein écran.',
      'Renouvelez ou ajoutez des points fidélité directement depuis la fiche.',
    ],
    proTip: 'Le code QR se rafraîchit dynamiquement pour empêcher les captures d’écran partagées.',
    pitfall: 'Contrôlez le nombre d’absences consécutives pour repérer tôt les risques de désinscription.',
  },
  {
    id: 'enrollments',
    title: 'Inscriptions, Dossiers & Assurances',
    shortDesc: 'Suivez les clauses de confidentialité, certificats médicaux et validations.',
    category: 'operations',
    roles: ['admin', 'club', 'client'],
    durationMin: 3,
    icon: ShieldCheck,
    adminTarget: 'enrollments',
    clientTarget: 'enrollment',
    steps: [
      'Ouvrez le dossier d’un adhérent pour vérifier les pièces justificatives.',
      'Faites valider les clauses de confidentialité et l’assurance sportive.',
      'Changez le statut (En attente → Validé) après contrôle.',
      'Suivez la complétude globale des dossiers du club.',
    ],
    proTip: 'Un dossier complet en amont fluidifie le passage en tournoi et en kiosque.',
    pitfall: 'Ne validez pas une inscription compétition sans date d’assurance à jour.',
  },
  {
    id: 'kiosk',
    title: 'Mode Kiosque (Entrée rapide)',
    shortDesc: 'Transformez une tablette en borne d’accueil pour valider les entrées en 1 scan.',
    category: 'operations',
    roles: ['admin', 'club'],
    durationMin: 2,
    icon: QrCode,
    adminTarget: 'kiosk',
    steps: [
      'Lancez « Mode Kiosque » depuis le menu latéral sur la tablette d’accueil.',
      'Recherchez ou scannez le code QR d’un adhérent.',
      'L’écran confirme instantanément si le statut est valide ou expiré.',
      'La présence est journalisée automatiquement dans Présences & Perf.',
    ],
    proTip: 'Le mode kiosque masque la barre d’assistant pour une interface d’accueil épurée.',
    pitfall: 'En cas de coupure réseau, les scans passent en file d’attente hors-ligne.',
  },
  {
    id: 'tracking',
    title: 'Présences, Absences & Performances',
    shortDesc: 'Pointez les séances, suivez les séries et enregistrez les scores de progression.',
    category: 'community',
    roles: ['admin', 'club', 'coach', 'client'],
    durationMin: 3,
    icon: Activity,
    adminTarget: 'tracking',
    clientTarget: 'progress',
    steps: [
      'Sélectionnez une séance ou un adhérent dans la vue Présences & Perf.',
      'Marquez chaque membre Présent, Absent ou Retard en un clic.',
      'Ajoutez une mesure de performance (ex: vitesse, charge, score cardio).',
      'Repérez automatiquement les séries de 3+ absences consécutives.',
    ],
    proTip: 'Croisez les absences avec le Radar de rétention dans le Labo Innovation.',
    pitfall: 'Pensez à sauvegarder les notes coach pour préparer la séance suivante.',
  },
  {
    id: 'training',
    title: 'Carnet d’Entraînement & Records (PR)',
    shortDesc: 'Planifiez vos séances, enregistrez vos records personnels et notes de coach.',
    category: 'community',
    roles: ['admin', 'club', 'coach', 'client'],
    durationMin: 2,
    icon: Dumbbell,
    adminTarget: 'training',
    clientTarget: 'training',
    steps: [
      'Ajoutez un objectif dans le plan d’entraînement avec la discipline.',
      'Enregistrez un nouveau Record Personnel (PR) avec valeur et unité.',
      'Ajoutez des notes techniques (coach ou auto-évaluation).',
      'Visualisez votre historique dans le PR Wrapped du Labo Innovation.',
    ],
    proTip: 'Un seul PR bien documenté par semaine suffit à alimenter vos graphiques de tendance.',
    pitfall: 'Gardez toujours la même unité (kg, min, reps) pour comparer fidèlement vos progrès.',
  },
  {
    id: 'tournaments',
    title: 'Tournois & Brackets Automatiques',
    shortDesc: 'Organisez des tableaux éliminatoires, saisissez les scores et suivez les vainqueurs.',
    category: 'planning',
    roles: ['admin', 'club', 'coach', 'client', 'extra'],
    durationMin: 3,
    icon: Trophy,
    adminTarget: 'tournaments',
    clientTarget: 'tournaments',
    steps: [
      'Créez un tournoi en choisissant le format, la discipline et le club.',
      'Inscrivez les joueurs ou équipes (les conditions d’éligibilité sont vérifiées).',
      'Saisissez les scores de chaque match : le vainqueur monte automatiquement.',
      'Activez une « Règle Mutante » depuis le Labo Innovation pour des éditions fun !',
    ],
    proTip: 'Prévoyez une fenêtre de repos suffisante entre deux tours en Padel ou Boxe.',
    pitfall: 'Vérifiez que les participants ont bien un statut compatible avant de lancer le bracket.',
  },
  {
    id: 'groups',
    title: 'Groupes & Cercles d’Intérêt',
    shortDesc: 'Créez des communautés internes par sport, horaire ou niveau pour animer le club.',
    category: 'community',
    roles: ['admin', 'club', 'coach', 'client', 'extra'],
    durationMin: 2,
    icon: UsersRound,
    adminTarget: 'groups',
    clientTarget: 'groups',
    steps: [
      'Parcourez les cercles existants (Padel matin, Running, Natation masters…).',
      'Rejoignez un groupe ou créez-en un nouveau avec description et discipline.',
      'Partagez vos rendez-vous collectifs et suivez la dynamique du groupe.',
    ],
    proTip: 'Les petits cercles de 8 à 16 membres génèrent le meilleur taux de présence.',
    pitfall: 'Précisez toujours le niveau requis dans le titre pour éviter les écarts trop grands.',
  },
  {
    id: 'badges',
    title: 'Badges, XP & Niveaux',
    shortDesc: 'Gamifiez l’assiduité grâce aux trophées débloquables et à la progression XP.',
    category: 'community',
    roles: ['admin', 'club', 'coach', 'client', 'extra'],
    durationMin: 2,
    icon: Award,
    adminTarget: 'badges',
    clientTarget: 'badges',
    steps: [
      'Consultez la grille complète des badges acquis et à débloquer.',
      'Chaque présence, défi validé ou PR enregistré fait monter la barre XP.',
      'Combinez vos badges avec le Passeport Multi-Clubs dans le Labo.',
    ],
    proTip: 'Valorisez les paliers de constance plutôt que la performance brute.',
    pitfall: 'Rappelez aux nouveaux membres leurs 3 premiers badges faciles pour booster leur motivation.',
  },
  {
    id: 'challenges',
    title: 'Défis Inter-Clubs',
    shortDesc: 'Mettez en compétition les différentes salles du réseau sur des objectifs collectifs.',
    category: 'community',
    roles: ['admin', 'club', 'coach', 'client', 'extra'],
    durationMin: 2,
    icon: Flame,
    adminTarget: 'challenges',
    clientTarget: 'challenges',
    steps: [
      'Consultez les défis en cours et le classement entre clubs.',
      'Réclamez votre récompense en points dès qu’un palier est atteint.',
      'Complétez avec les défis solidaires Éco-Watts dans le Labo Innovation.',
    ],
    proTip: 'Les défis courts (7 à 14 jours) maintiennent un pic d’engagement constant.',
    pitfall: 'Vérifiez que chaque adhérent est bien rattaché au bon club pour comptabiliser ses points.',
  },
  {
    id: 'extras',
    title: 'Extras & Séances à la Carte',
    shortDesc: 'Vendez des entrées ponctuelles, coachings privés et options sans abonnement.',
    category: 'finance',
    roles: ['admin', 'club', 'extra'],
    durationMin: 2,
    icon: Ticket,
    adminTarget: 'extras',
    steps: [
      'Sélectionnez le type d’extra, le club et le montant unitaire.',
      'Ajoutez éventuellement une remise ou quantité : le total se calcule seul.',
      'Encaissez en cash (avec rendu monnaie automatique) ou par carte prépayée.',
    ],
    proTip: 'Les extras sont idéaux pour convertir des visiteurs ponctuels en futurs abonnés.',
    pitfall: 'Vérifiez le solde disponible avant un débit sur carte prépayée.',
  },
  {
    id: 'payments',
    title: 'Paiements Cash & Cartes Prépayées',
    shortDesc: 'Gérez les encaissements espèces, le calcul de monnaie et les recharges prépayées.',
    category: 'finance',
    roles: ['admin'],
    durationMin: 3,
    icon: CreditCard,
    adminTarget: 'payments',
    clientTarget: 'card',
    steps: [
      'Ouvrez Paiements & Cartes pour voir tout l’historique des transactions.',
      'Pour un paiement espèces, saisissez la somme reçue : la monnaie s’affiche en direct.',
      'Rechargez ou contrôlez les cartes prépayées des adhérents.',
      'Les adhérents consultent leur solde et historique dans « Ma Carte ».',
    ],
    proTip: 'Chaque opération alimente automatiquement la Caisse & Rapport Z du jour.',
    pitfall: 'Ne validez pas une transaction cash sans confirmer le montant rendu au client.',
  },
  {
    id: 'cash_register',
    title: 'Caisse & Rapport Z du Jour',
    shortDesc: 'Clôturez la journée proprement, contrôlez les écarts et archivez le Z de caisse.',
    category: 'finance',
    roles: ['admin', 'club'],
    durationMin: 2,
    icon: Banknote,
    adminTarget: 'cash_register',
    steps: [
      'Vérifiez le fond de caisse initial et les encaissements du jour par méthode.',
      'Saisissez le montant réellement compté dans le tiroir.',
      'L’écart éventuel (surplus / manquant) est calculé automatiquement.',
      'Validez la clôture Z pour conserver un historique daté et fiable.',
    ],
    proTip: 'Clôturez toujours la caisse à heure fixe chaque soir pour éviter les oublis.',
    pitfall: 'N’incluez pas les paiements par carte prépayée dans le comptage physique des billets.',
  },
  {
    id: 'catalog',
    title: 'Catalogue & Commandes Boutique',
    shortDesc: 'Proposez équipements, textiles et compléments avec suivi des commandes.',
    category: 'finance',
    roles: ['admin', 'club', 'coach', 'client', 'extra'],
    durationMin: 2,
    icon: ShoppingBag,
    adminTarget: 'catalog',
    clientTarget: 'catalog',
    steps: [
      'Parcourez les articles par catégorie (équipements, textile, boissons…).',
      'Passez commande avec choix de quantité et mode de retrait au club.',
      'Les admins/clubs font avancer le statut : Reçue → Prête → Livrée.',
    ],
    proTip: 'Mettez en avant les packs débutants (raquette + balles) près de la saison Rentrée.',
    pitfall: 'Pensez à prévenir le membre dès qu’une commande passe en statut « Prête ».',
  },
  {
    id: 'ads',
    title: 'Publicités, Sponsors & Guide Formats',
    shortDesc: 'Consultez les campagnes actives et les formats ; création réservée aux Admin, Club, Coach et Extra.',
    category: 'finance',
    roles: ['admin', 'club', 'coach', 'client', 'extra'],
    durationMin: 2,
    icon: Megaphone,
    adminTarget: 'ads',
    clientTarget: 'ads',
    steps: [
      'Ouvrez la galerie pour visualiser les bannières actives et leurs clics.',
      'Cliquez sur « Guide dimensions & résolutions » pour préparer des visuels nets.',
      'Créez une campagne (rôles Admin, Club, Coach et Extra uniquement) ou modérez les propositions en attente.',
      'Cliquez sur une publicité pour ouvrir sa fiche détaillée complète.',
    ],
    proTip: 'Respectez les ratios recommandés dans le guide pour éviter tout recadrage.',
    pitfall: 'Les adhérents et visiteurs peuvent consulter les annonces mais ne peuvent pas en créer.',
  },
  {
    id: 'prints',
    title: 'Listes Imprimables',
    shortDesc: 'Générez des feuilles d’émargement, plannings et listes papier prêts à imprimer.',
    category: 'operations',
    roles: ['admin', 'club', 'coach'],
    durationMin: 1,
    icon: Printer,
    adminTarget: 'prints',
    steps: [
      'Sélectionnez le type de document (émargement, adhérents, tournoi, extras).',
      'Filtrez par club ou discipline si besoin.',
      'Cliquez sur Imprimer / PDF pour un rendu propre format A4.',
    ],
    proTip: 'Conservez une copie papier des feuilles d’émargement pour les événements majeurs.',
    pitfall: 'Vérifiez l’orientation paysage/portrait selon la largeur du tableau.',
  },
  {
    id: 'clubs',
    title: 'Clubs, Salles & Carte Interactive',
    shortDesc: 'Administrez vos différentes adresses, logos, coordonnées GPS et horaires.',
    category: 'planning',
    roles: ['admin', 'club', 'client'],
    durationMin: 2,
    icon: Building2,
    adminTarget: 'clubs',
    clientTarget: 'clubs_map',
    steps: [
      'Consultez la fiche de chaque club (adresse, capacité, disciplines, logo).',
      'Ajustez la position GPS avec le sélecteur de lieu interactif.',
      'Les adhérents explorent tous vos clubs sur la « Carte Clubs ».',
    ],
    proTip: 'Renseignez les coordonnées exactes pour calculer les distances réelles.',
    pitfall: 'Ne supprimez jamais un club actif sans réaffecter ses membres.',
  },
  {
    id: 'map_discovery',
    title: 'Découverte Carte & Lieux',
    shortDesc: 'Recherchez des installations sportives voisines et pré-remplissez une fiche club.',
    category: 'planning',
    roles: ['admin'],
    durationMin: 2,
    icon: Compass,
    adminTarget: 'map_discovery',
    steps: [
      'Saisissez une ville, un quartier ou un nom de complexe sportif.',
      'Comparez les résultats affichés sur la carte.',
      'Importez les coordonnées en 1 clic vers le formulaire de création de club.',
    ],
    proTip: 'Idéal pour repérer de nouveaux partenaires Padel ou piscines lors d’une expansion.',
    pitfall: 'La recherche dépend de la disponibilité de Nominatim/Overpass ; les résultats déjà consultés restent disponibles dans le cache local.',
  },
  {
    id: 'holidays',
    title: 'Jours Fériés DZ & Calendrier',
    shortDesc: 'Anticipez les fermetures nationales et religieuses avec impact automatique sur le planning.',
    category: 'planning',
    roles: ['admin', 'club', 'coach'],
    durationMin: 1,
    icon: Flag,
    adminTarget: 'holidays',
    steps: [
      'Parcourez la liste des jours fériés officiels et événements saisonniers.',
      'Ajoutez un jour de fermeture exceptionnel propre à un club.',
      'Communiquez les horaires aménagés aux adhérents via Notifications.',
    ],
    proTip: 'Les bannières saisonnières (Ramadan, Été, Rentrée…) adaptent l’ambiance visuelle.',
    pitfall: 'Informez au moins 7 jours avant une fermeture ou un tournoi spécial.',
  },
  {
    id: 'feedback',
    title: 'Feedbacks & Avis Membres',
    shortDesc: 'Recueillez les retours terrain, notes et suggestions d’amélioration continue.',
    category: 'community',
    roles: ['admin', 'club', 'coach', 'client', 'extra'],
    durationMin: 1,
    icon: MessageSquarePlus,
    adminTarget: 'feedback',
    clientTarget: 'feedback',
    steps: [
      'Un membre soumet une note, un thème et un commentaire libre.',
      'Les responsables suivent les tendances et répondent rapidement.',
      'Utilisez les retours récurrents pour alimenter les votes du Labo Innovation.',
    ],
    proTip: 'Traitez en priorité les feedbacks liés au confort, à la propreté et aux horaires.',
    pitfall: 'Ne laissez pas un avis négatif sans suivi : un simple message fidélise durablement.',
  },
  {
    id: 'notifications',
    title: 'Notifications & Rappels Intelligents',
    shortDesc: 'Centralisez les alertes d’expiration, confirmations de matchs et rappels navigateur.',
    category: 'operations',
    roles: ['admin', 'club', 'coach', 'client', 'extra'],
    durationMin: 1,
    icon: Bell,
    adminTarget: 'notifications',
    clientTarget: 'notifications',
    steps: [
      'Ouvrez la cloche ou l’onglet Notifications pour lire les alertes récentes.',
      'Activez les rappels intelligents pour ne manquer aucune échéance.',
      'Marquez les éléments lus pour garder le compteur clair.',
    ],
    proTip: 'Le badge rouge sur le menu mobile vous indique immédiatement le nombre d’alertes non lues.',
    pitfall: 'Sur certains navigateurs mobiles, il faut autoriser explicitement les notifications.',
  },
  {
    id: 'profile',
    title: 'Profil, Rôles & Connexion Cloud',
    shortDesc: 'Basculez entre Admin, Club, Coach, Adhérent et Extra ou connectez votre compte.',
    category: 'operations',
    roles: ['admin', 'club', 'coach', 'client', 'extra'],
    durationMin: 2,
    icon: UserCog,
    adminTarget: 'profile',
    clientTarget: 'profile',
    steps: [
      'Ouvrez Profil & Rôles pour changer instantanément de point de vue métier.',
      'Testez comment chaque profil (Club, Coach, Adhérent, Extra) voit l’application.',
      'Connectez votre compte Google/Cloud pour synchroniser les données publiques.',
    ],
    proTip: 'Pratique pour former une équipe : montrez à un coach exactement son écran dédié.',
    pitfall: 'Revenez en rôle Admin pour accéder aux paramètres globaux et paiements complets.',
  },
  {
    id: 'settings',
    title: 'Paramètres, Hors-Ligne & Sauvegardes',
    shortDesc: 'Configurez l’organisation, le thème, la file hors-ligne et l’import/export JSON.',
    category: 'operations',
    roles: ['admin'],
    durationMin: 2,
    icon: Settings,
    adminTarget: 'settings',
    steps: [
      'Personnalisez le nom de l’organisation, la devise et les options visuelles.',
      'Exportez régulièrement une sauvegarde JSON complète de la base locale.',
      'Restaurez une sauvegarde ou réinitialisez les données démo si besoin.',
      'Vérifiez le bouton Wifi/File de synchro en haut à droite quand le réseau coupe.',
    ],
    proTip: 'PulseClub est une PWA installable qui continue de tourner même sans Internet.',
    pitfall: 'Une réinitialisation efface vos saisies locales : exportez d’abord une sauvegarde.',
  },
  {
    id: 'innovation_v1',
    title: 'Labo Innovation (16 expériences v1)',
    shortDesc: 'Éco-Watts, Pactes binômes, Chimie duo, Carte corporelle, Capsules, Terrains Flash…',
    category: 'innovation',
    roles: ['admin', 'club', 'coach', 'client', 'extra'],
    durationMin: 4,
    icon: Sparkles,
    adminTarget: 'innovation',
    clientTarget: 'innovation',
    steps: [
      'Éco-Watts & Pactes : loguez vos watts verts et engagez-vous avec un binôme.',
      'Chimie Duo & Récup. : trouvez votre partenaire idéal et cochez vos courbatures par zone.',
      'Capsule Temporelle & Règle Mutante : scellez un objectif 90/180j et tirez une règle fun.',
      'Terrains Flash & Audio 3D : réservez un créneau minute et écoutez le coach stéréo.',
      'Matchmaking, Chrono Live, Plan des terrains, PR Wrapped, Passeport et Heatmap Happy Hour.',
    ],
    proTip: 'Utilisez le Radar de rétention (côté staff) pour relancer les membres en baisse de rythme.',
    pitfall: 'Pour le coach sonore 3D, portez impérativement des écouteurs stéréo gauche/droite.',
  },
  {
    id: 'innovation_v2',
    title: 'Labo Futur v2 (4 premières mondiales)',
    shortDesc: 'Bourse du Temps, Météo Biométrique, Troc A→B→C et Relais Fantôme Asynchrone.',
    category: 'innovation',
    roles: ['admin', 'club', 'coach', 'client', 'extra'],
    durationMin: 4,
    icon: Rocket,
    adminTarget: 'innovation',
    clientTarget: 'innovation',
    steps: [
      'Bourse du Temps : cédez des minutes non utilisées et simulez l’enchère hollandaise inversée.',
      'Météo Biométrique : partagez votre humeur pour adapter BPM musique, éclairage Kelvin et bulle zen.',
      'Troc de Talents : publiez une compétence offerte/cherchée et verrouillez une boucle triangulaire A→B→C.',
      'Relais Fantôme : défiez l’ombre d’un coéquipier en direct avec Sprint Boost et enregistrez votre courbe.',
      'Concepts Moonshot : votez pour les 6 prochaines innovations ou proposez la vôtre !',
    ],
    proTip: 'Testez une boucle triangulaire Padel → Yoga → Natation déjà prête dans Troc de Talents.',
    pitfall: 'Toutes les créations du Labo Futur v2 sont sauvegardées localement sur votre navigateur.',
  },
  {
    id: 'breath_bank_tuto',
    title: 'Banque de Souffle Collective',
    shortDesc: 'Cohérence cardiaque guidée qui alimente le réservoir calme de votre club.',
    category: 'innovation',
    roles: ['admin', 'club', 'coach', 'client', 'extra'],
    durationMin: 2,
    icon: Wind,
    adminTarget: 'innovation',
    clientTarget: 'innovation',
    steps: [
      'Ouvrez le Labo Innovation puis sélectionnez l’onglet « Souffle Collectif ».',
      'Choisissez votre protocole : 5-5 Cohérence, 4-7-8 Anti-stress ou 4-4-4-4 Box.',
      'Lancez la respiration et suivez l’anneau animé Inspire / Retiens / Expire.',
      'Appuyez sur « Verser à la banque » après au moins 5 secondes pour faire avancer l’objectif collectif.',
    ],
    proTip: 'Le protocole 4-7-8 est idéal juste après une séance intense de CrossFit ou de Boxe.',
    pitfall: 'Sur téléphone, la vibration haptique de fin fonctionne uniquement si le mode silencieux vibreur est actif.',
  },
  {
    id: 'fair_price_tuto',
    title: 'Tarif Équitable Dynamique (Anti-surge)',
    shortDesc: 'Plus vous accompagnez débutants ou seniors, plus le tarif de votre séance baisse.',
    category: 'innovation',
    roles: ['admin', 'club', 'coach', 'client', 'extra'],
    durationMin: 2,
    icon: Scale,
    adminTarget: 'innovation',
    clientTarget: 'innovation',
    steps: [
      'Ouvrez « Tarif Équitable » dans le Labo Innovation.',
      'Indiquez le prix normal du créneau et le type de partenaire accompagné (Débutant, Senior, Étudiant, Duo mixte).',
      'Activez si applicable les heures creuses solidaires ou le statut préférentiel.',
      'Vérifiez le détail transparent des remises puis validez votre créneau solidaire.',
    ],
    proTip: 'La remise cumulée est automatiquement plafonnée à -45% pour protéger l’équilibre du club.',
    pitfall: 'N’oubliez pas de renseigner le prix réel de base avant de simuler la réduction.',
  },
  {
    id: 'symphony_tuto',
    title: 'Symphonie Sonore du Club (Audio Live)',
    shortDesc: 'Générez et écoutez une ambiance audio unique accordée au rythme de votre salle.',
    category: 'innovation',
    roles: ['admin', 'club', 'coach', 'client', 'extra'],
    durationMin: 2,
    icon: AudioWaveform,
    adminTarget: 'innovation',
    clientTarget: 'innovation',
    steps: [
      'Rendez-vous sur « Symphonie Club » dans le Labo Innovation.',
      'Sélectionnez le club et une ambiance : Flow Zen, Focus Padel ou Cardio Pulse.',
      'Ajustez le curseur de volume ambiant et cliquez sur « Écouter la symphonie ».',
      'Enregistrez vos combinaisons préférées dans vos Signatures sonores archivées.',
    ],
    proTip: '100% généré localement dans votre navigateur : aucun streaming ni connexion requise.',
    pitfall: 'Pensez à arrêter la lecture audio avant de lancer une autre app musicale sur mobile.',
  },
  {
    id: 'karma_tuto',
    title: 'Registre Karma & Fair-Play',
    shortDesc: 'Récompensez les beaux gestes entre membres avec vos jetons Karma hebdomadaires.',
    category: 'innovation',
    roles: ['admin', 'club', 'coach', 'client', 'extra'],
    durationMin: 2,
    icon: Heart,
    adminTarget: 'innovation',
    clientTarget: 'innovation',
    steps: [
      'Ouvrez « Karma Fair-Play » dans le Labo Innovation.',
      'Choisissez le membre à remercier et le motif (Prêt matériel, Encouragement, Fair-Play, Rangement).',
      'Ajoutez un court message personnel et envoyez votre jeton Karma.',
      'Suivez le classement positif des Ambassadeurs Fair-Play et le Mur des beaux gestes.',
    ],
    proTip: 'Un club qui valorise le Fair-Play réduit naturellement les conflits sur les terrains.',
    pitfall: 'Vous disposez d’un budget limité de jetons : utilisez-les pour les gestes vraiment marquants.',
  },
  {
    id: 'silent_beacon_tuto',
    title: 'Balise Silence Social (Nouveau v4)',
    shortDesc: 'Indiquez en un tap si vous voulez rester dans votre bulle ou être rejoint, sans chat intrusif.',
    category: 'innovation',
    roles: ['admin', 'club', 'coach', 'client', 'extra'],
    durationMin: 2,
    icon: Radio,
    adminTarget: 'innovation',
    clientTarget: 'innovation',
    steps: [
      'Ouvrez « Silence Social » dans le Labo Innovation.',
      'Choisissez votre mode : Bulle Zen, Cherche spotter, Ouvert au duo ou Prêt à guider.',
      'Sélectionnez votre club, votre salle et la durée (30, 60 ou 90 min).',
      'Activez votre balise ou envoyez un « Signe muet » à un membre disponible.',
    ],
    proTip: 'Le mode « Bulle Zen » masque le bouton de contact pour préserver votre concentration.',
    pitfall: 'Pensez à choisir la bonne zone (plateau, court ou studio) pour être facilement repéré.',
  },
  {
    id: 'trust_vault_tuto',
    title: 'Coffre de Prêt Mutuel (Nouveau v4)',
    shortDesc: 'Prêtez et empruntez du petit matériel sportif entre membres sans caution via code casier.',
    category: 'innovation',
    roles: ['admin', 'club', 'coach', 'client', 'extra'],
    durationMin: 2,
    icon: ShieldCheck,
    adminTarget: 'innovation',
    clientTarget: 'innovation',
    steps: [
      'Accédez à « Coffre Confiance » dans le Labo Innovation.',
      'Déposez un objet oubliable (magnésie, balles, corde, rouleau) avec sa catégorie.',
      'Utilisez le code casier à 4 chiffres généré pour emprunter un équipement disponible.',
      'Cliquez sur « Marquer rendu » après usage pour renouveler le code et monter l’indice.',
    ],
    proTip: 'Chaque retour validé renforce l’indice de confiance collectif et régénère le code.',
    pitfall: 'Évitez de laisser un objet en statut « Emprunté » après l’avoir remis en casier.',
  },
  {
    id: 'golden_window_tuto',
    title: 'Fenêtre d’Or Circadienne (Nouveau v4)',
    shortDesc: 'Croisez votre chronotype et l’affluence réelle du club pour trouver votre créneau parfait.',
    category: 'innovation',
    roles: ['admin', 'club', 'coach', 'client', 'extra'],
    durationMin: 2,
    icon: Sun,
    adminTarget: 'innovation',
    clientTarget: 'innovation',
    steps: [
      'Ouvrez « Fenêtre d’Or » dans le Labo Innovation.',
      'Choisissez votre chronotype (Alouette, Équilibré ou Hibou).',
      'Ajustez vos heures de réveil et de coucher ainsi que votre club habituel.',
      'Consultez le créneau optimal sur la courbe 06h–23h puis verrouillez-le.',
    ],
    proTip: 'La courbe identifie aussi votre heure idéale de mobilité / récupération douce.',
    pitfall: 'Recalibrez vos horaires en période estivale ou lors de changements de rythme.',
  },
  {
    id: 'legacy_chain_tuto',
    title: 'Chaîne de Transmission Parrain–Recrue (Nouveau v4)',
    shortDesc: 'Suivez l’arbre de parrainage bienveillant pour intégrer durablement chaque nouveau membre.',
    category: 'innovation',
    roles: ['admin', 'club', 'coach', 'client', 'extra'],
    durationMin: 2,
    icon: GitBranch,
    adminTarget: 'innovation',
    clientTarget: 'innovation',
    steps: [
      'Rendez-vous sur « Transmission » dans le Labo Innovation.',
      'Saisissez le prénom du nouveau membre que vous accompagnez.',
      'Validez l’étape franchie : 1re visite guidée, Séance duo validée ou Badge transmis.',
      'Ajoutez un conseil partagé pour inspirer la suite de l’arbre communautaire.',
    ],
    proTip: 'Les nouveaux membres parrainés dès la 1re semaine restent beaucoup plus assidus.',
    pitfall: 'Complétez un court conseil concret plutôt qu’une note vide pour valoriser la transmission.',
  },
  {
    id: 'gear_life_tuto',
    title: 'Vie du Matériel & Re-Sport (Nouveau v5)',
    shortDesc: 'Suivez l’usure de vos chaussures, raquettes ou gants et offrez-leur une seconde vie.',
    category: 'innovation',
    roles: ['admin', 'club', 'coach', 'client', 'extra'],
    durationMin: 2,
    icon: Recycle,
    adminTarget: 'innovation',
    clientTarget: 'innovation',
    steps: [
      'Ouvrez « Vie du Matériel » dans le Labo Innovation.',
      'Ajoutez un équipement (chaussures, cordage, gants, balles) avec sa durée cible.',
      'Cliquez sur « +1 séance » après chaque entraînement pour faire évoluer la jauge.',
      'Dès 70 % d’usure, cliquez sur « Offrir seconde vie » pour le transmettre via Re-Sport.',
    ],
    proTip: 'Chaque don enregistre automatiquement 0,8 kg de déchets sportifs évités.',
    pitfall: 'N’attendez pas la blessure liée à l’usure des semelles pour surveiller votre jauge.',
  },
  {
    id: 'sensory_reset_tuto',
    title: 'Sas Sensoriel Post-Séance (Nouveau v5)',
    shortDesc: 'Rituel guidé de 3 minutes après l’effort : lumière, douche contrastée et hydratation.',
    category: 'innovation',
    roles: ['admin', 'club', 'coach', 'client', 'extra'],
    durationMin: 2,
    icon: MoonStar,
    adminTarget: 'innovation',
    clientTarget: 'innovation',
    steps: [
      'Rendez-vous sur « Sas Sensoriel » dans le Labo Innovation.',
      'Sélectionnez l’intensité : Douce, Intense, Compétition ou Tardive.',
      'Réglez la durée de l’effort pour calculer votre hydratation cible en ml.',
      'Lancez le minuteur de 3 minutes et cochez les 3 étapes pour valider le retour au calme.',
    ],
    proTip: 'Le mode « Tardive » évite l’eau glacée pour protéger votre endormissement.',
    pitfall: 'Buvez par petites gorgées régulières plutôt que tout le volume d’un seul coup.',
  },
  {
    id: 'friction_radar_tuto',
    title: 'Radar des Frictions Terrain (Nouveau v5)',
    shortDesc: 'Épinglez un détail gênant dans le club pour une amélioration continue visible par tous.',
    category: 'innovation',
    roles: ['admin', 'club', 'coach', 'client', 'extra'],
    durationMin: 2,
    icon: MapPin,
    adminTarget: 'innovation',
    clientTarget: 'innovation',
    steps: [
      'Ouvrez « Radar Frictions » dans le Labo Innovation.',
      'Sélectionnez la zone concernée (Fontaine eau, Rack Haltères, Douches, Ventilation…).',
      'Décrivez la micro-amélioration et posez votre épingle.',
      'Votez pour les épingles utiles ; le staff fait avancer le statut jusqu’à « Corrigé ».',
    ],
    proTip: 'Un vote rapide évite de créer des doublons et aide le club à prioriser.',
    pitfall: 'Restez précis (ex. numéro de douche ou court) pour accélérer l’intervention.',
  },
  {
    id: 'grace_streak_tuto',
    title: 'Série avec Jours de Grâce (Nouveau v5)',
    shortDesc: 'Gardez une constance sans culpabilité grâce à 2 jokers mensuels anti-rupture de série.',
    category: 'innovation',
    roles: ['admin', 'club', 'coach', 'client', 'extra'],
    durationMin: 2,
    icon: HeartHandshake,
    adminTarget: 'innovation',
    clientTarget: 'innovation',
    steps: [
      'Accédez à « Série avec Grâce » dans le Labo Innovation.',
      'Consultez votre rythme visuel sur 14 jours et vos jokers restants.',
      'Cliquez sur « Séance faite » les jours d’entraînement.',
      'En cas d’imprévu (Repos actif, Famille, Voyage, Récupération), activez un jour de grâce.',
    ],
    proTip: 'Protéger sa série réduit fortement les abandons après une semaine chargée.',
    pitfall: 'Gardez vos 2 jokers pour les vrais imprévus afin de conserver le rythme.',
  },
  {
    id: 'shortcuts_kibo',
    title: 'Raccourcis, Palette Ctrl+K & Kibo 3D',
    shortDesc: 'Maîtrisez les outils de productivité : recherche instantanée, mode sombre et compagnon.',
    category: 'innovation',
    roles: ['admin', 'club', 'coach', 'client', 'extra'],
    durationMin: 1,
    icon: Lightbulb,
    adminTarget: 'dashboard',
    clientTarget: 'home',
    steps: [
      'Appuyez sur Ctrl+K (ou Cmd+K sur Mac) pour ouvrir la palette de commandes.',
      'Basculez le thème clair/sombre depuis l’icône Soleil/Lune du bandeau supérieur.',
      'Sur mobile, utilisez la barre dock flottante en bas pour accéder aux vues clés.',
      'Interagissez avec l’assistant intuitif en haut de page pour des actions contextuelles.',
    ],
    proTip: 'En tapant « tuto » ou « labo » dans la palette, vous y accédez sans toucher la souris.',
    pitfall: 'Certains raccourcis clavier nécessitent de ne pas avoir le curseur actif dans un champ texte.',
  },
];

const GUIDED_TOUR_STEPS = [
  {
    title: 'Bienvenue dans PulseClub',
    desc: 'Votre plateforme tout-en-un pour gérer clubs, coachs, adhérents, tournois, boutiques et innovations uniques au monde — même hors-ligne.',
    badge: 'Étape 1 / 5',
    target: 'dashboard' as const,
  },
  {
    title: 'Pilotez planning, membres & entrées',
    desc: 'Horaires & Coachs gère les conflits automatiquement, le Mode Kiosque scanne les entrées en 1 seconde et les dossiers suivent les assurances.',
    badge: 'Étape 2 / 5',
    target: 'organizer' as const,
  },
  {
    title: 'Encaissez sans erreur (Cash & Prépayé)',
    desc: 'Le module Paiements calcule le rendu monnaie, les cartes prépayées suivent chaque crédit et le Rapport Z clôture votre caisse chaque soir.',
    badge: 'Étape 3 / 5',
    target: 'cash_register' as const,
  },
  {
    title: 'Explorez 20+ inventions mondiales',
    desc: 'Dans le Labo Innovation, découvrez la Bourse du Temps, la Météo Biométrique, le Troc triangulaire A→B→C, le Relais Fantôme et les 16 autres outils futuristes.',
    badge: 'Étape 4 / 5',
    target: 'innovation' as const,
  },
  {
    title: 'Gardez ce centre de tutoriels sous la main',
    desc: 'Cochez chaque étape au fil de votre progression, filtrez par rôle (Admin, Club, Coach, Adhérent, Extra) et ouvrez chaque écran directement depuis sa fiche.',
    badge: 'Étape 5 / 5',
    target: 'profile' as const,
  },
];

interface TutorialProgress {
  completedSteps: Record<string, number[]>;
}

function loadProgress(): TutorialProgress {
  try {
    const raw = window.localStorage.getItem(PROGRESS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as TutorialProgress;
      if (parsed && parsed.completedSteps) return parsed;
    }
  } catch {
    // ignore
  }
  return { completedSteps: {} };
}

function saveProgress(p: TutorialProgress): void {
  try {
    window.localStorage.setItem(PROGRESS_KEY, JSON.stringify(p));
  } catch {
    // ignore
  }
}

interface TutorialHubViewProps {
  role: AppRole;
  onNavigateAdmin?: (view: AdminView | 'organizer') => void;
  onNavigateClient?: (view: ClientView) => void;
}

export function TutorialHubView({
  role,
  onNavigateAdmin,
  onNavigateClient,
}: TutorialHubViewProps) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<TutorialCategory>('all');
  const [roleFilter, setRoleFilter] = useState<'all' | AppRole>('all');
  const [expandedId, setExpandedId] = useState<string>('gear_life_tuto');
  const [progress, setProgress] = useState<TutorialProgress>(() => loadProgress());
  const [tourOpen, setTourOpen] = useState(false);
  const [tourIndex, setTourIndex] = useState(0);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return TUTORIALS.filter((t) => {
      if (category !== 'all' && t.category !== category) return false;
      if (roleFilter !== 'all' && !t.roles.includes(roleFilter)) return false;
      if (!q) return true;
      return (
        t.title.toLowerCase().includes(q) ||
        t.shortDesc.toLowerCase().includes(q) ||
        t.steps.some((s) => s.toLowerCase().includes(q)) ||
        t.proTip.toLowerCase().includes(q)
      );
    });
  }, [query, category, roleFilter]);

  const masteredCount = useMemo(() => {
    return TUTORIALS.filter((t) => {
      const done = progress.completedSteps[t.id] || [];
      return done.length >= t.steps.length;
    }).length;
  }, [progress]);

  const totalPct = Math.round((masteredCount / TUTORIALS.length) * 100);

  const toggleStep = (tutorialId: string, stepIdx: number) => {
    setProgress((prev) => {
      const cur = prev.completedSteps[tutorialId] || [];
      const exists = cur.includes(stepIdx);
      const nextList = exists ? cur.filter((x) => x !== stepIdx) : [...cur, stepIdx];
      const next: TutorialProgress = {
        completedSteps: { ...prev.completedSteps, [tutorialId]: nextList },
      };
      saveProgress(next);
      return next;
    });
  };

  const markAllDone = (t: TutorialEntry) => {
    setProgress((prev) => {
      const next: TutorialProgress = {
        completedSteps: {
          ...prev.completedSteps,
          [t.id]: t.steps.map((_, i) => i),
        },
      };
      saveProgress(next);
      return next;
    });
  };

  const resetProgress = () => {
    const empty: TutorialProgress = { completedSteps: {} };
    setProgress(empty);
    saveProgress(empty);
  };

  const openFeature = (t: TutorialEntry) => {
    if (role === 'client') {
      if (t.clientTarget && onNavigateClient) {
        onNavigateClient(t.clientTarget);
      }
      return;
    }
    if (t.adminTarget && onNavigateAdmin) {
      onNavigateAdmin(t.adminTarget);
    } else if (t.clientTarget && onNavigateClient) {
      onNavigateClient(t.clientTarget);
    }
  };

  const canOpenDirectly = (t: TutorialEntry) => {
    if (role === 'client') return Boolean(t.clientTarget && onNavigateClient);
    return Boolean(t.adminTarget && onNavigateAdmin);
  };

  return (
    <div className="space-y-6">
      {/* Hero header */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#14404E] via-[#184D5D] to-[#22667A] p-6 text-white shadow-lg">
        <img
          src={THEME_ASSETS.tutorialHub}
          alt="Académie et guide PulseClub"
          referrerPolicy="no-referrer"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-35"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#0B242C]/92 via-[#14404E]/80 to-[#14404E]/40" />
        <div className="relative flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-2 max-w-2xl">
            <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-[#F5AA46]">
              <GraduationCap className="h-4 w-4" />
              Académie PulseClub · Guide complet
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold">
              Tutoriel interactif de toutes les fonctionnalités
            </h2>
            <p className="text-sm text-white/80">
              {TUTORIALS.length} fiches détaillées couvrant 100% de la plateforme : opérations,
              planning, tournois, caisse, boutiques, mode hors-ligne et toutes les innovations
              mondiales du Labo Futur.
            </p>
            <div className="flex flex-wrap items-center gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => {
                  setTourIndex(0);
                  setTourOpen(true);
                }}
                className="inline-flex items-center gap-2 rounded-2xl bg-[#F5AA46] px-4 py-2.5 text-xs sm:text-sm font-extrabold text-[#14404E] hover:bg-[#F7B762] cursor-pointer"
              >
                <Play className="h-4 w-4" />
                Lancer le tour guidé express
              </button>
              <button
                type="button"
                onClick={resetProgress}
                className="inline-flex items-center gap-1.5 rounded-2xl bg-white/10 px-3.5 py-2.5 text-xs font-bold text-white hover:bg-white/20 cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Réinitialiser ma progression
              </button>
            </div>
          </div>

          <div className="rounded-3xl bg-white/10 p-4 backdrop-blur-sm min-w-[230px] space-y-2">
            <div className="flex items-center justify-between text-xs font-bold">
              <span className="text-white/80">Progression globale</span>
              <span className="text-[#F5AA46] tabular-nums">{totalPct}%</span>
            </div>
            <div className="h-2.5 rounded-full bg-white/15 overflow-hidden">
              <div
                className="h-full rounded-full bg-[#F5AA46] transition-all duration-300"
                style={{ width: `${totalPct}%` }}
              />
            </div>
            <p className="text-xs text-white/85 tabular-nums">
              <strong>{masteredCount}</strong> / {TUTORIALS.length} modules maîtrisés
            </p>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm dark:border-white/10 dark:bg-[#112831] space-y-3">
        <div className="grid gap-3 md:grid-cols-3">
          <div className="relative md:col-span-2">
            <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Rechercher un tutoriel (ex: caisse, QR, troc, fantôme, tournoi…)"
              className="field-input pl-10 text-sm"
            />
          </div>
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value as 'all' | AppRole)}
            className="field-select text-sm"
          >
            {(Object.keys(ROLE_LABELS) as ('all' | AppRole)[])
              .filter((r) => r !== 'admin')
              .map((r) => (
                <option key={r} value={r}>
                  {ROLE_LABELS[r]}
                </option>
              ))}
          </select>
        </div>

        <div className="flex gap-2 overflow-x-auto no-scrollbar pb-0.5">
          {(Object.keys(CATEGORY_LABELS) as TutorialCategory[]).map((cat) => {
            const active = category === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold transition whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-[#14404E] text-white'
                    : 'bg-slate-100 text-[#14404E] hover:bg-slate-200 dark:bg-white/5 dark:text-slate-200 dark:hover:bg-white/10'
                }`}
              >
                {CATEGORY_LABELS[cat]}
              </button>
            );
          })}
        </div>
      </div>

      {/* Tutorial Cards */}
      <div className="grid gap-3.5 md:grid-cols-2">
        {filtered.map((t) => {
          const Icon = t.icon;
          const expanded = expandedId === t.id;
          const doneList = progress.completedSteps[t.id] || [];
          const isMastered = doneList.length >= t.steps.length;

          return (
            <div
              key={t.id}
              className={`rounded-3xl border bg-white dark:bg-[#112831] shadow-sm transition ${
                isMastered
                  ? 'border-emerald-300 dark:border-emerald-500/40'
                  : expanded
                  ? 'border-[#14404E]/50 dark:border-[#F5AA46]/40'
                  : 'border-slate-200 dark:border-white/10'
              }`}
            >
              <button
                type="button"
                onClick={() => setExpandedId(expanded ? '' : t.id)}
                className="w-full p-5 text-left flex items-start gap-3.5 cursor-pointer"
              >
                <div
                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${
                    isMastered
                      ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                      : 'bg-[#FFF0DF] text-[#14404E] dark:bg-[#F5AA46]/20 dark:text-[#F5AA46]'
                  }`}
                >
                  {isMastered ? <CheckCircle2 className="h-5 w-5" /> : <Icon className="h-5 w-5" />}
                </div>
                <div className="flex-1 min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-600 dark:bg-white/10 dark:text-slate-300">
                      {CATEGORY_LABELS[t.category]}
                    </span>
                    <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                      {t.durationMin} min · {doneList.length}/{t.steps.length} étapes
                    </span>
                  </div>
                  <h3 className="font-display text-base font-extrabold text-[#14404E] dark:text-white">
                    {t.title}
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-300">{t.shortDesc}</p>
                </div>
                <span className="text-slate-400 mt-1 shrink-0">
                  {expanded ? <ChevronUp className="h-5 w-5" /> : <ChevronDown className="h-5 w-5" />}
                </span>
              </button>

              {expanded && (
                <div className="border-t border-slate-100 dark:border-white/10 px-5 pb-5 pt-4 space-y-4">
                  {/* Steps checklist */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <p className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#14404E] dark:text-[#F5AA46]">
                        <BookOpen className="h-3.5 w-3.5" />
                        Étapes pas-à-pas
                      </p>
                      {!isMastered && (
                        <button
                          type="button"
                          onClick={() => markAllDone(t)}
                          className="text-[11px] font-bold text-teal-700 hover:underline dark:text-teal-300 cursor-pointer"
                        >
                          Tout cocher
                        </button>
                      )}
                    </div>
                    {t.steps.map((step, idx) => {
                      const checked = doneList.includes(idx);
                      return (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => toggleStep(t.id, idx)}
                          className={`w-full text-left flex items-start gap-2.5 rounded-2xl border p-2.5 text-xs transition cursor-pointer ${
                            checked
                              ? 'border-emerald-200 bg-emerald-50/70 text-emerald-900 dark:border-emerald-500/30 dark:bg-emerald-950/20 dark:text-emerald-200'
                              : 'border-slate-200/80 bg-slate-50/60 text-slate-700 hover:bg-slate-100 dark:border-white/10 dark:bg-white/5 dark:text-slate-200'
                          }`}
                        >
                          {checked ? (
                            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 mt-0.5" />
                          ) : (
                            <Circle className="h-4 w-4 shrink-0 text-slate-400 mt-0.5" />
                          )}
                          <span className={checked ? 'line-through opacity-85' : ''}>
                            <strong>{idx + 1}.</strong> {step}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Tip & Pitfall */}
                  <div className="grid gap-2.5 sm:grid-cols-2">
                    <div className="rounded-2xl bg-[#FFF8F0] border border-[#F5AA46]/30 p-3 text-xs text-[#14404E] dark:bg-[#F5AA46]/10 dark:text-[#FCE7CB]">
                      <p className="inline-flex items-center gap-1 font-extrabold mb-1">
                        <Lightbulb className="h-3.5 w-3.5 text-[#F5AA46]" />
                        Astuce pro
                      </p>
                      <p className="leading-relaxed">{t.proTip}</p>
                    </div>
                    <div className="rounded-2xl bg-rose-50/70 border border-rose-200/70 p-3 text-xs text-rose-900 dark:bg-rose-950/25 dark:border-rose-500/25 dark:text-rose-200">
                      <p className="inline-flex items-center gap-1 font-extrabold mb-1">
                        <AlertTriangle className="h-3.5 w-3.5 text-rose-500" />
                        À éviter
                      </p>
                      <p className="leading-relaxed">{t.pitfall}</p>
                    </div>
                  </div>

                  {/* Footer: Roles + open action */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <div className="flex flex-wrap gap-1">
                      {t.roles.map((r) => (
                        <span
                          key={r}
                          className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-600 dark:bg-white/10 dark:text-slate-300"
                        >
                          {ROLE_LABELS[r]}
                        </span>
                      ))}
                    </div>
                    {canOpenDirectly(t) && (
                      <button
                        type="button"
                        onClick={() => openFeature(t)}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-[#14404E] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#1A5263] cursor-pointer"
                      >
                        <ExternalLink className="h-3.5 w-3.5 text-[#F5AA46]" />
                        Ouvrir ce module
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {filtered.length === 0 && (
        <div className="rounded-3xl border border-dashed border-slate-300 p-10 text-center text-sm text-slate-500 dark:border-white/15 dark:text-slate-400">
          Aucun tutoriel ne correspond à cette recherche. Essayez un autre mot-clé.
        </div>
      )}

      {/* Express Guided Tour Modal */}
      <Modal
        open={tourOpen}
        onClose={() => setTourOpen(false)}
        title={GUIDED_TOUR_STEPS[tourIndex].title}
        subtitle={GUIDED_TOUR_STEPS[tourIndex].badge}
        maxWidth="max-w-lg"
      >
        <div className="space-y-5">
          <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            {GUIDED_TOUR_STEPS[tourIndex].desc}
          </p>

          {/* Progress dots */}
          <div className="flex items-center gap-1.5">
            {GUIDED_TOUR_STEPS.map((_, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setTourIndex(idx)}
                aria-label={`Aller à l’étape ${idx + 1}`}
                className={`h-2 rounded-full transition-all cursor-pointer ${
                  idx === tourIndex ? 'w-8 bg-[#F5AA46]' : 'w-2 bg-slate-200 dark:bg-white/20'
                }`}
              />
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
            <button
              type="button"
              disabled={tourIndex === 0}
              onClick={() => setTourIndex((i) => Math.max(0, i - 1))}
              className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-slate-200 px-3.5 text-xs font-bold text-slate-700 disabled:opacity-40 hover:bg-slate-50 dark:border-white/15 dark:text-slate-200 cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4" />
              Précédent
            </button>

            <div className="flex items-center gap-2">
              {role !== 'client' && onNavigateAdmin && (
                <button
                  type="button"
                  onClick={() => {
                    onNavigateAdmin(GUIDED_TOUR_STEPS[tourIndex].target);
                    setTourOpen(false);
                  }}
                  className="inline-flex min-h-[44px] items-center gap-1 rounded-xl bg-[#FFF0DF] px-3.5 text-xs font-bold text-[#14404E] hover:bg-[#FBE0BC] dark:bg-[#F5AA46]/20 dark:text-[#F5AA46] cursor-pointer"
                >
                  Voir l’écran
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              )}

              {tourIndex < GUIDED_TOUR_STEPS.length - 1 ? (
                <button
                  type="button"
                  onClick={() => setTourIndex((i) => i + 1)}
                  className="inline-flex min-h-[44px] items-center gap-1 rounded-xl bg-[#14404E] px-4 text-xs font-bold text-white hover:bg-[#1A5263] cursor-pointer"
                >
                  Suivant
                  <ChevronRight className="h-4 w-4 text-[#F5AA46]" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setTourOpen(false)}
                  className="inline-flex min-h-[44px] items-center gap-1 rounded-xl bg-emerald-600 px-4 text-xs font-bold text-white hover:bg-emerald-700 cursor-pointer"
                >
                  Terminer
                  <CheckCircle2 className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>
        </div>
      </Modal>
    </div>
  );
}
