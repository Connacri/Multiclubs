import React from 'react';
import {
  Briefcase,
  Building2,
  Eye,
  Globe,
  Lock,
  Megaphone,
  ShieldCheck,
  UserCheck,
  Users,
} from 'lucide-react';
import type { AppRole } from '../../types/pulseclub';

export type ProfileBannerTone =
  | 'club'
  | 'coach'
  | 'coach_indep'
  | 'client'
  | 'admin'
  | 'visiteur'
  | 'extra';

export type ProfileBannerVisibility = 'public' | 'private';

interface BannerThemeConfig {
  gradient: string;
  accentBar: string;
  eyebrowText: string;
  visibilityText: string;
  motifColor: string;
  defaultLabel: string;
  icon: React.ComponentType<{ className?: string }>;
}

const BANNER_THEMES: Record<ProfileBannerTone, BannerThemeConfig> = {
  club: {
    gradient: 'bg-gradient-to-r from-[#0c3540] via-[#134c5b] to-[#1a6271]',
    accentBar: 'from-apricot-400 via-apricot-500 to-teal-400',
    eyebrowText: 'text-apricot-200',
    visibilityText: 'text-white/85',
    motifColor: 'rgba(245, 170, 70, 0.14)',
    defaultLabel: 'Club sportif',
    icon: Building2,
  },
  coach: {
    gradient: 'bg-gradient-to-r from-[#132c45] via-[#1b4161] to-[#1c5968]',
    accentBar: 'from-emerald-300 via-teal-400 to-sky-400',
    eyebrowText: 'text-emerald-200',
    visibilityText: 'text-white/85',
    motifColor: 'rgba(110, 231, 183, 0.13)',
    defaultLabel: 'Coach rattaché',
    icon: Users,
  },
  coach_indep: {
    gradient: 'bg-gradient-to-r from-[#18313a] via-[#27464f] to-[#63421e]',
    accentBar: 'from-apricot-300 via-apricot-500 to-amber-400',
    eyebrowText: 'text-apricot-200',
    visibilityText: 'text-white/90',
    motifColor: 'rgba(247, 183, 98, 0.16)',
    defaultLabel: 'Coach indépendant',
    icon: Briefcase,
  },
  client: {
    gradient: 'bg-gradient-to-r from-[#0c3432] via-[#114b46] to-[#1a6159]',
    accentBar: 'from-emerald-300 via-apricot-300 to-teal-300',
    eyebrowText: 'text-emerald-200',
    visibilityText: 'text-white/85',
    motifColor: 'rgba(167, 243, 208, 0.13)',
    defaultLabel: 'Adhérent',
    icon: UserCheck,
  },
  admin: {
    gradient: 'bg-gradient-to-r from-[#081d24] via-[#10323d] to-[#1d4c5b]',
    accentBar: 'from-apricot-300 via-apricot-500 to-petrol-400',
    eyebrowText: 'text-apricot-200',
    visibilityText: 'text-white/85',
    motifColor: 'rgba(245, 170, 70, 0.15)',
    defaultLabel: 'Administrateur',
    icon: ShieldCheck,
  },
  visiteur: {
    gradient: 'bg-gradient-to-r from-[#1b2e39] via-[#29414f] to-[#365261]',
    accentBar: 'from-slate-300 via-petrol-400 to-apricot-300',
    eyebrowText: 'text-slate-200',
    visibilityText: 'text-white/85',
    motifColor: 'rgba(226, 237, 241, 0.12)',
    defaultLabel: 'Visiteur',
    icon: Eye,
  },
  extra: {
    gradient: 'bg-gradient-to-r from-[#242f3b] via-[#473827] to-[#684821]',
    accentBar: 'from-apricot-300 via-amber-400 to-orange-400',
    eyebrowText: 'text-apricot-200',
    visibilityText: 'text-white/85',
    motifColor: 'rgba(251, 191, 36, 0.14)',
    defaultLabel: 'Partenaire',
    icon: Megaphone,
  },
};

export function resolveProfileBannerTone(
  role: AppRole,
  options?: { isIndependentCoach?: boolean }
): ProfileBannerTone {
  if (role === 'coach') {
    return options?.isIndependentCoach ? 'coach_indep' : 'coach';
  }
  return role;
}

