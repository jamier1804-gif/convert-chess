// Persistent SRS blunder bank — positions accumulate across all analysis sessions.
// Each entry carries SM-2-style scheduling so due positions resurface daily.

const BANK_KEY    = 'cc-blunder-bank';
const STREAK_KEY  = 'cc-bank-streak';

// Mirrors the Blunder shape from the my-blunders page + SRS metadata.
// Kept self-contained so home page can import without pulling in page types.
export interface BankEntry {
  fen: string;
  fenAfter: string;
  bestMoveUci: string;
  moveNumber: number;
  playerColor: 'white' | 'black';
  moverEvalBeforeCp: number;
  moverEvalDropCp: number;
  winDropPct: number;
  tag: string | null;
  refutation: string | null;
  isConversionFailure: boolean;
  data: {
    position_eval_before: string;
    played_move: string;
    played_move_captured_piece: string | null;
    position_eval_after: string;
    best_move_pv: Array<{ move: string; eval: string; material_delta: string; in_check: boolean; captured_piece: string | null }>;
    best_move_alternatives?: Array<{ eval: string; pv: Array<{ move: string; eval: string; material_delta: string; in_check: boolean; captured_piece: string | null }> }>;
    played_move_continuation: Array<{ move: string; eval: string; material_delta: string; in_check: boolean; captured_piece: string | null }>;
    opponent_response_alternatives?: Array<{ white_pov_score_cp: number; eval: string; pv: Array<{ move: string; eval: string; material_delta: string; in_check: boolean; captured_piece: string | null }> }>;
    null_move_threat?: { opponent_best_move: string; eval_if_passed: string; captures: string[] } | null;
    king_position: string;
    kingside_pawns_before: string[];
    kingside_pawns_after: string[];
  };
  // SRS fields
  addedAt: number;    // ms timestamp when first added
  nextDue: number;    // ms timestamp when next review is due (0 = due now)
  interval: number;  // current interval in days
  ease: number;      // ease factor 1.3 – 3.0 (SM-2 style)
  timesCorrect: number;
  timesWrong: number;
}

export function loadBank(): BankEntry[] {
  try {
    const raw = localStorage.getItem(BANK_KEY);
    return raw ? (JSON.parse(raw) as BankEntry[]) : [];
  } catch { return []; }
}

export function saveBank(entries: BankEntry[]): void {
  try { localStorage.setItem(BANK_KEY, JSON.stringify(entries)); } catch {}
}

// Add new blunders to the bank. Existing entries (matched by fen) keep their
// SRS data so prior learning isn't lost when the same position recurs.
export function mergeIntoBank(bank: BankEntry[], blunders: BankEntry[]): BankEntry[] {
  const map = new Map(bank.map(e => [e.fen, e]));
  for (const b of blunders) {
    if (!map.has(b.fen)) {
      map.set(b.fen, {
        ...b,
        addedAt: Date.now(),
        nextDue: 0,        // due immediately — train it today
        interval: 1,
        ease: 2.5,
        timesCorrect: 0,
        timesWrong: 0,
      });
    }
  }
  return Array.from(map.values());
}

export function getDueEntries(bank: BankEntry[]): BankEntry[] {
  const now = Date.now();
  return bank
    .filter(e => e.nextDue <= now)
    .sort((a, b) => a.nextDue - b.nextDue);
}

// When is the next non-due entry due? Returns null if all entries are due.
export function getNextDueMs(bank: BankEntry[]): number | null {
  const now = Date.now();
  const upcoming = bank
    .filter(e => e.nextDue > now)
    .sort((a, b) => a.nextDue - b.nextDue);
  return upcoming[0]?.nextDue ?? null;
}

// SM-2 inspired update. Correct → interval grows; Wrong → resets to 1 day.
export function updateBankEntry(bank: BankEntry[], fen: string, correct: boolean): BankEntry[] {
  return bank.map(e => {
    if (e.fen !== fen) return e;
    let { interval, ease, timesCorrect, timesWrong } = e;
    if (correct) {
      timesCorrect++;
      ease = Math.min(3.0, ease + 0.1);
      interval = Math.max(1, Math.round(interval * ease));
    } else {
      timesWrong++;
      ease = Math.max(1.3, ease - 0.2);
      interval = 1;
    }
    const nextDue = Date.now() + interval * 24 * 60 * 60 * 1000;
    return { ...e, interval, ease, timesCorrect, timesWrong, nextDue };
  });
}

export function formatNextDue(ms: number | null): string {
  if (ms === null) return 'all caught up';
  const diff = ms - Date.now();
  if (diff <= 0) return 'now';
  const hours = Math.round(diff / 3_600_000);
  if (hours < 24) return `in ${hours} hour${hours !== 1 ? 's' : ''}`;
  const days = Math.round(diff / 86_400_000);
  return `in ${days} day${days !== 1 ? 's' : ''}`;
}

// Day streak: increments when training happens on a new consecutive day.
export function loadDayStreak(): number {
  try {
    const raw = localStorage.getItem(STREAK_KEY);
    if (!raw) return 0;
    const { lastDate, streak } = JSON.parse(raw) as { lastDate: string; streak: number };
    const today = new Date().toISOString().slice(0, 10);
    if (lastDate === today) return streak;
    const yesterday = new Date(Date.now() - 86_400_000).toISOString().slice(0, 10);
    return lastDate === yesterday ? streak : 0; // streak broken if gap > 1 day
  } catch { return 0; }
}

export function recordTrainingDay(): number {
  const today = new Date().toISOString().slice(0, 10);
  try {
    const raw = localStorage.getItem(STREAK_KEY);
    const prev = raw ? (JSON.parse(raw) as { lastDate: string; streak: number }) : { lastDate: '', streak: 0 };
    if (prev.lastDate === today) return prev.streak; // already recorded today
    const yesterday = new Date(Date.now() - 86_400_000).toISOString().slice(0, 10);
    const streak = prev.lastDate === yesterday ? prev.streak + 1 : 1;
    localStorage.setItem(STREAK_KEY, JSON.stringify({ lastDate: today, streak }));
    return streak;
  } catch { return 1; }
}
