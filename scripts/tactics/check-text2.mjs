// Second pass over lesson text: whose piece ("your rook on d1", "the white king on g1") and who attacks / protects / covers what.
import { readdirSync, readFileSync } from 'node:fs';
import { Chess } from 'chess.js';

const dir = 'src/lib/tactics/teach/';
const P = '(pawn|knight|bishop|rook|queen|king)';
const own = new RegExp(`\\b(your|the white|the black|white's|black's) ${P} on ([a-h][1-8])\\b`, 'gi');
const rel = new RegExp(`\\b(?:your |the (?:white |black )?|white's |black's )?${P} on ([a-h][1-8]) (attacks|protects|defends|guards|covers|takes|checks|attacked by|defended by|protected by) (?:the |your |white's |black's |both |a |an )?(?:(?:white |black )?${P} on )?([a-h][1-8])`, 'gi');
const TYPES = { pawn: 'p', knight: 'n', bishop: 'b', rook: 'r', queen: 'q', king: 'k' };
let bad = 0, checked = 0;
for (const file of readdirSync(dir).filter((f) => f.endsWith('.json'))) {
  const data = JSON.parse(readFileSync(dir + file, 'utf8'));
  for (const [lessonId, lesson] of Object.entries(data.lessons)) {
    for (const scene of lesson.scenes) {
      const fens = scene.steps.flatMap((s) => [s.fen, s.fenAfter, s.reply?.fen].filter(Boolean));
      const boards = fens.map((f) => new Chess(f));
      const learner = scene.steps[0].fen.split(' ')[1]; // side to move in the first step
      const where = `${data.course}/${lessonId}/${scene.id}`;
      for (const step of scene.steps) {
        const stepLearner = step.fen.split(' ')[1];
        const lines = [...step.text, ...step.after, step.hint ?? ''];
        for (const line of lines) {
          for (const m of line.matchAll(own)) {
            checked++;
            const who = m[1].toLowerCase();
            const colour = who === 'your' ? stepLearner : who.includes('white') ? 'w' : 'b';
            const type = TYPES[m[2].toLowerCase()];
            if (!boards.some((g) => g.get(m[3])?.type === type && g.get(m[3])?.color === colour)) { bad++; console.log(`OWNER ${where}: "${line}" -> ${m[0]} is not ${colour}`); }
          }
          for (const m of line.matchAll(rel)) {
            checked++;
            const [, t1, s1, verb, t2, s2] = m;
            const v = verb.toLowerCase();
            const pieceColour = (g) => g.get(s1)?.color;
            const ok = boards.some((g) => {
              const c = pieceColour(g);
              if (!c || g.get(s1).type !== TYPES[t1.toLowerCase()]) return false;
              if (['attacked by', 'defended by', 'protected by'].includes(v)) return false; // reversed relation, skipped
              const targetColour = g.get(s2)?.color;
              if (v === 'takes' || v === 'attacks' || v === 'checks') return g.attackers(s2, c).includes(s1);
              return g.attackers(s2, c).includes(s1); // protects / defends / guards / covers
            });
            if (!['attacked by', 'defended by', 'protected by'].includes(v) && !ok) { bad++; console.log(`RELATION ${where}: "${line}" -> ${m[0]}`); }
          }
        }
      }
    }
  }
}
console.log(`\n${checked} ownership / relation mentions checked, ${bad} flagged`);
