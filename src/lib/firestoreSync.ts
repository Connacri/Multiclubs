import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import type {
  AdCampaign,
  AdStatus,
  AppRole,
  Club,
  EnrollmentApplication,
  FeedbackItem,
  InterestGroup,
} from '../types/pulseclub';
import {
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
  if (url.length > 500) return undefined;
  if (url.startsWith('https://') || url.startsWith('http://') || url.startsWith('/')) {
    return url;
  }
  // Never store base64 data: URLs in Firestore documents
  return undefined;
}

function clampString(val: string | undefined, max: number, fallback = ''): string {
  const s = (val ?? fallback).trim();
  return s.slice(0, max);
}

export function isBootstrappedAdmin(user: User | null): boolean {
  if (!user || !user.emailVerified) return false;
  return user.email === BOOTSTRAPPED_ADMIN_EMAIL;
}

export async function checkIsAdmin(user: User | null): Promise<boolean> {
  if (!user || !user.emailVerified) return false;
  if (user.email === BOOTSTRAPPED_ADMIN_EMAIL) return true;
  const path = `admins/${user.uid}`;
  try {
    const snap = await getDoc(doc(firestoreDb, 'admins', user.uid));
    return snap.exists();
  } catch {
    return false;
  }
}

export async function syncUserProfileOnLogin(
  user: User,
  preferredRole: AppRole
): Promise<void> {
  const uid = sanitizeId(user.uid);
  const userRef = doc(firestoreDb, 'users', uid);
  const privateRef = doc(firestoreDb, 'users', uid, 'private', 'info');

  try {
    const existingSnap = await getDoc(userRef);
    const photoURL = safeUrlOrUndefined(user.photoURL || undefined);
    if (!existingSnap.exists()) {
      const payload: Record<string, unknown> = {
        uid,
        displayName: clampString(user.displayName || user.email?.split('@')[0], 100, 'Membre'),
        preferredRole,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (photoURL) payload.photoURL = photoURL;
      await setDoc(userRef, payload);
    } else {
      const patch: Record<string, unknown> = {
        displayName: clampString(user.displayName || user.email?.split('@')[0], 100, 'Membre'),
        preferredRole,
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
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${uid}`);
  }
}

export async function fetchPublicClubs(maxCount = 50): Promise<Club[]> {
  const path = 'clubs';
  try {
    const q = query(collection(firestoreDb, path), where('isPublic', '==', true), limit(maxCount));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        name: String(data.name || ''),
        city: String(data.city || ''),
        address: String(data.address || ''),
        phone: String(data.phone || ''),
        capacity: Number(data.capacity || 100),
        disciplines: Array.isArray(data.disciplines) ? data.disciplines : ['Musculation'],
        openingHours: String(data.openingHours || '07h00 – 22h00'),
        imageUrl: '/assets/aistudio/34962716c0fb2c9575010a46cccfc621_b77cab00.jpg',
        managerName: String(data.managerName || 'Responsable'),
        worksOnHolidays: Boolean(data.worksOnHolidays),
        holidayHours: String(data.holidayHours || '09h00 – 14h00'),
        rating: Number(data.rating || 4.8),
        lat: typeof data.lat === 'number' ? data.lat : undefined,
        lng: typeof data.lng === 'number' ? data.lng : undefined,
        googlePlaceId: typeof data.googlePlaceId === 'string' ? data.googlePlaceId : undefined,
      } as Club;
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveClubToCloud(
  user: User,
  club: Club,
  isNew: boolean
): Promise<void> {
  const clubId = sanitizeId(club.id);
  const path = `clubs/${clubId}`;
  const payload: Record<string, unknown> = {
    ownerUid: sanitizeId(user.uid),
    name: clampString(club.name, 120, 'Club'),
    city: clampString(club.city, 100, 'Alger'),
    address: clampString(club.address, 240, 'Adresse principale'),
    phone: clampString(club.phone, 40, '+213 21 00 00 00'),
    capacity: Math.min(10000, Math.max(10, Math.round(club.capacity || 100))),
    disciplines: (club.disciplines?.length ? club.disciplines : ['Musculation'])
      .slice(0, 12)
      .map((d) => clampString(d, 60)),
    openingHours: clampString(club.openingHours, 100, '07h00 – 22h00'),
    managerName: clampString(club.managerName, 120, 'Responsable'),
    worksOnHolidays: club.worksOnHolidays !== false,
    holidayHours: clampString(club.holidayHours, 100, '09h00 – 14h00'),
    lat: typeof club.lat === 'number' ? Math.max(-90, Math.min(90, club.lat)) : 36.7538,
    lng: typeof club.lng === 'number' ? Math.max(-180, Math.min(180, club.lng)) : 3.0588,
    rating: Math.max(0, Math.min(5, club.rating || 4.8)),
    isPublic: true,
    updatedAt: serverTimestamp(),
  };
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
        delete payload.ownerUid;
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
  isAdmin: boolean
): Promise<void> {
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
    advertiserType: ad.advertiserType,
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
    clubId: sanitizeId(group.clubId),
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
  try {
    await setDoc(doc(firestoreDb, 'groups', id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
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
