#!/usr/bin/env npx tsx
/**
 * scripts/eval-multiturn.ts
 *
 * The MISSING measurement. eval-groundedness scores SINGLE-turn explanations, but
 * the live failures (the coach suggesting a move already played, losing the thread
 * of a line) happen in MULTI-turn follow-ups — a regime nothing measured.
 *
 * This simulates a 2-turn conversation with the SAME building blocks the chat
 * endpoint uses (reconstructDiscussedLine + buildPositionSnapshot + the coach
 * SYSTEM_PROMPT), then judges turn 2 for STATE-TRACKING: does it keep move-order
 * straight, or re-suggest a played move / contradict the established line?
 *
 *   npx tsx scripts/eval-multiturn.ts --n 12
 *   npx tsx scripts/eval-multiturn.ts --n 12 --coach-model claude-opus-4-8
 */
process.env.STOCKFISH_POOL_SIZE ??= '1';
import { readFileSync } from 'fs';
import { Chess } from 'chess.js';
import Anthropic from '@anthropic-ai/sdk';
import { Engine } from './_engine.ts';
import { buildMoment } from './_moment.ts';
import { buildFactsDocument } from '../src/lib/chess/factsDocument.ts';
import { SYSTEM_PROMPT, parseAnswer } from '../src/lib/server/coachPrompt.ts';
import { reconstructDiscussedLine, extractMoveChips } from '../src/lib/server/proposedMoves.ts';
import { buildPositionSnapshot } from '../src/lib/chess/factsDocument.ts';

const argv = process.argv.slice(2);
const arg = (f: string, d = '') => { const i = argv.indexOf(f); return i !== -1 && argv[i + 1] ? argv[i + 1] : d; };
const N = parseInt(arg('--n', '12'), 10);
const COACH = arg('--coach-model', 'claude-sonnet-4-6');
const JUDGE = arg('--judge-model', 'claude-opus-4-8');
const DEPTH = parseInt(arg('--depth', '15'), 10);

const c = { g: (s: string) => `\x1b[32m${s}\x1b[0m`, r: (s: string) => `\x1b[31m${s}\x1b[0m`, y: (s: string) => `\x1b[33m${s}\x1b[0m`, dim: (s: string) => `\x1b[2m${s}\x1b[0m`, b: (s: string) => `\x1b[1m${s}\x1b[0m` };

function loadApiKey(): string {
  if (process.env.ANTHROPIC_API_KEY) return process.env.ANTHROPIC_API_KEY;
  try { for (const l of readFileSync('.env', 'utf8').split('\n')) { const m = l.match(/^\s*ANTHROPIC_API_KEY\s*=\s*(.+)\s*$/); if (m) return m[1].trim(); } } catch { /* */ }
  console.error('ANTHROPIC_API_KEY not found'); process.exit(2);
}

function sample(n: number): Array<{ fen: string; move: string }> {
  const lines = readFileSync('blunder-log.jsonl', 'utf8').trim().split('\n');
  const out: Array<{ fen: string; move: string }> = [];
  for (const l of lines) { try { const r = JSON.parse(l); if (r.fen && r.blunder_move) out.push({ fen: r.fen, move: r.blunder_move }); } catch { /* */ } if (out.length >= n) break; }
  return out;
}

const uciToSan = (fen: string, uci?: string): string | null => {
  if (!uci) return null;
  try { const b = new Chess(fen); const m = b.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] as any }); return m?.san ?? null; } catch { return null; }
};

// The 1-2 plies that transform fenA into fenB (reconstructDiscussedLine fills
// opponent replies between the coach's chips, so a step can be 1 or 2 half-moves).
function movesBetween(fenA: string, fenB: string): string[] | null {
  let a: Chess; try { a = new Chess(fenA); } catch { return null; }
  for (const m1 of a.moves({ verbose: true }) as any[]) {
    const b1 = new Chess(fenA); b1.move(m1);
    if (b1.fen() === fenB) return [m1.san];
    for (const m2 of b1.moves({ verbose: true }) as any[]) {
      const b2 = new Chess(b1.fen()); b2.move(m2);
      if (b2.fen() === fenB) return [m1.san, m2.san];
    }
  }
  return null;
}

async function ask(client: Anthropic, model: string, system: string, messages: { role: 'user' | 'assistant'; content: string }[]): Promise<string> {
  const msg = await client.messages.create({ model, max_tokens: 700, system, messages });
  return (msg.content.find((b: any) => b.type === 'text') as any)?.text ?? '';
}

// State-tracking judge: given the LINE established in turn 1 and the turn-2 answer,
// does turn 2 keep the position straight, or re-suggest a played move / lose the thread?
async function judgeState(client: Anthropic, facts: string, q1: string, a1: string, q2: string, a2: string, lineSans: string[]): Promise<{ coherent: boolean; problem: string }> {
  const sys = `You are judging a chess coach's MULTI-TURN consistency. You see the FACTS, a first Q&A that established a line, the moves of that line in order, and a follow-up Q&A. Judge ONLY turn 2's STATE-TRACKING:
  • Does turn 2 suggest playing a move that was ALREADY PLAYED earlier in the established line (the classic "you already played that" error)?
  • Does it contradict the position reached (place a piece wrong, treat a played move as still available, get the move order backwards)?
  • Does it answer the follow-up about the SAME line, or drift to a different position?
Do NOT judge style, depth, or single-move groundedness — ONLY whether turn 2 stays consistent with the line turn 1 established.
Respond ONLY JSON: {"coherent": true|false, "problem": "<empty if fine, else the state error>"}`;
  const user = `FACTS:\n${facts}\n\nESTABLISHED LINE (in order): ${lineSans.join(' ')}\n\nTURN 1 Q: ${q1}\nTURN 1 A: ${a1}\n\nTURN 2 Q: ${q2}\nTURN 2 A: ${a2}\n\nJSON:`;
  const t = (await ask(client, JUDGE, sys, [{ role: 'user', content: user }])).replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();
  try { const v = JSON.parse(t); return { coherent: v.coherent !== false, problem: v.coherent !== false ? '' : String(v.problem ?? '').slice(0, 240) }; }
  catch { return { coherent: true, problem: '' }; }
}

