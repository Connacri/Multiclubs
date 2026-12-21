import type {
  Discipline,
  InternationalStandard,
  Tournament,
  TournamentFormat,
  TournamentMatch,
  TournamentParticipant,
  TournamentStatus,
} from '../types/pulseclub';

/**
 * International federation tournament standards by discipline.
 * Used to guide organizers with globally recognized formats, scoring, rest windows, and tie-breakers.
 */
export const INTERNATIONAL_STANDARDS: Partial<Record<Discipline, InternationalStandard>> = {
  Padel: {
    discipline: 'Padel',
    body: 'Fédération Internationale de Padel',
    code: 'FIP',
    recommendedFormat: 'poules_elimination',
    formatLabel: 'Poules + Élimination directe',
    scoringRule: '2 sets gagnants (tie-break à 6-6, point en or ou avantage)',
    matchDurationLabel: '60 – 90 min / match',
    minRestMinutes: 45,
    seedingRule: 'Têtes de série FIP séparées (1 et 2 en demi-tableaux opposés)',
    tieBreakers: ['Victoires', 'Différence de sets', 'Différence de jeux', 'Confrontation directe'],
    minBracketSize: 8,
    notes: 'Recommandation FIP : prévoir une petite finale ou un tableau consolante pour garantir au moins 2 matchs par paire.',
  },
  Tennis: {
    discipline: 'Tennis',
    body: 'International Tennis Federation',
    code: 'ITF',
    recommendedFormat: 'elimination_directe',
    formatLabel: 'Élimination directe à têtes de série',
    scoringRule: '2 sets gagnants · super tie-break en 10 points au 3e set',
    matchDurationLabel: '75 – 120 min / match',
    minRestMinutes: 60,
    seedingRule: 'Tableau protégé ITF (1 vs 8, 4 vs 5, 3 vs 6, 2 vs 7)',
    tieBreakers: ['Sets gagnés', 'Jeux gagnés', 'Confrontation directe'],
    minBracketSize: 8,
    notes: 'Norme ITF : les exemptions (BYE) du premier tour sont attribuées en priorité aux têtes de série les mieux classées.',
  },
  'Basket-ball': {
    discipline: 'Basket-ball',
    body: 'FIBA 3x3 Official Rules',
    code: 'FIBA 3x3',
    recommendedFormat: 'poules_elimination',
    formatLabel: 'Poules + Quarts/Demis/Finale',
    scoringRule: '10 min ou premier à 21 points · prolongation : +2 pts pour gagner',
    matchDurationLabel: '15 – 20 min / créneau',
    minRestMinutes: 20,
    seedingRule: 'Snake seeding selon le classement d’équipe',
    tieBreakers: ['Nombre de victoires', 'Points inscrits', 'Confrontation directe'],
    minBracketSize: 8,
    notes: 'Norme FIBA 3x3 : tir derrière l’arc = 2 pts, dans l’arc = 1 pt, limite d’horloge de tir à 12 secondes.',
  },
  'Boxe & MMA': {
    discipline: 'Boxe & MMA',
    body: 'IBA / IMMAF Standards',
    code: 'IBA',
    recommendedFormat: 'elimination_directe',
    formatLabel: 'Tableau à élimination directe',
    scoringRule: '3 rounds × 3 min (10-Point Must System, KO / TKO / Décision)',
    matchDurationLabel: '15 – 20 min / combat',
    minRestMinutes: 120,
    seedingRule: 'Tirage contrôlé par catégorie de poids et niveau',
    tieBreakers: ['Décision majoritaire juges', 'Score rounds 2 & 3', 'Avertissements officiels'],
    minBracketSize: 4,
    notes: 'Sécurité internationale : visite médicale, pesée officielle et repos minimal de 2 heures entre deux combats amateurs.',
  },
  CrossFit: {
    discipline: 'CrossFit',
    body: 'CrossFit Games Rulebook',
    code: 'CF Games',
    recommendedFormat: 'championnat',
    formatLabel: 'Séries WOD par points + Finale',
    scoringRule: 'Classement par rang (100 pts 1er, 94 pts 2e…) sur 3 épreuves',
    matchDurationLabel: '20 – 35 min / vague (heat)',
    minRestMinutes: 60,
    seedingRule: 'Vagues finales avec les meilleurs athlètes en dernière série',
    tieBreakers: ['Meilleur classement individuel sur un WOD', 'Temps cumule total'],
    minBracketSize: 8,
    notes: 'Norme compétition : juges certifiés sur chaque ligne et standards de mouvement affichés avant le briefing.',
  },
  Natation: {
    discipline: 'Natation',
    body: 'World Aquatics (ex-FINA)',
    code: 'WA',
    recommendedFormat: 'poules_elimination',
    formatLabel: 'Séries chronos + Demi-finales + Finale',
    scoringRule: 'Classement au chronomètre (centièmes) · couloir central au meilleur temps',
    matchDurationLabel: '10 – 15 min / série',
    minRestMinutes: 30,
    seedingRule: 'Distribution pyramidale couloirs 4–5–3–6–2–7–1–8',
    tieBreakers: ['Meilleur temps de référence', 'Barrage (swim-off) en cas d’égalité'],
    minBracketSize: 8,
    notes: 'Norme World Aquatics : le nageur le plus rapide des séries occupe systématiquement la ligne centrale en finale.',
  },
  Musculation: {
    discipline: 'Musculation',
    body: 'International Powerlifting Federation',
    code: 'IPF',
    recommendedFormat: 'championnat',
    formatLabel: 'Compétition à 3 essais + Podium',
    scoringRule: 'Total (Squat + Développé + Soulevé) pondéré par indice IPF GL',
    matchDurationLabel: '45 – 60 min / plateau',
    minRestMinutes: 15,
    seedingRule: 'Passage par ordre croissant de charge annoncée',
    tieBreakers: ['Poids de corps le plus léger', 'Meilleure barre validée au 1er essai'],
    minBracketSize: 4,
    notes: 'Norme IPF : trois essais par mouvement et arbitrage à 2 voix sur 3 (lumières blanches/rouges).',
  },
  'Yoga & Pilates': {
    discipline: 'Yoga & Pilates',
    body: 'International Wellness Challenge',
    code: 'IWC',
    recommendedFormat: 'championnat',
    formatLabel: 'Démonstration technique + Finale',
    scoringRule: 'Évaluation sur alignement, respiration, fluidité et tenue (/100)',
    matchDurationLabel: '20 – 30 min / passage',
    minRestMinutes: 20,
    seedingRule: 'Passage libre équilibré entre débutants et confirmés',
    tieBreakers: ['Note de maîtrise technique', 'Note de stabilité & respiration'],
    minBracketSize: 4,
    notes: 'Format inclusif privilégiant l’expression corporelle, l’équilibre et le respect des capacités articulaires.',
  },
};

