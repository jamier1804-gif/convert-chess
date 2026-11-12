// A free account's daily positions from its own games: FREE_GAME_POSITIONS_PER_DAY a day across every trainer (the
// weekly plan, the replays, Win it again). A position counts once a day however often it is replayed. Kept in this
// browser, like the trainers themselves (the positions come from games graded on this device). Premium is unlimited.
import { FREE_GAME_POSITIONS_PER_DAY } from '$lib/limits';
import { dayKey } from './daily';

export const POSITIONS_KEY = 'cc-game-positions-v1';

export interface PositionDay {
  day: string;
  ids: string[];
}

export function readPositions(raw: unknown, today: string = dayKey()): PositionDay {
  const v = raw as Partial<PositionDay> | null;
  return v && v.day === today && Array.isArray(v.ids) ? { day: today, ids: v.ids.map(String) } : { day: today, ids: [] };
}

function load(today: string): PositionDay {
  try { return readPositions(JSON.parse(localStorage.getItem(POSITIONS_KEY) ?? 'null'), today); } catch { return { day: today, ids: [] }; }
}

/** Positions left today. */
export function positionsLeft(today: string = dayKey()): number {
  return Math.max(0, FREE_GAME_POSITIONS_PER_DAY - load(today).ids.length);
}

/** Whether a position can be played today (already used today, or one is left), without using one. */
export function canPlayPosition(id: string, today: string = dayKey()): boolean {
  return takePosition(load(today), id) !== null;
}

/** Use a position: true if it was already used today or one is left (and spends it), false once the day's are gone. */
export function spendPosition(id: string, today: string = dayKey()): boolean {
  const state = load(today);
  const next = takePosition(state, id);
  if (!next) return false;
  try { localStorage.setItem(POSITIONS_KEY, JSON.stringify(next)); } catch { /* storage unavailable: let it through */ }
  return true;
}

/** The day after using `id`, or null when the day's positions are gone. */
export function takePosition(state: PositionDay, id: string): PositionDay | null {
  if (state.ids.includes(id)) return state;
  if (state.ids.length >= FREE_GAME_POSITIONS_PER_DAY) return null;
  return { day: state.day, ids: [...state.ids, id] };
}
