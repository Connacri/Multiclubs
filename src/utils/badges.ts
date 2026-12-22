import { isMemberInClub } from './affiliations';
import type {
  AppRole,
  BadgeTier,
  Club,
  CoachProfile,
  EarnedBadge,
  Member,
  ProfileRankInfo,
  PulseClubDatabase,
} from '../types/pulseclub';
import { calculateAttendanceRate } from './logic';

export const TIER_META: Record<
  BadgeTier,
  { label: string; bg: string; text: string; ring: string }
> = {
  bronze: {
    label: 'Bronze',
    bg: 'bg-[#FBE6D1] dark:bg-[#4B2E19]/60',
    text: 'text-[#8C4A19] dark:text-[#F5B785]',
    ring: 'ring-[#C9854C]/40',
  },
  argent: {
    label: 'Argent',
    bg: 'bg-[#E6ECEF] dark:bg-slate-700/60',
    text: 'text-[#314C59] dark:text-slate-200',
    ring: 'ring-[#96918A]/40',
  },
  or: {
    label: 'Or',
    bg: 'bg-apricot-100 dark:bg-apricot-500/20',
    text: 'text-[#C8380B] dark:text-apricot-300',
    ring: 'ring-apricot-500/45',
  },
  platine: {
    label: 'Platine',
    bg: 'bg-petrol-100 dark:bg-petrol-700/50',
    text: 'text-petrol-900 dark:text-petrol-100',
    ring: 'ring-petrol-500/45',
  },
  legende: {
    label: 'Légende',
    bg: 'bg-petrol-800 dark:bg-apricot-500',
    text: 'text-apricot-400 dark:text-petrol-950',
    ring: 'ring-apricot-400/60',
  },
};

export const LEVEL_THRESHOLDS = [
  { level: 1, title: 'Débutant', tier: 'bronze' as BadgeTier, minXp: 0, maxXp: 250 },
  { level: 2, title: 'Actif', tier: 'argent' as BadgeTier, minXp: 250, maxXp: 550 },
  { level: 3, title: 'Confirmé', tier: 'or' as BadgeTier, minXp: 550, maxXp: 900 },
  { level: 4, title: 'Élite', tier: 'platine' as BadgeTier, minXp: 900, maxXp: 1350 },
  { level: 5, title: 'Légende', tier: 'legende' as BadgeTier, minXp: 1350, maxXp: 2000 },
];

export const ROLE_BADGE_MAP: Record<
  AppRole,
  { label: string; badgeTitle: string; tier: BadgeTier; stars: number }
> = {
  admin: {
    label: 'Administrateur',
    badgeTitle: 'Admin Réseau',
    tier: 'legende',
    stars: 5.0,
  },
  club: {
    label: 'Direction Club',
    badgeTitle: 'Club Certifié',
    tier: 'platine',
    stars: 4.8,
  },
  coach: {
    label: 'Coach Officiel',
    badgeTitle: 'Coach Vérifié',
    tier: 'or',
    stars: 4.7,
  },
  client: {
    label: 'Adhérent',
    badgeTitle: 'Membre PulseClub',
    tier: 'argent',
    stars: 4.3,
  },
  extra: {
    label: 'Extra / Partenaire',
    badgeTitle: 'Invité & Annonceur',
    tier: 'bronze',
    stars: 4.0,
  },
  visiteur: {
    label: 'Visiteur',
    badgeTitle: 'Explorateur PulseClub',
    tier: 'bronze',
    stars: 3.8,
  },
};

function resolveLevel(xp: number): {
  level: number;
  levelTitle: string;
  tier: BadgeTier;
  nextLevelXp: number;
  progressPercent: number;
} {
  let current = LEVEL_THRESHOLDS[0];
  for (const t of LEVEL_THRESHOLDS) {
    if (xp >= t.minXp) current = t;
  }
  const span = Math.max(1, current.maxXp - current.minXp);
  const progressPercent = Math.max(
    0,
    Math.min(100, Math.round(((xp - current.minXp) / span) * 100))
  );
  return {
    level: current.level,
    levelTitle: current.title,
    tier: current.tier,
    nextLevelXp: current.maxXp,
    progressPercent: current.level === 5 ? 100 : progressPercent,
  };
}