export interface TournamentRecommendation {
  standard: InternationalStandard;
  suggestedBracketSize: 4 | 8 | 16;
  byesCount: number;
  estimatedRounds: number;
  estimatedTotalMatches: number;
  estimatedTotalDurationHours: number;
  stageLabels: string[];
  advice: string[];
}

export function nextPowerOfTwoBracket(count: number): 4 | 8 | 16 {
  if (count <= 4) return 4;
  if (count <= 8) return 8;
  return 16;
}

export function getRoundLabel(totalRounds: number, roundIndex: number): string {
  const remaining = totalRounds - roundIndex;
  if (remaining === 1) return 'Finale';
  if (remaining === 2) return 'Demi-finales';
  if (remaining === 3) return 'Quarts de finale';
  if (remaining === 4) return 'Huitièmes de finale';
  return `Tour ${roundIndex + 1}`;
}

/** Standard ITF / ATP protected seed pairing order for knockout brackets. */
export function getSeedPairOrder(bracketSize: 4 | 8 | 16): [number, number][] {
  if (bracketSize === 4) {
    return [
      [1, 4],
      [2, 3],
    ];
  }
  if (bracketSize === 8) {
    return [
      [1, 8],
      [4, 5],
      [3, 6],
      [2, 7],
    ];
  }
  return [
    [1, 16],
    [8, 9],
    [5, 12],
    [4, 13],
    [3, 14],
    [6, 11],
    [7, 10],
    [2, 15],
  ];
}

