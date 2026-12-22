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
    gradient: 'bg-gradient-to-r from-[#0b2f39] via-[#124a59] to-[#1a6271]',
    accentBar: 'from-apricot-300 via-apricot-500 to-teal-300',
    glowColor: 'rgba(245, 170, 70, 0.24)',
    crestBg: 'bg-apricot-400/15 ring-apricot-300/35',
    eyebrowText: 'text-apricot-200',
    motifPrimary: 'rgba(245, 170, 70, 0.16)',
    motifSecondary: 'rgba(255, 255, 255, 0.06)',
    motifStroke: 'rgba(251, 224, 188, 0.22)',
    diamondColor: 'bg-apricot-400',
    defaultLabel: 'Club sportif',
    icon: Building2,
  },
  coach: {
    gradient: 'bg-gradient-to-r from-[#102940] via-[#193e5c] to-[#1b5a69]',
    accentBar: 'from-emerald-300 via-teal-300 to-sky-300',
    glowColor: 'rgba(52, 211, 153, 0.22)',
    crestBg: 'bg-emerald-400/15 ring-emerald-300/35',
    eyebrowText: 'text-emerald-200',
    motifPrimary: 'rgba(110, 231, 183, 0.15)',
    motifSecondary: 'rgba(255, 255, 255, 0.06)',
    motifStroke: 'rgba(167, 243, 208, 0.22)',
    diamondColor: 'bg-emerald-300',
    defaultLabel: 'Coach rattaché',
    icon: Users,
  },
  coach_indep: {
    gradient: 'bg-gradient-to-r from-[#182f39] via-[#2b4851] to-[#68431c]',
    accentBar: 'from-apricot-200 via-apricot-500 to-amber-300',
    glowColor: 'rgba(247, 183, 98, 0.26)',
    crestBg: 'bg-apricot-400/18 ring-apricot-300/40',
    eyebrowText: 'text-apricot-200',
    motifPrimary: 'rgba(247, 183, 98, 0.18)',
    motifSecondary: 'rgba(255, 255, 255, 0.06)',
    motifStroke: 'rgba(253, 230, 138, 0.24)',
    diamondColor: 'bg-apricot-300',
    defaultLabel: 'Coach indépendant',
    icon: Briefcase,
  },
  client: {
    gradient: 'bg-gradient-to-r from-[#0b312f] via-[#104944] to-[#1a625a]',
    accentBar: 'from-emerald-300 via-apricot-300 to-teal-300',
    glowColor: 'rgba(110, 231, 183, 0.20)',
    crestBg: 'bg-emerald-300/15 ring-emerald-200/35',
    eyebrowText: 'text-emerald-200',
    motifPrimary: 'rgba(167, 243, 208, 0.15)',
    motifSecondary: 'rgba(245, 170, 70, 0.07)',
    motifStroke: 'rgba(209, 250, 229, 0.22)',
    diamondColor: 'bg-emerald-300',
    defaultLabel: 'Adhérent',
    icon: UserCheck,
  },
  admin: {
    gradient: 'bg-gradient-to-r from-[#071a21] via-[#0f303b] to-[#1b4b5a]',
    accentBar: 'from-apricot-300 via-apricot-500 to-petrol-400',
    glowColor: 'rgba(245, 170, 70, 0.24)',
    crestBg: 'bg-apricot-500/18 ring-apricot-400/40',
    eyebrowText: 'text-apricot-200',
    motifPrimary: 'rgba(245, 170, 70, 0.17)',
    motifSecondary: 'rgba(255, 255, 255, 0.06)',
    motifStroke: 'rgba(251, 224, 188, 0.22)',
    diamondColor: 'bg-apricot-400',
    defaultLabel: 'Administrateur',
    icon: ShieldCheck,
  },
  visiteur: {
    gradient: 'bg-gradient-to-r from-[#182a35] via-[#243c4a] to-[#345160]',
    accentBar: 'from-slate-200 via-teal-300 to-apricot-300',
    glowColor: 'rgba(226, 237, 241, 0.16)',
    crestBg: 'bg-white/12 ring-white/25',
    eyebrowText: 'text-slate-200',
    motifPrimary: 'rgba(226, 237, 241, 0.12)',
    motifSecondary: 'rgba(245, 170, 70, 0.07)',
    motifStroke: 'rgba(255, 255, 255, 0.18)',
    diamondColor: 'bg-apricot-300',
    defaultLabel: 'Visiteur',
    icon: Eye,
  },
  extra: {
    gradient: 'bg-gradient-to-r from-[#232b36] via-[#463624] to-[#6a481e]',
    accentBar: 'from-apricot-300 via-amber-400 to-orange-300',
    glowColor: 'rgba(251, 191, 36, 0.22)',
    crestBg: 'bg-amber-400/16 ring-amber-300/38',
    eyebrowText: 'text-apricot-200',
    motifPrimary: 'rgba(251, 191, 36, 0.16)',
    motifSecondary: 'rgba(255, 255, 255, 0.06)',
    motifStroke: 'rgba(253, 230, 138, 0.22)',
    diamondColor: 'bg-amber-300',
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
        className="pointer-events-none absolute -top-10 -left-10 h-28 w-44 rounded-full blur-2xl"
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
