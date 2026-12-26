import {
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  startAfter,
  updateDoc,
  where,
  writeBatch,
  type DocumentData,
  type QueryDocumentSnapshot,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import type {
  AdAudience,
  AdCampaign,
  AdPlacementId,
  AdStatus,
  AppRole,
  AuditLogCategory,
  AuditLogEntry,
  AuditLogSeverity,
  CatalogCategory,
  CatalogItem,
  CatalogOrder,
  CatalogOrderStatus,
  Club,
  ClubRoleRequest,
  ClubVerificationDocKind,
  ClubVerificationDocument,
  ClubVerificationDossier,
  CoachProfile,
  CurrencyCode,
  Discipline,
  EnrollmentApplication,
  FeedbackItem,
  Holiday,
  InterestGroup,
  Member,
  MembershipCoachingRequest,
  MembershipCoachingRequestKind,
  MembershipCoachingRequestStatus,
  MembershipPlanType,
  ModerationStatus,
  Payment,
  PaymentMethod,
  RoleChangeRequest,
  RoleProfileEntry,
  RoleProfileStatus,
  ScheduleEvent,
  Tournament,
  UserCloudProfile,
} from '../types/pulseclub';
import { AD_FORBIDDEN_REASON, canRoleCreateAds } from '../utils/adsPermissions';
import { isPrimaryAdminEmail } from '../utils/roleAccess';
import {
  auth,
  BOOTSTRAPPED_ADMIN_EMAIL,
  firestoreDb,
  handleFirestoreError,
  OperationType,
} from './firebase';

function sanitizeId(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128) || 'item';
}

function safeUrlOrUndefined(url?: string): string | undefined {
  if (!url) return undefined;
  const trimmed = url.trim();
  if (!trimmed || trimmed.length > 500) return undefined;
  if (trimmed.startsWith('https://') || trimmed.startsWith('http://') || trimmed.startsWith('/')) {
    return trimmed;
  }
  // Never store base64 data: or javascript: URLs in Firestore documents
  return undefined;
}

function clampString(val: string | undefined, max: number, fallback = ''): string {
  const s = (val ?? fallback).trim();
  return s.slice(0, max);
}

function mergeUniqueDisciplines(
  primary: unknown,
  legacy?: unknown,
  maxItems = 16
): Discipline[] {
  const seen = new Set<string>();
  const result: Discipline[] = [];
  const push = (val: unknown) => {
    if (typeof val !== 'string') return;
    const cleaned = clampString(val, 60);
    const key = cleaned.toLowerCase();
    if (!cleaned || seen.has(key)) return;
    seen.add(key);
    result.push(cleaned);
  };
  if (Array.isArray(primary)) primary.forEach(push);
  if (Array.isArray(legacy)) legacy.forEach(push);
  return result.slice(0, maxItems);
}

export interface CloudAdminEntry {
  uid: string;
  email?: string;
  label?: string;
  addedByUid?: string;
  createdAt?: string;
}

export function isBootstrappedAdmin(user: User | null): boolean {
  if (!user || !user.emailVerified) return false;
  return isPrimaryAdminEmail(user.email, BOOTSTRAPPED_ADMIN_EMAIL);
}

export async function checkIsAdmin(user: User | null): Promise<boolean> {
  if (!user || !user.emailVerified) return false;
  if (isPrimaryAdminEmail(user.email, BOOTSTRAPPED_ADMIN_EMAIL)) return true;
  try {
    const snap = await getDoc(doc(firestoreDb, 'admins', user.uid));
    return snap.exists();
  } catch {
    return false;
  }
}

