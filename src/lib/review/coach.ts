// The coach's read of a player's games: which moments cost them, what kind of
// mistake each one was, and which kinds keep coming back.
//
// A review used to count the tactic the engine's better move was ("missed a
// fork, 1 time") and send the player to that course. That is not a diagnosis:
// a strong player who misses one fork does not need a forks course. This file
// looks at the costly moves the way a coach would:
//
// - What did the move ALLOW? At club level most points are lost by walking
//   into something: leaving a piece loose, stepping into a fork, missing a
//   mate threat. The engine's best reply for the opponent is already known
//   from the review, and the same detectors that vet the Tactics puzzles say
//   what it was.
// - What did it MISS? The engine's better move, run through the detectors.
// - Was the player WINNING before it? A won game let slip is its own habit.
// - Which moment DECIDED each lost game?
//
// A theme becomes a habit only when it shows up in several different games,
// so one slip never turns into homework. Every sentence shown comes from the
// detectors or the engine's numbers, never from a guess.
import { Chess } from 'chess.js';
import * as D from '$lib/tactics/detect';
import { scoreToCp, winPercent } from './grade';
import { endingKind } from './missed';
import type { GameStats, SkillId } from './skills';
import type { Phase, ReviewedMove } from './types';

export type ThemeId =
  | 'allowed-mate' | 'hung-piece' | 'walked-into-fork' | 'walked-into-pin' | 'walked-into-discovered'
  | 'missed-mate' | 'missed-material' | 'missed-fork' | 'missed-pin' | 'missed-discovered'
  | 'ending-pawn' | 'ending-rook' | 'ending-queen' | 'opening' | 'other';

export interface ThemeMeta {
  /** What the habit is called, as a coach would say it. */
  label: string;
  /** One sentence on what it means, for someone who has not met the term. */
  explain: string;
  /** The course that fixes it, by id and subject, or none. */
  course: { id: string; subject: 'tactics' | 'openings' | 'strategy' | 'endgames'; title: string; href: string } | null;
  /** How specific the theme is: a named mistake beats "a costly move in the opening". */
  weight: number;
}

