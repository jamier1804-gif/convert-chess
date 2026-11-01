import { Chess } from 'chess.js';

export type EndgameType = 'KQ' | 'KR' | 'K2R' | 'KRQ';
export type RoundOutcome = 'mated' | 'capped' | 'stalemate' | 'drawn';
export type DefenderPiece = 'n' | 'b' | 'r';

export interface EndgameConfig {
  type: EndgameType;
  label: string;
  attackerPieces: ('q' | 'r')[];
  parTimeSecs: number;
  parMoves: number;
  moveCap: number;
}

// Starting defaults — tune after playtesting. Move caps are meant to be
// generous enough a competent player never hits them by accident, but tight
// enough to catch someone shuffling aimlessly.
export const ENDGAME_CONFIGS: Record<EndgameType, EndgameConfig> = {
  KQ: { type: 'KQ', label: 'King & Queen vs King', attackerPieces: ['q'], parTimeSecs: 15, parMoves: 8, moveCap: 20 },
  KR: { type: 'KR', label: 'King & Rook vs King', attackerPieces: ['r'], parTimeSecs: 30, parMoves: 16, moveCap: 35 },
  K2R: { type: 'K2R', label: 'King & 2 Rooks vs King', attackerPieces: ['r', 'r'], parTimeSecs: 20, parMoves: 10, moveCap: 25 },
  KRQ: { type: 'KRQ', label: 'King, Rook & Queen vs King', attackerPieces: ['r', 'q'], parTimeSecs: 12, parMoves: 6, moveCap: 18 },
};

export const ENDGAME_TYPES: EndgameType[] = ['KQ', 'KR', 'K2R', 'KRQ'];

export interface RoundPlanEntry {
  type: EndgameType;
  defenderPiece: DefenderPiece | null;
}

// Rounds 1-5: undefended lone king, one of the four standard mates.
const UNDEFENDED_TYPES: EndgameType[] = ['KQ', 'KR', 'K2R', 'KRQ'];

// Rounds 6-10: the lone king gets a piece of its own to hide behind/block
// checks with. KR (a single rook) is deliberately excluded here — down a
// piece against a rook, or matched rook-for-rook, is a well-known
// theoretical draw with bare kings, not just "harder". The three attacker
// types below all keep a comfortable material edge over any defender piece.
const DEFENDED_ATTACKER_TYPES: EndgameType[] = ['KQ', 'K2R', 'KRQ'];
const DEFENDER_PIECES: DefenderPiece[] = ['n', 'b', 'r'];

function shuffle<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

// Repeats `pool` (shuffled) end-to-end until `length` items are collected,
// swapping at each seam so a shuffle's last pick never repeats as the next
// shuffle's first pick. Guarantees no two adjacent rounds share a value,
// even though a pool smaller than `length` must repeat somewhere overall.
function noRepeatSequence<T>(pool: T[], length: number, isEqual: (a: T, b: T) => boolean): T[] {
  const result: T[] = [];
  while (result.length < length) {
    const chunk = shuffle(pool);
    const prev = result[result.length - 1];
    if (prev !== undefined && isEqual(chunk[0], prev)) {
      const swapWith = chunk.findIndex((item) => !isEqual(item, prev));
      if (swapWith > 0) [chunk[0], chunk[swapWith]] = [chunk[swapWith], chunk[0]];
    }
    result.push(...chunk);
  }
  return result.slice(0, length);
}

// Plans an entire run up front (rather than drawing each round
// independently) so consecutive rounds never repeat the same matchup and
// the mix stays varied across all `totalRounds` rounds.
export function buildRoundPlan(totalRounds: number): RoundPlanEntry[] {
  const undefendedRounds = Math.min(5, totalRounds);
  const defendedRounds = Math.max(0, totalRounds - undefendedRounds);

  const undefendedPlan: RoundPlanEntry[] = noRepeatSequence(
    UNDEFENDED_TYPES,
    undefendedRounds,
    (a, b) => a === b,
  ).map((type) => ({ type, defenderPiece: null }));

  // KQ + defending rook is excluded: queen vs king-and-rook is the one combo
  // here that's a genuinely hard technical win (box/triangulation method),
  // not just "harder" — same reasoning that already excludes bare KR above.
  const defendedCombos: RoundPlanEntry[] = DEFENDED_ATTACKER_TYPES.flatMap((type) =>
    DEFENDER_PIECES
      .filter((defenderPiece) => !(type === 'KQ' && defenderPiece === 'r'))
      .map((defenderPiece) => ({ type, defenderPiece })),
  );
  const defendedPlan = noRepeatSequence(
    defendedCombos,
    defendedRounds,
    (a, b) => a.type === b.type && a.defenderPiece === b.defenderPiece,
  );

  return [...undefendedPlan, ...defendedPlan];
}

