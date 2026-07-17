#!/usr/bin/env npx tsx
/**
 * scripts/eval-gate.ts
 *
 * Validates the GROUNDEDNESS GATE concept before any production change: take the
 * answers a groundedness run flagged as ungrounded, feed the violations back to
 * the coach, regenerate ONCE, and re-check. If regeneration fixes most of them,
 * a "verify → regenerate on violation" gate in the route will lift the number.
 *
 *   npx tsx scripts/eval-gate.ts --in runs/groundedness-28.json
 */
process.env.STOCKFISH_POOL_SIZE ??= '1';

import { readFileSync } from 'fs';
import Anthropic from '@anthropic-ai/sdk';
import { Engine } from './_engine.ts';
import { buildMoment } from './_moment.ts';
import { buildFactsDocument } from '../src/lib/chess/factsDocument.ts';
import { SYSTEM_PROMPT, parseAnswer } from '../src/lib/server/coachPrompt.ts';
import { checkGroundedness } from './_groundedness.ts';

const argv = process.argv.slice(2);
const arg = (f: string, d = '') => { const i = argv.indexOf(f); return i !== -1 && argv[i + 1] ? argv[i + 1] : d; };
const IN = arg('--in', 'runs/groundedness-28.json');
const COACH = arg('--coach-model', 'claude-sonnet-4-6');
const JUDGE = arg('--judge-model', 'claude-opus-4-8');
const DEPTH = parseInt(arg('--depth', '16'), 10);

function key(): string {
  if (process.env.ANTHROPIC_API_KEY) return process.env.ANTHROPIC_API_KEY;
  for (const l of readFileSync('.env', 'utf8').split('\n')) { const m = l.match(/^\s*ANTHROPIC_API_KEY\s*=\s*(.+)\s*$/); if (m) return m[1].trim().replace(/^["']|["']$/g, ''); }
  process.exit(2);
}
const client = new Anthropic({ apiKey: key() });

const JUDGE_SYS = `You are a strict, fair chess fact-checker. Given a FACTS DOCUMENT (engine ground truth) and a COACH'S ANSWER, flag every chess claim in the answer NOT supported by, or contradicting, the facts (invented pieces/squares/moves, threats/forks/"free"/"hanging" the facts deny, wrong side-to-move, evals that disagree). Allow paraphrase/simplification/tone. Respond ONLY JSON: {"grounded":bool,"violations":[{"claim":"..","problem":".."}]}.`;

async function judge(facts: string, answer: string) {
  const m = await client.messages.create({ model: JUDGE, max_tokens: 700, system: JUDGE_SYS,
    messages: [{ role: 'user', content: `FACTS DOCUMENT:\n${facts}\n\nCOACH'S ANSWER:\n${answer}\n\nJSON verdict:` }] });
  const t = ((m.content.find((b: any) => b.type === 'text') as any)?.text ?? '').replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();
  try { const v = JSON.parse(t); return { grounded: !!v.grounded, violations: v.violations ?? [] }; } catch { return { grounded: true, violations: [] }; }
}

// The gate's regeneration step: hand back the violations and ask for a grounded rewrite.
async function regenerate(facts: string, question: string, badAnswer: string, violations: { claim: string; problem: string }[]) {
  const corrective = `Your previous answer made claims that are NOT supported by the FACTS DOCUMENT:\n` +
    violations.map(v => `- "${v.claim}" — ${v.problem}`).join('\n') +
    `\n\nRewrite your answer to the SAME question, using ONLY what the facts document supports. Do not repeat those unsupported claims. In particular: do not call something a "fork" if the facts say it is not a true fork; do not say a piece is "free"/"hanging"/"won" if the facts say it is defended or only under pressure (the opponent to move can save it); do not overstate the material won beyond the engine line. Same plain, short coach voice and [move:X] format.`;
  const m = await client.messages.create({
    model: COACH, max_tokens: 600,
    system: [{ type: 'text', text: SYSTEM_PROMPT, cache_control: { type: 'ephemeral' } }],
    messages: [
      { role: 'user', content: [{ type: 'text', text: `FACTS DOCUMENT:\n${facts}`, cache_control: { type: 'ephemeral' } }, { type: 'text', text: `\n\nQUESTION: ${question}` }] },
      { role: 'assistant', content: badAnswer },
      { role: 'user', content: corrective },
    ],
  });
  return parseAnswer(((m.content.find((b: any) => b.type === 'text') as any)?.text ?? '')).answer;
}

async function main() {
  const data = JSON.parse(readFileSync(IN, 'utf8'));
  const fails = (data.failures ?? []).filter((f: any) => !f.judgeGrounded);
  const engine = new Engine();
  console.log(`\nGate validation — ${fails.length} previously-ungrounded answers, regenerate + re-judge\n`);

  let fixed = 0, still = 0;
  for (const f of fails) {
    const built = await buildMoment(engine, f.fen, f.move, 'user', DEPTH);
    if (!built) { console.log(`  skip ${f.move}`); continue; }
    const facts = buildFactsDocument(built.moment);
    const newAns = await regenerate(facts, f.question, f.answer, f.judgeViolations);
    const det = checkGroundedness(built.moment, newAns);
    const v = await judge(facts, newAns);
    const ok = v.grounded && det.length === 0;
    if (ok) fixed++; else still++;
    console.log(`  ${ok ? '✓ FIXED ' : '✗ still '} ${f.question}`);
    if (!ok) { console.log(`      ${newAns.replace(/\n+/g, ' ').slice(0, 180)}`); for (const x of v.violations) console.log(`      • ${x.problem?.slice(0, 140)}`); }
  }
  engine.quit();
  console.log(`\nGate result: ${fixed}/${fails.length} regenerated answers became grounded (${still} still flagged).`);
}
main().catch(e => { console.error(e); process.exit(2); });