export function computeMemberRank(db: PulseClubDatabase, member: Member): ProfileRankInfo {
  const attendanceRate = calculateAttendanceRate(db.attendance, member.id);
  const attendanceCount = db.attendance.filter(
    (a) => a.memberId === member.id && a.status === 'present'
  ).length;
  const groupsJoined = (db.groups || []).filter((g) => g.memberIds.includes(member.id)).length;
  const feedbackCount = (db.feedbacks || []).filter(
    (f) => f.authorId === member.id || f.authorName === member.fullName
  ).length;
  const tournamentsPlayed = (db.tournaments || []).filter((t) =>
    t.participants.some((p) => p.memberId === member.id || p.name === member.fullName)
  ).length;
  const verifiedEnrollment = (db.enrollments || []).find(
    (e) =>
      (e.memberId === member.id || e.email.toLowerCase() === member.email.toLowerCase()) &&
      e.status === 'valide'
  );
  const insured = Boolean(verifiedEnrollment?.insuranceIncluded);

  const badges: EarnedBadge[] = [
    {
      id: 'mbr-verified',
      title: 'Dossier Vérifié',
      description: 'Identité, certificat médical et selfie validés par le club.',
      scope: 'member',
      tier: 'platine',
      xpBonus: 220,
      iconKey: 'shield',
      earned: Boolean(verifiedEnrollment),
      progressLabel: verifiedEnrollment ? 'Validé' : 'Dossier requis',
    },
    {
      id: 'mbr-insured',
      title: 'Assuré Sport',
      description: 'Couverture RC et accidents corporels active.',
      scope: 'member',
      tier: 'or',
      xpBonus: 160,
      iconKey: 'check',
      earned: insured,
      progressLabel: insured ? 'Actif' : 'Non activée',
    },
    {
      id: 'mbr-regular',
      title: 'Assiduité d’Or',
      description: 'Taux de présence égal ou supérieur à 80%.',
      scope: 'member',
      tier: 'or',
      xpBonus: 200,
      iconKey: 'flame',
      earned: attendanceRate >= 80 && attendanceCount >= 1,
      progressLabel: `${attendanceRate}%`,
    },
    {
      id: 'mbr-perf',
      title: 'Perf. Élite',
      description: 'Score de performance coaché ≥ 85/100.',
      scope: 'member',
      tier: 'platine',
      xpBonus: 240,
      iconKey: 'star',
      earned: member.performanceScore >= 85,
      progressLabel: `${member.performanceScore}/100`,
    },
    {
      id: 'mbr-team',
      title: 'Esprit de Groupe',
      description: 'Membre d’au moins un groupe ou cercle sportif.',
      scope: 'member',
      tier: 'argent',
      xpBonus: 130,
      iconKey: 'users',
      earned: groupsJoined >= 1,
      progressLabel: `${groupsJoined} groupe(s)`,
    },
    {
      id: 'mbr-comp',
      title: 'Compétiteur',
      description: 'Inscrit dans un tournoi officiel inter-clubs.',
      scope: 'member',
      tier: 'or',
      xpBonus: 180,
      iconKey: 'trophy',
      earned: tournamentsPlayed >= 1,
      progressLabel: `${tournamentsPlayed} tournoi(s)`,
    },
    {
      id: 'mbr-voice',
      title: 'Ambassadeur',
      description: 'A partagé un feedback ou une suggestion utile au club.',
      scope: 'member',
      tier: 'bronze',
      xpBonus: 110,
      iconKey: 'sparkles',
      earned: feedbackCount >= 1,
      progressLabel: `${feedbackCount} retour(s)`,
    },
    {
      id: 'mbr-multi',
      title: 'Polyvalent',
      description: 'Pratique au moins 2 disciplines sportives.',
      scope: 'member',
      tier: 'argent',
      xpBonus: 140,
      iconKey: 'award',
      earned: member.disciplines.length >= 2,
      progressLabel: `${member.disciplines.length} discipline(s)`,
    },
  ];

  const baseXp =
    attendanceCount * 45 +
    member.performanceScore * 3 +
    groupsJoined * 60 +
    (member.status === 'actif' ? 90 : 0);
  const bonusXp = badges.filter((b) => b.earned).reduce((acc, b) => acc + b.xpBonus, 0);
  const totalXp = baseXp + bonusXp;
  const lvl = resolveLevel(totalXp);
  const earnedRatio = badges.filter((b) => b.earned).length / Math.max(1, badges.length);
  const stars = Math.round((2.6 + earnedRatio * 2.4) * 10) / 10;

  return {
    ...lvl,
    xp: totalXp,
    stars: Math.min(5, Math.max(1, stars)),
    badges,
    roleLabel: 'Adhérent',
  };
}

