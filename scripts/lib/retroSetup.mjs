// One opponent move back in time: a position and a move that lead to a given
// position, so a mode can open on the opponent's move and let the player
// react. Shared by the puzzle, Convert It and Hold the Draw pool builders.

import { Chess } from 'chess.js';

const FILES = 'abcdefgh';
const SQUARES = [];
for (let r = 1; r <= 8; r++) for (const f of FILES) SQUARES.push(`${f}${r}`);

/** A category from the side to move's view: 1 win, 0 draw, -1 loss, null if unclear. */
const value = (category) => (category === 'win' ? 1 : category === 'loss' ? -1 : category === 'draw' ? 0 : null);

/**
 * The opponent's last move: a position `fen` (opponent to move) and a move
 * `uci` that lead to `fen` (the player to move there), or null. `result` is
 * the player's result (1 win, 0 draw). Only quiet moves; the move must keep
 * that result and be among the opponent's best, checked on the tablebase via
 * `probe(fen)`, which returns { category, moves: [{ uci, category, dtz }] }.
 */
export async function findSetup(fen, result, probe) {
  const base = new Chess(fen);
  const mover = base.turn() === 'w' ? 'b' : 'w';
  const placement = fen.split(' ')[0];
  const found = [];
  for (const t of SQUARES) {
    const piece = base.get(t);
    if (!piece || piece.color !== mover) continue;
    for (const s of SQUARES) {
      if (s === t || base.get(s)) continue;
      if (piece.type === 'p' && (s[1] === '1' || s[1] === '8')) continue;
      const pre = new Chess(fen);
      pre.remove(t);
      if (!pre.put({ type: piece.type, color: piece.color }, s)) continue;
      let setup;
      try { setup = new Chess(`${pre.fen().split(' ')[0]} ${mover} - - 0 1`); } catch { continue; }
      const kingSq = SQUARES.find((q) => { const x = setup.get(q); return x?.type === 'k' && x.color !== mover; });
      if (!kingSq || setup.isAttacked(kingSq, mover)) continue;
      const move = setup.moves({ verbose: true }).find((m) => m.from === s && m.to === t && !m.captured && !m.promotion);
      if (!move) continue;
      const after = new Chess(setup.fen()); after.move(move);
      if (after.fen().split(' ')[0] !== placement || after.turn() === mover) continue;
      found.push({ setupFen: setup.fen(), uci: `${s}${t}` });
    }
  }
  let best = null;
  for (const c of found) {
    let lookup;
    try { lookup = await probe(c.setupFen); } catch { continue; }
    const mine = lookup.moves.find((m) => m.uci === c.uci);
    if (!mine || value(mine.category) !== result) continue;
    const worst = Math.min(...lookup.moves.map((m) => (value(m.category) ?? 9)));
    if (value(mine.category) !== worst) continue;
    const resist = Math.abs(mine.dtz ?? 0);
    if (!best || resist > best.resist) best = { ...c, resist };
  }
  return best ? { fen: best.setupFen, uci: best.uci } : null;
}
