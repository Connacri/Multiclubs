import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Award,
  Building2,
  CalendarDays,
  CheckCircle2,
  Crown,
  Flame,
  Heart,
  ShieldCheck,
  Sparkles,
  Star,
  Trophy,
  Users,
} from 'lucide-react';
import type {
  AppRole,
  BadgeDefinition,
  Club,
  PulseClubDatabase,
} from '../../types/pulseclub';
import {
  LEVEL_THRESHOLDS,
  ROLE_BADGE_MAP,
  TIER_META,
  computeClubRank,
  computeCoachRank,
  computeMemberRank,
} from '../../utils/badges';
import { getClubLogo, getCoachAvatar, getMemberAvatar } from '../../utils/seasons';
import { useFirebase } from '../../contexts/FirebaseContext';
import { fetchAccessibleClubs } from '../../lib/firestoreSync';
import { EASE_SMOOTH } from './UiPrimitives';

function BadgeIcon({ iconKey, className }: { iconKey: BadgeDefinition['iconKey']; className?: string }) {
  switch (iconKey) {
    case 'shield':
      return <ShieldCheck className={className} />;
    case 'award':
      return <Award className={className} />;
    case 'star':
      return <Star className={className} />;
    case 'trophy':
      return <Trophy className={className} />;
    case 'flame':
      return <Flame className={className} />;
    case 'heart':
      return <Heart className={className} />;
    case 'users':
      return <Users className={className} />;
    case 'sparkles':
      return <Sparkles className={className} />;
    case 'calendar':
      return <CalendarDays className={className} />;
    case 'check':
      return <CheckCircle2 className={className} />;
    case 'crown':
      return <Crown className={className} />;
  }
}

function StarRow({ stars }: { stars: number }) {
  return (
    <span className="inline-flex items-center gap-0.5 tabular-nums">
      {[1, 2, 3, 4, 5].map((n) => (
        <Star
          key={n}
          className={`h-3.5 w-3.5 ${
            n <= Math.round(stars)
              ? 'fill-apricot-500 text-apricot-500'
              : 'text-petrol-200 dark:text-white/20'
          }`}
        />
      ))}
      <span className="ml-1 text-xs font-bold text-petrol-900 dark:text-white">
        {stars.toFixed(1)}
      </span>
    </span>
  );
}

interface BadgesViewProps {
  db: PulseClubDatabase;
  role: AppRole;
  activeMemberId?: string;
}

