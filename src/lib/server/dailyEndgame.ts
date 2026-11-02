import { createClient } from '@supabase/supabase-js';
import { PUBLIC_SUPABASE_URL } from '$env/static/public';
import { SUPABASE_SERVICE_ROLE_KEY } from '$env/static/private';
import { LEVELS } from '$lib/levels';
import {
  beatPercent, dailyNumber, longestStreakFromDays, msUntilNextDay, shareText, streakFromDays, type DailyOutcome,
} from '$lib/dailyEndgame';
import type { SessionPosition } from '$lib/components/session/types';
import { examPositionViews, lineOf, type ExamOwner, type ExamRow } from './levelExams';
import { positionsByIds } from './practicePositions';
import { convertPositions } from './ratingRounds';
import { SITE_URL } from '$lib/siteUrl';

// The Daily Endgame, server side: which position a day deals, one attempt per
// player per day (a level_exams row of kind 'daily'), and how everyone did.

const db = createClient(PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

/** Fewer moves than this is over before it's a game. */
const MIN_BEST_MOVES = 4;
/** The level column's value for a daily (it has no tier of its own). */
const DAILY_LEVEL = 1400;
const DAY_MS = 86_400_000;

/** A stable, scattered order of the day's candidate positions (a fixed shuffle, not the file's order). */
function scatter(id: string): number {
  let h = 2166136261;
  for (const ch of `cc-daily-1:${id}`) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0;
  return h;
}

/** The position for a UTC day and the learner moves best play needs to win it. */
export function dailyPick(day: string): { id: string; best: number } {
  const pool = convertPositions()
    .filter((entry) => entry.moves >= MIN_BEST_MOVES)
    .sort((a, b) => scatter(a.id) - scatter(b.id) || a.id.localeCompare(b.id));
  const entry = pool[(((dailyNumber(day) - 1) % pool.length) + pool.length) % pool.length];
  return { id: entry.id, best: entry.moves };
}

const dayRange = (day: string) => ({ from: `${day}T00:00:00Z`, to: new Date(Date.parse(day) + DAY_MS).toISOString() });

function ownerFilter<T extends { eq: (column: string, value: string) => T }>(query: T, owner: ExamOwner): T {
  return owner.userId ? query.eq('user_id', owner.userId) : query.eq('guest_token_hash', owner.guestHash!);
}

/** The player's attempt for a day, if they've started one. */
export async function findDailyExam(owner: ExamOwner, day: string): Promise<ExamRow | null> {
  if (!owner.userId && !owner.guestHash) return null;
  const { from, to } = dayRange(day);
  const result = await ownerFilter(
    db.from('level_exams').select('*').eq('kind', 'daily').gte('started_at', from).lt('started_at', to),
    owner,
  ).order('started_at', { ascending: true }).limit(1).maybeSingle<ExamRow>();
  if (result.error) throw new Error(result.error.message);
  return result.data;
}

const starting = new Map<string, Promise<ExamRow>>();

/** The day's attempt, creating it on the first call: a second tap or tab gets the same one back. */
export function startDailyExam(owner: ExamOwner, day: string): Promise<ExamRow> {
  const key = `${owner.userId ?? owner.guestHash}:${day}`;
  const running = starting.get(key);
  if (running) return running;
  const promise = (async () => {
    const existing = await findDailyExam(owner, day);
    if (existing) return existing;
    const pick = dailyPick(day);
    const row = (await positionsByIds([pick.id])).get(pick.id);
    if (!row) throw new Error(`daily position ${pick.id} is missing`);
    const skillId = LEVELS.flatMap((level) => level.skills).find((skill) => skill.examTheme === row.theme)?.id ?? row.theme;
    const inserted = await db.from('level_exams').insert({
      user_id: owner.userId,
      guest_token_hash: owner.userId ? null : owner.guestHash,
      level: DAILY_LEVEL,
      kind: 'daily',
      positions: [{ id: pick.id, skillId, format: 'convert' }],
    }).select('*').single<ExamRow>();
    if (inserted.error) throw new Error(inserted.error.message);
    return inserted.data;
  })().finally(() => starting.delete(key));
  starting.set(key, promise);
  return promise;
}

/** The exam's one position as the board plays it, with the moves already made if it's being resumed. */
export async function dailyPositions(exam: ExamRow): Promise<SessionPosition[]> {
  const views = await examPositionViews(exam);
  return views.map((view) => ({ ...view, line: lineOf(exam, view.index) }));
}

const outcomeOf = (exam: Pick<ExamRow, 'results' | 'positions'>): Pick<DailyOutcome, 'won' | 'moves'> | null => {
  const result = exam.results?.['0'];
  return result ? { won: !!result.passed, moves: result.userMoves } : null;
};

type CrowdEntry = Pick<DailyOutcome, 'won' | 'moves'> & { id: string };
const crowd = new Map<string, { at: number; outcomes: CrowdEntry[] }>();
const CROWD_TTL_MS = 30_000;
const CROWD_MAX_ROWS = 5000;

/** Forget the cached crowds (tests; a result screen otherwise lags by CROWD_TTL_MS). */
export const clearDailyCaches = () => crowd.clear();

/** Everyone's finished result for a day (cached briefly: it's read on every result screen). */
async function crowdFor(day: string): Promise<CrowdEntry[]> {
  const cached = crowd.get(day);
  if (cached && Date.now() - cached.at < CROWD_TTL_MS) return cached.outcomes;
  const { from, to } = dayRange(day);
  const result = await db.from('level_exams').select('id, results, positions').eq('kind', 'daily')
    .not('finished_at', 'is', null).gte('started_at', from).lt('started_at', to).limit(CROWD_MAX_ROWS);
  if (result.error) throw new Error(result.error.message);
  const outcomes = (result.data ?? []).flatMap((row) => { const outcome = outcomeOf(row as ExamRow); return outcome ? [{ ...outcome, id: row.id as string }] : []; });
  crowd.set(day, { at: Date.now(), outcomes });
  if (crowd.size > 8) crowd.delete(crowd.keys().next().value!);
  return outcomes;
}

/** The days an account finished a daily, for its streak. */
async function playedDays(userId: string): Promise<string[]> {
  const since = new Date(Date.now() - 400 * DAY_MS).toISOString();
  const result = await db.from('level_exams').select('started_at').eq('kind', 'daily').eq('user_id', userId)
    .not('finished_at', 'is', null).gte('started_at', since).limit(500);
  if (result.error) throw new Error(result.error.message);
  return (result.data ?? []).map((row) => (row.started_at as string).slice(0, 10));
}

export interface DailyStreakStats {
  current: number;
  longest: number;
  activeToday: boolean;
  recentDays: string[];
}

/** Profile streak: only completed Daily Endgames count. */
export async function dailyStreakStats(userId: string, today: string): Promise<DailyStreakStats> {
  const days = await playedDays(userId);
  const unique = [...new Set(days)];
  const recentFloor = new Date(Date.parse(today) - 13 * DAY_MS).toISOString().slice(0, 10);
  return {
    current: streakFromDays(unique, today),
    longest: longestStreakFromDays(unique),
    activeToday: unique.includes(today),
    recentDays: unique.filter((day) => day >= recentFloor && day <= today).sort().reverse(),
  };
}

export interface DailyResult {
  outcome: DailyOutcome;
  /** Share of the day's players this beat, once enough have played. */
  beat: number | null;
  players: number;
  /** Consecutive days played; null for a guest, who has no account to keep it on. */
  streak: number | null;
  share: string;
}

export interface DailyState {
  day: string;
  number: number;
  status: 'ready' | 'playing' | 'done';
  msToNext: number;
  sessionId?: string;
  positions?: SessionPosition[];
  result?: DailyResult;
}

/** What the page needs: the day, whether this player has played it, and the result if so. */
export async function dailyState(owner: ExamOwner, day: string): Promise<DailyState> {
  const base = { day, number: dailyNumber(day), msToNext: msUntilNextDay() };
  const exam = await findDailyExam(owner, day);
  if (!exam) return { ...base, status: 'ready' };
  if (!exam.finished_at) return { ...base, status: 'playing', sessionId: exam.id, positions: await dailyPositions(exam) };

  const mine = outcomeOf(exam);
  if (!mine) return { ...base, status: 'ready' };
  const best = convertPositions().find((entry) => entry.id === exam.positions[0]?.id)?.moves ?? dailyPick(day).best;
  const outcome: DailyOutcome = { ...mine, best };
  const [others, days] = await Promise.all([
    crowdFor(day).catch(() => []),
    owner.userId ? playedDays(owner.userId).catch(() => null) : Promise.resolve(null),
  ]);
  // The player's own attempt may or may not be in the cached crowd yet: compare with everyone else.
  const withoutMe = others.filter((other) => other.id !== exam.id);
  const beat = beatPercent(withoutMe, mine);
  const streak = days ? streakFromDays(days, day) : null;
  const result: DailyResult = {
    outcome, beat, players: withoutMe.length + 1, streak,
    share: shareText({ number: base.number, outcome, beat, streak: streak ?? 0, url: `${SITE_URL.replace(/^https?:\/\//, '')}/daily` }),
  };
  return { ...base, status: 'done', result };
}
