import { useState } from 'react';
import {
  Dices,
  Flame,
  Headphones,
  HeartPulse,
  Leaf,
  MapPin,
  ShieldAlert,
  Sparkles,
  Stamp,
  Swords,
  Timer,
  Trophy,
} from 'lucide-react';
import type {
  AppRole,
  BodyZoneId,
  CourtReservation,
  EcoWattsLog,
  HappyHourConfig,
  MatchProposal,
  Member,
  PulseClubDatabase,
} from '../../types/pulseclub';
import { MatchmakingPanel } from './MatchmakingPanel';
import { HeatmapHappyHourPanel } from './HeatmapHappyHourPanel';
import { RetentionRadarPanel } from './RetentionRadarPanel';
import { LiveChronoPanel } from './LiveChronoPanel';
import { CourtMapPanel } from './CourtMapPanel';
import { PrWrappedPanel } from './PrWrappedPanel';
import { PassportPanel } from './PassportPanel';
import { EcoWattsPactPanel } from './future/EcoWattsPactPanel';
import { DuoChemistryRecoveryPanel } from './future/DuoChemistryRecoveryPanel';
import { TimeCapsuleMutantPanel } from './future/TimeCapsuleMutantPanel';
import { FlashCourtsAudioPanel } from './future/FlashCourtsAudioPanel';

type InnovationTab =
  | 'ecowatts'
  | 'chemistry'
  | 'capsule'
  | 'flash'
  | 'matchmaking'
  | 'heatmap'
  | 'retention'
  | 'chrono'
  | 'courts'
  | 'wrapped'
  | 'passport';

interface InnovationHubViewProps {
  db: PulseClubDatabase;
  role: AppRole;
  activeMember?: Member;
  onCreateMatchProposal: (proposal: Omit<MatchProposal, 'id' | 'createdAt' | 'status'>) => void;
  onConfirmMatchProposal: (id: string) => void;
  onUpdateHappyHour: (cfg: HappyHourConfig) => void;
  onQuickRenewMember: (memberId: string, days: number) => void;
  onGrantBonusPoints: (memberId: string, points: number) => void;
  onCompleteChronoSession: (title: string, durationMinutes: number) => void;
  onToggleCourtReservation: (payload: Omit<CourtReservation, 'id' | 'createdAt'>) => void;
  onClaimPassportTier: (tierId: string, title: string, rewardPts: number) => void;
  onLogEcoWatts?: (source: EcoWattsLog['source'], watts: number, note: string) => void;
  onCreatePact?: (partnerMemberId: string, stakePoints: number, targetSessions: number) => void;
  onProgressPact?: (pactId: string, side: 'creator' | 'partner') => void;
  onResolvePact?: (pactId: string) => void;
  onUpdateBodyZone?: (zone: BodyZoneId, level: 0 | 1 | 2) => void;
  onResetBodyRecovery?: () => void;
  onSealCapsule?: (message: string, targetGoal: string, lockDays: 90 | 180) => void;
  onOpenCapsule?: (capsuleId: string) => void;
  onRollMutantRule?: () => void;
  onActivateMutantRule?: (ruleId: string) => void;
  onRefreshFlashSlots?: () => void;
  onClaimFlashSlot?: (slotId: string) => void;
}