export const THEMES: Record<ThemeId, ThemeMeta> = {
  'allowed-mate': { label: 'Missing mate threats', explain: 'Your move let your opponent mate you, or start a forced mate.', weight: 3,
    course: { id: 'back-rank', subject: 'tactics', title: 'Back-rank mates', href: '/learn/tactics/back-rank/back-rank-1' } },
  'hung-piece': { label: 'Leaving pieces unprotected', explain: 'After your move, a piece of yours could be taken for free or for less than it is worth.', weight: 3,
    course: { id: 'hanging-pieces', subject: 'tactics', title: 'Hanging pieces', href: '/learn/tactics/hanging-pieces/free-pieces' } },
  'walked-into-fork': { label: 'Walking into forks', explain: 'Your move let one enemy piece attack two of yours at once.', weight: 3,
    course: { id: 'forks', subject: 'tactics', title: 'Forks', href: '/learn/tactics/forks/knight-forks' } },
  'walked-into-pin': { label: 'Walking into pins and skewers', explain: 'Your move lined your pieces up so one could be pinned or skewered.', weight: 3,
    course: { id: 'pins-skewers', subject: 'tactics', title: 'Pins and skewers', href: '/learn/tactics/pins-skewers/pin-to-king' } },
  'walked-into-discovered': { label: 'Missing discovered attacks', explain: 'Your move let your opponent move one piece and attack with the piece behind it.', weight: 3,
    course: { id: 'discovered', subject: 'tactics', title: 'Discovered attacks', href: '/learn/tactics/discovered/discovered-attack' } },
  'missed-mate': { label: 'Missing checkmates', explain: 'You had a forced mate and played something else.', weight: 2,
    course: { id: 'mate-in-two-three', subject: 'tactics', title: 'Mate in two and three', href: '/learn/tactics/mate-in-two-three/mate-in-two' } },
  'missed-material': { label: 'Not taking free material', explain: 'Your opponent left something you could win, and you did not take it.', weight: 2,
    course: { id: 'hanging-pieces', subject: 'tactics', title: 'Hanging pieces', href: '/learn/tactics/hanging-pieces/trade-up' } },
  'missed-fork': { label: 'Missing your own forks', explain: 'You had a move that attacked two pieces at once.', weight: 2,
    course: { id: 'forks', subject: 'tactics', title: 'Forks', href: '/learn/tactics/forks/knight-forks' } },
  'missed-pin': { label: 'Missing pins and skewers', explain: 'You had a move that pinned or skewered an enemy piece.', weight: 2,
    course: { id: 'pins-skewers', subject: 'tactics', title: 'Pins and skewers', href: '/learn/tactics/pins-skewers/pin-to-king' } },
  'missed-discovered': { label: 'Missing discovered attacks', explain: 'You had a move that uncovered an attack from the piece behind it.', weight: 2,
    course: { id: 'discovered', subject: 'tactics', title: 'Discovered attacks', href: '/learn/tactics/discovered/discovered-attack' } },
  'ending-pawn': { label: 'Pawn endings', explain: 'Costly moves with only kings and pawns left, where one tempo decides the game.', weight: 1,
    course: { id: 'opposition', subject: 'endgames', title: 'The Opposition', href: '/learn/endgames/opposition' } },
  'ending-rook': { label: 'Rook endings', explain: 'Costly moves in rook endings, the most common ending there is.', weight: 1,
    course: { id: 'rook-activity', subject: 'endgames', title: 'Rook activity', href: '/learn/endgames/rook-activity' } },
  'ending-queen': { label: 'Queen endings', explain: 'Costly moves with queens and pawns left.', weight: 1,
    course: { id: 'queen-vs-pawn', subject: 'endgames', title: 'Queen vs. pawn', href: '/learn/endgames/queen-vs-pawn' } },
  opening: { label: 'Early mistakes', explain: 'Costly moves in the first moves of the game, before any tactic decided it.', weight: 1,
    course: { id: 'opening-principles', subject: 'openings', title: 'Opening principles', href: '/learn/openings/opening-principles/centre' } },
  other: { label: 'Other big mistakes', explain: 'Costly moves with no simple pattern behind them: usually a calculation error.', weight: 0, course: null },
};

/** One costly move of the player's, with everything needed to show it, explain it and replay it. */
export interface Moment {
  /** Half-move number, 1-based. */
  ply: number;
  /** Position before the player's move (the player to move). */
  fen: string;
  /** The opponent's move that led to it, and the position before that, so it can be replayed as a puzzle. */
  prevFen?: string;
  prevUci?: string;
  san: string;
  uci: string;
  bestSan: string | null;
  bestUci: string | null;
  /** The opponent's best answer to the player's move, when known. */
  replySan?: string | null;
  /** Winning chance for the player before and after, 0–100. */
  wb: number;
  wa: number;
  phase: Phase;
  theme: ThemeId;
  /** What the detectors saw: the tactic the move allowed or missed, in a sentence. */
  note: string | null;
  /** The opponent had just blundered: this move let them off. */
  ob?: 1;
  /** For an opening mistake: the game's moves before it, in SAN, from the start (openings.ts). */
  line?: string[];
}

/** A reviewed game, reduced to what the coach needs. */
export interface GameRecord {
  t: number;
  result: 'win' | 'draw' | 'loss';
  /** The player's best winning chance at any point, 0–100. */
  peak: number;
  m: Moment[];
  /** Counts for the skill scores (skills.ts); missing on games graded before they existed. */
  s?: GameStats;
  /** The opening's family name (openings.ts), when the game's PGN says. */
  o?: string;
  /** The opponent's name and when the game was played, for showing a position from it; missing on older records. */
  vs?: string;
  at?: string | null;
}

const COSTLY_LOSS = 10; // win-percentage points: a mistake or worse, as grade.ts classifies
const BLUNDER_LOSS = 20;

