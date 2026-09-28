// The runtime (browser) equivalent of verify/legality/checker.py. Legality
// oracles can't run Python in a browser (AGENTS.md rule 1 says "legality
// comes from python-chess" — that's the pipeline's offline/build-time truth
// source), so this is a from-scratch TypeScript port of the same algorithm:
// python-chess's Board.status() (see
// verify/legality/.venv/lib/*/site-packages/chess/__init__.py's `status()`
// and `_valid_ep_square()`, read during T003b) plus the three project rules
// from docs/REJECTION_CODES.md (verify/legality/rules.py's Python twin).
//
// It does NOT use chess.js's own FEN validation — chess.js's checks are a
// much smaller subset (see reports/T001-recon.md's king-capture root-cause
// section) and it throws before this module could even inspect a
// structurally-illegal-but-parseable FEN. This module parses the FEN itself.
//
// verify/legality/run_differential.py is the proof that this and the Python
// checker agree (T003b step 6): if python-chess flags a position, this must
// also reject it; this may reject something python-chess calls VALID only
// via KINGS_ADJACENT / IMPOSSIBLE_DOUBLE_CHECK / PROMOTION_BUDGET_EXCEEDED.

export type LegalityReason =
  | 'MISSING_KING'
  | 'TOO_MANY_KINGS'
  | 'TOO_MANY_PAWNS'
  | 'PAWNS_ON_BACKRANK'
  | 'BAD_CASTLING_RIGHTS'
  | 'INVALID_EP_SQUARE'
  | 'OPPOSITE_SIDE_IN_CHECK'
  | 'TOO_MANY_CHECKERS'
  | 'IMPOSSIBLE_CHECK'
  | 'KINGS_ADJACENT'
  | 'IMPOSSIBLE_DOUBLE_CHECK'
  | 'PROMOTION_BUDGET_EXCEEDED';

export interface PositionCheckResult {
  valid: boolean;
  reasons: LegalityReason[];
  parseError?: string;
}

type Color = 'w' | 'b';
type PieceType = 'p' | 'n' | 'b' | 'r' | 'q' | 'k';
type Square = number; // 0..63, a1=0, h1=7, a8=56, h8=63 (matches python-chess)
type Piece = { type: PieceType; color: Color } | null;

const FILE_A = 0;
const RANK_1 = 0;

function fileOf(sq: Square): number {
  return sq & 7;
}
function rankOf(sq: Square): number {
  return sq >> 3;
}
function square(file: number, rank: number): Square {
  return rank * 8 + file;
}
function squareName(sq: Square): string {
  return 'abcdefgh'[fileOf(sq)] + (rankOf(sq) + 1);
}

interface ParsedFen {
  board: Piece[]; // length 64
  turn: Color;
  castling: string; // raw string, e.g. "KQkq" or "-"
  epSquare: Square | null;
}

function parseFen(fen: string): ParsedFen {
  const tokens = fen.trim().split(/\s+/);
  if (tokens.length !== 6) {
    throw new Error('FEN must have six space-delimited fields');
  }
  const [placement, turnToken, castling, epToken, halfmoveToken, fullmoveToken] = tokens;

  if (!/^(w|b)$/.test(turnToken)) throw new Error(`invalid side-to-move: ${turnToken}`);
  if (!/^(-|[KQkq]{1,4})$/.test(castling)) throw new Error(`invalid castling field: ${castling}`);
  if (!/^(-|[a-h][36])$/.test(epToken)) throw new Error(`invalid en passant field: ${epToken}`);
  if (!/^\d+$/.test(halfmoveToken)) throw new Error(`invalid halfmove clock: ${halfmoveToken}`);
  if (!/^\d+$/.test(fullmoveToken) || Number(fullmoveToken) < 1) throw new Error(`invalid fullmove number: ${fullmoveToken}`);

  const rows = placement.split('/');
  if (rows.length !== 8) throw new Error('piece placement must have 8 ranks');

  const board: Piece[] = new Array(64).fill(null);
  // FEN ranks go 8 (top) to 1 (bottom); our rank index 0 = rank 1.
  for (let i = 0; i < 8; i++) {
    const rank = 7 - i;
    const row = rows[i];
    let file = 0;
    let prevWasDigit = false;
    for (const ch of row) {
      if (/\d/.test(ch)) {
        if (prevWasDigit) throw new Error(`consecutive digits in rank: ${row}`);
        file += Number(ch);
        prevWasDigit = true;
      } else if (/[prnbqkPRNBQK]/.test(ch)) {
        if (file > 7) throw new Error(`too many squares in rank: ${row}`);
        board[square(file, rank)] = {
          type: ch.toLowerCase() as PieceType,
          color: ch === ch.toUpperCase() ? 'w' : 'b',
        };
        file += 1;
        prevWasDigit = false;
      } else {
        throw new Error(`invalid piece placement character: ${ch}`);
      }
    }
    if (file !== 8) throw new Error(`rank does not sum to 8 squares: ${row}`);
  }

  let epSquare: Square | null = null;
  if (epToken !== '-') {
    const file = epToken.charCodeAt(0) - 'a'.charCodeAt(0);
    const rank = Number(epToken[1]) - 1;
    epSquare = square(file, rank);
  }

  return { board, turn: turnToken as Color, castling, epSquare };
}

