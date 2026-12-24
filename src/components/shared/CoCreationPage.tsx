import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import type { User } from 'firebase/auth';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Check,
  CheckCircle2,
  Cloud,
  CloudOff,
  Compass,
  Copy,
  RefreshCw,
  Send,
  ShieldCheck,
  Sparkles,
  ThumbsUp,
  Timer,
} from 'lucide-react';
import heroIllustration from '../../assets/images/palette_cocreation_hero_1797949090754.jpg';
import mindsIllustration from '../../assets/images/cocreation_minds_1797849922702.jpg';
import impactIllustration from '../../assets/images/cocreation_impact_1797849921681.jpg';
import { useI18n } from '../../i18n/I18nContext';
import { LOCALES } from '../../i18n/types';
import { CO_CREATION_CONTENT } from '../../i18n/coCreationDictionary';
import {
  CO_CREATION_EXTRAS,
  type CoCreationTrackKey,
  type IdeaLifecycleStage,
} from '../../i18n/coCreationExtrasDictionary';
import {
  createMoonshotInCloud,
  subscribePublicMoonshots,
  voteMoonshotInCloud,
  type CloudMoonshotIdea,
} from '../../lib/firestoreSync';
import { EASE_SMOOTH } from './UiPrimitives';

interface StoredIdea {
  id: string;
  authorName: string;
  trackTitle: string;
  mode: string;
  title: string;
  summary: string;
  createdAt: string;
}

const VOTES_STORAGE_KEY = 'pulseclub_cocreation_votes_v1';
const IDEAS_STORAGE_KEY = 'pulseclub_cocreation_ideas_v1';
const CLOUD_BADGE_KEY = 'pulseclub_cocreation_cloud_badge_v1';
const COCREATION_TAG_PREFIX = '[Co-Création';

