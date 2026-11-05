// Personal best per training mode, read from the stat blobs each mode keeps
// in localStorage (synced across devices by progressSync). Used for the
// "best" pill on mode cards.

const STAT_UNIT: Record<string, string> = {
  countdown: 'solved',
  'safe-or-blunder': 'pts',
  'mate-rush': 'pts',
  'convert-it': 'pts',
  'hold-the-draw': 'pts',
};

function readJson(key: string): any {
  try {
    return JSON.parse(localStorage.getItem(key) || 'null');
  } catch {
    return null;
  }
}

/** "12 solved" / "940 pts", or null if the mode hasn't been played here. */
export function modeBest(gameKey: string): string | null {
  if (typeof localStorage === 'undefined') return null;
  try {
    let n = 0;
    if (gameKey === 'countdown') {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.startsWith('countdown-best-')) {
          const v = parseInt(localStorage.getItem(k) ?? '');
          if (!Number.isNaN(v) && v > n) n = v;
        }
      }
    } else if (gameKey === 'safe-or-blunder') {
      n = parseInt(localStorage.getItem('sob-best-run-five') ?? '') || 0;
      // Only full runs set a best; someone who has only done the check-up
      // has still played, so show their solve rate instead of nothing.
      const s = readJson('sob-stats');
      if (!n && s?.totalPlayed > 0) return `${Math.round((100 * (s.totalCorrect || 0)) / s.totalPlayed)}% solved`;
    } else if (gameKey === 'mate-rush' || gameKey === 'convert-it' || gameKey === 'hold-the-draw') {
      n = readJson(`${gameKey}-stats`)?.bestScore || 0;
    }
    return n > 0 ? `${n} ${STAT_UNIT[gameKey] ?? 'pts'}` : null;
  } catch {
    return null;
  }
}
