// Runs the Maia model for src/lib/server/maia.ts in its own process, so a
// native crash inside onnxruntime can only end this process, never the
// website. (onnxruntime-node 1.24+ segfaulted on Render's Linux at load.)
//
// Usage: node scripts/maia-server.mjs <model.onnx>
// One JSON object per line on stdin:
//   { id, pieces: [indexes of the 1s in the (64, 12) board], elo, moves: [logit indexes] }
// One reply per line on stdout: { id, logits: [one per requested index] } or { id, error }.
// Requests are answered in order, one at a time.

import { createInterface } from 'node:readline';
import ort from 'onnxruntime-node';

const session = await ort.InferenceSession.create(process.argv[2], { intraOpNumThreads: 1, interOpNumThreads: 1 });

async function answer(line) {
  let request;
  try {
    request = JSON.parse(line);
    const board = new Float32Array(64 * 12);
    for (const index of request.pieces) board[index] = 1;
    const output = await session.run({
      tokens: new ort.Tensor('float32', board, [1, 64, 12]),
      elo_self: new ort.Tensor('float32', Float32Array.from([request.elo]), [1]),
      elo_oppo: new ort.Tensor('float32', Float32Array.from([request.elo]), [1]),
    });
    const logits = output.logits_move.data;
    return { id: request.id, logits: request.moves.map((index) => logits[index]) };
  } catch (error) {
    return { id: request?.id ?? null, error: error instanceof Error ? error.message : String(error) };
  }
}

let queue = Promise.resolve();
createInterface({ input: process.stdin }).on('line', (line) => {
  queue = queue.then(async () => process.stdout.write(`${JSON.stringify(await answer(line))}\n`));
});
