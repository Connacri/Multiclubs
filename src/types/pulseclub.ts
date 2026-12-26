export type CurrencyCode = 'DZD' | 'EUR' | 'MAD' | 'CHF' | 'CAD';

export type Discipline = string;

export type MembershipPlanType = 'mensuel' | 'trimestriel' | 'annuel' | 'multi_clubs';

export type MemberStatus =
  | 'actif'
  | 'expire_bientot'
  | 'suspendu'
  | 'expire'
  | 'en_attente'
  | 'revoque';

export type ModerationStatus =
  | 'en_attente'
  | 'valide'
  | 'pause'
  | 'suspendu'
  | 'revoque'
  | 'refusee';

export type PaymentMethod = 'cash' | 'carte_prepayee';

export type SessionKind = 'cours' | 'libre' | 'tournoi' | (string & {});

export type AttendanceStatus = 'present' | 'absent' | 'excuse';

export type ExtraPassUnit = 'seance' | 'heure';

export interface Club {
  id: string;
  ownerUid?: string;
  name: string;
  city: string;
  address: string;
  phone: string;
  capacity: number;
  disciplines: Discipline[];
  openingHours: string;
  imageUrl: string;
  galleryUrls?: string[];
  logoUrl?: string;
  managerName: string;
  rating: number;
  worksOnHolidays?: boolean;
  holidayHours?: string;
  lat?: number;
  lng?: number;
  googlePlaceId?: string;
  moderationStatus?: ModerationStatus;
  isPublic?: boolean;
  validatedBy?: string;
  validatedAt?: string;
  moderationReason?: string;
  lastUpdatedAt?: string;
  scheduleUpdatedAt?: string;
  lastWarningAt?: string;
  warningCount?: number;
  isVerified?: boolean;
  verificationStatus?: 'verifie' | 'non_verifie';
  verificationDossier?: ClubVerificationDossier;
}

export type ClubVerificationDocKind =
  | 'registre_commerce'
  | 'agrement_sportif'
  | 'piece_identite'
  | 'justificatif_adresse';

export interface ClubVerificationDocument {
  kind: ClubVerificationDocKind;
  label: string;
  fileName: string;
  fileSizeKb: number;
  mimeType: string;
  url?: string;
  storagePath?: string;
  uploadedAt: string;
}

export interface ClubVerificationDossier {
  registrationNumber?: string;
  taxId?: string;
  managerFullName?: string;
  address?: string;
  phone?: string;
  documents: ClubVerificationDocument[];
  isComplete: boolean;
  submittedAt?: string;
}

export interface PlanDefinition {
  id: MembershipPlanType;
  label: string;
  audience: string;
  durationDays: number;
  price: number;
  multiClub: boolean;
  includesClasses: boolean;
  highlight?: boolean;
}

export interface Member {
  id: string;
  ownerUid?: string;
  memberCode: string;
  fullName: string;
  email: string;
  phone: string;
  emergencyContact: string;
  clubId: string;
  clubIds?: string[];
  personalCoachId?: string;
  disciplines: Discipline[];
  planType: MembershipPlanType;
  startDate: string; // ISO YYYY-MM-DD
  endDate: string; // ISO YYYY-MM-DD
  status: MemberStatus;
  prepaidCardId?: string;
  performanceScore: number; // 0-100
  sessionsGoalPerWeek: number;
  age?: number;
  gender?: 'homme' | 'femme';
  interests?: string[];
  notes?: string;
  avatarUrl?: string;
  createdAt: string;
  approvalStatus?: ModerationStatus;
  validatedByClubId?: string;
  validatedBy?: string;
  validatedAt?: string;
  moderationReason?: string;
  updatedAt?: string;
}

export interface ExtraPass {
  id: string;
  guestName: string;
  phone: string;
  clubId: string;
  discipline: Discipline;
  unit: ExtraPassUnit;
  quantity: number;
  usedQuantity: number;
  unitPrice: number;
  totalPrice: number;
  paymentMethod: PaymentMethod;
  prepaidCardCode?: string;
  purchasedAt: string; // ISO datetime
  status: 'actif' | 'consomme';
  notes?: string;
}

export interface PrepaidCard {
  id: string;
  code: string; // PC-DZ-XXXX
  holderName: string;
  memberId?: string;
  balance: number;
  totalRecharged: number;
  status: 'active' | 'bloquee';
  issuedAt: string; // ISO YYYY-MM-DD
  lastUsedAt?: string;
  expiresAt: string;
}

