// ─────────────────────────────────────────────────────────────────────────
// Shared ConvertChess mode registry.
//
// SINGLE source of truth for "which training modes exist" — the homepage grid,
// the profile stat cards, and the server-side attempt log all read from here.
// Do not re-list modes in components.
//
// NOTE: the old two-skill taxonomy ("Tactical Awareness" / "Calculation &
// Board Vision") and its per-skill accuracy dashboard were scrapped in the
// arcade-only pivot. What remains is a flat list of modes plus per-mode stats.
// `producesReliableEvidence` now means only "the server can grade this mode's
// attempts against stored ground truth, so it writes rows to skill_attempts."
// ─────────────────────────────────────────────────────────────────────────

export type GameKey =
  | 'safe-or-blunder'
  | 'countdown'
  | 'mate-rush'
  | 'convert-it'
  | 'hold-the-draw';

/** How a game is primarily meant to be experienced. */
export type GameType = 'training' | 'competitive' | 'entertainment';

export interface GameDef {
  key: GameKey;
  name: string;
  route: string;
  accent: string;
  /** Inner SVG markup (uses `currentColor`) rendered inside a shared wrapper. */
  icon: string;
  description: string;
  /** Ultra-short objective for the "start a run" recommendation card. */
  objective: string;
  /** Session format, e.g. "120s time trial" or "Endless · self-paced". */
  format: string;
  /** How-to-play bullets shown on the mode's start screen. */
  rules: string[];
  /** False for retired/coming-soon games (none right now, but keep the flag). */
  available: boolean;
  /**
   * True when a play-through can be graded server-side against stored ground
   * truth, so it writes an authoritative `skill_attempts` row. See
   * src/routes/api/skill-attempts/+server.ts.
   */
  producesReliableEvidence: boolean;
  gameType: GameType;
  /** localStorage stat-blob key, when the game keeps aggregate arcade stats. */
  statKey: string | null;
}

// ── Icons (inner SVG, currentColor) ──────────────────────────────────────
// Copied from the original homepage cards so the arcade look is unchanged.
const ICONS = {
  warning: '<circle cx="12" cy="12" r="10"/><path d="M12 8v4M12 16h.01"/>',
  bars: '<line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
  clock: '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>',
  crown: '<path d="M3 18h18M4 18l-1-9 5 4 4-7 4 7 5-4-1 9"/>',
  bolt: '<polygon points="13 2 3 14 11 14 9 22 21 10 13 10 13 2"/>',
  book: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>',
  trophy: '<path d="M8 21h8M12 17v4M17 4H7v6a5 5 0 0 0 10 0V4Z"/><path d="M17 5h3a2 2 0 0 1 2 2 4 4 0 0 1-4 4M7 5H4a2 2 0 0 0-2 2 4 4 0 0 0 4 4"/>',
  star: '<polygon points="12 2 15.09 8.63 22 9.24 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.24 8.91 8.63 12 2"/>',
  shield: '<path d="M12 2 4 5v6c0 4.6 3.1 8.8 8 10 4.9-1.2 8-5.4 8-10V5l-8-3z"/>',
} as const;

// Accent palette (matches the existing per-card accents).
// Each mode has its own distinct colour theme — the homepage is a flat grid,
// so every card stands on its own rather than sharing a section hue.
const ACCENT = {
  amber: '#f5c542',
  green: '#44cc44',
  blue: '#60a5fa',
  purple: '#a78bfa',
  crimson: '#ef4444',
  yellow: '#facc15',
  emerald: '#34d399',
  orange: '#fb923c',
  rose: '#f472b6',
} as const;

