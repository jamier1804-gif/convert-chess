// ─────────────────────────────────────────────────────────────────────────
// Shared ChessCade skill + game taxonomy.
//
// This is the SINGLE source of truth for "which games exist, what chess skill
// each one develops, and whether it currently produces trustworthy evidence
// for a skill rating." Both the homepage and the profile skill dashboard read
// from here — do not re-list games in components.
//
// Two broad skills, four live arcade games. A game has one PRIMARY skill and
// optional SECONDARY skills. `producesReliableEvidence` marks the games we are
// willing to derive a (provisional) Skill Rating from right now; the rest still
// get taxonomy placement and arcade stats but show "skill contribution coming
// soon" rather than a fabricated number.
// ─────────────────────────────────────────────────────────────────────────

export type SkillKey =
  | 'tactical-awareness'
  | 'calculation-board-vision';

export type GameKey =
  | 'safe-or-blunder'
  | 'countdown'
  | 'mate-rush'
  | 'convert-it'
  | 'hold-the-draw';

/** How a game is primarily meant to be experienced. */
export type GameType = 'training' | 'competitive' | 'entertainment';

export interface SkillDef {
  key: SkillKey;
  name: string;
  /** One-sentence, plain-language explanation of the skill. */
  tagline: string;
  accent: string; // hex accent used for badges / section headers
  /** Games that develop this skill, primary contributors first. */
  gameKeys: GameKey[];
}

export interface GameDef {
  key: GameKey;
  name: string;
  route: string;
  primarySkill: SkillKey;
  secondarySkills: SkillKey[];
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
   * True when a play-through writes an authoritative `skill_attempts` row that
   * we trust enough to move a Skill Rating. See src/lib/skill/rating.ts.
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

// Accent palette (matches the existing per-card arcade accents).
// Each game has its own distinct colour theme — the homepage is a flat grid of
// seven games, so every card stands on its own rather than sharing a section hue.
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

export const GAMES: GameDef[] = [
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
    primarySkill: 'tactical-awareness',
    secondarySkills: [],
    accent: ACCENT.amber,
    icon: ICONS.warning,
    description:
      'See a position and a proposed move — call it safe or a blunder, then prove it with the refutation.',
    available: true,
    producesReliableEvidence: true,
    gameType: 'training',
    statKey: 'sob-stats',
  },
  {
    key: 'countdown',
    name: 'Endgame Rush',
    route: '/endgame-rush/mixed?time=120',
    objective: 'Solve as many endgame puzzles as you can before time runs out.',
    format: '120s time trial',
    rules: [
      'Every puzzle is a real endgame — pawn, rook, bishop, knight, or queen — never a middlegame tactic.',
      'Solve as many as you can before the clock hits zero.',
      'Each solve scores a point; three in a row adds bonus time.',
      'No hints and no coaching — just you, the position, and the timer.',
    ],
    primarySkill: 'tactical-awareness',
    secondarySkills: ['calculation-board-vision'],
    accent: ACCENT.green,
    icon: ICONS.clock,
    description:
      'Every endgame type, mixed and randomised, against the clock. No hints, no coaching — just you, the position, and the timer.',
    available: true,
    // Rated Lichess-pool puzzles graded on first-try accuracy feed Tactical
    // Awareness. Client-graded (move puzzles can't be re-graded server-side),
    // but content is verified and deduped per puzzle. See /api/skill-attempts.
    producesReliableEvidence: true,
    gameType: 'competitive',
    statKey: null,
  },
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
    primarySkill: 'calculation-board-vision',
    secondarySkills: [],
    accent: ACCENT.crimson,
    icon: ICONS.crown,
    description:
      'Checkmate a fleeing lone king as fast as you can — queen, rook, two rooks, or rook and queen together. Ten rounds, and from round 6 the king gets a piece of its own to maneuver around. Scored on speed and efficiency.',
    available: true,
    producesReliableEvidence: false, // speed/entertainment scoring, not diagnostic
    gameType: 'competitive',
    statKey: 'mate-rush-stats',
  },
  {
    key: 'convert-it',
    name: 'Convert It',
    route: '/convert-it',
    objective: "You're winning. Now actually win it.",
    format: '5 rounds · escalating',
    rules: [
      "Four canonical hard conversions, sampled from real games: queen vs rook, rook & pawn endings (Lucena/Philidor), up a pawn in a rook ending, and up the exchange with pieces on — never a bare \"up a piece\" walkover.",
      "Real positions, not generated ones — winning for structural reasons (a better rook, weak pawns, an outside majority), not a crude, procedurally-scattered accident. Every position is banded so the win is real but throwing it away is genuinely possible, against real, full-strength Stockfish playing on a short leash, not a lobotomised one.",
      'Convert inside the move and time budget. Scored on speed and how clean the technique was.',
      "Throw the advantage away and the round ends there — no grinding out a position you've already lost.",
      'Five rounds, escalating: queen vs rook first, then rook endings, then the exchange grind where technique actually matters.',
    ],
    primarySkill: 'calculation-board-vision',
    secondarySkills: [],
    accent: ACCENT.orange,
    icon: ICONS.trophy,
    description:
      "Play out a winning position against a real defending engine and actually finish the job — the technique tactics puzzles can't train, since they always hand you a forced solution.",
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
      'You defend against real full-strength Stockfish that plays the winning side and actively steers toward the line where you are most likely to go wrong.',
      'Only 1–3 moves hold each turn; every other legal move loses. Play a losing move and the round ends there, with the move that held shown.',
      'Survive the move and time budget with the draw intact to bank the round. Scored on rounds held and how few inaccuracies you leaked.',
      'Five endgame archetypes: Philidor rook defence, passive vs active rook, wrong bishop + rook pawn, stalemate resources, and king-and-pawn opposition.',
    ],
    primarySkill: 'calculation-board-vision',
    secondarySkills: ['tactical-awareness'],
    accent: ACCENT.blue,
    icon: ICONS.shield,
    description:
      "Defend a position that looks dead lost but is a theoretical draw, against an engine trying to win it — the mirror image of Convert It.",
    available: true,
    producesReliableEvidence: false, // defensive-accuracy scoring, not yet a calibrated diagnostic
    gameType: 'competitive',
    statKey: 'hold-the-draw-stats',
  },
];

