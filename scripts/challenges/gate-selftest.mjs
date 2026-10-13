// Self-test for the challenge gate: feeds build-lesson-challenges.mjs
// deliberately broken specs (illegal positions, false verdicts, refutations
// that don't punish, positions the lesson rule does not decide, false copy
// claims). Every one must be rejected.
// Run after changing the gate: npm run check-lesson-challenge-gate
import spec from './specs/pawn-endgame-fundamentals.mjs';
import advanced from './specs/advanced-pawn-endgames.mjs';
import queens from './specs/queen-vs-pawn-endgames.mjs';
import rooks from './specs/rook-endgames.mjs';
import mates from './specs/basic-checkmates.mjs';
import { buildCourse } from './build-lesson-challenges.mjs';
import { setTablebaseBackend, quitTablebase, saveTbCache } from '../courses/lib/tablebase.mjs';
setTablebaseBackend('local');
const clone = () => structuredClone(spec);
const item = (s, lesson, id) => s.challenges.find((c) => c.lessonId === lesson).items.find((i) => i.id === id);
const SQ = 'rule-of-the-square-box', OP = 'opposition-white-to-move', DO = 'distant-opposition-1', BT = 'pawn-breakthroughs',
  PP = 'creating-passed-pawn-1', PR = 'promoting-passed-pawn-1', RACE = 'pawn-race-1';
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
  'distant-opposition drill held by the direct opposition': (s) => {
    const it = item(s, DO, 'hold-from-afar'); it.fen = '8/2k5/8/8/2K5/2P5/8/8 b - - 0 1'; it.claims = [];
  },
  'breakthrough drill that also wins without a sacrifice': (s) => { item(s, BT, 'break-through').fen = '8/4p3/8/3PP3/8/8/8/K6k w - - 0 1'; item(s, BT, 'break-through').claims = []; },
  'majority drill where a passed pawn already exists': (s) => { item(s, PP, 'guard-first').fen = '8/8/7k/8/5p2/8/6PP/7K w - - 0 1'; item(s, PP, 'guard-first').claims = []; },
  'king-first drill where pushing also wins': (s) => { item(s, PR, 'escort').fen = '8/8/8/3P4/8/2K5/8/k7 w - - 0 1'; item(s, PR, 'escort').claims = []; },
  'race drill where a king can catch the pawn': (s) => { item(s, RACE, 'race-in-time').fen = '8/8/2P2k2/8/8/7p/8/6K1 w - - 0 1'; item(s, RACE, 'race-in-time').claims = []; },
  'false check claim': (s) => { item(s, RACE, 'queen-with-check').claims.push({ line: ['b5b6'], side: 'white', check: true }); },
  'lesson id typo': (s) => { s.challenges[0].lessonId = 'rule-of-the-sqaure'; },
};
// Each Advanced Pawn Endgames check, run against another lesson's drill: a
// position that doesn't match the lesson must be rejected.
const adv = () => structuredClone(advanced);
const advItem = (s, lesson, id) => s.challenges.find((c) => c.lessonId === lesson).items.find((i) => i.id === id);
const swap = (lesson, id, concept) => (s) => { const it = advItem(s, lesson, id); it.concept = concept; it.claims = []; };
const advancedCases = {
  'kp-defence check on an outflanking win': swap('outflank-round-1', 'go-round-and-win', 'kp-defence'),
  'outflank check on a sixth-rank win': swap('king-sixth-1', 'sixth-and-home', 'outflank'),
  'sixth-rank check on a body-checking win': swap('shoulder-check-1', 'shoulder-and-run', 'sixth-rank'),
  'zugzwang check on a breakthrough-free race to the corner': swap('rook-pawn-draws-1', 'race-to-the-corner', 'zugzwang'),
  'shoulder check on a related-squares win': swap('corresponding-squares-1', 'related-and-home', 'shoulder'),
  'connected check on a triangulation win': swap('triangulation-tempo-1', 'lose-a-move', 'connected'),
  'corner check on a kp-defence hold': swap('pawn-draws-1', 'get-in-front', 'corner'),
  'reti check on a rook-pawn hold': swap('rook-pawn-draws-1', 'race-to-the-corner', 'reti'),
  'triangle that does not come back': (s) => { advItem(s, 'triangulation-tempo-1', 'lose-a-move').triangle = ['g3g4', 'e3d4', 'g4h3', 'd4e3', 'h3h4']; },
};

// The later courses' checks, each run against a drill from another lesson.
const crossCases = [
  ['queen-vs-pawn check on a rook-pawn stalemate hold', queens, 'queen-rook-pawn-1', 'into-the-corner', 'queen-vs-pawn'],
  ['queen-stalemate check on a runaway-pawn win', queens, 'queen-pawn-1', 'win-the-pawn', 'queen-stalemate'],
  ['philidor check on a seventh-rank hold', rooks, 'rook-seventh-1', 'shuffle', 'philidor'],
  ['rook-in-front check on a Philidor hold', rooks, 'rook-philidor-1', 'philidor-draw', 'rook-in-front'],
  ['back-rank check on a Lucena win', rooks, 'rook-lucena-1', 'lucena-win', 'back-rank'],
  ['lucena check on a back-rank hold', rooks, 'rook-passive-1', 'passive-holds', 'lucena'],
  ['mate-pattern check on a Lucena win', rooks, 'rook-lucena-1', 'lucena-win', 'mate-pattern'],
  ['mate-pattern material mismatch', mates, 'queen-shrink-the-box', 'q-mate-rush', 'mate-pattern', { material: 'R' }],
  ['queen-box pattern claimed for a non-box move', mates, 'queen-shrink-the-box', 'q-knight-away', 'mate-pattern', { proposedMove: 'd1d2' }],
];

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
for (const [name, mutate] of Object.entries(advancedCases)) {
  const s = adv(); mutate(s);
  let errors;
  try { ({ errors } = await buildCourse(s)); } catch (e) { errors = [`threw: ${e.message.split('\n')[0]}`]; }
  const caught = errors.length > 0;
  if (!caught) ok = false;
  console.log(`${caught ? 'REJECTED' : 'MISSED  '}  ${name}${errors.slice(0, 2).map((e) => `\n            ↳ ${e}`).join('')}`);
}
for (const [name, base, lesson, id, concept, extra] of crossCases) {
  const s = structuredClone(base);
  const it = s.challenges.find((c) => c.lessonId === lesson).items.find((i) => i.id === id);
  Object.assign(it, { concept, claims: [] }, extra ?? {});
  let errors;
  try { ({ errors } = await buildCourse(s)); } catch (e) { errors = [`threw: ${e.message.split('\n')[0]}`]; }
  const caught = errors.length > 0;
  if (!caught) ok = false;
  console.log(`${caught ? 'REJECTED' : 'MISSED  '}  ${name}${errors.slice(0, 2).map((e) => `\n            ↳ ${e}`).join('')}`);
}
saveTbCache(); quitTablebase();
process.exitCode = ok ? 0 : 1;
