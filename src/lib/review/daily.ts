// The daily plan: a short set of positions from the player's own games, the same habit every day. Missed positions come
// back until they are found, found ones are not repeated, and finishing a day keeps a streak going. Kept in this browser.
export const DAILY_KEY = 'cc-daily-plan-v1';
/** Positions in a full day's plan. */
export const DAILY_SIZE = 8;

export interface DailyState {
  /** Positions found first try, and positions missed and still to come back. */
  solved: string[];
  missed: string[];
  /** The last local day a plan was finished, and the days in a row up to it. */
  lastDay: string | null;
  streak: number;
}

export const emptyDaily = (): DailyState => ({ solved: [], missed: [], lastDay: null, streak: 0 });

/** A local calendar day as YYYY-MM-DD. */
export const dayKey = (d: Date = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

const dayBefore = (day: string) => { const [y, m, d] = day.split('-').map(Number); return dayKey(new Date(y, m - 1, d - 1)); };

export function loadDaily(): DailyState {
  try {
    const p = JSON.parse(localStorage.getItem(DAILY_KEY) ?? 'null');
    if (p && Array.isArray(p.solved) && Array.isArray(p.missed)) return { ...emptyDaily(), ...p };
  } catch { /* none yet */ }
  return emptyDaily();
}

export function saveDaily(state: DailyState): void {
  try { localStorage.setItem(DAILY_KEY, JSON.stringify(state)); } catch { /* storage unavailable */ }
}

/** The streak as it stands today: it lapses if yesterday was missed. */
export function liveStreak(state: DailyState, today: string = dayKey()): number {
  return state.lastDay === today || state.lastDay === dayBefore(today) ? state.streak : 0;
}

export const doneToday = (state: DailyState, today: string = dayKey()) => state.lastDay === today;

/**
 * Today's positions out of `pool` (already ordered most costly first): missed ones first, then ones not yet found, then,
 * once everything has been found, the whole pool again.
 */
export function pickDaily<T extends { id: string }>(pool: T[], state: DailyState, n: number = DAILY_SIZE): T[] {
  const solved = new Set(state.solved);
  const missed = new Set(state.missed);
  const back = pool.filter((p) => missed.has(p.id));
  const fresh = pool.filter((p) => !missed.has(p.id) && !solved.has(p.id));
  const picked = [...back, ...fresh];
  return (picked.length ? picked : pool).slice(0, n);
}

/** Record a finished plan: which positions were found first try, and the day. */
export function finishDay(state: DailyState, results: Record<string, boolean>, today: string = dayKey()): DailyState {
  const solved = new Set(state.solved);
  const missed = new Set(state.missed);
  for (const [id, first] of Object.entries(results)) {
    if (first) { solved.add(id); missed.delete(id); } else { missed.add(id); solved.delete(id); }
  }
  const streak = state.lastDay === today ? state.streak : state.lastDay === dayBefore(today) ? state.streak + 1 : 1;
  return { solved: [...solved].slice(-400), missed: [...missed].slice(-100), lastDay: today, streak };
}