// The Arcade ladder's Mate Rush levels (see $lib/arcade/ladder): which
// mates each level deals, easiest first. A queen with a helper mates in a
// few moves; the lone rook is the 1200 technique; a defending piece makes
// it a real fight, and rook defenders (which can sacrifice for stalemate
// or trade down) are the top.
const undefended = (...types: EndgameType[]): RoundPlanEntry[] => types.map((type) => ({ type, defenderPiece: null }));
const defended = (types: EndgameType[], pieces: DefenderPiece[]): RoundPlanEntry[] =>
  types.flatMap((type) => pieces.map((defenderPiece) => ({ type, defenderPiece })));

export const MATE_LEVEL_PLANS: Record<number, RoundPlanEntry[]> = {
  1000: undefended('KQ', 'KRQ', 'K2R'),
  1200: undefended('KQ', 'KR'),
  1400: [...undefended('KR'), ...defended(['KRQ', 'K2R'], ['n', 'b'])],
  1600: defended(['KQ', 'K2R', 'KRQ'], ['n', 'b']),
  1800: [...defended(['KQ'], ['n', 'b']), ...defended(['K2R', 'KRQ'], ['n', 'b', 'r'])],
  2000: [...defended(['KQ'], ['n', 'b']), ...defended(['K2R', 'KRQ'], ['r'])],
};

/** A ladder run's rounds at `level`: its mates, never the same one twice in a row. */
export function buildLevelPlan(level: number, totalRounds: number): RoundPlanEntry[] {
  const plan = MATE_LEVEL_PLANS[level] ?? MATE_LEVEL_PLANS[1000];
  return noRepeatSequence(plan, totalRounds, (a, b) => a.type === b.type && a.defenderPiece === b.defenderPiece);
}

const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];

// Last-resort fallbacks if 200 random attempts all fail to produce a legal,
// non-terminal position (should never actually happen).
const FALLBACK_FENS: Record<EndgameType, string> = {
  KQ: '8/8/8/4k3/8/8/3QK3/8 w - - 0 1',
  KR: '8/8/8/4k3/8/8/3RK3/8 w - - 0 1',
  K2R: '8/8/8/4k3/8/3R4/3RK3/8 w - - 0 1',
  KRQ: '8/8/8/4k3/8/8/2QRK3/8 w - - 0 1',
};

function squareToCoords(square: string): [number, number] {
  const file = FILES.indexOf(square[0]);
  const rank = parseInt(square[1], 10) - 1;
  return [file, rank];
}

function randomSquare(): string {
  const file = FILES[Math.floor(Math.random() * 8)];
  const rank = 1 + Math.floor(Math.random() * 8);
  return `${file}${rank}`;
}

function chebyshevDistance(a: string, b: string): number {
  const [af, ar] = squareToCoords(a);
  const [bf, br] = squareToCoords(b);
  return Math.max(Math.abs(af - bf), Math.abs(ar - br));
}

function squaresToFen(pieces: { square: string; piece: string; color: 'w' | 'b' }[], turn: 'w' | 'b'): string {
  const board: (string | null)[][] = Array.from({ length: 8 }, () => Array(8).fill(null));
  for (const { square, piece, color } of pieces) {
    const [file, rank] = squareToCoords(square);
    board[rank][file] = color === 'w' ? piece.toUpperCase() : piece.toLowerCase();
  }

  const ranks: string[] = [];
  for (let rank = 7; rank >= 0; rank--) {
    let row = '';
    let empty = 0;
    for (let file = 0; file < 8; file++) {
      const cell = board[rank][file];
      if (!cell) {
        empty += 1;
        continue;
      }
      if (empty > 0) {
        row += String(empty);
        empty = 0;
      }
      row += cell;
    }
    if (empty > 0) row += String(empty);
    ranks.push(row);
  }

  return `${ranks.join('/')} ${turn} - - 0 1`;
}

/** True when the side to move has a move that checkmates at once. */
export function hasMateInOne(game: Chess): boolean {
  return game.moves({ verbose: true }).some((m) => m.san.endsWith('#'));
}