type Check = { theme: ThemeId; classify: D.Classifier };
const ALLOWED: Check[] = [
  { theme: 'allowed-mate', classify: D.checkmate },
  { theme: 'walked-into-fork', classify: D.fork(['n', 'p', 'q', 'b', 'r', 'k']) },
  { theme: 'walked-into-discovered', classify: D.anyOf(D.doubleCheck, D.discoveredCheck, D.discoveredAttack) },
  { theme: 'walked-into-pin', classify: D.anyOf(D.pin(true), D.pin(false), D.skewer) },
  { theme: 'hung-piece', classify: D.anyOf(D.hangingPiece, D.tradeUp) },
];
const MISSED: Check[] = [
  { theme: 'missed-mate', classify: D.checkmate },
  { theme: 'missed-fork', classify: D.fork(['n', 'p', 'q', 'b', 'r', 'k']) },
  { theme: 'missed-discovered', classify: D.anyOf(D.doubleCheck, D.discoveredCheck, D.discoveredAttack) },
  { theme: 'missed-pin', classify: D.anyOf(D.pin(true), D.pin(false), D.skewer) },
  { theme: 'missed-material', classify: D.anyOf(D.hangingPiece, D.tradeUp) },
];

function run(checks: Check[], fen: string, uci: string | null | undefined): { theme: ThemeId; note: string } | null {
  if (!uci || uci.length < 4) return null;
  for (const check of checks) {
    try {
      const note = check.classify(new Chess(fen), ['-', uci]);
      if (note) return { theme: check.theme, note };
    } catch { /* an unreadable position or move says nothing */ }
  }
  return null;
}

/** What the opponent's reply to a move does, in a sentence, when it is a tactic the detectors can name. */
export function refutationNote(fenAfter: string, replyUci: string | null | undefined): string | null {
  return run(ALLOWED, fenAfter, replyUci)?.note ?? null;
}

/** What a move does, in a sentence, when it is a tactic the detectors can name: a fork, a free piece, a mate. */
export function moveNote(fen: string, uci: string | null | undefined): string | null {
  return run(MISSED, fen, uci)?.note ?? null;
}

/** A first hint for replaying a mistake: what kind of thing to look for, without giving the move away. */
export const THEME_CLUE: Record<ThemeId, string> = {
  'allowed-mate': 'Your opponent has a mating attack coming. Look at every check they could give after your move.',
  'hung-piece': 'After your move, check that every one of your pieces is still protected.',
  'walked-into-fork': 'Look for a square where one of their pieces could attack two of yours at once.',
  'walked-into-pin': 'Watch out for lining your pieces up on one line or diagonal.',
  'walked-into-discovered': 'Look at what is behind their pieces: one move can uncover an attack.',
  'missed-mate': 'There is a checkmate here. Look at every check.',
  'missed-material': 'Something of theirs is not protected well enough. Look at every capture.',
  'missed-fork': 'One move here attacks two things at once.',
  'missed-pin': 'Look for a pin or a skewer along a line or diagonal.',
  'missed-discovered': 'Move one piece out of the way to uncover an attack from the piece behind it.',
  'ending-pawn': 'Count the moves. In a pawn ending one tempo decides it.',
  'ending-rook': 'Look for the most active square for your rook or king.',
  'ending-queen': 'Keep your king safe from checks, and look for checks of your own.',
  opening: 'Develop a piece, control the centre, and keep your king safe.',
  other: 'Check every capture and every check, for both sides, before you move.',
};

const sanOf = (fen: string, uci: string | null | undefined): string | null => {
  if (!uci || uci.length < 4) return null;
  try { return new Chess(fen).move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] }).san; } catch { return null; }
};

