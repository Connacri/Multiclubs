import { useEffect, useState } from 'react';
import { CheckCircle2, Music, Palette, Sparkles, ThumbsUp, Vote } from 'lucide-react';
import type { User } from 'firebase/auth';
import {
  castClubVoteInCloud,
  subscribeClubVotes,
  subscribePublicMoonshots,
  voteMoonshotInCloud,
  type CloudMoonshotIdea,
} from '../../lib/firestoreSync';
import { JUKEBOX_OPTIONS, SEASON_IDENTITY_OPTIONS } from '../../utils/joyLab';

const VOTES_STORAGE_KEY = 'pulseclub_visitor_votes_v1';

interface VisitorVoteRecord {
  jukebox?: string;
  season?: string;
  moonshots: string[];
}

function loadVotedRecord(): VisitorVoteRecord {
  try {
    const raw = window.localStorage.getItem(VOTES_STORAGE_KEY);
    if (!raw) return { moonshots: [] };
    const parsed = JSON.parse(raw) as Partial<VisitorVoteRecord>;
    return {
      jukebox: typeof parsed.jukebox === 'string' ? parsed.jukebox : undefined,
      season: typeof parsed.season === 'string' ? parsed.season : undefined,
      moonshots: Array.isArray(parsed.moonshots)
        ? parsed.moonshots.filter((x): x is string => typeof x === 'string')
        : [],
    };
  } catch {
    return { moonshots: [] };
  }
}

function saveVotedRecord(record: VisitorVoteRecord) {
  try {
    window.localStorage.setItem(VOTES_STORAGE_KEY, JSON.stringify(record));
  } catch {
    // Ignore storage quota errors
  }
}

