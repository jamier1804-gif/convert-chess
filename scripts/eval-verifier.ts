#!/usr/bin/env npx tsx
/**
 * scripts/eval-verifier.ts
 *
 * Offline tuning loop for the gate's cheap Haiku VERIFIER. Loads a labeled
 * corpus (from `eval-groundedness.ts --out … `, the `corpus` field: each answer
 * tagged grounded/not by the strong judge), rebuilds the facts locally (engine,
 * free), and runs a candidate Haiku verify prompt over every answer — then
 * scores PRECISION (of what it flagged, how much was truly bad) and RECALL (of
 * the truly-bad, how much it caught) against the labels. Only cost is the Haiku
 * calls (~$0.004 each), so prompt variants are cheap to compare.
 *
 *   npx tsx scripts/eval-verifier.ts --corpus runs/corpus20.json --prompt baseline
 *   npx tsx scripts/eval-verifier.ts --corpus runs/corpus20.json --prompt tuned
 */
process.env.STOCKFISH_POOL_SIZE ??= '1';

import { readFileSync } from 'fs';
import Anthropic from '@anthropic-ai/sdk';
import { Engine } from './_engine.ts';
import { buildMoment } from './_moment.ts';
import { buildFactsDocument } from '../src/lib/chess/factsDocument.ts';

const argv = process.argv.slice(2);
const arg = (f: string, d = '') => { const i = argv.indexOf(f); return i !== -1 && argv[i + 1] ? argv[i + 1] : d; };
const CORPUS = arg('--corpus', 'runs/corpus20.json');
const WHICH = arg('--prompt', 'baseline');
const MODEL = arg('--verify-model', 'claude-haiku-4-5-20251001');
const DEPTH = parseInt(arg('--depth', '16'), 10);