export interface Payment {
  id: string;
  receiptNumber: string;
  clubId: string;
  payerName: string;
  memberId?: string;
  category: 'abonnement' | 'extra' | 'recharge_carte' | 'tournoi' | 'publicite';
  description: string;
  amount: number;
  method: PaymentMethod;
  prepaidCardId?: string;
  cashReceived?: number;
  changeGiven?: number;
  date: string; // ISO datetime
  operator: string;
}

export interface ScheduleEvent {
  id: string;
  title: string;
  clubId: string;
  discipline: Discipline;
  kind: SessionKind;
  coach: string;
  room: string;
  date: string; // ISO YYYY-MM-DD
  startTime: string; // HH:MM
  endTime: string; // HH:MM
  capacity: number;
  registeredMemberIds: string[];
  extraPrice: number; // For drop-ins or tournament entry fee
  tournamentFormat?: string;
  prizePool?: string;
  level: 'Tous niveaux' | 'Débutant' | 'Intermédiaire' | 'Avancé';
  imageUrl?: string;
  imageUrls?: string[];
  status?: 'actif' | 'pause' | 'suspendu' | 'revoque';
  moderationReason?: string;
  updatedAt?: string;
}

export interface AttendanceRecord {
  id: string;
  memberId: string;
  eventId?: string;
  clubId: string;
  discipline: Discipline;
  date: string; // ISO YYYY-MM-DD
  checkInTime: string; // HH:MM
  status: AttendanceStatus;
  note?: string;
}

export interface PerformanceEntry {
  id: string;
  memberId: string;
  discipline: Discipline;
  metricName: string;
  value: number;
  unit: string;
  score: number; // normalized 0-100
  date: string; // ISO YYYY-MM-DD
  coachName: string;
  comment?: string;
}

export interface AppNotification {
  id: string;
  title: string;
  message: string;
  category: 'abonnement' | 'paiement' | 'absence' | 'tournoi' | 'carte' | 'info';
  severity: 'normal' | 'warning' | 'urgent';
  createdAt: string; // ISO datetime
  read: boolean;
  targetRoles?: AppRole[];
  targetMemberId?: string;
  targetClubId?: string;
  targetCoachId?: string;
  targetUserId?: string;
  targetEmail?: string;
  actionView?: AdminView | ClientView;
}

export interface AppSettings {
  organizationName: string;
  currency: CurrencyCode;
  lowBalanceThreshold: number;
  expiryAlertDays: number;
  darkMode: boolean;
  defaultClubId: string;
  activeClientMemberId: string;
  activeRole?: AppRole;
  activeClubManagerId?: string;
  activeCoachId?: string;
  activeScope?: ActiveSessionScopeState;
  ghibliAtmosphere?: boolean;
  showCompanion?: boolean;
  seasonTheme?: SeasonEventTheme;
  isClearedEmpty?: boolean;
  lastBackupAt?: string;
  lastGlobalWarningAt?: string;
  monthlyWarningDaysThreshold?: number;
  customRoomsByClub?: Record<string, string[]>;
  customSessionKinds?: string[];
  customDisciplines?: string[];
  /** Année de travail par club (stockée localement). */
  clubSeasons?: Record<string, { start: string; end: string }>;
  featureVisibility?: FeatureVisibilityConfig;
}

export type FeatureVisibilityRole = 'club' | 'coach' | 'client' | 'visiteur' | 'admin';

export interface FeatureVisibilityConfig {
  hiddenByRole: Partial<Record<FeatureVisibilityRole, string[]>>;
  updatedAt?: string;
  updatedBy?: string;
}

export type CoachAffiliationType = 'club' | 'independant';

export type CoachServiceFormat =
  | 'individuel'
  | 'duo'
  | 'petit_groupe'
  | 'en_ligne'
  | 'domicile'
  | 'club';

export interface CoachServiceOffer {
  id: string;
  title: string;
  discipline?: Discipline;
  format: CoachServiceFormat;
  durationMinutes: number;
  priceDzd: number;
  description: string;
}

