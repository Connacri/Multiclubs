import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Award,
  BookOpen,
  CheckCircle2,
  Clock,
  Crown,
  Medal,
  Pencil,
  Plus,
  Trash2,
  Trophy,
  Users,
} from 'lucide-react';
import type {
  Discipline,
  PulseClubDatabase,
  Tournament,
  TournamentFormat,
  TournamentMatch,
  TournamentParticipant,
} from '../../types/pulseclub';
import { CLUB_IMAGES } from '../../data/seedData';
import { formatDateShort } from '../../utils/logic';
import {
  buildKnockoutBracket,
  getFormatLabel,
  getTournamentProgress,
  INTERNATIONAL_STANDARDS,
  suggestTournamentConfig,
} from '../../utils/tournaments';
import { getClubLogo } from '../../utils/seasons';
import { AdSlotBanner } from '../shared/AdSlotBanner';
import { EASE_SMOOTH, EmptyState, Modal, SafeImage } from '../shared/UiPrimitives';
import { DatePickerField } from '../shared/FormWidgets';
import { MediaImagePicker } from '../shared/MediaImagePicker';

import { useDisciplineCatalog } from '../../hooks/useDisciplineCatalog';
interface TournamentsViewProps {
  db: PulseClubDatabase;
  readOnly?: boolean;
  onCreateTournament?: (tournament: Tournament) => void;
  onRecordResult?: (
    tournamentId: string,
    matchId: string,
    scoreA: number,
    scoreB: number,
    detail?: string
  ) => { ok: boolean; error?: string };
  onDeleteTournament?: (tournamentId: string) => void;
  onClickAd?: (adId: string) => void;
  onOpenAdDetail?: (adId: string) => void;
  onOpenAdsSpace?: () => void;
}

const DEFAULT_PARTICIPANTS_BY_SIZE = (count: number, memberNames: string[]): string => {
  const pool =
    memberNames.length >= count
      ? memberNames.slice(0, count)
      : [
          ...memberNames,
          ...Array.from({ length: Math.max(0, count - memberNames.length) }, (_, i) => `Équipe Open ${i + 1}`),
        ];
  return pool.slice(0, count).join('\n');
};

