// The daily plan: a short set of positions from the player's own games, the same habit every day. Each position is
// on a review schedule: missed, it comes back the next day; found first try, it comes back later and later (3 days,
// a week, then weeks apart) until it sticks. Finishing a day keeps a streak going. Kept in this browser.
export const DAILY_KEY = 'cc-daily-plan-v1';
/** Positions in a full day's plan. */
export const DAILY_SIZE = 8;
/** Days until a position comes back, by its box: 0 is just missed, each first-try find moves it up one. */
export const INTERVALS = [1, 3, 7, 16, 35, 90] as const;
const MAX_KEPT = 600;

export interface Box {
  b: number;
  /** The local day it is next due, YYYY-MM-DD. */
  due: string;
}

export interface DailyState {
  boxes: Record<string, Box>;
  /** The last local day a plan was finished, and the days in a row up to it. */
  lastDay: string | null;
  streak: number;
}

export const emptyDaily = (): DailyState => ({ boxes: {}, lastDay: null, streak: 0 });

/** A local calendar day as YYYY-MM-DD. */
export const dayKey = (d: Date = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

const addDays = (day: string, n: number) => { const [y, m, d] = day.split('-').map(Number); return dayKey(new Date(y, m - 1, d + n)); };
const dayBefore = (day: string) => addDays(day, -1);

/** A saved plan, including one from before the schedule: found positions then come back in a few days, missed ones today. */
export function readDaily(p: unknown, today: string = dayKey()): DailyState {
  if (!p || typeof p !== 'object') return emptyDaily();
  const v = p as Partial<DailyState> & { solved?: unknown; missed?: unknown };
  const boxes: Record<string, Box> = v.boxes && typeof v.boxes === 'object' ? { ...v.boxes } : {};
  if (!v.boxes) {
    if (Array.isArray(v.solved)) for (const id of v.solved) boxes[String(id)] = { b: 1, due: addDays(today, INTERVALS[1]) };
    if (Array.isArray(v.missed)) for (const id of v.missed) boxes[String(id)] = { b: 0, due: today };
  }
  return { boxes, lastDay: typeof v.lastDay === 'string' ? v.lastDay : null, streak: Number(v.streak) || 0 };
}

export function loadDaily(): DailyState {
  try { return readDaily(JSON.parse(localStorage.getItem(DAILY_KEY) ?? 'null')); } catch { return emptyDaily(); }
}

export function saveDaily(state: DailyState): void {
  try { localStorage.setItem(DAILY_KEY, JSON.stringify(state)); } catch { /* storage unavailable */ }
}

/** The streak as it stands today: it lapses if yesterday was missed. */
export function liveStreak(state: DailyState, today: string = dayKey()): number {
  return state.lastDay === today || state.lastDay === dayBefore(today) ? state.streak : 0;
}

export const doneToday = (state: DailyState, today: string = dayKey()) => state.lastDay === today;

/** The Monday of the week a day falls in, YYYY-MM-DD: the plan is framed by the week. */
export function weekStart(day: string = dayKey()): string {
  const [y, m, d] = day.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  return addDays(day, -((date.getDay() + 6) % 7));
}

/** A plan was finished at some point this week (from Monday). */
export const doneThisWeek = (state: DailyState, today: string = dayKey()) => !!state.lastDay && state.lastDay >= weekStart(today);

/**
 * Today's positions out of `pool` (already ordered most costly first): the ones due back, least learned first, then
 * new ones. When nothing is due and nothing is new, the ones due soonest, so there is always something to play.
 */
export function pickDaily<T extends { id: string }>(pool: T[], state: DailyState, n: number = DAILY_SIZE, today: string = dayKey()): T[] {
  const box = (p: T) => state.boxes[p.id];
  const due = pool.filter((p) => box(p) && box(p).due <= today).sort((a, b) => box(a).b - box(b).b || box(a).due.localeCompare(box(b).due));
  const fresh = pool.filter((p) => !box(p));
  const picked = [...due, ...fresh];
  return (picked.length ? picked : [...pool].sort((a, b) => box(a).due.localeCompare(box(b).due))).slice(0, n);
}

/** When a position comes back after this answer: found first try, a box up; missed, back to the start. */
export function nextBox(prev: Box | undefined, first: boolean, today: string = dayKey()): Box {
  const b = first ? Math.min((prev?.b ?? 0) + 1, INTERVALS.length - 1) : 0;
  return { b, due: addDays(today, INTERVALS[b]) };
}

/** Record a finished plan: each position's next day, and the streak. */
export function finishDay(state: DailyState, results: Record<string, boolean>, today: string = dayKey()): DailyState {
  const boxes = { ...state.boxes };
  for (const [id, first] of Object.entries(results)) boxes[id] = nextBox(boxes[id], first, today);
  // Past the cap, the best-learned positions are let go first.
  const ids = Object.keys(boxes);
  if (ids.length > MAX_KEPT) ids.sort((a, b) => boxes[b].b - boxes[a].b || boxes[b].due.localeCompare(boxes[a].due)).slice(0, ids.length - MAX_KEPT).forEach((id) => delete boxes[id]);
  const streak = state.lastDay === today ? state.streak : state.lastDay === dayBefore(today) ? state.streak + 1 : 1;
  return { boxes, lastDay: today, streak };
}

/** How many days until a position comes back, in words. */
export function backIn(box: Box, today: string = dayKey()): string {
  const [y1, m1, d1] = today.split('-').map(Number), [y2, m2, d2] = box.due.split('-').map(Number);
  const days = Math.round((new Date(y2, m2 - 1, d2).getTime() - new Date(y1, m1 - 1, d1).getTime()) / 86_400_000);
  return days <= 1 ? 'tomorrow' : days < 14 ? `in ${days} days` : days < 60 ? `in ${Math.round(days / 7)} weeks` : `in ${Math.round(days / 30)} months`;
}