export interface CoachProfile {
  id: string;
  ownerUid?: string;
  name: string;
  email: string;
  phone: string;
  primaryClubId: string;
  clubIds?: string[];
  affiliationType?: CoachAffiliationType;
  specialties: Discipline[];
  weeklyHoursTarget: number;
  bio?: string;
  avatarUrl?: string;
  city?: string;
  address?: string;
  serviceZone?: string;
  lat?: number;
  lng?: number;
  experienceYears?: number;
  hourlyRateDzd?: number;
  certifications?: string[];
  languages?: string[];
  availabilitySummary?: string;
  acceptsNewClients?: boolean;
  services?: CoachServiceOffer[];
  worksOnHolidays?: boolean;
  status?: ModerationStatus;
  isPublic?: boolean;
  validatedByClubId?: string;
  validatedBy?: string;
  validatedAt?: string;
  moderationReason?: string;
  lastUpdatedAt?: string;
  scheduleUpdatedAt?: string;
  lastWarningAt?: string;
  warningCount?: number;
}

export interface CoachDossierFile {
  name: string;
  type: string;
  sizeKb: number;
  dataUrl?: string;
}

export type CoachApplicationStatus = 'en_attente' | 'acceptee' | 'refusee';

export interface CoachClubApplication {
  id: string;
  coachName: string;
  email: string;
  phone: string;
  clubId: string;
  proposedDisciplines: Discipline[];
  experienceYears: number;
  hourlyRateDzd: number;
  message: string;
  servicesProposed?: string;
  certifications?: string[];
  city?: string;
  availabilitySummary?: string;
  preferredDate?: string;
  preferredStartTime?: string;
  preferredEndTime?: string;
  dossierFiles: CoachDossierFile[];
  status: CoachApplicationStatus;
  createdAt: string;
  reviewedAt?: string;
  reviewNote?: string;
}

export interface CoachMasterclassProposal {
  id: string;
  coachName: string;
  email: string;
  phone: string;
  title: string;
  discipline: Discipline;
  format: 'stage' | 'masterclass';
  date: string; // ISO YYYY-MM-DD
  startTime: string; // HH:MM
  endTime: string; // HH:MM
  priceDzd: number;
  capacity: number;
  locationNote: string;
  description: string;
  imageUrl?: string;
  targetClubIds: string[];
  linkedAdId?: string;
  interestedClubIds: string[];
  interestedMemberIds: string[];
  status: 'publiee' | 'archivee';
  createdAt: string;
}

export type HolidayScope = 'national' | 'club';

export interface Holiday {
  id: string;
  date: string; // ISO YYYY-MM-DD
  title: string;
  scope: HolidayScope;
  clubId?: string; // undefined = tous les clubs
  notes?: string;
  createdBy?: string;
}

export interface ScheduleConflict {
  type: 'salle' | 'coach';
  event: ScheduleEvent;
  message: string;
}

export type TournamentFormat =
  | 'elimination_directe'
  | 'poules_elimination'
  | 'championnat';

export type TournamentStatus = 'inscription' | 'en_cours' | 'termine';

export interface TournamentParticipant {
  id: string;
  name: string;
  seed: number;
  clubId?: string;
  memberId?: string;
}

export interface TournamentMatch {
  id: string;
  roundIndex: number; // 0 = first knockout round
  matchIndex: number; // position inside round
  roundLabel: string;
  isThirdPlace?: boolean;
  slotA: TournamentParticipant | null;
  slotB: TournamentParticipant | null;
  isBye?: boolean;
  scoreA: number | null;
  scoreB: number | null;
  detail?: string; // e.g., "6-4, 7-5" or "21-17" or "TKO R2"
  winnerId: string | null;
  loserId: string | null;
  nextMatchId?: string;
  nextSlot?: 'A' | 'B';
  loserNextMatchId?: string;
  loserNextSlot?: 'A' | 'B';
  playedAt?: string;
  status: 'en_attente' | 'pret' | 'termine';
}

export interface Tournament {
  id: string;
  title: string;
  clubId: string;
  discipline: Discipline;
  format: TournamentFormat;
  bracketSize: 4 | 8 | 16;
  includeThirdPlace: boolean;
  standardRef: string; // e.g. "ITF / ATP", "FIP", "FIBA 3x3"
  scoringRule: string;
  matchDurationLabel: string;
  restMinutes: number;
  prizePool: string;
  entryFee: number;
  startDate: string;
  endDate?: string;
  startTime?: string;
  registrationDeadline?: string;
  venueName?: string;
  venueAddress?: string;
  venueLat?: number;
  venueLng?: number;
  courtsCount?: number;
  category?: 'Open' | 'Hommes' | 'Femmes' | 'Mixte' | 'Juniors' | 'Vétérans' | 'Élite';
  playMode?: 'individuel' | 'doubles' | 'equipes';
  minAge?: number;
  maxAge?: number;
  levelRequired?: 'Tous niveaux' | 'Débutant' | 'Intermédiaire' | 'Avancé' | 'Compétition';
  refereeName?: string;
  organizerPhone?: string;
  medicalCertificateRequired?: boolean;
  insuranceRequired?: boolean;
  rulesSummary?: string;
  consolationBracket?: boolean;
  description?: string;
  status: TournamentStatus;
  participants: TournamentParticipant[];
  matches: TournamentMatch[];
  championId?: string | null;
  runnerUpId?: string | null;
  thirdPlaceId?: string | null;
  imageUrl?: string;
  createdAt: string;
  moderationStatus?: 'actif' | 'pause' | 'suspendu' | 'revoque';
  moderationReason?: string;
  updatedAt?: string;
}

