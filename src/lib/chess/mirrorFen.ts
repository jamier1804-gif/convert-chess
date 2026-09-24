// Colour-swap a FEN for review-session variety — same skill, different look.
//
// Flips the board top-to-bottom AND swaps piece case, so White's technique
// becomes Black's and vice versa; flips side-to-move to match. Castling
// rights and the en-passant square are dropped rather than translated,
// since every source position here is already deep into an endgame where
// neither applies.
//
// Only meaningful for positions whose skill is colour-independent (king/pawn
// geometry, rook technique). Callers are responsible for not applying this
// to colour-dependent archetypes (e.g. wrong-coloured-bishop) — see the
// per-concept allow-list in spacedRepetition.ts.

function swapCase(ch: string): string {
  if (ch >= 'A' && ch <= 'Z') return ch.toLowerCase();
  if (ch >= 'a' && ch <= 'z') return ch.toUpperCase();
  return ch;
}

function flipSquare(sq: string): string {
  const file = sq[0];
  const rank = sq[1];
  if (!file || !rank) return sq;
  const flippedRank = String(9 - Number(rank));
  return `${file}${flippedRank}`;
}

export function mirrorFen(fen: string): string {
  const [board, turn, , , halfmove, fullmove] = fen.split(' ');
  const ranks = board.split('/');
  const flippedBoard = ranks
    .slice()
    .reverse()
    .map((rank) => rank.split('').map(swapCase).join(''))
    .join('/');
  const flippedTurn = turn === 'w' ? 'b' : 'w';
  return `${flippedBoard} ${flippedTurn} - - ${halfmove ?? '0'} ${fullmove ?? '1'}`;
}

/** Mirror a UCI move (e.g. for a judge drill's proposed/refutation move). */
export function mirrorUci(uci: string): string {
  const from = uci.slice(0, 2);
  const to = uci.slice(2, 4);
  const rest = uci.slice(4);
  return `${flipSquare(from)}${flipSquare(to)}${rest}`;
}