export interface MomentInput {
  ply: number;
  fen: string;
  fenAfter: string;
  prevFen?: string;
  prevUci?: string;
  uci: string;
  bestUci: string | null;
  replyUci: string | null;
  /** White-positive centipawns before and after the move, mates already folded in (scoreToCp). */
  cpBefore: number;
  cpAfter: number;
  /** Mate distance after the move, White-positive, if the engine saw one. */
  mateAfter?: number | null;
  /** Mate distance before the move, White-positive. */
  mateBefore?: number | null;
  color: 'w' | 'b';
  phase: Phase;
  /** The opponent's move just before was a blunder. */
  afterBlunder?: boolean;
}

const pov = (cp: number, color: 'w' | 'b') => winPercent(color === 'w' ? cp : -cp);

/** Classify one costly move. Order: what it allowed, then what it missed, then where it happened. */
export function momentOf(i: MomentInput): Moment {
  const wb = pov(i.cpBefore, i.color);
  const wa = pov(i.cpAfter, i.color);
  const mine = (m: number | null | undefined) => m != null && m !== 0 && (m > 0) === (i.color === 'w');
  const theirs = (m: number | null | undefined) => m != null && m !== 0 && (m > 0) !== (i.color === 'w');

  let found: { theme: ThemeId; note: string | null } | null = run(ALLOWED, i.fenAfter, i.replyUci);
  // A forced mate against the player that the detectors do not name as mate in one is still a mate threat missed.
  if (!found && theirs(i.mateAfter) && !theirs(i.mateBefore)) found = { theme: 'allowed-mate', note: null };
  if (!found) found = run(MISSED, i.fen, i.bestUci);
  if (!found && mine(i.mateBefore) && !mine(i.mateAfter)) found = { theme: 'missed-mate', note: null };
  if (!found && i.phase === 'endgame') {
    const kind = endingKind(i.fen);
    if (kind === 'ending-pawn' || kind === 'ending-rook' || kind === 'ending-queen') found = { theme: kind, note: null };
  }
  if (!found && i.phase === 'opening') found = { theme: 'opening', note: null };
  found ??= { theme: 'other', note: null };

  return {
    ply: i.ply, fen: i.fen, prevFen: i.prevFen, prevUci: i.prevUci,
    san: sanOf(i.fen, i.uci) ?? i.uci, uci: i.uci,
    bestSan: sanOf(i.fen, i.bestUci), bestUci: i.bestUci,
    replySan: sanOf(i.fenAfter, i.replyUci),
    wb: Math.round(wb), wa: Math.round(wa), phase: i.phase, theme: found.theme, note: found.note,
    ...(i.afterBlunder ? { ob: 1 as const } : {}),
  };
}

const START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

/** The coach's record of a game the browser graded move by move. */
export function recordFromReview(moves: ReviewedMove[], color: 'w' | 'b', result: GameRecord['result'], startFen: string = START_FEN, startCp = 15): GameRecord {
  const m: Moment[] = [];
  let peak = pov(startCp, color);
  moves.forEach((move, i) => {
    const cpBefore = i === 0 ? startCp : moves[i - 1].cp;
    if (move.color === color) peak = Math.max(peak, pov(cpBefore, color));
    // A "mistake" where the engine's better move is the move played is search noise, not a mistake.
    if (move.color !== color || move.loss < COSTLY_LOSS || move.bestUci === move.uci) return;
    const fen = i === 0 ? startFen : moves[i - 1].fen;
    m.push(momentOf({
      ply: move.ply, fen, fenAfter: move.fen,
      prevFen: i >= 2 ? moves[i - 2].fen : i === 1 ? startFen : undefined,
      prevUci: i >= 1 ? moves[i - 1].uci : undefined,
      uci: move.uci, bestUci: move.bestUci, replyUci: moves[i + 1]?.bestUci ?? null,
      cpBefore, cpAfter: move.cp, mateAfter: move.mate, mateBefore: i === 0 ? null : moves[i - 1].mate,
      color, phase: move.phase, afterBlunder: i >= 1 && moves[i - 1].loss >= BLUNDER_LOSS,
    }));
  });
  return { t: Date.now(), result, peak: Math.round(peak), m };
}

// ── The diagnosis ──────────────────────────────────────────────────────────