export interface InternationalStandard {
  discipline: Discipline;
  body: string; // Governing federation name
  code: string; // Short code e.g. "FIP", "ITF", "FIBA"
  recommendedFormat: TournamentFormat;
  formatLabel: string;
  scoringRule: string;
  matchDurationLabel: string;
  minRestMinutes: number;
  seedingRule: string;
  tieBreakers: string[];
  minBracketSize: 4 | 8 | 16;
  notes: string;
}

export type MemberGender = 'homme' | 'femme';
export type GroupGenderPolicy = 'mixte' | 'hommes' | 'femmes';
export type FeedbackKind = 'feedback' | 'signalement' | 'recommandation' | 'suggestion';
export type FeedbackStatus = 'nouveau' | 'en_cours' | 'resolu';

export interface FeedbackItem {
  id: string;
  authorName: string;
  authorRole: AppRole;
  authorId?: string;
  clubId?: string;
  discipline?: Discipline;
  kind: FeedbackKind;
  priority: 'basse' | 'normale' | 'haute';
  rating?: number; // 1-5
  title: string;
  message: string;
  status: FeedbackStatus;
  adminReply?: string;
  createdAt: string; // ISO datetime
}

export interface InterestGroup {
  id: string;
  name: string;
  description: string;
  clubId: string;
  disciplines: Discipline[];
  interests: string[];
  genderPolicy: GroupGenderPolicy;
  minAge: number;
  maxAge: number;
  maxCapacity: number;
  memberIds: string[];
  level: 'Tous niveaux' | 'Débutant' | 'Intermédiaire' | 'Avancé';
  scheduleNote: string;
  meetingPlace?: string;
  meetingLat?: number;
  meetingLng?: number;
  imageUrl?: string;
  createdBy: string;
  createdAt: string;
  moderationStatus?: 'actif' | 'pause' | 'suspendu' | 'revoque';
  moderationReason?: string;
  updatedAt?: string;
}

export type EnrollmentStatus = 'en_attente' | 'en_revue' | 'valide' | 'refuse';

export type EnrollmentDocKind = 'identite' | 'medical' | 'photo' | 'residence_assurance';

export interface EnrollmentDocument {
  kind: EnrollmentDocKind;
  label: string;
  fileName: string;
  fileSizeKb: number;
  mimeType: string;
  dataUrl?: string;
  uploadedAt: string;
}

export interface EnrollmentApplication {
  id: string;
  referenceCode: string; // INS-2026-XXXX
  memberId?: string;
  fullName: string;
  email: string;
  phone: string;
  birthDate: string; // ISO YYYY-MM-DD
  age: number;
  gender: MemberGender;
  emergencyContact: string;
  clubId: string;
  disciplines: Discipline[];
  planType: MembershipPlanType;
  insuranceIncluded: boolean;
  insurancePlan: 'basique_rc' | 'confort_corporelle' | 'premium_competition';
  insurancePolicyNumber: string;
  documents: EnrollmentDocument[];
  selfieDataUrl?: string;
  selfieVerifiedAt?: string;
  selfieMethod?: 'camera' | 'upload';
  privacyConsents: {
    dataProcessing: boolean;
    biometricSelfie: boolean;
    medicalInsurance: boolean;
    clubRules: boolean;
    acceptedAt: string;
  };
  status: EnrollmentStatus;
  rejectionReason?: string;
  submittedAt: string; // ISO datetime
  reviewedAt?: string;
  reviewedBy?: string;
  attestationNumber?: string; // ATT-DZ-2026-XXXX
}

export type BadgeTier = 'bronze' | 'argent' | 'or' | 'platine' | 'legende';