export const SKILLS: SkillDef[] = [
  {
    key: 'tactical-awareness',
    name: 'Tactical Awareness',
    tagline:
      'Recognise threats, tactical mistakes and dangerous moves before they punish you.',
    accent: ACCENT.amber,
    gameKeys: ['safe-or-blunder', 'countdown'],
  },
  {
    key: 'calculation-board-vision',
    name: 'Calculation & Board Vision',
    tagline:
      'See the board clearly, retain piece relationships and calculate sequences accurately.',
    accent: ACCENT.purple,
    gameKeys: ['mate-rush', 'convert-it', 'hold-the-draw'],
  },
];

// ── Lookups ──────────────────────────────────────────────────────────────
export const GAME_BY_KEY: Record<GameKey, GameDef> = Object.fromEntries(
  GAMES.map((g) => [g.key, g]),
) as Record<GameKey, GameDef>;

export const SKILL_BY_KEY: Record<SkillKey, SkillDef> = Object.fromEntries(
  SKILLS.map((s) => [s.key, s]),
) as Record<SkillKey, SkillDef>;

export const SKILL_KEYS: SkillKey[] = SKILLS.map((s) => s.key);

/** Games whose primary skill is `skill`, in taxonomy order. */
export function gamesForSkill(skill: SkillKey): GameDef[] {
  return SKILL_BY_KEY[skill].gameKeys.map((k) => GAME_BY_KEY[k]);
}

/** Games that currently write authoritative attempts for `skill`. */
export function reliableGamesForSkill(skill: SkillKey): GameDef[] {
  return gamesForSkill(skill).filter((g) => g.producesReliableEvidence);
}

/** Whether any live game feeds a defensible metric for this skill yet. */
export function skillHasReliableEvidence(skill: SkillKey): boolean {
  return reliableGamesForSkill(skill).length > 0;
}

/** "Tracks <Skill>" badge text for games with reliable evidence, else null. */
export function trackLabelFor(game: GameDef): string | null {
  return game.producesReliableEvidence ? `Tracks ${SKILL_BY_KEY[game.primarySkill].name}` : null;
}