export async function listCloudAdmins(): Promise<CloudAdminEntry[]> {
  try {
    const snap = await getDocs(query(collection(firestoreDb, 'admins'), limit(100)));
    return snap.docs.map((d) => {
      const data = d.data();
      const createdAtRaw = data.createdAt as { toDate?: () => Date } | undefined;
      return {
        uid: d.id,
        email: typeof data.email === 'string' ? data.email : undefined,
        label: typeof data.label === 'string' ? data.label : undefined,
        addedByUid: typeof data.addedByUid === 'string' ? data.addedByUid : undefined,
        createdAt:
          typeof createdAtRaw?.toDate === 'function'
            ? createdAtRaw.toDate().toISOString()
            : undefined,
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'admins');
  }
}

export async function addCloudAdmin(
  actor: User,
  payload: { uid: string; email?: string; label?: string }
): Promise<void> {
  const safeUid = sanitizeId(payload.uid);
  const path = `admins/${safeUid}`;
  const docPayload: Record<string, unknown> = {
    uid: safeUid,
    addedByUid: sanitizeId(actor.uid),
    createdAt: serverTimestamp(),
  };
  if (payload.email?.trim()) docPayload.email = clampString(payload.email, 200);
  if (payload.label?.trim()) docPayload.label = clampString(payload.label, 120);
  try {
    await setDoc(doc(firestoreDb, 'admins', safeUid), docPayload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function removeCloudAdmin(uid: string): Promise<void> {
  const safeUid = sanitizeId(uid);
  const path = `admins/${safeUid}`;
  try {
    await deleteDoc(doc(firestoreDb, 'admins', safeUid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function syncUserProfileOnLogin(
  user: User,
  preferredRole: AppRole = 'visiteur'
): Promise<AppRole> {
  // Security rules enforce email_verified == true on all writes.
  // Skip gracefully until the user confirms their email address.
  if (!user.emailVerified) return 'visiteur';

  const uid = sanitizeId(user.uid);
  const userRef = doc(firestoreDb, 'users', uid);
  const privateRef = doc(firestoreDb, 'users', uid, 'private', 'info');
  const initialRole: AppRole = preferredRole === 'admin' ? 'visiteur' : 'visiteur';

  try {
    const existingSnap = await getDoc(userRef);
    const photoURL = safeUrlOrUndefined(user.photoURL || undefined);
    let resolvedRole: AppRole = initialRole;
    if (!existingSnap.exists()) {
      const payload: Record<string, unknown> = {
        uid,
        displayName: clampString(user.displayName || user.email?.split('@')[0], 100, 'Membre'),
        preferredRole: initialRole,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (photoURL) payload.photoURL = photoURL;
      await setDoc(userRef, payload);
    } else {
      resolvedRole = (existingSnap.data().preferredRole as AppRole) || 'visiteur';
      const patch: Record<string, unknown> = {
        displayName: clampString(
          user.displayName || (existingSnap.data().displayName as string) || user.email?.split('@')[0],
          100,
          'Membre'
        ),
        preferredRole: resolvedRole,
        updatedAt: serverTimestamp(),
      };
      if (photoURL) patch.photoURL = photoURL;
      await updateDoc(userRef, patch);
    }

    if (user.email) {
      const privateSnap = await getDoc(privateRef);
      const privPayload: Record<string, unknown> = {
        uid,
        email: clampString(user.email, 200),
        updatedAt: serverTimestamp(),
      };
      if (user.phoneNumber) privPayload.phone = clampString(user.phoneNumber, 40);
      if (!privateSnap.exists()) {
        await setDoc(privateRef, privPayload);
      } else {
        await updateDoc(privateRef, {
          email: privPayload.email,
          updatedAt: serverTimestamp(),
        });
      }
    }
    return resolvedRole;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${uid}`);
    return 'visiteur';
  }
}

export async function fetchUserPreferredRole(user: User): Promise<AppRole> {
  if (!user.emailVerified) return 'visiteur';
  const uid = sanitizeId(user.uid);
  try {
    const snap = await getDoc(doc(firestoreDb, 'users', uid));
    if (!snap.exists()) return 'visiteur';
    const role = snap.data().preferredRole as AppRole | undefined;
    return role || 'visiteur';
  } catch {
    return 'visiteur';
  }
}

function mapClubDoc(id: string, data: Record<string, unknown>): Club {
  const isPublic = data.isPublic !== false;
  const rawStatus = typeof data.moderationStatus === 'string' ? data.moderationStatus : '';
  const moderationStatus: ModerationStatus =
    rawStatus === 'en_attente' ||
    rawStatus === 'valide' ||
    rawStatus === 'pause' ||
    rawStatus === 'suspendu' ||
    rawStatus === 'revoque'
      ? rawStatus
      : isPublic
      ? 'valide'
      : 'en_attente';
  const remoteImageUrl =
    typeof data.imageUrl === 'string' && /^https?:\/\//i.test(data.imageUrl.trim())
      ? data.imageUrl.trim()
      : '/assets/aistudio/34962716c0fb2c9575010a46cccfc621_b77cab00.jpg';
  const remoteLogoUrl =
    typeof data.logoUrl === 'string' && /^https?:\/\//i.test(data.logoUrl.trim())
      ? data.logoUrl.trim()
      : undefined;
  const isVerified = data.isVerified === true || data.verificationStatus === 'verifie';
  const verificationStatus: 'verifie' | 'non_verifie' = isVerified ? 'verifie' : 'non_verifie';
  return {
    id,
    ownerUid: typeof data.ownerUid === 'string' && data.ownerUid.trim() ? data.ownerUid.trim() : undefined,
    name: String(data.name || ''),
    city: String(data.city || ''),
    address: String(data.address || ''),
    phone: String(data.phone || ''),
    capacity: Number(data.capacity || 100),
    disciplines: Array.isArray(data.disciplines) ? data.disciplines : [],
    openingHours: String(data.openingHours || '05h00 – 24h00'),
    imageUrl: remoteImageUrl,
    galleryUrls: Array.isArray(data.galleryUrls)
      ? data.galleryUrls
          .filter((u): u is string => typeof u === 'string' && /^https?:\/\//i.test(u.trim()))
          .slice(0, 8)
      : undefined,
    logoUrl: remoteLogoUrl,
    managerName: String(data.managerName || 'Responsable'),
    worksOnHolidays: Boolean(data.worksOnHolidays),
    holidayHours: String(data.holidayHours || '09h00 – 14h00'),
    rating: Number(data.rating || 4.8),
    lat: typeof data.lat === 'number' ? data.lat : undefined,
    lng: typeof data.lng === 'number' ? data.lng : undefined,
    googlePlaceId: typeof data.googlePlaceId === 'string' ? data.googlePlaceId : undefined,
    isPublic,
    moderationStatus,
    isVerified,
    verificationStatus,
    moderationReason:
      typeof data.moderationReason === 'string' ? data.moderationReason : undefined,
  } as Club;
}

export async function fetchPublicClubs(maxCount = 50): Promise<Club[]> {
  const path = 'clubs';
  try {
    const q = query(collection(firestoreDb, path), where('isPublic', '==', true), limit(maxCount));
    const snap = await getDocs(q);
    return snap.docs.map((d) => mapClubDoc(d.id, d.data() as Record<string, unknown>));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchAccessibleClubs(
  user: User | null,
  isAdmin: boolean,
  maxCount = 50
): Promise<Club[]> {
  if (!user && !auth.currentUser) {
    return [];
  }
  const path = 'clubs';
  const safeMax = Math.max(1, Math.min(100, Math.round(maxCount)));
  try {
    const mainQuery =
      user && isAdmin
        ? query(collection(firestoreDb, path), limit(safeMax))
        : query(collection(firestoreDb, path), where('isPublic', '==', true), limit(safeMax));
    const snap = await getDocs(mainQuery);
    const byId = new Map<string, Club>();
    snap.docs.forEach((d) => byId.set(d.id, mapClubDoc(d.id, d.data() as Record<string, unknown>)));

    if (user && !isAdmin) {
      try {
        const ownSnap = await getDocs(
          query(
            collection(firestoreDb, path),
            where('ownerUid', '==', sanitizeId(user.uid)),
            limit(25)
          )
        );
        ownSnap.docs.forEach((d) =>
          byId.set(d.id, mapClubDoc(d.id, d.data() as Record<string, unknown>))
        );
      } catch {
        // Keep public clubs visible even if own-club query fails.
      }
    }
    return Array.from(byId.values());
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveCoachToCloud(
  user: User,
  coach: CoachProfile
): Promise<void> {
  const coachId = sanitizeId(coach.id);
  const path = `coaches/${coachId}`;
  const payload: Record<string, unknown> = {
    ownerUid: sanitizeId(user.uid),
    name: clampString(coach.name, 120, 'Coach'),
    primaryClubId: sanitizeId(coach.primaryClubId || 'independent'),
    specialties: (coach.specialties || [])
      .slice(0, 8)
      .map((s) => clampString(s, 60)),
    weeklyHoursTarget: Math.max(1, Math.min(80, Math.round(coach.weeklyHoursTarget || 16))),
    worksOnHolidays: Boolean(coach.worksOnHolidays),
    isPublic: coach.isPublic !== false,
    updatedAt: serverTimestamp(),
  };
  if (coach.bio) payload.bio = clampString(coach.bio, 600);
  if (coach.city) payload.city = clampString(coach.city, 100);
  if (coach.address) payload.address = clampString(coach.address, 240);
  if (coach.serviceZone) payload.serviceZone = clampString(coach.serviceZone, 160);
  if (typeof coach.lat === 'number' && Number.isFinite(coach.lat)) {
    payload.lat = Number(Math.max(-90, Math.min(90, coach.lat)).toFixed(6));
  }
  if (typeof coach.lng === 'number' && Number.isFinite(coach.lng)) {
    payload.lng = Number(Math.max(-180, Math.min(180, coach.lng)).toFixed(6));
  }
  try {
    const ref = doc(firestoreDb, 'coaches', coachId);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      delete payload.ownerUid;
      await updateDoc(ref, payload);
    } else {
      await setDoc(ref, {
        ...payload,
        createdAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function saveClubToCloud(
  user: User,
  club: Club,
  isNew: boolean
): Promise<void> {
  const clubId = sanitizeId(club.id);
  const path = `clubs/${clubId}`;
  const derivedModerationStatus: ModerationStatus =
    club.moderationStatus || (club.isPublic === false ? 'en_attente' : 'valide');
  const derivedIsPublic =
    club.isPublic !== undefined
      ? Boolean(club.isPublic)
      : derivedModerationStatus === 'valide';
  // Le Fondateur publie pour le compte du gérant : ne pas s'approprier le club.
  const isFounder = isPrimaryAdminEmail(user.email, BOOTSTRAPPED_ADMIN_EMAIL);
  const payload: Record<string, unknown> = {
    ownerUid: sanitizeId(isFounder && club.ownerUid ? club.ownerUid : user.uid),
    name: clampString(club.name, 120, 'Club'),
    city: clampString(club.city, 100, 'Alger'),
    address: clampString(club.address, 240, 'Adresse principale'),
    phone: clampString(club.phone, 40, '+213 21 00 00 00'),
    capacity: Math.min(10000, Math.max(10, Math.round(club.capacity || 100))),
    disciplines: (club.disciplines || [])
      .slice(0, 12)
      .map((d) => clampString(d, 60)),
    openingHours: clampString(club.openingHours, 100, '05h00 – 24h00'),
    managerName: clampString(club.managerName, 120, 'Responsable'),
    worksOnHolidays: club.worksOnHolidays !== false,
    holidayHours: clampString(club.holidayHours, 100, '09h00 – 14h00'),
    lat: typeof club.lat === 'number' ? Math.max(-90, Math.min(90, club.lat)) : 36.7538,
    lng: typeof club.lng === 'number' ? Math.max(-180, Math.min(180, club.lng)) : 3.0588,
    rating: Math.max(0, Math.min(5, club.rating || 4.8)),
    isPublic: derivedIsPublic,
    moderationStatus: derivedModerationStatus,
    isVerified: Boolean(club.isVerified || club.verificationStatus === 'verifie'),
    verificationStatus:
      club.isVerified || club.verificationStatus === 'verifie' ? 'verifie' : 'non_verifie',
    updatedAt: serverTimestamp(),
  };
  if (club.imageUrl && /^https?:\/\//i.test(club.imageUrl.trim())) {
    payload.imageUrl = clampString(club.imageUrl.trim(), 500);
  }
  if (club.logoUrl && /^https?:\/\//i.test(club.logoUrl.trim())) {
    payload.logoUrl = clampString(club.logoUrl.trim(), 500);
  }
  if (Array.isArray(club.galleryUrls)) {
    const safeGallery = club.galleryUrls
      .filter((u): u is string => typeof u === 'string' && /^https?:\/\//i.test(u.trim()))
      .map((u) => clampString(u.trim(), 500))
      .slice(0, 8);
    if (safeGallery.length > 0) payload.galleryUrls = safeGallery;
  }
  if (club.moderationReason) {
    payload.moderationReason = clampString(club.moderationReason, 400);
  }
  if (club.googlePlaceId) {
    payload.googlePlaceId = clampString(club.googlePlaceId, 200);
  }
  try {
    if (isNew) {
      await setDoc(doc(firestoreDb, 'clubs', clubId), {
        ...payload,
        createdAt: serverTimestamp(),
      });
    } else {
      const ref = doc(firestoreDb, 'clubs', clubId);
      const snap = await getDoc(ref);
      if (snap.exists()) {
        if (!(isFounder && club.ownerUid)) delete payload.ownerUid;
        delete payload.rating;
        await updateDoc(ref, payload);
      } else {
        await setDoc(ref, { ...payload, createdAt: serverTimestamp() });
      }
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function deleteClubFromCloud(clubId: string): Promise<void> {
  const safeId = sanitizeId(clubId);
  try {
    await deleteDoc(doc(firestoreDb, 'clubs', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `clubs/${safeId}`);
  }
}

export async function saveFeedbackToCloud(
  user: User,
  fb: FeedbackItem
): Promise<void> {
  const fbId = sanitizeId(fb.id);
  const path = `feedbacks/${fbId}`;
  const clubId = sanitizeId(fb.clubId || 'club-centre');
  const payload: Record<string, unknown> = {
    authorUid: sanitizeId(user.uid),
    authorName: clampString(fb.authorName, 120, 'Membre'),
    authorRole: fb.authorRole,
    kind: fb.kind,
    title: clampString(fb.title, 160, 'Retour'),
    message: clampString(fb.message, 2000, 'Commentaire'),
    priority: fb.priority,
    status: 'nouveau',
    clubId,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (typeof fb.rating === 'number') {
    payload.rating = Math.max(1, Math.min(5, Math.round(fb.rating)));
  }
  try {
    await setDoc(doc(firestoreDb, 'feedbacks', fbId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function saveEnrollmentMetadataToCloud(
  user: User,
  entry: EnrollmentApplication
): Promise<void> {
  const id = sanitizeId(entry.id);
  const path = `enrollments/${id}`;
  const payload: Record<string, unknown> = {
    applicantUid: sanitizeId(user.uid),
    referenceCode: clampString(entry.referenceCode, 40, 'INS-2026'),
    fullName: clampString(entry.fullName, 120, 'Candidat'),
    email: clampString(entry.email, 200, user.email || 'membre@pulseclub.dz'),
    phone: clampString(entry.phone, 40, '+213'),
    clubId: sanitizeId(entry.clubId),
    planType: clampString(entry.planType, 60, 'mensuel'),
    insuranceIncluded: Boolean(entry.insuranceIncluded),
    insurancePlan: entry.insurancePlan,
    insurancePolicyNumber: clampString(entry.insurancePolicyNumber, 60, 'NON-SOUSCRITE'),
    documentCount: Math.max(0, Math.min(20, entry.documents.length)),
    hasSelfie: Boolean(entry.selfieDataUrl),
    privacyAccepted: true,
    status: 'en_attente',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  try {
    await setDoc(doc(firestoreDb, 'enrollments', id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function saveAdToCloud(
  user: User,
  ad: AdCampaign,
  isAdmin: boolean,
  creatorRole?: AppRole
): Promise<void> {
  if (creatorRole && !canRoleCreateAds(creatorRole)) {
    throw new Error(AD_FORBIDDEN_REASON);
  }
  const safeAdvertiserType =
    ad.advertiserType === 'membre' ? 'partenaire' : ad.advertiserType;
  const id = sanitizeId(ad.id);
  const path = `ads/${id}`;
  const imageUrl = safeUrlOrUndefined(ad.imageUrl);
  const targetUrl = safeUrlOrUndefined(ad.targetUrl);
  const payload: Record<string, unknown> = {
    ownerUid: sanitizeId(user.uid),
    referenceCode: clampString(ad.referenceCode, 40, 'ADS-2026'),
    title: clampString(ad.title, 140, 'Annonce'),
    subtitle: clampString(ad.subtitle, 240, ''),
    ctaLabel: clampString(ad.ctaLabel, 60, 'Découvrir'),
    advertiserName: clampString(ad.advertiserName, 120, 'Annonceur'),
    advertiserType: safeAdvertiserType,
    placement: clampString(ad.placement, 60, 'home_hero'),
    targetAudience: (ad.targetAudience?.length ? ad.targetAudience : ['client'])
      .slice(0, 6)
      .map((r) => clampString(r, 40)),
    durationDays: Math.max(1, Math.min(365, Math.round(ad.durationDays || 7))),
    price: Math.max(0, Math.min(10000000, ad.price || 0)),
    status: (isAdmin ? ad.status : 'en_attente') as AdStatus,
    impressions: 0,
    clicks: 0,
    startsAt: clampString(ad.startsAt, 32),
    endsAt: clampString(ad.endsAt, 32),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (ad.fullDescription) payload.fullDescription = clampString(ad.fullDescription, 2500);
  if (ad.promoCode) payload.promoCode = clampString(ad.promoCode, 40);
  if (ad.locationNote) payload.locationNote = clampString(ad.locationNote, 200);
  if (ad.clubId) payload.clubId = sanitizeId(ad.clubId);
  if (ad.displayMode) payload.displayMode = clampString(ad.displayMode, 32, 'banner_top');
  if (ad.displayDurationSec) {
    payload.displayDurationSec = Math.max(3, Math.min(30, Math.round(ad.displayDurationSec)));
  }
  if (imageUrl) payload.imageUrl = imageUrl;
  if (targetUrl) payload.targetUrl = targetUrl;

  try {
    await setDoc(doc(firestoreDb, 'ads', id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function saveGroupToCloud(
  user: User,
  group: InterestGroup
): Promise<void> {
  const id = sanitizeId(group.id);
  const path = `groups/${id}`;
  const payload: Record<string, unknown> = {
    creatorUid: sanitizeId(user.uid),
    name: clampString(group.name, 120, 'Groupe'),
    description: clampString(group.description, 1000, ''),
    clubId: group.clubId ? sanitizeId(group.clubId) : '',
    genderPolicy: group.genderPolicy,
    minAge: Math.max(5, Math.min(100, Math.round(group.minAge || 18))),
    maxAge: Math.max(
      Math.max(5, Math.min(100, Math.round(group.minAge || 18))),
      Math.min(110, Math.round(group.maxAge || 50))
    ),
    maxCapacity: Math.max(2, Math.min(500, Math.round(group.maxCapacity || 20))),
    level: clampString(group.level, 60, 'Tous niveaux'),
    disciplines: (group.disciplines || []).slice(0, 10).map((d) => clampString(d, 60)),
    interests: (group.interests || []).slice(0, 10).map((t) => clampString(t, 60)),
    scheduleNote: clampString(group.scheduleNote, 120, ''),
    memberCount: 0,
    isPublic: true,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  const safeMeetingPlace = group.meetingPlace ? clampString(group.meetingPlace, 240, '') : '';
  if (safeMeetingPlace) payload.meetingPlace = safeMeetingPlace;
  if (typeof group.meetingLat === 'number' && Number.isFinite(group.meetingLat)) {
    payload.meetingLat = Math.max(-90, Math.min(90, group.meetingLat));
  }
  if (typeof group.meetingLng === 'number' && Number.isFinite(group.meetingLng)) {
    payload.meetingLng = Math.max(-180, Math.min(180, group.meetingLng));
  }
  const safeImageUrl = safeUrlOrUndefined(group.imageUrl);
  if (safeImageUrl) payload.imageUrl = safeImageUrl;
  try {
    await setDoc(doc(firestoreDb, 'groups', id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteGroupFromCloud(groupId: string): Promise<void> {
  const safeId = sanitizeId(groupId);
  try {
    await deleteDoc(doc(firestoreDb, 'groups', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `groups/${safeId}`);
  }
}

export async function saveHolidayToCloud(
  user: User,
  holiday: Holiday,
  isNew: boolean
): Promise<void> {
  if (!user.emailVerified) return;
  const safeId = sanitizeId(holiday.id);
  const path = `holidays/${safeId}`;
  const payload: Record<string, unknown> = {
    title: clampString(holiday.title, 140, 'Fermeture'),
    date: clampString(holiday.date, 32),
    scope: holiday.scope === 'national' ? 'national' : 'club',
    updatedAt: serverTimestamp(),
  };
  if (holiday.clubId) payload.clubId = sanitizeId(holiday.clubId);
  if (holiday.notes) payload.notes = clampString(holiday.notes, 400);
  if (holiday.createdBy) payload.createdBy = clampString(holiday.createdBy, 120);
  try {
    const ref = doc(firestoreDb, 'holidays', safeId);
    if (isNew) {
      await setDoc(ref, {
        ...payload,
        creatorUid: sanitizeId(user.uid),
        createdAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, payload);
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function deleteHolidayFromCloud(holidayId: string): Promise<void> {
  const safeId = sanitizeId(holidayId);
  try {
    await deleteDoc(doc(firestoreDb, 'holidays', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `holidays/${safeId}`);
  }
}

export async function toggleGroupMembershipAtomic(
  user: User,
  groupId: string,
  joining: boolean
): Promise<void> {
  const safeGroupId = sanitizeId(groupId);
  const uid = sanitizeId(user.uid);
  const groupRef = doc(firestoreDb, 'groups', safeGroupId);
  const memberRef = doc(firestoreDb, 'groups', safeGroupId, 'memberships', uid);
  try {
    const groupSnap = await getDoc(groupRef);
    if (!groupSnap.exists()) return;
    const currentCount = Number(groupSnap.data().memberCount || 0);
    const batch = writeBatch(firestoreDb);
    if (joining) {
      batch.set(memberRef, {
        uid,
        displayName: clampString(user.displayName || user.email?.split('@')[0], 120, 'Membre'),
        joinedAt: serverTimestamp(),
      });
      batch.update(groupRef, {
        memberCount: currentCount + 1,
        updatedAt: serverTimestamp(),
      });
    } else {
      batch.delete(memberRef);
      batch.update(groupRef, {
        memberCount: Math.max(0, currentCount - 1),
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `groups/${safeGroupId}/memberships/${uid}`);
  }
}

/**
 * Explicit user-triggered seed sync (<= 10 docs) for the admin to publish
 * the initial club catalog into Cloud Firestore for the first time.
 */
export async function seedClubsCatalogOnce(user: User, clubs: Club[]): Promise<number> {
  const toSync = clubs.slice(0, 10);
  let count = 0;
  for (const club of toSync) {
    const clubId = sanitizeId(club.id);
    const snap = await getDoc(doc(firestoreDb, 'clubs', clubId));
    if (!snap.exists()) {
      await saveClubToCloud(user, club, true);
      count += 1;
    }
  }
  return count;
}

export async function fetchMyUserProfile(user: User): Promise<UserCloudProfile | null> {
  const uid = sanitizeId(user.uid);
  const path = `users/${uid}`;
  try {
    const [profileSnap, privateSnap] = await Promise.all([
      getDoc(doc(firestoreDb, 'users', uid)),
      getDoc(doc(firestoreDb, 'users', uid, 'private', 'info')),
    ]);
    if (!profileSnap.exists()) {
      return {
        uid,
        displayName: user.displayName || user.email?.split('@')[0] || 'Membre',
        photoURL: safeUrlOrUndefined(user.photoURL || undefined),
        preferredRole: 'visiteur',
        disciplines: [],
        specialties: [],
        email: user.email || '',
        phone: user.phoneNumber || '',
      };
    }
    const p = profileSnap.data();
    const priv = privateSnap.exists() ? privateSnap.data() : {};
    return {
      uid,
      displayName: String(p.displayName || user.displayName || 'Membre'),
      photoURL: safeUrlOrUndefined(typeof p.photoURL === 'string' ? p.photoURL : undefined),
      preferredRole: (p.preferredRole as AppRole) || 'visiteur',
      bio: typeof p.bio === 'string' ? p.bio : '',
      city: typeof p.city === 'string' ? p.city : '',
      clubId: typeof p.clubId === 'string' ? p.clubId : '',
      companyName: typeof p.companyName === 'string' ? p.companyName : '',
      disciplines: mergeUniqueDisciplines(p.disciplines, p.specialties),
      specialties: [],
      email: String(priv.email || user.email || ''),
      phone: typeof priv.phone === 'string' ? priv.phone : '',
      emergencyContact: typeof priv.emergencyContact === 'string' ? priv.emergencyContact : '',
      address: typeof priv.address === 'string' ? priv.address : '',
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveMyUserProfile(
  user: User,
  profile: UserCloudProfile
): Promise<void> {
  if (!user.emailVerified) {
    throw new Error('Veuillez vérifier votre adresse e-mail avant de modifier votre profil Cloud.');
  }
  const uid = sanitizeId(user.uid);
  const userRef = doc(firestoreDb, 'users', uid);
  const privateRef = doc(firestoreDb, 'users', uid, 'private', 'info');

  const safePhoto = safeUrlOrUndefined(profile.photoURL);
  const basePayload: Record<string, unknown> = {
    displayName: clampString(profile.displayName, 100, 'Membre'),
    preferredRole: profile.preferredRole,
    updatedAt: serverTimestamp(),
  };
  if (safePhoto) basePayload.photoURL = safePhoto;
  if (profile.bio?.trim()) basePayload.bio = clampString(profile.bio, 600);
  if (profile.city?.trim()) basePayload.city = clampString(profile.city, 100);
  if (profile.clubId?.trim()) basePayload.clubId = sanitizeId(profile.clubId);
  if (profile.companyName?.trim()) basePayload.companyName = clampString(profile.companyName, 120);
  basePayload.disciplines = mergeUniqueDisciplines(profile.disciplines, profile.specialties);

  const privPayload: Record<string, unknown> = {
    email: clampString(profile.email || user.email || '', 200, 'membre@pulseclub.dz'),
    updatedAt: serverTimestamp(),
  };
  if (profile.phone?.trim()) privPayload.phone = clampString(profile.phone, 40);
  if (profile.emergencyContact?.trim()) {
    privPayload.emergencyContact = clampString(profile.emergencyContact, 120);
  }
  if (profile.address?.trim()) privPayload.address = clampString(profile.address, 240);

  try {
    const existingSnap = await getDoc(userRef);
    if (!existingSnap.exists()) {
      await setDoc(userRef, {
        uid,
        ...basePayload,
        preferredRole: 'visiteur',
        createdAt: serverTimestamp(),
      });
    } else {
      const currentCloudRole = existingSnap.data().preferredRole as AppRole | undefined;
      const safeUpdatePayload: Record<string, unknown> = {
        ...basePayload,
        // Security rules forbid non-admins from changing preferredRole directly.
        preferredRole: currentCloudRole || 'visiteur',
      };
      if (profile.photoURL !== undefined && !safePhoto && !profile.photoURL.startsWith('data:')) {
        safeUpdatePayload.photoURL = deleteField();
      }
      safeUpdatePayload.specialties = deleteField();
      await updateDoc(userRef, safeUpdatePayload);
    }

    const privSnap = await getDoc(privateRef);
    if (!privSnap.exists()) {
      await setDoc(privateRef, {
        uid,
        ...privPayload,
      });
    } else {
      await updateDoc(privateRef, privPayload);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${uid}`);
  }
}

/**
 * Persists an approved role change to the applicant's Firestore user profile.
 * Requires the caller to be an authenticated Admin (or Primary Admin for 'club'),
 * matching `firestore.rules` `match /users/{userId} { allow update: if isAdmin() }`.
 */
export async function updateUserPreferredRoleByAdmin(
  adminUser: User,
  targetUid: string,
  nextRole: Exclude<AppRole, 'admin'>
): Promise<boolean> {
  if (!adminUser.emailVerified || !targetUid?.trim()) return false;
  const safeTargetUid = sanitizeId(targetUid);
  const userRef = doc(firestoreDb, 'users', safeTargetUid);
  try {
    const snap = await getDoc(userRef);
    if (!snap.exists()) return false;
    await updateDoc(userRef, {
      preferredRole: nextRole,
      updatedAt: serverTimestamp(),
    });
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${safeTargetUid}`);
  }
}

export async function deleteMyUserProfile(user: User): Promise<void> {
  const uid = sanitizeId(user.uid);
  try {
    // Delete owned role profiles first (bounded query)
    const rpSnap = await getDocs(
      query(collection(firestoreDb, 'role_profiles'), where('ownerUid', '==', uid), limit(50))
    );
    const batch = writeBatch(firestoreDb);
    rpSnap.docs.forEach((d) => batch.delete(d.ref));
    batch.delete(doc(firestoreDb, 'users', uid, 'private', 'info'));
    batch.delete(doc(firestoreDb, 'users', uid));
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `users/${uid}`);
  }
}

export async function fetchRoleProfiles(
  user: User,
  isAdmin: boolean,
  maxCount = 50
): Promise<RoleProfileEntry[]> {
  const path = 'role_profiles';
  try {
    const q = isAdmin
      ? query(collection(firestoreDb, path), limit(maxCount))
      : query(
          collection(firestoreDb, path),
          where('isPublic', '==', true),
          limit(maxCount)
        );
    const snap = await getDocs(q);
    const mapDoc = (d: typeof snap.docs[number]): RoleProfileEntry => {
      const data = d.data();
      return {
        id: d.id,
        ownerUid: String(data.ownerUid || ''),
        role: (data.role as AppRole) || 'client',
        displayName: String(data.displayName || 'Profil'),
        title: typeof data.title === 'string' ? data.title : undefined,
        clubId: typeof data.clubId === 'string' ? data.clubId : undefined,
        city: typeof data.city === 'string' ? data.city : undefined,
        bio: typeof data.bio === 'string' ? data.bio : undefined,
        photoURL: safeUrlOrUndefined(typeof data.photoURL === 'string' ? data.photoURL : undefined),
        disciplines: mergeUniqueDisciplines(data.disciplines, data.specialties),
        specialties: [],
        companyName: typeof data.companyName === 'string' ? data.companyName : undefined,
        membershipPlan: data.membershipPlan as MembershipPlanType | undefined,
        weeklyHoursTarget:
          typeof data.weeklyHoursTarget === 'number' ? data.weeklyHoursTarget : undefined,
        hourlyRate: typeof data.hourlyRate === 'number' ? data.hourlyRate : undefined,
        performanceScore:
          typeof data.performanceScore === 'number' ? data.performanceScore : undefined,
        status: (data.status as RoleProfileStatus) || 'actif',
        isPublic: Boolean(data.isPublic),
      };
    };

    const byId = new Map<string, RoleProfileEntry>();
    snap.docs.forEach((d) => byId.set(d.id, mapDoc(d)));

    // Also load the current user's own private role profiles if not admin
    if (!isAdmin) {
      const ownSnap = await getDocs(
        query(
          collection(firestoreDb, path),
          where('ownerUid', '==', sanitizeId(user.uid)),
          limit(25)
        )
      );
      ownSnap.docs.forEach((d) => byId.set(d.id, mapDoc(d)));
    }

    return Array.from(byId.values());
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveRoleProfileToCloud(
  user: User,
  entry: RoleProfileEntry,
  isNew: boolean,
  isAdmin: boolean
): Promise<string> {
  if (!user.emailVerified) {
    throw new Error('Veuillez vérifier votre adresse e-mail avant d’enregistrer un profil Cloud.');
  }
  const id = sanitizeId(entry.id || `rp-${entry.role}-${Date.now()}`);
  const path = `role_profiles/${id}`;
  const safeRole: AppRole = !isAdmin && entry.role === 'admin' ? 'client' : entry.role;
  const safePhoto = safeUrlOrUndefined(entry.photoURL);

  const payload: Record<string, unknown> = {
    role: safeRole,
    displayName: clampString(entry.displayName, 120, 'Profil'),
    disciplines: mergeUniqueDisciplines(entry.disciplines, entry.specialties),
    isPublic: Boolean(entry.isPublic),
    updatedAt: serverTimestamp(),
  };

  if (entry.title?.trim()) payload.title = clampString(entry.title, 120);
  if (entry.clubId?.trim()) payload.clubId = sanitizeId(entry.clubId);
  if (entry.city?.trim()) payload.city = clampString(entry.city, 100);
  if (entry.bio?.trim()) payload.bio = clampString(entry.bio, 600);
  if (safePhoto) payload.photoURL = safePhoto;
  if (entry.companyName?.trim()) payload.companyName = clampString(entry.companyName, 120);
  if (entry.membershipPlan) payload.membershipPlan = entry.membershipPlan;
  if (typeof entry.weeklyHoursTarget === 'number') {
    payload.weeklyHoursTarget = Math.max(0, Math.min(80, entry.weeklyHoursTarget));
  }
  if (typeof entry.hourlyRate === 'number') {
    payload.hourlyRate = Math.max(0, Math.min(500000, entry.hourlyRate));
  }
  if (typeof entry.performanceScore === 'number') {
    payload.performanceScore = Math.max(0, Math.min(100, entry.performanceScore));
  }

  try {
    if (isNew) {
      await setDoc(doc(firestoreDb, 'role_profiles', id), {
        ...payload,
        ownerUid: sanitizeId(user.uid),
        status: isAdmin ? entry.status : entry.status === 'suspendu' ? 'en_attente' : entry.status,
        createdAt: serverTimestamp(),
      });
    } else {
      const ref = doc(firestoreDb, 'role_profiles', id);
      const snap = await getDoc(ref);
      if (snap.exists()) {
        if (isAdmin) {
          payload.status = entry.status;
        }
        if (entry.photoURL !== undefined && !safePhoto && !entry.photoURL.startsWith('data:')) {
          payload.photoURL = deleteField();
        }
        payload.specialties = deleteField();
        await updateDoc(ref, payload);
      } else {
        await setDoc(ref, {
          ...payload,
          ownerUid: sanitizeId(user.uid),
          status: isAdmin ? entry.status : 'actif',
          createdAt: serverTimestamp(),
        });
      }
    }
    return id;
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function deleteRoleProfileFromCloud(profileId: string): Promise<void> {
  const safeId = sanitizeId(profileId);
  try {
    await deleteDoc(doc(firestoreDb, 'role_profiles', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `role_profiles/${safeId}`);
  }
}

export async function fetchCatalogItems(
  user: User | null,
  isAdmin: boolean,
  maxCount = 60
): Promise<CatalogItem[]> {
  const path = 'catalog_items';
  try {
    const q =
      user && isAdmin
        ? query(collection(firestoreDb, path), limit(maxCount))
        : query(
            collection(firestoreDb, path),
            where('isPublic', '==', true),
            limit(maxCount)
          );
    const snap = await getDocs(q);
    const mapDoc = (d: typeof snap.docs[number]): CatalogItem => {
      const data = d.data();
      return {
        id: d.id,
        ownerUid: String(data.ownerUid || ''),
        creatorName: String(data.creatorName || 'Créateur'),
        creatorRole: (data.creatorRole as AppRole) || 'club',
        clubId: String(data.clubId || 'club-centre'),
        title: String(data.title || 'Offre'),
        category: (data.category as CatalogCategory) || 'pack',
        description: String(data.description || ''),
        price: Number(data.price || 0),
        currency: (data.currency as CurrencyCode) || 'DZD',
        stock: typeof data.stock === 'number' ? data.stock : undefined,
        imageUrl: safeUrlOrUndefined(
          typeof data.imageUrl === 'string' ? data.imageUrl : undefined
        ),
        isAvailable: data.isAvailable !== false,
        isPublic: data.isPublic !== false,
        createdAt:
          typeof data.createdAt?.toDate === 'function'
            ? data.createdAt.toDate().toISOString()
            : undefined,
        updatedAt:
          typeof data.updatedAt?.toDate === 'function'
            ? data.updatedAt.toDate().toISOString()
            : undefined,
      };
    };

    const byId = new Map<string, CatalogItem>();
    snap.docs.forEach((d) => byId.set(d.id, mapDoc(d)));

    // Load creator's own private items when signed in as a non-admin
    if (user && !isAdmin) {
      const ownSnap = await getDocs(
        query(
          collection(firestoreDb, path),
          where('ownerUid', '==', sanitizeId(user.uid)),
          limit(30)
        )
      );
      ownSnap.docs.forEach((d) => byId.set(d.id, mapDoc(d)));
    }

    return Array.from(byId.values());
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveCatalogItemToCloud(
  user: User,
  item: CatalogItem,
  isNew: boolean
): Promise<string> {
  if (!user.emailVerified) {
    throw new Error('Veuillez vérifier votre adresse e-mail avant de publier dans le catalogue Cloud.');
  }
  const id = sanitizeId(item.id || `cat-${Date.now()}`);
  const path = `catalog_items/${id}`;
  const safeImage = safeUrlOrUndefined(item.imageUrl);
  const safeCurrency: CurrencyCode = ['DZD', 'EUR', 'MAD', 'CHF', 'CAD'].includes(item.currency)
    ? item.currency
    : 'DZD';
  const safeCategory: CatalogCategory = [
    'abonnement',
    'pack',
    'coaching',
    'equipement',
    'nutrition',
    'evenement',
  ].includes(item.category)
    ? item.category
    : 'pack';

  const basePayload: Record<string, unknown> = {
    clubId: sanitizeId(item.clubId || 'club-centre'),
    title: clampString(item.title, 140, 'Offre catalogue'),
    category: safeCategory,
    description: clampString(item.description, 1500, 'Description de l’offre.'),
    price: Math.max(0, Math.min(100000000, Number(item.price || 0))),
    currency: safeCurrency,
    isAvailable: Boolean(item.isAvailable),
    isPublic: Boolean(item.isPublic),
    updatedAt: serverTimestamp(),
  };

  if (typeof item.stock === 'number' && Number.isFinite(item.stock)) {
    basePayload.stock = Math.max(0, Math.min(100000, Math.round(item.stock)));
  }
  if (safeImage) {
    basePayload.imageUrl = safeImage;
  }

  try {
    if (isNew) {
      await setDoc(doc(firestoreDb, 'catalog_items', id), {
        ...basePayload,
        ownerUid: sanitizeId(user.uid),
        creatorName: clampString(
          item.creatorName || user.displayName || user.email?.split('@')[0],
          120,
          'Créateur'
        ),
        creatorRole: item.creatorRole || 'club',
        createdAt: serverTimestamp(),
      });
    } else {
      const ref = doc(firestoreDb, 'catalog_items', id);
      const snap = await getDoc(ref);
      if (snap.exists()) {
        await updateDoc(ref, basePayload);
      } else {
        await setDoc(ref, {
          ...basePayload,
          ownerUid: sanitizeId(user.uid),
          creatorName: clampString(
            item.creatorName || user.displayName || user.email?.split('@')[0],
            120,
            'Créateur'
          ),
          creatorRole: item.creatorRole || 'club',
          createdAt: serverTimestamp(),
        });
      }
    }
    return id;
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function deleteCatalogItemFromCloud(itemId: string): Promise<void> {
  const safeId = sanitizeId(itemId);
  try {
    await deleteDoc(doc(firestoreDb, 'catalog_items', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `catalog_items/${safeId}`);
  }
}

export function subscribePublicClubs(
  onUpdate: (clubs: Club[]) => void,
  onError?: (err: unknown) => void,
  maxCount = 50,
  options?: { user?: User | null; isAdmin?: boolean }
): () => void {
  const user = options?.user ?? null;
  const isAdmin = Boolean(options?.isAdmin);
  const mainMap = new Map<string, Club>();
  const ownMap = new Map<string, Club>();

  const emit = () => {
    const merged = new Map<string, Club>();
    mainMap.forEach((v, k) => merged.set(k, v));
    ownMap.forEach((v, k) => merged.set(k, v));
    onUpdate(Array.from(merged.values()));
  };

  const mainQuery =
    user && isAdmin
      ? query(collection(firestoreDb, 'clubs'), limit(maxCount))
      : query(
          collection(firestoreDb, 'clubs'),
          where('isPublic', '==', true),
          limit(maxCount)
        );

  const unsubMain = onSnapshot(
    mainQuery,
    (snap) => {
      mainMap.clear();
      snap.docs.forEach((d) => {
        mainMap.set(d.id, mapClubDoc(d.id, d.data() as Record<string, unknown>));
      });
      emit();
    },
    (error) => {
      if (onError) onError(error);
    }
  );

  let unsubOwn: (() => void) | null = null;
  if (user && !isAdmin) {
    const ownQuery = query(
      collection(firestoreDb, 'clubs'),
      where('ownerUid', '==', sanitizeId(user.uid)),
      limit(20)
    );
    unsubOwn = onSnapshot(
      ownQuery,
      (snap) => {
        ownMap.clear();
        snap.docs.forEach((d) => {
          ownMap.set(d.id, mapClubDoc(d.id, d.data() as Record<string, unknown>));
        });
        emit();
      },
      () => {
        // Keep public list functional even if own query fails
      }
    );
  }

  return () => {
    unsubMain();
    if (unsubOwn) unsubOwn();
  };
}

function mapCatalogDoc(id: string, data: Record<string, unknown>): CatalogItem {
  const createdAtRaw = data.createdAt as { toDate?: () => Date } | undefined;
  const updatedAtRaw = data.updatedAt as { toDate?: () => Date } | undefined;
  return {
    id,
    ownerUid: String(data.ownerUid || ''),
    creatorName: String(data.creatorName || 'Créateur'),
    creatorRole: (data.creatorRole as AppRole) || 'club',
    clubId: String(data.clubId || 'club-centre'),
    title: String(data.title || 'Offre'),
    category: (data.category as CatalogCategory) || 'pack',
    description: String(data.description || ''),
    price: Number(data.price || 0),
    currency: (data.currency as CurrencyCode) || 'DZD',
    stock: typeof data.stock === 'number' ? data.stock : undefined,
    imageUrl: safeUrlOrUndefined(typeof data.imageUrl === 'string' ? data.imageUrl : undefined),
    isAvailable: data.isAvailable !== false,
    isPublic: data.isPublic !== false,
    createdAt: typeof createdAtRaw?.toDate === 'function' ? createdAtRaw.toDate().toISOString() : undefined,
    updatedAt: typeof updatedAtRaw?.toDate === 'function' ? updatedAtRaw.toDate().toISOString() : undefined,
  };
}

export function subscribeCatalogItems(
  user: User | null,
  isAdmin: boolean,
  onUpdate: (items: CatalogItem[]) => void,
  onError?: (err: unknown) => void,
  maxCount = 60
): () => void {
  const publicMap = new Map<string, CatalogItem>();
  const ownMap = new Map<string, CatalogItem>();

  const emit = () => {
    const merged = new Map<string, CatalogItem>();
    publicMap.forEach((v, k) => merged.set(k, v));
    ownMap.forEach((v, k) => merged.set(k, v));
    onUpdate(Array.from(merged.values()));
  };

  const mainQuery =
    user && isAdmin
      ? query(collection(firestoreDb, 'catalog_items'), limit(maxCount))
      : query(
          collection(firestoreDb, 'catalog_items'),
          where('isPublic', '==', true),
          limit(maxCount)
        );

  const unsubMain = onSnapshot(
    mainQuery,
    (snap) => {
      publicMap.clear();
      snap.docs.forEach((d) => {
        publicMap.set(d.id, mapCatalogDoc(d.id, d.data() as Record<string, unknown>));
      });
      emit();
    },
    (error) => {
      if (onError) onError(error);
    }
  );

  let unsubOwn: (() => void) | null = null;
  if (user && !isAdmin) {
    const ownQuery = query(
      collection(firestoreDb, 'catalog_items'),
      where('ownerUid', '==', sanitizeId(user.uid)),
      limit(30)
    );
    unsubOwn = onSnapshot(
      ownQuery,
      (snap) => {
        ownMap.clear();
        snap.docs.forEach((d) => {
          ownMap.set(d.id, mapCatalogDoc(d.id, d.data() as Record<string, unknown>));
        });
        emit();
      },
      () => {
        // Keep public list functional even if own query fails
      }
    );
  }

  return () => {
    unsubMain();
    if (unsubOwn) unsubOwn();
  };
}

export async function placeCatalogOrderTransaction(
  user: User,
  params: {
    item: CatalogItem;
    quantity: number;
    paymentMethod: PaymentMethod;
    buyerName: string;
    receiptNumber: string;
    pointsEarned: number;
  }
): Promise<{ order: CatalogOrder; newStock?: number; newAvailable: boolean }> {
  if (!user.emailVerified) {
    throw new Error('Veuillez vérifier votre adresse e-mail pour commander dans le Cloud.');
  }
  const safeItemId = sanitizeId(params.item.id);
  const safeOrderId = sanitizeId(`ord-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`);
  const qty = Math.max(1, Math.min(20, Math.round(params.quantity || 1)));
  const itemRef = doc(firestoreDb, 'catalog_items', safeItemId);
  const orderRef = doc(firestoreDb, 'catalog_orders', safeOrderId);

  const unitPrice = Math.max(0, Number(params.item.price || 0));
  const totalPrice = unitPrice * qty;
  const status: CatalogOrderStatus =
    params.paymentMethod === 'carte_prepayee' ? 'confirmee' : 'en_attente_cash';

  try {
    const result = await runTransaction(firestoreDb, async (tx) => {
      const itemSnap = await tx.get(itemRef);
      let newStock: number | undefined = params.item.stock;
      let newAvailable = true;

      if (itemSnap.exists()) {
        const data = itemSnap.data();
        if (typeof data.stock === 'number') {
          if (data.stock < qty) {
            throw new Error(`Stock insuffisant (${data.stock} restant).`);
          }
          newStock = data.stock - qty;
          newAvailable = newStock > 0;
          tx.update(itemRef, {
            stock: newStock,
            isAvailable: newAvailable,
            updatedAt: serverTimestamp(),
          });
        }
      }

      tx.set(orderRef, {
        buyerUid: sanitizeId(user.uid),
        buyerName: clampString(params.buyerName, 120, 'Adhérent'),
        itemId: safeItemId,
        itemTitle: clampString(params.item.title, 140, 'Offre catalogue'),
        sellerUid: sanitizeId(params.item.ownerUid || user.uid),
        clubId: sanitizeId(params.item.clubId || 'club-centre'),
        quantity: qty,
        unitPrice,
        totalPrice,
        currency: params.item.currency || 'DZD',
        paymentMethod: params.paymentMethod,
        receiptNumber: clampString(params.receiptNumber, 40, 'ORD-2026'),
        status,
        pointsEarned: Math.max(0, Math.min(100000, Math.round(params.pointsEarned))),
        createdAt: serverTimestamp(),
      });

      return { newStock, newAvailable };
    });

    const order: CatalogOrder = {
      id: safeOrderId,
      buyerUid: sanitizeId(user.uid),
      buyerName: clampString(params.buyerName, 120, 'Adhérent'),
      itemId: safeItemId,
      itemTitle: clampString(params.item.title, 140, 'Offre catalogue'),
      sellerUid: sanitizeId(params.item.ownerUid || user.uid),
      clubId: sanitizeId(params.item.clubId || 'club-centre'),
      quantity: qty,
      unitPrice,
      totalPrice,
      currency: params.item.currency || 'DZD',
      paymentMethod: params.paymentMethod,
      receiptNumber: clampString(params.receiptNumber, 40, 'ORD-2026'),
      status,
      pointsEarned: Math.max(0, Math.min(100000, Math.round(params.pointsEarned))),
      createdAt: new Date().toISOString(),
    };

    return { order, ...result };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `catalog_orders/${safeOrderId}`);
  }
}

export async function fetchMyCatalogOrders(user: User, maxCount = 40): Promise<CatalogOrder[]> {
  try {
    const q = query(
      collection(firestoreDb, 'catalog_orders'),
      where('buyerUid', '==', sanitizeId(user.uid)),
      limit(maxCount)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        buyerUid: String(data.buyerUid || ''),
        buyerName: String(data.buyerName || 'Adhérent'),
        itemId: String(data.itemId || ''),
        itemTitle: String(data.itemTitle || 'Offre'),
        sellerUid: String(data.sellerUid || ''),
        clubId: String(data.clubId || 'club-centre'),
        quantity: Number(data.quantity || 1),
        unitPrice: Number(data.unitPrice || 0),
        totalPrice: Number(data.totalPrice || 0),
        currency: (data.currency as CurrencyCode) || 'DZD',
        paymentMethod: (data.paymentMethod as PaymentMethod) || 'cash',
        receiptNumber: String(data.receiptNumber || d.id),
        status: (data.status as CatalogOrderStatus) || 'confirmee',
        pointsEarned: Number(data.pointsEarned || 0),
        createdAt:
          typeof data.createdAt?.toDate === 'function'
            ? data.createdAt.toDate().toISOString()
            : new Date().toISOString(),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'catalog_orders');
  }
}

export interface MultiDbSeedSummary {
  clubs: number;
  coaches: number;
  members: number;
  schedule_events: number;
  tournaments: number;
  holidays: number;
  payments: number;
  role_profiles: number;
  catalog_items: number;
}

/**
 * Explicit admin-triggered initialization of all core Firestore collections
 * (bounded to <= 10 docs per collection to stay well within free-tier quotas).
 */
export async function seedAllDatabasesOnce(
  user: User,
  data: {
    clubs: Club[];
    coaches: CoachProfile[];
    members: Member[];
    events: ScheduleEvent[];
    tournaments: Tournament[];
    holidays: Holiday[];
    payments: Payment[];
  }
): Promise<MultiDbSeedSummary> {
  const uid = sanitizeId(user.uid);
  const summary: MultiDbSeedSummary = {
    clubs: 0,
    coaches: 0,
    members: 0,
    schedule_events: 0,
    tournaments: 0,
    holidays: 0,
    payments: 0,
    role_profiles: 0,
    catalog_items: 0,
  };

  // 1. Clubs first (master gate for relational checks)
  summary.clubs = await seedClubsCatalogOnce(user, data.clubs);

  const fallbackClubId = sanitizeId(data.clubs[0]?.id || 'club-centre');

  // 2. Coaches (<= 10)
  for (const c of data.coaches.slice(0, 10)) {
    const id = sanitizeId(c.id);
    const ref = doc(firestoreDb, 'coaches', id);
    if (!(await getDoc(ref)).exists()) {
      await setDoc(ref, {
        ownerUid: uid,
        name: clampString(c.name, 120, 'Coach'),
        primaryClubId: sanitizeId(c.primaryClubId || fallbackClubId),
        specialties: (c.specialties || []).slice(0, 8).map((s) => clampString(s, 60)),
        weeklyHoursTarget: Math.max(1, Math.min(80, Math.round(c.weeklyHoursTarget || 20))),
        ...(c.bio ? { bio: clampString(c.bio, 600) } : {}),
        worksOnHolidays: Boolean(c.worksOnHolidays),
        isPublic: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      summary.coaches += 1;
    }
  }

  // 3. Members (<= 10, strictly owner/admin readable)
  for (const m of data.members.slice(0, 10)) {
    const id = sanitizeId(m.id);
    const ref = doc(firestoreDb, 'members', id);
    if (!(await getDoc(ref)).exists()) {
      await setDoc(ref, {
        ownerUid: uid,
        memberCode: clampString(m.memberCode, 40, 'MEM-001'),
        fullName: clampString(m.fullName, 120, 'Adhérent'),
        clubId: sanitizeId(m.clubId || fallbackClubId),
        planType: m.planType,
        status: m.status,
        disciplines: (m.disciplines || []).slice(0, 12).map((d) => clampString(d, 60)),
        startDate: clampString(m.startDate, 32),
        endDate: clampString(m.endDate, 32),
        performanceScore: Math.max(0, Math.min(100, Number(m.performanceScore || 75))),
        sessionsGoalPerWeek: Math.max(0, Math.min(21, Math.round(m.sessionsGoalPerWeek || 3))),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      summary.members += 1;
    }
  }

  // 4. Schedule events (<= 10)
  for (const ev of data.events.slice(0, 10)) {
    const id = sanitizeId(ev.id);
    const ref = doc(firestoreDb, 'schedule_events', id);
    if (!(await getDoc(ref)).exists()) {
      await setDoc(ref, {
        creatorUid: uid,
        title: clampString(ev.title, 140, 'Séance'),
        clubId: sanitizeId(ev.clubId || fallbackClubId),
        discipline: clampString(ev.discipline, 60),
        kind: ev.kind,
        coach: clampString(ev.coach, 120, 'Coach'),
        room: clampString(ev.room, 80, 'Salle A'),
        date: clampString(ev.date, 32),
        startTime: clampString(ev.startTime, 10, '10:00'),
        endTime: clampString(ev.endTime, 10, '11:00'),
        capacity: Math.max(1, Math.min(1000, Math.round(ev.capacity || 20))),
        extraPrice: Math.max(0, Math.min(1000000, Number(ev.extraPrice || 0))),
        level: clampString(ev.level, 40, 'Tous niveaux'),
        isPublic: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      summary.schedule_events += 1;
    }
  }

  // 5. Tournaments (<= 10)
  for (const t of data.tournaments.slice(0, 10)) {
    const id = sanitizeId(t.id);
    const ref = doc(firestoreDb, 'tournaments', id);
    if (!(await getDoc(ref)).exists()) {
      await setDoc(ref, {
        creatorUid: uid,
        title: clampString(t.title, 140, 'Tournoi'),
        clubId: sanitizeId(t.clubId || fallbackClubId),
        discipline: clampString(t.discipline, 60, ''),
        format: t.format,
        bracketSize: [4, 8, 16].includes(t.bracketSize) ? t.bracketSize : 8,
        prizePool: clampString(t.prizePool, 120, 'Trophée'),
        entryFee: Math.max(0, Math.min(1000000, Number(t.entryFee || 0))),
        startDate: clampString(t.startDate, 32),
        status: t.status,
        isPublic: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      summary.tournaments += 1;
    }
  }

  // 6. Holidays (<= 10)
  for (const h of data.holidays.slice(0, 10)) {
    const id = sanitizeId(h.id);
    const ref = doc(firestoreDb, 'holidays', id);
    if (!(await getDoc(ref)).exists()) {
      await setDoc(ref, {
        creatorUid: uid,
        date: clampString(h.date, 32),
        title: clampString(h.title, 140, 'Jour férié'),
        scope: h.scope,
        ...(h.clubId ? { clubId: sanitizeId(h.clubId) } : {}),
        ...(h.notes ? { notes: clampString(h.notes, 400) } : {}),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      summary.holidays += 1;
    }
  }

  // 7. Payments (<= 10, strictly payer/admin readable)
  for (const p of data.payments.slice(0, 10)) {
    const id = sanitizeId(p.id);
    const ref = doc(firestoreDb, 'payments', id);
    if (!(await getDoc(ref)).exists()) {
      await setDoc(ref, {
        payerUid: uid,
        receiptNumber: clampString(p.receiptNumber, 40, 'REC-2026'),
        clubId: sanitizeId(p.clubId || fallbackClubId),
        category: p.category,
        description: clampString(p.description, 240, 'Paiement'),
        amount: Math.max(0, Math.min(100000000, Number(p.amount || 0))),
        method: p.method,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      summary.payments += 1;
    }
  }

  // 8. Starter role profiles (one per active role, no PII, disciplines only)
  const seedProfiles: RoleProfileEntry[] = [
    {
      id: 'rp-admin-main',
      ownerUid: uid,
      role: 'admin',
      displayName: user.displayName || 'Administrateur Réseau',
      title: 'Direction Générale Multi-Clubs',
      city: data.clubs[0]?.city || 'Alger',
      bio: 'Supervision globale des clubs, abonnements, plannings et tournois.',
      disciplines: [],
      status: 'actif',
      isPublic: true,
    },
    {
      id: 'rp-club-manager',
      ownerUid: uid,
      role: 'club',
      displayName: data.clubs[0]?.managerName || 'Responsable Club',
      title: `Manager — ${data.clubs[0]?.name || 'Club Principal'}`,
      clubId: fallbackClubId,
      city: data.clubs[0]?.city || 'Alger',
      bio: 'Gestion opérationnelle de la salle, des équipes et de l’accueil.',
      disciplines: (data.clubs[0]?.disciplines || []).slice(0, 16),
      status: 'actif',
      isPublic: true,
    },
    {
      id: 'rp-coach-lead',
      ownerUid: uid,
      role: 'coach',
      displayName: data.coaches[0]?.name || 'Coach Principal',
      title: 'Coach Certifié',
      clubId: sanitizeId(data.coaches[0]?.primaryClubId || fallbackClubId),
      city: data.clubs[0]?.city || 'Alger',
      bio: data.coaches[0]?.bio || 'Préparation physique, suivi personnalisé et cours collectifs.',
      disciplines: (data.coaches[0]?.specialties || []).slice(0, 16),
      weeklyHoursTarget: data.coaches[0]?.weeklyHoursTarget || 24,
      hourlyRate: 2500,
      status: 'actif',
      isPublic: true,
    },
    {
      id: 'rp-client-member',
      ownerUid: uid,
      role: 'client',
      displayName: data.members[0]?.fullName || 'Adhérent Exemple',
      title: 'Membre Actif',
      clubId: sanitizeId(data.members[0]?.clubId || fallbackClubId),
      city: data.clubs[0]?.city || 'Alger',
      bio: 'Objectif forme et participation aux tournois mensuels du réseau.',
      disciplines: (data.members[0]?.disciplines || []).slice(0, 16),
      membershipPlan: data.members[0]?.planType || 'multi_clubs',
      performanceScore: data.members[0]?.performanceScore || 84,
      status: 'actif',
      isPublic: true,
    },
  ];

  for (const rp of seedProfiles) {
    const ref = doc(firestoreDb, 'role_profiles', rp.id);
    if (!(await getDoc(ref)).exists()) {
      await saveRoleProfileToCloud(user, rp, true, true);
      summary.role_profiles += 1;
    }
  }

  // 9. Starter catalogue items (<= 6 docs, editable by creator/admin)
  const seedCatalog: CatalogItem[] = [
    {
      id: 'cat-pass-decouverte',
      ownerUid: uid,
      creatorName: data.clubs[0]?.managerName || 'Direction PulseClub',
      creatorRole: 'club',
      clubId: fallbackClubId,
      title: 'Pack Découverte 5 Séances',
      category: 'pack',
      description:
        'Accès flexible à 5 séances multi-disciplines (Musculation, CrossFit, Yoga) valable 60 jours dans votre club.',
      price: 4500,
      currency: 'DZD',
      stock: 40,
      imageUrl: '/assets/aistudio/34962716c0fb2c9575010a46cccfc621_b77cab00.jpg',
      isAvailable: true,
      isPublic: true,
    },
    {
      id: 'cat-coaching-perso',
      ownerUid: uid,
      creatorName: data.coaches[0]?.name || 'Coach Certifié',
      creatorRole: 'coach',
      clubId: sanitizeId(data.coaches[0]?.primaryClubId || fallbackClubId),
      title: 'Coaching Individuel 1h + Bilan',
      category: 'coaching',
      description:
        'Séance sur mesure avec analyse de posture, plan de progression hebdomadaire et suivi des performances.',
      price: 3000,
      currency: 'DZD',
      stock: 15,
      imageUrl: '/assets/aistudio/8447bb6cbe492dbabf731d910a291d9e_b2976e22.jpg',
      isAvailable: true,
      isPublic: true,
    },
    {
      id: 'cat-pack-hydratation',
      ownerUid: uid,
      creatorName: 'DZ NutriFit',
      creatorRole: 'visiteur',
      clubId: fallbackClubId,
      title: 'Kit Récupération & Électrolytes',
      category: 'nutrition',
      description:
        'Gourde isotherme PulseClub + 20 sachets d’électrolytes sans sucre pour optimiser vos entraînements intensifs.',
      price: 2800,
      currency: 'DZD',
      stock: 25,
      imageUrl: '/assets/aistudio/a0074e15caf482f7d6e662d757faab25_365746ef.jpg',
      isAvailable: true,
      isPublic: true,
    },
    {
      id: 'cat-raquette-padel',
      ownerUid: uid,
      creatorName: data.clubs[0]?.name || 'Boutique Club',
      creatorRole: 'club',
      clubId: sanitizeId(data.clubs[2]?.id || fallbackClubId),
      title: 'Location Raquette Padel Pro + Balles',
      category: 'equipement',
      description:
        'Raquette carbone intermédiaire/avancé avec tube de 3 balles neuves pour vos matchs au club.',
      price: 1200,
      currency: 'DZD',
      stock: 12,
      imageUrl: '/assets/aistudio/a569668706636fec09dfc6b1c97a7807_8e28eefe.jpg',
      isAvailable: true,
      isPublic: true,
    },
  ];

  for (const item of seedCatalog) {
    const ref = doc(firestoreDb, 'catalog_items', item.id);
    if (!(await getDoc(ref)).exists()) {
      await saveCatalogItemToCloud(user, item, true);
      summary.catalog_items += 1;
    }
  }

  return summary;
}

export function subscribePublicScheduleEvents(
  onUpdate: (events: ScheduleEvent[]) => void,
  onError?: (err: unknown) => void,
  maxCount = 60
): () => void {
  const q = query(
    collection(firestoreDb, 'schedule_events'),
    where('isPublic', '==', true),
    limit(maxCount)
  );
  return onSnapshot(
    q,
    (snap) => {
      const items: ScheduleEvent[] = snap.docs.map((d) => {
        const data = d.data();
        const kind = data.kind === 'tournoi' || data.kind === 'libre' ? data.kind : 'cours';
        return {
          id: d.id,
          title: String(data.title || 'Séance'),
          clubId: String(data.clubId || 'club-centre'),
          discipline: (String(data.discipline || '') as Discipline),
          kind,
          coach: String(data.coach || 'Coach'),
          room: String(data.room || 'Salle A'),
          date: String(data.date || ''),
          startTime: String(data.startTime || '10:00'),
          endTime: String(data.endTime || '11:00'),
          capacity: Number(data.capacity || 20),
          registeredMemberIds: [],
          extraPrice: Number(data.extraPrice || 0),
          level: (data.level === 'Débutant' || data.level === 'Intermédiaire' || data.level === 'Avancé'
            ? data.level
            : 'Tous niveaux'),
        };
      });
      onUpdate(items);
    },
    (error) => {
      if (onError) onError(error);
    }
  );
}

export async function saveScheduleEventToCloud(
  user: User,
  ev: Omit<ScheduleEvent, 'id' | 'registeredMemberIds'> & { id: string },
  isNew: boolean
): Promise<void> {
  if (!user.emailVerified) return;
  const safeId = sanitizeId(ev.id);
  const path = `schedule_events/${safeId}`;
  const kind = ev.kind === 'tournoi' || ev.kind === 'libre' ? ev.kind : 'cours';
  const payload: Record<string, unknown> = {
    title: clampString(ev.title, 140, 'Séance'),
    clubId: sanitizeId(ev.clubId || 'club-centre'),
    discipline: clampString(ev.discipline, 60, ''),
    kind,
    coach: clampString(ev.coach, 120, 'Coach'),
    room: clampString(ev.room, 80, 'Salle A'),
    date: clampString(ev.date, 32),
    startTime: clampString(ev.startTime, 10, '10:00'),
    endTime: clampString(ev.endTime, 10, '11:00'),
    capacity: Math.max(1, Math.min(1000, Math.round(ev.capacity || 20))),
    extraPrice: Math.max(0, Math.min(1000000, Number(ev.extraPrice || 0))),
    level: clampString(ev.level, 40, 'Tous niveaux'),
    isPublic: true,
    updatedAt: serverTimestamp(),
  };
  const safeImageUrl = safeUrlOrUndefined(ev.imageUrl);
  if (safeImageUrl) payload.imageUrl = safeImageUrl;
  if (Array.isArray(ev.imageUrls)) {
    const safeGallery = ev.imageUrls
      .map((u) => safeUrlOrUndefined(u))
      .filter((u): u is string => Boolean(u))
      .slice(0, 8);
    if (safeGallery.length > 0) payload.imageUrls = safeGallery;
  }
  try {
    const ref = doc(firestoreDb, 'schedule_events', safeId);
    if (isNew) {
      await setDoc(ref, {
        ...payload,
        creatorUid: sanitizeId(user.uid),
        createdAt: serverTimestamp(),
      });
    } else {
      const snap = await getDoc(ref);
      if (snap.exists()) {
        await updateDoc(ref, payload);
      } else {
        await setDoc(ref, {
          ...payload,
          creatorUid: sanitizeId(user.uid),
          createdAt: serverTimestamp(),
        });
      }
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function deleteScheduleEventFromCloud(eventId: string): Promise<void> {
  const safeId = sanitizeId(eventId);
  try {
    await deleteDoc(doc(firestoreDb, 'schedule_events', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `schedule_events/${safeId}`);
  }
}

function mapCatalogOrderDoc(id: string, data: Record<string, unknown>): CatalogOrder {
  const createdAtRaw = data.createdAt as { toDate?: () => Date } | undefined;
  return {
    id,
    buyerUid: String(data.buyerUid || ''),
    buyerName: String(data.buyerName || 'Adhérent'),
    itemId: String(data.itemId || ''),
    itemTitle: String(data.itemTitle || 'Offre'),
    sellerUid: String(data.sellerUid || ''),
    clubId: String(data.clubId || 'club-centre'),
    quantity: Number(data.quantity || 1),
    unitPrice: Number(data.unitPrice || 0),
    totalPrice: Number(data.totalPrice || 0),
    currency: (data.currency as CurrencyCode) || 'DZD',
    paymentMethod: (data.paymentMethod as PaymentMethod) || 'cash',
    receiptNumber: String(data.receiptNumber || id),
    status: (data.status as CatalogOrderStatus) || 'confirmee',
    pointsEarned: Number(data.pointsEarned || 0),
    createdAt:
      typeof createdAtRaw?.toDate === 'function'
        ? createdAtRaw.toDate().toISOString()
        : new Date().toISOString(),
  };
}

export async function fetchSellerCatalogOrders(
  user: User,
  isAdmin: boolean,
  maxCount = 40
): Promise<CatalogOrder[]> {
  try {
    const q = isAdmin
      ? query(collection(firestoreDb, 'catalog_orders'), limit(maxCount))
      : query(
          collection(firestoreDb, 'catalog_orders'),
          where('sellerUid', '==', sanitizeId(user.uid)),
          limit(maxCount)
        );
    const snap = await getDocs(q);
    return snap.docs.map((d) => mapCatalogOrderDoc(d.id, d.data() as Record<string, unknown>));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'catalog_orders');
  }
}

export async function updateCatalogOrderStatusCloud(
  orderId: string,
  status: CatalogOrderStatus
): Promise<void> {
  const safeId = sanitizeId(orderId);
  try {
    await updateDoc(doc(firestoreDb, 'catalog_orders', safeId), { status });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `catalog_orders/${safeId}`);
  }
}

export function subscribePublicTournaments(
  onUpdate: (tournaments: Tournament[]) => void,
  onError?: (err: unknown) => void,
  maxCount = 30
): () => void {
  const q = query(
    collection(firestoreDb, 'tournaments'),
    where('isPublic', '==', true),
    limit(maxCount)
  );
  return onSnapshot(
    q,
    (snap) => {
      const items: Tournament[] = snap.docs.map((d) => {
        const data = d.data();
        const format =
          data.format === 'poules_elimination' || data.format === 'championnat'
            ? data.format
            : 'elimination_directe';
        const status =
          data.status === 'en_cours' || data.status === 'termine' ? data.status : 'inscription';
        const bracketSize = data.bracketSize === 4 || data.bracketSize === 16 ? data.bracketSize : 8;
        const createdAtRaw = data.createdAt as { toDate?: () => Date } | undefined;
        return {
          id: d.id,
          title: String(data.title || 'Tournoi'),
          clubId: String(data.clubId || 'club-centre'),
          discipline: String(data.discipline || '') as Discipline,
          format,
          bracketSize,
          includeThirdPlace: false,
          standardRef: 'PulseClub Cloud',
          scoringRule: 'Standard',
          matchDurationLabel: '30 min',
          restMinutes: 15,
          prizePool: String(data.prizePool || 'Trophée'),
          entryFee: Number(data.entryFee || 0),
          startDate: String(data.startDate || ''),
          status,
          participants: [],
          matches: [],
          createdAt:
            typeof createdAtRaw?.toDate === 'function'
              ? createdAtRaw.toDate().toISOString()
              : new Date().toISOString(),
        };
      });
      onUpdate(items);
    },
    (error) => {
      if (onError) onError(error);
    }
  );
}

export async function saveTournamentToCloud(
  user: User,
  t: Tournament,
  isNew: boolean
): Promise<void> {
  if (!user.emailVerified) return;
  const safeId = sanitizeId(t.id);
  const path = `tournaments/${safeId}`;
  const format =
    t.format === 'poules_elimination' || t.format === 'championnat'
      ? t.format
      : 'elimination_directe';
  const status = t.status === 'en_cours' || t.status === 'termine' ? t.status : 'inscription';
  const bracketSize = t.bracketSize === 4 || t.bracketSize === 16 ? t.bracketSize : 8;
  const payload: Record<string, unknown> = {
    title: clampString(t.title, 140, 'Tournoi'),
    clubId: t.clubId ? sanitizeId(t.clubId) : '',
    discipline: clampString(t.discipline, 60, ''),
    format,
    bracketSize,
    prizePool: clampString(t.prizePool, 120, 'Trophée'),
    entryFee: Math.max(0, Math.min(1000000, Number(t.entryFee || 0))),
    startDate: clampString(t.startDate, 32),
    status,
    isPublic: true,
    updatedAt: serverTimestamp(),
  };
  if (t.description) payload.description = clampString(t.description, 1000);
  if (t.endDate) payload.endDate = clampString(t.endDate, 32);
  if (t.startTime) payload.startTime = clampString(t.startTime, 16);
  if (t.registrationDeadline) payload.registrationDeadline = clampString(t.registrationDeadline, 32);
  if (t.venueName) payload.venueName = clampString(t.venueName, 200);
  if (typeof t.venueLat === 'number' && Number.isFinite(t.venueLat)) {
    payload.venueLat = Math.max(-90, Math.min(90, t.venueLat));
  }
  if (typeof t.venueLng === 'number' && Number.isFinite(t.venueLng)) {
    payload.venueLng = Math.max(-180, Math.min(180, t.venueLng));
  }
  if (typeof t.courtsCount === 'number' && Number.isFinite(t.courtsCount)) {
    payload.courtsCount = Math.max(1, Math.min(32, Math.round(t.courtsCount)));
  }
  if (t.category) payload.category = clampString(t.category, 40);
  if (t.playMode) payload.playMode = clampString(t.playMode, 30);
  if (t.levelRequired) payload.levelRequired = clampString(t.levelRequired, 40);
  if (typeof t.minAge === 'number' && Number.isFinite(t.minAge)) {
    payload.minAge = Math.max(5, Math.min(100, Math.round(t.minAge)));
  }
  if (typeof t.maxAge === 'number' && Number.isFinite(t.maxAge)) {
    payload.maxAge = Math.max(5, Math.min(110, Math.round(t.maxAge)));
  }
  if (t.refereeName) payload.refereeName = clampString(t.refereeName, 120);
  if (t.organizerPhone) payload.organizerPhone = clampString(t.organizerPhone, 40);
  if (typeof t.medicalCertificateRequired === 'boolean') {
    payload.medicalCertificateRequired = t.medicalCertificateRequired;
  }
  if (typeof t.insuranceRequired === 'boolean') {
    payload.insuranceRequired = t.insuranceRequired;
  }
  if (t.rulesSummary) payload.rulesSummary = clampString(t.rulesSummary, 1000);
  if (typeof t.consolationBracket === 'boolean') {
    payload.consolationBracket = t.consolationBracket;
  }
  const safeImageUrl = safeUrlOrUndefined(t.imageUrl);
  if (safeImageUrl) payload.imageUrl = safeImageUrl;
  try {
    const ref = doc(firestoreDb, 'tournaments', safeId);
    if (isNew) {
      await setDoc(ref, {
        ...payload,
        creatorUid: sanitizeId(user.uid),
        createdAt: serverTimestamp(),
      });
    } else {
      const snap = await getDoc(ref);
      if (snap.exists()) {
        await updateDoc(ref, payload);
      } else {
        await setDoc(ref, {
          ...payload,
          creatorUid: sanitizeId(user.uid),
          createdAt: serverTimestamp(),
        });
      }
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function deleteTournamentFromCloud(tournamentId: string): Promise<void> {
  const safeId = sanitizeId(tournamentId);
  try {
    await deleteDoc(doc(firestoreDb, 'tournaments', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `tournaments/${safeId}`);
  }
}

export function subscribePublicAds(
  onUpdate: (ads: AdCampaign[]) => void,
  onError?: (err: unknown) => void,
  maxCount = 40
): () => void {
  const q = query(
    collection(firestoreDb, 'ads'),
    where('status', '==', 'active'),
    limit(maxCount)
  );
  return onSnapshot(
    q,
    (snap) => {
      const validPlacements: AdPlacementId[] = [
        'hero_banner',
        'feed_card',
        'mobile_story',
        'square_partner',
        'schedule_strip',
      ];
      const validAudiences: AdAudience[] = ['all', 'admin', 'visiteur', 'client', 'coach', 'club', 'extra'];
      const items: AdCampaign[] = snap.docs.map((d) => {
        const data = d.data();
        const placementRaw = String(data.placement || 'feed_card') as AdPlacementId;
        const placement: AdPlacementId = validPlacements.includes(placementRaw)
          ? placementRaw
          : 'feed_card';
        const audienceRaw = Array.isArray(data.targetAudience) ? data.targetAudience : ['all'];
        const targetAudience = audienceRaw
          .map((a) => String(a) as AdAudience)
          .filter((a) => validAudiences.includes(a));
        const dur = Number(data.durationDays || 14);
        const durationDays: 7 | 14 | 30 = dur === 7 ? 7 : dur === 30 ? 30 : 14;
        const createdAtRaw = data.createdAt as { toDate?: () => Date } | undefined;
        const updatedAtRaw = data.updatedAt as { toDate?: () => Date } | undefined;
        const advType = data.advertiserType;
        const advertiserType: AdCampaign['advertiserType'] =
          advType === 'extra' ||
          advType === 'partenaire' ||
          advType === 'club' ||
          advType === 'coach' ||
          advType === 'membre'
            ? advType
            : 'partenaire';
        return {
          id: d.id,
          referenceCode: String(data.referenceCode || `ADS-${d.id.slice(0, 6).toUpperCase()}`),
          title: String(data.title || 'Annonce'),
          subtitle: String(data.subtitle || ''),
          fullDescription: data.fullDescription ? String(data.fullDescription) : undefined,
          promoCode: data.promoCode ? String(data.promoCode) : undefined,
          locationNote: data.locationNote ? String(data.locationNote) : undefined,
          ctaLabel: String(data.ctaLabel || 'Voir l’offre'),
          targetUrl: String(data.targetUrl || ''),
          advertiserName: String(data.advertiserName || 'Partenaire PulseClub'),
          advertiserType,
          advertiserContact: String(data.advertiserContact || ''),
          placement,
          displayMode:
            data.displayMode === 'interstitial' || data.displayMode === 'fullscreen_timed'
              ? data.displayMode
              : 'banner_top',
          displayDurationSec:
            typeof data.displayDurationSec === 'number' && Number.isFinite(data.displayDurationSec)
              ? Math.max(3, Math.min(30, Math.round(data.displayDurationSec)))
              : undefined,
          targetAudience: targetAudience.length > 0 ? targetAudience : ['all'],
          clubId: data.clubId ? String(data.clubId) : undefined,
          imageUrl: data.imageUrl ? String(data.imageUrl) : undefined,
          durationDays,
          price: Number(data.price || 0),
          paymentMethod: data.paymentMethod === 'carte_prepayee' ? 'carte_prepayee' : 'cash',
          status: 'active',
          impressions: Number(data.impressions || 0),
          clicks: Number(data.clicks || 0),
          createdAt:
            typeof createdAtRaw?.toDate === 'function'
              ? createdAtRaw.toDate().toISOString()
              : new Date().toISOString(),
          updatedAt:
            typeof updatedAtRaw?.toDate === 'function'
              ? updatedAtRaw.toDate().toISOString()
              : undefined,
          startsAt: String(data.startsAt || new Date().toISOString().slice(0, 10)),
          endsAt: String(data.endsAt || new Date().toISOString().slice(0, 10)),
        };
      });
      onUpdate(items);
    },
    (error) => {
      if (onError) onError(error);
    }
  );
}

export async function updateAdStatusInCloud(
  adId: string,
  status: AdStatus,
  rejectionReason?: string
): Promise<void> {
  const safeId = sanitizeId(adId);
  try {
    await updateDoc(doc(firestoreDb, 'ads', safeId), {
      status,
      ...(status === 'refusee' && rejectionReason ? { rejectionReason: clampString(rejectionReason, 300) } : {}),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `ads/${safeId}`);
  }
}

export async function deleteAdFromCloud(adId: string): Promise<void> {
  const safeId = sanitizeId(adId);
  try {
    await deleteDoc(doc(firestoreDb, 'ads', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `ads/${safeId}`);
  }
}

/* ============================================================================
 * LIVE SOCIAL LOOPS — Silence Social (/social_beacons) & Karma (/karma_gifts)
 * ========================================================================== */

export interface CloudSocialBeacon {
  id: string;
  creatorUid: string;
  memberName: string;
  clubId: string;
  zone: string;
  mode: 'zen_focus' | 'need_spotter' | 'open_duo' | 'mentor_ready';
  durationMin: 30 | 60 | 90;
  pings: number;
  createdAt: string;
}

export interface CloudKarmaGift {
  id: string;
  fromUid: string;
  fromName: string;
  toMemberId: string;
  toName: string;
  clubId: string;
  reason: 'Prêt matériel' | 'Encouragement' | 'Fair-Play exemplaire' | 'Rangement salle';
  note: string;
  createdAt: string;
}

export interface CloudMoonshotIdea {
  id: string;
  creatorUid: string;
  title: string;
  tagline: string;
  category: 'Physique' | 'Social' | 'Énergie' | 'Santé' | 'IA & Capteurs';
  horizon: '6 mois' | '12 mois' | 'Vision 2030';
  worldFirstReason: string;
  votes: number;
  createdAt: string;
}

export type CloudFrictionZone =
  | 'Tourniquet'
  | 'Vestiaires'
  | 'Douches'
  | 'Rack Haltères'
  | 'Ventilation'
  | 'Courts Padel'
  | 'Fontaine eau'
  | 'Parking';

export interface CloudFrictionPin {
  id: string;
  creatorUid: string;
  clubId: string;
  zone: CloudFrictionZone;
  note: string;
  status: 'signale' | 'en_cours' | 'corrige';
  upvotes: number;
  createdAt: string;
}

function toIsoSafe(value: unknown): string {
  if (typeof value === 'string') return value;
  if (value && typeof (value as { toDate?: () => Date }).toDate === 'function') {
    return (value as { toDate: () => Date }).toDate().toISOString();
  }
  return new Date().toISOString();
}

export function subscribePublicSocialBeacons(
  onData: (beacons: CloudSocialBeacon[]) => void,
  maxCount = 40
): () => void {
  const q = query(
    collection(firestoreDb, 'social_beacons'),
    where('isPublic', '==', true),
    limit(Math.min(Math.max(1, maxCount), 60))
  );
  return onSnapshot(
    q,
    (snap) => {
      const items: CloudSocialBeacon[] = snap.docs
        .map((d) => {
          const data = d.data();
          const rawDur = Number(data.durationMin);
          const durationMin: 30 | 60 | 90 =
            rawDur === 30 || rawDur === 90 ? rawDur : 60;
          const mode: CloudSocialBeacon['mode'] =
            data.mode === 'zen_focus' ||
            data.mode === 'need_spotter' ||
            data.mode === 'open_duo' ||
            data.mode === 'mentor_ready'
              ? data.mode
              : 'open_duo';
          return {
            id: d.id,
            creatorUid: String(data.creatorUid || ''),
            memberName: clampString(data.memberName || 'Membre', 80),
            clubId: String(data.clubId || ''),
            zone: clampString(data.zone || 'Salle principale', 80),
            mode,
            durationMin,
            pings: Math.max(0, Number(data.pings) || 0),
            createdAt: toIsoSafe(data.createdAt),
          };
        })
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      onData(items);
    },
    (error) => {
      console.warn('social_beacons listener paused:', error?.message || error);
      onData([]);
    }
  );
}

export async function publishSocialBeaconToCloud(
  user: User,
  payload: {
    memberName: string;
    clubId: string;
    zone: string;
    mode: 'zen_focus' | 'need_spotter' | 'open_duo' | 'mentor_ready';
    durationMin: 30 | 60 | 90;
  }
): Promise<string> {
  const safeId = `bc-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
  try {
    await setDoc(doc(firestoreDb, 'social_beacons', safeId), {
      creatorUid: user.uid,
      memberName: clampString(payload.memberName || user.displayName || 'Membre', 80),
      clubId: sanitizeId(payload.clubId),
      zone: clampString(payload.zone || 'Salle principale', 80),
      mode: payload.mode,
      durationMin: payload.durationMin,
      pings: 0,
      isPublic: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return safeId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `social_beacons/${safeId}`);
  }
}

export async function sendSilentPingToCloud(beaconId: string): Promise<void> {
  const safeId = sanitizeId(beaconId);
  try {
    await updateDoc(doc(firestoreDb, 'social_beacons', safeId), {
      pings: increment(1),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `social_beacons/${safeId}`);
  }
}

export function subscribePublicKarmaGifts(
  onData: (gifts: CloudKarmaGift[]) => void,
  maxCount = 40
): () => void {
  const q = query(
    collection(firestoreDb, 'karma_gifts'),
    where('isPublic', '==', true),
    limit(Math.min(Math.max(1, maxCount), 60))
  );
  return onSnapshot(
    q,
    (snap) => {
      const items: CloudKarmaGift[] = snap.docs
        .map((d) => {
          const data = d.data();
          const reason: CloudKarmaGift['reason'] =
            data.reason === 'Prêt matériel' ||
            data.reason === 'Encouragement' ||
            data.reason === 'Fair-Play exemplaire' ||
            data.reason === 'Rangement salle'
              ? data.reason
              : 'Encouragement';
          return {
            id: d.id,
            fromUid: String(data.fromUid || ''),
            fromName: clampString(data.fromName || 'Membre', 80),
            toMemberId: String(data.toMemberId || ''),
            toName: clampString(data.toName || 'Membre', 80),
            clubId: String(data.clubId || ''),
            reason,
            note: clampString(data.note || '', 240),
            createdAt: toIsoSafe(data.createdAt),
          };
        })
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      onData(items);
    },
    (error) => {
      console.warn('karma_gifts listener paused:', error?.message || error);
      onData([]);
    }
  );
}

export async function sendKarmaGiftToCloud(
  user: User,
  payload: {
    fromName: string;
    toMemberId: string;
    toName: string;
    clubId: string;
    reason: 'Prêt matériel' | 'Encouragement' | 'Fair-Play exemplaire' | 'Rangement salle';
    note: string;
  }
): Promise<string> {
  const safeId = `kg-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
  try {
    await setDoc(doc(firestoreDb, 'karma_gifts', safeId), {
      fromUid: user.uid,
      fromName: clampString(payload.fromName || user.displayName || 'Membre', 80),
      toMemberId: sanitizeId(payload.toMemberId),
      toName: clampString(payload.toName || 'Membre', 80),
      clubId: sanitizeId(payload.clubId),
      reason: payload.reason,
      note: clampString(payload.note || '', 240),
      isPublic: true,
      createdAt: serverTimestamp(),
    });
    return safeId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `karma_gifts/${safeId}`);
  }
}

export function subscribePublicMoonshots(
  onData: (ideas: CloudMoonshotIdea[]) => void,
  maxCount = 40
): () => void {
  const q = query(
    collection(firestoreDb, 'moonshot_votes'),
    where('isPublic', '==', true),
    limit(Math.min(Math.max(1, maxCount), 60))
  );
  return onSnapshot(
    q,
    (snap) => {
      const items: CloudMoonshotIdea[] = snap.docs
        .map((d) => {
          const data = d.data();
          const category: CloudMoonshotIdea['category'] =
            data.category === 'Physique' ||
            data.category === 'Social' ||
            data.category === 'Énergie' ||
            data.category === 'Santé' ||
            data.category === 'IA & Capteurs'
              ? data.category
              : 'Social';
          const horizon: CloudMoonshotIdea['horizon'] =
            data.horizon === '6 mois' ||
            data.horizon === '12 mois' ||
            data.horizon === 'Vision 2030'
              ? data.horizon
              : '12 mois';
          return {
            id: d.id,
            creatorUid: String(data.creatorUid || ''),
            title: clampString(data.title || 'Idée Moonshot', 120),
            tagline: clampString(data.tagline || '', 240),
            category,
            horizon,
            worldFirstReason: clampString(data.worldFirstReason || '', 300),
            votes: Math.max(0, Number(data.votes) || 0),
            createdAt: toIsoSafe(data.createdAt),
          };
        })
        .sort((a, b) => b.votes - a.votes || b.createdAt.localeCompare(a.createdAt));
      onData(items);
    },
    (error) => {
      console.warn('moonshot_votes listener paused:', error?.message || error);
      onData([]);
    }
  );
}

export async function createMoonshotInCloud(
  user: User,
  payload: {
    title: string;
    tagline: string;
    category: CloudMoonshotIdea['category'];
    horizon: CloudMoonshotIdea['horizon'];
    worldFirstReason: string;
  }
): Promise<string> {
  const safeId = `moon-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
  try {
    await setDoc(doc(firestoreDb, 'moonshot_votes', safeId), {
      creatorUid: user.uid,
      title: clampString(payload.title || 'Nouvelle idée', 120),
      tagline: clampString(payload.tagline || 'Proposition membre', 240),
      category: payload.category,
      horizon: payload.horizon,
      worldFirstReason: clampString(payload.worldFirstReason || '', 300),
      votes: 1,
      isPublic: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return safeId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `moonshot_votes/${safeId}`);
  }
}

export async function voteMoonshotInCloud(ideaId: string): Promise<void> {
  const safeId = sanitizeId(ideaId);
  try {
    await updateDoc(doc(firestoreDb, 'moonshot_votes', safeId), {
      votes: increment(1),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `moonshot_votes/${safeId}`);
  }
}

export function subscribePublicFrictions(
  onData: (pins: CloudFrictionPin[]) => void,
  maxCount = 40
): () => void {
  const q = query(
    collection(firestoreDb, 'friction_pins'),
    where('isPublic', '==', true),
    limit(Math.min(Math.max(1, maxCount), 60))
  );
  return onSnapshot(
    q,
    (snap) => {
      const validZones: CloudFrictionZone[] = [
        'Tourniquet',
        'Vestiaires',
        'Douches',
        'Rack Haltères',
        'Ventilation',
        'Courts Padel',
        'Fontaine eau',
        'Parking',
      ];
      const items: CloudFrictionPin[] = snap.docs
        .map((d) => {
          const data = d.data();
          const zone: CloudFrictionZone = validZones.includes(data.zone as CloudFrictionZone)
            ? (data.zone as CloudFrictionZone)
            : 'Vestiaires';
          const status: CloudFrictionPin['status'] =
            data.status === 'en_cours' || data.status === 'corrige' ? data.status : 'signale';
          return {
            id: d.id,
            creatorUid: String(data.creatorUid || ''),
            clubId: String(data.clubId || ''),
            zone,
            note: clampString(data.note || '', 240),
            status,
            upvotes: Math.max(0, Number(data.upvotes) || 0),
            createdAt: toIsoSafe(data.createdAt),
          };
        })
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      onData(items);
    },
    (error) => {
      console.warn('friction_pins listener paused:', error?.message || error);
      onData([]);
    }
  );
}

export async function createFrictionInCloud(
  user: User,
  payload: {
    clubId: string;
    zone: CloudFrictionZone;
    note: string;
  }
): Promise<string> {
  const safeId = `fr-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
  try {
    await setDoc(doc(firestoreDb, 'friction_pins', safeId), {
      creatorUid: user.uid,
      clubId: sanitizeId(payload.clubId),
      zone: payload.zone,
      note: clampString(payload.note || 'Point d’attention signalé', 240),
      status: 'signale',
      upvotes: 1,
      isPublic: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return safeId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `friction_pins/${safeId}`);
  }
}

export async function upvoteFrictionInCloud(pinId: string): Promise<void> {
  const safeId = sanitizeId(pinId);
  try {
    await updateDoc(doc(firestoreDb, 'friction_pins', safeId), {
      upvotes: increment(1),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `friction_pins/${safeId}`);
  }
}

export async function updateFrictionStatusInCloud(
  pinId: string,
  status: CloudFrictionPin['status']
): Promise<void> {
  const safeId = sanitizeId(pinId);
  try {
    await updateDoc(doc(firestoreDb, 'friction_pins', safeId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `friction_pins/${safeId}`);
  }
}

export interface CloudClubVote {
  id: string;
  kind: 'jukebox' | 'season';
  optionId: string;
  votes: number;
}

const VALID_CLUB_VOTE_OPTIONS = new Set([
  'jb-sunset',
  'jb-electro',
  'jb-calm',
  'jb-rai-funk',
  'st-oranger',
  'st-marine',
  'st-olivier',
]);

export function subscribeClubVotes(
  onData: (map: Record<string, number>) => void
): () => void {
  const q = query(
    collection(firestoreDb, 'club_votes'),
    where('isPublic', '==', true),
    limit(20)
  );
  return onSnapshot(
    q,
    (snap) => {
      const next: Record<string, number> = {};
      for (const d of snap.docs) {
        const data = d.data();
        const opt = String(data.optionId || d.id);
        if (VALID_CLUB_VOTE_OPTIONS.has(opt)) {
          next[opt] = Math.max(0, Number(data.votes) || 0);
        }
      }
      onData(next);
    },
    (error) => {
      console.warn('club_votes listener paused:', error?.message || error);
      onData({});
    }
  );
}

export async function castClubVoteInCloud(
  kind: 'jukebox' | 'season',
  optionId: string
): Promise<void> {
  if (!VALID_CLUB_VOTE_OPTIONS.has(optionId)) return;
  const ref = doc(firestoreDb, 'club_votes', optionId);
  try {
    await updateDoc(ref, {
      votes: increment(1),
      updatedAt: serverTimestamp(),
    });
  } catch {
    try {
      await setDoc(ref, {
        kind,
        optionId,
        votes: 1,
        isPublic: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `club_votes/${optionId}`);
    }
  }
}

export interface CloudTrustLoanItem {
  id: string;
  creatorUid: string;
  clubId: string;
  itemName: string;
  category: 'Raquette / Balles' | 'Force / Grip' | 'Récupération' | 'Accessoire';
  ownerName: string;
  lockerCode: string;
  status: 'disponible' | 'emprunte' | 'rendu';
  borrowerName?: string;
  createdAt: string;
}

export function subscribePublicTrustItems(
  onData: (items: CloudTrustLoanItem[]) => void,
  maxCount = 40
): () => void {
  const q = query(
    collection(firestoreDb, 'trust_items'),
    where('isPublic', '==', true),
    limit(Math.min(Math.max(1, maxCount), 60))
  );
  return onSnapshot(
    q,
    (snap) => {
      const items: CloudTrustLoanItem[] = snap.docs
        .map((d) => {
          const data = d.data();
          const category: CloudTrustLoanItem['category'] =
            data.category === 'Raquette / Balles' ||
            data.category === 'Force / Grip' ||
            data.category === 'Récupération' ||
            data.category === 'Accessoire'
              ? data.category
              : 'Accessoire';
          const status: CloudTrustLoanItem['status'] =
            data.status === 'emprunte' || data.status === 'rendu' ? data.status : 'disponible';
          return {
            id: d.id,
            creatorUid: String(data.creatorUid || ''),
            clubId: String(data.clubId || ''),
            itemName: clampString(data.itemName || 'Équipement', 80),
            category,
            ownerName: clampString(data.ownerName || 'Membre', 80),
            lockerCode: clampString(data.lockerCode || '0000', 20),
            status,
            borrowerName: data.borrowerName ? clampString(data.borrowerName, 80) : undefined,
            createdAt: toIsoSafe(data.createdAt),
          };
        })
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      onData(items);
    },
    (error) => {
      console.warn('trust_items listener paused:', error?.message || error);
      onData([]);
    }
  );
}

export async function createTrustItemInCloud(
  user: User,
  payload: {
    clubId: string;
    itemName: string;
    category: CloudTrustLoanItem['category'];
    ownerName: string;
    lockerCode: string;
  }
): Promise<string> {
  const safeId = `ti-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
  try {
    await setDoc(doc(firestoreDb, 'trust_items', safeId), {
      creatorUid: user.uid,
      clubId: sanitizeId(payload.clubId),
      itemName: clampString(payload.itemName || 'Équipement', 80),
      category: payload.category,
      ownerName: clampString(payload.ownerName || user.displayName || 'Membre', 80),
      lockerCode: clampString(payload.lockerCode || '1234', 20),
      status: 'disponible',
      borrowerName: '',
      isPublic: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return safeId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `trust_items/${safeId}`);
  }
}

export async function updateTrustItemStatusInCloud(
  itemId: string,
  patch: {
    status: 'emprunte' | 'rendu';
    borrowerName?: string;
    lockerCode?: string;
  }
): Promise<void> {
  const safeId = sanitizeId(itemId);
  const data: Record<string, unknown> = {
    status: patch.status,
    updatedAt: serverTimestamp(),
  };
  if (patch.borrowerName !== undefined) {
    data.borrowerName = clampString(patch.borrowerName, 80);
  }
  if (patch.lockerCode !== undefined) {
    data.lockerCode = clampString(patch.lockerCode, 20);
  }
  try {
    await updateDoc(doc(firestoreDb, 'trust_items', safeId), data);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `trust_items/${safeId}`);
  }
}

export interface CloudMinuteOffer {
  id: string;
  creatorUid: string;
  sellerMemberId: string;
  sellerName: string;
  clubId: string;
  discipline: Discipline;
  minutes: number;
  baseValueDzd: number;
  decayPct: number;
  expiresInHours: number;
  reason: 'Voyage' | 'Examens' | 'Récupération' | 'Imprévu';
  status: 'open' | 'claimed';
  claimedByName?: string;
  createdAt: string;
}

export function subscribePublicMinuteOffers(
  onData: (offers: CloudMinuteOffer[]) => void,
  maxCount = 40
): () => void {
  const q = query(
    collection(firestoreDb, 'minute_offers'),
    where('isPublic', '==', true),
    limit(Math.min(Math.max(1, maxCount), 60))
  );
  return onSnapshot(
    q,
    (snap) => {
      const items: CloudMinuteOffer[] = snap.docs
        .map((d) => {
          const data = d.data();
          const disc = clampString(data.discipline, 60, '') as Discipline;
          const reason: CloudMinuteOffer['reason'] =
            data.reason === 'Voyage' ||
            data.reason === 'Examens' ||
            data.reason === 'Récupération' ||
            data.reason === 'Imprévu'
              ? data.reason
              : 'Imprévu';
          return {
            id: d.id,
            creatorUid: String(data.creatorUid || ''),
            sellerMemberId: String(data.sellerMemberId || ''),
            sellerName: clampString(data.sellerName || 'Membre', 80),
            clubId: String(data.clubId || ''),
            discipline: disc,
            minutes: Math.min(300, Math.max(10, Number(data.minutes) || 60)),
            baseValueDzd: Math.min(50000, Math.max(0, Number(data.baseValueDzd) || 0)),
            decayPct: Math.min(65, Math.max(0, Number(data.decayPct) || 0)),
            expiresInHours: Math.min(72, Math.max(1, Number(data.expiresInHours) || 6)),
            reason,
            status: (data.status === 'claimed' ? 'claimed' : 'open') as CloudMinuteOffer['status'],
            claimedByName: data.claimedByName ? clampString(data.claimedByName, 80) : undefined,
            createdAt: toIsoSafe(data.createdAt),
          };
        })
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      onData(items);
    },
    (error) => {
      console.warn('minute_offers listener paused:', error?.message || error);
      onData([]);
    }
  );
}

export async function createMinuteOfferInCloud(
  user: User,
  payload: Omit<CloudMinuteOffer, 'id' | 'creatorUid' | 'status' | 'claimedByName' | 'createdAt'>
): Promise<string> {
  const safeId = `min-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
  try {
    await setDoc(doc(firestoreDb, 'minute_offers', safeId), {
      creatorUid: user.uid,
      sellerMemberId: sanitizeId(payload.sellerMemberId || user.uid),
      sellerName: clampString(payload.sellerName || user.displayName || 'Membre', 80),
      clubId: sanitizeId(payload.clubId),
      discipline: payload.discipline,
      minutes: Math.min(300, Math.max(10, Math.round(payload.minutes))),
      baseValueDzd: Math.min(50000, Math.max(0, Math.round(payload.baseValueDzd))),
      decayPct: Math.min(65, Math.max(0, Math.round(payload.decayPct))),
      expiresInHours: Math.min(72, Math.max(1, Math.round(payload.expiresInHours))),
      reason: payload.reason,
      status: 'open',
      claimedByName: '',
      isPublic: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return safeId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `minute_offers/${safeId}`);
  }
}

export async function claimMinuteOfferInCloud(
  offerId: string,
  claimedByName: string
): Promise<void> {
  const safeId = sanitizeId(offerId);
  try {
    await updateDoc(doc(firestoreDb, 'minute_offers', safeId), {
      status: 'claimed',
      claimedByName: clampString(claimedByName || 'Membre', 80),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `minute_offers/${safeId}`);
  }
}

export interface CloudSkillBarterListing {
  id: string;
  creatorUid: string;
  memberId: string;
  memberName: string;
  clubId: string;
  offerDiscipline: CloudMinuteOffer['discipline'];
  offerSkill: string;
  wantDiscipline: CloudMinuteOffer['discipline'];
  durationMinutes: number;
  status: 'active' | 'matched';
  createdAt: string;
}

export function subscribePublicSkillBarter(
  onData: (listings: CloudSkillBarterListing[]) => void,
  maxCount = 40
): () => void {
  const q = query(
    collection(firestoreDb, 'skill_barter'),
    where('isPublic', '==', true),
    limit(Math.min(Math.max(1, maxCount), 60))
  );
  return onSnapshot(
    q,
    (snap) => {
      const items: CloudSkillBarterListing[] = snap.docs
        .map((d) => {
          const data = d.data();
          const offerDisc = clampString(data.offerDiscipline, 60, '') as Discipline;
          const wantDisc = clampString(data.wantDiscipline, 60, '') as Discipline;
          return {
            id: d.id,
            creatorUid: String(data.creatorUid || ''),
            memberId: String(data.memberId || ''),
            memberName: clampString(data.memberName || 'Membre', 80),
            clubId: String(data.clubId || ''),
            offerDiscipline: offerDisc,
            offerSkill: clampString(data.offerSkill || 'Conseil technique', 120),
            wantDiscipline: wantDisc,
            durationMinutes: Math.min(180, Math.max(15, Number(data.durationMinutes) || 30)),
            status: (data.status === 'matched' ? 'matched' : 'active') as CloudSkillBarterListing['status'],
            createdAt: toIsoSafe(data.createdAt),
          };
        })
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      onData(items);
    },
    (error) => {
      console.warn('skill_barter listener paused:', error?.message || error);
      onData([]);
    }
  );
}

export async function createSkillBarterInCloud(
  user: User,
  payload: Omit<CloudSkillBarterListing, 'id' | 'creatorUid' | 'status' | 'createdAt'>
): Promise<string> {
  const safeId = `bar-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
  try {
    await setDoc(doc(firestoreDb, 'skill_barter', safeId), {
      creatorUid: user.uid,
      memberId: sanitizeId(payload.memberId || user.uid),
      memberName: clampString(payload.memberName || user.displayName || 'Membre', 80),
      clubId: sanitizeId(payload.clubId),
      offerDiscipline: payload.offerDiscipline,
      offerSkill: clampString(payload.offerSkill || 'Échange technique', 120),
      wantDiscipline: payload.wantDiscipline,
      durationMinutes: Math.min(180, Math.max(15, Math.round(payload.durationMinutes))),
      status: 'active',
      isPublic: true,
      createdAt: serverTimestamp(),
    });
    return safeId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `skill_barter/${safeId}`);
  }
}

export interface CloudMoodCheckIn {
  id: string;
  creatorUid: string;
  memberId: string;
  memberName: string;
  clubId: string;
  mood: 'fire' | 'calm' | 'tired' | 'curious' | 'team';
  energyLevel: number;
  timestamp: string;
}

export function subscribePublicMoodCheckIns(
  onData: (items: CloudMoodCheckIn[]) => void,
  maxCount = 40
): () => void {
  const q = query(
    collection(firestoreDb, 'mood_checkins'),
    where('isPublic', '==', true),
    limit(Math.min(Math.max(1, maxCount), 60))
  );
  return onSnapshot(
    q,
    (snap) => {
      const items: CloudMoodCheckIn[] = snap.docs
        .map((d) => {
          const data = d.data();
          const mood: CloudMoodCheckIn['mood'] =
            data.mood === 'fire' ||
            data.mood === 'calm' ||
            data.mood === 'tired' ||
            data.mood === 'curious' ||
            data.mood === 'team'
              ? data.mood
              : 'calm';
          return {
            id: d.id,
            creatorUid: String(data.creatorUid || ''),
            memberId: String(data.memberId || ''),
            memberName: clampString(data.memberName || 'Membre', 80),
            clubId: String(data.clubId || ''),
            mood,
            energyLevel: Math.min(10, Math.max(1, Number(data.energyLevel) || 6)),
            timestamp: toIsoSafe(data.createdAt),
          };
        })
        .sort((a, b) => b.timestamp.localeCompare(a.timestamp));
      onData(items);
    },
    (error) => {
      console.warn('mood_checkins listener paused:', error?.message || error);
      onData([]);
    }
  );
}

export async function logMoodCheckInToCloud(
  user: User,
  payload: {
    memberId: string;
    memberName: string;
    clubId: string;
    mood: CloudMoodCheckIn['mood'];
    energyLevel: number;
  }
): Promise<string> {
  const safeId = `mc-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
  try {
    await setDoc(doc(firestoreDb, 'mood_checkins', safeId), {
      creatorUid: user.uid,
      memberId: sanitizeId(payload.memberId || user.uid),
      memberName: clampString(payload.memberName || user.displayName || 'Membre', 80),
      clubId: sanitizeId(payload.clubId),
      mood: payload.mood,
      energyLevel: Math.min(10, Math.max(1, Math.round(payload.energyLevel))),
      isPublic: true,
      createdAt: serverTimestamp(),
    });
    return safeId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `mood_checkins/${safeId}`);
  }
}

export interface CloudUserLabState {
  payloadJson: string;
  savedKgWaste: number;
  graceTokensLeft: number;
  sensoryResetsDone: number;
  updatedAt: string;
}

export async function fetchUserLabState(uid: string): Promise<CloudUserLabState | null> {
  if (!uid) return null;
  try {
    const snap = await getDoc(doc(firestoreDb, 'users', sanitizeId(uid), 'private', 'lab_state'));
    if (!snap.exists()) return null;
    const data = snap.data();
    if (typeof data.payloadJson !== 'string' || !data.payloadJson.trim()) return null;
    return {
      payloadJson: data.payloadJson,
      savedKgWaste: Math.max(0, Math.min(10000, Number(data.savedKgWaste) || 0)),
      graceTokensLeft: Math.max(0, Math.min(30, Math.round(Number(data.graceTokensLeft) || 0))),
      sensoryResetsDone: Math.max(0, Math.min(100000, Math.round(Number(data.sensoryResetsDone) || 0))),
      updatedAt: toIsoSafe(data.updatedAt),
    };
  } catch (error) {
    console.warn('user lab_state read skipped:', error);
    return null;
  }
}

export async function saveUserLabStateToCloud(
  user: User,
  payload: {
    payloadJson: string;
    savedKgWaste: number;
    graceTokensLeft: number;
    sensoryResetsDone: number;
  }
): Promise<void> {
  const safeUid = sanitizeId(user.uid);
  const clampedPayload = payload.payloadJson.slice(0, 24000);
  if (clampedPayload.length < 2) return;
  try {
    await setDoc(doc(firestoreDb, 'users', safeUid, 'private', 'lab_state'), {
      uid: user.uid,
      payloadJson: clampedPayload,
      savedKgWaste: Math.max(0, Math.min(10000, Number(payload.savedKgWaste) || 0)),
      graceTokensLeft: Math.max(0, Math.min(30, Math.round(Number(payload.graceTokensLeft) || 0))),
      sensoryResetsDone: Math.max(0, Math.min(100000, Math.round(Number(payload.sensoryResetsDone) || 0))),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${safeUid}/private/lab_state`);
  }
}

export async function saveAuditLogToCloud(
  user: User,
  entry: AuditLogEntry
): Promise<void> {
  if (!user.emailVerified) return;
  const safeId = sanitizeId(entry.id);
  const path = `founder_audit_logs/${safeId}`;
  const payload: Record<string, unknown> = {
    id: safeId,
    timestamp: clampString(entry.timestamp, 40, new Date().toISOString()),
    category: entry.category,
    severity: entry.severity,
    action: clampString(entry.action, 120, 'Action'),
    summary: clampString(entry.summary, 500, 'Événement enregistré.'),
    actorUid: sanitizeId(user.uid),
    actorName: clampString(entry.actorName || user.displayName || user.email?.split('@')[0], 120, 'Utilisateur'),
    actorRole: entry.actorRole,
    createdAt: serverTimestamp(),
  };
  const verifiedEmail = user.email ? clampString(user.email, 200).toLowerCase() : '';
  if (verifiedEmail) payload.actorEmail = verifiedEmail;
  if (entry.reason?.trim()) payload.reason = clampString(entry.reason, 500);
  if (entry.targetType?.trim()) payload.targetType = clampString(entry.targetType, 60);
  if (entry.targetId?.trim()) payload.targetId = clampString(entry.targetId, 128);
  if (entry.targetLabel?.trim()) payload.targetLabel = clampString(entry.targetLabel, 160);
  if (entry.clubId?.trim()) payload.clubId = clampString(entry.clubId, 128);
  if (entry.clubName?.trim()) payload.clubName = clampString(entry.clubName, 120);
  if (entry.metadata && typeof entry.metadata === 'object' && Object.keys(entry.metadata).length > 0) {
    const cleanMeta: Record<string, string | number | boolean | null> = {};
    let count = 0;
    for (const [k, v] of Object.entries(entry.metadata)) {
      if (count >= 16) break;
      cleanMeta[k.slice(0, 48)] = typeof v === 'string' ? v.slice(0, 240) : v;
      count += 1;
    }
    payload.metadata = cleanMeta;
  }

  try {
    await setDoc(doc(firestoreDb, 'founder_audit_logs', safeId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export interface FounderAuditPageResult {
  items: AuditLogEntry[];
  cursor: QueryDocumentSnapshot<DocumentData> | null;
  hasMore: boolean;
}

export async function fetchFounderAuditLogsPage(
  cursor: QueryDocumentSnapshot<DocumentData> | null = null,
  pageSize = 50
): Promise<FounderAuditPageResult> {
  const safeSize = Math.max(10, Math.min(100, Math.round(pageSize)));
  try {
    const q = cursor
      ? query(
          collection(firestoreDb, 'founder_audit_logs'),
          orderBy('createdAt', 'desc'),
          startAfter(cursor),
          limit(safeSize)
        )
      : query(
          collection(firestoreDb, 'founder_audit_logs'),
          orderBy('createdAt', 'desc'),
          limit(safeSize)
        );
    const snap = await getDocs(q);
    const items: AuditLogEntry[] = snap.docs.map((d) => {
      const data = d.data();
      const createdAtRaw = data.createdAt as { toDate?: () => Date } | undefined;
      const iso =
        typeof data.timestamp === 'string' && data.timestamp
          ? data.timestamp
          : typeof createdAtRaw?.toDate === 'function'
          ? createdAtRaw.toDate().toISOString()
          : new Date().toISOString();
      const severityRaw = data.severity;
      const severity: AuditLogSeverity =
        severityRaw === 'critical' || severityRaw === 'warning' ? severityRaw : 'info';
      const entry: AuditLogEntry = {
        id: d.id,
        timestamp: iso,
        category: (data.category as AuditLogCategory) || 'other',
        severity,
        action: String(data.action || 'Action'),
        summary: String(data.summary || ''),
        actorUid: typeof data.actorUid === 'string' ? data.actorUid : undefined,
        actorEmail: typeof data.actorEmail === 'string' ? data.actorEmail : undefined,
        actorName: String(data.actorName || 'Utilisateur'),
        actorRole: (data.actorRole as AppRole | 'system') || 'visiteur',
        source: 'cloud',
      };
      if (typeof data.reason === 'string' && data.reason) entry.reason = data.reason;
      if (typeof data.targetType === 'string' && data.targetType) entry.targetType = data.targetType;
      if (typeof data.targetId === 'string' && data.targetId) entry.targetId = data.targetId;
      if (typeof data.targetLabel === 'string' && data.targetLabel) entry.targetLabel = data.targetLabel;
      if (typeof data.clubId === 'string' && data.clubId) entry.clubId = data.clubId;
      if (typeof data.clubName === 'string' && data.clubName) entry.clubName = data.clubName;
      if (data.metadata && typeof data.metadata === 'object' && !Array.isArray(data.metadata)) {
        entry.metadata = data.metadata as AuditLogEntry['metadata'];
      }
      return entry;
    });
    return {
      items,
      cursor: snap.docs.length ? snap.docs[snap.docs.length - 1] : cursor,
      hasMore: snap.docs.length === safeSize,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'founder_audit_logs');
  }
}

export async function fetchPlatformCatalogAuditLogs(maxCount = 50): Promise<AuditLogEntry[]> {
  try {
    const q = query(
      collection(firestoreDb, 'platform_catalog_audit'),
      orderBy('createdAt', 'desc'),
      limit(Math.max(10, Math.min(100, Math.round(maxCount))))
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      const createdAtRaw = data.createdAt as { toDate?: () => Date } | undefined;
      const iso =
        typeof createdAtRaw?.toDate === 'function'
          ? createdAtRaw.toDate().toISOString()
          : new Date().toISOString();
      const act = String(data.action || 'update');
      const label = String(data.label || data.itemId || 'Élément');
      const categoryId = String(data.categoryId || 'referentiel');
      const actionMap: Record<string, string> = {
        create: 'Référentiel créé',
        update: 'Référentiel modifié',
        archive: 'Référentiel désactivé',
        restore: 'Référentiel restauré',
        seed_import: 'Import référentiel initial',
      };
      return {
        id: `cat-audit-${d.id}`,
        timestamp: iso,
        category: 'catalog',
        severity: act === 'archive' ? 'warning' : 'info',
        action: actionMap[act] || `Référentiel (${act})`,
        summary: `${label} dans la famille « ${categoryId} ».`,
        actorUid: typeof data.actorUid === 'string' ? data.actorUid : undefined,
        actorEmail: typeof data.actorEmail === 'string' ? data.actorEmail : undefined,
        actorName: typeof data.actorEmail === 'string' && data.actorEmail ? data.actorEmail : 'Founder',
        actorRole: 'admin',
        targetType: 'catalog_ref',
        targetId: typeof data.itemId === 'string' ? data.itemId : undefined,
        targetLabel: label,
        source: 'catalog_cloud',
        metadata: {
          categoryId,
          catalogAction: act,
        },
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'platform_catalog_audit');
  }
}

// ─── Club Role Requests (synced with forslog@gmail.com) ───────────────────────

function safeDossierDocUrlOrUndefined(url?: string): string | undefined {
  if (!url) return undefined;
  const trimmed = url.trim();
  if (!trimmed) return undefined;
  if (/^https?:\/\//i.test(trimmed) && trimmed.length <= 1000) {
    return trimmed;
  }
  // Bounded inline preview fallback (images, PDF, plain text/CSV) when Supabase Storage isn't configured
  if (
    /^data:image\/(jpeg|jpg|jfif|png|webp|gif|bmp|avif);base64,/i.test(trimmed) &&
    trimmed.length <= 260_000
  ) {
    return trimmed;
  }
  if (
    /^data:application\/pdf;base64,/i.test(trimmed) &&
    trimmed.length <= 380_000
  ) {
    return trimmed;
  }
  if (
    /^data:text\/(plain|csv);base64,/i.test(trimmed) &&
    trimmed.length <= 160_000
  ) {
    return trimmed;
  }
  return undefined;
}

function sanitizeVerificationDossier(
  dossier?: ClubVerificationDossier
): ClubVerificationDossier | undefined {
  if (!dossier) return undefined;
  const allowedKinds: ClubVerificationDocKind[] = [
    'registre_commerce',
    'agrement_sportif',
    'piece_identite',
    'justificatif_adresse',
  ];
  const docs: ClubVerificationDocument[] = (Array.isArray(dossier.documents) ? dossier.documents : [])
    .slice(0, 6)
    .map((d) => {
      const kind: ClubVerificationDocKind = allowedKinds.includes(d.kind)
        ? d.kind
        : 'agrement_sportif';
      const safeUrl = safeDossierDocUrlOrUndefined(d.url);
      const out: ClubVerificationDocument = {
        kind,
        label: clampString(d.label, 120, 'Justificatif'),
        fileName: clampString(d.fileName, 160, 'document'),
        fileSizeKb: Math.max(0, Math.min(20000, Math.round(Number(d.fileSizeKb || 0)))),
        mimeType: clampString(d.mimeType, 80, 'application/octet-stream'),
        uploadedAt: clampString(d.uploadedAt, 40, new Date().toISOString()),
      };
      if (safeUrl) out.url = safeUrl;
      if (d.storagePath) out.storagePath = clampString(d.storagePath, 240);
      return out;
    });

  const clean: ClubVerificationDossier = {
    documents: docs,
    isComplete: Boolean(dossier.isComplete),
    submittedAt: clampString(dossier.submittedAt, 40, new Date().toISOString()),
  };
  if (dossier.registrationNumber) {
    clean.registrationNumber = clampString(dossier.registrationNumber, 80);
  }
  if (dossier.taxId) {
    clean.taxId = clampString(dossier.taxId, 80);
  }
  if (dossier.managerFullName) {
    clean.managerFullName = clampString(dossier.managerFullName, 120);
  }
  if (dossier.address) {
    clean.address = clampString(dossier.address, 220);
  }
  if (dossier.phone) {
    clean.phone = clampString(dossier.phone, 40);
  }
  return clean;
}

export async function saveClubRoleRequestToCloud(
  user: User,
  req: ClubRoleRequest,
  options?: { isUpdate?: boolean }
): Promise<string> {
  if (!user.emailVerified) {
    throw new Error('Veuillez vérifier votre adresse e-mail avant d’envoyer une demande de club.');
  }
  const id = sanitizeId(req.id || `cr-${Date.now()}`);
  const clubName = clampString(req.clubName, 140, 'Nouveau Club');
  const applicantName = clampString(
    req.applicantName || user.displayName || user.email?.split('@')[0],
    120,
    'Demandeur'
  );
  const email = clampString(req.email || user.email || '', 200);
  const rawLogo = safeDossierDocUrlOrUndefined(req.logoUrl);
  const rawCover = safeDossierDocUrlOrUndefined(req.imageUrl);
  const rawDossier = sanitizeVerificationDossier(req.verificationDossier);

  // Guard Firestore's 1 MB hard document limit when inline data: previews are used (Supabase unconfigured).
  const MAX_TOTAL_INLINE_BYTES = 680_000;
  let remainingInlineBytes = MAX_TOTAL_INLINE_BYTES;
  const takeBudget = (url?: string): string | undefined => {
    if (!url) return undefined;
    if (/^https?:\/\//i.test(url)) return url;
    if (url.length <= remainingInlineBytes) {
      remainingInlineBytes -= url.length;
      return url;
    }
    return undefined;
  };

  // Prioritize verification dossier images (agrèment first) before logo/cover.
  let cleanDossier: ClubVerificationDossier | undefined;
  if (rawDossier) {
    const sortedDocs = [...rawDossier.documents].sort((a, b) =>
      a.kind === 'agrement_sportif' ? -1 : b.kind === 'agrement_sportif' ? 1 : 0
    );
    cleanDossier = {
      ...rawDossier,
      documents: sortedDocs.map((d) => {
        const safe = takeBudget(d.url);
        if (!safe) {
          const { url: _drop, ...rest } = d;
          return rest;
        }
        return { ...d, url: safe };
      }),
    };
  }
  const safeLogo = takeBudget(rawLogo);
  const safeCover = takeBudget(rawCover);

  const basePayload: Record<string, unknown> = {
    applicantName,
    email,
    clubName,
    status: 'en_attente',
    requestedAt: clampString(req.requestedAt, 40, new Date().toISOString()),
    updatedAt: serverTimestamp(),
  };
  if (req.phone) basePayload.phone = clampString(req.phone, 40);
  if (req.clubId) basePayload.clubId = sanitizeId(req.clubId);
  if (req.city) basePayload.city = clampString(req.city, 100);
  if (req.message) basePayload.message = clampString(req.message, 1000);
  if (safeLogo) basePayload.logoUrl = safeLogo;
  if (safeCover) basePayload.imageUrl = safeCover;
  if (cleanDossier) basePayload.verificationDossier = cleanDossier;

  const createPayload = {
    ...basePayload,
    userId: sanitizeId(user.uid),
  };

  // CRITICAL: Never call getDoc(ref) before setDoc on a non-existent doc — Firestore rules deny get when resource is null!
  if (options?.isUpdate) {
    const ref = doc(firestoreDb, 'club_role_requests', id);
    try {
      await updateDoc(ref, {
        ...basePayload,
        reviewedAt: deleteField(),
        reviewedBy: deleteField(),
        reviewedByEmail: deleteField(),
        moderationReason: deleteField(),
      });
      return id;
    } catch (err) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code?: unknown }).code)
          : '';
      const msg = err instanceof Error ? err.message.toLowerCase() : String(err).toLowerCase();
      const canFallbackToRevision =
        code === 'permission-denied' ||
        code === 'not-found' ||
        msg.includes('permission') ||
        msg.includes('no document to update');
      if (!canFallbackToRevision) {
        handleFirestoreError(err, OperationType.UPDATE, `club_role_requests/${id}`);
      }
      // Fallback: live rules allow create (not owner update), so write a fresh revision doc that Founder sees newest-first.
      const revId = sanitizeId(`cr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`);
      try {
        await setDoc(doc(firestoreDb, 'club_role_requests', revId), createPayload);
        return revId;
      } catch (createErr) {
        handleFirestoreError(createErr, OperationType.CREATE, `club_role_requests/${revId}`);
      }
    }
  }

  const ref = doc(firestoreDb, 'club_role_requests', id);
  try {
    await setDoc(ref, createPayload);
    return id;
  } catch (error) {
    // If that exact ID already existed under stricter live rules, create a fresh revision ID.
    const code =
      typeof error === 'object' && error !== null && 'code' in error
        ? String((error as { code?: unknown }).code)
        : '';
    if (code === 'permission-denied' || String(error).toLowerCase().includes('permission')) {
      const revId = sanitizeId(`cr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`);
      try {
        await setDoc(doc(firestoreDb, 'club_role_requests', revId), createPayload);
        return revId;
      } catch (retryErr) {
        handleFirestoreError(retryErr, OperationType.CREATE, `club_role_requests/${revId}`);
      }
    }
    handleFirestoreError(error, OperationType.CREATE, `club_role_requests/${id}`);
  }
}

export async function updateClubRoleRequestStatusInCloud(
  user: User,
  requestId: string,
  status: ModerationStatus,
  patch?: { clubId?: string; moderationReason?: string; reviewedAt?: string }
): Promise<void> {
  if (!user.emailVerified) {
    throw new Error('Compte administrateur non vérifié.');
  }
  const id = sanitizeId(requestId);
  const path = `club_role_requests/${id}`;
  const ref = doc(firestoreDb, 'club_role_requests', id);
  const payload: Record<string, unknown> = {
    status,
    reviewedAt: patch?.reviewedAt || new Date().toISOString(),
    reviewedBy: clampString(user.email || user.uid, 200),
    reviewedByEmail: clampString(user.email || '', 200),
    updatedAt: serverTimestamp(),
  };
  if (patch?.clubId) payload.clubId = sanitizeId(patch.clubId);
  if (patch?.moderationReason) {
    payload.moderationReason = clampString(patch.moderationReason, 400);
  }
  try {
    await updateDoc(ref, payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteClubRoleRequestFromCloud(requestId: string): Promise<void> {
  const id = sanitizeId(requestId);
  try {
    await deleteDoc(doc(firestoreDb, 'club_role_requests', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `club_role_requests/${id}`);
  }
}

export function subscribeClubRoleRequests(
  user: User | null,
  isAdmin: boolean,
  onUpdate: (reqs: ClubRoleRequest[]) => void,
  onError?: (err: unknown) => void,
  maxCount = 50
): () => void {
  if (!user) return () => {};
  const q = isAdmin
    ? query(collection(firestoreDb, 'club_role_requests'), limit(maxCount))
    : query(
        collection(firestoreDb, 'club_role_requests'),
        where('userId', '==', sanitizeId(user.uid)),
        limit(10)
      );

  const validStatuses: ModerationStatus[] = [
    'en_attente',
    'valide',
    'refusee',
    'pause',
    'suspendu',
    'revoque',
  ];

  return onSnapshot(
    q,
    (snap) => {
      const items: ClubRoleRequest[] = snap.docs.map((d) => {
        const data = d.data();
        const statusRaw = String(data.status || 'en_attente') as ModerationStatus;
        const status: ModerationStatus = validStatuses.includes(statusRaw)
          ? statusRaw
          : 'en_attente';
        const rawDossier = data.verificationDossier as ClubVerificationDossier | undefined;
        return {
          id: d.id,
          userId: data.userId ? String(data.userId) : undefined,
          applicantName: String(data.applicantName || data.displayName || 'Demandeur'),
          email: String(data.email || ''),
          phone: data.phone ? String(data.phone) : undefined,
          clubId: data.clubId ? String(data.clubId) : undefined,
          clubName: String(data.clubName || 'Nouveau Club'),
          city: data.city ? String(data.city) : undefined,
          message: data.message ? String(data.message) : undefined,
          logoUrl: data.logoUrl ? String(data.logoUrl) : undefined,
          imageUrl: data.imageUrl ? String(data.imageUrl) : undefined,
          verificationDossier: rawDossier && Array.isArray(rawDossier.documents)
            ? rawDossier
            : undefined,
          status,
          requestedAt:
            typeof data.requestedAt === 'string' && data.requestedAt
              ? data.requestedAt
              : new Date().toISOString(),
          reviewedAt: typeof data.reviewedAt === 'string' ? data.reviewedAt : undefined,
          reviewedBy:
            typeof data.reviewedBy === 'string'
              ? data.reviewedBy
              : typeof data.reviewedByEmail === 'string'
              ? data.reviewedByEmail
              : undefined,
          moderationReason:
            typeof data.moderationReason === 'string'
              ? data.moderationReason
              : typeof data.reason === 'string'
              ? data.reason
              : undefined,
        };
      });
      items.sort((a, b) => (b.requestedAt || '').localeCompare(a.requestedAt || ''));
      onUpdate(items);
    },
    (err) => {
      if (onError) onError(err);
    }
  );
}

// ─── Role Change Requests (Coach / Adhérent / Extra) ────────────────────────

function parseRoleChangeRequestDoc(d: QueryDocumentSnapshot<DocumentData>): RoleChangeRequest {
  const data = d.data();
  const validStatuses: ModerationStatus[] = [
    'en_attente',
    'valide',
    'refusee',
    'pause',
    'suspendu',
    'revoque',
  ];
  const statusRaw = String(data.status || 'en_attente') as ModerationStatus;
  const status: ModerationStatus = validStatuses.includes(statusRaw) ? statusRaw : 'en_attente';
  const validTargetTypes = ['admin', 'club', 'coach'] as const;
  const targetTypeRaw = String(data.targetType || 'admin');
  const targetType = (validTargetTypes as readonly string[]).includes(targetTypeRaw)
    ? (targetTypeRaw as 'admin' | 'club' | 'coach')
    : 'admin';
  const validRoles: AppRole[] = ['visiteur', 'client', 'coach', 'club', 'extra', 'admin'];
  const requestedRoleRaw = String(data.requestedRole || 'client') as AppRole;
  const requestedRole: AppRole = validRoles.includes(requestedRoleRaw) ? requestedRoleRaw : 'client';
  const currentRoleRaw = String(data.currentRole || 'visiteur') as AppRole;
  const currentRole: AppRole = validRoles.includes(currentRoleRaw) ? currentRoleRaw : 'visiteur';

  return {
    id: d.id,
    userId: data.userId ? String(data.userId) : undefined,
    applicantName: String(data.applicantName || 'Demandeur'),
    email: String(data.email || ''),
    phone: data.phone ? String(data.phone) : undefined,
    currentRole,
    requestedRole,
    targetType,
    targetId: data.targetId ? String(data.targetId) : undefined,
    targetName: data.targetName ? String(data.targetName) : undefined,
    clubId: data.clubId ? String(data.clubId) : undefined,
    clubName: data.clubName ? String(data.clubName) : undefined,
    discipline: data.discipline ? String(data.discipline) : undefined,
    message: data.message ? String(data.message) : undefined,
    status,
    requestedAt:
      typeof data.requestedAt === 'string' && data.requestedAt
        ? data.requestedAt
        : new Date().toISOString(),
    reviewedAt: typeof data.reviewedAt === 'string' ? data.reviewedAt : undefined,
    reviewedBy:
      typeof data.reviewedBy === 'string'
        ? data.reviewedBy
        : typeof data.reviewedByEmail === 'string'
        ? data.reviewedByEmail
        : undefined,
    moderationReason: typeof data.moderationReason === 'string' ? data.moderationReason : undefined,
  };
}

export async function saveRoleRequestToCloud(
  user: User,
  req: RoleChangeRequest,
  options?: { isUpdate?: boolean }
): Promise<string> {
  if (!user.emailVerified) {
    throw new Error('Veuillez vérifier votre adresse e-mail avant de transmettre votre demande.');
  }
  const id = sanitizeId(req.id);
  const applicantName = clampString(req.applicantName || user.displayName || 'Demandeur', 120, 'Demandeur');
  const email = clampString(req.email || user.email || '', 200);
  const allowedRole =
    req.requestedRole === 'coach' || req.requestedRole === 'client' || req.requestedRole === 'extra'
      ? req.requestedRole
      : 'client';
  const resolvedClubId = req.clubId || (req.targetType === 'club' ? req.targetId : undefined);
  const resolvedClubName = req.clubName || (req.targetType === 'club' ? req.targetName : undefined);

  const basePayload: Record<string, unknown> = {
    applicantName,
    email,
    currentRole: req.currentRole || 'visiteur',
    requestedRole: allowedRole,
    targetType: req.targetType || 'admin',
    status: 'en_attente',
    requestedAt: clampString(req.requestedAt, 40, new Date().toISOString()),
    updatedAt: serverTimestamp(),
  };
  if (req.phone) basePayload.phone = clampString(req.phone, 40);
  if (req.targetId) basePayload.targetId = sanitizeId(req.targetId);
  if (req.targetName) basePayload.targetName = clampString(req.targetName, 160);
  if (resolvedClubId) basePayload.clubId = sanitizeId(resolvedClubId);
  if (resolvedClubName) basePayload.clubName = clampString(resolvedClubName, 160);
  if (req.discipline) basePayload.discipline = clampString(req.discipline, 80);
  if (req.message) basePayload.message = clampString(req.message, 1000);

  const createPayload = {
    ...basePayload,
    userId: sanitizeId(user.uid),
  };

  if (options?.isUpdate) {
    const ref = doc(firestoreDb, 'role_requests', id);
    try {
      await updateDoc(ref, {
        ...basePayload,
        reviewedAt: deleteField(),
        reviewedBy: deleteField(),
        reviewedByEmail: deleteField(),
        moderationReason: deleteField(),
      });
      return id;
    } catch (err) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code?: unknown }).code)
          : '';
      const msg = err instanceof Error ? err.message.toLowerCase() : String(err).toLowerCase();
      const canFallbackToRevision =
        code === 'permission-denied' ||
        code === 'not-found' ||
        msg.includes('permission') ||
        msg.includes('no document to update');
      if (!canFallbackToRevision) {
        handleFirestoreError(err, OperationType.UPDATE, `role_requests/${id}`);
      }
      const revId = sanitizeId(`rr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`);
      try {
        await setDoc(doc(firestoreDb, 'role_requests', revId), createPayload);
        return revId;
      } catch (createErr) {
        handleFirestoreError(createErr, OperationType.CREATE, `role_requests/${revId}`);
      }
    }
  }

  const ref = doc(firestoreDb, 'role_requests', id);
  try {
    await setDoc(ref, createPayload);
    return id;
  } catch (error) {
    const code =
      typeof error === 'object' && error !== null && 'code' in error
        ? String((error as { code?: unknown }).code)
        : '';
    if (code === 'permission-denied' || String(error).toLowerCase().includes('permission')) {
      const revId = sanitizeId(`rr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`);
      try {
        await setDoc(doc(firestoreDb, 'role_requests', revId), createPayload);
        return revId;
      } catch (retryErr) {
        handleFirestoreError(retryErr, OperationType.CREATE, `role_requests/${revId}`);
      }
    }
    handleFirestoreError(error, OperationType.CREATE, `role_requests/${id}`);
  }
}

export async function updateRoleRequestStatusInCloud(
  user: User,
  requestId: string,
  status: ModerationStatus,
  patch?: { moderationReason?: string; reviewedAt?: string }
): Promise<void> {
  if (!user.emailVerified) {
    throw new Error('Compte non vérifié.');
  }
  const id = sanitizeId(requestId);
  const path = `role_requests/${id}`;
  const payload: Record<string, unknown> = {
    status,
    reviewedAt: patch?.reviewedAt || new Date().toISOString(),
    reviewedBy: clampString(user.email || user.uid, 200),
    reviewedByEmail: clampString(user.email || '', 200),
    updatedAt: serverTimestamp(),
  };
  if (patch?.moderationReason) {
    payload.moderationReason = clampString(patch.moderationReason, 400);
  }
  try {
    await updateDoc(doc(firestoreDb, 'role_requests', id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteRoleRequestFromCloud(requestId: string): Promise<void> {
  const id = sanitizeId(requestId);
  try {
    await deleteDoc(doc(firestoreDb, 'role_requests', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `role_requests/${id}`);
  }
}

export function subscribeRoleRequests(
  user: User | null,
  isAdmin: boolean,
  ownedClubIds: string[],
  onUpdate: (reqs: RoleChangeRequest[]) => void,
  onError?: (err: unknown) => void,
  maxCount = 50
): () => void {
  if (!user) return () => {};

  if (isAdmin) {
    const q = query(collection(firestoreDb, 'role_requests'), limit(maxCount));
    return onSnapshot(
      q,
      (snap) => {
        const items = snap.docs
          .map(parseRoleChangeRequestDoc)
          .sort((a, b) => (b.requestedAt || '').localeCompare(a.requestedAt || ''));
        onUpdate(items);
      },
      (err) => {
        if (onError) onError(err);
      }
    );
  }

  // Merge listener for applicant's own requests + each club owned by this verified user
  const buckets = new Map<string, RoleChangeRequest[]>();
  const emitMerged = () => {
    const byId = new Map<string, RoleChangeRequest>();
    buckets.forEach((list) => {
      list.forEach((item) => byId.set(item.id, item));
    });
    const merged = Array.from(byId.values()).sort((a, b) =>
      (b.requestedAt || '').localeCompare(a.requestedAt || '')
    );
    onUpdate(merged);
  };

  const unsubs: Array<() => void> = [];
  const selfQ = query(
    collection(firestoreDb, 'role_requests'),
    where('userId', '==', sanitizeId(user.uid)),
    limit(20)
  );
  unsubs.push(
    onSnapshot(
      selfQ,
      (snap) => {
        buckets.set('__self__', snap.docs.map(parseRoleChangeRequestDoc));
        emitMerged();
      },
      (err) => {
        if (onError) onError(err);
      }
    )
  );

  if (user.emailVerified) {
    const uniqueClubIds = Array.from(new Set(ownedClubIds.filter(Boolean).map(sanitizeId))).slice(0, 10);
    uniqueClubIds.forEach((cid) => {
      const clubQ = query(
        collection(firestoreDb, 'role_requests'),
        where('clubId', '==', cid),
        limit(30)
      );
      unsubs.push(
        onSnapshot(
          clubQ,
          (snap) => {
            buckets.set(`club:${cid}`, snap.docs.map(parseRoleChangeRequestDoc));
            emitMerged();
          },
          (err) => {
            if (onError) onError(err);
          }
        )
      );
    });
  }

  return () => {
    unsubs.forEach((fn) => fn());
  };
}

// ─── Membership & Coaching Requests (Adhérent ↔ Club / Coach) ───────────────

function parseMembershipRequestDoc(
  d: QueryDocumentSnapshot<DocumentData>
): MembershipCoachingRequest {
  const data = d.data();
  const validKinds: MembershipCoachingRequestKind[] = [
    'club_slot',
    'direct_coach',
    'club_assigned_coach',
  ];
  const kindRaw = String(data.requestKind || 'club_slot') as MembershipCoachingRequestKind;
  const requestKind: MembershipCoachingRequestKind = validKinds.includes(kindRaw)
    ? kindRaw
    : 'club_slot';

  const validStatuses: MembershipCoachingRequestStatus[] = [
    'en_attente',
    'en_attente_coach',
    'valide',
    'refusee',
  ];
  const statusRaw = String(data.status || 'en_attente') as MembershipCoachingRequestStatus;
  const status: MembershipCoachingRequestStatus = validStatuses.includes(statusRaw)
    ? statusRaw
    : 'en_attente';

  return {
    id: d.id,
    userId: data.userId ? String(data.userId) : undefined,
    memberId: data.memberId ? String(data.memberId) : undefined,
    applicantName: String(data.applicantName || 'Adhérent'),
    email: String(data.email || ''),
    phone: data.phone ? String(data.phone) : undefined,
    requestKind,
    clubId: data.clubId ? String(data.clubId) : undefined,
    clubName: data.clubName ? String(data.clubName) : undefined,
    targetEventId: data.targetEventId ? String(data.targetEventId) : undefined,
    targetEventTitle: data.targetEventTitle ? String(data.targetEventTitle) : undefined,
    discipline: data.discipline ? String(data.discipline) : undefined,
    requestedCoachId: data.requestedCoachId ? String(data.requestedCoachId) : undefined,
    requestedCoachName: data.requestedCoachName ? String(data.requestedCoachName) : undefined,
    assignedCoachId: data.assignedCoachId ? String(data.assignedCoachId) : undefined,
    assignedCoachName: data.assignedCoachName ? String(data.assignedCoachName) : undefined,
    requireCoachConfirmation:
      typeof data.requireCoachConfirmation === 'boolean'
        ? data.requireCoachConfirmation
        : undefined,
    goalNote: data.goalNote ? String(data.goalNote) : undefined,
    availabilityNote: data.availabilityNote ? String(data.availabilityNote) : undefined,
    status,
    rejectionReason: data.rejectionReason ? String(data.rejectionReason) : undefined,
    createdAt:
      typeof data.createdAt === 'string' && data.createdAt
        ? data.createdAt
        : new Date().toISOString(),
    reviewedAt: typeof data.reviewedAt === 'string' ? data.reviewedAt : undefined,
    reviewedBy: typeof data.reviewedBy === 'string' ? data.reviewedBy : undefined,
    coachReviewedAt: typeof data.coachReviewedAt === 'string' ? data.coachReviewedAt : undefined,
    coachReviewedBy: typeof data.coachReviewedBy === 'string' ? data.coachReviewedBy : undefined,
  };
}

export async function saveMembershipRequestToCloud(
  user: User,
  req: MembershipCoachingRequest
): Promise<string> {
  if (!user.emailVerified) {
    throw new Error('Veuillez vérifier votre adresse e-mail avant de transmettre votre demande.');
  }
  const id = sanitizeId(req.id);
  const payload: Record<string, unknown> = {
    userId: sanitizeId(user.uid),
    applicantName: clampString(req.applicantName || user.displayName || 'Adhérent', 120, 'Adhérent'),
    email: clampString(req.email || user.email || '', 200),
    requestKind: req.requestKind,
    status: 'en_attente',
    createdAt: clampString(req.createdAt, 40, new Date().toISOString()),
    updatedAt: serverTimestamp(),
  };
  if (req.memberId) payload.memberId = sanitizeId(req.memberId);
  if (req.phone) payload.phone = clampString(req.phone, 40);
  if (req.clubId) payload.clubId = sanitizeId(req.clubId);
  if (req.clubName) payload.clubName = clampString(req.clubName, 160);
  if (req.targetEventId) payload.targetEventId = sanitizeId(req.targetEventId);
  if (req.targetEventTitle) payload.targetEventTitle = clampString(req.targetEventTitle, 160);
  if (req.discipline) payload.discipline = clampString(req.discipline, 80);
  if (req.requestedCoachId) payload.requestedCoachId = sanitizeId(req.requestedCoachId);
  if (req.requestedCoachName) payload.requestedCoachName = clampString(req.requestedCoachName, 120);
  if (req.goalNote) payload.goalNote = clampString(req.goalNote, 600);
  if (req.availabilityNote) payload.availabilityNote = clampString(req.availabilityNote, 400);

  try {
    await setDoc(doc(firestoreDb, 'membership_requests', id), payload);
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `membership_requests/${id}`);
  }
}

export async function updateMembershipRequestStatusInCloud(
  user: User,
  requestId: string,
  patch: {
    status: MembershipCoachingRequestStatus;
    assignedCoachId?: string;
    assignedCoachName?: string;
    requireCoachConfirmation?: boolean;
    rejectionReason?: string;
    reviewedAt?: string;
    reviewedBy?: string;
    coachReviewedAt?: string;
    coachReviewedBy?: string;
  }
): Promise<void> {
  if (!user.emailVerified) {
    throw new Error('Compte non vérifié.');
  }
  const id = sanitizeId(requestId);
  const path = `membership_requests/${id}`;
  const payload: Record<string, unknown> = {
    status: patch.status,
    updatedAt: serverTimestamp(),
  };
  if (patch.assignedCoachId) payload.assignedCoachId = sanitizeId(patch.assignedCoachId);
  if (patch.assignedCoachName) payload.assignedCoachName = clampString(patch.assignedCoachName, 120);
  if (typeof patch.requireCoachConfirmation === 'boolean') {
    payload.requireCoachConfirmation = patch.requireCoachConfirmation;
  }
  if (patch.rejectionReason) payload.rejectionReason = clampString(patch.rejectionReason, 400);
  if (patch.reviewedAt) payload.reviewedAt = clampString(patch.reviewedAt, 40);
  if (patch.reviewedBy) payload.reviewedBy = clampString(patch.reviewedBy, 120);
  if (patch.coachReviewedAt) payload.coachReviewedAt = clampString(patch.coachReviewedAt, 40);
  if (patch.coachReviewedBy) payload.coachReviewedBy = clampString(patch.coachReviewedBy, 120);
  try {
    await updateDoc(doc(firestoreDb, 'membership_requests', id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export function subscribeMembershipRequests(
  user: User | null,
  isAdmin: boolean,
  ownedClubIds: string[],
  onUpdate: (reqs: MembershipCoachingRequest[]) => void,
  onError?: (err: unknown) => void,
  maxCount = 50
): () => void {
  if (!user) return () => {};

  if (isAdmin) {
    const q = query(collection(firestoreDb, 'membership_requests'), limit(maxCount));
    return onSnapshot(
      q,
      (snap) => {
        const items = snap.docs
          .map(parseMembershipRequestDoc)
          .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
        onUpdate(items);
      },
      (err) => {
        if (onError) onError(err);
      }
    );
  }

  const buckets = new Map<string, MembershipCoachingRequest[]>();
  const emitMerged = () => {
    const byId = new Map<string, MembershipCoachingRequest>();
    buckets.forEach((list) => {
      list.forEach((item) => byId.set(item.id, item));
    });
    const merged = Array.from(byId.values()).sort((a, b) =>
      (b.createdAt || '').localeCompare(a.createdAt || '')
    );
    onUpdate(merged);
  };

  const unsubs: Array<() => void> = [];
  const selfQ = query(
    collection(firestoreDb, 'membership_requests'),
    where('userId', '==', sanitizeId(user.uid)),
    limit(20)
  );
  unsubs.push(
    onSnapshot(
      selfQ,
      (snap) => {
        buckets.set('__self__', snap.docs.map(parseMembershipRequestDoc));
        emitMerged();
      },
      (err) => {
        if (onError) onError(err);
      }
    )
  );

  if (user.emailVerified) {
    const uniqueClubIds = Array.from(new Set(ownedClubIds.filter(Boolean).map(sanitizeId))).slice(0, 10);
    uniqueClubIds.forEach((cid) => {
      const clubQ = query(
        collection(firestoreDb, 'membership_requests'),
        where('clubId', '==', cid),
        limit(30)
      );
      unsubs.push(
        onSnapshot(
          clubQ,
          (snap) => {
            buckets.set(`club:${cid}`, snap.docs.map(parseMembershipRequestDoc));
            emitMerged();
          },
          (err) => {
            if (onError) onError(err);
          }
        )
      );
    });
  }

  return () => {
    unsubs.forEach((fn) => fn());
  };
}

export async function saveFeatureVisibilityToCloud(
  user: User,
  config: import('../types/pulseclub').FeatureVisibilityConfig
): Promise<void> {
  if (!user.emailVerified || !isPrimaryAdminEmail(user.email, BOOTSTRAPPED_ADMIN_EMAIL)) {
    throw new Error('Seul le Fondateur vérifié peut modifier la visibilité des onglets.');
  }
  const path = 'platform_config/feature_visibility';
  try {
    await setDoc(doc(firestoreDb, 'platform_config', 'feature_visibility'), {
      hiddenByRole: config.hiddenByRole || {},
      updatedAt: config.updatedAt || new Date().toISOString(),
      updatedBy: clampString(user.email || user.uid, 200),
      serverUpdatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export function subscribeFeatureVisibility(
  onUpdate: (config: import('../types/pulseclub').FeatureVisibilityConfig) => void,
  onError?: (err: unknown) => void
): () => void {
  const ref = doc(firestoreDb, 'platform_config', 'feature_visibility');
  return onSnapshot(
    ref,
    (snap) => {
      if (!snap.exists()) return;
      const data = snap.data();
      onUpdate({
        hiddenByRole:
          data.hiddenByRole && typeof data.hiddenByRole === 'object'
            ? (data.hiddenByRole as import('../types/pulseclub').FeatureVisibilityConfig['hiddenByRole'])
            : {},
        updatedAt: typeof data.updatedAt === 'string' ? data.updatedAt : undefined,
        updatedBy: typeof data.updatedBy === 'string' ? data.updatedBy : undefined,
      });
    },
    (err) => {
      if (onError) onError(err);
    }
  );
}
