// Guards the Puzzle Rush "ready screen" fix: the run clock must only start
// once the player presses Start, not on page load. A reactive block already
// auto-calls beginCountdown() as soon as the drills load, so the guarantee
// has to live inside beginCountdown() itself — it must hand off to a 'ready'
// phase instead of starting the game, while the first-move charge (which is
// what the server's session token timing relies on) still fires normally.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const sourcePath = fileURLToPath(new URL('./TimeTrial.svelte', import.meta.url));
const source = readFileSync(sourcePath, 'utf-8');

function functionBody(fnSignature: string): string {
  const start = source.indexOf(fnSignature);
  if (start === -1) throw new Error(`could not find ${fnSignature} in TimeTrial.svelte`);
  const braceStart = source.indexOf('{', start);
  let depth = 0;
  for (let i = braceStart; i < source.length; i++) {
    if (source[i] === '{') depth++;
    if (source[i] === '}') {
      depth--;
      if (depth === 0) return source.slice(braceStart, i + 1);
    }
  }
  throw new Error(`unterminated body for ${fnSignature}`);
}

describe('TimeTrial ready-screen guard', () => {
  it('beginCountdown hands off to the ready phase instead of starting the game directly', () => {
    expect(functionBody('async function beginCountdown')).not.toContain('startGame(');
  });

  it('declares a ready phase', () => {
    expect(source).toContain("phase = 'ready'");
  });

  it('still charges the run on the first move', () => {
    expect(functionBody('function onUserMove')).toContain('chargeRunOnFirstMove()');
  });
});