export function suggestTournamentConfig(
  discipline: Discipline,
  participantCount: number,
  includeThirdPlace = true
): TournamentRecommendation {
  const standard = INTERNATIONAL_STANDARDS[discipline] || {\n    discipline, body: 'Référentiel PulseClub', code: 'Général',\n    recommendedFormat: 'elimination_directe' as TournamentFormat,\n    formatLabel: 'Élimination directe', scoringRule: 'À définir par le club',\n    matchDurationLabel: 'À définir', minRestMinutes: 30, seedingRule: 'Tirage au sort',\n    tieBreakers: [], minBracketSize: 4, notes: 'Aucun standard sportif spécifique configuré pour cette discipline.'\n  };
  const safeCount = Math.max(2, Math.min(16, participantCount));
  const suggestedBracketSize = nextPowerOfTwoBracket(safeCount);
  const byesCount = Math.max(0, suggestedBracketSize - safeCount);
  const estimatedRounds = Math.log2(suggestedBracketSize);
  const mainMatches = suggestedBracketSize - 1;
  const estimatedTotalMatches = mainMatches + (includeThirdPlace && suggestedBracketSize >= 4 ? 1 : 0);

  const stageLabels = Array.from({ length: estimatedRounds }, (_, idx) =>
    getRoundLabel(estimatedRounds, idx)
  );
  if (includeThirdPlace && suggestedBracketSize >= 4) {
    stageLabels.push('Petite finale (3e place)');
  }

  const avgMinutes =
    discipline === 'Basket-ball'
      ? 18
      : discipline === 'Natation'
      ? 12
      : discipline === 'Boxe & MMA'
      ? 20
      : discipline === 'CrossFit'
      ? 25
      : 60;

  const estimatedTotalDurationHours = Math.round(((estimatedTotalMatches * avgMinutes) / 60) * 10) / 10;

  const advice: string[] = [
    `Norme ${standard.code} : privilégiez le format « ${standard.formatLabel} ».`,
    `Tableau recommandé : ${suggestedBracketSize} places (${estimatedRounds} tours : ${Array.from({ length: estimatedRounds }, (_, i) => getRoundLabel(estimatedRounds, i)).join(' → ')}).`,
  ];
  if (byesCount > 0) {
    advice.push(
      `${byesCount} exemption${byesCount > 1 ? 's' : ''} (BYE) attribuée${byesCount > 1 ? 's' : ''} automatiquement aux têtes de série #1 à #${byesCount}.`
    );
  } else {
    advice.push(`Effectif idéal : aucune exemption (BYE) nécessaire pour un tableau équilibré.`);
  }
  advice.push(`Repos officiel conseillé : ${standard.minRestMinutes} min minimum entre deux tours.`);

  return {
    standard,
    suggestedBracketSize,
    byesCount,
    estimatedRounds,
    estimatedTotalMatches,
    estimatedTotalDurationHours,
    stageLabels,
    advice,
  };
}

/**
 * Generates a full seeded knockout bracket with optional 3rd-place playoff and automatic BYE advancement.
 */
