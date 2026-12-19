export type CurrencyCode = 'DZD' | 'EUR' | 'MAD' | 'CHF' | 'CAD';

export type Discipline =
  | 'Musculation'
  | 'CrossFit'
  | 'Natation'
  | 'Padel'
  | 'Tennis'
  | 'Boxe & MMA'
  | 'Yoga & Pilates'
  | 'Basket-ball';

export type MembershipPlanType = 'mensuel' | 'trimestriel' | 'annuel' | 'multi_clubs';

export type MemberStatus = 'actif' | 'expire_bientot' | 'suspendu' | 'expire';

export type PaymentMethod = 'cash' | 'carte_prepayee';

export type SessionKind = 'cours' | 'libre' | 'tournoi';

export type AttendanceStatus = 'present' | 'absent' | 'excuse';

export type ExtraPassUnit = 'seance' | 'heure';

export interface Club {
  id: string;
  name: string;
  city: string;
  address: string;
  phone: string;
  capacity: number;
  disciplines: Discipline[];
  openingHours: string;
  imageUrl: string;
  logoUrl?: string;
  managerName: string;
  rating: number;
  worksOnHolidays?: boolean;
  holidayHours?: string;
  lat?: number;
  lng?: number;
  googlePlaceId?: string;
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
  memberCode: string;
  fullName: string;
  email: string;
  phone: string;
  emergencyContact: string;
  clubId: string;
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
  targetMemberId?: string;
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
  ghibliAtmosphere?: boolean;
  showCompanion?: boolean;
  seasonTheme?: SeasonEventTheme;
  lastBackupAt?: string;
}

export interface CoachProfile {
  id: string;
  name: string;
  email: string;
  phone: string;
  primaryClubId: string;
  specialties: Discipline[];
  weeklyHoursTarget: number;
  bio?: string;
  avatarUrl?: string;
  worksOnHolidays?: boolean;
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
  status: TournamentStatus;
  participants: TournamentParticipant[];
  matches: TournamentMatch[];
  championId?: string | null;
  runnerUpId?: string | null;
  thirdPlaceId?: string | null;
  imageUrl?: string;
  createdAt: string;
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
  imageUrl?: string;
  createdBy: string;
  createdAt: string;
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

export type AdStatus = 'en_attente' | 'active' | 'pause' | 'refusee';

export type AdAudience = 'all' | 'admin' | 'client' | 'coach' | 'club' | 'extra';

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
  ads?: AdCampaign[];
  attendance: AttendanceRecord[];
  performances: PerformanceEntry[];
  notifications: AppNotification[];
  settings: AppSettings;
}

export type AppRole = 'admin' | 'club' | 'coach' | 'client' | 'extra';
export type AppMode = AppRole;

export type AdminView =
  | 'dashboard'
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
  | 'settings';

export type ClientView =
  | 'home'
  | 'schedule'
  | 'clubs_map'
  | 'groups'
  | 'enrollment'
  | 'badges'
  | 'ads'
  | 'card'
  | 'tournaments'
  | 'progress'
  | 'feedback'
  | 'notifications';
