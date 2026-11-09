// node scripts/check-sob-general.mjs [sample] - re-checks a random sample of the built Safe or Blunder positions with Stockfish, independently of the builder
import { readFileSync } from 'node:fs';
import { Chess } from 'chess.js';
import { openEngine } from './tactics/engine.mjs';
const sampleSize = Number(process.argv[2] ?? 12);
const engine = openEngine();
let bad = 0, checked = 0;
for (const subject of ['tactics', 'openings', 'strategy']) {
  const rows = JSON.parse(readFileSync(`static/pools/sob/${subject}.json`, 'utf8'));
  const picked = [...rows].sort(() => Math.random() - 0.5).slice(0, sampleSize);
  for (const row of picked) {
    const game = new Chess(row.fen);
    const scores = await engine.scoreMoves(row.fen, 14);
    const best = Math.max(...Object.values(scores));
    const mine = scores[row.proposed_move_uci];
    let problem = null;
    if (mine === undefined) problem = 'proposed move is illegal';
    else if (row.is_safe && best - mine > 60) problem = `safe move is ${best - mine}cp worse than best`;
    else if (!row.is_safe) {
      if (best - mine < 200) problem = `blunder only loses ${best - mine}cp`;
      else {
        game.move(row.proposed_move_san);
        const replies = await engine.scoreMoves(game.fen(), 14);
        const top = Math.max(...Object.values(replies));
        if (replies[row.refutation_move_uci] === undefined) problem = 'refutation illegal';
        else if (top - replies[row.refutation_move_uci] > 60) problem = `refutation ${top - replies[row.refutation_move_uci]}cp short of the best reply`;
      }
    }
    checked++;
    if (problem) { bad++; console.log(`${subject} ${row.id} ${row.is_safe ? 'safe' : 'blunder'} ${row.proposed_move_san}: ${problem}`); }
  }
}
engine.close();
console.log(`${checked} rows re-checked, ${bad} problems`);