export function buildKnockoutBracket(
  participants: TournamentParticipant[],
  bracketSize: 4 | 8 | 16,
  includeThirdPlace = true,
  idPrefix = 'm'
): TournamentMatch[] {
  const sorted = [...participants].sort((a, b) => a.seed - b.seed).slice(0, bracketSize);
  const bySeed = new Map<number, TournamentParticipant>();
  sorted.forEach((p, idx) => {
    bySeed.set(idx + 1, { ...p, seed: idx + 1 });
  });

  const totalRounds = Math.log2(bracketSize);
  const matches: TournamentMatch[] = [];

  // Create skeleton matches for every round
  for (let r = 0; r < totalRounds; r++) {
    const matchCount = bracketSize / Math.pow(2, r + 1);
    const roundLabel = getRoundLabel(totalRounds, r);
    for (let i = 0; i < matchCount; i++) {
      matches.push({
        id: `${idPrefix}-r${r}-m${i}`,
        roundIndex: r,
        matchIndex: i,
        roundLabel,
        slotA: null,
        slotB: null,
        scoreA: null,
        scoreB: null,
        winnerId: null,
        loserId: null,
        nextMatchId: r < totalRounds - 1 ? `${idPrefix}-r${r + 1}-m${Math.floor(i / 2)}` : undefined,
        nextSlot: r < totalRounds - 1 ? (i % 2 === 0 ? 'A' : 'B') : undefined,
        status: 'en_attente',
      });
    }
  }

  // Optional 3rd-place match fed by semi-final losers
  let thirdPlaceMatchId: string | undefined;
  if (includeThirdPlace && totalRounds >= 2) {
    thirdPlaceMatchId = `${idPrefix}-3rd`;
    const semiRound = totalRounds - 2;
    const semi0 = matches.find((m) => m.roundIndex === semiRound && m.matchIndex === 0);
    const semi1 = matches.find((m) => m.roundIndex === semiRound && m.matchIndex === 1);
    if (semi0) {
      semi0.loserNextMatchId = thirdPlaceMatchId;
      semi0.loserNextSlot = 'A';
    }
    if (semi1) {
      semi1.loserNextMatchId = thirdPlaceMatchId;
      semi1.loserNextSlot = 'B';
    }
    matches.push({
      id: thirdPlaceMatchId,
      roundIndex: totalRounds - 1,
      matchIndex: 1,
      roundLabel: 'Petite finale (3e place)',
      isThirdPlace: true,
      slotA: null,
      slotB: null,
      scoreA: null,
      scoreB: null,
      winnerId: null,
      loserId: null,
      status: 'en_attente',
    });
  }

  // Seed Round 0 according to ITF/FIP order
  const seedPairs = getSeedPairOrder(bracketSize);
  seedPairs.forEach(([seedA, seedB], idx) => {
    const match = matches.find((m) => m.roundIndex === 0 && m.matchIndex === idx);
    if (!match) return;
    match.slotA = bySeed.get(seedA) || null;
    match.slotB = bySeed.get(seedB) || null;

    if (match.slotA && match.slotB) {
      match.status = 'pret';
    } else if (match.slotA || match.slotB) {
      // Automatic BYE win
      const advancing = match.slotA || match.slotB!;
      match.isBye = true;
      match.winnerId = advancing.id;
      match.loserId = null;
      match.scoreA = match.slotA ? 1 : 0;
      match.scoreB = match.slotB ? 1 : 0;
      match.detail = 'Exemption (BYE)';
      match.status = 'termine';
      propagateToNextSlot(matches, match, advancing, null);
    }
  });

  // Update readiness of downstream matches
  refreshStatuses(matches);
  return matches;
}

function propagateToNextSlot(
  matches: TournamentMatch[],
  source: TournamentMatch,
  winner: TournamentParticipant | null,
  loser: TournamentParticipant | null
) {
  if (source.nextMatchId && source.nextSlot) {
    const target = matches.find((m) => m.id === source.nextMatchId);
    if (target) {
      const prevParticipant = source.nextSlot === 'A' ? target.slotA : target.slotB;
      const changed = (prevParticipant?.id || null) !== (winner?.id || null);
      if (source.nextSlot === 'A') target.slotA = winner;
      else target.slotB = winner;

      if (changed && target.status === 'termine' && !target.isBye) {
        clearMatchOutcome(matches, target);
      }
    }
  }

  if (source.loserNextMatchId && source.loserNextSlot) {
    const thirdMatch = matches.find((m) => m.id === source.loserNextMatchId);
    if (thirdMatch) {
      const prevLoser = source.loserNextSlot === 'A' ? thirdMatch.slotA : thirdMatch.slotB;
      const changed = (prevLoser?.id || null) !== (loser?.id || null);
      if (source.loserNextSlot === 'A') thirdMatch.slotA = loser;
      else thirdMatch.slotB = loser;
      if (changed && thirdMatch.status === 'termine') {
        clearMatchOutcome(matches, thirdMatch);
      }
    }
  }
}

