// Cross-checks lesson sentences against the positions: "the knight on c3" must name a knight that really stands on c3
// in one of the step's positions (before, after the move, after the reply) or the scene's other positions.
// node scripts/tactics/check-text.mjs  - prints every sentence that names a piece on a square where there is none
import { readdirSync, readFileSync } from 'node:fs';
import { Chess } from 'chess.js';

const dir = 'src/lib/tactics/teach/';
const TYPES = { pawn: 'p', knight: 'n', bishop: 'b', rook: 'r', queen: 'q', king: 'k' };
const re = /\b(pawn|knight|bishop|rook|queen|king)s? (?:on|from|to) ([a-h][1-8])\b/gi;
let bad = 0, checked = 0;
for (const file of readdirSync(dir).filter((f) => f.endsWith('.json'))) {
  const data = JSON.parse(readFileSync(dir + file, 'utf8'));
  for (const [lessonId, lesson] of Object.entries(data.lessons)) {
    for (const scene of lesson.scenes) {
      // every position that appears in the scene
      const fens = scene.steps.flatMap((s) => [s.fen, s.fenAfter, s.reply?.fen].filter(Boolean));
      const boards = fens.map((f) => new Chess(f));
      const has = (type, sq) => boards.some((g) => g.get(sq)?.type === type);
      const lines = [...scene.ask, ...scene.done, ...scene.steps.flatMap((s) => [...s.text, ...s.after, s.hint ?? '', ...Object.values(s.refutations ?? {}).flatMap((r) => r.text)])];
      for (const line of lines) {
        for (const m of line.matchAll(re)) {
          checked++;
          const type = TYPES[m[1].toLowerCase()];
          if (!has(type, m[2])) { bad++; console.log(`${data.course}/${lessonId}/${scene.id}: "${line}" -> no ${m[1]} on ${m[2]}`); }
        }
      }
    }
  }
}
console.log(`\n${checked} piece-on-square mentions checked, ${bad} without a matching piece`);
