// Verification script for the generalized keySquareVisuals logic.
// Not part of the app; run once with `node scratch/opposition-visuals/verify.mjs`.
import { readFileSync } from 'node:fs';
import { Chess } from 'chess.js';

// --- Inline the same extraction/visual logic as src/lib/courses/lessonVisuals.ts ---
const SQUARE_PATTERN = /\b[a-h][1-8]\b/g;
function squaresIn(text) { return text.match(SQUARE_PATTERN) ?? []; }
function splitIntoSentences(text) { return text.split(/(?<=[.?!])\s+/); }

function extractNamedKeySquares(text) {
  const found = new Set();
  for (const sentence of splitIntoSentences(text)) {
    if (!/key square/i.test(sentence)) continue;
    let m = /key squares?\s+are\s+(.*)$/i.exec(sentence);
    if (m) { for (const sq of squaresIn(m[1])) found.add(sq); continue; }
    m = /key squares?\s*\(([^)]*)\)/i.exec(sentence);
    if (m) { for (const sq of squaresIn(m[1])) found.add(sq); continue; }
    m = /off\s+([a-h][1-8](?:[,\s]+(?:and|or)?\s*[a-h][1-8])*)\s*[—-]\s*this pawn'?s key squares?\s*[—-]/i.exec(sentence);
    if (m) { for (const sq of squaresIn(m[1])) found.add(sq); continue; }
    m = /key square\s+([a-h][1-8])\b/i.exec(sentence);
    if (m) found.add(m[1].toLowerCase());
  }
  return found;
}

function keySquareVisuals(line, stepIndex) {
  const step = line.mainLine[stepIndex];
  if (!step) return null;
  const named = new Set();
  for (let i = 0; i <= stepIndex; i += 1) {
    const text = line.mainLine[i].coachText;
    if (!text) continue;
    for (const sq of extractNamedKeySquares(text)) named.add(sq);
  }
  const arrow = { orig: step.moveUci.slice(0, 2), dest: step.moveUci.slice(2, 4), brush: 'g' };
  if (named.size === 0) return { arrows: [arrow], squares: [], note: '' };
  const squares = Array.from(named).sort().map((sq) => ({ square: sq, brush: 'y', fill: true }));
  return { arrows: [arrow], squares, note: 'note' };
}

// --- Load published course ---
const course = JSON.parse(readFileSync('content/courses/opposition-key-squares.json', 'utf8'));

let checkedA = 0, checkedB = 0, failuresA = [], failuresB = [];

for (const line of course.lines) {
  for (let i = 0; i < line.mainLine.length; i += 1) {
    const step = line.mainLine[i];
    if (step.mover !== 'white') continue;
    const visual = keySquareVisuals(line, i);
    if (!visual) continue;

    // (a) every highlighted square appears verbatim in the CUMULATIVE coachText
    // (up to and including this step) as part of a "key square" sentence.
    let cumulativeText = '';
    for (let j = 0; j <= i; j += 1) {
      if (line.mainLine[j].coachText) cumulativeText += ' ' + line.mainLine[j].coachText;
    }
    for (const sq of visual.squares) {
      checkedA += 1;
      // must appear as a literal token in a "key square" containing sentence
      let ok = false;
      for (const sentence of splitIntoSentences(cumulativeText)) {
        if (/key square/i.test(sentence) && squaresIn(sentence).includes(sq.square)) { ok = true; break; }
      }
      if (!ok) failuresA.push(`${line.id} step${i}: square ${sq.square} not verbatim in a key-square sentence`);
    }

    // (b) arrow orig square has a piece belonging to the side to move at fenBefore
    checkedB += 1;
    const game = new Chess(step.fenBefore);
    const piece = game.get(visual.arrows[0].orig);
    const sideToMove = game.turn(); // 'w' or 'b'
    if (!piece) failuresB.push(`${line.id} step${i}: no piece at orig ${visual.arrows[0].orig}`);
    else if (piece.color !== sideToMove) failuresB.push(`${line.id} step${i}: piece at ${visual.arrows[0].orig} is ${piece.color}, side to move is ${sideToMove}`);
  }
}

console.log(`(a) checked ${checkedA} highlighted squares against cumulative coachText: ${failuresA.length} failures`);
failuresA.forEach((f) => console.log('  FAIL:', f));
console.log(`(b) checked ${checkedB} arrows for legal orig/side-to-move: ${failuresB.length} failures`);
failuresB.forEach((f) => console.log('  FAIL:', f));

// Dump full per-line summary for manual review
console.log('\n--- Per-line visuals summary ---');
for (const line of course.lines) {
  console.log(`\n${line.id}`);
  for (let i = 0; i < line.mainLine.length; i += 1) {
    const step = line.mainLine[i];
    if (step.mover !== 'white') continue;
    const visual = keySquareVisuals(line, i);
    console.log(`  step${i} (${step.moveSan}): arrow=${visual.arrows[0].orig}->${visual.arrows[0].dest} squares=[${visual.squares.map((s) => s.square).join(',')}]`);
  }
}
