import { useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Flame,
  Gift,
  Share2,
  Sparkles,
  Ticket,
  Users,
} from 'lucide-react';
import type {
  LoyaltyRewardRecord,
  Member,
  PulseClubDatabase,
} from '../../types/pulseclub';
import { QrBadge } from './UiPrimitives';
import { THEME_ASSETS } from '../../data/themeAssets';

interface RewardDef {
  id: string;
  title: string;
  description: string;
  pointsCost: number;
}

const LOYALTY_REWARDS: RewardDef[] = [
  {
    id: 'rew-drink',
    title: 'Boisson Électrolytes offerte',
    description: 'Au bar accueil de n’importe quel club du réseau.',
    pointsCost: 120,
  },
  {
    id: 'rew-padel',
    title: 'Location raquette Padel gratuite',
    description: 'Valable pour 1 session avec tube de balles inclus.',
    pointsCost: 180,
  },
  {
    id: 'rew-session',
    title: '1 Séance invité offerte',
    description: 'Invitez un ami pour découvrir votre club favori.',
    pointsCost: 220,
  },
  {
    id: 'rew-discount',
    title: 'Réduction -15% Boutique / Catalogue',
    description: 'Valable sur votre prochain pack ou équipement.',
    pointsCost: 300,
  },
];

export function computeMemberLoyaltyBalance(
  db: PulseClubDatabase,
  memberId: string
): {
  earnedFromAttendance: number;
  streakCount: number;
  streakBonus: number;
  earnedFromOrders: number;
  bonus: number;
  spent: number;
  balance: number;
} {
  const memberAtt = db.attendance
    .filter((a) => a.memberId === memberId)
    .sort((a, b) => `${b.date} ${b.checkInTime}`.localeCompare(`${a.date} ${a.checkInTime}`));

  const presentCount = memberAtt.filter((a) => a.status === 'present').length;
  let streakCount = 0;
  for (const rec of memberAtt) {
    if (rec.status === 'present') {
      streakCount += 1;
    } else if (rec.status === 'absent') {
      break;
    }
  }
  const streakBonus = Math.floor(streakCount / 3) * 25;
  const earnedFromAttendance = presentCount * 15;
  const earnedFromOrders = (db.catalogOrders || [])
    .filter((o) => o.memberId === memberId)
    .reduce((sum, o) => sum + (o.pointsEarned || 0), 0);
  const bonus = db.loyaltyPoints?.[memberId] || 0;
  const spent = (db.redeemedRewards || [])
    .filter((r) => r.memberId === memberId)
    .reduce((sum, r) => sum + r.pointsCost, 0);
  return {
    earnedFromAttendance,
    streakCount,
    streakBonus,
    earnedFromOrders,
    bonus,
    spent,
    balance: Math.max(0, earnedFromAttendance + streakBonus + earnedFromOrders + bonus - spent),
  };
}