export interface Habit {
  theme: ThemeId;
  meta: ThemeMeta;
  /** Games it happened in, out of all reviewed. */
  games: number;
  /** Times it happened. */
  times: number;
  /** Lost or drawn games where it was the costliest moment: the game it cost. */
  decided: number;
  /** The worst examples, for the board thumbnails and the drill. */
  examples: Array<Moment & { game: string }>;
}

export interface Diagnosis {
  games: number;
  results: Record<GameRecord['result'], number>;
  /** Games where the player was clearly winning (80%+) at some point and did not win. */
  slipped: number;
  /** Themes that repeat across games, worst first. */
  habits: Habit[];
  /** Themes that happened, but not often enough to call a habit. */
  oneOffs: Habit[];
  /** The costliest moments across every game, worst first. */
  worst: Array<Moment & { game: string }>;
  /** Moments that can be replayed as puzzles (the opponent's last move and a better move are known). */
  drillable: number;
}

/** A theme counts as a habit when it is in this many different games, and at least this share of them. */
export const HABIT_MIN_GAMES = 2;
export const HABIT_MIN_SHARE = 0.15;

const lossOf = (m: Moment) => m.wb - m.wa;

export function isDrillable(m: Moment): boolean {
  return !!(m.prevFen && m.prevUci && m.bestUci && m.bestUci !== m.uci);
}

export function diagnose(records: Map<string, GameRecord> | Array<[string, GameRecord]>): Diagnosis {
  const entries = [...records];
  const results = { win: 0, draw: 0, loss: 0 };
  let slipped = 0;
  const byTheme = new Map<ThemeId, Habit>();
  const all: Array<Moment & { game: string }> = [];

  for (const [game, r] of entries) {
    results[r.result]++;
    if (r.peak >= 80 && r.result !== 'win') slipped++;
    const decisive = r.result !== 'win' && r.m.length ? r.m.reduce((a, b) => (lossOf(b) > lossOf(a) ? b : a)) : null;
    const seen = new Set<ThemeId>();
    for (const m of r.m) {
      const tagged = { ...m, game };
      all.push(tagged);
      let h = byTheme.get(m.theme);
      if (!h) byTheme.set(m.theme, (h = { theme: m.theme, meta: THEMES[m.theme], games: 0, times: 0, decided: 0, examples: [] }));
      h.times++;
      h.examples.push(tagged);
      if (!seen.has(m.theme)) { seen.add(m.theme); h.games++; }
      if (decisive === m) h.decided++;
    }
  }

  const n = entries.length;
  const minGames = Math.max(HABIT_MIN_GAMES, Math.ceil(n * HABIT_MIN_SHARE));
  const ranked = [...byTheme.values()]
    .map((h) => ({ ...h, examples: h.examples.sort((a, b) => lossOf(b) - lossOf(a)).slice(0, 6) }))
    // Games decided first, then how many games, then how specific the theme is.
    .sort((a, b) => b.decided - a.decided || b.games - a.games || b.meta.weight - a.meta.weight);
  const isHabit = (h: Habit) => h.theme !== 'other' && h.games >= minGames;

  return {
    games: n,
    results,
    slipped,
    habits: ranked.filter(isHabit),
    oneOffs: ranked.filter((h) => !isHabit(h) && h.theme !== 'other'),
    worst: all.sort((a, b) => lossOf(b) - lossOf(a)).slice(0, 5),
    drillable: all.filter(isDrillable).length,
  };
}

/** Which of a game's costly moments belong to a skill, so each score can show, and drill, its own positions. */
export const SKILL_MOMENTS: Record<SkillId, ((m: Moment, r: GameRecord) => boolean) | null> = {
  // The move that let a winning position go, in a game that was not won.
  convert: (m, r) => r.result !== 'win' && m.wb >= 80,
  blunders: (m) => m.wb - m.wa >= 20,
  punish: (m) => !!m.ob,
  opening: (m) => m.phase === 'opening',
  endgame: (m) => m.phase === 'endgame',
  defend: (m, r) => r.result === 'loss' && m.wb <= 35,
  time: null,
};

