// node scripts/tactics/describe.mjs "<fen>" San ... - the board after the moves, then the king's neighbours and who covers them (to check a mate's description)
import { Chess } from 'chess.js';
const [fen, ...sans] = process.argv.slice(2);
const g = new Chess(fen);
for (const s of sans) g.move(s);
console.log(g.ascii());
const turn = g.turn();
const board = g.board().flat().filter(Boolean);
const king = board.find((p) => p.type === 'k' && p.color === turn);
const file = king.square.charCodeAt(0), rank = Number(king.square[1]);
const other = turn === 'w' ? 'b' : 'w';
console.log(`checks on ${king.square} from`, g.attackers(king.square, other).join(','), g.isCheckmate() ? '(checkmate)' : '');
for (let df = -1; df <= 1; df++) for (let dr = -1; dr <= 1; dr++) {
  if (!df && !dr) continue;
  const sq = String.fromCharCode(file + df) + (rank + dr);
  if (!/^[a-h][1-8]$/.test(sq)) continue;
  const piece = g.get(sq);
  console.log(sq.padEnd(3), piece ? `own ${piece.color}${piece.type}` : 'empty', ' covered by', g.attackers(sq, other).join(',') || '-');
}