export type BadgeScope = 'member' | 'coach' | 'club' | 'role';

export interface BadgeDefinition {
  id: string;
  title: string;
  description: string;
  scope: BadgeScope;
  tier: BadgeTier;
  xpBonus: number;
  iconKey:
    | 'shield'
    | 'award'
    | 'star'
    | 'trophy'
    | 'flame'
    | 'heart'
    | 'users'
    | 'sparkles'
    | 'calendar'
    | 'check'
    | 'crown';
}

export interface EarnedBadge extends BadgeDefinition {
  earned: boolean;
  progressLabel?: string;
}

export interface ProfileRankInfo {
  level: number;
  levelTitle: string;
  tier: BadgeTier;
  xp: number;
  nextLevelXp: number;
  progressPercent: number;
  stars: number; // 1.0 - 5.0
  badges: EarnedBadge[];
  roleLabel: string;
}

export type SeasonEventTheme =
  | 'auto'
  | 'printemps'
  | 'ete'
  | 'automne'
  | 'hiver'
  | 'ramadan'
  | 'tournoi_open'
  | 'rentree';

export type AdPlacementId =
  | 'hero_banner'
  | 'feed_card'
  | 'mobile_story'
  | 'square_partner'
  | 'schedule_strip';

export type AdStatus = 'en_attente' | 'active' | 'pause' | 'refusee' | 'revoque';

export type AdDisplayMode = 'banner_top' | 'interstitial' | 'fullscreen_timed';

export type AdAudience = 'all' | 'admin' | 'visiteur' | 'client' | 'coach' | 'club' | 'extra';

export interface AdCampaign {
  id: string;
  referenceCode: string; // ADS-2026-XXX
  title: string;
  subtitle: string;
  fullDescription?: string;
  promoCode?: string;
  locationNote?: string;
  ctaLabel: string;
  targetUrl: string;
  advertiserName: string;
  advertiserType: 'extra' | 'partenaire' | 'club' | 'coach' | 'membre';
  advertiserContact: string;
  placement: AdPlacementId;
  displayMode?: AdDisplayMode;
  displayDurationSec?: number;
  targetAudience: AdAudience[];
  clubId?: string; // undefined = tous les clubs
  imageUrl?: string;
  imageWidth?: number;
  imageHeight?: number;
  imageSizeKb?: number;
  durationDays: 7 | 14 | 30;
  price: number;
  paymentMethod: PaymentMethod;
  paymentReceipt?: string;
  status: AdStatus;
  impressions: number;
  clicks: number;
  createdAt: string;
  updatedAt?: string;
  startsAt: string;
  endsAt: string;
  rejectionReason?: string;
  validatedBy?: string;
  validatedAt?: string;
  moderationReason?: string;
}

export interface ClubRoleRequest {
  id: string;
  userId?: string;
  applicantName: string;
  email: string;
  phone?: string;
  clubId?: string;
  clubName: string;
  city?: string;
  message?: string;
  status: ModerationStatus;
  requestedAt: string;
  reviewedAt?: string;
  reviewedBy?: string;
  moderationReason?: string;
  logoUrl?: string;
  imageUrl?: string;
  verificationDossier?: ClubVerificationDossier;
}

export interface RoleChangeRequest {
  id: string;
  userId?: string;
  applicantName: string;
  email: string;
  phone?: string;
  currentRole: AppRole;
  requestedRole: AppRole;
  targetType?: 'admin' | 'club' | 'coach';
  targetId?: string;
  targetName?: string;
  clubId?: string;
  clubName?: string;
  discipline?: string;
  message?: string;
  status: ModerationStatus;
  requestedAt: string;
  reviewedAt?: string;
  reviewedBy?: string;
  moderationReason?: string;
}

export type MembershipCoachingRequestKind =
  | 'club_slot'
  | 'direct_coach'
  | 'club_assigned_coach';

export type MembershipCoachingRequestStatus =
  | 'en_attente'
  | 'en_attente_coach'
  | 'valide'
  | 'refusee';

