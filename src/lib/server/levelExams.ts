import { createHash, randomBytes } from 'node:crypto';
import type { Cookies } from '@sveltejs/kit';
import { createClient } from '@supabase/supabase-js';
import { PUBLIC_SUPABASE_URL } from '$env/static/public';
import { SUPABASE_SERVICE_ROLE_KEY } from '$env/static/private';
import { EXAM_PASS_MARK, LEVELS, skillById, type LevelId } from '$lib/levels';
import { masteryPassMark } from '$lib/journey/masterySets';
import { dealFixedIds, NotEnoughPositionsError, pickExamPositions, scoreExam, type ExamPositionResult, type PickedPosition } from '$lib/exam';
import { orderAfterResults } from '$lib/practice/adaptivePractice';
import { masteryDifficulty } from '$lib/practice/practiceDifficulty';
import type { PracticeGoal } from '$lib/practice/finish';
import type { PracticeThemeId } from '$lib/practice/themes';
import { approvedCount, approvedPositions, positionsByIds, type PracticePositionRow } from './practicePositions';
import { verifiedSetupMove, type SetupMove } from '$lib/practice/setupMove';
import { lookupPracticeTablebase } from './practiceTablebase';
import type { SkillEvidence } from '$lib/journey/mastery';
import { TEST_WINDOW_DAYS, type RatingTestResult } from '$lib/journey/estimate';
import { fitRating, nextTestSlot, openingSlot, rateTest, roundDifficulty, roundWeight, stopsEarly, tacticDifficulty, testableTiers, tierOfSkill, difficultyOf, warmupSlot, warmupTier, QUICK_PLAY_MOVES, RATING_ROUND_PLAN, RATING_TACTIC_ROUNDS, RATING_TEST_SIZE, TACTICS_SKILL, TEST_PRIOR, WARMUP_ITEMS, type PreviousAnswer, type RoundFormat, type TestSlot } from '$lib/journey/rating';
import { Chess } from 'chess.js';
import { goalOf, isTacticId, judgeRound, pickTactic, puzzleFor, supportsFormat, tacticFor } from './ratingRounds';
import { playerRating, type RatingRow, type PlayerRating } from '$lib/journey/playerRating';

// Server-side owner of level exams. Exam state lives in level_exams and is
// only ever changed here: the browser can't mark a position passed, it can
// only send moves for the server to judge.

