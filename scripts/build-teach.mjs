/**
 * build-teach.mjs
 *
 * Turns the hand-written lesson specs in scripts/tactics/lessons/<course>.mjs
 * into src/lib/tactics/teach/<course>.json, and refuses to write anything
 * Stockfish disagrees with:
 *   - the taught move is (within a small margin) the engine's best move,
 *     or, for a `flawed` move, clearly worse than the best one;
 *   - every refutation is clearly worse than the taught move and the reply
 *     shown is the engine's best answer to it;
 *   - the scripted opponent reply is a sound answer, not a blunder;
 *   - every move that is just as good as the taught one is stored as accepted,
 *     so the learner is never told a good move is wrong.
 * Step claims (`claim: 'pinKing'` and so on) are also confirmed by the pure detectors in
 * src/lib/tactics/detect.ts.
 *
 * USAGE: node scripts/build-teach.mjs <course> [depth]
 */
import { writeFileSync, mkdirSync } from 'node:fs';
import { Chess } from 'chess.js';
import { openEngine, toUci } from './tactics/engine.mjs';

const [course, depthArg = '16'] = process.argv.slice(2);
const depth = Number(depthArg);
const spec = (await import(`./tactics/lessons/${course}.mjs`)).default;

const BRUSH = { g: 'green', r: 'red', b: 'blue', y: 'yellow' };
/** Moves within this many centipawns of the best are "just as good". */
const SAME = 40;
/** A refuted or flawed move has to be at least this much worse than the best. */
const WORSE = 150;
const engine = openEngine();
const errors = [];
const fail = (where, message) => errors.push(`${where}: ${message}`);