export interface MembershipCoachingRequest {
  id: string;
  userId?: string;
  memberId?: string;
  applicantName: string;
  email: string;
  phone?: string;
  requestKind: MembershipCoachingRequestKind;
  clubId?: string;
  clubName?: string;
  targetEventId?: string;
  targetEventTitle?: string;
  discipline?: Discipline;
  requestedCoachId?: string;
  requestedCoachName?: string;
  assignedCoachId?: string;
  assignedCoachName?: string;
  requireCoachConfirmation?: boolean;
  goalNote?: string;
  availabilityNote?: string;
  status: MembershipCoachingRequestStatus;
  rejectionReason?: string;
  createdAt: string;
  reviewedAt?: string;
  reviewedBy?: string;
  coachReviewedAt?: string;
  coachReviewedBy?: string;
}

export type AuditLogCategory =
  | 'auth'
  | 'role'
  | 'club'
  | 'coach'
  | 'member'
  | 'enrollment'
  | 'payment'
  | 'cash'
  | 'ad'
  | 'schedule'
  | 'tournament'
  | 'catalog'
  | 'governance'
  | 'feedback'
  | 'data'
  | 'settings'
  | 'security'
  | 'other';

export type AuditLogSeverity = 'info' | 'warning' | 'critical';

export type AuditLogValue = string | number | boolean | null;

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  category: AuditLogCategory;
  severity: AuditLogSeverity;
  action: string;
  summary: string;
  reason?: string;
  actorUid?: string;
  actorEmail?: string;
  actorName: string;
  actorRole: AppRole | 'system';
  targetType?: string;
  targetId?: string;
  targetLabel?: string;
  clubId?: string;
  clubName?: string;
  source?: 'local' | 'cloud' | 'catalog_cloud';
  metadata?: Record<string, AuditLogValue>;
}

export interface PulseClubDatabase {
  version: number;
  clubs: Club[];
  coaches?: CoachProfile[];
  plans: PlanDefinition[];
  members: Member[];
  extras: ExtraPass[];
  prepaidCards: PrepaidCard[];
  payments: Payment[];
  events: ScheduleEvent[];
  tournaments?: Tournament[];
  holidays?: Holiday[];
  feedbacks?: FeedbackItem[];
  groups?: InterestGroup[];
  enrollments?: EnrollmentApplication[];
  coachApplications?: CoachClubApplication[];
  masterclasses?: CoachMasterclassProposal[];
  ads?: AdCampaign[];
  attendance: AttendanceRecord[];
  performances: PerformanceEntry[];
  notifications: AppNotification[];
  catalog?: CatalogItem[];
  catalogOrders?: CatalogOrder[];
  loyaltyPoints?: Record<string, number>;
  redeemedRewards?: LoyaltyRewardRecord[];
  referredBy?: Record<string, string>;
  waitlistByEvent?: Record<string, string[]>;
  trainingPlans?: TrainingPlanItem[];
  personalRecords?: PersonalRecord[];
  coachNotes?: CoachNote[];
  claimedChallenges?: Record<string, string[]>;
  familyMembers?: FamilyMember[];
  familyMonthlyCap?: number;
  dailyClosings?: DailyClosing[];
  syncQueue?: OfflineSyncTask[];
  matchRequests?: MatchProposal[];
  happyHourConfig?: HappyHourConfig;
  courtReservations?: CourtReservation[];
  passportClaims?: Record<string, string[]>;
  ecoWattsLogs?: EcoWattsLog[];
  disciplinePacts?: DisciplinePact[];
  bodyRecovery?: Record<string, BodyRecoveryState>;
  timeCapsules?: TimeCapsule[];
  mutantRules?: MutantTournamentRule[];
  flashCourtSlots?: FlashCourtSlot[];
  clubRoleRequests?: ClubRoleRequest[];
  roleRequests?: RoleChangeRequest[];
  membershipCoachingRequests?: MembershipCoachingRequest[];
  auditLogs?: AuditLogEntry[];
  settings: AppSettings;
}

export interface EcoWattsLog {
  id: string;
  memberId: string;
  clubId: string;
  source: 'heure_creuse' | 'covoiturage' | 'defi';
  watts: number;
  note: string;
  createdAt: string;
}

export interface DisciplinePact {
  id: string;
  creatorMemberId: string;
  creatorName: string;
  partnerMemberId: string;
  partnerName: string;
  stakePoints: number;
  targetSessions: number;
  creatorSessions: number;
  partnerSessions: number;
  status: 'actif' | 'reussi' | 'createur_gagne' | 'partenaire_gagne';
  expiresAt: string;
  createdAt: string;
}

export type BodyZoneId =
  | 'epaules'
  | 'bras'
  | 'torse'
  | 'abdos'
  | 'dos'
  | 'cuisses'
  | 'genoux'
  | 'mollets';

