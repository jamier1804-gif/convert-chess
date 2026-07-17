// Local daily-puzzle stats for the homepage card. Tracks how many daily puzzles
// the user has completed and how many they got on the FIRST try (no wrong move,
// no hint). Stored per device in localStorage, deduped by puzzle date so the same
// day can't be counted twice. Mirrors how the Safe-or-Blunder / Threat-Detection
// minigame stats are kept.

const KEY = 'daily-puzzle-stats';

interface StoredStats {
  completedDates: string[];
  firstTryDates: string[];
}

function read(): StoredStats {
  if (typeof localStorage === 'undefined') return { completedDates: [], firstTryDates: [] };
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const p = JSON.parse(raw) as Partial<StoredStats>;
      return {
        completedDates: Array.isArray(p.completedDates) ? p.completedDates : [],
        firstTryDates: Array.isArray(p.firstTryDates) ? p.firstTryDates : [],
      };
    }
  } catch { /* corrupt → reset */ }
  return { completedDates: [], firstTryDates: [] };
}

/** Record a solved daily puzzle. `firstTry` = no wrong move AND no hint used. */
export function recordDailyPuzzleSolve(date: string, firstTry: boolean): void {
  if (typeof localStorage === 'undefined') return;
  const s = read();
  if (!s.completedDates.includes(date)) s.completedDates.push(date);
  if (firstTry && !s.firstTryDates.includes(date)) s.firstTryDates.push(date);
  try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* quota — ignore */ }
}

export function getDailyPuzzleStats(): { completed: number; firstTry: number } {
  const s = read();
  return { completed: s.completedDates.length, firstTry: s.firstTryDates.length };
}