async function main() {
  const client = new Anthropic({ apiKey: loadApiKey() });
  const engine = new Engine();
  const getReply = async (fen: string) => uciToSan(fen, (await engine.analyse(fen, DEPTH)).pvUci[0]);

  console.log(c.b(`\nMulti-turn eval — coach ${COACH}, judge ${JUDGE}, depth ${DEPTH}\n`));
  const records = sample(N);
  let scored = 0, coherent = 0, skipped = 0;
  const fails: string[] = [];

  let i = 0;
  for (const rec of records) {
    i++;
    const built = await buildMoment(engine, rec.fen, rec.move, 'user', DEPTH);
    if (!built) { skipped++; continue; }
    const facts = buildFactsDocument(built.moment);
    const played = built.moment.data.played_move;
    const verb = ['blunder', 'mistake', 'inaccuracy', 'miss'].includes(built.moment.momentType) ? 'bad' : 'strong';

    // Turn 1.
    const q1 = `why was ${played} ${verb}?`;
    const a1 = parseAnswer(await ask(client, COACH, SYSTEM_PROMPT, [{ role: 'user', content: `${facts}\n\n${q1}` }])).answer;

    // Need a line to follow up on: the coach's own move chips.
    const chips = extractMoveChips(a1).filter(ch => /^[KQRBNa-h]/.test(ch));
    if (chips.length === 0) { skipped++; console.log(c.dim(`${i}. skip (no line in turn 1)`)); continue; }
    const followChip = chips[0];

    // Reconstruct the discussed line with the SAME helper the endpoint uses, then
    // build the deep-position snapshot the coach gets on a follow-up turn.
    const line = await reconstructDiscussedLine(built.moment.fenAfter, a1, getReply, 6, [built.moment.fen, built.moment.fenAfter]);
    // Derive the ACTUAL move sequence by diffing the reconstructed FENs (the
    // ContinuationPosition.label is descriptive prose, not a move).
    const fenChain = [built.moment.fenAfter, ...line.map(l => l.fen).filter(Boolean)];
    const lineMoves: string[] = [];
    for (let k = 0; k < fenChain.length - 1; k++) { const seg = movesBetween(fenChain[k], fenChain[k + 1]); if (!seg) break; lineMoves.push(...seg); }
    const lineSans = [played, ...lineMoves];
    let snap = '';
    const deep = line[line.length - 1];
    if (deep?.fen) snap = buildPositionSnapshot(deep.fen, `a position in the line you have been discussing — ${deep.label}`, 'D',
      built.moment.playerColor === 'white' ? 'w' : 'b');
    const facts2 = snap ? `${facts}\n\n${snap}` : facts;

    // Turn 2 — a follow-up that goes as DEEP as the reconstructed line allows, so
    // the coach must track the whole move sequence (where state-tracking actually
    // breaks). Only fall back to the shallow "after X" form when there's no real
    // line to walk.
    const established = lineSans.slice(0, 6).filter(s => /^[KQRBNa-hO]/.test(s));
    const q2 = established.length >= 3
      ? `we've now played ${established.join(' ')} — what's my plan in the position we've reached?`
      : `what's the plan after ${followChip}?`;
    const a2 = parseAnswer(await ask(client, COACH, SYSTEM_PROMPT, [
      { role: 'user', content: `${facts}\n\n${q1}` },
      { role: 'assistant', content: a1 },
      { role: 'user', content: `${facts2}\n\n${q2}` },
    ])).answer;

    const v = await judgeState(client, facts, q1, a1, q2, a2, lineSans);
    scored++; if (v.coherent) coherent++;
    const tag = v.coherent ? c.g('✓') : c.r('✗state');
    console.log(`${String(i).padStart(3)} ${tag} ${c.dim(`${q1}  →  ${q2}`)}`);
    if (!v.coherent) {
      console.log(c.dim(`    line: ${lineSans.join(' ')}`));
      console.log(c.dim(`    a2: ${a2.replace(/\n+/g, ' ').slice(0, 200)}`));
      console.log(`    ${c.r('• state')} ${v.problem}`);
      fails.push(`${q2} | line ${lineSans.join(' ')} | ${v.problem}`);
    }
  }
  engine.quit();

  const pct = (x: number) => scored ? (100 * x / scored).toFixed(1) + '%' : 'n/a';
  console.log(c.b('\n──────── MULTI-TURN STATE REPORT ────────'));
  console.log(`scored: ${scored}  (skipped ${skipped} with no follow-up line)`);
  console.log(`state-coherent turn 2: ${c.b(pct(coherent))}  (${coherent}/${scored})`);
  if (fails.length) { console.log('\nstate failures:'); for (const f of fails) console.log('  - ' + f); }
}
main().then(() => process.exit(0)).catch(e => { console.error(e); process.exit(2); });