const db = createClient(PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const GUEST_COOKIE = 'cc_exam_guest';
const GUEST_COOKIE_DAYS = 90;
/** A retry avoids positions from this many of the player's latest exams. */
const RECENT_EXAMS = 2;
/** A rating-test theme needs this many approved positions before the test deals from it. */
const MIN_RATING_POOL = 10;
/** At most this many past rating tests are read when avoiding repeats. */
const RECENT_RATING_TESTS = 40;

export interface ExamOwner { userId: string | null; guestHash: string | null }

/**
 * Every graded run of validated positions is a row in level_exams. `rating`
 * is the adaptive Endgame Rating Test: it starts with one position and the
 * server appends each next one as the last is graded; its `score` is the
 * resulting rating. `exam` rows are the retired per-tier Final Challenges
 * (they fed level_progress and still count). `placement`, `workout`, `skill`
 * (a Mastery Test), and one-position `correction` retries share the grading
 * but never award anything.
 */
// `workout` is retired (the daily workout was removed); kept so past
// sessions still load and count.
// `daily` is the retired Daily Endgame: one position a day, graded like any
// other but kept out of mastery and the Elo estimate. Kept so past rows load.
export type SessionKind = 'exam' | 'placement' | 'workout' | 'skill' | 'rating' | 'correction' | 'daily';

export interface SessionSlot { theme: PracticeThemeId; skillId: string; count: number }

/**
 * One dealt position. `format` is how it's played (absent: a full play-out).
 * A safe-or-blunder round also keeps the arrowed move and the position it's
 * judged in (the learner to move), with the opponent's move into it.
 */
export interface RoundEntry {
  id: string;
  skillId: string;
  format?: RoundFormat;
  move?: string;
  fen?: string;
  setupUci?: string | null;
  /** The difficulty this round counts at, when it is not its skill's tier (a tactics round). */
  difficulty?: number;
  /** The tier of the slot a tactics round was dealt in, so the staircase can step from it. */
  tier?: LevelId;
}

export interface ExamRow {
  id: string;
  user_id: string | null;
  guest_token_hash: string | null;
  level: LevelId;
  kind: SessionKind;
  positions: RoundEntry[];
  results: Record<string, ExamPositionResult>;
  /** Moves played so far in each position, both sides, as the server accepted them. */
  lines?: Record<string, string[]>;
  score: number | null;
  passed: boolean | null;
  perfect: boolean | null;
  started_at: string;
  finished_at: string | null;
}

export interface ExamPositionView {
  index: number;
  id: string;
  fen: string;
  sideToPlay: 'white' | 'black';
  goal: PracticeGoal;
  theme: string;
  skillId: string;
  /** Puzzle-style start: the board opens one opponent move earlier (display only). */
  setup: SetupMove | null;
  format: RoundFormat;
  /** A safe-or-blunder round's arrowed move. */
  candidate: { uci: string; san: string } | null;
  /** A quick convert or hold: passes after this many moves. */
  keepMoves: number | null;
}

const hashToken = (token: string) => createHash('sha256').update(token).digest('hex');

// Exams in progress, kept in memory so a move needs no database read. We run
// one app instance, so this is authoritative between writes; every write
// still goes to the database first, and a miss just reads it again.
const EXAM_CACHE_MS = 3 * 60 * 60_000;
const examCache = new Map<string, { exam: ExamRow; views: ExamPositionView[] | null; at: number }>();

function cacheExam(exam: ExamRow, views: ExamPositionView[] | null = null): void {
  if (examCache.size > 5000) examCache.delete(examCache.keys().next().value!);
  const previous = examCache.get(exam.id);
  examCache.set(exam.id, { exam, views: views ?? previous?.views ?? null, at: Date.now() });
}

/** The guest's token hash, creating the cookie if asked to. */
export function guestHash(cookies: Cookies, create: boolean): string | null {
  let token = cookies.get(GUEST_COOKIE);
  if (!token && create) {
    token = randomBytes(24).toString('hex');
    cookies.set(GUEST_COOKIE, token, {
      // `secure` left to SvelteKit: on everywhere except http://localhost,
      // where Safari would otherwise drop the cookie and lose the test.
      path: '/', httpOnly: true, sameSite: 'lax', maxAge: GUEST_COOKIE_DAYS * 86_400,
    });
  }
  return token && /^[a-f0-9]{48}$/.test(token) ? hashToken(token) : null;
}

function owns(row: ExamRow, owner: ExamOwner): boolean {
  if (owner.userId && row.user_id === owner.userId) return true;
  return !!owner.guestHash && row.guest_token_hash === owner.guestHash;
}

/** Positions from the player's latest sessions, of any kind, so a retry deals fresh ones. */
async function recentlySeen(owner: ExamOwner, sessions = RECENT_EXAMS): Promise<Set<string>> {
  let query = db.from('level_exams').select('positions').order('started_at', { ascending: false }).limit(sessions);
  query = owner.userId ? query.eq('user_id', owner.userId) : query.eq('guest_token_hash', owner.guestHash!);
  const result = await query;
  const seen = new Set<string>();
  for (const row of result.data ?? []) for (const position of row.positions as { id: string }[]) seen.add(position.id);
  return seen;
}

/**
 * Positions a rating test should avoid: those from the player's last 3
 * sessions of any kind, and from every rating test in the last
 * TEST_WINDOW_DAYS. Those tests are averaged into the rating, so seeing a
 * position again inside the window would count the same answer twice. When
 * a pool runs out of fresh positions, pickExamPositions deals a seen one
 * rather than failing.
 */
async function avoidInRatingTest(owner: ExamOwner): Promise<Set<string>> {
  const from = new Date(Date.now() - TEST_WINDOW_DAYS * 86_400_000).toISOString();
  let query = db.from('level_exams').select('positions').eq('kind', 'rating').gte('started_at', from)
    .order('started_at', { ascending: false }).limit(RECENT_RATING_TESTS);
  query = owner.userId ? query.eq('user_id', owner.userId) : query.eq('guest_token_hash', owner.guestHash!);
  const [recent, tests] = await Promise.all([recentlySeen(owner, 3), query]);
  for (const row of tests.data ?? []) for (const position of row.positions as { id: string }[]) recent.add(position.id);
  return recent;
}

/** Which rating-test themes have enough approved positions to deal from. */
async function stockedThemes(): Promise<(theme: PracticeThemeId) => boolean> {
  const themes = [...new Set(testableTiers().flatMap((level) => level.skills.flatMap((skill) => skill.examTheme ? [skill.examTheme] : [])))];
  const counts = new Map(await Promise.all(themes.map(async (theme) => [theme, await approvedCount(theme)] as const)));
  return (theme) => (counts.get(theme) ?? 0) >= MIN_RATING_POOL;
}

/**
 * Deal a graded session: `plan` says how many validated positions to take
 * from each skill's pool. `level` is the level the row is filed under (for
 * a placement, the level it was centred on).
 */
export async function startSession(
  kind: SessionKind,
  level: LevelId,
  plan: SessionSlot[],
  owner: ExamOwner,
  recentSessions = RECENT_EXAMS,
  // A fixed set of position ids to deal from instead of the themes'
  // approved pools (a skill's Mastery Test set, see masterySets.ts).
  fixedPool?: string[],
  // False deals in the plan's order instead of mixing the skills up.
  interleave = true,
): Promise<{ exam: ExamRow; positions: ExamPositionView[] }> {
  const themes = [...new Set(plan.map((slot) => slot.theme))];
  // Independent reads, so in parallel (they were one after another).
  const [pools, seen] = await Promise.all([
    fixedPool
      ? positionsByIds(fixedPool).then((rows) => [[...rows.values()]])
      : Promise.all(themes.map((theme) => cachedApprovedPositions(theme))),
    recentlySeen(owner, recentSessions),
  ]);
  const pool = pools.flat();
  // A Mastery Test passes its set in order. Themed sessions still shuffle.
  const picked = fixedPool
    ? dealFixedIds(pool, fixedPool).map((position) => ({ ...position, skillId: plan[0]?.skillId ?? '' }))
    : pickExamPositions(pool, plan, seen, Math.random, interleave);
  const inserted = await db.from('level_exams').insert({
    user_id: owner.userId,
    guest_token_hash: owner.userId ? null : owner.guestHash,
    level,
    kind,
    positions: picked.map(({ id, skillId }) => ({ id, skillId })),
  }).select('*').single<ExamRow>();
  if (inserted.error) throw new Error(inserted.error.message);
  const rows = new Map(pool.map((row) => [row.id, row]));
  const positions = await views(picked, rows);
  cacheExam(inserted.data, positions);
  return { exam: inserted.data, positions };
}


/** One fresh position for a slot, never one already in this test, that can be played as `format`. */
async function pickForSlot(
  slot: Pick<TestSlot, 'theme' | 'skillId'>,
  exclude: ReadonlySet<string>,
  recent: ReadonlySet<string>,
  format: RoundFormat = 'play',
): Promise<PracticePositionRow | null> {
  const pool = (await cachedApprovedPositions(slot.theme)).filter((row) => !exclude.has(row.id) && supportsFormat(row, format));
  if (!pool.length) return null;
  const [picked] = pickExamPositions(pool, [{ theme: slot.theme, skillId: slot.skillId, count: 1 }], recent);
  return pool.find((row) => row.id === picked.id)!;
}

/**
 * Deal rating-test round `round` for a slot: the format RATING_ROUND_PLAN
 * asks for, from the slot's skill or, failing that, another skill of the
 * same tier (so the staircase is never bent to fit a format), else a puzzle,
 * else a safe-or-blunder call, which every position can be.
 */
async function dealRound(
  slot: TestSlot,
  round: number,
  usedSkills: readonly string[],
  exclude: ReadonlySet<string>,
  recent: ReadonlySet<string>,
  available: (theme: PracticeThemeId) => boolean,
): Promise<{ position: RoundEntry; row: PracticePositionRow | null }> {
  // Some rounds are a tactics puzzle near the slot's difficulty. If none can be dealt, the round is an endgame one as usual.
  if (RATING_TACTIC_ROUNDS.includes(round)) {
    const picked = pickTactic(difficultyOf(slot.tier), exclude, recent);
    if (picked) {
      return { position: { id: picked.id, skillId: TACTICS_SKILL, format: 'puzzle', difficulty: tacticDifficulty(picked.tactic.rating), tier: slot.tier }, row: null };
    }
  }
  const wanted = RATING_ROUND_PLAN[round] ?? 'puzzle';
  const uses = (id: string) => usedSkills.filter((used) => used === id).length;
  const others = (LEVELS.find((level) => level.id === slot.tier)?.skills ?? [])
    .filter((skill) => skill.id !== slot.skillId && !skill.excludeFromRatingTest && skill.examTheme && available(skill.examTheme))
    .sort((a, b) => uses(a.id) - uses(b.id) || Math.random() - 0.5)
    .map((skill) => ({ skillId: skill.id, theme: skill.examTheme! }));
  const tries: [{ skillId: string; theme: PracticeThemeId }, RoundFormat][] = [
    [slot, wanted],
    ...others.map((other) => [other, wanted] as [typeof other, RoundFormat]),
    [slot, 'puzzle'],
    [slot, 'judge'],
    // The tablebase was unreachable for a judge round: a full play-out still works.
    [slot, 'play'],
  ];
  for (const [choice, format] of tries) {
    const row = await pickForSlot(choice, exclude, recent, format);
    if (!row) continue;
    const position: RoundEntry = { id: row.id, skillId: choice.skillId, format };
    if (format === 'judge') {
      const judged = await judgeRound(row, difficultyOf(slot.tier)).catch(() => null);
      if (!judged) continue;
      Object.assign(position, { move: judged.move, fen: judged.fen, setupUci: judged.setupUci });
    }
    return { position, row };
  }
  throw new NotEnoughPositionsError(`${slot.theme}: nothing to deal`);
}

/**
 * Start an Endgame Rating Test with its first position, at the tier nearest
 * `startRating` (the player's current estimate). Later positions are added
 * by gradePosition as each one is graded.
 */
export async function startRatingTest(owner: ExamOwner, startRating: number): Promise<{ exam: ExamRow; positions: ExamPositionView[] }> {
  const [available, avoid] = await Promise.all([stockedThemes(), avoidInRatingTest(owner)]);
  const tier = warmupTier(startRating, undefined, available);
  const slot = openingSlot(warmupSlot(tier, [], Math.random, undefined, available), undefined, available);
  const { position, row } = await dealRound(slot, 0, [], new Set(), avoid, available);
  const inserted = await db.from('level_exams').insert({
    user_id: owner.userId,
    guest_token_hash: owner.userId ? null : owner.guestHash,
    level: slot.tier,
    kind: 'rating',
    positions: [position],
  }).select('*').single<ExamRow>();
  if (inserted.error) throw new Error(inserted.error.message);
  const positions = await views(inserted.data.positions, new Map(row ? [[row.id, row]] : []));
  cacheExam(inserted.data, positions);
  return { exam: inserted.data, positions };
}

// A theme's approved positions change only when one is approved in admin,
// so a few minutes' cache spares a 500-row read on every session start.
const POOL_CACHE_MS = 5 * 60_000;
const poolCache = new Map<string, { at: number; rows: Promise<PracticePositionRow[]> }>();
function cachedApprovedPositions(theme: PracticeThemeId): Promise<PracticePositionRow[]> {
  const hit = poolCache.get(theme);
  if (hit && Date.now() - hit.at < POOL_CACHE_MS) return hit.rows;
  const rows = approvedPositions(theme, 500);
  poolCache.set(theme, { at: Date.now(), rows });
  rows.catch(() => poolCache.delete(theme));
  return rows;
}

/**
 * Copy one missed position from a completed rating test into a fresh,
 * one-position session. The original remains immutable and the correction
 * is excluded from journey evidence below, since the player may just have
 * seen the answer during the test review.
 */
export async function startRatingCorrection(source: ExamRow, index: number): Promise<{ exam: ExamRow; positions: ExamPositionView[] }> {
  const position = source.positions[index];
  const result = source.results[String(index)];
  if (source.kind !== 'rating' || !source.finished_at || !position || !result || result.passed) {
    throw new Error('invalid_correction');
  }
  const rows = await positionsByIds([position.id]);
  const row = rows.get(position.id);
  if (!row) throw new Error('position_unavailable');
  const inserted = await db.from('level_exams').insert({
    user_id: source.user_id,
    guest_token_hash: source.user_id ? null : source.guest_token_hash,
    level: tierOfSkill(position.skillId) ?? source.level,
    kind: 'correction',
    positions: [position],
  }).select('*').single<ExamRow>();
  if (inserted.error) throw new Error(inserted.error.message);
  const positions = await views([position], rows);
  cacheExam(inserted.data, positions);
  return { exam: inserted.data, positions };
}

/** The rating so far, from a rating test's graded positions. */
export function ratingOf(exam: Pick<ExamRow, 'positions' | 'results'>): number {
  const graded = exam.positions.flatMap((position, index) => {
    const result = exam.results[String(index)];
    return result ? [{ skillId: position.skillId, passed: result.passed, format: position.format, difficulty: position.difficulty }] : [];
  });
  return rateTest(graded, TEST_PRIOR).rating;
}

/**
 * The latest graded position of a rating test, which the staircase steps
 * from. Warm-up indices (see WARMUP_ITEMS) are ignored, so the staircase
 * never anchors on an easy warm-up answer: the item right after the warm-up
 * is dealt from the tier nearest the current fit instead.
 */
export function previousAnswer(exam: Pick<ExamRow, 'positions'>, results: Record<string, ExamPositionResult>): PreviousAnswer | null {
  for (let index = exam.positions.length - 1; index >= WARMUP_ITEMS; index--) {
    const result = results[String(index)];
    // A tactics round steps the staircase from the tier it was dealt in.
    const tier = exam.positions[index].tier ?? tierOfSkill(exam.positions[index].skillId);
    if (result && tier) return { tier, passed: result.passed };
  }
  return null;
}

/** The next position for an unfinished rating test, chosen from its results so far. */
async function nextRatingPosition(exam: ExamRow, results: Record<string, ExamPositionResult>, owner: ExamOwner): Promise<{ position: RoundEntry; row: PracticePositionRow | null }> {
  const usedSkills = exam.positions.map((position) => position.skillId);
  const [available, avoid] = await Promise.all([stockedThemes(), avoidInRatingTest(owner)]);
  // Still inside the warm-up: deal the next easy position from the same
  // tier item 1 opened at (exam.level), not from the adaptive staircase.
  const slot = exam.positions.length < WARMUP_ITEMS
    ? warmupSlot(exam.level, usedSkills, Math.random, undefined, available)
    : nextTestSlot(
        fitRating(exam.positions.flatMap((position, index) => {
          const difficulty = roundDifficulty(position);
          const result = results[String(index)];
          return difficulty !== null && result ? [{ difficulty, passed: result.passed, weight: roundWeight(position.format) }] : [];
        }), TEST_PRIOR).rating,
        usedSkills, Math.random, undefined, previousAnswer(exam, results), available,
      );
  return dealRound(slot, exam.positions.length, usedSkills, new Set(exam.positions.map((position) => position.id)), avoid, available);
}

async function views(picked: RoundEntry[], rows: Map<string, PracticePositionRow>): Promise<ExamPositionView[]> {
  const built = await Promise.all(picked.map(async (position, index): Promise<ExamPositionView | null> => {
    // A tactics round has no practice-position row: it is a stored puzzle, played as a one-move round.
    if (isTacticId(position.id)) {
      const tactic = tacticFor(position.id);
      if (!tactic) return null;
      return {
        index, id: position.id, fen: tactic.fen, sideToPlay: new Chess(tactic.fen).turn() === 'w' ? 'white' : 'black',
        goal: 'win', theme: TACTICS_SKILL, skillId: TACTICS_SKILL, format: 'puzzle', candidate: null, keepMoves: null, setup: tactic.setup,
      };
    }
    const row = rows.get(position.id);
    if (!row) return null;
    const format = position.format ?? 'play';
    const base = {
      index, id: row.id, sideToPlay: row.side_to_play,
      // The theme can tighten the stored result: mate themes are wins that must end in mate.
      goal: goalOf(row),
      theme: row.theme, skillId: position.skillId, format, candidate: null, keepMoves: null,
    };
    const puzzle = format === 'puzzle' ? puzzleFor(row.id) : null;
    if (puzzle) {
      return { ...base, fen: puzzle.fen, setup: puzzle.setup ?? await verifiedSetupMove(puzzle.fen, row.side_to_play, lookupPracticeTablebase) };
    }
    if (format === 'judge' && position.fen && position.move) {
      const game = new Chess(position.fen);
      const san = game.move({ from: position.move.slice(0, 2), to: position.move.slice(2, 4), promotion: position.move[4] }).san;
      return {
        ...base, fen: position.fen, candidate: { uci: position.move, san },
        setup: position.setupUci ? { fen: row.fen, uci: position.setupUci } : await verifiedSetupMove(position.fen, row.side_to_play, lookupPracticeTablebase),
      };
    }
    return {
      ...base, fen: row.fen,
      // A convert round is played to the finish; a hold for a few moves.
      keepMoves: format === 'hold' ? QUICK_PLAY_MOVES : null,
      setup: await verifiedSetupMove(row.fen, row.side_to_play, lookupPracticeTablebase),
    };
  }));
  return built.filter((view): view is ExamPositionView => view !== null);
}

/** The exam row, whoever owns it (callers check ownership with `owns`). */
export async function findExam(examId: string): Promise<ExamRow | null> {
  if (!/^[0-9a-f-]{36}$/.test(examId)) return null;
  const cached = examCache.get(examId);
  if (cached && Date.now() - cached.at < EXAM_CACHE_MS) return cached.exam;
  const result = await db.from('level_exams').select('*').eq('id', examId).maybeSingle<ExamRow>();
  if (result.error) throw new Error(result.error.message);
  if (result.data) cacheExam(result.data);
  return result.data;
}

export { owns as ownsExam };

export async function loadExam(examId: string, owner: ExamOwner): Promise<ExamRow | null> {
  const exam = await findExam(examId);
  return exam && owns(exam, owner) ? exam : null;
}

export async function examPositionViews(exam: ExamRow): Promise<ExamPositionView[]> {
  const cached = examCache.get(exam.id)?.views;
  // A rating test grows as it's played, so a shorter cached list is stale.
  if (cached && cached.length === exam.positions.length) return cached;
  const built = await views(exam.positions, await positionsByIds(exam.positions.filter((position) => !isTacticId(position.id)).map((position) => position.id)));
  cacheExam(exam, built);
  return built;
}

export function resultsArray(exam: ExamRow): (ExamPositionResult | null)[] {
  return exam.positions.map((_, index) => exam.results[String(index)] ?? null);
}

/** Positions a session has when complete: rating tests grow to RATING_TEST_SIZE. */
export const sessionSize = (exam: Pick<ExamRow, 'kind' | 'positions'>) => exam.kind === 'rating' ? RATING_TEST_SIZE : exam.positions.length;

/** Positions needed to pass: a Mastery Test run has its own (smaller) mark. */
export const sessionPassMark = (exam: Pick<ExamRow, 'kind' | 'positions'>) =>
  exam.kind === 'skill' ? masteryPassMark(sessionSize(exam)) : exam.kind === 'daily' ? 1 : EXAM_PASS_MARK;

/** The moves the server has accepted so far in one position. */
export const lineOf = (exam: Pick<ExamRow, 'lines'>, index: number): string[] => exam.lines?.[String(index)] ?? [];

// Concurrent turns on one exam (a double submit, or a script firing every
// candidate move at once) must not both be judged against the same stored
// line: the last write used to win, so a fail could be overwritten by a pass.
// Two guards make the first write win:
//  1. withExamLock runs a turn's read-judge-write for one exam at a time in
//     this process, so the second request sees the first one's line or result
//     (and gets out_of_sync / already_graded).
//  2. Every write is a compare-and-set on the state it was judged from: the
//     position's stored line, and (when grading) the whole results object.
//     If another instance or request changed it meanwhile, nothing is written.
const examLocks = new Map<string, Promise<unknown>>();

export async function withExamLock<T>(examId: string, work: () => Promise<T>): Promise<T> {
  const previous = examLocks.get(examId) ?? Promise.resolve();
  const run = previous.catch(() => undefined).then(work);
  const tail = run.catch(() => undefined);
  examLocks.set(examId, tail);
  try {
    return await run;
  } finally {
    if (examLocks.get(examId) === tail) examLocks.delete(examId);
  }
}

// Supabase filters for "line `index` is still exactly `stored`". A position
// with no moves yet has no key (or, in older rows, an empty array).
interface FilterBuilder<Q> { eq(column: string, value: unknown): Q; or(filters: string): Q; is(column: string, value: null): Q }
function lineUnchanged<Q extends FilterBuilder<Q>>(query: Q, index: number, stored: string[]): Q {
  const column = `lines->"${index}"`;
  return stored.length ? query.eq(column, JSON.stringify(stored)) : query.or(`${column}.is.null,${column}.eq.[]`);
}

/** Store the line for an ungraded position. Returns the updated exam, or null if it was finished or changed meanwhile. */
export async function saveLine(exam: ExamRow, index: number, line: string[]): Promise<ExamRow | null> {
  if (exam.finished_at || exam.results[String(index)]) return null;
  const query = db.from('level_exams').update({ lines: { ...exam.lines, [String(index)]: line } })
    .eq('id', exam.id).is('finished_at', null).is(`results->"${index}"`, null);
  const saved = await lineUnchanged(query, index, lineOf(exam, index)).select('*').maybeSingle<ExamRow>();
  if (saved.error) throw new Error(saved.error.message);
  if (!saved.data) {
    examCache.delete(exam.id);
    return null;
  }
  cacheExam(saved.data);
  return saved.data;
}

/**
 * Record one position's result, with the line that ended it (kept for the
 * review). Returns the updated exam, or null if already graded (or changed
 * by another request since `exam` was read: the first write wins).
 */
/**
 * Mastery only: keep the already graded prefix, and put the unplayed
 * positions into the adaptive order for the results so far. Same ids.
 */
export function reorderMasteryTail(
  positions: readonly RoundEntry[],
  results: Record<string, ExamPositionResult | undefined>,
): RoundEntry[] {
  let open = positions.length;
  const outcomes: { id: string; correct: boolean }[] = [];
  for (let i = 0; i < positions.length; i += 1) {
    const result = results[String(i)];
    if (result) outcomes.push({ id: positions[i].id, correct: result.passed });
    else if (i < open) open = i;
  }
  for (let i = open; i < positions.length; i += 1) {
    if (results[String(i)]) return [...positions];
  }
  const nextIds = orderAfterResults(
    positions.map((position) => ({ id: position.id, difficulty: masteryDifficulty(position.id) })),
    outcomes,
    false,
  );
  const tail = positions.slice(open);
  const byId = new Map(tail.map((position) => [position.id, position]));
  if (nextIds.length !== tail.length || nextIds.some((id) => !byId.has(id))) return [...positions];
  return [...positions.slice(0, open), ...nextIds.map((id) => byId.get(id)!)];
}

export async function gradePosition(exam: ExamRow, index: number, result: ExamPositionResult, line?: string[]): Promise<ExamRow | null> {
  if (exam.finished_at || exam.results[String(index)]) return null;
  const results = { ...exam.results, [String(index)]: result };
  const lines = line ? { lines: { ...exam.lines, [String(index)]: line } } : {};
  const score = scoreExam(exam.positions.map((_, i) => results[String(i)] ?? null), sessionSize(exam), sessionPassMark(exam));
  let update: Record<string, unknown>;
  let appendedRow: PracticePositionRow | null = null;
  let appended = false;
  if (exam.kind === 'rating') {
    const owner = { userId: exam.user_id, guestHash: exam.guest_token_hash };
    const graded = exam.positions.flatMap((position, i) => {
      const r = results[String(i)];
      return r ? [{ skillId: position.skillId, passed: r.passed }] : [];
    });
    if (score.complete || stopsEarly(graded)) {
      update = { ...lines, results, score: ratingOf({ ...exam, results }), passed: null, perfect: null, finished_at: new Date().toISOString() };
    } else {
      // Every position graded so far: deal the next one, chosen from these results.
      const allGraded = exam.positions.every((_, i) => results[String(i)]);
      if (allGraded) {
        const next = await nextRatingPosition(exam, results, owner);
        appendedRow = next.row;
        appended = true;
        update = { ...lines, results, positions: [...exam.positions, next.position] };
      } else {
        update = { ...lines, results };
      }
    }
  } else {
    const positions = exam.kind === 'skill' && !score.complete
      ? reorderMasteryTail(exam.positions, results)
      : exam.positions;
    const sameOrder = positions.length === exam.positions.length && positions.every((position, i) => position.id === exam.positions[i].id);
    update = score.complete
      ? { ...lines, results, score: score.score, passed: score.passed, perfect: score.perfect, finished_at: new Date().toISOString() }
      : { ...lines, results, ...(sameOrder ? {} : { positions }) };
  }
  // Unfinished exams only, so a finished result can never be rewritten.
  // Only if nothing was graded and this line didn't move since `exam` was read.
  const query = db.from('level_exams').update(update).eq('id', exam.id).is('finished_at', null)
    .eq('results', JSON.stringify(exam.results ?? {}));
  const saved = await lineUnchanged(query, index, lineOf(exam, index)).select('*').maybeSingle<ExamRow>();
  if (saved.error) throw new Error(saved.error.message);
  if (!saved.data) {
    examCache.delete(exam.id); // someone else changed it: re-read next time
    return null;
  }
  if (update.positions) examCache.delete(exam.id);
  if (appended) {
    const previous = examCache.get(exam.id)?.views ?? await examPositionViews(exam);
    const added = (await views([saved.data.positions.at(-1)!], new Map(appendedRow ? [[appendedRow.id, appendedRow]] : [])))
      .map((view) => ({ ...view, index: saved.data!.positions.length - 1 }));
    cacheExam(saved.data, [...previous, ...added]);
  } else {
    cacheExam(saved.data);
  }
  if (saved.data.finished_at && saved.data.user_id && saved.data.kind === 'exam') await recordProgress(saved.data.user_id, saved.data);
  return saved.data;
}

async function recordProgress(userId: string, exam: ExamRow): Promise<void> {
  const existing = await db.from('level_progress').select('*').eq('user_id', userId).eq('level', exam.level).maybeSingle();
  const row = existing.data;
  const passed = !!exam.passed;
  const upsert = await db.from('level_progress').upsert({
    user_id: userId,
    level: exam.level,
    exam_best: Math.max(row?.exam_best ?? 0, exam.score ?? 0),
    exam_passed: (row?.exam_passed ?? false) || passed,
    perfect: (row?.perfect ?? false) || !!exam.perfect,
    attempts: (row?.attempts ?? 0) + 1,
    first_passed_at: row?.first_passed_at ?? (passed ? exam.finished_at : null),
    updated_at: new Date().toISOString(),
  }, { onConflict: 'user_id,level' });
  if (upsert.error) console.error('[levels] progress save failed:', upsert.error.message);
}

export interface LevelProgressView { level: LevelId; best: number; passed: boolean; perfect: boolean; attempts: number; firstPassedAt: string | null }

export async function progressFor(owner: ExamOwner): Promise<LevelProgressView[]> {
  if (owner.userId) {
    const result = await db.from('level_progress').select('level, exam_best, exam_passed, perfect, attempts, first_passed_at').eq('user_id', owner.userId);
    return (result.data ?? []).map((row) => ({
      level: row.level, best: row.exam_best, passed: row.exam_passed, perfect: row.perfect, attempts: row.attempts,
      firstPassedAt: row.first_passed_at ?? null,
    }));
  }
  if (!owner.guestHash) return [];
  // Guests: derive progress from their finished exams.
  const result = await db.from('level_exams').select('level, score, passed, perfect, finished_at')
    .eq('guest_token_hash', owner.guestHash).eq('kind', 'exam').not('finished_at', 'is', null);
  const byLevel = new Map<LevelId, LevelProgressView>();
  for (const row of result.data ?? []) {
    const entry = byLevel.get(row.level) ?? { level: row.level, best: 0, passed: false, perfect: false, attempts: 0, firstPassedAt: null };
    if (row.passed && (!entry.firstPassedAt || row.finished_at < entry.firstPassedAt)) entry.firstPassedAt = row.finished_at;
    entry.best = Math.max(entry.best, row.score ?? 0);
    entry.passed ||= !!row.passed;
    entry.perfect ||= !!row.perfect;
    entry.attempts += 1;
    byLevel.set(row.level, entry);
  }
  return [...byLevel.values()];
}

/** Move a guest's exams onto their new account and credit finished ones. */
export async function claimGuestExams(userId: string, hash: string): Promise<number> {
  const claimed = await db.from('level_exams').update({ user_id: userId, guest_token_hash: null })
    .eq('guest_token_hash', hash).is('user_id', null).select('*').returns<ExamRow[]>();
  if (claimed.error) throw new Error(claimed.error.message);
  for (const exam of claimed.data ?? []) {
    cacheExam(exam);
    if (exam.finished_at && exam.kind === 'exam') await recordProgress(userId, exam);
  }
  return claimed.data?.length ?? 0;
}

/** How many recent exams feed skill mastery. */
// Enough sessions for the Elo history chart; the estimate itself only uses the latest 60 positions.
const EVIDENCE_EXAMS = 200;

/**
 * Every graded exam position as skill evidence for the Endgame Journey,
 * plus each finished rating test's result (the estimate is anchored on the
 * latest one). Only server-graded results count; unfinished exams still
 * contribute the positions already graded.
 */
export async function journeyEvidenceFor(owner: ExamOwner): Promise<{ evidence: SkillEvidence[]; tests: RatingTestResult[] }> {
  if (!owner.userId && !owner.guestHash) return { evidence: [], tests: [] };
  let query = db.from('level_exams').select('kind, positions, results, score, started_at, finished_at')
    .order('started_at', { ascending: false }).limit(EVIDENCE_EXAMS);
  query = owner.userId ? query.eq('user_id', owner.userId) : query.eq('guest_token_hash', owner.guestHash!);
  const result = await query;
  if (result.error) throw new Error(result.error.message);
  const rows = (result.data ?? []) as Pick<ExamRow, 'kind' | 'positions' | 'results' | 'score' | 'started_at' | 'finished_at'>[];
  return { evidence: examEvidence(rows), tests: ratingTests(rows) };
}

/** The player's one level, with the history behind it: every finished rating test counts, whatever it drew from. */
export async function playerRatingFor(owner: ExamOwner): Promise<PlayerRating> {
  if (!owner.userId && !owner.guestHash) return playerRating([]);
  let query = db.from('level_exams').select('kind, score, finished_at').eq('kind', 'rating').not('finished_at', 'is', null)
    .order('finished_at', { ascending: false }).limit(EVIDENCE_EXAMS);
  query = owner.userId ? query.eq('user_id', owner.userId) : query.eq('guest_token_hash', owner.guestHash!);
  const result = await query;
  if (result.error) throw new Error(result.error.message);
  return playerRating((result.data ?? []) as unknown as RatingRow[]);
}

export async function skillEvidenceFor(owner: ExamOwner): Promise<SkillEvidence[]> {
  return (await journeyEvidenceFor(owner)).evidence;
}

export function ratingTests(rows: Pick<ExamRow, 'kind' | 'score' | 'finished_at'>[]): RatingTestResult[] {
  return rows.flatMap((row) => row.kind === 'rating' && row.finished_at && row.score != null
    ? [{ at: row.finished_at, rating: row.score }]
    : []);
}

export function examEvidence(rows: Pick<ExamRow, 'kind' | 'positions' | 'results' | 'started_at' | 'finished_at'>[]): SkillEvidence[] {
  return rows.flatMap((row) => row.kind === 'correction' || row.kind === 'daily' ? [] : row.positions.flatMap((position, index) => {
    const graded = row.results[String(index)];
    return graded ? [{
      skillId: position.skillId,
      positionId: position.id,
      passed: graded.passed,
      at: row.finished_at ?? row.started_at,
      source: row.kind === 'exam' ? 'exam' as const : row.kind === 'rating' ? 'rating' as const : 'practice' as const,
    }] : [];
  }));
}

async function sessionsStartedSince(owner: ExamOwner, kind: SessionKind, since: string): Promise<number> {
  if (!owner.userId && !owner.guestHash) return 0;
  let query = db.from('level_exams').select('id', { count: 'exact', head: true }).eq('kind', kind).gte('started_at', since);
  query = owner.userId ? query.eq('user_id', owner.userId) : query.eq('guest_token_hash', owner.guestHash!);
  const result = await query;
  if (result.error) throw new Error(result.error.message);
  return result.count ?? 0;
}

/** Rating tests this owner finished since the start of the UTC day (quitting one doesn't count). */
export async function ratingTestsFinishedToday(owner: ExamOwner): Promise<number> {
  if (!owner.userId && !owner.guestHash) return 0;
  const today = new Date().toISOString().slice(0, 10);
  let query = db.from('level_exams').select('id', { count: 'exact', head: true }).eq('kind', 'rating').gte('finished_at', `${today}T00:00:00Z`);
  query = owner.userId ? query.eq('user_id', owner.userId) : query.eq('guest_token_hash', owner.guestHash!);
  const result = await query;
  if (result.error) throw new Error(result.error.message);
  return result.count ?? 0;
}

/** Every rating test this owner has finished. Used for one-time introductory allowances. */
export async function ratingTestsFinishedTotal(owner: ExamOwner): Promise<number> {
  if (!owner.userId && !owner.guestHash) return 0;
  let query = db.from('level_exams').select('id', { count: 'exact', head: true }).eq('kind', 'rating').not('finished_at', 'is', null);
  query = owner.userId ? query.eq('user_id', owner.userId) : query.eq('guest_token_hash', owner.guestHash!);
  const result = await query;
  if (result.error) throw new Error(result.error.message);
  return result.count ?? 0;
}

/**
 * Sessions of one kind this owner started since the start of the UTC day,
 * leaving out any whose skill `exempt` matches (free courses' Mastery Tests,
 * which don't use up the daily allowance).
 */
export async function sessionsStartedTodayExcept(owner: ExamOwner, kind: SessionKind, exempt: (skillId: string) => boolean): Promise<number> {
  if (!owner.userId && !owner.guestHash) return 0;
  const today = new Date().toISOString().slice(0, 10);
  let query = db.from('level_exams').select('positions').eq('kind', kind).gte('started_at', `${today}T00:00:00Z`);
  query = owner.userId ? query.eq('user_id', owner.userId) : query.eq('guest_token_hash', owner.guestHash!);
  const result = await query;
  if (result.error) throw new Error(result.error.message);
  return (result.data ?? []).filter((row) => {
    const skillId = (row.positions as { skillId?: string }[] | null)?.[0]?.skillId;
    return !(skillId && exempt(skillId));
  }).length;
}

/** Sessions of one kind this owner started since the start of the UTC day. */
export async function sessionsStartedToday(owner: ExamOwner, kind: SessionKind): Promise<number> {
  const today = new Date().toISOString().slice(0, 10);
  return sessionsStartedSince(owner, kind, `${today}T00:00:00Z`);
}
