import { useState } from 'react';
import {
  AudioWaveform,
  CloudSun,
  Coins,
  Dices,
  Flame,
  Ghost,
  GitBranch,
  Headphones,
  Heart,
  HeartHandshake,
  HeartPulse,
  Leaf,
  MapPin,
  MoonStar,
  Radio,
  Recycle,
  Repeat,
  Rocket,
  Scale,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Stamp,
  Sun,
  Swords,
  Timer,
  Trophy,
  Wind,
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
import { MinuteMarketPanel } from './future/MinuteMarketPanel';
import { BiorhythmWeatherPanel } from './future/BiorhythmWeatherPanel';
import { SkillBarterPanel } from './future/SkillBarterPanel';
import { ShadowRelayPanel } from './future/ShadowRelayPanel';
import { WorldFirstBlueprintsPanel } from './future/WorldFirstBlueprintsPanel';
import { BreathBankPanel } from './future/BreathBankPanel';
import { FairPricePanel } from './future/FairPricePanel';
import { SoundSymphonyPanel } from './future/SoundSymphonyPanel';
import { KarmaFairPlayPanel } from './future/KarmaFairPlayPanel';
import { SilentBeaconPanel } from './future/SilentBeaconPanel';
import { TrustVaultPanel } from './future/TrustVaultPanel';
import { GoldenWindowPanel } from './future/GoldenWindowPanel';
import { LegacyChainPanel } from './future/LegacyChainPanel';
import { GearLifePanel } from './future/GearLifePanel';
import { SensoryResetPanel } from './future/SensoryResetPanel';
import { FrictionRadarPanel } from './future/FrictionRadarPanel';
import { GraceStreakPanel } from './future/GraceStreakPanel';
import {
  loadWorldFirstLabState,
  saveWorldFirstLabState,
  type MinuteOffer,
  type MoodVibe,
  type MoonshotIdea,
  type ShadowRun,
  type SkillBarterListing,
  type WorldFirstLabState,
} from '../../utils/worldFirstLab';
import {
  loadFutureLabV3State,
  saveFutureLabV3State,
  type BreathContribution,
  type FutureLabV3State,
  type KarmaTokenGift,
  type MentorSessionLog,
  type SavedSoundSignature,
} from '../../utils/futureLabV3';
import {
  loadFutureLabV4State,
  makeLockerCode,
  saveFutureLabV4State,
  type CircadianProfile,
  type FutureLabV4State,
  type LegacyNode,
  type SocialBeacon,
  type TrustLoanItem,
} from '../../utils/futureLabV4';
import {
  loadFutureLabV5State,
  saveFutureLabV5State,
  type FrictionPin,
  type FutureLabV5State,
  type GearItem,
} from '../../utils/futureLabV5';

type InnovationTab =
  | 'gear_life'
  | 'sensory_reset'
  | 'friction_radar'
  | 'grace_streak'
  | 'silent_beacon'
  | 'trust_vault'
  | 'golden_window'
  | 'legacy_chain'
  | 'breath_bank'
  | 'fair_price'
  | 'symphony'
  | 'karma'
  | 'minute_market'
  | 'biorhythm'
  | 'barter'
  | 'shadow'
  | 'blueprints'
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
  const [tab, setTab] = useState<InnovationTab>('gear_life');
  const [labState, setLabState] = useState<WorldFirstLabState>(() =>
    loadWorldFirstLabState(db.members, db.clubs)
  );
  const [labV3, setLabV3] = useState<FutureLabV3State>(() =>
    loadFutureLabV3State(db.members, db.clubs)
  );
  const [labV4, setLabV4] = useState<FutureLabV4State>(() =>
    loadFutureLabV4State(db.members, db.clubs)
  );
  const [labV5, setLabV5] = useState<FutureLabV5State>(() =>
    loadFutureLabV5State(db.members, db.clubs)
  );

  const updateLab = (updater: (prev: WorldFirstLabState) => WorldFirstLabState) => {
    setLabState((prev) => {
      const next = updater(prev);
      saveWorldFirstLabState(next);
      return next;
    });
  };

  const updateLabV3 = (updater: (prev: FutureLabV3State) => FutureLabV3State) => {
    setLabV3((prev) => {
      const next = updater(prev);
      saveFutureLabV3State(next);
      return next;
    });
  };

  const updateLabV4 = (updater: (prev: FutureLabV4State) => FutureLabV4State) => {
    setLabV4((prev) => {
      const next = updater(prev);
      saveFutureLabV4State(next);
      return next;
    });
  };

  const updateLabV5 = (updater: (prev: FutureLabV5State) => FutureLabV5State) => {
    setLabV5((prev) => {
      const next = updater(prev);
      saveFutureLabV5State(next);
      return next;
    });
  };

  const handleAddGear = (payload: Omit<GearItem, 'id' | 'sessionsUsed' | 'donated'>) => {
    updateLabV5((prev) => ({
      ...prev,
      gear: [{ ...payload, id: `gr-${Date.now()}`, sessionsUsed: 0, donated: false }, ...prev.gear],
    }));
  };

  const handleLogGearSession = (gearId: string) => {
    updateLabV5((prev) => ({
      ...prev,
      gear: prev.gear.map((g) => (g.id === gearId ? { ...g, sessionsUsed: g.sessionsUsed + 1 } : g)),
    }));
  };

  const handleDonateGear = (gearId: string, target: NonNullable<GearItem['donationTarget']>) => {
    updateLabV5((prev) => ({
      ...prev,
      savedKgWaste: Number((prev.savedKgWaste + 0.8).toFixed(1)),
      gear: prev.gear.map((g) =>
        g.id === gearId ? { ...g, donated: true, donationTarget: target } : g
      ),
    }));
  };

  const handleCompleteSensoryReset = () => {
    updateLabV5((prev) => ({ ...prev, sensoryResetsDone: prev.sensoryResetsDone + 1 }));
  };

  const handleAddFrictionPin = (payload: Pick<FrictionPin, 'zone' | 'note' | 'clubId'>) => {
    updateLabV5((prev) => ({
      ...prev,
      frictions: [
        {
          ...payload,
          id: `fr-${Date.now()}`,
          status: 'signale',
          upvotes: 1,
          createdAt: new Date().toISOString(),
        },
        ...prev.frictions,
      ],
    }));
  };

  const handleUpvoteFrictionPin = (pinId: string) => {
    updateLabV5((prev) => ({
      ...prev,
      frictions: prev.frictions.map((f) => (f.id === pinId ? { ...f, upvotes: f.upvotes + 1 } : f)),
    }));
  };

  const handleCycleFrictionStatus = (pinId: string) => {
    updateLabV5((prev) => ({
      ...prev,
      frictions: prev.frictions.map((f) =>
        f.id === pinId
          ? { ...f, status: f.status === 'signale' ? 'en_cours' : 'corrige' }
          : f
      ),
    }));
  };

  const handleUseGraceToken = (reason: string) => {
    updateLabV5((prev) => {
      if (prev.graceTokensLeft <= 0) return prev;
      const nextDays = [...prev.streakDays];
      nextDays[nextDays.length - 1] = { dayLabel: 'Auj.', status: 'grace', reason };
      return { ...prev, graceTokensLeft: prev.graceTokensLeft - 1, streakDays: nextDays };
    });
  };

  const handleLogTodayTrained = () => {
    updateLabV5((prev) => {
      const nextDays = [...prev.streakDays];
      nextDays[nextDays.length - 1] = { dayLabel: 'Auj.', status: 'trained' };
      return { ...prev, streakDays: nextDays };
    });
  };

  const handlePublishBeacon = (payload: Omit<SocialBeacon, 'id' | 'pings' | 'createdAt'>) => {
    updateLabV4((prev) => ({
      ...prev,
      beacons: [
        { ...payload, id: `bc-${Date.now()}`, pings: 0, createdAt: new Date().toISOString() },
        ...prev.beacons,
      ],
    }));
  };

  const handleSendSilentPing = (beaconId: string) => {
    updateLabV4((prev) => ({
      ...prev,
      beacons: prev.beacons.map((b) => (b.id === beaconId ? { ...b, pings: b.pings + 1 } : b)),
    }));
  };

  const handleAddTrustItem = (
    payload: Pick<TrustLoanItem, 'itemName' | 'category' | 'clubId' | 'ownerName'>
  ) => {
    updateLabV4((prev) => ({
      ...prev,
      trustItems: [
        {
          ...payload,
          id: `ti-${Date.now()}`,
          lockerCode: makeLockerCode(),
          status: 'disponible',
          createdAt: new Date().toISOString(),
        },
        ...prev.trustItems,
      ],
    }));
  };

  const handleBorrowTrustItem = (itemId: string) => {
    const borrower = activeMember?.fullName || 'Membre PulseClub';
    updateLabV4((prev) => ({
      ...prev,
      trustItems: prev.trustItems.map((it) =>
        it.id === itemId ? { ...it, status: 'emprunte', borrowerName: borrower } : it
      ),
    }));
  };

  const handleReturnTrustItem = (itemId: string) => {
    updateLabV4((prev) => ({
      ...prev,
      trustScore: Math.min(100, prev.trustScore + 1),
      trustItems: prev.trustItems.map((it) =>
        it.id === itemId ? { ...it, status: 'rendu', lockerCode: makeLockerCode() } : it
      ),
    }));
  };

  const handleChangeCircadian = (nextProfile: CircadianProfile) => {
    updateLabV4((prev) => ({ ...prev, circadian: nextProfile }));
  };

  const handleAddLegacyNode = (payload: Omit<LegacyNode, 'id' | 'createdAt'>) => {
    updateLabV4((prev) => ({
      ...prev,
      legacyNodes: [
        { ...payload, id: `lg-${Date.now()}`, createdAt: new Date().toISOString() },
        ...prev.legacyNodes,
      ],
    }));
  };

  const handleLogBreath = (
    protocol: BreathContribution['protocol'],
    seconds: number,
    clubId: string
  ) => {
    updateLabV3((prev) => ({
      ...prev,
      breathLogs: [
        {
          id: `br-${Date.now()}`,
          memberName: activeMember?.fullName || 'Membre PulseClub',
          clubId,
          protocol,
          seconds,
          createdAt: new Date().toISOString(),
        },
        ...prev.breathLogs,
      ],
    }));
  };

  const handleLogMentorSession = (log: Omit<MentorSessionLog, 'id' | 'createdAt'>) => {
    updateLabV3((prev) => ({
      ...prev,
      mentorLogs: [
        {
          ...log,
          id: `ml-${Date.now()}`,
          createdAt: new Date().toISOString(),
        },
        ...prev.mentorLogs,
      ],
    }));
  };

  const handleSaveSignature = (sig: Omit<SavedSoundSignature, 'id' | 'createdAt'>) => {
    updateLabV3((prev) => ({
      ...prev,
      savedSignatures: [
        {
          ...sig,
          id: `sig-${Date.now()}`,
          createdAt: new Date().toISOString(),
        },
        ...prev.savedSignatures,
      ],
    }));
  };

  const handleSendKarma = (gift: Omit<KarmaTokenGift, 'id' | 'createdAt'>) => {
    updateLabV3((prev) => {
      if (prev.weeklyKarmaLeft <= 0) return prev;
      return {
        ...prev,
        weeklyKarmaLeft: prev.weeklyKarmaLeft - 1,
        karmaGifts: [
          {
            ...gift,
            id: `kg-${Date.now()}`,
            createdAt: new Date().toISOString(),
          },
          ...prev.karmaGifts,
        ],
      };
    });
  };

  const handlePublishOffer = (offer: Omit<MinuteOffer, 'id' | 'createdAt' | 'status'>) => {
    updateLab((prev) => ({
      ...prev,
      minuteOffers: [
        {
          ...offer,
          id: `min-${Date.now()}`,
          status: 'open',
          createdAt: new Date().toISOString(),
        },
        ...prev.minuteOffers,
      ],
    }));
  };

  const handleClaimOffer = (offerId: string) => {
    const claimerName = activeMember ? activeMember.fullName : 'Membre';
    updateLab((prev) => {
      const target = prev.minuteOffers.find((o) => o.id === offerId);
      if (!target || target.status !== 'open') return prev;
      const savedPrice = Math.round(target.baseValueDzd * (1 - target.decayPct / 100));
      return {
        ...prev,
        savedMinutesTotal: prev.savedMinutesTotal + target.minutes,
        savedValueDzd: prev.savedValueDzd + savedPrice,
        minuteOffers: prev.minuteOffers.map((o) =>
          o.id === offerId ? { ...o, status: 'claimed', claimedByName: claimerName } : o
        ),
      };
    });
  };

  const handleTickDutchAuction = () => {
    updateLab((prev) => ({
      ...prev,
      minuteOffers: prev.minuteOffers.map((o) =>
        o.status === 'open'
          ? {
              ...o,
              decayPct: Math.min(65, o.decayPct + 10),
              expiresInHours: Math.max(1, o.expiresInHours - 1),
            }
          : o
      ),
    }));
  };

  const handleLogMood = (clubId: string, mood: MoodVibe, energyLevel: number) => {
    updateLab((prev) => ({
      ...prev,
      moodCheckIns: [
        {
          id: `mc-${Date.now()}`,
          memberId: activeMember?.id || 'guest',
          memberName: activeMember?.fullName.split(' ')[0] || 'Membre',
          clubId,
          mood,
          energyLevel,
          timestamp: new Date().toISOString(),
        },
        ...prev.moodCheckIns.slice(0, 60),
      ],
    }));
  };

  const handleAddBarter = (listing: Omit<SkillBarterListing, 'id' | 'createdAt' | 'status'>) => {
    updateLab((prev) => ({
      ...prev,
      barterListings: [
        {
          ...listing,
          id: `bar-${Date.now()}`,
          status: 'active',
          createdAt: new Date().toISOString(),
        },
        ...prev.barterListings,
      ],
    }));
  };

  const handleValidateSwapCode = (code: string) => {
    updateLab((prev) => ({
      ...prev,
      validatedSwapCodes: prev.validatedSwapCodes.includes(code)
        ? prev.validatedSwapCodes
        : [...prev.validatedSwapCodes, code],
    }));
  };

  const handleSaveShadowRun = (run: Omit<ShadowRun, 'id' | 'createdAt'>) => {
    updateLab((prev) => ({
      ...prev,
      shadowRuns: [
        {
          ...run,
          id: `sh-${Date.now()}`,
          createdAt: new Date().toISOString(),
        },
        ...prev.shadowRuns,
      ],
    }));
  };

  const handleToggleMoonshotVote = (ideaId: string) => {
    updateLab((prev) => ({
      ...prev,
      moonshotIdeas: prev.moonshotIdeas.map((idea) =>
        idea.id === ideaId
          ? {
              ...idea,
              votedByMe: !idea.votedByMe,
              votes: idea.votedByMe ? Math.max(0, idea.votes - 1) : idea.votes + 1,
            }
          : idea
      ),
    }));
  };

  const handleAddMoonshotIdea = (idea: Omit<MoonshotIdea, 'id' | 'votes' | 'votedByMe'>) => {
    updateLab((prev) => ({
      ...prev,
      moonshotIdeas: [
        {
          ...idea,
          id: `moon-${Date.now()}`,
          votes: 1,
          votedByMe: true,
        },
        ...prev.moonshotIdeas,
      ],
    }));
  };

  const tabs: {
    id: InnovationTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    highlight?: boolean;
  }[] = [
    { id: 'gear_life', label: 'Vie du Matériel', icon: Recycle, highlight: true },
    { id: 'sensory_reset', label: 'Sas Sensoriel', icon: MoonStar, highlight: true },
    { id: 'friction_radar', label: 'Radar Frictions', icon: MapPin, highlight: true },
    { id: 'grace_streak', label: 'Série avec Grâce', icon: HeartHandshake, highlight: true },
    { id: 'silent_beacon', label: 'Silence Social', icon: Radio },
    { id: 'trust_vault', label: 'Coffre Confiance', icon: ShieldCheck },
    { id: 'golden_window', label: 'Fenêtre d’Or', icon: Sun },
    { id: 'legacy_chain', label: 'Transmission', icon: GitBranch },
    { id: 'breath_bank', label: 'Souffle Collectif', icon: Wind },
    { id: 'fair_price', label: 'Tarif Équitable', icon: Scale },
    { id: 'symphony', label: 'Symphonie Club', icon: AudioWaveform },
    { id: 'karma', label: 'Karma Fair-Play', icon: Heart },
    { id: 'minute_market', label: 'Bourse du Temps', icon: Coins },
    { id: 'biorhythm', label: 'Météo Biométrique', icon: CloudSun },
    { id: 'barter', label: 'Troc A→B→C', icon: Repeat },
    { id: 'shadow', label: 'Relais Fantôme', icon: Ghost },
    { id: 'blueprints', label: 'Vote Moonshots (6)', icon: Rocket },
    { id: 'ecowatts', label: 'Éco-Watts & Pactes', icon: Leaf },
    { id: 'chemistry', label: 'Chimie & Récup.', icon: HeartPulse },
    { id: 'capsule', label: 'Capsules & Mutants', icon: Dices },
    { id: 'flash', label: 'Flash & Audio 3D', icon: Headphones },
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
          Labo Innovation PulseClub · Édition Mondiale
        </p>
        <h2 className="mt-1 font-display text-2xl sm:text-3xl font-extrabold">
          38 expériences inédites &amp; concepts futuristes
        </h2>
        <p className="mt-1 text-sm text-white/75 max-w-3xl">
          Nouveautés v5 : Vie du Matériel &amp; Re-Sport, Sas Sensoriel Post-Séance, Radar des Frictions Terrain et Série avec Jours de Grâce — en plus de toutes les expériences v4, v3, v2 et v1.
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

      {tab === 'gear_life' && (
        <GearLifePanel
          gear={labV5.gear}
          savedKgWaste={labV5.savedKgWaste}
          clubs={db.clubs}
          activeMember={activeMember}
          onAddGear={handleAddGear}
          onLogSession={handleLogGearSession}
          onDonateGear={handleDonateGear}
        />
      )}

      {tab === 'sensory_reset' && (
        <SensoryResetPanel
          completedCount={labV5.sensoryResetsDone}
          onCompleteReset={handleCompleteSensoryReset}
        />
      )}

      {tab === 'friction_radar' && (
        <FrictionRadarPanel
          frictions={labV5.frictions}
          clubs={db.clubs}
          canManage={isStaff}
          onAddPin={handleAddFrictionPin}
          onUpvotePin={handleUpvoteFrictionPin}
          onCycleStatus={handleCycleFrictionStatus}
        />
      )}

      {tab === 'grace_streak' && (
        <GraceStreakPanel
          graceTokensLeft={labV5.graceTokensLeft}
          streakDays={labV5.streakDays}
          onUseGraceToken={handleUseGraceToken}
          onLogTodayTrained={handleLogTodayTrained}
        />
      )}

      {tab === 'silent_beacon' && (
        <SilentBeaconPanel
          beacons={labV4.beacons}
          clubs={db.clubs}
          activeMember={activeMember}
          onPublishBeacon={handlePublishBeacon}
          onSendSilentPing={handleSendSilentPing}
        />
      )}

      {tab === 'trust_vault' && (
        <TrustVaultPanel
          items={labV4.trustItems}
          trustScore={labV4.trustScore}
          clubs={db.clubs}
          activeMember={activeMember}
          onAddItem={handleAddTrustItem}
          onBorrowItem={handleBorrowTrustItem}
          onReturnItem={handleReturnTrustItem}
        />
      )}

      {tab === 'golden_window' && (
        <GoldenWindowPanel
          profile={labV4.circadian}
          clubs={db.clubs}
          onChangeProfile={handleChangeCircadian}
        />
      )}

      {tab === 'legacy_chain' && (
        <LegacyChainPanel
          nodes={labV4.legacyNodes}
          members={db.members}
          clubs={db.clubs}
          activeMember={activeMember}
          onAddNode={handleAddLegacyNode}
        />
      )}

      {tab === 'breath_bank' && (
        <BreathBankPanel
          logs={labV3.breathLogs}
          goalSeconds={labV3.clubBreathGoalSeconds}
          clubs={db.clubs}
          activeMember={activeMember}
          onLogBreath={handleLogBreath}
        />
      )}

      {tab === 'fair_price' && (
        <FairPricePanel
          logs={labV3.mentorLogs}
          clubs={db.clubs}
          activeMember={activeMember}
          onLogMentorSession={handleLogMentorSession}
        />
      )}

      {tab === 'symphony' && (
        <SoundSymphonyPanel
          clubs={db.clubs}
          signatures={labV3.savedSignatures}
          onSaveSignature={handleSaveSignature}
        />
      )}

      {tab === 'karma' && (
        <KarmaFairPlayPanel
          gifts={labV3.karmaGifts}
          weeklyKarmaLeft={labV3.weeklyKarmaLeft}
          members={db.members}
          clubs={db.clubs}
          activeMember={activeMember}
          onSendKarma={handleSendKarma}
        />
      )}

      {tab === 'minute_market' && (
        <MinuteMarketPanel
          offers={labState.minuteOffers}
          clubs={db.clubs}
          activeMember={activeMember}
          savedMinutesTotal={labState.savedMinutesTotal}
          savedValueDzd={labState.savedValueDzd}
          onPublishOffer={handlePublishOffer}
          onClaimOffer={handleClaimOffer}
          onTickDutchAuction={handleTickDutchAuction}
        />
      )}

      {tab === 'biorhythm' && (
        <BiorhythmWeatherPanel
          clubs={db.clubs}
          checkIns={labState.moodCheckIns}
          activeMember={activeMember}
          onLogMood={handleLogMood}
        />
      )}

      {tab === 'barter' && (
        <SkillBarterPanel
          listings={labState.barterListings}
          validatedSwapCodes={labState.validatedSwapCodes}
          clubs={db.clubs}
          activeMember={activeMember}
          onAddListing={handleAddBarter}
          onValidateSwapCode={handleValidateSwapCode}
        />
      )}

      {tab === 'shadow' && (
        <ShadowRelayPanel
          runs={labState.shadowRuns}
          clubs={db.clubs}
          activeMember={activeMember}
          onSaveShadowRun={handleSaveShadowRun}
        />
      )}

      {tab === 'blueprints' && (
        <WorldFirstBlueprintsPanel
          ideas={labState.moonshotIdeas}
          onToggleVote={handleToggleMoonshotVote}
          onAddIdea={handleAddMoonshotIdea}
        />
      )}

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
