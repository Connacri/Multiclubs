import type { Club, CoachProfile, Member, SeasonEventTheme } from '../types/pulseclub';
import { THEME_ASSETS } from '../data/themeAssets';

export interface SeasonThemeConfig {
  id: Exclude<SeasonEventTheme, 'auto'>;
  label: string;
  badgeText: string;
  headline: string;
  subtitle: string;
  bannerUrl: string;
  accentBg: string;
  accentText: string;
  stripClass: string;
}

export const SEASON_THEMES: Record<Exclude<SeasonEventTheme, 'auto'>, SeasonThemeConfig> = {
  printemps: {
    id: 'printemps',
    label: 'Printemps',
    badgeText: 'Saison Printemps',
    headline: 'Reprise en plein air & tournois',
    subtitle: 'Courts extérieurs Padel, courses matinales et nouveaux groupes mixtes.',
    bannerUrl: THEME_ASSETS.seasonPrintemps,
    accentBg: 'bg-emerald-100 text-emerald-900 dark:bg-emerald-900/40 dark:text-emerald-200',
    accentText: 'text-emerald-700 dark:text-emerald-300',
    stripClass: 'from-petrol-800 via-emerald-700 to-apricot-500',
  },
  ete: {
    id: 'ete',
    label: 'Été',
    badgeText: 'Festival d’Été',
    headline: 'Aquatique, Padel nocturne & énergie',
    subtitle: 'Horaires étendus en soirée et stages intensifs sur la côte.',
    bannerUrl: THEME_ASSETS.seasonEte,
    accentBg: 'bg-apricot-100 text-petrol-900 dark:bg-apricot-500/20 dark:text-apricot-200',
    accentText: 'text-apricot-600 dark:text-apricot-400',
    stripClass: 'from-apricot-500 via-apricot-400 to-petrol-700',
  },
  automne: {
    id: 'automne',
    label: 'Automne',
    badgeText: 'Saison Automne',
    headline: 'Force, progression & objectifs',
    subtitle: 'Bilans coachs trimestriels, cycles musculation et ligues inter-clubs.',
    bannerUrl: THEME_ASSETS.seasonAutomne,
    accentBg: 'bg-amber-100 text-amber-900 dark:bg-amber-900/40 dark:text-amber-200',
    accentText: 'text-amber-700 dark:text-amber-300',
    stripClass: 'from-petrol-900 via-apricot-600 to-apricot-400',
  },
  hiver: {
    id: 'hiver',
    label: 'Hiver',
    badgeText: 'Saison Hiver',
    headline: 'Endurance indoor & cohésion',
    subtitle: 'CrossFit chauffé, boxe technique, natation couverte et défis XP.',
    bannerUrl: THEME_ASSETS.seasonHiver,
    accentBg: 'bg-petrol-100 text-petrol-900 dark:bg-petrol-800/60 dark:text-petrol-100',
    accentText: 'text-petrol-700 dark:text-petrol-200',
    stripClass: 'from-petrol-950 via-petrol-700 to-apricot-400',
  },
  ramadan: {
    id: 'ramadan',
    label: 'Ramadan',
    badgeText: 'Édition Ramadan',
    headline: 'Séances adaptées avant & après ftour',
    subtitle: 'Créneaux nocturnes conviviaux, récupération douce et tournois solidaires.',
    bannerUrl: THEME_ASSETS.seasonRamadan,
    accentBg: 'bg-apricot-100 text-petrol-900 dark:bg-apricot-500/25 dark:text-apricot-200',
    accentText: 'text-apricot-600 dark:text-apricot-300',
    stripClass: 'from-petrol-950 via-petrol-800 to-apricot-500',
  },
  tournoi_open: {
    id: 'tournoi_open',
    label: 'Tournoi Open',
    badgeText: 'Événement Open',
    headline: 'Saison des brackets officiels',
    subtitle: 'Tableaux éliminatoires certifiés, sponsors partenaires et podiums.',
    bannerUrl: THEME_ASSETS.seasonTournoi,
    accentBg: 'bg-apricot-200 text-petrol-950 dark:bg-apricot-500/30 dark:text-apricot-100',
    accentText: 'text-apricot-600 dark:text-apricot-400',
    stripClass: 'from-apricot-600 via-petrol-800 to-apricot-400',
  },
  rentree: {
    id: 'rentree',
    label: 'Rentrée Sportive',
    badgeText: 'Rentrée 2026',
    headline: 'Nouvelles inscriptions & assurances',
    subtitle: 'Déposez vos dossiers en ligne et rejoignez vos groupes par âge et genre.',
    bannerUrl: THEME_ASSETS.seasonRentree,
    accentBg: 'bg-sky-100 text-petrol-900 dark:bg-sky-900/40 dark:text-sky-200',
    accentText: 'text-petrol-700 dark:text-sky-300',
    stripClass: 'from-petrol-800 via-petrol-600 to-apricot-500',
  },
};

export function resolveSeasonTheme(setting?: SeasonEventTheme): SeasonThemeConfig {
  if (setting && setting !== 'auto' && SEASON_THEMES[setting]) {
    return SEASON_THEMES[setting];
  }
  const month = new Date().getMonth() + 1;
  if (month >= 3 && month <= 5) return SEASON_THEMES.printemps;
  if (month >= 6 && month <= 8) return SEASON_THEMES.ete;
  if (month >= 9 && month <= 11) return SEASON_THEMES.automne;
  return SEASON_THEMES.hiver;
}

export function getClubLogo(club?: Partial<Club> | null): string {
  if (club?.logoUrl) return club.logoUrl;
  const key = `${club?.id || ''} ${club?.name || ''}`.toLowerCase();
  if (key.includes('marina') || key.includes('aqua') || key.includes('oran')) {
    return THEME_ASSETS.clubLogoMarina;
  }
  if (key.includes('parc') || key.includes('padel') || key.includes('constantine')) {
    return THEME_ASSETS.clubLogoParc;
  }
  return THEME_ASSETS.clubLogoCentre;
}

export function getCoachAvatar(coach?: Partial<CoachProfile> | null): string {
  if (coach?.avatarUrl) return coach.avatarUrl;
  return THEME_ASSETS.coachAvatar;
}

export function getMemberAvatar(member?: Partial<Member> | null): string {
  if (member?.avatarUrl) return member.avatarUrl;
  if (member?.gender === 'femme') return THEME_ASSETS.memberAvatar;
  return THEME_ASSETS.coachAvatar;
}
