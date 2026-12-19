export type CurrencyCode = 'EUR' | 'MAD' | 'CHF' | 'CAD';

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
  managerName: string;
  rating: number;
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
  notes?: string;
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
  code: string; // PC-2026-XXXX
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
  category: 'abonnement' | 'extra' | 'recharge_carte' | 'tournoi';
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
}

export interface ScheduleConflict {
  type: 'salle' | 'coach';
  event: ScheduleEvent;
  message: string;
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
  attendance: AttendanceRecord[];
  performances: PerformanceEntry[];
  notifications: AppNotification[];
  settings: AppSettings;
}

export type AppRole = 'admin' | 'club' | 'coach' | 'client';
export type AppMode = AppRole;

export type AdminView =
  | 'dashboard'
  | 'members'
  | 'extras'
  | 'schedule'
  | 'tracking'
  | 'payments'
  | 'clubs'
  | 'notifications'
  | 'settings';

export type ClientView =
  | 'home'
  | 'schedule'
  | 'card'
  | 'tournaments'
  | 'progress'
  | 'notifications';
