import type { AppNotification, AppRole, PulseClubDatabase } from '../types/pulseclub';
import type { ClubNotice, ClubStage, StageApplication } from '../lib/clubExchange';

/** Identifiants stables : pas de doublon, et l'état « lu » survit aux rechargements. */
export function mergeExchangeNotifications(
  db: PulseClubDatabase,
  uid: string,
  data: { stages: ClubStage[]; applications: StageApplication[]; notices: ClubNotice[] }
): PulseClubDatabase {
  const pro: AppRole[] = ['club', 'coach'];
  const make = (
    id: string,
    title: string,
    message: string,
    createdAt: string,
    targetRoles: AppRole[],
    actionView: AppNotification['actionView']
  ): AppNotification => ({
    id, title, message, createdAt, targetRoles, actionView,
    targetUserId: uid, category: 'info', severity: 'normal', read: false,
  });

  const all: AppNotification[] = [
    ...data.notices.map((n) => make(`cn:${n.id}`, n.title, n.message, n.createdAt, ['client', 'visiteur', 'coach'], 'notifications')),
    ...data.stages
      .filter((s) => s.creatorUid !== uid)
      .map((s) => make(`st:${s.id}`, `Nouveau ${s.format} · ${s.title}`, `${s.clubName}, le ${s.date}.`, s.createdAt, pro, 'coach_hub')),
    ...data.applications.flatMap((a) => {
      if (a.organizerUid === uid && a.status === 'en_attente') {
        return [make(`ap:${a.id}:new`, `Candidature · ${a.stageTitle}`, `${a.applicantName} souhaite participer.`, a.createdAt, pro, 'coach_hub')];
      }
      if (a.applicantUid === uid && a.status !== 'en_attente') {
        const label = a.status === 'acceptee' ? 'acceptée' : 'refusée';
        return [make(`ap:${a.id}:${a.status}`, `Candidature ${label} · ${a.stageTitle}`, 'Réponse de l’organisateur.', a.createdAt, pro, 'coach_hub')];
      }
      return [];
    }),
  ];
  const known = new Set(db.notifications.map((n) => n.id));
  const added = all.filter((n) => !known.has(n.id));
  return added.length ? { ...db, notifications: [...added, ...db.notifications] } : db;
}