export function LoyaltyPanel({
  db,
  member,
  onApplyReferral,
  onRedeemReward,
  onToast,
}: {
  db: PulseClubDatabase;
  member: Member;
  onApplyReferral: (memberId: string, referralCode: string) => { ok: boolean; message: string };
  onRedeemReward: (memberId: string, title: string, pointsCost: number) => LoyaltyRewardRecord | null;
  onToast: (msg: string, tone?: 'success' | 'info' | 'error') => void;
}) {
  const [referralInput, setReferralInput] = useState('');
  const [copied, setCopied] = useState(false);

  const stats = useMemo(
    () => computeMemberLoyaltyBalance(db, member.id),
    [db, member.id]
  );

  const myReferralCode = `PARRAIN-${member.memberCode}`;
  const alreadyReferred = Boolean(db.referredBy?.[member.id]);
  const myRewards = (db.redeemedRewards || []).filter((r) => r.memberId === member.id);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(myReferralCode);
      setCopied(true);
      onToast(`Code de parrainage ${myReferralCode} copié !`, 'success');
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      onToast(`Code : ${myReferralCode}`, 'info');
    }
  };

  const handleSubmitReferral = (e: React.FormEvent) => {
    e.preventDefault();
    if (!referralInput.trim()) return;
    const res = onApplyReferral(member.id, referralInput.trim().toUpperCase());
    onToast(res.message, res.ok ? 'success' : 'error');
    if (res.ok) setReferralInput('');
  };

  return (
    <div className="space-y-5">
      {/* Points Summary & Referral Card */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="relative overflow-hidden lg:col-span-5 card-petrol rounded-[24px] p-5 space-y-3 text-white">
          <img
            src={THEME_ASSETS.loyaltyRewards}
            alt="Cadeaux et récompenses fidélité PulseClub"
            referrerPolicy="no-referrer"
            className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-35"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-[#111324]/92 via-[#1E223D]/80 to-[#1E223D]/35" />
          <div className="relative flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-apricot-300">
              <Sparkles className="h-4 w-4" />
              Solde Fidélité
            </span>
            <Gift className="h-5 w-5 text-apricot-400" />
          </div>
          <p className="relative font-display text-4xl font-extrabold font-mono tabular-nums">
            {stats.balance} <span className="text-base font-bold text-apricot-300">pts</span>
          </p>
          {stats.streakCount > 0 && (
            <p className="inline-flex items-center gap-1.5 rounded-full bg-white/12 px-3 py-1 text-[11px] font-semibold text-apricot-200 w-fit">
              <Flame className="h-3.5 w-3.5 text-apricot-400" />
              Série active : {stats.streakCount} présence{stats.streakCount > 1 ? 's' : ''} consécutive{stats.streakCount > 1 ? 's' : ''}
              {stats.streakBonus > 0 ? ` (+${stats.streakBonus} pts bonus)` : ' (bonus dès 3)'}
            </p>
          )}
          <div className="grid grid-cols-4 gap-2 pt-2 border-t border-white/15 text-[11px] text-white/80">
            <div>
              <p className="text-white/60">Présences</p>
              <p className="font-mono font-bold text-white">+{stats.earnedFromAttendance}</p>
            </div>
            <div>
              <p className="text-white/60">Série</p>
              <p className="font-mono font-bold text-apricot-300">+{stats.streakBonus}</p>
            </div>
            <div>
              <p className="text-white/60">Achats</p>
              <p className="font-mono font-bold text-white">+{stats.earnedFromOrders}</p>
            </div>
            <div>
              <p className="text-white/60">Bonus</p>
              <p className="font-mono font-bold text-white">+{stats.bonus}</p>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 card-porcelain rounded-[24px] p-5 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h3 className="font-display text-base font-bold text-petrol-900 dark:text-white flex items-center gap-2">
                <Share2 className="h-4 w-4 text-apricot-600" />
                Programme de parrainage
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Partagez votre code : vous et votre filleul gagnez <strong>+150 points</strong>.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 rounded-2xl bg-petrol-50/80 p-3 dark:bg-white/5">
            <span className="font-mono text-sm font-bold text-petrol-900 dark:text-white flex-1 min-w-0 truncate">
              {myReferralCode}
            </span>
            <button
              type="button"
              onClick={() => void handleCopy()}
              className="inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-full bg-petrol-800 px-4 text-xs font-bold text-white hover:bg-petrol-700 cursor-pointer"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5 text-apricot-400" />}
              <span>{copied ? 'Copié' : 'Copier'}</span>
            </button>
          </div>

          {!alreadyReferred ? (
            <form onSubmit={handleSubmitReferral} className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={referralInput}
                onChange={(e) => setReferralInput(e.target.value)}
                placeholder="Saisir le code parrain d’un ami…"
                className="field-input flex-1 font-mono text-xs"
              />
              <button
                type="submit"
                className="btn-amber min-h-[42px] shrink-0 rounded-full bg-apricot-500 px-5 text-xs font-bold text-petrol-950 cursor-pointer"
              >
                Valider (+150 pts)
              </button>
            </form>
          ) : (
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
              <Users className="h-4 w-4" />
              Parrainage activé via {db.referredBy?.[member.id]} (+150 pts crédités).
            </p>
          )}
        </div>
      </div>

      {/* Rewards Grid */}
      <div className="space-y-3">
        <h3 className="font-display text-base font-bold text-petrol-900 dark:text-white">
          Récompenses échangeables
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {LOYALTY_REWARDS.map((rew) => {
            const canAfford = stats.balance >= rew.pointsCost;
            return (
              <div
                key={rew.id}
                className="card-porcelain rounded-[22px] p-4 flex items-center justify-between gap-4"
              >
                <div className="min-w-0 space-y-1">
                  <p className="font-display text-sm font-bold text-petrol-900 dark:text-white">
                    {rew.title}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {rew.description}
                  </p>
                  <span className="inline-flex items-center gap-1 font-mono text-xs font-bold text-apricot-700 dark:text-apricot-300">
                    <Sparkles className="h-3 w-3" />
                    {rew.pointsCost} pts
                  </span>
                </div>
                <button
                  type="button"
                  disabled={!canAfford}
                  onClick={() => {
                    const rec = onRedeemReward(member.id, rew.title, rew.pointsCost);
                    if (rec) {
                      onToast(`Bon échangé : ${rec.code} (${rew.title})`, 'success');
                    } else {
                      onToast('Points insuffisants pour cette récompense.', 'error');
                    }
                  }}
                  className={`min-h-[40px] shrink-0 rounded-full px-4 text-xs font-bold cursor-pointer whitespace-nowrap ${
                    canAfford
                      ? 'btn-amber bg-apricot-500 text-petrol-950'
                      : 'bg-slate-200 text-slate-500 cursor-not-allowed dark:bg-white/10 dark:text-slate-500'
                  }`}
                >
                  Échanger
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Redeemed vouchers */}
      {myRewards.length > 0 && (
        <div className="space-y-3">
          <h3 className="font-display text-sm font-bold text-petrol-900 dark:text-white flex items-center gap-1.5">
            <Ticket className="h-4 w-4 text-apricot-600" />
            Mes bons fidélité actifs ({myRewards.length})
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {myRewards.map((r) => (
              <div
                key={r.id}
                className="card-porcelain rounded-[20px] p-3.5 flex flex-wrap items-center justify-between gap-3"
              >
                <div className="min-w-0 space-y-1">
                  <p className="font-display text-sm font-bold text-petrol-900 dark:text-white truncate">
                    {r.title}
                  </p>
                  <p className="font-mono text-xs text-apricot-700 dark:text-apricot-300 font-bold">
                    {r.code}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    -{r.pointsCost} pts
                  </p>
                </div>
                <QrBadge code={r.code} size={116} />
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
