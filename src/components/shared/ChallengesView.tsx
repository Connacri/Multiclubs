import React, { useMemo } from 'react';
import { Award, CheckCircle2, Flame, Medal, Sparkles, Trophy, Users } from 'lucide-react';
import type { Member, PulseClubDatabase } from '../../types/pulseclub';
import { THEME_ASSETS } from '../../data/themeAssets';

interface ChallengesViewProps {
  db: PulseClubDatabase;
  activeMember?: Member;
  onClaimChallenge: (challengeId: string, title: string, pointsReward: number) => void;
}

interface ChallengeCard {
  id: string;
  title: string;
  description: string;
  progress: number;
  target: number;
  rewardPts: number;
  category: string;
}

export function ChallengesView({
  db,
  activeMember,
  onClaimChallenge,
}: ChallengesViewProps) {
  const memberId = activeMember?.id || db.members[0]?.id || 'guest';
  const claimedIds = useMemo(
    () => new Set(db.claimedChallenges?.[memberId] || []),
    [db.claimedChallenges, memberId]
  );

  const currentMonth = new Date().toISOString().slice(0, 7);

  const challenges = useMemo<ChallengeCard[]>(() => {
    const myMonthlyAttendance = db.attendance.filter(
      (a) => a.memberId === memberId && a.date.startsWith(currentMonth)
    ).length;
    const totalMyAttendance = db.attendance.filter((a) => a.memberId === memberId).length;
    const myOrders = (db.catalogOrders || []).filter(
      (o) => o.memberId === memberId || o.buyerName === activeMember?.fullName
    ).length;
    const referralsCount = Object.values(db.referredBy || {}).filter((code) =>
      code.startsWith('REF-')
    ).length;

    return [
      {
        id: `chg-regularite-${currentMonth}`,
        title: 'Assiduité Mensuelle',
        description: 'Cumulez 4 présences validées au club ce mois-ci.',
        progress: Math.min(4, Math.max(myMonthlyAttendance, totalMyAttendance > 0 ? 1 : 0)),
        target: 4,
        rewardPts: 60,
        category: 'Présences',
      },
      {
        id: `chg-multi-club-${currentMonth}`,
        title: 'Explorateur Multi-Clubs',
        description: 'Participez à 2 séances planifiées ou tournois du réseau.',
        progress: Math.min(
          2,
          db.events.filter((e) => e.registeredMemberIds.includes(memberId)).length
        ),
        target: 2,
        rewardPts: 80,
        category: 'Communauté',
      },
      {
        id: `chg-boutique-${currentMonth}`,
        title: 'Actif Boutique & Extras',
        description: 'Effectuez au moins 1 commande ou réservation via le catalogue.',
        progress: Math.min(1, myOrders),
        target: 1,
        rewardPts: 40,
        category: 'Catalogue',
      },
      {
        id: `chg-ambassadeur-${currentMonth}`,
        title: 'Ambassadeur PulseClub',
        description: 'Faites rejoindre 1 proche via un code de parrainage.',
        progress: Math.min(1, referralsCount),
        target: 1,
        rewardPts: 100,
        category: 'Parrainage',
      },
    ];
  }, [db, memberId, activeMember?.fullName, currentMonth]);

  const clubLeaderboard = useMemo(() => {
    const scores = db.clubs.map((club) => {
      const clubMembers = db.members.filter((m) => m.clubId === club.id);
      const clubAtt = db.attendance.filter((a) => a.clubId === club.id).length;
      const clubPts = clubMembers.reduce(
        (sum, m) => sum + (db.loyaltyPoints?.[m.id] || 0),
        0
      );
      const score = clubAtt * 20 + clubPts + clubMembers.length * 15;
      return {
        id: club.id,
        name: club.name,
        city: club.city,
        membersCount: clubMembers.length,
        attendanceCount: clubAtt,
        score,
      };
    });
    return scores.sort((a, b) => b.score - a.score);
  }, [db]);

  const memberLeaderboard = useMemo(() => {
    return db.members
      .map((m) => {
        const att = db.attendance.filter((a) => a.memberId === m.id).length;
        const pts = db.loyaltyPoints?.[m.id] || 0;
        return {
          id: m.id,
          name: m.fullName,
          clubName: db.clubs.find((c) => c.id === m.clubId)?.name || 'Club',
          points: pts + att * 15,
          attendance: att,
        };
      })
      .sort((a, b) => b.points - a.points)
      .slice(0, 6);
  }, [db]);

  const myPoints = db.loyaltyPoints?.[memberId] || 0;

  return (
    <div className="space-y-6">
      <div className="relative overflow-hidden rounded-3xl bg-[#073E46] p-6 text-white shadow-lg">
        <img
          src={THEME_ASSETS.challengesHero}
          alt="Podium et trophées PulseClub"
          referrerPolicy="no-referrer"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-55"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#0D0F11]/92 via-[#073E46]/80 to-[#073E46]/35" />
        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="max-w-xl">
            <p className="text-xs font-semibold uppercase tracking-widest text-[#F88324]">
              Défis Inter-Clubs
            </p>
            <h2 className="mt-1 text-2xl font-bold">
              Challenges &amp; classement mensuel
            </h2>
            <p className="mt-1 text-sm text-white/85">
              Relevez les défis du mois pour gagner des points fidélité et hisser votre club en tête.
            </p>
          </div>
          <div className="rounded-2xl bg-white/12 px-5 py-3 text-center backdrop-blur-sm border border-white/15">
            <div className="text-2xl font-extrabold text-[#F88324]">{myPoints} pts</div>
            <div className="text-[11px] uppercase tracking-wider text-white/80">
              Solde fidélité
            </div>
          </div>
        </div>
      </div>

      {/* Challenges Grid */}
      <div className="grid gap-4 md:grid-cols-2">
        {challenges.map((chg) => {
          const pct = Math.min(100, Math.round((chg.progress / chg.target) * 100));
          const done = chg.progress >= chg.target;
          const claimed = claimedIds.has(chg.id);
          return (
            <div
              key={chg.id}
              className="flex flex-col justify-between rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#073E46]/60">
                      {chg.category}
                    </span>
                    <h3 className="mt-0.5 text-lg font-bold text-[#073E46]">{chg.title}</h3>
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-xl bg-[#F88324]/20 px-2.5 py-1 text-xs font-extrabold text-[#073E46]">
                    <Sparkles className="h-3.5 w-3.5" />+{chg.rewardPts} pts
                  </span>
                </div>
                <p className="mt-1.5 text-sm text-slate-600">{chg.description}</p>

                <div className="mt-4">
                  <div className="mb-1 flex justify-between text-xs font-semibold text-slate-500">
                    <span>Progression</span>
                    <span>
                      {chg.progress} / {chg.target} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2.5 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        done ? 'bg-emerald-500' : 'bg-[#F88324]'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              </div>

              <div className="mt-4 flex justify-end">
                {claimed ? (
                  <span className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-50 px-3.5 py-2 text-xs font-bold text-emerald-700">
                    <CheckCircle2 className="h-4 w-4" />
                    Récompense réclamée
                  </span>
                ) : done ? (
                  <button
                    type="button"
                    onClick={() => onClaimChallenge(chg.id, chg.title, chg.rewardPts)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#F88324] px-4 py-2 text-xs font-bold text-[#073E46] shadow-sm transition hover:bg-[#e59933]"
                  >
                    <Award className="h-4 w-4" />
                    Réclamer +{chg.rewardPts} pts
                  </button>
                ) : (
                  <span className="inline-flex items-center gap-1.5 rounded-xl bg-slate-100 px-3 py-2 text-xs font-medium text-slate-500">
                    <Flame className="h-3.5 w-3.5 text-[#F88324]" />
                    En cours
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Leaderboards */}
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm">
          <div className="mb-4 flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#073E46]/10 text-[#073E46]">
              <Trophy className="h-5 w-5" />
            </div>
            <div>
              <h3 className="font-bold text-[#073E46]">Classement des clubs</h3>
              <p className="text-xs text-slate-500">Présences + fidélité cumulées</p>
            </div>
          </div>

          <div className="space-y-2.5">
            {clubLeaderboard.map((club, idx) => (
              <div
                key={club.id}
                className={`flex items-center justify-between rounded-2xl border px-4 py-3 ${
                  idx === 0
                    ? 'border-[#F88324]/60 bg-[#F88324]/10'
                    : 'border-slate-200 bg-slate-50/40'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`flex h-8 w-8 items-center justify-center rounded-full text-sm font-extrabold ${
                      idx === 0
                        ? 'bg-[#F88324] text-[#073E46]'
                        : idx === 1
                        ? 'bg-[#073E46] text-white'
                        : 'bg-slate-200 text-slate-700'
                    }`}
                  >
                    {idx + 1}
                  </div>
                  <div>
                    <div className="text-sm font-bold text-[#073E46]">{club.name}</div>
                    <div className="text-xs text-slate-500">
                      {club.city} · {club.membersCount} membre(s) · {club.attendanceCount} passage(s)
                    </div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-sm font-extrabold text-[#073E46]">{club.score}</div>
                  <div className="text-[11px] uppercase text-slate-400">score</div>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm">
          <div className="mb-4 flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#F88324]/20 text-[#073E46]">
              <Users className="h-5 w-5" />
            </div>
            <div>
              <h3 className="font-bold text-[#073E46]">Top membres du mois</h3>
              <p className="text-xs text-slate-500">Adhérents les plus engagés</p>
            </div>
          </div>

          <div className="space-y-2.5">
            {memberLeaderboard.map((m, idx) => (
              <div
                key={m.id}
                className={`flex items-center justify-between rounded-2xl border px-4 py-3 ${
                  m.id === memberId
                    ? 'border-[#073E46] bg-[#073E46]/5'
                    : 'border-slate-200 bg-white'
                }`}
              >
                <div className="flex items-center gap-3">
                  <Medal
                    className={`h-5 w-5 ${
                      idx === 0
                        ? 'text-amber-500'
                        : idx === 1
                        ? 'text-slate-400'
                        : idx === 2
                        ? 'text-orange-500'
                        : 'text-slate-300'
                    }`}
                  />
                  <div>
                    <div className="text-sm font-bold text-[#073E46]">
                      {m.name}{' '}
                      {m.id === memberId && (
                        <span className="text-[11px] font-semibold text-[#F88324]">(vous)</span>
                      )}
                    </div>
                    <div className="text-xs text-slate-500">
                      {m.clubName} · {m.attendance} présence(s)
                    </div>
                  </div>
                </div>
                <span className="text-sm font-extrabold text-[#073E46]">{m.points} pts</span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