function loadVotedIds(): string[] {
  try {
    const raw = window.localStorage.getItem(VOTES_STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function loadCommunityIdeas(): StoredIdea[] {
  try {
    const raw = window.localStorage.getItem(IDEAS_STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function loadCloudBadgeFlag(): boolean {
  try {
    return window.localStorage.getItem(CLOUD_BADGE_KEY) === '1';
  } catch {
    return false;
  }
}

function getQuarterCountdown(nowMs: number): { days: number; hours: number } {
  const now = new Date(nowMs);
  const year = now.getFullYear();
  const quarterEndMonth = (Math.floor(now.getMonth() / 3) + 1) * 3;
  const end = new Date(year, quarterEndMonth, 0, 23, 59, 59, 999);
  const diffMs = Math.max(0, end.getTime() - nowMs);
  const totalHours = Math.floor(diffMs / 3_600_000);
  return {
    days: Math.floor(totalHours / 24),
    hours: totalHours % 24,
  };
}

function parseCloudTagline(tagline: string): { trackLabel: string; summary: string } {
  const match = tagline.match(/^\[Co-Création(?:\s*·\s*([^\]]+))?\]\s*(.*)$/s);
  if (match) {
    return {
      trackLabel: (match[1] || '').trim(),
      summary: (match[2] || '').trim(),
    };
  }
  return { trackLabel: '', summary: tagline };
}

export interface CoCreationSubmission {
  authorName: string;
  contact: string;
  trackId: string;
  trackTitle: string;
  mode: string;
  ageGroup: string;
  title: string;
  description: string;
}

export function CoCreationPage({
  cloudUser = null,
  defaultName = '',
  defaultEmail = '',
  onBack,
  onSubmitIdea,
  onNotify,
}: {
  cloudUser?: User | null;
  defaultName?: string;
  defaultEmail?: string;
  onBack: () => void;
  onSubmitIdea?: (submission: CoCreationSubmission) => void;
  onNotify?: (message: string, tone?: 'success' | 'info' | 'error') => void;
}) {
  const { locale, setLocale, dir, isRtl } = useI18n();
  const content = CO_CREATION_CONTENT[locale];
  const extras = CO_CREATION_EXTRAS[locale];
  const formRef = useRef<HTMLElement | null>(null);
  const tracksRef = useRef<HTMLElement | null>(null);

  const [sparkSeed, setSparkSeed] = useState(0);
  const [votedIds, setVotedIds] = useState<string[]>(() => loadVotedIds());
  const [communityIdeas, setCommunityIdeas] = useState<StoredIdea[]>(() =>
    loadCommunityIdeas()
  );
  const [cloudIdeas, setCloudIdeas] = useState<CloudMoonshotIdea[]>([]);
  const [cloudConnected, setCloudConnected] = useState(false);
  const [hasCloudBadge, setHasCloudBadge] = useState<boolean>(() => loadCloudBadgeFlag());
  const [submitting, setSubmitting] = useState(false);

  const [countdown, setCountdown] = useState(() => getQuarterCountdown(Date.now()));
  const [quizStep, setQuizStep] = useState(0);
  const [quizAnswers, setQuizAnswers] = useState<CoCreationTrackKey[]>([]);

  const [authorName, setAuthorName] = useState(defaultName);
  const [contact, setContact] = useState(defaultEmail);
  const [selectedTrackId, setSelectedTrackId] = useState(
    content.tracks.items[0]?.id || 'strategy'
  );
  const [modeIndex, setModeIndex] = useState(0);
  const [ageIndex, setAgeIndex] = useState(0);
  const [ideaTitle, setIdeaTitle] = useState('');
  const [ideaMessage, setIdeaMessage] = useState('');
  const [formError, setFormError] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setCountdown(getQuarterCountdown(Date.now()));
    }, 60_000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    const unsub = subscribePublicMoonshots((items) => {
      const tagged = items.filter((item) =>
        item.tagline.startsWith(COCREATION_TAG_PREFIX)
      );
      setCloudIdeas(tagged);
      setCloudConnected(true);
    }, 40);
    return () => unsub();
  }, []);

  const currentSpark = useMemo(() => {
    const { domains, audiences, outcomes, template } = content.spark;
    const dIdx = (sparkSeed * 5 + 1) % domains.length;
    const aIdx = (sparkSeed * 3 + 2) % audiences.length;
    const oIdx = (sparkSeed * 7 + 3) % outcomes.length;
    return {
      domain: domains[dIdx],
      audience: audiences[aIdx],
      outcome: outcomes[oIdx],
      sentence: template
        .replace('{domain}', domains[dIdx])
        .replace('{audience}', audiences[aIdx])
        .replace('{outcome}', outcomes[oIdx]),
    };
  }, [content.spark, sparkSeed]);

  const scrollToForm = (trackId?: string) => {
    if (trackId) setSelectedTrackId(trackId);
    formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleUseSpark = () => {
    setIdeaTitle(currentSpark.domain.charAt(0).toUpperCase() + currentSpark.domain.slice(1));
    setIdeaMessage(currentSpark.sentence);
    setSubmitted(false);
    scrollToForm();
  };

  const handleToggleVote = (id: string) => {
    setVotedIds((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      try {
        window.localStorage.setItem(VOTES_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore quota errors
      }
      return next;
    });
  };

  const handleVoteCloudIdea = async (ideaId: string) => {
    if (votedIds.includes(ideaId)) return;
    if (!cloudUser?.emailVerified) {
      onNotify?.(extras.cloud.verifyToVote, 'info');
      return;
    }
    const next = [...votedIds, ideaId];
    setVotedIds(next);
    try {
      window.localStorage.setItem(VOTES_STORAGE_KEY, JSON.stringify(next));
      await voteMoonshotInCloud(ideaId);
    } catch {
      onNotify?.(extras.cloud.syncError, 'error');
    }
  };

  const quizDone = quizAnswers.length >= extras.quiz.questions.length;
  const recommendedTrackKey = useMemo<CoCreationTrackKey>(() => {
    if (quizAnswers.length === 0) return 'strategy';
    const counts: Record<CoCreationTrackKey, number> = {
      strategy: 0,
      culture: 0,
      product: 0,
      story: 0,
      partners: 0,
    };
    for (const key of quizAnswers) {
      counts[key] += 1;
    }
    let best: CoCreationTrackKey = quizAnswers[0];
    let bestScore = -1;
    (Object.keys(counts) as CoCreationTrackKey[]).forEach((k) => {
      if (counts[k] > bestScore) {
        best = k;
        bestScore = counts[k];
      }
    });
    return best;
  }, [quizAnswers]);

  const recommendedTrack =
    content.tracks.items.find((t) => t.id === recommendedTrackKey) ||
    content.tracks.items[0];

  const handleQuizAnswer = (track: CoCreationTrackKey) => {
    setQuizAnswers((prev) => {
      const next = [...prev.slice(0, quizStep), track];
      return next;
    });
    if (quizStep < extras.quiz.questions.length - 1) {
      setQuizStep((s) => s + 1);
    }
  };

  const handleRestartQuiz = () => {
    setQuizStep(0);
    setQuizAnswers([]);
  };

  const badgeStatus = useMemo(() => {
    const ownsCloudIdea = Boolean(
      cloudUser && cloudIdeas.some((item) => item.creatorUid === cloudUser.uid)
    );
    return {
      curious: votedIds.length >= 1,
      voice: votedIds.length >= 3,
      builder: communityIdeas.length >= 1,
      cloud: hasCloudBadge || ownsCloudIdea,
    };
  }, [votedIds.length, communityIdeas.length, hasCloudBadge, cloudUser, cloudIdeas]);

  const unlockedBadgesCount = Object.values(badgeStatus).filter(Boolean).length;

  const handleShare = async () => {
    const url = `${window.location.origin}${window.location.pathname}#co-creation`;
    const shareText = `${content.banner.title}\n${content.banner.subtitle}\n${url}`;
    try {
      await navigator.clipboard.writeText(shareText);
      setCopied(true);
      onNotify?.(content.nav.copied, 'success');
      window.setTimeout(() => setCopied(false), 2400);
    } catch {
      onNotify?.(url, 'info');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authorName.trim() || !ideaTitle.trim() || !ideaMessage.trim()) {
      setFormError(content.form.errorMissing);
      return;
    }
    setFormError('');
    setSubmitting(true);
    const trackObj =
      content.tracks.items.find((t) => t.id === selectedTrackId) ||
      content.tracks.items[0];
    const modeLabel = content.form.modes[modeIndex] || content.form.modes[0];
    const ageLabel = content.form.ageOptions[ageIndex] || content.form.ageOptions[0];

    const entry: StoredIdea = {
      id: `idea-${Date.now()}`,
      authorName: authorName.trim(),
      trackTitle: trackObj.title,
      mode: modeLabel,
      title: ideaTitle.trim(),
      summary: ideaMessage.trim(),
      createdAt: new Date().toISOString(),
    };

    setCommunityIdeas((prev) => {
      const next = [entry, ...prev].slice(0, 20);
      try {
        window.localStorage.setItem(IDEAS_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });

    onSubmitIdea?.({
      authorName: entry.authorName,
      contact: contact.trim(),
      trackId: trackObj.id,
      trackTitle: trackObj.title,
      mode: modeLabel,
      ageGroup: ageLabel,
      title: entry.title,
      description: entry.summary,
    });

    let syncedToCloud = false;
    if (cloudUser) {
      try {
        await createMoonshotInCloud(cloudUser, {
          title: entry.title,
          tagline: `${COCREATION_TAG_PREFIX} · ${trackObj.title}] ${entry.summary}`.slice(0, 240),
          category: 'Social',
          horizon: '6 mois',
          worldFirstReason: `${modeLabel} · ${entry.authorName}`.slice(0, 300),
        });
        syncedToCloud = true;
        setHasCloudBadge(true);
        try {
          window.localStorage.setItem(CLOUD_BADGE_KEY, '1');
        } catch {
          // ignore
        }
      } catch {
        onNotify?.(extras.cloud.syncError, 'info');
      }
    }

    setIdeaTitle('');
    setIdeaMessage('');
    setSubmitted(true);
    setSubmitting(false);
    onNotify?.(syncedToCloud ? extras.cloud.syncSuccess : content.form.successTitle, 'success');
  };

  return (
    <div
      dir={dir}
      data-no-translate="true"
      className="min-h-dvh bg-[#F6F7F5] text-petrol-950 dark:bg-[#062328] dark:text-slate-100"
    >
      {/* Clean Sticky Navigation Header */}
      <header className="sticky top-0 z-40 border-b border-petrol-900/10 bg-white/95 backdrop-blur-xl dark:border-white/10 dark:bg-[#1A1E36]/95">
        <div className="mx-auto flex h-14 sm:h-16 max-w-6xl items-center justify-between gap-2 sm:gap-3 px-3 sm:px-6 lg:px-8">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex h-9 sm:min-h-[40px] items-center gap-1.5 sm:gap-2 rounded-lg px-2 text-xs sm:text-sm font-semibold text-petrol-900 hover:bg-petrol-50 dark:text-slate-100 dark:hover:bg-white/10 transition-colors cursor-pointer shrink-0 max-w-[42vw] sm:max-w-none"
          >
            <ArrowLeft className={`h-4 w-4 shrink-0 ${isRtl ? 'rotate-180' : ''}`} />
            <span className="truncate">{content.nav.back}</span>
          </button>

          {/* Compact 5-language segmented selector (desktop / tablet) */}
          <div
            role="group"
            aria-label="Language"
            className="hidden md:flex items-center gap-0.5 rounded-lg bg-petrol-50 p-1 dark:bg-white/10 overflow-x-auto no-scrollbar"
          >
            {LOCALES.map((loc) => {
              const active = locale === loc.code;
              return (
                <button
                  key={loc.code}
                  type="button"
                  onClick={() => setLocale(loc.code)}
                  className={`min-h-[32px] rounded-md px-2.5 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-petrol-900 text-white dark:bg-apricot-500 dark:text-petrol-950'
                      : 'text-petrol-800 hover:bg-white/80 dark:text-slate-200 dark:hover:bg-white/10'
                  }`}
                >
                  {loc.shortLabel}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0 min-w-0">
            <button
              type="button"
              onClick={handleShare}
              aria-label={copied ? content.nav.copied : content.nav.share}
              title={copied ? content.nav.copied : content.nav.share}
              className="inline-flex h-9 w-9 sm:h-10 sm:w-auto sm:px-3.5 items-center justify-center gap-2 rounded-lg border border-petrol-200 text-xs font-bold text-petrol-900 hover:bg-petrol-50 dark:border-white/15 dark:text-slate-100 dark:hover:bg-white/10 transition-colors cursor-pointer shrink-0"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-emerald-600 shrink-0" /> : <Copy className="h-3.5 w-3.5 shrink-0" />}
              <span className="hidden sm:inline">{copied ? content.nav.copied : content.nav.share}</span>
            </button>
            <button
              type="button"
              onClick={() => scrollToForm()}
              className="inline-flex h-9 sm:h-10 items-center rounded-full bg-apricot-500 px-3 sm:px-4 text-xs sm:text-sm font-extrabold text-petrol-950 hover:bg-apricot-400 transition-colors cursor-pointer whitespace-nowrap max-w-[148px] sm:max-w-none"
            >
              <span className="truncate">{content.nav.scrollToForm}</span>
            </button>
          </div>
        </div>

        {/* Dedicated compact language strip on mobile */}
        <div
          role="group"
          aria-label="Language"
          className="md:hidden border-t border-petrol-900/8 dark:border-white/10 px-3 py-1.5 bg-white/80 dark:bg-[#1A1E36]/80"
        >
          <div className="mx-auto grid max-w-md grid-cols-5 gap-1 rounded-lg bg-petrol-50 p-0.5 dark:bg-white/10">
            {LOCALES.map((loc) => {
              const active = locale === loc.code;
              return (
                <button
                  key={loc.code}
                  type="button"
                  onClick={() => setLocale(loc.code)}
                  className={`min-h-[30px] rounded-md px-1 text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-petrol-900 text-white dark:bg-apricot-500 dark:text-petrol-950'
                      : 'text-petrol-800 hover:bg-white/80 dark:text-slate-200 dark:hover:bg-white/10'
                  }`}
                >
                  {loc.shortLabel}
                </button>
              );
            })}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-16 sm:space-y-24">
        {/* Editorial Hero with Illustrated Backdrop */}
        <motion.section
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: EASE_SMOOTH }}
          className="relative overflow-hidden rounded-3xl bg-petrol-950 min-h-[420px] sm:min-h-[480px] flex items-end"
        >
          <img
            src={heroIllustration}
            alt={content.hero.title}
            className="absolute inset-0 h-full w-full object-cover object-center"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-petrol-950/96 via-petrol-950/82 to-petrol-950/42"
          />
          <div className="relative z-10 w-full max-w-3xl p-5 sm:p-10 lg:p-12 space-y-5 text-white">
            <div className="space-y-4 rounded-2xl bg-petrol-950/45 p-4 sm:p-6 backdrop-blur-[3px] border border-white/10">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-apricot-300">
                {content.hero.kicker}
              </p>
              <h1 className="font-display text-3xl sm:text-5xl font-extrabold tracking-tight leading-[1.1] [text-wrap:balance]">
                {content.hero.title}
              </h1>
              <p className="max-w-2xl text-sm sm:text-base leading-relaxed text-white/95">
                {content.hero.lead}
              </p>
              <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3 pt-1">
                <button
                  type="button"
                  data-keep-label="true"
                  onClick={() => scrollToForm()}
                  className="btn-amber inline-flex min-h-[46px] w-full sm:w-auto items-center justify-center gap-2 rounded-full bg-apricot-500 px-6 text-sm font-extrabold text-petrol-950 hover:bg-apricot-400 transition-colors cursor-pointer"
                >
                  <span className="text-center leading-tight">{content.hero.primaryCta}</span>
                  <ArrowRight className={`h-4 w-4 shrink-0 ${isRtl ? 'rotate-180' : ''}`} />
                </button>
                <button
                  type="button"
                  data-keep-label="true"
                  onClick={() =>
                    tracksRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
                  }
                  className="inline-flex min-h-[46px] w-full sm:w-auto items-center justify-center rounded-full border border-white/40 bg-white/15 px-6 text-sm font-semibold text-white backdrop-blur-sm hover:bg-white/25 transition-colors cursor-pointer"
                >
                  {content.hero.secondaryCta}
                </button>
              </div>
              <p className="pt-1 text-xs text-white/85 tracking-wide">
                {content.hero.principlesLine}
              </p>
            </div>
          </div>
        </motion.section>

        {/* Quarterly Idea Challenge Strip with Live Countdown */}
        <section className="rounded-3xl border border-apricot-400/50 bg-[#FFF9F0] p-6 sm:p-8 dark:border-apricot-500/30 dark:bg-[#132C35]">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="space-y-2 max-w-2xl">
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-apricot-700 dark:text-apricot-300">
                {extras.challenge.kicker}
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-petrol-950 dark:text-white leading-tight">
                {extras.challenge.title}
              </h2>
              <p className="text-sm sm:text-base leading-relaxed text-slate-700 dark:text-slate-300">
                {extras.challenge.subtitle}
              </p>
              <p className="pt-1 text-xs font-semibold text-petrol-800 dark:text-slate-300">
                {extras.challenge.stageLabel} :{' '}
                {extras.challenge.stages.received} → {extras.challenge.stages.review} →{' '}
                {extras.challenge.stages.pilot} → {extras.challenge.stages.launched}
              </p>
            </div>
            <div className="flex flex-col items-start lg:items-end gap-3 shrink-0">
              <div className="flex items-center gap-2 text-petrol-900 dark:text-apricot-300">
                <Timer className="h-4 w-4 shrink-0" />
                <span className="text-xs font-semibold uppercase tracking-wide">
                  {extras.challenge.countdownLabel}
                </span>
              </div>
              <p className="font-display text-3xl sm:text-4xl font-extrabold tabular-nums text-petrol-950 dark:text-white">
                {countdown.days}
                <span className="text-lg font-bold text-apricot-600 dark:text-apricot-300 ms-0.5 me-2">
                  {extras.challenge.daysUnit}
                </span>
                {String(countdown.hours).padStart(2, '0')}
                <span className="text-lg font-bold text-apricot-600 dark:text-apricot-300 ms-0.5">
                  {extras.challenge.hoursUnit}
                </span>
              </p>
              <button
                type="button"
                onClick={() => scrollToForm('culture')}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-petrol-900 px-5 text-xs sm:text-sm font-bold text-white hover:bg-petrol-800 dark:bg-apricot-500 dark:text-petrol-950 dark:hover:bg-apricot-400 transition-colors cursor-pointer"
              >
                <Sparkles className="h-4 w-4" />
                <span>{extras.challenge.cta}</span>
              </button>
            </div>
          </div>
        </section>

        {/* Chapter 01 — Manifesto */}
        <section className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-12 items-start">
          <div className="lg:col-span-4 space-y-2">
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-apricot-600 dark:text-apricot-300">
              {content.manifesto.chapter}
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-petrol-950 dark:text-white leading-tight">
              {content.manifesto.title}
            </h2>
          </div>
          <div className="lg:col-span-8 space-y-5">
            {content.manifesto.paragraphs.map((p, i) => (
              <p
                key={i}
                className="text-base sm:text-lg leading-relaxed text-slate-700 dark:text-slate-300"
              >
                {p}
              </p>
            ))}
            <blockquote className="mt-6 border-s-4 border-apricot-500 ps-5 py-1">
              <p className="font-display text-lg sm:text-xl font-bold text-petrol-900 dark:text-white leading-snug">
                « {content.manifesto.quote} »
              </p>
              <footer className="mt-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
                {content.manifesto.quoteAuthor}
              </footer>
            </blockquote>
          </div>
        </section>

        {/* Chapter 02 — Who We Seek + Illustration */}
        <section className="grid grid-cols-1 gap-10 lg:grid-cols-12 items-center">
          <div className="lg:col-span-6 overflow-hidden rounded-3xl bg-white shadow-sm dark:bg-petrol-900">
            <img
              src={mindsIllustration}
              alt={content.who.title}
              className="aspect-[4/3] w-full object-cover"
            />
          </div>
          <div className="lg:col-span-6 space-y-6">
            <div className="space-y-2">
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-apricot-600 dark:text-apricot-300">
                {content.who.chapter}
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-petrol-950 dark:text-white">
                {content.who.title}
              </h2>
              <p className="text-sm sm:text-base leading-relaxed text-slate-600 dark:text-slate-300">
                {content.who.intro}
              </p>
            </div>
            <div className="divide-y divide-petrol-900/10 dark:divide-white/10">
              {content.who.pillars.map((pillar, i) => (
                <div key={i} className="py-3.5 first:pt-0 last:pb-0 space-y-1">
                  <h3 className="font-display text-sm sm:text-base font-bold text-petrol-950 dark:text-white">
                    {pillar.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                    {pillar.text}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Chapter 03 — Five Collaboration Tracks */}
        <section ref={tracksRef} className="scroll-mt-24 space-y-8">
          <div className="max-w-2xl space-y-2">
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-apricot-600 dark:text-apricot-300">
              {content.tracks.chapter}
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-petrol-950 dark:text-white">
              {content.tracks.title}
            </h2>
            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300">
              {content.tracks.intro}
            </p>
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {content.tracks.items.map((track) => (
              <button
                key={track.id}
                type="button"
                onClick={() => scrollToForm(track.id)}
                className="group text-start rounded-2xl bg-white p-6 border border-petrol-900/8 hover:border-apricot-400 transition-colors dark:bg-[#073e46] dark:border-white/10 dark:hover:border-apricot-400 cursor-pointer flex flex-col justify-between gap-4"
              >
                <div className="space-y-2.5">
                  <p className="font-mono text-xs font-bold text-apricot-600 dark:text-apricot-300">
                    {track.num} · {track.roleLine}
                  </p>
                  <h3 className="font-display text-lg font-extrabold text-petrol-950 dark:text-white leading-snug">
                    {track.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                    {track.description}
                  </p>
                </div>
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-petrol-800 group-hover:text-apricot-700 dark:text-apricot-300 dark:group-hover:text-apricot-200 transition-colors">
                  <span>{content.nav.scrollToForm}</span>
                  <ArrowRight className={`h-3.5 w-3.5 shrink-0 transition-transform group-hover:translate-x-0.5 ${isRtl ? 'rotate-180 group-hover:-translate-x-0.5' : ''}`} />
                </span>
              </button>
            ))}
          </div>
        </section>

        {/* Interactive 3-Question Orientation Quiz */}
        <section className="rounded-3xl border border-petrol-900/10 bg-white p-6 sm:p-10 dark:border-white/10 dark:bg-[#073e46]">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 items-start">
            <div className="lg:col-span-5 space-y-2.5">
              <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-apricot-600 dark:text-apricot-300">
                <Compass className="h-4 w-4" />
                <span>{extras.quiz.chapter}</span>
              </div>
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-petrol-950 dark:text-white leading-tight">
                {extras.quiz.title}
              </h2>
              <p className="text-sm sm:text-base leading-relaxed text-slate-600 dark:text-slate-300">
                {extras.quiz.intro}
              </p>
            </div>

            <div className="lg:col-span-7">
              {!quizDone ? (
                <div className="space-y-5">
                  <div className="flex items-center justify-between gap-4">
                    <span className="text-xs font-bold text-petrol-800 dark:text-slate-300 tabular-nums">
                      {extras.quiz.stepLabel
                        .replace('{current}', String(quizStep + 1))
                        .replace('{total}', String(extras.quiz.questions.length))}
                    </span>
                    <div className="h-1.5 flex-1 max-w-[180px] overflow-hidden rounded-full bg-petrol-100 dark:bg-white/10">
                      <div
                        className="h-full bg-apricot-500 transition-all duration-300"
                        style={{
                          width: `${((quizStep + 1) / extras.quiz.questions.length) * 100}%`,
                        }}
                      />
                    </div>
                  </div>
                  <h3 className="font-display text-lg sm:text-xl font-bold text-petrol-950 dark:text-white">
                    {extras.quiz.questions[quizStep].prompt}
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {extras.quiz.questions[quizStep].options.map((opt, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => handleQuizAnswer(opt.track)}
                        className="text-start min-h-[56px] rounded-2xl border border-petrol-900/12 bg-petrol-50/50 px-4 py-3 text-sm font-semibold text-petrol-950 hover:border-apricot-500 hover:bg-apricot-50/60 dark:border-white/10 dark:bg-white/5 dark:text-slate-100 dark:hover:border-apricot-400 transition-colors cursor-pointer"
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="rounded-2xl border border-apricot-400/60 bg-apricot-50/60 p-6 space-y-4 dark:border-apricot-500/35 dark:bg-apricot-500/10">
                  <p className="text-xs font-bold uppercase tracking-[0.14em] text-apricot-700 dark:text-apricot-300">
                    {extras.quiz.resultKicker}
                  </p>
                  <div className="space-y-1.5">
                    <h3 className="font-display text-xl sm:text-2xl font-extrabold text-petrol-950 dark:text-white">
                      {recommendedTrack.num} · {recommendedTrack.title}
                    </h3>
                    <p className="text-xs font-semibold text-petrol-700 dark:text-apricot-300">
                      {recommendedTrack.roleLine}
                    </p>
                    <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                      {extras.quiz.resultIntro}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    <button
                      type="button"
                      onClick={() => scrollToForm(recommendedTrack.id)}
                      className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-petrol-900 px-5 text-sm font-bold text-white hover:bg-petrol-800 dark:bg-apricot-500 dark:text-petrol-950 dark:hover:bg-apricot-400 transition-colors cursor-pointer"
                    >
                      <span>{extras.quiz.chooseTrackBtn}</span>
                      <ArrowRight className={`h-4 w-4 ${isRtl ? 'rotate-180' : ''}`} />
                    </button>
                    <button
                      type="button"
                      onClick={handleRestartQuiz}
                      className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-petrol-300 bg-white px-4 text-xs font-bold text-petrol-900 hover:border-apricot-500 dark:border-white/20 dark:bg-white/5 dark:text-slate-100 cursor-pointer"
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                      <span>{extras.quiz.restartBtn}</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Chapter 04 — Intuitive Idea Spark Generator */}
        <section className="rounded-3xl bg-petrol-900 p-6 sm:p-10 text-white">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 items-center">
            <div className="lg:col-span-5 space-y-2">
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-apricot-300">
                {content.spark.chapter}
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight">
                {content.spark.title}
              </h2>
              <p className="text-sm leading-relaxed text-white/80">
                {content.spark.intro}
              </p>
            </div>
            <div className="lg:col-span-7 space-y-5">
              <div className="rounded-2xl bg-white/10 p-6 backdrop-blur-sm border border-white/15">
                <p className="font-display text-lg sm:text-2xl font-bold leading-snug text-white">
                  {currentSpark.sentence}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => setSparkSeed((s) => s + 1)}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-white/30 bg-white/10 px-5 text-sm font-semibold text-white hover:bg-white/20 transition-colors cursor-pointer"
                >
                  <RefreshCw className="h-4 w-4" />
                  <span>{content.spark.generateBtn}</span>
                </button>
                <button
                  type="button"
                  onClick={handleUseSpark}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-apricot-500 px-5 text-sm font-extrabold text-petrol-950 hover:bg-apricot-400 transition-colors cursor-pointer"
                >
                  <span>{content.spark.useIdeaBtn}</span>
                  <ArrowRight className={`h-4 w-4 ${isRtl ? 'rotate-180' : ''}`} />
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Chapter 05 — Impact & Community Illustration */}
        <section className="grid grid-cols-1 gap-10 lg:grid-cols-12 items-center">
          <div className="lg:col-span-5 space-y-6 order-2 lg:order-1">
            <div className="space-y-2">
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-apricot-600 dark:text-apricot-300">
                {content.impact.chapter}
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-petrol-950 dark:text-white">
                {content.impact.title}
              </h2>
              <p className="text-sm sm:text-base leading-relaxed text-slate-600 dark:text-slate-300">
                {content.impact.intro}
              </p>
            </div>
            <div className="grid grid-cols-3 gap-4 border-t border-petrol-900/10 pt-5 dark:border-white/10">
              {content.impact.metrics.map((m, i) => (
                <div key={i} className="space-y-1">
                  <p className="font-display text-2xl sm:text-3xl font-extrabold text-petrol-900 dark:text-apricot-300 tabular-nums">
                    {m.value}
                  </p>
                  <p className="text-xs leading-snug text-slate-600 dark:text-slate-400">
                    {m.label}
                  </p>
                </div>
              ))}
            </div>
          </div>
          <div className="lg:col-span-7 overflow-hidden rounded-3xl bg-white shadow-sm dark:bg-petrol-900 order-1 lg:order-2">
            <img
              src={impactIllustration}
              alt={content.impact.title}
              className="aspect-[4/3] w-full object-cover"
            />
          </div>
        </section>

        {/* Chapter 06 — Upvoteable Community Idea Seeds + Live Cloud Sync */}
        <section className="space-y-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-2xl space-y-2">
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-apricot-600 dark:text-apricot-300">
                {content.ideasWall.chapter}
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-petrol-950 dark:text-white">
                {content.ideasWall.title}
              </h2>
              <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300">
                {content.ideasWall.intro}
              </p>
            </div>
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-petrol-800 dark:text-slate-300 shrink-0">
              {cloudConnected && cloudUser ? (
                <>
                  <Cloud className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                  <span>{extras.cloud.liveLabel}</span>
                </>
              ) : (
                <>
                  <CloudOff className="h-4 w-4 text-slate-500" />
                  <span>{extras.cloud.localLabel}</span>
                </>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {content.ideasWall.seeds.map((seed) => {
              const voted = votedIds.includes(seed.id);
              const count = seed.baseVotes + (voted ? 1 : 0);
              const stage: IdeaLifecycleStage =
                extras.challenge.seedStages[seed.id] || 'review';
              return (
                <div
                  key={seed.id}
                  className="rounded-2xl border border-petrol-900/10 bg-white p-5 flex items-start justify-between gap-4 dark:border-white/10 dark:bg-[#073e46]"
                >
                  <div className="space-y-1.5 min-w-0">
                    <p className="text-xs font-semibold text-apricot-600 dark:text-apricot-300">
                      {seed.category} · {extras.challenge.stages[stage]}
                    </p>
                    <h3 className="font-display text-base font-extrabold text-petrol-950 dark:text-white">
                      {seed.title}
                    </h3>
                    <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                      {seed.summary}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleToggleVote(seed.id)}
                    aria-pressed={voted}
                    className={`shrink-0 inline-flex min-h-[44px] min-w-[48px] flex-col items-center justify-center rounded-xl border px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                      voted
                        ? 'border-petrol-900 bg-petrol-900 text-white dark:border-apricot-500 dark:bg-apricot-500 dark:text-petrol-950'
                        : 'border-petrol-200 bg-petrol-50/70 text-petrol-900 hover:border-apricot-500 dark:border-white/15 dark:bg-white/5 dark:text-slate-100'
                    }`}
                  >
                    <ThumbsUp className="h-3.5 w-3.5 mb-0.5" />
                    <span className="tabular-nums">{count}</span>
                  </button>
                </div>
              );
            })}
          </div>

          {cloudIdeas.length > 0 && (
            <div className="pt-4 space-y-3">
              <p className="text-xs font-bold uppercase tracking-[0.12em] text-petrol-700 dark:text-apricot-300">
                {extras.cloud.syncedCount.replace('{count}', String(cloudIdeas.length))}
              </p>
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {cloudIdeas.slice(0, 8).map((idea) => {
                  const parsed = parseCloudTagline(idea.tagline);
                  const voted = votedIds.includes(idea.id);
                  return (
                    <div
                      key={idea.id}
                      className="rounded-2xl border border-petrol-300/70 bg-white p-4 flex items-start justify-between gap-4 dark:border-apricot-500/30 dark:bg-[#073e46]"
                    >
                      <div className="space-y-1 min-w-0">
                        <p className="text-xs font-semibold text-petrol-700 dark:text-apricot-300">
                          {extras.cloud.cloudTag}
                          {parsed.trackLabel ? ` · ${parsed.trackLabel}` : ''} ·{' '}
                          {extras.challenge.stages.received}
                        </p>
                        <p className="font-display text-sm sm:text-base font-extrabold text-petrol-950 dark:text-white">
                          {idea.title}
                        </p>
                        <p className="text-xs sm:text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                          {parsed.summary}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleVoteCloudIdea(idea.id)}
                        aria-pressed={voted}
                        className={`shrink-0 inline-flex min-h-[44px] min-w-[48px] flex-col items-center justify-center rounded-xl border px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                          voted
                            ? 'border-petrol-900 bg-petrol-900 text-white dark:border-apricot-500 dark:bg-apricot-500 dark:text-petrol-950'
                            : 'border-petrol-200 bg-petrol-50/70 text-petrol-900 hover:border-apricot-500 dark:border-white/15 dark:bg-white/5 dark:text-slate-100'
                        }`}
                      >
                        <ThumbsUp className="h-3.5 w-3.5 mb-0.5" />
                        <span className="tabular-nums">{idea.votes}</span>
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {communityIdeas.length > 0 && (
            <div className="pt-4 space-y-3">
              <p className="text-xs font-bold uppercase tracking-[0.12em] text-slate-500 dark:text-slate-400">
                {content.form.recentTitle}
              </p>
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {communityIdeas.slice(0, 4).map((idea) => (
                  <div
                    key={idea.id}
                    className="rounded-2xl border border-apricot-300/60 bg-apricot-50/60 p-4 space-y-1 dark:border-apricot-500/30 dark:bg-apricot-500/10"
                  >
                    <p className="text-xs text-slate-600 dark:text-slate-300">
                      {content.ideasWall.communityLabel} · {idea.trackTitle} ·{' '}
                      {extras.challenge.stages.received} · {idea.authorName}
                    </p>
                    <p className="font-display text-sm font-extrabold text-petrol-950 dark:text-white">
                      {idea.title}
                    </p>
                    <p className="text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                      {idea.summary}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* Co-Creator Recognition Badges */}
        <section className="space-y-6">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-2xl space-y-2">
              <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-apricot-600 dark:text-apricot-300">
                <Award className="h-4 w-4" />
                <span>{extras.badges.chapter}</span>
              </div>
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-petrol-950 dark:text-white">
                {extras.badges.title}
              </h2>
              <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300">
                {extras.badges.intro}
              </p>
            </div>
            <p className="font-mono text-xs font-bold text-petrol-800 dark:text-apricot-300 tabular-nums shrink-0">
              {extras.badges.progressLabel
                .replace('{done}', String(unlockedBadgesCount))
                .replace('{total}', String(extras.badges.items.length))}
            </p>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {extras.badges.items.map((badge) => {
              const unlocked = badgeStatus[badge.id];
              return (
                <div
                  key={badge.id}
                  className={`rounded-2xl border p-5 space-y-2 transition-colors ${
                    unlocked
                      ? 'border-apricot-400 bg-apricot-50/70 dark:border-apricot-500/50 dark:bg-apricot-500/12'
                      : 'border-petrol-900/10 bg-white dark:border-white/10 dark:bg-[#073e46]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <Award
                      className={`h-5 w-5 ${
                        unlocked
                          ? 'text-apricot-600 dark:text-apricot-300'
                          : 'text-slate-400 dark:text-slate-500'
                      }`}
                    />
                    <span className="text-[11px] font-bold text-petrol-800 dark:text-slate-300">
                      {unlocked ? extras.badges.unlocked : extras.badges.locked}
                    </span>
                  </div>
                  <h3 className="font-display text-base font-extrabold text-petrol-950 dark:text-white">
                    {badge.title}
                  </h3>
                  <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                    {badge.description}
                  </p>
                  <p className="font-mono text-[11px] font-semibold text-apricot-700 dark:text-apricot-300">
                    {badge.ruleLabel}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {/* Contribution & Recognition Charter */}
        <section className="border-t border-petrol-900/10 pt-12 space-y-8 dark:border-white/10">
          <div className="max-w-2xl space-y-2">
            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-apricot-600 dark:text-apricot-300">
              <ShieldCheck className="h-4 w-4" />
              <span>{extras.charter.chapter}</span>
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-petrol-950 dark:text-white">
              {extras.charter.title}
            </h2>
            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300">
              {extras.charter.intro}
            </p>
          </div>
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            {extras.charter.items.map((item) => (
              <div
                key={item.num}
                className="border-s-2 border-apricot-500 ps-5 space-y-1.5"
              >
                <p className="font-mono text-xs font-bold text-apricot-600 dark:text-apricot-300">
                  {item.num}
                </p>
                <h3 className="font-display text-base sm:text-lg font-extrabold text-petrol-950 dark:text-white">
                  {item.title}
                </h3>
                <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                  {item.text}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Chapter 07 — Collaborator & Idea Submission Form */}
        <section
          ref={formRef}
          className="scroll-mt-24 rounded-3xl border border-petrol-900/10 bg-white p-6 sm:p-10 dark:border-white/10 dark:bg-[#073e46]"
        >
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            <div className="lg:col-span-4 space-y-3">
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-apricot-700 dark:text-apricot-300">
                {content.form.chapter}
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-petrol-950 dark:text-white">
                {content.form.title}
              </h2>
              <p className="text-sm sm:text-base leading-relaxed text-slate-600 dark:text-slate-300">
                {content.form.intro}
              </p>
            </div>

            <form onSubmit={handleSubmit} className="lg:col-span-8 space-y-4">
              {submitted && (
                <div className="rounded-2xl border border-emerald-300 bg-emerald-50 p-4 text-sm text-emerald-950 flex items-start gap-3 dark:border-emerald-500/40 dark:bg-emerald-950/40 dark:text-emerald-100">
                  <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600 mt-0.5" />
                  <div>
                    <p className="font-bold">{content.form.successTitle}</p>
                    <p className="text-xs sm:text-sm opacity-90">{content.form.successText}</p>
                  </div>
                </div>
              )}

              {formError && (
                <p className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs font-semibold text-rose-800 dark:bg-rose-950/40 dark:border-rose-500/30 dark:text-rose-200">
                  {formError}
                </p>
              )}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="field-label" htmlFor="cc-name">
                    {content.form.nameLabel}
                  </label>
                  <input
                    id="cc-name"
                    type="text"
                    value={authorName}
                    onChange={(e) => setAuthorName(e.target.value)}
                    placeholder={content.form.namePlaceholder}
                    className="field-input"
                  />
                </div>
                <div>
                  <label className="field-label" htmlFor="cc-contact">
                    {content.form.emailLabel}
                  </label>
                  <input
                    id="cc-contact"
                    type="text"
                    value={contact}
                    onChange={(e) => setContact(e.target.value)}
                    placeholder={content.form.emailPlaceholder}
                    className="field-input"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3 items-stretch">
                <div className="flex flex-col min-w-0">
                  <label className="field-label flex-1 flex items-end" htmlFor="cc-track">
                    {content.form.trackLabel}
                  </label>
                  <select
                    id="cc-track"
                    value={selectedTrackId}
                    onChange={(e) => setSelectedTrackId(e.target.value)}
                    className="field-select mt-auto pe-7 text-[13px] sm:text-sm"
                  >
                    {content.tracks.items.map((tr) => (
                      <option key={tr.id} value={tr.id}>
                        {tr.title}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex flex-col min-w-0">
                  <label className="field-label flex-1 flex items-end" htmlFor="cc-mode">
                    {content.form.modeLabel}
                  </label>
                  <select
                    id="cc-mode"
                    value={modeIndex}
                    onChange={(e) => setModeIndex(Number(e.target.value))}
                    className="field-select mt-auto pe-7 text-[13px] sm:text-sm"
                  >
                    {content.form.modes.map((m, idx) => (
                      <option key={idx} value={idx}>
                        {m}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex flex-col min-w-0 sm:col-span-2 xl:col-span-1">
                  <label className="field-label flex-1 flex items-end" htmlFor="cc-age">
                    {content.form.ageLabel}
                  </label>
                  <select
                    id="cc-age"
                    value={ageIndex}
                    onChange={(e) => setAgeIndex(Number(e.target.value))}
                    className="field-select mt-auto pe-7 text-[13px] sm:text-sm"
                  >
                    {content.form.ageOptions.map((a, idx) => (
                      <option key={idx} value={idx}>
                        {a}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="field-label" htmlFor="cc-title">
                  {content.form.ideaTitleLabel}
                </label>
                <input
                  id="cc-title"
                  type="text"
                  value={ideaTitle}
                  onChange={(e) => setIdeaTitle(e.target.value)}
                  placeholder={content.form.ideaTitlePlaceholder}
                  className="field-input"
                />
              </div>

              <div>
                <label className="field-label" htmlFor="cc-message">
                  {content.form.messageLabel}
                </label>
                <textarea
                  id="cc-message"
                  rows={4}
                  value={ideaMessage}
                  onChange={(e) => setIdeaMessage(e.target.value)}
                  placeholder={content.form.messagePlaceholder}
                  className="field-input resize-y"
                />
              </div>

              {!cloudUser && (
                <p className="text-xs text-slate-600 dark:text-slate-300 flex items-center gap-2">
                  <CloudOff className="h-3.5 w-3.5 shrink-0" />
                  <span>{extras.cloud.signInHint}</span>
                </p>
              )}

              <button
                type="submit"
                data-keep-label="true"
                disabled={submitting}
                className="btn-amber inline-flex min-h-[48px] w-full sm:w-auto items-center justify-center gap-2 rounded-full bg-petrol-900 px-7 text-sm font-extrabold text-white hover:bg-petrol-800 disabled:opacity-60 dark:bg-apricot-500 dark:text-petrol-950 dark:hover:bg-apricot-400 transition-colors cursor-pointer"
              >
                <Send className="h-4 w-4 shrink-0" />
                <span>{content.form.submitBtn}</span>
              </button>
            </form>
          </div>
        </section>

        {/* Closing Share Invite */}
        <section className="border-t border-petrol-900/10 pt-10 pb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between dark:border-white/10">
          <div className="space-y-1 max-w-xl">
            <h2 className="font-display text-xl sm:text-2xl font-extrabold text-petrol-950 dark:text-white">
              {content.closing.title}
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              {content.closing.text}
            </p>
          </div>
          <button
            type="button"
            onClick={handleShare}
            className="self-start sm:self-center inline-flex min-h-[44px] items-center gap-2 rounded-full border border-petrol-300 bg-white px-5 text-sm font-bold text-petrol-900 hover:border-apricot-500 dark:border-white/20 dark:bg-white/5 dark:text-white transition-colors cursor-pointer"
          >
            {copied ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}
            <span>{copied ? content.nav.copied : content.closing.button}</span>
          </button>
        </section>
      </main>
    </div>
  );
}