/** A skill's moments across the given games, costliest first. */
export function momentsForSkill(id: SkillId, records: Iterable<[string, GameRecord]>): Array<Moment & { game: string }> {
  const pick = SKILL_MOMENTS[id];
  if (!pick) return [];
  const out: Array<Moment & { game: string }> = [];
  for (const [game, r] of records) for (const m of r.m) if (pick(m, r)) out.push({ ...m, game });
  return out.sort((a, b) => lossOf(b) - lossOf(a));
}

export type CourseLink = NonNullable<ThemeMeta['course']>;
/** Where a skill is taught when the player's own moments don't point anywhere more specific. */
const SKILL_COURSE: Partial<Record<SkillId, CourseLink>> = {
  blunders: THEMES['hung-piece'].course!,
  punish: { id: 'hanging-pieces', subject: 'tactics', title: 'Hanging pieces', href: '/learn/tactics/hanging-pieces/free-pieces' },
  opening: { id: 'opening-principles', subject: 'openings', title: 'Opening principles', href: '/learn/openings/opening-principles/centre' },
  endgame: { id: 'rook-activity', subject: 'endgames', title: 'Rook activity', href: '/learn/endgames/rook-activity' },
};

/** The endgame course for the kind of ending in a position: pawns only, queens on, or (most often) rooks. */
function endingCourse(fen: string): CourseLink {
  const pieces = fen.split(' ')[0].replace(/[^a-zA-Z]/g, '').toLowerCase();
  if (pieces.includes('q')) return THEMES['ending-queen'].course!;
  if (/^[kp]+$/.test(pieces)) return THEMES['ending-pawn'].course!;
  return THEMES['ending-rook'].course!;
}

/**
 * The course that fixes a skill for this player: the one taught for the kind of mistake that comes up most in their
 * own moments for it (an endgame leak in rook endings points at Rook activity), else the skill's general course.
 * Time management has none: it is not taught by a course.
 */
export function courseForSkill(id: SkillId, records: Iterable<[string, GameRecord]>): CourseLink | null {
  if (id === 'time') return null;
  const counts = new Map<string, { course: CourseLink; n: number }>();
  for (const m of momentsForSkill(id, records)) {
    // An endgame leak is taught by an endgame course, by the kind of ending on the board: a missed fork in a rook
    // ending still points at rook endings, not at Forks.
    const course = id === 'endgame' ? endingCourse(m.fen) : THEMES[m.theme]?.course;
    if (!course) continue;
    const hit = counts.get(course.id) ?? { course, n: 0 };
    hit.n++;
    counts.set(course.id, hit);
  }
  const [top] = [...counts.values()].sort((a, b) => b.n - a.n);
  return top && top.n >= 2 ? top.course : SKILL_COURSE[id] ?? top?.course ?? null;
}

/** A winning chance as words, from the player's side. */
export function chanceWords(w: number): string {
  if (w >= 85) return 'winning';
  if (w >= 65) return 'better';
  if (w > 35) return 'about equal';
  if (w > 15) return 'worse';
  return 'losing';
}

/** "You went from winning to about equal." */
export function swingSentence(m: Pick<Moment, 'wb' | 'wa'>): string {
  const before = chanceWords(m.wb), after = chanceWords(m.wa);
  return before === after ? `You were ${before} before it, and it cost you a lot more ground.` : `You went from ${before} to ${after}.`;
}

/** What a habit means for this player, in one line: the games it cost them first. */
export function habitLine(h: Habit, games: number): string {
  const inGames = `in ${h.games} of your ${games} games`;
  if (h.decided >= 2) return `Decided ${h.decided} games you did not win, and happened ${inGames}.`;
  if (h.decided === 1) return `Happened ${inGames}, and decided one you did not win.`;
  return `Happened ${inGames}.`;
}

/** Records whose stored scores are White-positive centipawns, for callers that have mates separately. */
export const toCp = scoreToCp;
