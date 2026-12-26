import type { AppNotification, AppRole, PulseClubDatabase, RoleChangeRequest } from '../types/pulseclub';
import { getRoleLabel } from './roleAccess';

const APPLICANT_ROLES: AppRole[] = ['visiteur', 'client', 'coach', 'club', 'extra'];
const PREFIX = 'rrn:';

/**
 * Dérive les notifications des demandes de rôle (seules données synchronisées),
 * avec des identifiants stables : elles réapparaissent sur tout appareil, sans
 * doublon, et l'état « lu » est conservé. Retourne la même base si rien ne change.
 */
export function reconcileRoleNotifications(db: PulseClubDatabase): PulseClubDatabase {
  const requests: RoleChangeRequest[] = [...(db.roleRequests || [])];
  for (const c of db.clubRoleRequests || []) {
    const mirrored = requests.some(
      (r) =>
        r.requestedRole === 'club' &&
        ((c.userId && r.userId === c.userId) || r.email.toLowerCase() === c.email.toLowerCase())
    );
    if (!mirrored) {
      requests.push({ ...c, currentRole: 'visiteur', requestedRole: 'club' } as RoleChangeRequest);
    }
  }

  const known = new Set(db.notifications.map((n) => n.id));
  const added: AppNotification[] = [];
  const stillPending = new Set<string>();

  for (const r of requests) {
    if (r.requestedRole === 'visiteur' || r.requestedRole === 'admin') continue;
    const stamp = r.status === 'en_attente' ? r.requestedAt : r.reviewedAt || r.requestedAt;
    const base = `${PREFIX}${r.id}:${r.status}:${stamp}`;
    const label = getRoleLabel(r.requestedRole);
    const push = (audience: string, n: Partial<AppNotification> & Pick<AppNotification, 'title' | 'message'>) => {
      const id = `${base}:${audience}`;
      if (audience === 'reviewer') stillPending.add(id);
      if (known.has(id)) return;
      added.push({ id, category: 'info', severity: 'normal', createdAt: stamp, read: false, ...n });
    };

    push('applicant', {
      title:
        r.status === 'en_attente'
          ? `Votre demande ${label} est en attente`
          : r.status === 'valide'
          ? `Votre demande ${label} est acceptée`
          : `Votre demande ${label} : ${r.status}`,
      message: r.moderationReason || r.targetName || 'Suivez son statut dans votre profil.',
      severity: r.status === 'en_attente' || r.status === 'valide' ? 'normal' : 'warning',
      targetRoles: APPLICANT_ROLES,
      targetUserId: r.userId,
      targetEmail: r.email,
      actionView: 'profile',
    });

    if (r.status !== 'en_attente') continue;
    const toClub = r.requestedRole !== 'club' && r.targetType === 'club' && r.targetId;
    const toCoach = r.requestedRole === 'client' && r.targetType === 'coach' && r.targetId;
    push('reviewer', {
      title: `À valider : ${r.applicantName} → ${label}`,
      message: r.message || 'Demande de rôle en attente de votre décision.',
      severity: 'warning',
      targetRoles: toClub ? ['club'] : toCoach ? ['coach'] : ['admin'],
      targetClubId: toClub ? r.targetId : undefined,
      targetCoachId: toCoach ? r.targetId : undefined,
      actionView: toClub || toCoach ? 'notifications' : 'governance',
    });
  }

  let changed = added.length > 0;
  // Une demande traitée ne reste pas « à valider ».
  const previous = db.notifications.map((n) => {
    if (!n.read && n.id.startsWith(PREFIX) && n.id.endsWith(':reviewer') && !stillPending.has(n.id)) {
      changed = true;
      return { ...n, read: true };
    }
    return n;
  });
  return changed ? { ...db, notifications: [...added, ...previous] } : db;
}
