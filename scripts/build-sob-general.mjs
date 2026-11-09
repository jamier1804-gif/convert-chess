/**
 * build-sob-general.mjs
 *
 * Builds the Safe or Blunder positions for Tactics, Openings and Strategy: static/pools/sob/<subject>.json, in the same row
 * shape as the endgame drills (safe_or_blunder_drills), so the game page plays them the same way.
 *
 * Each row is a real position from the verified puzzle sets (static/pools/tactics), with a move proposed to the player:
 *   - SAFE: the puzzle's own solution move, which Stockfish confirms is within 40cp of the best move;
 *   - BLUNDER: a tempting move that Stockfish confirms loses at least 250cp, with the refutation being the engine's clear best
 *     reply (the player has to find it to score).
 * Which of the two a position gets is fixed by its id, so a rebuild changes nothing without reason.
 *
 * USAGE: node scripts/build-sob-general.mjs [subject ...]   (needs `stockfish` on the PATH; ~10 min per subject)
 */
import { readdirSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { Chess } from 'chess.js';
import { openEngine } from './tactics/engine.mjs';

const POOLS = 'static/pools/tactics';
const OUT = 'static/pools/sob';
const DEPTH = 12;
const PER_BAND = 70;
const BAND_FROM = 600, BAND_TO = 1900, BAND = 200;
const BLUNDER_LOSS = 250, SAFE_SLACK = 40, REFUTATION_GAP = 50;

const SUBJECTS = {
  tactics: (id) => !/^(opening-|open-|strat-)/.test(id),
  openings: (id) => /^(opening-|open-)/.test(id),
  strategy: (id) => id.startsWith('strat-'),
};
/** Lichess-style pattern tags the game page already words ("You missed a fork."). */
const TAG = (id) => id.startsWith('fork-') ? 'fork' : id.startsWith('pin-') ? 'pin' : id === 'skewer' ? 'skewer'
  : id.startsWith('discovered-') || id === 'double-check' ? 'discoveredAttack' : id === 'remove-defender' ? 'removeTheDefender'
  : id.startsWith('strat-') ? 'quietMove' : 'tactic';
const VALUE = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
const hash = (text) => [...text].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
const uciOf = (m) => m.from + m.to + (m.promotion ?? '');

function pickBlunder(game, scores, best, solution) {
  const moves = game.moves({ verbose: true });
  const candidates = moves
    .map((m) => ({ m, loss: best - scores[uciOf(m)] }))
    .filter(({ m, loss }) => uciOf(m) !== solution && loss >= BLUNDER_LOSS && loss <= 1500);
  // The tempting ones first: a capture, then a check, then anything; among those, the mildest (least obvious) loss.
  const temptation = ({ m }) => (m.captured ? 3 : 0) + (m.san.includes('+') ? 2 : 0) + (VALUE[m.piece] >= 3 ? 1 : 0);
  candidates.sort((a, b) => temptation(b) - temptation(a) || a.loss - b.loss);
  return candidates;
}

async function buildSubject(subject) {
  const engine = openEngine();
  const puzzles = [];
  for (const file of readdirSync(POOLS).filter((f) => f.endsWith('.json') && SUBJECTS[subject](f.replace('.json', '')))) {
    const id = file.replace('.json', '');
    for (const p of JSON.parse(readFileSync(`${POOLS}/${file}`, 'utf8')).puzzles) puzzles.push({ ...p, pool: id });
  }
  // The same puzzle can sit in several pools: once is enough. Spread across rating bands.
  const seen = new Set();
  const unique = puzzles.filter((p) => !seen.has(p.id) && seen.add(p.id));
  const byBand = new Map();
  for (const p of unique) {
    const band = Math.min(BAND_TO, Math.max(BAND_FROM, Math.floor(p.rating / BAND) * BAND));
    byBand.set(band, [...(byBand.get(band) ?? []), p]);
  }
  const chosen = [...byBand.values()].flatMap((list) => list.sort((a, b) => hash(a.id) - hash(b.id)).slice(0, PER_BAND * 2));

  const rows = [];
  const counts = new Map();
  let n = 0;
  for (const p of chosen) {
    const band = Math.min(BAND_TO, Math.max(BAND_FROM, Math.floor(p.rating / BAND) * BAND));
    if ((counts.get(band) ?? 0) >= PER_BAND) continue;
    const game = new Chess(p.fen);
    try { game.move({ from: p.moves[0].slice(0, 2), to: p.moves[0].slice(2, 4), promotion: p.moves[0][4] }); } catch { continue; }
    const fen = game.fen();
    const solution = p.moves[1];
    const scores = await engine.scoreMoves(fen, DEPTH);
    const best = Math.max(...Object.values(scores));
    if (scores[solution] === undefined || best - scores[solution] > SAFE_SLACK) continue;
    const solutionSan = game.moves({ verbose: true }).find((m) => uciOf(m) === solution)?.san;
    const wantSafe = hash(p.id) % 2 === 0;
    let row = null;
    if (wantSafe) {
      row = { fen, uci: solution, san: solutionSan, safe: true, refutation: null };
    } else {
      for (const { m } of pickBlunder(game, scores, best, solution).slice(0, 8)) {
        const after = new Chess(fen);
        after.move(m);
        if (after.isGameOver()) continue;
        const replies = await engine.scoreMoves(after.fen(), DEPTH);
        const ranked = Object.entries(replies).sort((a, b) => b[1] - a[1]);
        // The refutation has to be a clear best reply that really wins what the blunder gave away.
        if (ranked.length > 1 && ranked[0][1] - ranked[1][1] < REFUTATION_GAP) continue;
        if (-ranked[0][1] > scores[solution] - BLUNDER_LOSS + SAFE_SLACK) continue;
        const reply = after.moves({ verbose: true }).find((r) => uciOf(r) === ranked[0][0]);
        row = { fen, uci: uciOf(m), san: m.san, safe: false, refutation: { uci: ranked[0][0], san: reply.san } };
        break;
      }
    }
    if (!row) continue;
    counts.set(band, (counts.get(band) ?? 0) + 1);
    rows.push({
      id: 20_000_000 + (subject === 'tactics' ? 0 : subject === 'openings' ? 100_000 : 200_000) + n++,
      theme: subject, level: Math.min(2000, Math.max(1000, Math.round(p.rating / 200) * 200)),
      fen: row.fen, proposed_move_uci: row.uci, proposed_move_san: row.san, is_safe: row.safe,
      refutation_move_uci: row.refutation?.uci ?? null, refutation_move_san: row.refutation?.san ?? null,
      pattern_tag: TAG(p.pool), difficulty: p.rating, continuation_moves_uci: null, endgame_category: null,
    });
    if (rows.length % 25 === 0) console.log(`${subject}: ${rows.length} rows`);
  }
  engine.close();
  rows.sort((a, b) => a.difficulty - b.difficulty);
  mkdirSync(OUT, { recursive: true });
  writeFileSync(`${OUT}/${subject}.json`, JSON.stringify(rows));
  const safe = rows.filter((r) => r.is_safe).length;
  console.log(`${subject}: wrote ${rows.length} rows (${safe} safe, ${rows.length - safe} blunders) to ${OUT}/${subject}.json`);
}

const wanted = process.argv.slice(2).filter((s) => SUBJECTS[s]);
await Promise.all((wanted.length ? wanted : Object.keys(SUBJECTS)).map(buildSubject));
