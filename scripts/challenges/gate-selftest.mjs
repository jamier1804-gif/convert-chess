// Self-test for the challenge gate: feeds build-lesson-challenges.mjs
// deliberately broken specs (illegal positions, false verdicts, refutations
// that don't punish, positions the lesson rule does not decide, false copy
// claims). Every one must be rejected.
// Run after changing the gate: npm run check-lesson-challenge-gate
import spec from './specs/pawn-endgame-fundamentals.mjs';
import { buildCourse } from './build-lesson-challenges.mjs';
import { setTablebaseBackend, quitTablebase, saveTbCache } from '../courses/lib/tablebase.mjs';
setTablebaseBackend('local');
const clone = () => structuredClone(spec);
const item = (s, lesson, id) => s.challenges.find((c) => c.lessonId === lesson).items.find((i) => i.id === id);
const SQ = 'rule-of-the-square-box', OP = 'opposition-white-to-move';
const cases = {
  'illegal: kings adjacent': (s) => { item(s, SQ, 'run').fen = '8/8/8/6k1/1P4K1/8/8/8 w - - 0 1'; },
  'garbled FEN': (s) => { item(s, SQ, 'run').fen = '8/8/8/6k1/1P6/8/8 w - - 0 1'; },
  'blunder labelled safe': (s) => { item(s, SQ, 'too-slow').expect = 'safe'; },
  'safe move labelled blunder': (s) => { item(s, SQ, 'too-slow').proposedMove = 'b2b4'; },
  'refutation that does not punish': (s) => { item(s, SQ, 'too-slow').refutationSolution = 'h4h5'; },
  'attacking king decides it (Ka1)': (s) => { item(s, SQ, 'too-slow').fen = '8/8/8/8/7k/8/1P6/K7 w - - 0 1'; },
  'square not the deciding factor (White king escorts the pawn)': (s) => {
    const it = item(s, SQ, 'run'); it.fen = '8/8/4k3/K7/1P6/8/8/8 w - - 0 1'; it.claims = [];
  },
  'false claim in copy': (s) => { item(s, SQ, 'run').claims.push({ line: ['h1g2'], side: 'white', result: 'win' }); },
  'hold drill that can be held without the opposition': (s) => { item(s, OP, 'hold-the-opposition').fen = '8/8/3k4/8/8/8/3P4/3K4 b - - 0 1'; },
  'convert drill that is only a draw': (s) => { item(s, OP, 'win-with-the-opposition').fen = '8/8/3k4/8/3K4/3P4/8/8 w - - 0 1'; },
  'hold drill that is already lost': (s) => { item(s, OP, 'hold-the-opposition').fen = '8/5k2/8/5K2/5P2/8/8/8 b - - 0 1'; },
  'lesson id typo': (s) => { s.challenges[0].lessonId = 'rule-of-the-sqaure'; },
};
let ok = true;
const base = await buildCourse(clone());
console.log(`baseline: ${base.errors.length} errors`);
for (const [name, mutate] of Object.entries(cases)) {
  const s = clone(); mutate(s);
  let errors;
  try { ({ errors } = await buildCourse(s)); } catch (e) { errors = [`threw: ${e.message.split('\n')[0]}`]; }
  const caught = errors.length > 0;
  if (!caught) ok = false;
  console.log(`${caught ? 'REJECTED' : 'MISSED  '}  ${name}${errors.map((e) => `\n            ↳ ${e}`).join('')}`);
}
saveTbCache(); quitTablebase();
process.exitCode = ok ? 0 : 1;