export function computeCoachRank(db: PulseClubDatabase, coach: CoachProfile): ProfileRankInfo {
  const coachEvents = db.events.filter((e) =>
    e.coach.toLowerCase().includes(coach.name.split(' ')[0].toLowerCase())
  );
  const coachPerfs = db.performances.filter((p) =>
    p.coachName.toLowerCase().includes(coach.name.split(' ')[0].toLowerCase())
  );
  const badges: EarnedBadge[] = [
    {
      id: 'ch-certified',
      title: 'Coach Certifié',
      description: 'Profil encadrant vérifié par la direction PulseClub.',
      scope: 'coach',
      tier: 'platine',
      xpBonus: 260,
      iconKey: 'shield',
      earned: true,
      progressLabel: 'Actif',
    },
    {
      id: 'ch-poly',
      title: 'Multi-Spécialités',
      description: 'Encadre 2 disciplines ou plus.',
      scope: 'coach',
      tier: 'or',
      xpBonus: 190,
      iconKey: 'award',
      earned: coach.specialties.length >= 2,
      progressLabel: `${coach.specialties.length} sp.`,
    },
    {
      id: 'ch-mentor',
      title: 'Mentor Actif',
      description: 'Au moins 2 évaluations de performance rédigées.',
      scope: 'coach',
      tier: 'or',
      xpBonus: 220,
      iconKey: 'star',
      earned: coachPerfs.length >= 2,
      progressLabel: `${coachPerfs.length} éval.`,
    },
    {
      id: 'ch-planner',
      title: 'Pilier Planning',
      description: 'Anime au moins 2 séances actives au calendrier.',
      scope: 'coach',
      tier: 'argent',
      xpBonus: 170,
      iconKey: 'calendar',
      earned: coachEvents.length >= 2,
      progressLabel: `${coachEvents.length} créneaux`,
    },
    {
      id: 'ch-holiday',
      title: 'Dispo Jours Fériés',
      description: 'Assure la continuité lors des jours fériés algériens.',
      scope: 'coach',
      tier: 'legende',
      xpBonus: 280,
      iconKey: 'crown',
      earned: Boolean(coach.worksOnHolidays),
      progressLabel: coach.worksOnHolidays ? 'Disponible' : 'Repos fériés',
    },
  ];
  const baseXp = coachEvents.length * 80 + coachPerfs.length * 60 + coach.weeklyHoursTarget * 12;
  const totalXp = baseXp + badges.filter((b) => b.earned).reduce((a, b) => a + b.xpBonus, 0);
  const lvl = resolveLevel(totalXp);
  const stars = Math.min(5, Math.round((4.1 + (coach.worksOnHolidays ? 0.3 : 0) + Math.min(0.6, coachEvents.length * 0.15)) * 10) / 10);

  return {
    ...lvl,
    xp: totalXp,
    stars,
    badges,
    roleLabel: 'Coach Officiel',
  };
}

export function computeClubRank(db: PulseClubDatabase, club: Club): ProfileRankInfo {
  const clubMembers = db.members.filter((m) => isMemberInClub(m, club.id));
  const clubGroups = (db.groups || []).filter((g) => g.clubId === club.id);
  const clubTournaments = (db.tournaments || []).filter((t) => t.clubId === club.id);
  const validatedEnrollments = (db.enrollments || []).filter(
    (e) => e.clubId === club.id && e.status === 'valide'
  );

  const safeRating =
    typeof club.rating === 'number' && Number.isFinite(club.rating) ? club.rating : 4.5;
  const safeDisciplines = Array.isArray(club.disciplines) ? club.disciplines : [];

  const badges: EarnedBadge[] = [
    {
      id: 'cl-verified',
      title: 'Club Vérifié',
      description: 'Agrément réseau, charte de confidentialité & sécurité actifs.',
      scope: 'club',
      tier: 'platine',
      xpBonus: 300,
      iconKey: 'shield',
      earned: true,
      progressLabel: 'Certifié',
    },
    {
      id: 'cl-gold',
      title: 'Note d’Excellence',
      description: 'Note moyenne membres ≥ 4.7/5.',
      scope: 'club',
      tier: 'legende',
      xpBonus: 320,
      iconKey: 'star',
      earned: safeRating >= 4.7,
      progressLabel: `${safeRating.toFixed(1)}/5`,
    },
    {
      id: 'cl-multi',
      title: 'Hub Multidisciplinaire',
      description: 'Propose au moins 4 disciplines sportives.',
      scope: 'club',
      tier: 'or',
      xpBonus: 210,
      iconKey: 'award',
      earned: safeDisciplines.length >= 4,
      progressLabel: `${safeDisciplines.length} disc.`,
    },
    {
      id: 'cl-holiday',
      title: 'Ouvert Jours Fériés',
      description: 'Accueille les adhérents durant les jours fériés DZ.',
      scope: 'club',
      tier: 'or',
      xpBonus: 180,
      iconKey: 'calendar',
      earned: Boolean(club.worksOnHolidays),
      progressLabel: club.worksOnHolidays ? 'Ouvert' : 'Fermé',
    },
    {
      id: 'cl-community',
      title: 'Communauté Active',
      description: 'Au moins 1 groupe communautaire ou tournoi actif.',
      scope: 'club',
      tier: 'argent',
      xpBonus: 160,
      iconKey: 'users',
      earned: clubGroups.length + clubTournaments.length >= 1,
      progressLabel: `${clubGroups.length} grp · ${clubTournaments.length} trn`,
    },
    {
      id: 'cl-trust',
      title: 'Conformité Dossiers',
      description: 'A déjà validé un dossier d’inscription & assurance.',
      scope: 'club',
      tier: 'platine',
      xpBonus: 220,
      iconKey: 'check',
      earned: validatedEnrollments.length >= 1,
      progressLabel: `${validatedEnrollments.length} validé(s)`,
    },
  ];

  const baseXp =
    clubMembers.length * 70 +
    clubGroups.length * 110 +
    clubTournaments.length * 150 +
    Math.round(safeRating * 60);
  const totalXp = baseXp + badges.filter((b) => b.earned).reduce((a, b) => a + b.xpBonus, 0);
  const lvl = resolveLevel(totalXp);

  return {
    ...lvl,
    xp: totalXp,
    stars: Math.min(5, Math.max(1, safeRating)),
    badges,
    roleLabel: 'Direction Club',
  };
}