// ---- Attack generation -----------------------------------------------

const KNIGHT_DELTAS = [
  [1, 2], [2, 1], [2, -1], [1, -2], [-1, -2], [-2, -1], [-2, 1], [-1, 2],
];
const KING_DELTAS = [
  [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1],
];
const BISHOP_DIRS = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
const ROOK_DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];

function inBounds(file: number, rank: number): boolean {
  return file >= 0 && file <= 7 && rank >= 0 && rank <= 7;
}

// Every square attacked by `color`, given a custom occupied-squares view
// (so a checker's discovered-check analysis can ask "what if this square
// were empty/full" without mutating the real board — mirrors python-chess's
// `occupied` parameter on attackers_mask/is_attacked_by).
function attackersOf(board: Piece[], target: Square, byColor: Color, occupiedOverride?: Piece[]): Square[] {
  const b = occupiedOverride ?? board;
  const attackers: Square[] = [];
  const tf = fileOf(target);
  const tr = rankOf(target);

  for (const [df, dr] of KNIGHT_DELTAS) {
    const f = tf + df, r = tr + dr;
    if (!inBounds(f, r)) continue;
    const p = b[square(f, r)];
    if (p && p.color === byColor && p.type === 'n') attackers.push(square(f, r));
  }
  for (const [df, dr] of KING_DELTAS) {
    const f = tf + df, r = tr + dr;
    if (!inBounds(f, r)) continue;
    const p = b[square(f, r)];
    if (p && p.color === byColor && p.type === 'k') attackers.push(square(f, r));
  }
  for (const [df, dr] of BISHOP_DIRS) {
    let f = tf + df, r = tr + dr;
    while (inBounds(f, r)) {
      const p = b[square(f, r)];
      if (p) {
        if (p.color === byColor && (p.type === 'b' || p.type === 'q')) attackers.push(square(f, r));
        break;
      }
      f += df; r += dr;
    }
  }
  for (const [df, dr] of ROOK_DIRS) {
    let f = tf + df, r = tr + dr;
    while (inBounds(f, r)) {
      const p = b[square(f, r)];
      if (p) {
        if (p.color === byColor && (p.type === 'r' || p.type === 'q')) attackers.push(square(f, r));
        break;
      }
      f += df; r += dr;
    }
  }
  // Pawns of `byColor` attack diagonally toward the opponent's side.
  const pawnDr = byColor === 'w' ? -1 : 1; // a white pawn attacking `target` sits one rank BELOW it
  for (const df of [-1, 1]) {
    const f = tf + df, r = tr + pawnDr;
    if (!inBounds(f, r)) continue;
    const p = b[square(f, r)];
    if (p && p.color === byColor && p.type === 'p') attackers.push(square(f, r));
  }
  return attackers;
}

function kingSquare(board: Piece[], color: Color): Square | null {
  for (let sq = 0; sq < 64; sq++) {
    const p = board[sq];
    if (p && p.color === color && p.type === 'k') return sq;
  }
  return null;
}

function opposite(color: Color): Color {
  return color === 'w' ? 'b' : 'w';
}