export interface ProfileBannerProps {
  tone: ProfileBannerTone;
  /** Primary decorated label (e.g. "Club sportif", "Coach indépendant", "Adhérent") */
  label?: string;
  /** Secondary affiliation / context (e.g. "PulseClub Centre · PulseClub Hydra", "Coach indépendant · Karim") */
  affiliation?: string;
  /** Optional extra short note displayed after a typographic separator (e.g. "Actif", "En attente", "Disponible") */
  statusText?: string;
  /** Explicitly marks the profile banner as public or private */
  visibility: ProfileBannerVisibility;
  /** Custom visibility copy when needed */
  visibilityLabel?: string;
  /** `strip` = sleek compact banner band; `hero` = taller decorated profile banner with subtle right-side pattern */
  size?: 'strip' | 'hero' | 'compact';
  className?: string;
  children?: React.ReactNode;
}

/**
 * Decorated top banner ribbon displaying role, affiliation(s), and public/private
 * visibility consistently across all PulseClub public and private profiles.
 */
export function ProfileBanner({
  tone,
  label,
  affiliation,
  statusText,
  visibility,
  visibilityLabel,
  size = 'strip',
  className = '',
  children,
}: ProfileBannerProps) {
  const theme = BANNER_THEMES[tone];
  const Icon = theme.icon;
  const resolvedLabel = label || theme.defaultLabel;
  const resolvedVisibility =
    visibilityLabel || (visibility === 'public' ? 'Profil public' : 'Profil privé');
  const VisibilityIcon = visibility === 'public' ? Globe : Lock;

  const paddingClass =
    size === 'compact'
      ? 'px-3.5 py-2'
      : size === 'hero'
        ? 'px-5 py-3.5 sm:px-6'
        : 'px-4 py-2.5 sm:px-5';

  const hasSecondary = Boolean(affiliation && affiliation.trim() && affiliation.trim() !== resolvedLabel);

  return (
    <div
      className={`relative overflow-hidden text-white ${theme.gradient} ${className}`}
      role="region"
      aria-label={`${resolvedLabel} — ${resolvedVisibility}`}
    >
      {/* Top gradient accent hairline */}
      <div
        aria-hidden="true"
        className={`h-[3px] w-full bg-gradient-to-r ${theme.accentBar}`}
      />

      {/* Subtle geometric athletic ribbon motif */}
      <svg
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 right-0 h-full w-48 sm:w-64 opacity-90"
        viewBox="0 0 240 64"
        fill="none"
        preserveAspectRatio="none"
      >
        <path
          d="M120 0L240 0L240 64L80 64Z"
          fill={theme.motifColor}
        />
        <path
          d="M168 0L240 0L240 64L128 64Z"
          fill="rgba(255,255,255,0.06)"
        />
        <path
          d="M104 0L64 64"
          stroke="rgba(255,255,255,0.14)"
          strokeWidth="1.25"
        />
        <path
          d="M148 0L108 64"
          stroke="rgba(255,255,255,0.1)"
          strokeWidth="1"
        />
      </svg>

      <div className={`relative z-10 flex items-center justify-between gap-3 ${paddingClass}`}>
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white/12 ring-1 ring-white/20">
            <Icon className={`h-3.5 w-3.5 ${theme.eyebrowText}`} />
          </span>

          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 min-w-0 text-xs sm:text-[13px] leading-snug">
            <span className="font-display font-bold tracking-tight text-white whitespace-nowrap">
              {resolvedLabel}
            </span>
            {hasSecondary && (
              <>
                <span aria-hidden="true" className="text-white/40">·</span>
                <span className={`font-medium truncate max-w-[32ch] sm:max-w-[46ch] ${theme.eyebrowText}`}>
                  {affiliation}
                </span>
              </>
            )}
            {statusText && (
              <>
                <span aria-hidden="true" className="text-white/40">·</span>
                <span className="font-medium text-white/85 whitespace-nowrap">
                  {statusText}
                </span>
              </>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span
            className={`inline-flex items-center gap-1.5 text-[11px] font-semibold whitespace-nowrap ${theme.visibilityText}`}
          >
            <VisibilityIcon className="h-3 w-3 shrink-0" />
            <span className={size === 'compact' ? 'hidden sm:inline' : ''}>
              {resolvedVisibility}
            </span>
          </span>
        </div>
      </div>

      {children && <div className="relative z-10 px-4 pb-4 sm:px-6 sm:pb-5">{children}</div>}
    </div>
  );
}