export interface BodyRecoveryState {
  memberId: string;
  updatedAt: string;
  zoneLevels: Record<BodyZoneId, 0 | 1 | 2>;
}

export interface TimeCapsule {
  id: string;
  memberId: string;
  memberName: string;
  message: string;
  targetGoal: string;
  lockDays: 90 | 180;
  createdAt: string;
  unlockAt: string;
  snapshotScore: number;
  snapshotPrCount: number;
  snapshotSessions: number;
  openedAt?: string;
}

export interface MutantTournamentRule {
  id: string;
  name: string;
  tagline: string;
  modifiers: string[];
  formatLabel: string;
  createdAt: string;
  active: boolean;
}

export interface FlashCourtSlot {
  id: string;
  clubId: string;
  spaceName: string;
  discipline: Discipline;
  startTime: string;
  durationMin: number;
  distanceMeters: number;
  discountPercent: number;
  claimedByMemberId?: string;
  claimedByName?: string;
  createdAt: string;
}

export interface MatchProposal {
  id: string;
  clubId: string;
  discipline: Discipline;
  creatorMemberId: string;
  creatorName: string;
  partnerMemberId: string;
  partnerName: string;
  date: string;
  timeSlot: string;
  compatibilityScore: number;
  status: 'propose' | 'confirme';
  createdAt: string;
}

export interface HappyHourConfig {
  enabled: boolean;
  discountPercent: number;
  pointsMultiplier: number;
  maxOccupancyThreshold: number;
  windowsLabel: string;
}

export interface CourtReservation {
  id: string;
  clubId: string;
  spaceId: string;
  spaceName: string;
  date: string;
  hourSlot: string;
  memberId: string;
  memberName: string;
  createdAt: string;
}

export type CatalogOrderStatus = 'confirmee' | 'en_attente_cash' | 'remise' | 'annulee';

export interface TrainingPlanItem {
  id: string;
  memberId: string;
  clubId: string;
  title: string;
  discipline: Discipline;
  setsReps: string;
  targetLoad?: string;
  coachName: string;
  dayLabel: string;
  completed: boolean;
  createdAt: string;
}

export interface PersonalRecord {
  id: string;
  memberId: string;
  exercise: string;
  value: number;
  unit: string;
  date: string;
  notes?: string;
}

export interface CoachNote {
  id: string;
  memberId: string;
  authorRole: AppRole;
  authorName: string;
  message: string;
  createdAt: string;
}

export interface FamilyMember {
  id: string;
  fullName: string;
  relation: 'conjoint' | 'enfant' | 'parent' | 'fratrie';
  birthYear?: number;
  code: string; // FAM-XXXX
  spentThisMonth: number;
  active: boolean;
  addedAt: string;
}

export interface DailyClosing {
  id: string;
  date: string; // YYYY-MM-DD
  clubId: string; // 'all' or club id
  cashTotal: number;
  prepaidTotal: number;
  grandTotal: number;
  transactionsCount: number;
  closedBy: string;
  notes?: string;
  createdAt: string;
}

export type OfflineSyncTaskType =
  | 'kiosk_checkin'
  | 'catalog_order_status'
  | 'daily_closing'
  | 'waitlist_toggle';

export interface OfflineSyncTask {
  id: string;
  type: OfflineSyncTaskType;
  label: string;
  payload: Record<string, string | number | boolean | undefined>;
  createdAt: string;
  status: 'en_attente' | 'echec';
}

export interface CatalogOrder {
  id: string;
  buyerUid: string;
  buyerName: string;
  memberId?: string;
  itemId: string;
  itemTitle: string;
  sellerUid: string;
  clubId: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  currency: CurrencyCode;
  paymentMethod: PaymentMethod;
  receiptNumber: string;
  status: CatalogOrderStatus;
  pointsEarned: number;
  createdAt: string;
}

export interface LoyaltyRewardRecord {
  id: string;
  memberId: string;
  title: string;
  pointsCost: number;
  code: string;
  redeemedAt: string;
}

export type CatalogCategory =
  | 'abonnement'
  | 'pack'
  | 'coaching'
  | 'equipement'
  | 'nutrition'
  | 'evenement';