// Colinear ray (rank, file or diagonal) through two squares, extended across
// the whole board — mirrors python-chess's `ray()`. Returns null if the two
// squares don't share a line.
function rayContains(a: Square, b: Square, target: Square): boolean {
  const af = fileOf(a), ar = rankOf(a), bf = fileOf(b), br = rankOf(b);
  const df = bf - af, dr = br - ar;
  let stepF = 0, stepR = 0;
  if (dr === 0 && df !== 0) { stepF = df > 0 ? 1 : -1; stepR = 0; }
  else if (df === 0 && dr !== 0) { stepF = 0; stepR = dr > 0 ? 1 : -1; }
  else if (Math.abs(df) === Math.abs(dr) && df !== 0) { stepF = df > 0 ? 1 : -1; stepR = dr > 0 ? 1 : -1; }
  else return false; // not colinear

  // Walk the full line in both directions from `a` and see if it hits target.
  for (const dir of [1, -1]) {
    let f = af, r = ar;
    while (inBounds(f, r)) {
      if (square(f, r) === target) return true;
      f += stepF * dir; r += stepR * dir;
    }
  }
  return false;
}

// ---- The checks --------------------------------------------------------

function checkKingsAndPawns(board: Piece[]): LegalityReason[] {
  const reasons = new Set<LegalityReason>();
  for (const color of ['w', 'b'] as Color[]) {
    const kings = board.filter((p) => p && p.color === color && p.type === 'k').length;
    if (kings === 0) reasons.add('MISSING_KING');
    if (kings > 1) reasons.add('TOO_MANY_KINGS');
    const pawns = board.filter((p) => p && p.color === color && p.type === 'p').length;
    if (pawns > 8) reasons.add('TOO_MANY_PAWNS');
  }
  for (let sq = 0; sq < 64; sq++) {
    const p = board[sq];
    if (p && p.type === 'p' && (rankOf(sq) === 0 || rankOf(sq) === 7)) {
      reasons.add('PAWNS_ON_BACKRANK');
    }
  }
  return [...reasons];
}

function checkCastlingRights(board: Piece[], castling: string): boolean {
  if (castling === '-') return true;
  const isKingHome = (color: Color) => {
    const sq = color === 'w' ? square(4, 0) : square(4, 7); // e1 / e8
    const p = board[sq];
    return !!p && p.color === color && p.type === 'k';
  };
  const isRookHome = (color: Color, file: number) => {
    const sq = color === 'w' ? square(file, 0) : square(file, 7);
    const p = board[sq];
    return !!p && p.color === color && p.type === 'r';
  };
  for (const flag of castling) {
    if (flag === 'K') { if (!isKingHome('w') || !isRookHome('w', 7)) return false; }
    else if (flag === 'Q') { if (!isKingHome('w') || !isRookHome('w', 0)) return false; }
    else if (flag === 'k') { if (!isKingHome('b') || !isRookHome('b', 7)) return false; }
    else if (flag === 'q') { if (!isKingHome('b') || !isRookHome('b', 0)) return false; }
  }
  return true;
}

// Mirrors python-chess's _valid_ep_square(): returns the landing square of
// the double-pushed pawn (== the claimed ep square, if consistent) or null.
function validEpLanding(board: Piece[], turn: Color, epSquare: Square | null): Square | null {
  if (epSquare === null) return null;
  const epRank = turn === 'w' ? 5 : 2; // 0-indexed: rank6 for white to move, rank3 for black
  if (rankOf(epSquare) !== epRank) return null;

  const opponent = opposite(turn);
  const landingRankDelta = turn === 'w' ? -1 : 1; // the pawn sits one rank toward its own side from the ep square
  const originRankDelta = turn === 'w' ? 1 : -1;
  const landing = square(fileOf(epSquare), rankOf(epSquare) + landingRankDelta);
  const origin = square(fileOf(epSquare), rankOf(epSquare) + originRankDelta);

  const landingPiece = board[landing];
  if (!landingPiece || landingPiece.color !== opponent || landingPiece.type !== 'p') return null;
  if (board[epSquare]) return null; // the ep square itself must be empty
  if (board[origin]) return null; // the pawn's origin square must be empty too

  return landing;
}

