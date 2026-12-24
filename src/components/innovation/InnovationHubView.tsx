import { useEffect, useRef, useState } from 'react';
import { useFirebase } from '../../contexts/FirebaseContext';
import {
  castClubVoteInCloud,
  claimMinuteOfferInCloud,
  createFrictionInCloud,
  createMinuteOfferInCloud,
  createMoonshotInCloud,
  createSkillBarterInCloud,
  createTrustItemInCloud,
  fetchUserLabState,
  logMoodCheckInToCloud,
  saveUserLabStateToCloud,
  publishSocialBeaconToCloud,
  sendKarmaGiftToCloud,
  sendSilentPingToCloud,
  subscribeClubVotes,
  subscribePublicFrictions,
  subscribePublicKarmaGifts,
  subscribePublicMinuteOffers,
  subscribePublicMoodCheckIns,
  subscribePublicMoonshots,
  subscribePublicSkillBarter,
  subscribePublicSocialBeacons,
  subscribePublicTrustItems,
  updateFrictionStatusInCloud,
  updateTrustItemStatusInCloud,
  upvoteFrictionInCloud,
  voteMoonshotInCloud,
  type CloudFrictionPin,
  type CloudKarmaGift,
  type CloudMinuteOffer,
  type CloudMoodCheckIn,
  type CloudMoonshotIdea,
  type CloudSkillBarterListing,
  type CloudSocialBeacon,
  type CloudTrustLoanItem,
} from '../../lib/firestoreSync';
import { JoyLabView } from '../joy/JoyLabView';
import { THEME_ASSETS } from '../../data/themeAssets';
import {
  JOY_STATE_EVENT,
  getIsoWeekKey,
  loadJoyLabState,
  saveJoyLabState,
  type JoyLabState,
  type MomentumPrize,
} from '../../utils/joyLab';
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
  type MoodCheckIn,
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
  | 'passport'
  | 'joy_lab';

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
  initialTab?: InnovationTab;
  initialJoySection?: 'overview' | 'guerrilla' | 'jukebox';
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
  initialTab,
  initialJoySection,
}: InnovationHubViewProps) {
  const isStaff = role === 'admin' || role === 'club' || role === 'coach';
  const [tab, setTab] = useState<InnovationTab>(initialTab || 'gear_life');
  useEffect(() => {
    if (initialTab) setTab(initialTab);
  }, [initialTab]);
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

  const { user, authReady } = useFirebase();
  const [cloudBeacons, setCloudBeacons] = useState<CloudSocialBeacon[]>([]);
  const [cloudKarma, setCloudKarma] = useState<CloudKarmaGift[]>([]);
  const [cloudMoonshots, setCloudMoonshots] = useState<CloudMoonshotIdea[]>([]);
  const [cloudFrictions, setCloudFrictions] = useState<CloudFrictionPin[]>([]);
  const [cloudTrustItems, setCloudTrustItems] = useState<CloudTrustLoanItem[]>([]);
  const [cloudMinuteOffers, setCloudMinuteOffers] = useState<CloudMinuteOffer[]>([]);
  const [cloudBarters, setCloudBarters] = useState<CloudSkillBarterListing[]>([]);
  const [cloudMoods, setCloudMoods] = useState<CloudMoodCheckIn[]>([]);
  const [votedCloudMoonshotIds, setVotedCloudMoonshotIds] = useState<string[]>([]);
  const [clubVotes, setClubVotes] = useState<Record<string, number>>({});
  const [joyState, setJoyState] = useState<JoyLabState>(() => loadJoyLabState());

  useEffect(() => {
    const sync = (evt: Event) => {
      const detail = (evt as CustomEvent<JoyLabState>).detail;
      setJoyState(detail || loadJoyLabState());
    };
    window.addEventListener(JOY_STATE_EVENT, sync);
    return () => window.removeEventListener(JOY_STATE_EVENT, sync);
  }, []);

  const labHydratedUidRef = useRef<string | null>(null);
  const labSkipFirstSaveRef = useRef(true);

  // Hydrate personal Innovation Lab modules once per signed-in user (1 read)
  useEffect(() => {
    if (!authReady || !user || !user.emailVerified) return;
    if (labHydratedUidRef.current === user.uid) return;
    labHydratedUidRef.current = user.uid;
    let cancelled = false;
    void fetchUserLabState(user.uid).then((cloud) => {
      if (cancelled || !cloud) return;
      try {
        const parsed = JSON.parse(cloud.payloadJson) as Partial<{
          gear: FutureLabV5State['gear'];
          savedKgWaste: number;
          graceTokensLeft: number;
          streakDays: FutureLabV5State['streakDays'];
          sensoryResetsDone: number;
          legacyNodes: FutureLabV4State['legacyNodes'];
          breathLogs: FutureLabV3State['breathLogs'];
          mentorLogs: FutureLabV3State['mentorLogs'];
        }>;
        labSkipFirstSaveRef.current = true;
        setLabV5((prev) => {
          const next: FutureLabV5State = {
            ...prev,
            gear: Array.isArray(parsed.gear) ? parsed.gear : prev.gear,
            savedKgWaste: typeof parsed.savedKgWaste === 'number' ? parsed.savedKgWaste : cloud.savedKgWaste,
            graceTokensLeft: typeof parsed.graceTokensLeft === 'number' ? parsed.graceTokensLeft : cloud.graceTokensLeft,
            streakDays: Array.isArray(parsed.streakDays) ? parsed.streakDays : prev.streakDays,
            sensoryResetsDone: typeof parsed.sensoryResetsDone === 'number' ? parsed.sensoryResetsDone : cloud.sensoryResetsDone,
          };
          saveFutureLabV5State(next);
          return next;
        });
        if (Array.isArray(parsed.legacyNodes)) {
          setLabV4((prev) => {
            const next = { ...prev, legacyNodes: parsed.legacyNodes! };
            saveFutureLabV4State(next);
            return next;
          });
        }
        if (Array.isArray(parsed.breathLogs) || Array.isArray(parsed.mentorLogs)) {
          setLabV3((prev) => {
            const next = {
              ...prev,
              breathLogs: Array.isArray(parsed.breathLogs) ? parsed.breathLogs : prev.breathLogs,
              mentorLogs: Array.isArray(parsed.mentorLogs) ? parsed.mentorLogs : prev.mentorLogs,
            };
            saveFutureLabV3State(next);
            return next;
          });
        }
      } catch (err) {
        console.warn('Invalid cloud lab_state JSON:', err);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [authReady, user]);

  // Debounced cloud sync for personal Lab modules (>= 1.5s, bounded <= 24KB)
  useEffect(() => {
    if (!authReady || !user || !user.emailVerified) return;
    if (labSkipFirstSaveRef.current) {
      labSkipFirstSaveRef.current = false;
      return;
    }
    const timer = window.setTimeout(() => {
      const compact = {
        gear: labV5.gear.slice(0, 30),
        savedKgWaste: labV5.savedKgWaste,
        graceTokensLeft: labV5.graceTokensLeft,
        streakDays: labV5.streakDays.slice(0, 30),
        sensoryResetsDone: labV5.sensoryResetsDone,
        legacyNodes: labV4.legacyNodes.slice(0, 20),
        breathLogs: labV3.breathLogs.slice(0, 25),
        mentorLogs: labV3.mentorLogs.slice(0, 20),
      };
      const payloadJson = JSON.stringify(compact);
      if (payloadJson.length > 24000) return;
      void saveUserLabStateToCloud(user, {
        payloadJson,
        savedKgWaste: labV5.savedKgWaste,
        graceTokensLeft: labV5.graceTokensLeft,
        sensoryResetsDone: labV5.sensoryResetsDone,
      }).catch((err) => {
        console.warn('Cloud lab_state save skipped (local fallback active):', err);
      });
    }, 1500);
    return () => window.clearTimeout(timer);
  }, [
    authReady,
    user,
    labV5.gear,
    labV5.savedKgWaste,
    labV5.graceTokensLeft,
    labV5.streakDays,
    labV5.sensoryResetsDone,
    labV4.legacyNodes,
    labV3.breathLogs,
    labV3.mentorLogs,
  ]);

  useEffect(() => {
    if (!authReady) return;
    const unsubBeacons = subscribePublicSocialBeacons(setCloudBeacons, 40);
    const unsubKarma = subscribePublicKarmaGifts(setCloudKarma, 40);
    const unsubMoonshots = subscribePublicMoonshots(setCloudMoonshots, 40);
    const unsubFrictions = subscribePublicFrictions(setCloudFrictions, 40);
    const unsubTrust = subscribePublicTrustItems(setCloudTrustItems, 40);
    const unsubMinutes = subscribePublicMinuteOffers(setCloudMinuteOffers, 40);
    const unsubBarters = subscribePublicSkillBarter(setCloudBarters, 40);
    const unsubMoods = subscribePublicMoodCheckIns(setCloudMoods, 40);
    const unsubVotes = subscribeClubVotes(setClubVotes);
    return () => {
      unsubBeacons();
      unsubKarma();
      unsubMoonshots();
      unsubFrictions();
      unsubTrust();
      unsubMinutes();
      unsubBarters();
      unsubMoods();
      unsubVotes();
    };
  }, [authReady]);

  const updateJoyState = (updater: (prev: JoyLabState) => JoyLabState) => {
    setJoyState((prev) => {
      const next = updater(prev);
      saveJoyLabState(next);
      return next;
    });
  };

  const mergedClubVotes: Record<string, number> = { ...clubVotes };
  for (const [k, v] of Object.entries(joyState.localVotesDelta || {})) {
    mergedClubVotes[k] = (mergedClubVotes[k] || 0) + v;
  }

  const mergedTrustItems: TrustLoanItem[] = [
    ...cloudTrustItems.map((it) => ({
      id: it.id,
      itemName: it.itemName,
      category: it.category,
      ownerName: it.ownerName,
      clubId: it.clubId,
      lockerCode: it.lockerCode,
      status: it.status,
      borrowerName: it.borrowerName,
      createdAt: it.createdAt,
    })),
    ...labV4.trustItems.filter((lt) => !cloudTrustItems.some((ct) => ct.id === lt.id)),
  ];

  const mergedMinuteOffers: MinuteOffer[] = [
    ...cloudMinuteOffers.map((o) => ({
      id: o.id,
      sellerMemberId: o.sellerMemberId,
      sellerName: o.sellerName,
      clubId: o.clubId,
      discipline: o.discipline,
      minutes: o.minutes,
      baseValueDzd: o.baseValueDzd,
      decayPct: o.decayPct,
      expiresInHours: o.expiresInHours,
      reason: o.reason,
      status: o.status,
      claimedByName: o.claimedByName,
      createdAt: o.createdAt,
    })),
    ...labState.minuteOffers.filter((lo) => !cloudMinuteOffers.some((co) => co.id === lo.id)),
  ];

  const mergedBarterListings: SkillBarterListing[] = [
    ...cloudBarters.map((b) => ({
      id: b.id,
      memberId: b.memberId,
      memberName: b.memberName,
      clubId: b.clubId,
      offerDiscipline: b.offerDiscipline,
      offerSkill: b.offerSkill,
      wantDiscipline: b.wantDiscipline,
      durationMinutes: b.durationMinutes,
      status: b.status,
      createdAt: b.createdAt,
    })),
    ...labState.barterListings.filter((lb) => !cloudBarters.some((cb) => cb.id === lb.id)),
  ];

  const mergedMoodCheckIns: MoodCheckIn[] = [
    ...cloudMoods.map((m) => ({
      id: m.id,
      memberId: m.memberId,
      memberName: m.memberName,
      clubId: m.clubId,
      mood: m.mood,
      energyLevel: m.energyLevel,
      timestamp: m.timestamp,
    })),
    ...labState.moodCheckIns.filter((lm) => !cloudMoods.some((cm) => cm.id === lm.id)),
  ];

  const handleJoyVote = (kind: 'jukebox' | 'season', optionId: string) => {
    const field = kind === 'jukebox' ? 'localJukeboxVoteId' : 'localSeasonVoteId';
    if (joyState[field] === optionId) return;
    updateJoyState((prev) => ({ ...prev, [field]: optionId }));
    if (user && user.emailVerified) {
      void castClubVoteInCloud(kind, optionId).catch(() => {
        updateJoyState((prev) => ({
          ...prev,
          localVotesDelta: {
            ...(prev.localVotesDelta || {}),
            [optionId]: ((prev.localVotesDelta || {})[optionId] || 0) + 1,
          },
        }));
      });
      return;
    }
    updateJoyState((prev) => ({
      ...prev,
      localVotesDelta: {
        ...(prev.localVotesDelta || {}),
        [optionId]: ((prev.localVotesDelta || {})[optionId] || 0) + 1,
      },
    }));
  };

  const mergedBeacons: SocialBeacon[] = [
    ...cloudBeacons.map((b) => ({
      id: b.id,
      memberName: b.memberName,
      clubId: b.clubId,
      zone: b.zone,
      mode: b.mode,
      durationMin: b.durationMin,
      pings: b.pings,
      createdAt: b.createdAt,
    })),
    ...labV4.beacons.filter((lb) => !cloudBeacons.some((cb) => cb.id === lb.id)),
  ];

  const mergedKarmaGifts: KarmaTokenGift[] = [
    ...cloudKarma.map((g) => ({
      id: g.id,
      fromName: g.fromName,
      toMemberId: g.toMemberId,
      toName: g.toName,
      clubId: g.clubId,
      reason: g.reason,
      note: g.note,
      createdAt: g.createdAt,
    })),
    ...labV3.karmaGifts.filter((lg) => !cloudKarma.some((cg) => cg.id === lg.id)),
  ];

  const mergedFrictions: FrictionPin[] = [
    ...cloudFrictions.map((p) => ({
      id: p.id,
      zone: p.zone,
      note: p.note,
      clubId: p.clubId,
      status: p.status,
      upvotes: p.upvotes,
      createdAt: p.createdAt,
    })),
    ...labV5.frictions.filter((lf) => !cloudFrictions.some((cf) => cf.id === lf.id)),
  ];

  const mergedMoonshots: MoonshotIdea[] = [
    ...cloudMoonshots.map((m) => ({
      id: m.id,
      title: m.title,
      tagline: m.tagline,
      category: m.category,
      horizon: m.horizon,
      votes: m.votes,
      votedByMe: votedCloudMoonshotIds.includes(m.id),
      worldFirstReason: m.worldFirstReason,
    })),
    ...labState.moonshotIdeas.filter((lm) => !cloudMoonshots.some((cm) => cm.id === lm.id)),
  ];

  const collectiveGoal = 50;
  const totalKarmaCount = mergedKarmaGifts.length;
  const totalBeaconPings = mergedBeacons.reduce((sum, b) => sum + Math.max(0, b.pings), 0);
  const collectiveGestures = totalKarmaCount + totalBeaconPings;
  const collectiveProgressPct = Math.min(100, Math.round((collectiveGestures / collectiveGoal) * 100));
  const collectiveRemaining = Math.max(0, collectiveGoal - collectiveGestures);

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
    if (user && user.emailVerified) {
      void createFrictionInCloud(user, payload).catch((err) => {
        console.warn('Fallback local friction pin:', err);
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
      });
      return;
    }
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
    const isCloudDoc = cloudFrictions.some((p) => p.id === pinId);
    if (isCloudDoc && user && user.emailVerified) {
      void upvoteFrictionInCloud(pinId).catch((err) => {
        console.warn('Fallback local friction upvote:', err);
      });
      return;
    }
    updateLabV5((prev) => ({
      ...prev,
      frictions: prev.frictions.map((f) => (f.id === pinId ? { ...f, upvotes: f.upvotes + 1 } : f)),
    }));
  };

  const handleCycleFrictionStatus = (pinId: string) => {
    const cloudDoc = cloudFrictions.find((p) => p.id === pinId);
    if (cloudDoc && user && user.emailVerified && role === 'admin') {
      const nextStatus: CloudFrictionPin['status'] =
        cloudDoc.status === 'signale' ? 'en_cours' : 'corrige';
      void updateFrictionStatusInCloud(pinId, nextStatus).catch((err) => {
        console.warn('Fallback local friction status:', err);
      });
      return;
    }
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
    if (user && user.emailVerified) {
      void publishSocialBeaconToCloud(user, payload).catch((err) => {
        console.warn('Fallback local beacon:', err);
        updateLabV4((prev) => ({
          ...prev,
          beacons: [
            { ...payload, id: `bc-${Date.now()}`, pings: 0, createdAt: new Date().toISOString() },
            ...prev.beacons,
          ],
        }));
      });
      return;
    }
    updateLabV4((prev) => ({
      ...prev,
      beacons: [
        { ...payload, id: `bc-${Date.now()}`, pings: 0, createdAt: new Date().toISOString() },
        ...prev.beacons,
      ],
    }));
  };

  const handleSendSilentPing = (beaconId: string) => {
    const isCloudDoc = cloudBeacons.some((b) => b.id === beaconId);
    if (isCloudDoc && user && user.emailVerified) {
      void sendSilentPingToCloud(beaconId).catch((err) => {
        console.warn('Fallback local ping:', err);
      });
      return;
    }
    updateLabV4((prev) => ({
      ...prev,
      beacons: prev.beacons.map((b) => (b.id === beaconId ? { ...b, pings: b.pings + 1 } : b)),
    }));
  };

  const handleAddTrustItem = (
    payload: Pick<TrustLoanItem, 'itemName' | 'category' | 'clubId' | 'ownerName'>
  ) => {
    const lockerCode = makeLockerCode();
    if (user && user.emailVerified) {
      void createTrustItemInCloud(user, { ...payload, lockerCode }).catch(() => {
        updateLabV4((prev) => ({
          ...prev,
          trustItems: [
            {
              ...payload,
              id: `ti-${Date.now()}`,
              lockerCode,
              status: 'disponible',
              createdAt: new Date().toISOString(),
            },
            ...prev.trustItems,
          ],
        }));
      });
      return;
    }
    updateLabV4((prev) => ({
      ...prev,
      trustItems: [
        {
          ...payload,
          id: `ti-${Date.now()}`,
          lockerCode,
          status: 'disponible',
          createdAt: new Date().toISOString(),
        },
        ...prev.trustItems,
      ],
    }));
  };

  const handleBorrowTrustItem = (itemId: string) => {
    const borrower = activeMember?.fullName || 'Membre PulseClub';
    if (cloudTrustItems.some((it) => it.id === itemId) && user && user.emailVerified) {
      void updateTrustItemStatusInCloud(itemId, { status: 'emprunte', borrowerName: borrower }).catch(() => {});
      return;
    }
    updateLabV4((prev) => ({
      ...prev,
      trustItems: prev.trustItems.map((it) =>
        it.id === itemId ? { ...it, status: 'emprunte', borrowerName: borrower } : it
      ),
    }));
  };

  const handleReturnTrustItem = (itemId: string) => {
    const nextCode = makeLockerCode();
    if (cloudTrustItems.some((it) => it.id === itemId) && user && user.emailVerified) {
      updateLabV4((prev) => ({ ...prev, trustScore: Math.min(100, prev.trustScore + 1) }));
      void updateTrustItemStatusInCloud(itemId, { status: 'rendu', lockerCode: nextCode }).catch(() => {});
      return;
    }
    updateLabV4((prev) => ({
      ...prev,
      trustScore: Math.min(100, prev.trustScore + 1),
      trustItems: prev.trustItems.map((it) =>
        it.id === itemId ? { ...it, status: 'rendu', lockerCode: nextCode } : it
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
    if (labV3.weeklyKarmaLeft <= 0) return;
    if (user && user.emailVerified) {
      updateLabV3((prev) => ({
        ...prev,
        weeklyKarmaLeft: Math.max(0, prev.weeklyKarmaLeft - 1),
      }));
      void sendKarmaGiftToCloud(user, gift).catch((err) => {
        console.warn('Fallback local karma:', err);
        updateLabV3((prev) => ({
          ...prev,
          karmaGifts: [
            {
              ...gift,
              id: `kg-${Date.now()}`,
              createdAt: new Date().toISOString(),
            },
            ...prev.karmaGifts,
          ],
        }));
      });
      return;
    }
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
    if (user && user.emailVerified) {
      void createMinuteOfferInCloud(user, offer).catch(() => {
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
      });
      return;
    }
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
    const cloudTarget = cloudMinuteOffers.find((o) => o.id === offerId);
    if (cloudTarget && cloudTarget.status === 'open' && user && user.emailVerified) {
      const savedPrice = Math.round(cloudTarget.baseValueDzd * (1 - cloudTarget.decayPct / 100));
      updateLab((prev) => ({
        ...prev,
        savedMinutesTotal: prev.savedMinutesTotal + cloudTarget.minutes,
        savedValueDzd: prev.savedValueDzd + savedPrice,
      }));
      void claimMinuteOfferInCloud(offerId, claimerName).catch(() => {});
      return;
    }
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
    const memberId = activeMember?.id || 'guest';
    const memberName = activeMember?.fullName.split(' ')[0] || 'Membre';
    if (user && user.emailVerified) {
      void logMoodCheckInToCloud(user, { memberId, memberName, clubId, mood, energyLevel }).catch(() => {
        updateLab((prev) => ({
          ...prev,
          moodCheckIns: [
            {
              id: `mc-${Date.now()}`,
              memberId,
              memberName,
              clubId,
              mood,
              energyLevel,
              timestamp: new Date().toISOString(),
            },
            ...prev.moodCheckIns.slice(0, 60),
          ],
        }));
      });
      return;
    }
    updateLab((prev) => ({
      ...prev,
      moodCheckIns: [
        {
          id: `mc-${Date.now()}`,
          memberId,
          memberName,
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
    if (user && user.emailVerified) {
      void createSkillBarterInCloud(user, listing).catch(() => {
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
      });
      return;
    }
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
    const isCloudDoc = cloudMoonshots.some((m) => m.id === ideaId);
    if (isCloudDoc && user && user.emailVerified) {
      if (votedCloudMoonshotIds.includes(ideaId)) return;
      setVotedCloudMoonshotIds((prev) => [...prev, ideaId]);
      void voteMoonshotInCloud(ideaId).catch((err) => {
        console.warn('Fallback local moonshot vote:', err);
        setVotedCloudMoonshotIds((prev) => prev.filter((id) => id !== ideaId));
      });
      return;
    }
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
    if (user && user.emailVerified) {
      void createMoonshotInCloud(user, idea)
        .then((id) => {
          setVotedCloudMoonshotIds((prev) => [...prev, id]);
        })
        .catch((err) => {
          console.warn('Fallback local moonshot idea:', err);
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
        });
      return;
    }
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

  type InnovationThemeId = 'energy' | 'social' | 'equity' | 'play';
  const themes: {
    id: InnovationThemeId;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    tabs: {
      id: InnovationTab;
      label: string;
      icon: React.ComponentType<{ className?: string }>;
      highlight?: boolean;
    }[];
  }[] = [
    {
      id: 'energy',
      label: 'Énergie & Récup.',
      icon: HeartPulse,
      tabs: [
        { id: 'sensory_reset', label: 'Sas Sensoriel', icon: MoonStar, highlight: true },
        { id: 'grace_streak', label: 'Série avec Grâce', icon: HeartHandshake, highlight: true },
        { id: 'breath_bank', label: 'Souffle Collectif', icon: Wind },
        { id: 'golden_window', label: 'Fenêtre d’Or', icon: Sun },
        { id: 'biorhythm', label: 'Météo Biométrique', icon: CloudSun },
        { id: 'symphony', label: 'Symphonie Club', icon: AudioWaveform },
        { id: 'chemistry', label: 'Chimie & Récup.', icon: HeartPulse },
        { id: 'flash', label: 'Flash & Audio 3D', icon: Headphones },
      ],
    },
    {
      id: 'social',
      label: 'Social & Entraide',
      icon: Heart,
      tabs: [
        { id: 'silent_beacon', label: 'Silence Social', icon: Radio },
        { id: 'karma', label: 'Karma Fair-Play', icon: Heart },
        { id: 'legacy_chain', label: 'Transmission', icon: GitBranch },
        { id: 'matchmaking', label: 'Matchmaking', icon: Swords },
        { id: 'shadow', label: 'Relais Fantôme', icon: Ghost },
        { id: 'trust_vault', label: 'Coffre Confiance', icon: ShieldCheck },
      ],
    },
    {
      id: 'equity',
      label: 'Équité & Impact',
      icon: Scale,
      tabs: [
        { id: 'gear_life', label: 'Vie du Matériel', icon: Recycle, highlight: true },
        { id: 'friction_radar', label: 'Radar Frictions', icon: MapPin, highlight: true },
        { id: 'fair_price', label: 'Tarif Équitable', icon: Scale },
        { id: 'minute_market', label: 'Bourse du Temps', icon: Coins },
        { id: 'barter', label: 'Troc A→B→C', icon: Repeat },
        { id: 'ecowatts', label: 'Éco-Watts & Pactes', icon: Leaf },
        { id: 'blueprints', label: 'Vote Moonshots (6)', icon: Rocket },
      ],
    },
    {
      id: 'play',
      label: isStaff ? 'Jeu & Pilotage' : 'Jeu & Parcours',
      icon: Trophy,
      tabs: [
        { id: 'joy_lab', label: 'Joie & Science (6)', icon: Sparkles, highlight: true },
        { id: 'chrono', label: 'Chrono Live', icon: Timer },
        { id: 'courts', label: 'Plan des terrains', icon: MapPin },
        { id: 'capsule', label: 'Capsules & Mutants', icon: Dices },
        { id: 'wrapped', label: 'PR Wrapped', icon: Trophy },
        { id: 'passport', label: 'Passeport Clubs', icon: Stamp },
        { id: 'heatmap', label: 'Heatmap & Happy Hour', icon: Flame },
        ...(isStaff
          ? ([{ id: 'retention', label: 'Radar Rétention', icon: ShieldAlert }] as const)
          : []),
      ],
    },
  ];

  const activeTheme =
    themes.find((th) => th.tabs.some((t) => t.id === tab)) || themes[0];

  return (
    <div className="space-y-5">
      <div className="relative overflow-hidden rounded-3xl bg-[#073E46] p-5 sm:p-6 text-white shadow-lg">
        <img
          src={THEME_ASSETS.analytics}
          alt="Labo Innovation PulseClub"
          referrerPolicy="no-referrer"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-30"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#0D0F11]/92 via-[#073E46]/82 to-[#073E46]/45" />
        <p className="relative inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-[#F88324]">
          <Sparkles className="h-4 w-4" />
          Labo Innovation PulseClub
        </p>
        <h2 className="relative mt-1 font-display text-2xl sm:text-3xl font-extrabold">
          4 univers pour explorer à votre rythme
        </h2>
        <p className="relative mt-1 text-sm text-white/85 max-w-2xl">
          Choisissez d’abord une thématique (Énergie, Social, Équité ou Jeu) pour afficher uniquement les expériences utiles du moment.
        </p>

        {/* Score de Bienveillance Collective (Réciprocité club) */}
        <div className="relative mt-4 rounded-2xl border border-white/15 bg-white/10 p-3.5 sm:p-4 backdrop-blur-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <HeartHandshake className="h-4 w-4 text-[#F88324] shrink-0" />
              <span className="text-xs sm:text-sm font-extrabold text-white">
                Score de Bienveillance Collective
              </span>
            </div>
            <span className="text-xs font-bold tabular-nums text-[#F88324]">
              {collectiveGestures} / {collectiveGoal} gestes
            </span>
          </div>
          <div
            className="mt-2.5 h-2.5 w-full overflow-hidden rounded-full bg-white/15"
            role="progressbar"
            aria-valuenow={collectiveGestures}
            aria-valuemin={0}
            aria-valuemax={collectiveGoal}
            aria-label="Progression de bienveillance collective du club"
          >
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#F88324] to-[#E6D5B7] transition-all duration-500"
              style={{ width: `${collectiveProgressPct}%` }}
            />
          </div>
          <div className="mt-2 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-[11px] text-white/80">
            <span className="tabular-nums">
              {totalKarmaCount} Karma · {totalBeaconPings} pings silencieux
            </span>
            <span className="font-semibold text-white">
              {collectiveRemaining > 0
                ? `Plus que ${collectiveRemaining} gestes pour débloquer la pause café offerte au club`
                : 'Palier atteint : pause café & séance ouverte débloquées pour tout le club !'}
            </span>
          </div>
        </div>
      </div>

      {/* 4 calm primary themes */}
      <nav aria-label="Thématiques du Labo Innovation" className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
        {themes.map((th) => {
          const Icon = th.icon;
          const active = activeTheme.id === th.id;
          return (
            <button
              key={th.id}
              type="button"
              aria-current={active ? 'true' : undefined}
              onClick={() => setTab(th.tabs[0].id)}
              className={`flex min-h-[48px] items-center justify-between gap-2 rounded-2xl border px-4 py-2.5 text-start text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
                active
                  ? 'border-[#073E46] bg-[#073E46] text-white shadow-sm dark:border-[#F88324] dark:bg-[#F88324]/20'
                  : 'border-slate-200 bg-white text-[#073E46] hover:bg-slate-50 dark:border-white/15 dark:bg-white/5 dark:text-slate-200 dark:hover:bg-white/10'
              }`}
            >
              <span className="flex items-center gap-2 min-w-0">
                <Icon className={`h-4 w-4 shrink-0 ${active ? 'text-[#F88324]' : 'text-[#E56F14]'}`} />
                <span className="truncate">{th.label}</span>
              </span>
              <span className={`text-[11px] font-semibold tabular-nums shrink-0 ${active ? 'text-[#F88324]' : 'text-slate-400'}`}>
                {th.tabs.length}
              </span>
            </button>
          );
        })}
      </nav>

      {/* Contextual sub-modules for the selected theme only */}
      <nav aria-label={`Modules ${activeTheme.label}`} className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
        {activeTheme.tabs.map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              aria-current={active ? 'page' : undefined}
              onClick={() => setTab(t.id)}
              className={`inline-flex min-h-[40px] shrink-0 items-center gap-2 rounded-full px-4 py-2 text-xs font-bold transition whitespace-nowrap cursor-pointer ${
                active
                  ? 'bg-[#073E46] text-white shadow-sm dark:bg-[#F88324] dark:text-[#0D0F11]'
                  : t.highlight
                  ? 'border border-[#F88324]/60 bg-[#F88324]/15 text-[#073E46] hover:bg-[#F88324]/25 dark:text-[#F88324]'
                  : 'border border-slate-200 bg-white text-[#073E46] hover:bg-slate-50 dark:border-white/15 dark:bg-white/5 dark:text-slate-200'
              }`}
            >
              <Icon className={`h-3.5 w-3.5 ${active ? 'text-[#F88324] dark:text-[#0D0F11]' : ''}`} />
              <span>{t.label}</span>
            </button>
          );
        })}
      </nav>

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
          frictions={mergedFrictions}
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
          beacons={mergedBeacons}
          clubs={db.clubs}
          activeMember={activeMember}
          onPublishBeacon={handlePublishBeacon}
          onSendSilentPing={handleSendSilentPing}
        />
      )}

      {tab === 'trust_vault' && (
        <TrustVaultPanel
          items={mergedTrustItems}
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
          gifts={mergedKarmaGifts}
          weeklyKarmaLeft={labV3.weeklyKarmaLeft}
          members={db.members}
          clubs={db.clubs}
          activeMember={activeMember}
          onSendKarma={handleSendKarma}
        />
      )}

      {tab === 'minute_market' && (
        <MinuteMarketPanel
          offers={mergedMinuteOffers}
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
          checkIns={mergedMoodCheckIns}
          activeMember={activeMember}
          onLogMood={handleLogMood}
        />
      )}

      {tab === 'barter' && (
        <SkillBarterPanel
          listings={mergedBarterListings}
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
          ideas={mergedMoonshots}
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

      {tab === 'joy_lab' && (
        <JoyLabView
          db={db}
          activeMember={activeMember}
          club={db.clubs.find((c) => c.id === activeMember?.clubId) || db.clubs[0]}
          karmaAndPings={collectiveGestures}
          isStaff={isStaff}
          joyState={joyState}
          jukeboxVotes={mergedClubVotes}
          seasonVotes={mergedClubVotes}
          initialSection={initialJoySection}
          onSelectIntention={(id) =>
            updateJoyState((prev) => ({
              ...prev,
              freshStartWeekKey: getIsoWeekKey(new Date()),
              freshStartIntentionId: id,
            }))
          }
          onPrizeWon={(prize: MomentumPrize) =>
            updateJoyState((prev) => ({
              ...prev,
              lastSpinDate: new Date().toISOString().slice(0, 10),
              lastPrize: prize,
              spinCount: prev.spinCount + 1,
            }))
          }
          onUnlockSpot={(spotId) =>
            updateJoyState((prev) => ({
              ...prev,
              unlockedSpotIds: prev.unlockedSpotIds.includes(spotId)
                ? prev.unlockedSpotIds
                : [...prev.unlockedSpotIds, spotId],
            }))
          }
          onVoteJukebox={(trackId) => handleJoyVote('jukebox', trackId)}
          onVoteSeason={(themeId) => handleJoyVote('season', themeId)}
        />
      )}
    </div>
  );
}