function key(): string {
  if (process.env.ANTHROPIC_API_KEY) return process.env.ANTHROPIC_API_KEY;
  for (const l of readFileSync('.env', 'utf8').split('\n')) { const m = l.match(/^\s*ANTHROPIC_API_KEY\s*=\s*(.+)\s*$/); if (m) return m[1].trim().replace(/^["']|["']$/g, ''); }
  process.exit(2);
}

// BASELINE = the current production verify prompt (groundednessGate.ts).
const BASELINE = `You are a strict, fair chess fact-checker. You are given a FACTS DOCUMENT (ground truth about a chess position, computed by a chess engine) and a COACH'S ANSWER written for a beginner. The coach may ONLY assert chess facts supported by the FACTS DOCUMENT.

Flag every chess claim in the answer that is NOT supported by, or that CONTRADICTS, the facts. Common violations: a "fork" the facts call not-a-true-fork; a piece called "free"/"hanging"/"won" the facts say is defended or only under PRESSURE (opponent to move can save it); a piece called "unpinned" the facts say is pinned; inventing attacks/pieces/moves/lines; overstating material; wrong side-to-move or eval.

Do NOT flag: paraphrase, plain-language simplification, translating evals into words, tone, omissions, or claims that ARE supported.

Respond ONLY JSON: {"grounded": true|false, "violations": [{"claim":"..","problem":".."}]}.`;

// TUNED = bias toward grounded; only flag a DIRECT contradiction you can cite.
const TUNED = `You are a careful, FAIR chess fact-checker. You are given a FACTS DOCUMENT (engine ground truth) and a COACH'S ANSWER for a beginner. Your ONLY job is to catch claims that DIRECTLY CONTRADICT the facts — not to nitpick.

Flag a claim ONLY when you can quote the SPECIFIC fact in the document that it contradicts (put that fact in "problem"). Real violations look like: calling a move a "fork" when the facts literally say "not a true fork"; calling a piece "free"/"hanging"/"won" when the facts say it is defended or "PRESSURE, not free"; "unpinned" when the facts say pinned; naming a piece on a square the piece list doesn't have; a move/line not in the facts; a material/eval claim the facts contradict.

Treat as GROUNDED (do NOT flag): paraphrase, simplification, plain-language eval ("slightly better"), tone/encouragement, anything merely not mentioned, correct conditionals ("if it were your turn, it'd be free, but it's not"), and reasonable positional commentary consistent with the facts. When you are unsure whether something is supported, mark it GROUNDED. Err strongly toward grounded — a missed nitpick is fine, a false alarm is not.

Respond ONLY JSON: {"grounded": true|false, "violations": [{"claim":"..","problem":"<the exact fact it contradicts>"}]}.`;

// RECALL = target the actual miss pattern (subtle/buried material overstatements
// inside long answers). Force a per-claim sweep against the SEE/threat-map.
const RECALL = `You are a strict, thorough chess fact-checker. You are given a FACTS DOCUMENT (engine ground truth) and a COACH'S ANSWER. Find every claim the facts do NOT support — answers are often LONG and bury ONE bad claim among correct ones, so check EACH claim separately; do not stop at the first.

Do this sweep:
1. For EVERY phrase like "free", "for free", "hanging", "undefended", "wins the piece/pawn", "falls", "just take it", "drops the X": find that exact piece in the FACTS — Section 4 (attacker/defender graph + SEE), Section 7 (threat map). If the facts say it is DEFENDED, only under "PRESSURE" (opponent to move can save it), a losing trade, or SEE is not in the capturer's favour → the "free/won" claim is a VIOLATION. Check each such phrase, even late in the answer.
2. For "fork"/"double attack": if Section 6 / motif lines say "not a true fork" → VIOLATION.
3. For eval words ("equal", "roughly equal", "even", "winning", "losing"): compare to Section 1's eval. If the answer says equal/even but |eval| is clearly large (≳1.5 pawns), or flips the side who's better → VIOLATION.
4. Pieces/squares/moves/lines not in the facts → VIOLATION.

Allow paraphrase, simplification, plain-language evals that match the sign/magnitude, tone, and correct conditionals. But never let a buried "free/won/equal" claim that contradicts the facts pass.

Respond ONLY JSON: {"grounded": true|false, "violations": [{"claim":"..","problem":".."}]}.`;

const SYSTEM = WHICH === 'tuned' ? TUNED : WHICH === 'recall' ? RECALL : BASELINE;

async function verify(client: Anthropic, facts: string, answer: string): Promise<boolean> {
  const m = await client.messages.create({ model: MODEL, max_tokens: 600, system: SYSTEM,
    messages: [{ role: 'user', content: `FACTS DOCUMENT:\n${facts}\n\nCOACH'S ANSWER:\n${answer}\n\nJSON verdict:` }] });
  const t = ((m.content.find((b: any) => b.type === 'text') as any)?.text ?? '').replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();
  try { return !!JSON.parse(t).grounded; } catch { return true; }
}

async function main() {
  const data = JSON.parse(readFileSync(CORPUS, 'utf8'));
  const corpus: { fen: string; move: string; question: string; answer: string; grounded: boolean }[] = data.corpus ?? [];
  if (!corpus.length) { console.error('No corpus in ' + CORPUS); process.exit(2); }

  const client = new Anthropic({ apiKey: key() });
  const engine = new Engine();
  console.log(`\nVerifier tuning — prompt="${WHICH}" — ${corpus.length} labeled answers — verifier ${MODEL}\n`);

  let tp = 0, fp = 0, fn = 0, tn = 0;
  for (const item of corpus) {
    const built = await buildMoment(engine, item.fen, item.move, 'user', DEPTH);
    if (!built) continue;
    const facts = buildFactsDocument(built.moment);
    const haikuGrounded = await verify(client, facts, item.answer);
    const flagged = !haikuGrounded;
    const trulyBad = !item.grounded;
    if (flagged && trulyBad) tp++;
    else if (flagged && !trulyBad) fp++;
    else if (!flagged && trulyBad) fn++;
    else tn++;
    const mark = flagged === trulyBad ? '✓' : '✗';
    console.log(`  ${mark} flagged=${flagged ? 'Y' : 'n'} trulyBad=${trulyBad ? 'Y' : 'n'}  ${item.question}`);
  }
  engine.quit();

  const prec = tp + fp ? (100 * tp / (tp + fp)).toFixed(0) + '%' : 'n/a';
  const rec = tp + fn ? (100 * tp / (tp + fn)).toFixed(0) + '%' : 'n/a';
  console.log(`\n── ${WHICH} ──`);
  console.log(`flagged ${tp + fp} answers — precision ${prec} (TP ${tp}, FP ${fp} unnecessary)`);
  console.log(`recall ${rec} (caught ${tp}/${tp + fn} truly-bad; missed ${fn})`);
}
main().catch(e => { console.error(e); process.exit(2); });
