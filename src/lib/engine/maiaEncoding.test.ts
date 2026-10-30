import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { Chess } from 'chess.js';
import { MAIA_MOVE_COUNT, maiaMoveIndex, maiaProbabilities, maiaTokens } from './maiaEncoding';

const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

describe('maiaMoveIndex', () => {
  it('numbers moves from-square major, a1 = 0', () => {
    expect(maiaMoveIndex('a1a1', false)).toBe(0);
    expect(maiaMoveIndex('a1b1', false)).toBe(1);
    expect(maiaMoveIndex('e2e4', false)).toBe(12 * 64 + 28);
  });

  it('reads a Black move in the flipped frame', () => {
    expect(maiaMoveIndex('e7e5', true)).toBe(maiaMoveIndex('e2e4', false));
  });

  it('puts promotions after the 64x64 block, q r b n', () => {
    expect(maiaMoveIndex('a7a8q', false)).toBe(4096);
    expect(maiaMoveIndex('a7a8n', false)).toBe(4099);
    expect(maiaMoveIndex('a7b8q', false)).toBe(4100);
    expect(maiaMoveIndex('h7h8n', false)).toBe(MAIA_MOVE_COUNT - 1);
    expect(maiaMoveIndex('b2b1r', true)).toBe(maiaMoveIndex('b7b8r', false));
  });
});

describe('maiaTokens', () => {
  it('one-hot encodes pieces by square', () => {
    const tokens = maiaTokens(START);
    expect(tokens.reduce((a, b) => a + b, 0)).toBe(32);
    expect(tokens[4 * 12 + 5]).toBe(1); // white king on e1
    expect(tokens[60 * 12 + 11]).toBe(1); // black king on e8
  });

  it('flips and recolours the board with Black to move', () => {
    const tokens = maiaTokens('4k3/8/8/8/8/8/8/R3K3 b - - 0 1');
    expect(tokens[4 * 12 + 5]).toBe(1); // the mover's king, now "white" on e1
    expect(tokens[60 * 12 + 11]).toBe(1); // the opponent's king on e8
    expect(tokens[56 * 12 + 9]).toBe(1); // the opponent's rook, a1 -> a8
  });
});

describe('maiaProbabilities', () => {
  it('softmaxes over the legal moves only', () => {
    const logits = new Float32Array(MAIA_MOVE_COUNT);
    logits[maiaMoveIndex('e2e4', false)] = 2;
    const probs = maiaProbabilities(logits, ['e2e4', 'd2d4'], false);
    expect(probs.get('e2e4')! + probs.get('d2d4')!).toBeCloseTo(1);
    expect(probs.get('e2e4')!).toBeGreaterThan(probs.get('d2d4')!);
  });
});

// The real model, when it has been fetched (scripts/fetch-maia.sh).
const MODEL = 'bin/maia3.onnx';
describe.skipIf(!existsSync(MODEL))('Maia-3 model', () => {
  async function topMove(fen: string, elo = 1500): Promise<string> {
    const ort = await import('onnxruntime-node');
    const session = await ort.InferenceSession.create(MODEL, { intraOpNumThreads: 1 });
    const out = await session.run({
      tokens: new ort.Tensor('float32', maiaTokens(fen), [1, 64, 12]),
      elo_self: new ort.Tensor('float32', Float32Array.from([elo]), [1]),
      elo_oppo: new ort.Tensor('float32', Float32Array.from([elo]), [1]),
    });
    const legal = new Chess(fen).moves({ verbose: true }).map((m) => m.from + m.to + (m.promotion ?? ''));
    const probs = maiaProbabilities(out.logits_move.data as Float32Array, legal, fen.split(' ')[1] === 'b');
    return [...probs.entries()].sort((a, b) => b[1] - a[1])[0][0];
  }

  it('finds a back-rank mate for either colour', async () => {
    expect(await topMove('6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1')).toBe('d1d8');
    expect(await topMove('3r2k1/5ppp/8/8/8/8/5PPP/6K1 b - - 0 1')).toBe('d8d1');
  });

  it('promotes a free pawn', async () => {
    expect(await topMove('8/P7/8/8/8/8/k7/4K3 w - - 0 1')).toBe('a7a8q');
    expect(await topMove('4k3/8/8/8/8/8/p7/K7 b - - 0 1')).not.toBe('a1a2');
  });
});