function clearMatchOutcome(matches: TournamentMatch[], match: TournamentMatch) {
  match.scoreA = null;
  match.scoreB = null;
  match.detail = undefined;
  match.winnerId = null;
  match.loserId = null;
  match.playedAt = undefined;
  match.status = match.slotA && match.slotB ? 'pret' : 'en_attente';
  propagateToNextSlot(matches, match, null, null);
}

function refreshStatuses(matches: TournamentMatch[]) {
  for (const m of matches) {
    if (m.status === 'termine') continue;
    m.status = m.slotA && m.slotB ? 'pret' : 'en_attente';
  }
}

/**
 * Records a match result, promotes the winner to the next round, routes semi-final loser to 3rd-place playoff,
 * and computes tournament completion / champion podium.
 */
export function recordMatchResult(
  tournament: Tournament,
  matchId: string,
  scoreA: number,
  scoreB: number,
  detail?: string
): { ok: boolean; error?: string; tournament?: Tournament } {
  const matches: TournamentMatch[] = tournament.matches.map((m) => ({ ...m }));
  const target = matches.find((m) => m.id === matchId);
  if (!target) return { ok: false, error: 'Match introuvable.' };
  if (!target.slotA || !target.slotB) {
    return { ok: false, error: 'Les deux adversaires doivent être qualifiés avant de saisir un score.' };
  }
  if (!Number.isFinite(scoreA) || !Number.isFinite(scoreB) || scoreA < 0 || scoreB < 0) {
    return { ok: false, error: 'Les scores doivent être des nombres positifs.' };
  }
  if (scoreA === scoreB) {
    return { ok: false, error: 'Égalité interdite en phase éliminatoire — indiquez le score après prolongation ou tie-break.' };
  }

  const winner = scoreA > scoreB ? target.slotA : target.slotB;
  const loser = scoreA > scoreB ? target.slotB : target.slotA;

  target.scoreA = scoreA;
  target.scoreB = scoreB;
  target.detail = detail?.trim() || undefined;
  target.winnerId = winner.id;
  target.loserId = loser.id;
  target.playedAt = new Date().toISOString();
  target.status = 'termine';

  propagateToNextSlot(matches, target, winner, loser);
  refreshStatuses(matches);

  const finalMatch = matches.find((m) => !m.isThirdPlace && !m.nextMatchId);
  const thirdMatch = matches.find((m) => m.isThirdPlace);
  const championId = finalMatch?.winnerId || null;
  const runnerUpId = finalMatch?.loserId || null;
  const thirdPlaceId = thirdMatch?.winnerId || null;

  const anyPlayed = matches.some((m) => !m.isBye && m.status === 'termine');
  const allComplete =
    Boolean(finalMatch?.status === 'termine') &&
    (!thirdMatch || thirdMatch.status === 'termine');

  const status: TournamentStatus = allComplete
    ? 'termine'
    : anyPlayed
    ? 'en_cours'
    : tournament.status;

  return {
    ok: true,
    tournament: {
      ...tournament,
      matches,
      status,
      championId,
      runnerUpId,
      thirdPlaceId,
    },
  };
}

export function getTournamentProgress(tournament: Tournament): {
  completedMatches: number;
  totalMatches: number;
  percent: number;
  currentStageLabel: string;
} {
  const realMatches = tournament.matches.filter((m) => !m.isBye);
  const totalMatches = realMatches.length;
  const completedMatches = realMatches.filter((m) => m.status === 'termine').length;
  const percent = totalMatches === 0 ? 0 : Math.round((completedMatches / totalMatches) * 100);

  if (tournament.status === 'termine' && tournament.championId) {
    return { completedMatches, totalMatches, percent: 100, currentStageLabel: 'Terminé · Champion couronné' };
  }

  const nextReady = tournament.matches.find((m) => m.status === 'pret' && !m.isBye);
  return {
    completedMatches,
    totalMatches,
    percent,
    currentStageLabel: nextReady ? nextReady.roundLabel : 'En attente des résultats',
  };
}

export function getFormatLabel(format: TournamentFormat): string {
  if (format === 'elimination_directe') return 'Élimination directe';
  if (format === 'poules_elimination') return 'Poules + Élimination directe';
  return 'Championnat / Points';
}