export function TournamentsView({
  db,
  readOnly = false,
  onCreateTournament,
  onRecordResult,
  onDeleteTournament,
  onClickAd,
  onOpenAdDetail,
  onOpenAdsSpace,
}: TournamentsViewProps) {
  const disciplineOptions = useDisciplineCatalog();
  const tournaments = db.tournaments || [];
  const [selectedId, setSelectedId] = useState<string>(tournaments[0]?.id || '');
  const activeTournament =
    tournaments.find((t) => t.id === selectedId) || tournaments[0] || null;

  // Create tournament modal state
  const [createOpen, setCreateOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [clubId, setClubId] = useState(db.clubs[0]?.id || '');
  const [discipline, setDiscipline] = useState<Discipline>('');
  const [format, setFormat] = useState<TournamentFormat>('poules_elimination');
  const [startDate, setStartDate] = useState(new Date().toISOString().slice(0, 10));
  const [entryFee, setEntryFee] = useState(2000);
  const [prizePool, setPrizePool] = useState('40 000 DZD en crédits prépayés');
  const [includeThirdPlace, setIncludeThirdPlace] = useState(true);
  const [participantsText, setParticipantsText] = useState(() =>
    DEFAULT_PARTICIPANTS_BY_SIZE(
      8,
      db.members.slice(0, 8).map((m) => m.fullName)
    )
  );
  const [imageUrl, setImageUrl] = useState('');
  const [imageUploading, setImageUploading] = useState(false);
  const [createError, setCreateError] = useState('');

  // Score modal state
  const [scoringMatch, setScoringMatch] = useState<TournamentMatch | null>(null);
  const [scoreA, setScoreA] = useState('');
  const [scoreB, setScoreB] = useState('');
  const [detail, setDetail] = useState('');
  const [scoreError, setScoreError] = useState('');

  const parsedNames = useMemo(
    () =>
      participantsText
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean)
        .slice(0, 16),
    [participantsText]
  );

  const liveRecommendation = useMemo(
    () => suggestTournamentConfig(discipline, Math.max(2, parsedNames.length), includeThirdPlace),
    [discipline, parsedNames.length, includeThirdPlace]
  );

  const clubMap = useMemo(
    () => Object.fromEntries(db.clubs.map((c) => [c.id, c.name])),
    [db.clubs]
  );

  const activeStd = activeTournament
    ? suggestTournamentConfig(activeTournament.discipline, activeTournament.participants.length).standard
    : undefined;

  const groupedRounds = useMemo(() => {
    if (!activeTournament) return [];
    const mainMatches = activeTournament.matches.filter((m) => !m.isThirdPlace);
    const maxRound = Math.max(0, ...mainMatches.map((m) => m.roundIndex));
    const cols: { roundIndex: number; label: string; matches: TournamentMatch[] }[] = [];
    for (let r = 0; r <= maxRound; r++) {
      const roundMatches = mainMatches
        .filter((m) => m.roundIndex === r)
        .sort((a, b) => a.matchIndex - b.matchIndex);
      if (roundMatches.length > 0) {
        cols.push({
          roundIndex: r,
          label: roundMatches[0].roundLabel,
          matches: roundMatches,
        });
      }
    }
    return cols;
  }, [activeTournament]);

  const thirdPlaceMatch = useMemo(
    () => activeTournament?.matches.find((m) => m.isThirdPlace) || null,
    [activeTournament]
  );

  const getParticipantById = (id?: string | null) =>
    activeTournament?.participants.find((p) => p.id === id) || null;

  const handleOpenCreate = () => {
    const rec = INTERNATIONAL_STANDARDS[discipline];
    setFormat(rec?.recommendedFormat || 'elimination_directe');
    setCreateError('');
    setCreateOpen(true);
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setCreateError('');
    if (!discipline) {
      setCreateError('Sélectionnez une discipline active du catalogue.');
      return;
    }
    if (!title.trim()) {
      setCreateError('Veuillez indiquer un nom pour le tournoi.');
      return;
    }
    if (parsedNames.length < 3) {
      setCreateError('Ajoutez au moins 3 participants ou équipes pour générer un tableau.');
      return;
    }
    const idPrefix = `tr-${Date.now()}`;
    const participants: TournamentParticipant[] = parsedNames.map((name, idx) => {
      const matchedMember = db.members.find(
        (m) => m.fullName.toLowerCase() === name.toLowerCase()
      );
      return {
        id: `${idPrefix}-p${idx + 1}`,
        name,
        seed: idx + 1,
        clubId: matchedMember?.clubId || clubId,
        memberId: matchedMember?.id,
      };
    });

    const matches = buildKnockoutBracket(
      participants,
      liveRecommendation.suggestedBracketSize,
      includeThirdPlace,
      idPrefix
    );

    const newTournament: Tournament = {
      id: idPrefix,
      title: title.trim(),
      clubId,
      discipline,
      format,
      bracketSize: liveRecommendation.suggestedBracketSize,
      includeThirdPlace,
      standardRef: liveRecommendation.standard.code,
      scoringRule: liveRecommendation.standard.scoringRule,
      matchDurationLabel: liveRecommendation.standard.matchDurationLabel,
      restMinutes: liveRecommendation.standard.minRestMinutes,
      prizePool: prizePool.trim() || 'Trophée du club',
      entryFee: Math.max(0, entryFee),
      startDate,
      status: 'en_cours',
      participants,
      matches,
      imageUrl: imageUrl || CLUB_IMAGES.tournament,
      createdAt: new Date().toISOString().slice(0, 10),
    };

    onCreateTournament?.(newTournament);
    setSelectedId(newTournament.id);
    setCreateOpen(false);
    setTitle('');
    setImageUrl('');
  };

  const handleOpenScore = (match: TournamentMatch) => {
    if (!match.slotA || !match.slotB || readOnly) return;
    setScoringMatch(match);
    setScoreA(match.scoreA !== null ? String(match.scoreA) : '');
    setScoreB(match.scoreB !== null ? String(match.scoreB) : '');
    setDetail(match.detail || '');
    setScoreError('');
  };

  const handleSubmitScore = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTournament || !scoringMatch || !onRecordResult) return;
    const a = Number(scoreA);
    const b = Number(scoreB);
    if (scoreA.trim() === '' || scoreB.trim() === '' || Number.isNaN(a) || Number.isNaN(b)) {
      setScoreError('Veuillez saisir les deux scores numériques.');
      return;
    }
    const res = onRecordResult(activeTournament.id, scoringMatch.id, a, b, detail);
    if (!res.ok) {
      setScoreError(res.error || 'Enregistrement impossible.');
      return;
    }
    setScoringMatch(null);
  };

  const activeProgress = activeTournament ? getTournamentProgress(activeTournament) : null;
  const champion = getParticipantById(activeTournament?.championId);
  const runnerUp = getParticipantById(activeTournament?.runnerUpId);
  const thirdPlace = getParticipantById(activeTournament?.thirdPlaceId);

  return (
    <div className="space-y-6">
      {/* Painterly Ghibli Tournament Hero Banner */}
      <div className="relative rounded-2xl overflow-hidden border border-slate-200/80 dark:border-slate-800 shadow-sm min-h-[190px] flex items-end">
        <SafeImage
          src={activeTournament?.imageUrl || CLUB_IMAGES.tournament}
          alt="Arène de tournoi PulseClub"
          className="absolute inset-0 h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-slate-950/90 via-slate-950/65 to-slate-950/20" />
        <div className="relative z-10 w-full p-6 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div className="max-w-2xl">
            <p className="text-xs font-medium text-apricot-300">
              Tableaux officiels · Quarts, Demis, Finale & Petite finale
            </p>
            <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold tracking-tight text-white drop-shadow-sm">
              {readOnly ? 'Tournois & Tableaux en direct' : 'Gestion des Tournois & Résultats'}
            </h1>
            <p className="mt-1.5 text-sm text-slate-200">
              Progression automatique des vainqueurs, têtes de série protégées et recommandations selon les fédérations internationales (FIP, ITF, FIBA 3x3, IBA, World Aquatics…).
            </p>
          </div>
          {!readOnly && onCreateTournament && (
            <button
              type="button"
              onClick={handleOpenCreate}
              className="btn-amber inline-flex min-h-[44px] items-center gap-2 rounded-full bg-apricot-500 px-5 text-sm font-bold text-petrol-950 hover:bg-apricot-400 cursor-pointer shrink-0 self-start md:self-auto whitespace-nowrap shadow-md"
            >
              <Plus className="h-4 w-4" />
              <span>Nouveau tournoi</span>
            </button>
          )}
        </div>
      </div>

      {/* Official Partner Square Ad */}
      <AdSlotBanner
        ads={db.ads}
        placement="square_partner"
        audience="all"
        onClickAd={onClickAd}
        onOpenAdDetail={onOpenAdDetail}
        onOpenAdsSpace={onOpenAdsSpace}
      />

      {/* Tournament Switcher Strip */}
      {tournaments.length === 0 ? (
        <EmptyState
          icon={Trophy}
          title="Aucun tournoi actif"
          description="Créez votre premier tableau à élimination directe guidé par les normes internationales."
          actionLabel={!readOnly ? 'Créer un tournoi' : undefined}
          onAction={!readOnly ? handleOpenCreate : undefined}
        />
      ) : (
        <>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
            {tournaments.map((tr) => {
              const prog = getTournamentProgress(tr);
              const selected = activeTournament?.id === tr.id;
              return (
                <motion.button
                  key={tr.id}
                  type="button"
                  whileHover={{ y: -2 }}
                  whileTap={{ scale: 0.985 }}
                  onClick={() => setSelectedId(tr.id)}
                  className={`text-left rounded-2xl border p-4 transition-colors cursor-pointer ${
                    selected
                      ? 'border-petrol-800 bg-white shadow-sm dark:border-apricot-400 dark:bg-slate-900'
                      : 'border-slate-200 bg-white/85 hover:bg-white dark:border-slate-800 dark:bg-slate-900/75'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <img
referrerPolicy="no-referrer"                         src={getClubLogo(db.clubs.find((c) => c.id === tr.clubId))}
                        alt=""
                        className="h-9 w-9 shrink-0 rounded-full object-cover ring-1 ring-petrol-900/10 bg-white"
                      />
                      <div className="min-w-0">
                        <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                          {tr.discipline} · Norme {tr.standardRef}
                        </p>
                        <h2 className="mt-0.5 font-display text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                          {tr.title}
                        </h2>
                      </div>
                    </div>
                    <span className="font-mono text-xs tabular-nums font-semibold text-petrol-800 dark:text-apricot-400 shrink-0">
                      {prog.percent}%
                    </span>
                  </div>
                  <div className="mt-3 h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-petrol-800 transition-all duration-300"
                      style={{ width: `${Math.max(4, prog.percent)}%` }}
                    />
                  </div>
                  <div className="mt-2.5 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                    <span className="truncate">{prog.currentStageLabel}</span>
                    <span className="font-mono tabular-nums shrink-0 ml-2">
                      {tr.participants.length} éq.
                    </span>
                  </div>
                </motion.button>
              );
            })}
          </div>

          {activeTournament && activeProgress && (
            <div className="space-y-6">
              {/* Active Tournament Summary Row */}
              <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between rounded-2xl border border-slate-200 bg-white/95 p-5 dark:border-slate-800 dark:bg-slate-900/95">
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span className="inline-flex items-center gap-1.5">
                      <img
referrerPolicy="no-referrer"                         src={getClubLogo(db.clubs.find((c) => c.id === activeTournament.clubId))}
                        alt=""
                        className="h-5 w-5 rounded-full object-cover bg-white ring-1 ring-petrol-900/10"
                      />
                      {clubMap[activeTournament.clubId] || activeTournament.clubId}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{getFormatLabel(activeTournament.format)}</span>
                    <span aria-hidden="true">·</span>
                    <span>Début {formatDateShort(activeTournament.startDate)}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-semibold text-petrol-800 dark:text-apricot-400">
                      Norme {activeTournament.standardRef}
                    </span>
                  </div>
                  <h2 className="font-display text-xl font-bold text-slate-900 dark:text-slate-100">
                    {activeTournament.title}
                  </h2>
                  <p className="text-xs text-slate-600 dark:text-slate-400">
                    Règle : {activeTournament.scoringRule} · Dotation : {activeTournament.prizePool}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-4 shrink-0">
                  <div className="text-right">
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">Avancement</p>
                    <p className="font-mono text-sm font-bold tabular-nums text-slate-900 dark:text-slate-100">
                      {activeProgress.completedMatches} / {activeProgress.totalMatches} matchs
                    </p>
                  </div>
                  {!readOnly && onDeleteTournament && (
                    <button
                      type="button"
                      onClick={() => onDeleteTournament(activeTournament.id)}
                      aria-label={`Supprimer ${activeTournament.title}`}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium text-slate-600 hover:border-red-200 hover:text-red-600 dark:border-slate-700 dark:text-slate-300 dark:hover:text-red-400 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>Supprimer</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Champion Podium when Final is played */}
              {champion && (
                <motion.div
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3, ease: EASE_SMOOTH }}
                  className="rounded-2xl border border-amber-300/70 bg-gradient-to-r from-amber-50 via-[#FFFBF0] to-emerald-50 p-5 dark:border-amber-700/60 dark:from-amber-950/35 dark:via-slate-900 dark:to-petrol-900/35"
                >
                  <div className="flex items-center gap-2 text-amber-800 dark:text-amber-300">
                    <Crown className="h-5 w-5" />
                    <h3 className="font-display text-base font-bold">Podium officiel du tournoi</h3>
                  </div>
                  <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <div className="rounded-xl border border-amber-300/80 bg-white/90 p-3.5 dark:border-amber-700/50 dark:bg-slate-900/90">
                      <p className="text-xs font-medium text-amber-700 dark:text-amber-400 flex items-center gap-1.5">
                        <Trophy className="h-3.5 w-3.5" /> 1er · Champion
                      </p>
                      <p className="mt-1 font-display text-base font-bold text-slate-900 dark:text-slate-100">
                        {champion.name}
                      </p>
                    </div>
                    {runnerUp && (
                      <div className="rounded-xl border border-slate-200 bg-white/90 p-3.5 dark:border-slate-700 dark:bg-slate-900/90">
                        <p className="text-xs font-medium text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                          <Medal className="h-3.5 w-3.5" /> 2e · Finaliste
                        </p>
                        <p className="mt-1 font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                          {runnerUp.name}
                        </p>
                      </div>
                    )}
                    {thirdPlace && (
                      <div className="rounded-xl border border-orange-200 bg-white/90 p-3.5 dark:border-orange-900/50 dark:bg-slate-900/90">
                        <p className="text-xs font-medium text-orange-700 dark:text-orange-400 flex items-center gap-1.5">
                          <Award className="h-3.5 w-3.5" /> 3e · Petite finale
                        </p>
                        <p className="mt-1 font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                          {thirdPlace.name}
                        </p>
                      </div>
                    )}
                  </div>
                </motion.div>
              )}

              {/* Interactive Knockout Bracket Grid */}
              <div className="rounded-2xl border border-slate-200 bg-white/95 p-5 dark:border-slate-800 dark:bg-slate-900/95">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                  <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                    Tableau à élimination directe
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {readOnly
                      ? 'Suivi en temps réel des qualifications'
                      : 'Cliquez sur un match prêt pour saisir le score et qualifier le vainqueur'}
                  </p>
                </div>

                <div className="overflow-x-auto pb-2">
                  <div className="flex items-stretch gap-5 min-w-max">
                    {groupedRounds.map((col, colIdx) => {
                      const isFinalCol = colIdx === groupedRounds.length - 1;
                      return (
                        <div key={col.roundIndex} className="w-[268px] shrink-0 flex flex-col">
                          <div className="mb-3 pb-2 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
                            <span className="font-display text-xs font-bold text-slate-800 dark:text-slate-200">
                              {col.label}
                            </span>
                            <span className="font-mono text-[11px] text-slate-400">
                              {col.matches.filter((m) => m.status === 'termine').length}/{col.matches.length}
                            </span>
                          </div>

                          <div className="flex-1 flex flex-col justify-around gap-4">
                            {col.matches.map((match) => (
                              <BracketMatchCard
                                key={match.id}
                                match={match}
                                readOnly={readOnly}
                                onScore={() => handleOpenScore(match)}
                              />
                            ))}

                            {/* 3rd place match tucked cleanly beneath the Finale */}
                            {isFinalCol && thirdPlaceMatch && (
                              <div className="pt-3 border-t border-dashed border-slate-200 dark:border-slate-700">
                                <p className="text-[11px] font-semibold text-orange-700 dark:text-orange-400 mb-2">
                                  Petite finale · 3e place
                                </p>
                                <BracketMatchCard
                                  match={thirdPlaceMatch}
                                  readOnly={readOnly}
                                  onScore={() => handleOpenScore(thirdPlaceMatch)}
                                />
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* International Standards & Organizer Suggestions Card */}
              {activeStd && (
              <div className="rounded-2xl border border-emerald-200/80 bg-[#F4F9F5] p-5 dark:border-petrol-700/50 dark:bg-petrol-900/25">
                <div className="flex items-start gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-petrol-800 text-white">
                    <BookOpen className="h-4 w-4" />
                  </div>
                  <div className="space-y-2 min-w-0 flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="font-display text-sm font-bold text-slate-900 dark:text-slate-100">
                        Recommandations internationales · {activeStd.body} ({activeStd.code})
                      </h3>
                      <span className="text-xs font-medium text-petrol-800 dark:text-apricot-300">
                        Repos min. : {activeStd.minRestMinutes} min · {activeStd.matchDurationLabel}
                      </span>
                    </div>
                    <p className="text-xs text-slate-700 dark:text-slate-300">
                      {activeStd.notes}
                    </p>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 pt-1 text-xs text-slate-600 dark:text-slate-400">
                      <p>
                        <strong className="text-slate-800 dark:text-slate-200">Têtes de série :</strong>{' '}
                        {activeStd.seedingRule}
                      </p>
                      <p>
                        <strong className="text-slate-800 dark:text-slate-200">Départage :</strong>{' '}
                        {activeStd.tieBreakers.join(' → ')}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
              )}
            </div>
          )}
        </>
      )}

      {/* Create Tournament Modal with Live International Norm Advisor */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Créer un nouveau tournoi"
        subtitle="Suggestions automatiques selon les normes internationales de la discipline"
        maxWidth="max-w-2xl"
      >
        <form onSubmit={handleCreateSubmit} className="space-y-4">
          {createError && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/50 dark:text-red-200">
              {createError}
            </div>
          )}

          <MediaImagePicker
            label="Affiche / photo du tournoi (optionnel)"
            helperText="Bannière affichée sur la fiche tournoi et le portail public."
            value={imageUrl}
            onChange={setImageUrl}
            folder="clubs"
            ownerId={clubId || 'tournament'}
            shape="landscape"
            uploadLabel="Importer affiche"
            onUploadingChange={setImageUploading}
          />

          {/* Live International Standards Suggestion Banner */}
          <div className="rounded-xl border border-petrol-100 bg-petrol-50/80 p-4 space-y-2 dark:border-petrol-700/60 dark:bg-petrol-900/40">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-bold text-petrol-950 dark:text-apricot-200 flex items-center gap-1.5">
                <BookOpen className="h-3.5 w-3.5" />
                Conseil officiel · {liveRecommendation.standard.body} ({liveRecommendation.standard.code})
              </p>
              <button
                type="button"
                onClick={() => {
                  setFormat(liveRecommendation.standard.recommendedFormat);
                  setIncludeThirdPlace(true);
                }}
                className="text-xs font-semibold text-petrol-800 underline hover:text-petrol-950 dark:text-apricot-300 cursor-pointer"
              >
                Appliquer la norme
              </button>
            </div>
            <ul className="space-y-1 text-xs text-petrol-950/90 dark:text-apricot-100/90">
              {liveRecommendation.advice.map((line, i) => (
                <li key={i}>• {line}</li>
              ))}
            </ul>
            <p className="text-[11px] text-petrol-900/80 dark:text-apricot-200/80">
              Étapes générées : {liveRecommendation.stageLabels.join(' → ')} · Durée totale estimée : ~{liveRecommendation.estimatedTotalDurationHours} h
            </p>
          </div>

          <div>
            <label htmlFor="tr-title" className="field-label">
              Nom du tournoi *
            </label>
            <input
              id="tr-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ex: Coupe de Printemps Padel Alger"
              className="field-input"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="tr-disc" className="field-label">
                Discipline
              </label>
              <select
                id="tr-disc"
                value={discipline}
                onChange={(e) => {
                  const nextDisc = e.target.value as Discipline;
                  setDiscipline(nextDisc);
                  setFormat(INTERNATIONAL_STANDARDS[nextDisc]?.recommendedFormat || 'elimination_directe');
                }}
                className="field-select"
              >
                {disciplineOptions.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="tr-club" className="field-label">
                Club hôte
              </label>
              <select
                id="tr-club"
                value={clubId}
                onChange={(e) => setClubId(e.target.value)}
                className="field-select"
              >
                {db.clubs.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <DatePickerField
            id="tr-date"
            label="Date de début"
            value={startDate}
            onChange={setStartDate}
          />

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="tr-format" className="field-label">
                Format
              </label>
              <select
                id="tr-format"
                value={format}
                onChange={(e) => setFormat(e.target.value as TournamentFormat)}
                className="field-select"
              >
                <option value="elimination_directe">Élimination directe</option>
                <option value="poules_elimination">Poules + Élimination</option>
                <option value="championnat">Championnat / Points</option>
              </select>
            </div>
            <div>
              <label htmlFor="tr-fee" className="field-label">
                Inscription ({db.settings.currency})
              </label>
              <input
                id="tr-fee"
                type="number"
                min={0}
                step={100}
                value={entryFee}
                onChange={(e) => setEntryFee(Number(e.target.value) || 0)}
                className="field-input font-mono tabular-nums"
              />
            </div>
            <div>
              <label htmlFor="tr-prize" className="field-label">
                Récompense / Dotation
              </label>
              <input
                id="tr-prize"
                type="text"
                value={prizePool}
                onChange={(e) => setPrizePool(e.target.value)}
                className="field-input"
              />
            </div>
          </div>

          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
              <label htmlFor="tr-participants" className="text-xs font-semibold text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
                <Users className="h-3.5 w-3.5" />
                Participants / Équipes (1 par ligne, têtes de série) — {parsedNames.length}
              </label>
              <div className="flex items-center gap-1.5">
                {([4, 8, 16] as const).map((sz) => (
                  <button
                    key={sz}
                    type="button"
                    onClick={() =>
                      setParticipantsText(
                        DEFAULT_PARTICIPANTS_BY_SIZE(
                          sz,
                          db.members.map((m) => m.fullName)
                        )
                      )
                    }
                    className="min-h-[34px] rounded-lg border border-slate-300 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    Remplir {sz}
                  </button>
                ))}
              </div>
            </div>
            <textarea
              id="tr-participants"
              rows={5}
              value={participantsText}
              onChange={(e) => setParticipantsText(e.target.value)}
              className="field-input font-mono text-sm leading-relaxed py-3"
            />
          </div>

          <label className="flex items-center gap-2.5 text-sm text-slate-700 dark:text-slate-300 cursor-pointer py-1">
            <input
              type="checkbox"
              checked={includeThirdPlace}
              onChange={(e) => setIncludeThirdPlace(e.target.checked)}
              className="h-4.5 w-4.5 rounded border-slate-300 text-apricot-600 focus:ring-apricot-500"
            />
            <span>Inclure une petite finale pour la 3e place (recommandé par FIP &amp; FIBA)</span>
          </label>

          <div className="flex flex-col-reverse sm:flex-row justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              className="min-h-[46px] rounded-xl border border-slate-300 px-5 text-sm font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-300 cursor-pointer"
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={imageUploading}
              className="btn-ghibli min-h-[46px] rounded-xl bg-petrol-800 px-6 text-sm font-semibold text-white hover:bg-petrol-700 cursor-pointer disabled:opacity-60"
            >
              Générer le tableau
            </button>
          </div>
        </form>
      </Modal>

      {/* Match Result Recording Modal */}
      <Modal
        open={Boolean(scoringMatch)}
        onClose={() => setScoringMatch(null)}
        title={`Résultat · ${scoringMatch?.roundLabel || ''}`}
        subtitle="Le vainqueur est qualifié automatiquement au tour suivant"
        maxWidth="max-w-md"
      >
        {scoringMatch && (
          <form onSubmit={handleSubmitScore} className="space-y-4">
            {scoreError && (
              <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700 dark:border-red-900/60 dark:bg-red-950/50 dark:text-red-200">
                {scoreError}
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-slate-200 p-3 dark:border-slate-700">
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Tête de série #{scoringMatch.slotA?.seed}
                </p>
                <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                  {scoringMatch.slotA?.name}
                </p>
                <input
                  type="number"
                  min={0}
                  aria-label={`Score de ${scoringMatch.slotA?.name}`}
                  value={scoreA}
                  onChange={(e) => setScoreA(e.target.value)}
                  placeholder="0"
                  className="mt-2 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-lg font-mono font-bold tabular-nums text-center dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
              </div>

              <div className="rounded-xl border border-slate-200 p-3 dark:border-slate-700">
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Tête de série #{scoringMatch.slotB?.seed}
                </p>
                <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                  {scoringMatch.slotB?.name}
                </p>
                <input
                  type="number"
                  min={0}
                  aria-label={`Score de ${scoringMatch.slotB?.name}`}
                  value={scoreB}
                  onChange={(e) => setScoreB(e.target.value)}
                  placeholder="0"
                  className="mt-2 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-lg font-mono font-bold tabular-nums text-center dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
              </div>
            </div>

            <div>
              <label htmlFor="match-detail" className="field-label">
                Détail officiel (optionnel : sets, prolongation, KO…)
              </label>
              <input
                id="match-detail"
                type="text"
                value={detail}
                onChange={(e) => setDetail(e.target.value)}
                placeholder="Ex: 6-4, 7-5 ou 21-18"
                className="field-input"
              />
            </div>

            <div className="flex flex-col-reverse sm:flex-row justify-end gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setScoringMatch(null)}
                className="min-h-[46px] rounded-xl border border-slate-300 px-5 text-sm font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-300 cursor-pointer"
              >
                Annuler
              </button>
              <button
                type="submit"
                className="btn-ghibli min-h-[46px] rounded-xl bg-petrol-800 px-6 text-sm font-semibold text-white hover:bg-petrol-700 cursor-pointer"
              >
                Valider &amp; qualifier
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}

function BracketMatchCard({
  match,
  readOnly,
  onScore,
}: {
  match: TournamentMatch;
  readOnly: boolean;
  onScore: () => void;
}) {
  const canScore = !readOnly && !match.isBye && Boolean(match.slotA && match.slotB);
  const aWon = Boolean(match.winnerId && match.slotA && match.winnerId === match.slotA.id);
  const bWon = Boolean(match.winnerId && match.slotB && match.winnerId === match.slotB.id);

  return (
    <motion.div
      whileHover={canScore ? { y: -1.5 } : undefined}
      transition={{ duration: 0.16, ease: EASE_SMOOTH }}
      className="rounded-xl border border-slate-200 bg-[#FAFDF9] overflow-hidden dark:border-slate-700/80 dark:bg-slate-800/80 shadow-xs"
    >
      <div className="divide-y divide-slate-200/70 dark:divide-slate-700/70">
        {/* Slot A */}
        <div
          className={`flex items-center justify-between gap-2 px-3 py-2 text-xs ${
            aWon
              ? 'bg-petrol-50/90 font-semibold text-petrol-950 dark:bg-petrol-900/55 dark:text-apricot-200'
              : 'text-slate-700 dark:text-slate-300'
          }`}
        >
          <span className="truncate flex items-center gap-1.5 min-w-0">
            {match.slotA ? (
              <>
                <span className="font-mono text-[11px] text-slate-400 shrink-0">
                  #{match.slotA.seed}
                </span>
                <span className="truncate">{match.slotA.name}</span>
              </>
            ) : (
              <span className="italic text-slate-400">En attente</span>
            )}
          </span>
          <span className="font-mono font-bold tabular-nums shrink-0">
            {match.scoreA !== null ? match.scoreA : '–'}
          </span>
        </div>

        {/* Slot B */}
        <div
          className={`flex items-center justify-between gap-2 px-3 py-2 text-xs ${
            bWon
              ? 'bg-petrol-50/90 font-semibold text-petrol-950 dark:bg-petrol-900/55 dark:text-apricot-200'
              : 'text-slate-700 dark:text-slate-300'
          }`}
        >
          <span className="truncate flex items-center gap-1.5 min-w-0">
            {match.slotB ? (
              <>
                <span className="font-mono text-[11px] text-slate-400 shrink-0">
                  #{match.slotB.seed}
                </span>
                <span className="truncate">{match.slotB.name}</span>
              </>
            ) : (
              <span className="italic text-slate-400">
                {match.isBye ? 'Exemption (BYE)' : 'En attente'}
              </span>
            )}
          </span>
          <span className="font-mono font-bold tabular-nums shrink-0">
            {match.scoreB !== null ? match.scoreB : '–'}
          </span>
        </div>
      </div>

      {/* Footer status / score trigger */}
      <div className="flex items-center justify-between gap-2 px-3 py-1.5 bg-slate-50/90 border-t border-slate-200/60 dark:bg-slate-900/60 dark:border-slate-700/60 text-[11px]">
        <span className="truncate text-slate-500 dark:text-slate-400 flex items-center gap-1">
          {match.status === 'termine' ? (
            <>
              <CheckCircle2 className="h-3 w-3 text-apricot-600 dark:text-apricot-400 shrink-0" />
              <span className="truncate">{match.detail || 'Validé'}</span>
            </>
          ) : (
            <>
              <Clock className="h-3 w-3 shrink-0" />
              <span>{match.status === 'pret' ? 'Prêt à jouer' : 'À déterminer'}</span>
            </>
          )}
        </span>
        {canScore && (
          <button
            type="button"
            onClick={onScore}
            className="inline-flex items-center gap-1 font-semibold text-petrol-800 hover:text-petrol-950 dark:text-apricot-400 dark:hover:text-apricot-200 cursor-pointer shrink-0"
          >
            <Pencil className="h-2.5 w-2.5" />
            <span>{match.status === 'termine' ? 'Modifier' : 'Score'}</span>
          </button>
        )}
      </div>
    </motion.div>
  );
}
