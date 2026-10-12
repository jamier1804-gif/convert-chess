import { spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';

const STOCKFISH = process.env.STOCKFISH_PATH || '/opt/homebrew/bin/stockfish';
const tracks = JSON.parse(readFileSync('static/lesson-catalog.json', 'utf8'));
const excludedTrack = 'pawn-endgame-foundations';
const courseIds = tracks.tracks
  .filter((track) => track.id !== excludedTrack)
  .flatMap((track) => track.courses.filter((course) => course.available).map((course) => course.id));

const engine = spawn(STOCKFISH, [], { stdio: ['pipe', 'pipe', 'inherit'] });
let buffer = '';
let lines = [];
let wake = null;
engine.stdout.setEncoding('utf8');
engine.stdout.on('data', (chunk) => {
  buffer += chunk;
  const split = buffer.split('\n');
  buffer = split.pop() ?? '';
  lines.push(...split);
  wake?.();
  wake = null;
});

function send(command) {
  engine.stdin.write(command + '\n');
}

async function waitFor(predicate) {
  for (;;) {
    const index = lines.findIndex(predicate);
    if (index >= 0) return lines.splice(0, index + 1);
    await new Promise((resolve) => { wake = resolve; });
  }
}

function scoreFromInfo(infoLines) {
  const scored = [...infoLines].reverse().find((line) => /\bscore (?:cp|mate) -?\d+/.test(line));
  if (!scored) return null;
  const mate = /\bscore mate (-?\d+)/.exec(scored);
  if (mate) return Math.sign(Number(mate[1])) * (100000 - Math.min(999, Math.abs(Number(mate[1]))));
  const cp = /\bscore cp (-?\d+)/.exec(scored);
  return cp ? Number(cp[1]) : null;
}

async function search(fen, searchMove = null) {
  lines = [];
  send(`position fen ${fen}`);
  send(`go nodes 6000${searchMove ? ` searchmoves ${searchMove}` : ''}`);
  const result = await waitFor((line) => line.startsWith('bestmove'));
  const bestLine = result[result.length - 1];
  return { bestMove: bestLine.split(/\s+/)[1], score: scoreFromInfo(result) };
}

send('uci');
await waitFor((line) => line === 'uciok');
send('setoption name Threads value 1');
send('setoption name Hash value 64');
send('isready');
await waitFor((line) => line === 'readyok');

const summaries = [];
for (const courseId of courseIds) {
  const course = JSON.parse(readFileSync(`content/courses/${courseId}.json`, 'utf8'));
  const anomalies = [];
  let checked = 0;
  let exactBest = 0;
  for (const line of course.lines) {
    for (const step of line.mainLine) {
      if (step.mover !== 'white') continue;
      checked += 1;
      const best = await search(step.fenBefore);
      if (best.bestMove === step.moveUci) {
        exactBest += 1;
        continue;
      }
      const chosen = await search(step.fenBefore, step.moveUci);
      // Both scores are from the side to move (White in every learner step).
      const loss = best.score == null || chosen.score == null ? null : best.score - chosen.score;
      if (loss == null || loss >= 80 || (best.score > 0 && chosen.score <= 0)) {
        anomalies.push({
          lineId: line.id,
          ply: step.ply,
          fen: step.fenBefore,
          taught: step.moveUci,
          taughtSan: step.moveSan,
          best: best.bestMove,
          bestScore: best.score,
          taughtScore: chosen.score,
          loss,
        });
      }
    }
  }
  summaries.push({ courseId, checked, exactBest, anomalies });
  process.stderr.write(`${courseId}: ${checked} checked, ${exactBest} exact best, ${anomalies.length} flagged\n`);
}

send('quit');
for (const summary of summaries) {
  console.log(`\n## ${summary.courseId}: ${summary.checked} moves, ${summary.exactBest} Stockfish first choices`);
  for (const item of summary.anomalies) {
    console.log(`${item.lineId} ply ${item.ply}: taught ${item.taughtSan} (${item.taughtScore}), best ${item.best} (${item.bestScore}), gap ${item.loss}`);
  }
}