const sanToMove = (game, san, where) => {
  const move = game.moves({ verbose: true }).find((m) => m.san === san || m.san.replace(/[+#]/g, '') === san.replace(/[+#]/g, ''));
  if (!move) { fail(where, `${san} is not legal in ${game.fen()}`); return null; }
  return move;
};
const shapes = (v = {}) => ({
  arrows: (v.arrows ?? []).map(([from, to, color]) => ({ from, to, color: BRUSH[color] })),
  squares: (v.squares ?? []).map(([square, color]) => ({ square, color: BRUSH[color] })),
  ...(v.note ? { note: v.note } : {}),
});

const out = { course: spec.course, lessons: {} };
for (const lesson of spec.lessons) {
  const scenes = [];
  for (const scene of lesson.scenes) {
    const game = new Chess(scene.fen);
    const steps = [];
    for (const [i, s] of scene.steps.entries()) {
      const where = `${lesson.id}/${scene.id}#${i + 1}`;
      const fen = game.fen();
      const scores = await engine.scoreMoves(fen, depth);
      const best = Math.max(...Object.values(scores));
      const move = sanToMove(game, s.move, where);
      if (!move) break;
      const uci = toUci(move);
      const mine = scores[uci];
      if (s.flawed) {
        if (best - mine < WORSE) fail(where, `${s.move} is meant to be a mistake but only loses ${best - mine}cp`);
      } else if (best - mine > (s.slack ?? SAME)) fail(where, `${s.move} is ${best - mine}cp worse than the best move`);
      if (s.minCp != null && mine < s.minCp) fail(where, `${s.move} scores ${mine}, wanted at least ${s.minCp}`);
      if (s.maxCp != null && mine > s.maxCp) fail(where, `${s.move} scores ${mine}, wanted at most ${s.maxCp}`);
      const accepted = s.flawed ? [] : [...new Set([uci, ...Object.entries(scores).filter(([, v]) => best - v <= SAME).map(([u]) => u)])];

      const refutations = {};
      for (const [san, r] of Object.entries(s.refute ?? {})) {
        const probe = new Chess(fen);
        const bad = sanToMove(probe, san, where);
        if (!bad) continue;
        const badUci = toUci(bad);
        if (mine - scores[badUci] < WORSE && !s.flawed) fail(where, `refuted ${san} is only ${mine - scores[badUci]}cp worse than ${s.move}`);
        if (accepted.includes(badUci)) fail(where, `refuted ${san} is also accepted as good`);
        probe.move(bad);
        let reply = null;
        if (r.reply) {
          const replyScores = await engine.scoreMoves(probe.fen(), depth);
          const top = Math.max(...Object.values(replyScores));
          const answer = sanToMove(probe, r.reply, where);
          if (answer) {
            if (top - replyScores[toUci(answer)] > SAME) fail(where, `reply ${r.reply} to ${san} is not the engine's best`);
            reply = { uci: toUci(answer), san: answer.san };
          }
        }
        refutations[badUci] = { text: r.text, ...(reply ? { reply } : {}) };
      }

      for (const [feature, color, square] of s.features ?? []) {
        const S = await import('../src/lib/strategy/detect.ts');
        const here = new Chess(fen);
        if (feature === 'worstPiece') {
          // The piece with the fewest moves of the side to move (knight, bishop, rook or queen), strictly fewer than every other.
          const rows = here.board().flat().filter((p) => p && p.color === here.turn() && 'nbrq'.includes(p.type))
            .map((p) => [p.square, here.moves({ square: p.square }).length]).sort((a, b) => a[1] - b[1]);
          if (rows[0]?.[0] !== square || (rows[1] && rows[1][1] === rows[0][1])) fail(where, `${square} is not the single least mobile piece: ${JSON.stringify(rows)}`);
        } else if (!S[feature]) fail(where, `unknown feature ${feature}`);
        else if (!S[feature](here, color).some((p) => (p.square ?? p) === square)) fail(where, `${feature}(${color}) does not include ${square} in ${fen}`);
      }
      const before = new Chess(fen);
      game.move(move);
      const fenAfter = game.fen();
      let reply = null;
      if (s.reply) {
        const replyScores = await engine.scoreMoves(fenAfter, depth);
        const top = Math.max(...Object.values(replyScores));
        const answer = sanToMove(game, s.reply, where);
        if (answer) {
          if (top - replyScores[toUci(answer)] > (s.replyMargin ?? SAME)) fail(where, `reply ${s.reply} is ${top - replyScores[toUci(answer)]}cp worse than the engine's best`);
          reply = { uci: toUci(answer), san: answer.san };
          game.move(answer);
        }
      }
      steps.push({
        fen, uci, san: move.san, text: s.text ?? [], after: s.after ?? [], visuals: shapes(s.visuals),
        ...(reply ? { reply: { ...reply, fen: game.fen() } } : {}),
        fenAfter,
        ...(s.flawed ? { flawed: true } : { accepted }),
        ...(Object.keys(refutations).length ? { refutations } : {}),
        ...(s.hint ? { hint: s.hint } : {}),
        claim: s.claim ?? (s.fork ? 'fork' : null),
      });
      console.log(`${where.padEnd(34)} ${move.san.padEnd(8)} ${String(mine).padStart(6)}cp  best ${String(best).padStart(6)}cp  accepted ${accepted.length}`);
    }
    // Claims need the line that follows the move, so they are checked once the scene is built.
    for (const [i, st] of steps.entries()) {
      if (!st.claim) { delete st.claim; continue; }
      const D = await import('../src/lib/tactics/detect.ts');
      const checks = {
        fork: D.fork(['n', 'p', 'b', 'r', 'q', 'k']), pinKing: D.pin(true), pinPiece: D.pin(false), skewer: D.skewer,
        discoveredCheck: D.discoveredCheck, discoveredAttack: D.discoveredAttack, doubleCheck: D.doubleCheck,
        removeDefender: D.removeDefender, overloaded: D.overloaded, smothered: D.smotheredMate, checkmate: D.checkmate,
        hangingPiece: D.hangingPiece, tradeUp: D.tradeUp,
      };
      const where = `${lesson.id}/${scene.id}#${i + 1}`;
      const line = ['', st.uci, st.reply?.uci, steps[i + 1]?.uci].filter((m, k) => k === 0 || m);
      if (!checks[st.claim]) fail(where, `unknown claim ${st.claim}`);
      else if (!checks[st.claim](new Chess(st.fen), line)) fail(where, `the detector does not see a ${st.claim} after ${st.san}`);
      delete st.claim;
    }
    scenes.push({ id: scene.id, role: scene.role, title: scene.title, ask: scene.ask ?? [], steps, done: scene.done ?? [] });
  }
  out.lessons[lesson.id] = { intro: lesson.intro ?? [], scenes, takeaway: lesson.takeaway ?? [] };
}
engine.close();
if (errors.length) { console.error('\nNOT WRITTEN:\n' + errors.map((e) => ' - ' + e).join('\n')); process.exit(1); }
mkdirSync('src/lib/tactics/teach', { recursive: true });
writeFileSync(`src/lib/tactics/teach/${course}.json`, JSON.stringify(out, null, 1) + '\n');
console.log(`\nWrote src/lib/tactics/teach/${course}.json`);