export function BadgesView({ db, role, activeMemberId }: BadgesViewProps) {
  const { user, authReady, isAdmin } = useFirebase();
  const [tab, setTab] = useState<'members' | 'coaches' | 'clubs' | 'levels'>('members');
  const [cloudClubs, setCloudClubs] = useState<Club[]>([]);
  const [clubsLoading, setClubsLoading] = useState(false);

  useEffect(() => {
    if (!authReady || !user) return;
    let active = true;
    setClubsLoading(true);
    void fetchAccessibleClubs(user, isAdmin, 50)
      .then((list) => {
        if (active && list.length > 0) setCloudClubs(list);
      })
      .catch(() => {
        // Keep local db.clubs if offline or quota exceeded.
      })
      .finally(() => {
        if (active) setClubsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [authReady, user, isAdmin]);

  const allClubs = useMemo(() => {
    const byId = new Map<string, Club>();
    db.clubs.forEach((c) => byId.set(c.id, c));
    cloudClubs.forEach((c) => {
      const existing = byId.get(c.id);
      byId.set(c.id, existing ? { ...existing, ...c, logoUrl: existing.logoUrl || c.logoUrl } : c);
    });
    return Array.from(byId.values());
  }, [db.clubs, cloudClubs]);

  const memberRanks = useMemo(
    () =>
      db.members
        .map((m) => ({ member: m, rank: computeMemberRank(db, m) }))
        .sort((a, b) => b.rank.xp - a.rank.xp),
    [db]
  );

  const coachRanks = useMemo(
    () =>
      (db.coaches || [])
        .map((c) => ({ coach: c, rank: computeCoachRank(db, c) }))
        .sort((a, b) => b.rank.xp - a.rank.xp),
    [db]
  );

  const clubRanks = useMemo(
    () =>
      allClubs
        .map((cl) => ({ club: cl, rank: computeClubRank(db, cl) }))
        .sort((a, b) => b.rank.xp - a.rank.xp),
    [db, allClubs]
  );

  const roleMeta = ROLE_BADGE_MAP[role];
  const focusedMember =
    (role === 'client' && activeMemberId
      ? memberRanks.find((x) => x.member.id === activeMemberId)
      : memberRanks[0]) || null;

  const clubMap = useMemo(
    () => Object.fromEntries(allClubs.map((c) => [c.id, c.name])),
    [allClubs]
  );

  return (
    <div className="space-y-6 w-full min-w-0">
      {/* Hero Rank Card */}
      <div className="card-petrol rounded-[28px] p-5 sm:p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="space-y-2 min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-apricot-400">
              <Crown className="h-4 w-4 shrink-0" />
              <span>Rôle actif : {roleMeta.badgeTitle} · {roleMeta.stars.toFixed(1)} ★</span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-white leading-tight">
              Badges, Étoiles &amp; <span className="text-apricot-400">Niveaux</span>
            </h1>
            <p className="text-sm text-white/80 max-w-2xl">
              Chaque rôle, adhérent, coach et club progresse grâce à son assiduité, sa vérification de dossier, ses tournois et la satisfaction du réseau.
            </p>
          </div>

          {focusedMember && (
            <div className="rounded-3xl bg-white/10 p-4 sm:p-5 min-w-0 sm:min-w-[270px] space-y-2.5 shrink-0">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <img
referrerPolicy="no-referrer"                     src={getMemberAvatar(focusedMember.member)}
                    alt={focusedMember.member.fullName}
                    className="h-11 w-11 shrink-0 rounded-full object-cover ring-2 ring-apricot-400"
                  />
                  <div className="min-w-0">
                    <p className="text-[11px] font-semibold text-white/70">
                      {role === 'client' ? 'Votre progression' : 'Top adhérent du réseau'}
                    </p>
                    <p className="font-display text-base font-bold text-white truncate">
                      {focusedMember.member.fullName}
                    </p>
                  </div>
                </div>
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-apricot-500 font-display text-xs font-extrabold text-petrol-950">
                  N{focusedMember.rank.level}
                </span>
              </div>
              <div className="h-2 w-full rounded-full bg-white/15 overflow-hidden">
                <div
                  className="h-full rounded-full bg-apricot-500 transition-all duration-500"
                  style={{ width: `${focusedMember.rank.progressPercent}%` }}
                />
              </div>
              <div className="flex items-center justify-between text-[11px] text-white/80 tabular-nums font-medium">
                <span>{focusedMember.rank.levelTitle}</span>
                <span>{focusedMember.rank.xp} / {focusedMember.rank.nextLevelXp} XP</span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Role Badges Summary Row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 min-w-0">
        {(['club', 'coach', 'client', 'visiteur'] as AppRole[]).map((r) => {
          const meta = ROLE_BADGE_MAP[r];
          const tier = TIER_META[meta.tier];
          return (
            <div
              key={r}
              className={`rounded-2xl p-4 ring-1 ${tier.ring} ${tier.bg} min-w-0`}
            >
              <p className="text-[11px] font-semibold opacity-75">{meta.label}</p>
              <p className={`font-display text-sm font-extrabold mt-0.5 truncate ${tier.text}`}>
                {meta.badgeTitle}
              </p>
              <div className="mt-2 flex items-center gap-1 text-xs font-bold tabular-nums">
                <Star className="h-3.5 w-3.5 fill-apricot-500 text-apricot-500" />
                <span>{meta.stars.toFixed(1)}</span>
                <span className="opacity-65">· {tier.label}</span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Tabs */}
      <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
        {[
          { id: 'members' as const, label: `Adhérents (${memberRanks.length})`, icon: Users },
          { id: 'coaches' as const, label: `Coachs (${coachRanks.length})`, icon: Award },
          { id: 'clubs' as const, label: `Clubs (${clubRanks.length})`, icon: Building2 },
          { id: 'levels' as const, label: 'Échelle des niveaux', icon: Crown },
        ].map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`inline-flex min-h-[42px] shrink-0 items-center gap-2 rounded-full px-4 text-xs font-bold whitespace-nowrap cursor-pointer transition-colors ${
                active
                  ? 'bg-petrol-800 text-white'
                  : 'bg-white border border-petrol-200 text-petrol-800 hover:bg-petrol-50 dark:bg-petrol-900 dark:text-slate-200 dark:border-white/10'
              }`}
            >
              <Icon className={`h-4 w-4 ${active ? 'text-apricot-400' : ''}`} />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* Members Ranking & Badges */}
      {tab === 'members' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 min-w-0">
          {memberRanks.map(({ member, rank }, idx) => {
            const tier = TIER_META[rank.tier];
            const earned = rank.badges.filter((b) => b.earned);
            return (
              <motion.article
                key={member.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.22, delay: Math.min(idx * 0.03, 0.18), ease: EASE_SMOOTH }}
                className="card-porcelain rounded-[26px] p-4 sm:p-5 space-y-3.5 min-w-0"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="relative shrink-0">
                      <img
referrerPolicy="no-referrer"                         src={getMemberAvatar(member)}
                        alt={member.fullName}
                        className="h-12 w-12 rounded-full object-cover ring-2 ring-petrol-100 dark:ring-white/15"
                      />
                      <span className={`absolute -bottom-1 -right-1 flex h-5 min-w-[20px] items-center justify-center rounded-full px-1 font-display text-[11px] font-extrabold ring-2 ring-white dark:ring-petrol-900 ${tier.bg} ${tier.text}`}>
                        N{rank.level}
                      </span>
                    </div>
                    <div className="min-w-0">
                      <p className="font-display text-base font-bold text-petrol-900 dark:text-white truncate">
                        {member.fullName}
                      </p>
                      <p className="text-xs text-petrol-600 dark:text-slate-300 truncate">
                        {(clubMap[member.clubId] || '').replace('PulseClub ', '')} · {rank.levelTitle}
                      </p>
                    </div>
                  </div>
                  <StarRow stars={rank.stars} />
                </div>

                <div className="space-y-1">
                  <div className="flex justify-between text-[11px] font-semibold text-petrol-700 dark:text-slate-300 tabular-nums">
                    <span>{earned.length}/{rank.badges.length} badges débloqués</span>
                    <span>{rank.xp} XP</span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-petrol-100 dark:bg-white/10 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-apricot-500"
                      style={{ width: `${rank.progressPercent}%` }}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  {rank.badges.map((b) => {
                    const bt = TIER_META[b.tier];
                    return (
                      <div
                        key={b.id}
                        title={b.description}
                        className={`flex items-center gap-2 rounded-xl px-2.5 py-2 text-[11px] min-w-0 ${
                          b.earned
                            ? `${bt.bg} ${bt.text} font-bold`
                            : 'bg-slate-100/80 text-slate-400 dark:bg-white/5 dark:text-slate-500'
                        }`}
                      >
                        <BadgeIcon iconKey={b.iconKey} className="h-3.5 w-3.5 shrink-0" />
                        <span className="truncate">{b.title}</span>
                      </div>
                    );
                  })}
                </div>
              </motion.article>
            );
          })}
        </div>
      )}

      {/* Coaches Badges */}
      {tab === 'coaches' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 min-w-0">
          {coachRanks.map(({ coach, rank }) => {
            const tier = TIER_META[rank.tier];
            return (
              <article
                key={coach.id}
                className="card-porcelain rounded-[26px] p-4 sm:p-5 space-y-3.5 min-w-0"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="relative shrink-0">
                      <img
referrerPolicy="no-referrer"                         src={getCoachAvatar(coach)}
                        alt={coach.name}
                        className="h-12 w-12 rounded-full object-cover ring-2 ring-apricot-400/70"
                      />
                      <span className={`absolute -bottom-1 -right-1 flex h-5 min-w-[20px] items-center justify-center rounded-full px-1 font-display text-[11px] font-extrabold ring-2 ring-white dark:ring-petrol-900 ${tier.bg} ${tier.text}`}>
                        N{rank.level}
                      </span>
                    </div>
                    <div className="min-w-0">
                      <p className="font-display text-base font-bold text-petrol-900 dark:text-white truncate">
                        {coach.name}
                      </p>
                      <p className="text-xs text-petrol-600 dark:text-slate-300 truncate">
                        {coach.specialties.join(' · ')}
                      </p>
                    </div>
                  </div>
                  <StarRow stars={rank.stars} />
                </div>

                <div className="flex flex-wrap gap-2">
                  {rank.badges.map((b) => {
                    const bt = TIER_META[b.tier];
                    return (
                      <span
                        key={b.id}
                        title={b.description}
                        className={`inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-[11px] font-bold ${
                          b.earned ? `${bt.bg} ${bt.text}` : 'bg-slate-100 text-slate-400 dark:bg-white/5'
                        }`}
                      >
                        <BadgeIcon iconKey={b.iconKey} className="h-3.5 w-3.5 shrink-0" />
                        {b.title}
                      </span>
                    );
                  })}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Clubs Badges */}
      {tab === 'clubs' && (
        clubRanks.length === 0 ? (
          <div className="card-porcelain rounded-[26px] p-8 text-center space-y-2">
            <Building2 className="mx-auto h-9 w-9 text-petrol-300 dark:text-white/25" />
            <p className="font-display text-base font-bold text-petrol-900 dark:text-white">
              {clubsLoading ? 'Chargement des clubs du réseau…' : 'Aucun club affiché pour le moment'}
            </p>
            <p className="text-xs text-petrol-600 dark:text-slate-300 max-w-md mx-auto">
              {clubsLoading
                ? 'Récupération des clubs validés et de leurs badges.'
                : 'Les clubs enregistrés et validés sur PulseClub apparaîtront ici avec leurs étoiles, niveaux et badges.'}
            </p>
          </div>
        ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 min-w-0">
          {clubRanks.map(({ club, rank }) => {
            const tier = TIER_META[rank.tier];
            return (
              <article
                key={club.id}
                className="card-porcelain rounded-[26px] p-5 space-y-4 min-w-0"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3 min-w-0">
                    <img
referrerPolicy="no-referrer"                       src={getClubLogo(club)}
                      alt={`Logo ${club.name}`}
                      className="h-12 w-12 shrink-0 rounded-full border border-petrol-200 bg-white object-cover shadow-xs"
                    />
                    <div className="min-w-0">
                      <span className={`inline-block rounded-lg px-2 py-0.5 text-[11px] font-bold ${tier.bg} ${tier.text}`}>
                        Niveau {rank.level} · {rank.levelTitle}
                      </span>
                      <h3 className="mt-1 font-display text-base font-bold text-petrol-900 dark:text-white truncate">
                        {club.name}
                      </h3>
                      <p className="text-xs text-petrol-600 dark:text-slate-300 truncate">{club.city}</p>
                    </div>
                  </div>
                  <StarRow stars={rank.stars} />
                </div>

                <div className="space-y-1.5">
                  {rank.badges.map((b) => {
                    const bt = TIER_META[b.tier];
                    return (
                      <div
                        key={b.id}
                        className={`flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-xs ${
                          b.earned
                            ? `${bt.bg} ${bt.text} font-bold`
                            : 'bg-slate-100 text-slate-400 dark:bg-white/5'
                        }`}
                      >
                        <span className="flex items-center gap-2 min-w-0">
                          <BadgeIcon iconKey={b.iconKey} className="h-3.5 w-3.5 shrink-0" />
                          <span className="truncate">{b.title}</span>
                        </span>
                        <span className="font-mono text-[11px] shrink-0">{b.progressLabel}</span>
                      </div>
                    );
                  })}
                </div>
              </article>
            );
          })}
        </div>
        )
      )}

      {/* Levels Reference */}
      {tab === 'levels' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 min-w-0">
          {LEVEL_THRESHOLDS.map((lvl) => {
            const tier = TIER_META[lvl.tier];
            return (
              <div
                key={lvl.level}
                className={`rounded-3xl p-5 ring-1 ${tier.ring} ${tier.bg} space-y-2`}
              >
                <div className="flex items-center justify-between">
                  <span className={`font-display text-2xl font-extrabold tabular-nums ${tier.text}`}>
                    N{lvl.level}
                  </span>
                  <Crown className={`h-5 w-5 ${tier.text}`} />
                </div>
                <p className={`font-display text-base font-bold ${tier.text}`}>{lvl.title}</p>
                <p className="font-mono text-xs tabular-nums opacity-80">
                  {lvl.minXp} – {lvl.level === 5 ? '∞' : lvl.maxXp} XP
                </p>
                <p className="text-[11px] opacity-75">
                  Palier {tier.label} · Étoiles &amp; visibilité officielle
                </p>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