export function VisitorVotesPanel({
  user,
  onToast,
}: {
  user: User | null;
  onToast: (message: string, tone?: 'success' | 'info' | 'error') => void;
}) {
  const [moonshots, setMoonshots] = useState<CloudMoonshotIdea[]>([]);
  const [clubVotes, setClubVotes] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [submittingId, setSubmittingId] = useState<string | null>(null);
  const [voted, setVoted] = useState<VisitorVoteRecord>(() => loadVotedRecord());

  useEffect(() => {
    if (!user) {
      setMoonshots([]);
      setClubVotes({});
      setLoading(false);
      return;
    }
    let moonReady = false;
    let clubReady = false;
    const markReady = () => {
      if (moonReady && clubReady) setLoading(false);
    };
    const unsubMoon = subscribePublicMoonshots((items) => {
      setMoonshots(items);
      moonReady = true;
      markReady();
    });
    const unsubClub = subscribeClubVotes((map) => {
      setClubVotes(map);
      clubReady = true;
      markReady();
    });
    return () => {
      unsubMoon();
      unsubClub();
    };
  }, [user]);

  const activeJukeboxOptions = JUKEBOX_OPTIONS.filter((o) => o.id in clubVotes);
  const activeSeasonOptions = SEASON_IDENTITY_OPTIONS.filter((o) => o.id in clubVotes);
  const hasAnyVotes =
    moonshots.length > 0 || activeJukeboxOptions.length > 0 || activeSeasonOptions.length > 0;

  const ensureCanVote = (): boolean => {
    if (!user) {
      onToast('Connectez-vous pour voter.', 'info');
      return false;
    }
    if (!user.emailVerified) {
      onToast('Vérifiez votre adresse e-mail pour pouvoir voter.', 'info');
      return false;
    }
    return true;
  };

  const handleVoteMoonshot = async (ideaId: string) => {
    if (!ensureCanVote() || voted.moonshots.includes(ideaId)) return;
    setSubmittingId(ideaId);
    try {
      await voteMoonshotInCloud(ideaId);
      const next: VisitorVoteRecord = {
        ...voted,
        moonshots: [...voted.moonshots, ideaId],
      };
      setVoted(next);
      saveVotedRecord(next);
      onToast('Merci ! Votre vote a été enregistré.', 'success');
    } catch {
      onToast('Impossible d’enregistrer votre vote pour le moment.', 'error');
    } finally {
      setSubmittingId(null);
    }
  };

  const handleVoteClubOption = async (kind: 'jukebox' | 'season', optionId: string) => {
    if (!ensureCanVote()) return;
    if ((kind === 'jukebox' && voted.jukebox === optionId) || (kind === 'season' && voted.season === optionId)) {
      return;
    }
    setSubmittingId(optionId);
    try {
      await castClubVoteInCloud(kind, optionId);
      const next: VisitorVoteRecord = {
        ...voted,
        [kind]: optionId,
      };
      setVoted(next);
      saveVotedRecord(next);
      onToast('Merci ! Votre vote a été pris en compte.', 'success');
    } catch {
      onToast('Impossible d’enregistrer votre vote pour le moment.', 'error');
    } finally {
      setSubmittingId(null);
    }
  };

  if (loading) return null;

  return (
    <section className="card-porcelain rounded-3xl p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-petrol-800 text-apricot-400">
            <Vote className="h-4.5 w-4.5" />
          </div>
          <div>
            <h2 className="font-display text-base sm:text-lg font-extrabold text-petrol-950 dark:text-white">
              Votes ouverts
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              En tant que visiteur, vous pouvez uniquement voter et envoyer un feedback.
            </p>
          </div>
        </div>
        {hasAnyVotes && (
          <span className="rounded-full bg-apricot-100 px-2.5 py-0.5 text-[11px] font-bold text-[#9A5B0B] dark:bg-apricot-500/20 dark:text-apricot-300">
            Participation ouverte
          </span>
        )}
      </div>

      {!hasAnyVotes ? (
        <p className="rounded-2xl border border-dashed border-petrol-200/80 bg-petrol-50/50 px-4 py-3 text-xs text-petrol-700 dark:border-white/10 dark:bg-white/5 dark:text-slate-300">
          Aucun vote ouvert pour le moment. Vous pouvez tout de même partager vos remarques via le formulaire de feedback ci-dessous.
        </p>
      ) : (
        <div className="space-y-4">
          {moonshots.length > 0 && (
            <div className="space-y-2.5">
              <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-petrol-700 dark:text-apricot-300">
                <Sparkles className="h-3.5 w-3.5" />
                <span>Idées de la communauté</span>
              </p>
              <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
                {moonshots.map((idea) => {
                  const hasVoted = voted.moonshots.includes(idea.id);
                  return (
                    <div
                      key={idea.id}
                      className="flex items-center justify-between gap-3 rounded-2xl border border-petrol-200/70 bg-white p-3.5 dark:border-white/10 dark:bg-petrol-950/40"
                    >
                      <div className="min-w-0">
                        <p className="font-display text-sm font-bold text-petrol-950 dark:text-white truncate">
                          {idea.title}
                        </p>
                        {idea.tagline && (
                          <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 mt-0.5">
                            {idea.tagline}
                          </p>
                        )}
                      </div>
                      <button
                        type="button"
                        disabled={hasVoted || submittingId === idea.id}
                        onClick={() => void handleVoteMoonshot(idea.id)}
                        className={`shrink-0 inline-flex min-h-[38px] items-center gap-1.5 rounded-full px-3.5 text-xs font-bold transition-colors cursor-pointer disabled:cursor-default ${
                          hasVoted
                            ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200'
                            : 'bg-petrol-800 text-white hover:bg-petrol-700 dark:bg-apricot-500 dark:text-petrol-950'
                        }`}
                      >
                        {hasVoted ? <CheckCircle2 className="h-3.5 w-3.5" /> : <ThumbsUp className="h-3.5 w-3.5" />}
                        <span className="tabular-nums">{idea.votes}</span>
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {activeJukeboxOptions.length > 0 && (
            <div className="space-y-2">
              <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-petrol-700 dark:text-apricot-300">
                <Music className="h-3.5 w-3.5" />
                <span>Vote ambiance Jukebox</span>
              </p>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {activeJukeboxOptions.map((opt) => {
                  const isMine = voted.jukebox === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={submittingId === opt.id}
                      onClick={() => void handleVoteClubOption('jukebox', opt.id)}
                      className={`flex items-center justify-between gap-2 rounded-2xl border px-3.5 py-2.5 text-left transition-colors cursor-pointer ${
                        isMine
                          ? 'border-apricot-500 bg-apricot-50/70 dark:bg-apricot-500/15'
                          : 'border-petrol-200/70 bg-white hover:bg-petrol-50/60 dark:border-white/10 dark:bg-petrol-950/40'
                      }`}
                    >
                      <span className="min-w-0">
                        <span className="block text-xs font-bold text-petrol-950 dark:text-white truncate">
                          {opt.title}
                        </span>
                        <span className="block text-[11px] text-slate-500 dark:text-slate-400">
                          {opt.mood}
                        </span>
                      </span>
                      <span className="shrink-0 font-mono text-xs font-bold tabular-nums text-petrol-800 dark:text-apricot-300">
                        {clubVotes[opt.id] || 0}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {activeSeasonOptions.length > 0 && (
            <div className="space-y-2">
              <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-petrol-700 dark:text-apricot-300">
                <Palette className="h-3.5 w-3.5" />
                <span>Vote thème de saison</span>
              </p>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                {activeSeasonOptions.map((opt) => {
                  const isMine = voted.season === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={submittingId === opt.id}
                      onClick={() => void handleVoteClubOption('season', opt.id)}
                      className={`flex items-center justify-between gap-2 rounded-2xl border px-3.5 py-2.5 text-left transition-colors cursor-pointer ${
                        isMine
                          ? 'border-apricot-500 bg-apricot-50/70 dark:bg-apricot-500/15'
                          : 'border-petrol-200/70 bg-white hover:bg-petrol-50/60 dark:border-white/10 dark:bg-petrol-950/40'
                      }`}
                    >
                      <span className="text-xs font-bold text-petrol-950 dark:text-white truncate">
                        {opt.name}
                      </span>
                      <span className="shrink-0 font-mono text-xs font-bold tabular-nums text-petrol-800 dark:text-apricot-300">
                        {clubVotes[opt.id] || 0}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
