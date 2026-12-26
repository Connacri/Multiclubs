import type { User } from 'firebase/auth';
import { collection, doc, getDoc, onSnapshot, query, serverTimestamp, setDoc, updateDoc, where, limit, writeBatch } from 'firebase/firestore';
import { firestoreDb } from './firebase';

export interface ClubStage {
  id: string;
  clubId: string;
  clubName: string;
  creatorUid: string;
  title: string;
  discipline: string;
  format: 'stage' | 'masterclass';
  date: string;
  startTime: string;
  endTime: string;
  priceDzd: number;
  capacity: number;
  description: string;
  status: 'publiee' | 'archivee';
  createdAt: string;
}

export interface StageApplication {
  id: string;
  stageId: string;
  stageTitle: string;
  organizerUid: string;
  applicantUid: string;
  applicantName: string;
  message: string;
  status: 'en_attente' | 'acceptee' | 'refusee';
  createdAt: string;
}

export interface ClubNotice {
  id: string;
  title: string;
  message: string;
  createdAt: string;
}

const cut = (v: string, n: number) => (v || '').trim().slice(0, n);

export async function publishStage(user: User, stage: Omit<ClubStage, 'id' | 'creatorUid' | 'status' | 'createdAt'>) {
  const ref = doc(collection(firestoreDb, 'club_stages'));
  await setDoc(ref, {
    ...stage,
    title: cut(stage.title, 140),
    description: cut(stage.description, 1000),
    clubName: cut(stage.clubName, 160),
    creatorUid: user.uid,
    status: 'publiee',
    createdAt: new Date().toISOString(),
    updatedAt: serverTimestamp(),
  });
}

export const archiveStage = (stageId: string) =>
  updateDoc(doc(firestoreDb, 'club_stages', stageId), { status: 'archivee', updatedAt: serverTimestamp() });

export async function applyToStage(user: User, stage: ClubStage, applicantName: string, message: string) {
  await setDoc(doc(firestoreDb, 'stage_applications', `${stage.id}__${user.uid}`), {
    stageId: stage.id,
    stageTitle: stage.title,
    organizerUid: stage.creatorUid,
    applicantUid: user.uid,
    applicantName: cut(applicantName, 120) || 'Candidat',
    message: cut(message, 600),
    status: 'en_attente',
    createdAt: new Date().toISOString(),
    updatedAt: serverTimestamp(),
  });
}

export const decideApplication = (id: string, status: 'acceptee' | 'refusee') =>
  updateDoc(doc(firestoreDb, 'stage_applications', id), { status, updatedAt: serverTimestamp() });

/** Une notice par destinataire : lisible uniquement par l'adresse e-mail concernée. */
export async function sendClubNotices(
  user: User,
  clubId: string,
  emails: string[],
  title: string,
  message: string
): Promise<number> {
  const recipients = Array.from(new Set(emails.map((e) => e.trim().toLowerCase()).filter((e) => e.includes('@'))));
  for (let i = 0; i < recipients.length; i += 100) {
    const batch = writeBatch(firestoreDb);
    recipients.slice(i, i + 100).forEach((recipientEmail) => {
      batch.set(doc(collection(firestoreDb, 'club_notices')), {
        clubId,
        creatorUid: user.uid,
        recipientEmail,
        title: cut(title, 160),
        message: cut(message, 600),
        createdAt: new Date().toISOString(),
      });
    });
    await batch.commit();
  }
  return recipients.length;
}

export function subscribeClubExchange(
  user: User,
  handlers: {
    stages: (items: ClubStage[]) => void;
    applications: (items: StageApplication[]) => void;
    notices: (items: ClubNotice[]) => void;
    error: () => void;
  }
): () => void {
  const read = <T,>(snap: { docs: Array<{ id: string; data: () => unknown }> }) =>
    snap.docs.map((d) => ({ ...(d.data() as object), id: d.id }) as T);
  const col = (name: string) => collection(firestoreDb, name);
  const apps = new Map<string, StageApplication[]>();
  const emit = () =>
    handlers.applications(
      Array.from(new Map(Array.from(apps.values()).flat().map((a) => [a.id, a])).values())
    );

  const unsubs = [
    onSnapshot(query(col('club_stages'), where('status', '==', 'publiee'), limit(100)), (s) => handlers.stages(read<ClubStage>(s)), handlers.error),
    ...(['applicantUid', 'organizerUid'] as const).map((field) =>
      onSnapshot(query(col('stage_applications'), where(field, '==', user.uid), limit(200)), (s) => {
        apps.set(field, read<StageApplication>(s));
        emit();
      }, handlers.error)
    ),
    ...(user.email
      ? [onSnapshot(query(col('club_notices'), where('recipientEmail', '==', user.email.toLowerCase()), limit(100)), (s) => handlers.notices(read<ClubNotice>(s)), handlers.error)]
      : []),
  ];
  return () => unsubs.forEach((u) => u());
}

/** Fondateur uniquement : rend le club cloud à son gérant approuvé. */
export async function repairClubOwner(clubId: string, ownerUid: string): Promise<void> {
  const ref = doc(firestoreDb, 'clubs', clubId);
  const snap = await getDoc(ref);
  if (snap.exists() && snap.data().ownerUid !== ownerUid) {
    await updateDoc(ref, { ownerUid, updatedAt: serverTimestamp() });
  }
}
