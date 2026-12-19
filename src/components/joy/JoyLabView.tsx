import { useEffect, useState } from 'react';
import { Gift, HeartHandshake, QrCode, Sparkles } from 'lucide-react';
import type { Club, Member, PulseClubDatabase } from '../../types/pulseclub';
import {
  computeOxytocinProgress,
  type JoyLabState,
  type MomentumPrize,
} from '../../utils/joyLab';
import { GuerrillaQrPanel } from './GuerrillaQrPanel';
import { MomentumWheelModal } from './MomentumWheelModal';
import { OxytocinJukeboxPanel } from './OxytocinJukeboxPanel';
import { ZeigarnikFreshStartCard } from './ZeigarnikFreshStartCard';
import { THEME_ASSETS } from '../../data/themeAssets';

export function JoyLabView({
  db,
  activeMember,
  club,
  karmaAndPings,
  isStaff,
  joyState,
  jukeboxVotes,
  seasonVotes,
  onSelectIntention,
  onPrizeWon,
  onUnlockSpot,
  onVoteJukebox,
  onVoteSeason,
  initialSection,
}: {
  db: PulseClubDatabase;
  activeMember?: Member;
  club?: Club;
  karmaAndPings: number;
  isStaff: boolean;
  joyState: JoyLabState;
  jukeboxVotes: Record<string, number>;
  seasonVotes: Record<string, number>;
  onSelectIntention: (id: string) => void;
  onPrizeWon: (prize: MomentumPrize) => void;
  onUnlockSpot: (spotId: string) => void;
  onVoteJukebox: (trackId: string) => void;
  onVoteSeason: (themeId: string) => void;
  initialSection?: 'overview' | 'guerrilla' | 'jukebox';
}) {
  const [section, setSection] = useState<'overview' | 'guerrilla' | 'jukebox'>(
    initialSection || 'overview'
  );
  const [wheelOpen, setWheelOpen] = useState(false);

  useEffect(() => {
    if (initialSection) setSection(initialSection);
  }, [initialSection]);

  const memberVisits = activeMember
    ? db.attendance.filter((a) => a.memberId === activeMember.id && a.status === 'present').length
    : 0;
  const canSpinToday = joyState.lastSpinDate !== new Date().toISOString().slice(0, 10);

  const oxytocin = computeOxytocinProgress({
    club: club || db.clubs[0],
    member: activeMember,
    attendance: db.attendance,
    karmaAndPings,
    guerrillaUnlocks: joyState.unlockedSpotIds.length,
  });

  return (
    <div className="space-y-5">
      <div className="relative overflow-hidden flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-apricot-200/80 bg-[#14404E] p-4 sm:p-5 text-white shadow-md">
        <img
          src={THEME_ASSETS.joyWheel}
          alt="Roue d’Élan et célébration PulseClub"
          referrerPolicy="no-referrer"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-40"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#0B242C]/92 via-[#14404E]/80 to-[#14404E]/40" />
        <div className="relative max-w-xl">
          <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#F5AA46]">
            <Sparkles className="h-3.5 w-3.5" />
            Science du Plaisir · 2024–2025
          </p>
          <h3 className="mt-0.5 font-display text-lg sm:text-xl font-extrabold text-white">
            6 moteurs de joie intrinsèque (Dopamine, Ocytocine, Sérotonine, Endorphines)
          </h3>
        </div>
        <button
          type="button"
          onClick={() => setWheelOpen(true)}
          className="relative inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#F5AA46] px-5 text-xs font-extrabold text-[#14404E] shadow-sm hover:bg-[#F7B762] cursor-pointer"
        >
          <Gift className="h-4 w-4" />
          <span>{canSpinToday ? 'Lancer la Roue d’Élan' : 'Revoir mon cadeau du jour'}</span>
        </button>
      </div>

      {/* Sub-navigation */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'overview' as const, label: 'Fresh Start & Zeigarnik', icon: Sparkles },
          { id: 'guerrilla' as const, label: 'QR Guerrilla (6)', icon: QrCode },
          { id: 'jukebox' as const, label: 'Ocytocine & Jukebox', icon: HeartHandshake },
        ].map((item) => {
          const Icon = item.icon;
          const active = section === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setSection(item.id)}
              className={`inline-flex min-h-[40px] items-center gap-2 rounded-full px-4 text-xs font-bold transition cursor-pointer ${
                active
                  ? 'bg-[#14404E] text-white dark:bg-[#F5AA46] dark:text-[#0B242C]'
                  : 'border border-slate-200 bg-white text-petrol-800 hover:bg-slate-50 dark:border-white/15 dark:bg-white/5 dark:text-slate-200'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {section === 'overview' && (
        <div className="space-y-4">
          <ZeigarnikFreshStartCard
            memberVisits={memberVisits}
            joyState={joyState}
            onSelectIntention={onSelectIntention}
            onOpenWheel={() => setWheelOpen(true)}
            onOpenJoySection={(target) => setSection(target)}
          />
          <OxytocinJukeboxPanel
            oxytocin={oxytocin}
            jukeboxVotes={jukeboxVotes}
            seasonVotes={seasonVotes}
            myJukeboxVoteId={joyState.localJukeboxVoteId}
            mySeasonVoteId={joyState.localSeasonVoteId}
            onVoteJukebox={onVoteJukebox}
            onVoteSeason={onVoteSeason}
          />
        </div>
      )}

      {section === 'guerrilla' && (
        <GuerrillaQrPanel
          unlockedSpotIds={joyState.unlockedSpotIds}
          onUnlockSpot={onUnlockSpot}
          isStaff={isStaff}
        />
      )}

      {section === 'jukebox' && (
        <OxytocinJukeboxPanel
          oxytocin={oxytocin}
          jukeboxVotes={jukeboxVotes}
          seasonVotes={seasonVotes}
          myJukeboxVoteId={joyState.localJukeboxVoteId}
          mySeasonVoteId={joyState.localSeasonVoteId}
          onVoteJukebox={onVoteJukebox}
          onVoteSeason={onVoteSeason}
        />
      )}

      <MomentumWheelModal
        open={wheelOpen}
        onClose={() => setWheelOpen(false)}
        canSpinToday={canSpinToday}
        lastPrize={joyState.lastPrize}
        onPrizeWon={onPrizeWon}
      />
    </div>
  );
}