export function validatePosition(fen: string): PositionCheckResult {
  let parsed: ParsedFen;
  try {
    parsed = parseFen(fen);
  } catch (e) {
    return { valid: false, reasons: [], parseError: e instanceof Error ? e.message : String(e) };
  }
  const { board, turn, castling, epSquare } = parsed;
  const reasons = new Set<LegalityReason>();

  for (const r of checkKingsAndPawns(board)) reasons.add(r);
  if (!checkCastlingRights(board, castling)) reasons.add('BAD_CASTLING_RIGHTS');

  const epLanding = validEpLanding(board, turn, epSquare);
  if (epSquare !== null && epLanding === null) reasons.add('INVALID_EP_SQUARE');

  // OPPOSITE_SIDE_IN_CHECK: is the non-moving side's own king attacked by
  // the side to move? (python-chess's was_into_check().)
  const nonMoverKing = kingSquare(board, opposite(turn));
  if (nonMoverKing !== null && attackersOf(board, nonMoverKing, turn).length > 0) {
    reasons.add('OPPOSITE_SIDE_IN_CHECK');
  }

  // Checkers of the side-to-move's own king.
  const moverKing = kingSquare(board, turn);
  const checkers = moverKing !== null ? attackersOf(board, moverKing, opposite(turn)) : [];

  if (checkers.length > 0) {
    if (checkers.length > 2) reasons.add('TOO_MANY_CHECKERS');

    if (epLanding !== null) {
      // Mirrors python-chess: what if the ep-captured pawn were still on
      // its origin square instead of its landing square? If the king would
      // still be attacked by someone other than the single checker (or
      // there's more than one checker at all), it's an impossible check.
      const originOfLanding = square(fileOf(epLanding), rankOf(epLanding) + (turn === 'w' ? 1 : -1));
      const hypothetical = board.slice();
      const capturedPawn = hypothetical[epLanding];
      hypothetical[epLanding] = null;
      hypothetical[originOfLanding] = capturedPawn;
      const singleCheckerIsLanding = checkers.length === 1 && checkers[0] === epLanding;
      const stillAttacked = moverKing !== null && attackersOf(board, moverKing, opposite(turn), hypothetical).length > 0;
      if (checkers.length > 1 || (!singleCheckerIsLanding && stillAttacked)) {
        reasons.add('IMPOSSIBLE_CHECK');
      }
    } else if (checkers.length === 2 && moverKing !== null && rayContains(checkers[0], checkers[1], moverKing)) {
      reasons.add('IMPOSSIBLE_CHECK');
    }
  }

  // ---- Project rules (docs/REJECTION_CODES.md; TS twin of
  // verify/legality/rules.py) ----
  const wKing = kingSquare(board, 'w');
  const bKing = kingSquare(board, 'b');
  if (wKing !== null && bKing !== null) {
    const df = Math.abs(fileOf(wKing) - fileOf(bKing));
    const dr = Math.abs(rankOf(wKing) - rankOf(bKing));
    if (Math.max(df, dr) === 1) {
      reasons.add('KINGS_ADJACENT');
      reasons.add('OPPOSITE_SIDE_IN_CHECK'); // doc: "report it alongside"
    }
  }

  if (checkers.length === 2) {
    const lineTypes: PieceType[] = ['b', 'r', 'q'];
    const bothNonLine = checkers.every((sq) => {
      const p = board[sq];
      return !p || !lineTypes.includes(p.type);
    });
    if (bothNonLine) reasons.add('IMPOSSIBLE_DOUBLE_CHECK');
  }

  for (const color of ['w', 'b'] as Color[]) {
    const countOf = (t: PieceType) => board.filter((p) => p && p.color === color && p.type === t).length;
    const extraMajor =
      Math.max(0, countOf('q') - 1) + Math.max(0, countOf('r') - 2) + Math.max(0, countOf('n') - 2);
    let light = 0, dark = 0;
    for (let sq = 0; sq < 64; sq++) {
      const p = board[sq];
      if (p && p.color === color && p.type === 'b') {
        if ((fileOf(sq) + rankOf(sq)) % 2 === 0) dark += 1; else light += 1;
      }
    }
    const extra = extraMajor + Math.max(0, light - 1) + Math.max(0, dark - 1);
    const pawns = countOf('p');
    if (extra > 8 - pawns) reasons.add('PROMOTION_BUDGET_EXCEEDED');
  }

  return { valid: reasons.size === 0, reasons: [...reasons].sort() };
}

// Exposed for the differential test and for debugging — not part of the
// "is this legal" contract itself.
export const __internal = { parseFen, attackersOf, squareName };