export interface CatalogItem {
  id: string;
  ownerUid: string;
  creatorName: string;
  creatorRole: AppRole;
  clubId: string;
  title: string;
  category: CatalogCategory;
  description: string;
  price: number;
  currency: CurrencyCode;
  stock?: number;
  imageUrl?: string;
  isAvailable: boolean;
  isPublic: boolean;
  isLocalOnly?: boolean;
  createdAt?: string;
  updatedAt?: string;
  moderationStatus?: 'actif' | 'pause' | 'suspendu' | 'revoque';
  moderationReason?: string;
}

export type RoleProfileStatus = 'actif' | 'en_attente' | 'suspendu';

export interface RoleProfileEntry {
  id: string;
  ownerUid: string;
  role: AppRole;
  displayName: string;
  title?: string;
  clubId?: string;
  city?: string;
  bio?: string;
  photoURL?: string;
  disciplines: Discipline[];
  specialties?: Discipline[];
  companyName?: string;
  membershipPlan?: MembershipPlanType;
  weeklyHoursTarget?: number;
  hourlyRate?: number;
  performanceScore?: number;
  status: RoleProfileStatus;
  isPublic: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface UserCloudProfile {
  uid: string;
  displayName: string;
  photoURL?: string;
  preferredRole: AppRole;
  bio?: string;
  city?: string;
  clubId?: string;
  companyName?: string;
  disciplines: Discipline[];
  specialties?: Discipline[];
  email: string;
  phone?: string;
  emergencyContact?: string;
  address?: string;
}

export type AppRole = 'admin' | 'club' | 'coach' | 'client' | 'extra' | 'visiteur';
export type AppMode = AppRole;

export type UnifiedEntityType = 'user' | 'club' | 'coach' | 'member' | 'role_profile';

export type UnifiedRequestSource =
  | 'club_role'
  | 'role_change'
  | 'coach_application'
  | 'membership_coaching';

export interface IdentityOwnerRef {
  ownerUid?: string;
  email?: string;
}

export interface UnifiedProfileSummary extends IdentityOwnerRef {
  id: string;
  entityType: UnifiedEntityType;
  role: AppRole;
  displayName: string;
  subtitle: string;
  avatarUrl?: string;
  clubId?: string;
  clubIds?: string[];
  city?: string;
  status: ModerationStatus;
  isPublic: boolean;
}

export interface ActiveSessionScopeState {
  role: AppRole;
  profileId?: string;
  clubId?: string;
  coachId?: string;
  memberId?: string;
}

export interface UnifiedSessionScope {
  role: AppRole;
  isAdmin: boolean;
  isPrimaryAdmin: boolean;
  userUid?: string;
  userEmail?: string;
  storageScopeKey: string;
  activeClubId?: string;
  activeCoachId?: string;
  activeMemberId?: string;
  ownedClubIds: Set<string>;
  ownedCoachIds: Set<string>;
  ownedMemberIds: Set<string>;
  identity: UnifiedProfileSummary;
  profiles: UnifiedProfileSummary[];
}

export interface UnifiedRoleRequestRecord {
  id: string;
  source: UnifiedRequestSource;
  ownerUid?: string;
  applicantName: string;
  email: string;
  requestedRole: AppRole;
  targetType: 'admin' | 'club' | 'coach';
  targetId?: string;
  targetName?: string;
  clubId?: string;
  status: ModerationStatus;
  rawStatus: string;
  requestedAt: string;
  reviewedAt?: string;
  reviewedBy?: string;
  reason?: string;
}

export type AdminView =
  | 'dashboard'
  | 'profile'
  | 'members'
  | 'enrollments'
  | 'extras'
  | 'ads'
  | 'schedule'
  | 'tournaments'
  | 'groups'
  | 'badges'
  | 'prints'
  | 'tracking'
  | 'payments'
  | 'clubs'
  | 'map_discovery'
  | 'holidays'
  | 'feedback'
  | 'notifications'
  | 'catalog'
  | 'kiosk'
  | 'cash_register'
  | 'training'
  | 'challenges'
  | 'innovation'
  | 'tutorial'
  | 'coach_hub'
  | 'public_preview'
  | 'governance'
  | 'feature_visibility'
  | 'founder_data'
  | 'about'
  | 'settings';

export type ClientView =
  | 'home'
  | 'profile'
  | 'public_preview'
  | 'catalog'
  | 'schedule'
  | 'clubs_map'
  | 'groups'
  | 'enrollment'
  | 'badges'
  | 'ads'
  | 'card'
  | 'tournaments'
  | 'progress'
  | 'training'
  | 'challenges'
  | 'innovation'
  | 'tutorial'
  | 'about'
  | 'feedback'
  | 'notifications';