// Ordered by difficulty / prerequisite, not arbitrarily — the homepage grid
// renders in this order, so it reads as a progression:
//   Mate Rush        — mate a lone king; the technique everything else assumes
//   Endgame Puzzle Rush — solve mixed endgames against the clock
//   Convert It       — convert a winning position vs a real engine
//   Hold the Draw    — defend a drawn position (harder: only 1–3 moves hold)
//   Safe or Blunder? — judge a move; a meta-skill that needs the rest first
export const GAMES: GameDef[] = [
  {
    key: 'mate-rush',
    name: 'Mate Rush',
    route: '/mate-rush',
    objective: 'Checkmate the lone king as fast as you can.',
    format: '10 rounds · speed run',
    rules: [
      'You have king + queen and/or rook(s); the lone king defends optimally, so you have to actually know the technique.',
      'Checkmate it as fast as possible — the clock and your move count both count.',
      'Ten rounds, no two alike — queen, rook, two rooks, or rook and queen together.',
      'From round 6 the lone king gets a knight, bishop, or rook of its own to hide behind. Blow the move cap and the round scores zero.',
    ],
    accent: ACCENT.crimson,
    icon: ICONS.crown,
    description:
      'Mate a perfectly-defending lone king. Ten rounds, scored on speed.',
    available: true,
    // Each generated mating position records whether the player converted it,
    // bucketed by its queen/rook material for the profile diagnosis.
    producesReliableEvidence: true,
    gameType: 'competitive',
    statKey: 'mate-rush-stats',
  },
  {
    key: 'countdown',
    name: 'Endgame Puzzle Rush',
    route: '/endgame-rush/mixed?time=120',
    objective: 'Solve as many endgame puzzles as you can before time runs out.',
    format: '120s time trial',
    rules: [
      'Every puzzle is a real endgame — pawn, rook, bishop, knight, or queen — never a middlegame tactic.',
      'You have 120 seconds. Solve as many as you can before the clock hits zero.',
      'Each solve scores a point; three in a row adds bonus time to the clock.',
      'No hints and no coaching — just you, the position, and the timer.',
    ],
    accent: ACCENT.green,
    icon: ICONS.clock,
    description:
      'Pawn, rook and minor-piece endings against the clock. Beat your count.',
    available: true,
    // Rated Lichess-pool puzzles, graded on first-try accuracy. Client-graded
    // (move puzzles can't be re-graded server-side), but content is verified
    // and deduped per puzzle. See /api/skill-attempts.
    producesReliableEvidence: true,
    gameType: 'competitive',
    statKey: null,
  },
  {
    key: 'convert-it', // internal id / route / DB key
    name: 'Convert It',
    route: '/convert-it',
    objective: "You're winning. Now actually win it.",
    format: '5 rounds · escalating',
    rules: [
      'Real winning positions from actual games — queen vs rook, Lucena/Philidor rook endings, a pawn up in a rook ending, the exchange up with pieces on. Never a bare-piece walkover.',
      "You're already winning. Convert it against full-strength Stockfish — playing hard, not lobotomised — inside the move and time budget.",
      "Throw the advantage away and the round ends there — no grinding out a position you've already lost.",
      'Five rounds, escalating: queen vs rook first, then rook endings, then the exchange grind. Scored on speed and clean technique.',
    ],
    accent: ACCENT.orange,
    icon: ICONS.trophy,
    description:
      "You're winning. Now convert it against an engine that fights back.",
    available: true,
    producesReliableEvidence: false, // speed/cleanliness scoring against a generated position, not diagnostic
    gameType: 'competitive',
    statKey: 'convert-it-stats',
  },
  {
    key: 'hold-the-draw',
    name: 'Hold the Draw',
    route: '/hold-the-draw',
    objective: "It looks lost. It's a draw. Hold it.",
    format: '5 rounds · defensive',
    rules: [
      'Every position is objectively drawn — verified against the endgame tablebase — but a shallow engine eval reads it as clearly losing for you.',
      "You defend against full-strength Stockfish, playing the side an engine would call winning — it steers toward the line where you're most likely to go wrong.",
      'Only 1–3 moves hold each turn; every other legal move loses. Play a losing move and the round ends there, with the saving move shown.',
      'Survive the move and time budget with the draw intact to bank the round. Five endgame archetypes, scored on rounds held and inaccuracies leaked.',
    ],
    accent: ACCENT.blue,
    icon: ICONS.shield,
    description:
      "The eval says lost; the tablebase says draw. Hold it against the engine.",
    available: true,
    producesReliableEvidence: false, // defensive-accuracy scoring, not yet a calibrated diagnostic
    gameType: 'competitive',
    statKey: 'hold-the-draw-stats',
  },
  {
    key: 'safe-or-blunder',
    name: 'Safe or Blunder?',
    route: '/safe-or-blunder',
    objective: 'Spot the blunders before they cost you.',
    format: 'Survival · 3 lives',
    rules: [
      'Judge the highlighted move: is it Safe or a Blunder? "Safe" means the eval barely moves — a swing of 0.4 or more counts as a blunder.',
      'The call alone is worth little — call a blunder right, then play the punishing line for most of your points.',
      'You have 3 lives — a wrong call or running out of time costs one.',
      'Answer fast and chain correct calls to grow your combo multiplier.',
    ],
    accent: ACCENT.amber,
    icon: ICONS.warning,
    description:
      'Call an endgame move safe or blunder — then prove it by playing the refutation.',
    available: true,
    producesReliableEvidence: true,
    gameType: 'training',
    statKey: 'sob-stats',
  },
];

// ── Lookups ──────────────────────────────────────────────────────────────
export const GAME_BY_KEY: Record<GameKey, GameDef> = Object.fromEntries(
  GAMES.map((g) => [g.key, g]),
) as Record<GameKey, GameDef>;
