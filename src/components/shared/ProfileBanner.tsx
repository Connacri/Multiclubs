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
  glowColor: string;
  crestBg: string;
  eyebrowText: string;
  motifPrimary: string;
  motifSecondary: string;
  motifStroke: string;
  diamondColor: string;
  defaultLabel: string;
  icon: React.ComponentType<{ className?: string }>;
}

const BANNER_THEMES: Record<ProfileBannerTone, BannerThemeConfig> = {
  club: {
    gradient: 'bg-gradient-to-r from-[#0D0F11] via-[#073E46] to-[#2F3660]',
    accentBar: 'from-apricot-300 via-apricot-500 to-apricot-300',
    glowColor: 'rgba(248, 131, 36, 0.28)',
    crestBg: 'bg-apricot-400/18 ring-apricot-300/40',
    eyebrowText: 'text-apricot-200',
    motifPrimary: 'rgba(248, 131, 36, 0.18)',
    motifSecondary: 'rgba(230, 213, 183, 0.08)',
    motifStroke: 'rgba(230, 213, 183, 0.26)',
    diamondColor: 'bg-apricot-500',
    defaultLabel: 'Club sportif',
    icon: Building2,
  },
  coach: {
    gradient: 'bg-gradient-to-r from-[#062328] via-[#095863] to-[#3B4270]',
    accentBar: 'from-apricot-200 via-petrol-300 to-apricot-500',
    glowColor: 'rgba(230, 213, 183, 0.22)',
    crestBg: 'bg-apricot-300/18 ring-apricot-200/40',
    eyebrowText: 'text-apricot-200',
    motifPrimary: 'rgba(230, 213, 183, 0.15)',
    motifSecondary: 'rgba(248, 131, 36, 0.08)',
    motifStroke: 'rgba(230, 213, 183, 0.26)',
    diamondColor: 'bg-apricot-300',
    defaultLabel: 'Coach rattaché',
    icon: Users,
  },
  coach_indep: {
    gradient: 'bg-gradient-to-r from-[#1B1E36] via-[#2E2A44] to-[#6E2A16]',
    accentBar: 'from-apricot-300 via-apricot-500 to-apricot-200',
    glowColor: 'rgba(248, 131, 36, 0.30)',
    crestBg: 'bg-apricot-500/20 ring-apricot-300/45',
    eyebrowText: 'text-apricot-200',
    motifPrimary: 'rgba(248, 131, 36, 0.20)',
    motifSecondary: 'rgba(230, 213, 183, 0.08)',
    motifStroke: 'rgba(230, 213, 183, 0.28)',
    diamondColor: 'bg-apricot-500',
    defaultLabel: 'Coach indépendant',
    icon: Briefcase,
  },
  client: {
    gradient: 'bg-gradient-to-r from-[#062328] via-[#073E46] to-[#0B7F8C]',
    accentBar: 'from-apricot-300 via-apricot-400 to-apricot-200',
    glowColor: 'rgba(248, 131, 36, 0.22)',
    crestBg: 'bg-apricot-300/18 ring-apricot-200/35',
    eyebrowText: 'text-apricot-200',
    motifPrimary: 'rgba(230, 213, 183, 0.14)',
    motifSecondary: 'rgba(248, 131, 36, 0.10)',
    motifStroke: 'rgba(230, 213, 183, 0.24)',
    diamondColor: 'bg-apricot-400',
    defaultLabel: 'Adhérent',
    icon: UserCheck,
  },
  admin: {
    gradient: 'bg-gradient-to-r from-[#0C0E1C] via-[#073E46] to-[#095863]',
    accentBar: 'from-apricot-300 via-apricot-500 to-petrol-400',
    glowColor: 'rgba(248, 131, 36, 0.26)',
    crestBg: 'bg-apricot-500/20 ring-apricot-400/45',
    eyebrowText: 'text-apricot-200',
    motifPrimary: 'rgba(248, 131, 36, 0.19)',
    motifSecondary: 'rgba(230, 213, 183, 0.08)',
    motifStroke: 'rgba(230, 213, 183, 0.24)',
    diamondColor: 'bg-apricot-500',
    defaultLabel: 'Administrateur',
    icon: ShieldCheck,
  },
  visiteur: {
    gradient: 'bg-gradient-to-r from-[#1A1D33] via-[#095863] to-[#3B426C]',
    accentBar: 'from-apricot-200 via-petrol-300 to-apricot-400',
    glowColor: 'rgba(230, 213, 183, 0.18)',
    crestBg: 'bg-apricot-200/15 ring-apricot-200/30',
    eyebrowText: 'text-apricot-100',
    motifPrimary: 'rgba(230, 213, 183, 0.12)',
    motifSecondary: 'rgba(248, 131, 36, 0.08)',
    motifStroke: 'rgba(230, 213, 183, 0.20)',
    diamondColor: 'bg-apricot-300',
    defaultLabel: 'Visiteur',
    icon: Eye,
  },
  extra: {
    gradient: 'bg-gradient-to-r from-[#073E46] via-[#3A2838] to-[#7A2F14]',
    accentBar: 'from-apricot-300 via-apricot-500 to-apricot-200',
    glowColor: 'rgba(248, 131, 36, 0.28)',
    crestBg: 'bg-apricot-400/20 ring-apricot-300/40',
    eyebrowText: 'text-apricot-200',
    motifPrimary: 'rgba(248, 131, 36, 0.18)',
    motifSecondary: 'rgba(230, 213, 183, 0.08)',
    motifStroke: 'rgba(230, 213, 183, 0.24)',
    diamondColor: 'bg-apricot-400',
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
  /** Secondary affiliation / context (e.g. "PulseClub Centre · Alger") */
  affiliation?: string;
  /** Optional extra short note displayed after a typographic separator (e.g. "Actif", "Disponible") */
  statusText?: string;
  /** Explicitly marks the profile banner as public or private */
  visibility: ProfileBannerVisibility;
  /** Custom visibility copy when needed */
  visibilityLabel?: string;
  /** `strip` = sleek banner band; `hero` = taller decorated profile banner; `compact` = card-header ribbon */
  size?: 'strip' | 'hero' | 'compact';
  className?: string;
  children?: React.ReactNode;
}

/**
 * Decorated top banner ribbon framing every PulseClub public and private profile
 * label with role crest, athletic geometric motif, accent gradient rule, and
 * explicit public/private seal.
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
        ? 'px-4 py-3 sm:px-6 sm:py-3.5'
        : 'px-4 py-2.5 sm:px-5';

  const crestSizeClass =
    size === 'compact'
      ? 'h-6 w-6 rounded-lg'
      : size === 'hero'
        ? 'h-8 w-8 rounded-xl'
        : 'h-7 w-7 rounded-lg';

  const iconSizeClass =
    size === 'compact' ? 'h-3.5 w-3.5' : size === 'hero' ? 'h-4 w-4' : 'h-3.5 w-3.5';

  const accentHeightClass = size === 'hero' ? 'h-[4px]' : 'h-[3px]';

  const visibilitySealClass =
    visibility === 'public'
      ? 'bg-emerald-400/15 text-emerald-100 ring-1 ring-emerald-300/35'
      : 'bg-amber-400/15 text-amber-100 ring-1 ring-amber-300/35';

  const hasSecondary = Boolean(
    affiliation && affiliation.trim() && affiliation.trim() !== resolvedLabel
  );

  return (
    <div
      className={`relative overflow-hidden text-white ${theme.gradient} border-b border-white/15 ${className}`}
      role="region"
      aria-label={`${resolvedLabel} — ${resolvedVisibility}`}
    >
      {/* Top decorated gradient accent hairline */}
      <div
        aria-hidden="true"
        className={`${accentHeightClass} w-full bg-gradient-to-r ${theme.accentBar}`}
      />

      {/* Soft ambient accent sheen */}
      <div
        aria-hidden="true"
        className="pc-aura-animate pointer-events-none absolute -top-10 -left-10 h-28 w-44 rounded-full blur-2xl"
        style={{ background: theme.glowColor }}
      />

      {/* Fine diagonal woven ribbon texture + geometric athletic chevrons */}
      <svg
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 right-0 h-full w-56 sm:w-80 opacity-95"
        viewBox="0 0 320 68"
        fill="none"
        preserveAspectRatio="none"
      >
        <path d="M168 0L320 0L320 68L116 68Z" fill={theme.motifPrimary} />
        <path d="M226 0L320 0L320 68L182 68Z" fill={theme.motifSecondary} />
        <path d="M274 0L320 0L320 68L244 68Z" fill={theme.motifSecondary} />
        <path d="M150 0L98 68" stroke={theme.motifStroke} strokeWidth="1.25" />
        <path d="M196 0L144 68" stroke="rgba(255,255,255,0.12)" strokeWidth="1" />
        <path d="M242 0L190 68" stroke="rgba(255,255,255,0.08)" strokeWidth="1" />
        <path d="M126 16L142 34L126 52" stroke={theme.motifStroke} strokeWidth="1.25" />
        <path d="M138 16L154 34L138 52" stroke="rgba(255,255,255,0.14)" strokeWidth="1" />
      </svg>

      {/* Main Banner Content Row */}
      <div className={`relative z-10 flex ${size === 'hero' ? 'flex-wrap sm:flex-nowrap' : ''} items-center justify-between gap-2.5 sm:gap-3 ${paddingClass}`}>
        <div className="flex items-center gap-2.5 min-w-0">
          <span
            className={`flex shrink-0 items-center justify-center ring-1 backdrop-blur-xs shadow-xs ${crestSizeClass} ${theme.crestBg}`}
          >
            <Icon className={`${iconSizeClass} ${theme.eyebrowText}`} />
          </span>

          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 min-w-0 leading-snug">
            <span className="inline-flex items-center gap-1.5 min-w-0">
              <span
                aria-hidden="true"
                className={`h-1.5 w-1.5 shrink-0 rotate-45 ${theme.diamondColor}`}
              />
              <span
                className={`font-display font-extrabold tracking-tight text-white whitespace-nowrap ${
                  size === 'hero'
                    ? 'text-[13px] sm:text-sm'
                    : size === 'compact'
                      ? 'text-[11px] sm:text-xs'
                      : 'text-xs sm:text-[13px]'
                }`}
              >
                {resolvedLabel}
              </span>
            </span>

            {hasSecondary && (
              <>
                <span aria-hidden="true" className="text-white/40 text-xs">
                  ·
                </span>
                <span
                  className={`font-medium ${
                    size === 'hero'
                      ? 'text-xs break-words'
                      : size === 'compact'
                        ? 'text-[11px] truncate max-w-[24ch] sm:max-w-[44ch]'
                        : 'text-xs truncate max-w-[24ch] sm:max-w-[44ch]'
                  } ${theme.eyebrowText}`}
                >
                  {affiliation}
                </span>
              </>
            )}

            {statusText && (
              <>
                <span aria-hidden="true" className="text-white/40 text-xs">
                  ·
                </span>
                <span
                  className={`font-medium text-white/90 whitespace-nowrap ${
                    size === 'compact' ? 'text-[11px]' : 'text-xs'
                  }`}
                >
                  {statusText}
                </span>
              </>
            )}
          </div>
        </div>

        <div className="flex items-center shrink-0">
          <span
            className={`inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-[10px] sm:text-[11px] font-bold tracking-wide whitespace-nowrap backdrop-blur-xs ${visibilitySealClass}`}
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