export function InnovationHubView({
  db,
  role,
  activeMember,
  onCreateMatchProposal,
  onConfirmMatchProposal,
  onUpdateHappyHour,
  onQuickRenewMember,
  onGrantBonusPoints,
  onCompleteChronoSession,
  onToggleCourtReservation,
  onClaimPassportTier,
  onLogEcoWatts,
  onCreatePact,
  onProgressPact,
  onResolvePact,
  onUpdateBodyZone,
  onResetBodyRecovery,
  onSealCapsule,
  onOpenCapsule,
  onRollMutantRule,
  onActivateMutantRule,
  onRefreshFlashSlots,
  onClaimFlashSlot,
}: InnovationHubViewProps) {
  const isStaff = role === 'admin' || role === 'club' || role === 'coach';
  const [tab, setTab] = useState<InnovationTab>('ecowatts');

  const tabs: {
    id: InnovationTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    highlight?: boolean;
  }[] = [
    { id: 'ecowatts', label: 'Éco-Watts & Pactes', icon: Leaf, highlight: true },
    { id: 'chemistry', label: 'Chimie & Récup.', icon: HeartPulse, highlight: true },
    { id: 'capsule', label: 'Capsules & Mutants', icon: Dices, highlight: true },
    { id: 'flash', label: 'Flash & Audio 3D', icon: Headphones, highlight: true },
    ...(isStaff
      ? ([
          { id: 'heatmap', label: 'Heatmap & Happy Hour', icon: Flame },
          { id: 'retention', label: 'Radar Rétention', icon: ShieldAlert },
        ] as const)
      : []),
    { id: 'matchmaking', label: 'Matchmaking', icon: Swords },
    { id: 'courts', label: 'Plan des terrains', icon: MapPin },
    { id: 'chrono', label: 'Chrono Live', icon: Timer },
    { id: 'wrapped', label: 'PR Wrapped', icon: Trophy },
    { id: 'passport', label: 'Passeport Clubs', icon: Stamp },
    ...(!isStaff
      ? ([{ id: 'heatmap', label: 'Heatmap & Happy Hour', icon: Flame }] as const)
      : []),
  ];

  return (
    <div className="space-y-6">
      <div className="rounded-3xl bg-[#14404E] p-6 text-white shadow-lg">
        <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-[#F5AA46]">
          <Sparkles className="h-4 w-4" />
          Labo Innovation PulseClub
        </p>
        <h2 className="mt-1 font-display text-2xl sm:text-3xl font-extrabold">
          16 expériences uniques &amp; avant-gardistes
        </h2>
        <p className="mt-1 text-sm text-white/75 max-w-3xl">
          Éco-Watts solidaires, pactes entre binômes, chimie de duo, carte corporelle de récupération, capsules temporelles, règles mutantes, alertes flash terrains, coach sonore 3D — plus matchmaking, heatmap, Happy Hour, radar de rétention, chrono HIIT/Boxe, plan des terrains, PR Wrapped et passeport multi-clubs.
        </p>
      </div>

      <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
        {tabs.map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`inline-flex shrink-0 items-center gap-2 rounded-full px-4 py-2 text-xs font-bold transition whitespace-nowrap cursor-pointer ${
                active
                  ? 'bg-[#14404E] text-white shadow-sm'
                  : t.highlight
                  ? 'border border-[#F5AA46]/60 bg-[#F5AA46]/15 text-[#14404E] hover:bg-[#F5AA46]/25 dark:text-[#F5AA46]'
                  : 'border border-slate-200 bg-white text-[#14404E] hover:bg-slate-50 dark:border-white/15 dark:bg-white/5 dark:text-slate-200'
              }`}
            >
              <Icon className={`h-3.5 w-3.5 ${active ? 'text-[#F5AA46]' : ''}`} />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {tab === 'ecowatts' && (
        <EcoWattsPactPanel
          db={db}
          activeMember={activeMember}
          onLogEcoWatts={(s, w, n) => onLogEcoWatts?.(s, w, n)}
          onCreatePact={(p, st, ts) => onCreatePact?.(p, st, ts)}
          onProgressPact={(id, side) => onProgressPact?.(id, side)}
          onResolvePact={(id) => onResolvePact?.(id)}
        />
      )}

      {tab === 'chemistry' && (
        <DuoChemistryRecoveryPanel
          db={db}
          activeMember={activeMember}
          onUpdateBodyZone={(z, lvl) => onUpdateBodyZone?.(z, lvl)}
          onResetBodyRecovery={() => onResetBodyRecovery?.()}
          onCreateMatchProposal={onCreateMatchProposal}
        />
      )}

      {tab === 'capsule' && (
        <TimeCapsuleMutantPanel
          db={db}
          activeMember={activeMember}
          onSealCapsule={(msg, goal, days) => onSealCapsule?.(msg, goal, days)}
          onOpenCapsule={(id) => onOpenCapsule?.(id)}
          onRollMutantRule={() => onRollMutantRule?.()}
          onActivateMutantRule={(id) => onActivateMutantRule?.(id)}
        />
      )}

      {tab === 'flash' && (
        <FlashCourtsAudioPanel
          db={db}
          activeMember={activeMember}
          onRefreshFlashSlots={() => onRefreshFlashSlots?.()}
          onClaimFlashSlot={(id) => onClaimFlashSlot?.(id)}
        />
      )}

      {tab === 'matchmaking' && (
        <MatchmakingPanel
          db={db}
          activeMember={activeMember}
          onCreateMatchProposal={onCreateMatchProposal}
          onConfirmMatchProposal={onConfirmMatchProposal}
        />
      )}

      {tab === 'heatmap' && (
        <HeatmapHappyHourPanel
          db={db}
          canEditHappyHour={role === 'admin' || role === 'club'}
          onUpdateHappyHour={onUpdateHappyHour}
        />
      )}

      {tab === 'retention' && (
        <RetentionRadarPanel
          db={db}
          onQuickRenewMember={onQuickRenewMember}
          onGrantBonusPoints={onGrantBonusPoints}
        />
      )}

      {tab === 'chrono' && (
        <LiveChronoPanel onCompleteSession={onCompleteChronoSession} />
      )}

      {tab === 'courts' && (
        <CourtMapPanel
          db={db}
          activeMember={activeMember}
          onToggleReservation={onToggleCourtReservation}
        />
      )}

      {tab === 'wrapped' && (
        <PrWrappedPanel db={db} activeMember={activeMember} />
      )}

      {tab === 'passport' && (
        <PassportPanel
          db={db}
          activeMember={activeMember}
          onClaimTier={onClaimPassportTier}
        />
      )}
    </div>
  );
}