export function generateEndgamePosition(
  type: EndgameType,
  defenderPiece: DefenderPiece | null = null,
): { fen: string; playerColor: 'white' } {
  const config = ENDGAME_CONFIGS[type];
  const MAX_ATTEMPTS = 200;

  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    const usedSquares = new Set<string>();

    const whiteKingSquare = randomSquare();
    usedSquares.add(whiteKingSquare);

    let blackKingSquare = randomSquare();
    let tries = 0;
    while ((usedSquares.has(blackKingSquare) || chebyshevDistance(whiteKingSquare, blackKingSquare) < 2) && tries < 50) {
      blackKingSquare = randomSquare();
      tries += 1;
    }
    if (usedSquares.has(blackKingSquare) || chebyshevDistance(whiteKingSquare, blackKingSquare) < 2) continue;
    usedSquares.add(blackKingSquare);

    const pieces: { square: string; piece: string; color: 'w' | 'b' }[] = [
      { square: whiteKingSquare, piece: 'k', color: 'w' },
      { square: blackKingSquare, piece: 'k', color: 'b' },
    ];

    let placementFailed = false;
    for (const attackerPiece of config.attackerPieces) {
      let square = randomSquare();
      let attackerTries = 0;
      while (usedSquares.has(square) && attackerTries < 50) {
        square = randomSquare();
        attackerTries += 1;
      }
      if (usedSquares.has(square)) {
        placementFailed = true;
        break;
      }
      usedSquares.add(square);
      pieces.push({ square, piece: attackerPiece, color: 'w' });
    }
    if (placementFailed) continue;

    if (defenderPiece) {
      // Bias toward a square near the black king first — that's what makes
      // it a useful shield rather than a random spare piece — falling back
      // to any free square so placement never stalls out.
      let square = randomSquare();
      let nearTries = 0;
      while (
        (usedSquares.has(square) || chebyshevDistance(square, blackKingSquare) > 3) &&
        nearTries < 50
      ) {
        square = randomSquare();
        nearTries += 1;
      }
      let anyTries = 0;
      while (usedSquares.has(square) && anyTries < 50) {
        square = randomSquare();
        anyTries += 1;
      }
      if (usedSquares.has(square)) continue;
      usedSquares.add(square);
      pieces.push({ square, piece: defenderPiece, color: 'b' });
    }

    // chess.js's FEN loader does NOT reject a position where the side not
    // to move is already in check (confirmed: it happily loads such FENs
    // and will even generate a "capture the king" move for the side to
    // move) — so we have to validate that ourselves. Load the same piece
    // placement with Black to move first: if Black is in check here, White
    // is illegally already attacking the black king before White's first
    // move, which produced the "spawned already capturable" bug. Reject
    // and retry. This same load also tells us if Black would be dead-on-
    // arrival stalemated once it's their turn.
    const blackToMoveFen = squaresToFen(pieces, 'b');
    let blackToMoveGame: Chess;
    try {
      blackToMoveGame = new Chess(blackToMoveFen);
    } catch {
      continue; // malformed placement
    }
    if (blackToMoveGame.inCheck() || blackToMoveGame.isStalemate()) continue;

    const fen = squaresToFen(pieces, 'w');

    let game: Chess;
    try {
      game = new Chess(fen);
    } catch {
      continue; // illegal position
    }

    // With a defender piece in play it can end up attacking the white king
    // too — legal, but a jarring way to start a round the player is meant
    // to be the aggressor in. Reject and retry.
    if (game.isCheckmate() || game.isStalemate() || game.inCheck()) continue;

    // A mate in one isn't a round, it's a gift. Reject any position where
    // one of White's first moves already mates.
    if (hasMateInOne(game)) continue;

    // A defender piece that spawns capturable for free on move one isn't
    // defending anything — it just hands White a free trade and makes the
    // round strictly easier than the undefended version. Reject and retry.
    if (defenderPiece) {
      const defenderSquare = pieces[pieces.length - 1].square;
      const handsFreeCapture = game
        .moves({ verbose: true })
        .some((m) => m.to === defenderSquare && m.captured);
      if (handsFreeCapture) continue;
    }

    return { fen, playerColor: 'white' };
  }

  return { fen: FALLBACK_FENS[type], playerColor: 'white' };
}

/**
 * Seconds a round's clock counts down from: three times par, and half a
 * minute more when the king has a piece to defend with. Run out and the
 * round is lost.
 */
export function roundTimeLimitSecs(type: EndgameType, defenderPiece: DefenderPiece | null): number {
  return ENDGAME_CONFIGS[type].parTimeSecs * 3 + (defenderPiece ? 30 : 0);
}

export function computeRoundScore(
  config: EndgameConfig,
  outcome: RoundOutcome,
  elapsedMs: number,
  moveCount: number,
): number {
  if (outcome !== 'mated') return 0;

  const elapsedSecs = elapsedMs / 1000;
  const TIME_PENALTY_PER_SEC = 2;
  const MOVE_PENALTY_PER_MOVE = 4;
  const BASE_POINTS = 100;

  const timePenalty = TIME_PENALTY_PER_SEC * Math.max(0, elapsedSecs - config.parTimeSecs);
  const movePenalty = MOVE_PENALTY_PER_MOVE * Math.max(0, moveCount - config.parMoves);

  // A delivered checkmate ALWAYS earns points. Speed and efficiency decide how many.
  return Math.max(1, Math.round(BASE_POINTS - timePenalty - movePenalty));
}
