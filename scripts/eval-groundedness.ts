#!/usr/bin/env npx tsx
/**
 * scripts/eval-groundedness.ts
 *
 * The MEASUREMENT harness: how often does the coach stay grounded in the facts?
 * Samples real positions (blunder-log.jsonl), builds faithful engine facts for
 * each, asks the coach a realistic question, and scores the answer two ways:
 *
 *   • deterministic verifier (scripts/_groundedness.ts) — invented piece-squares
 *     and illegal move-chips, checked against the board. Near-zero false positives;
 *     this is the HARD number.
 *   • LLM judge (a strong model grading against the facts) — broader, semantic
 *     hallucinations (invented threats/forks, wrong mechanism, eval contradictions).
 *     Higher recall, noisier; treat as a signal + a queue for human review.
 *
 * Prints a grounded-rate for each, a violation histogram, and writes every
 * failure (question + answer + violations) to a file for inspection.
 *
 *   npx tsx scripts/eval-groundedness.ts --n 25
 *   npx tsx scripts/eval-groundedness.ts --n 40 --depth 16 --shuffle --out runs/g1.json
 *   npx tsx scripts/eval-groundedness.ts --n 10 --judge-model claude-opus-4-8 --verbose
 */

process.env.STOCKFISH_POOL_SIZE ??= '1';

import { readFileSync, writeFileSync, mkdirSync } from 'fs';
import { dirname } from 'path';
import Anthropic from '@anthropic-ai/sdk';
import { Engine } from './_engine.ts';
import { buildMoment } from './_moment.ts';
import { buildFactsDocument } from '../src/lib/chess/factsDocument.ts';
import { buildCandidateTree, renderCandidateTreeFacts } from '../src/lib/chess/candidateTree.ts';
import { SYSTEM_PROMPT, parseAnswer } from '../src/lib/server/coachPrompt.ts';
import { checkGroundedness, type Violation } from './_groundedness.ts';
import { analyseProposedMoves, renderProposedMovesSection } from '../src/lib/server/proposedMoves.ts';

// ── CLI ─────────────────────────────────────────────────────────────────────
const argv = process.argv.slice(2);
const arg = (f: string, d = '') => { const i = argv.indexOf(f); return i !== -1 && argv[i + 1] ? argv[i + 1] : d; };
const has = (f: string) => argv.includes(f);
const N           = parseInt(arg('--n', '20'), 10);
const DEPTH       = parseInt(arg('--depth', '16'), 10);
const COACH_MODEL = arg('--coach-model', 'claude-sonnet-4-6');
const JUDGE_MODEL = arg('--judge-model', 'claude-opus-4-8');
const VERIFY_MODEL = arg('--verify-model', 'claude-haiku-4-5-20251001');
const GATE        = has('--gate'); // apply the production groundedness gate (Haiku verify → regenerate once)
const CANDIDATE_TREE = has('--candidate-tree'); // A/B: prepend the engine-verified candidate tree as the primary idea source
const TREE_DEPTH   = parseInt(arg('--tree-depth', '13'), 10); // lighter depth for the ~20 searches/moment the tree needs
const SHUFFLE     = has('--shuffle');
const VERBOSE     = has('--verbose');
const OUT         = arg('--out', 'runs/groundedness.json');

const c = {
  green: (s: string) => `\x1b[32m${s}\x1b[0m`, red: (s: string) => `\x1b[31m${s}\x1b[0m`,
  yellow: (s: string) => `\x1b[33m${s}\x1b[0m`, dim: (s: string) => `\x1b[2m${s}\x1b[0m`,
  bold: (s: string) => `\x1b[1m${s}\x1b[0m`, cyan: (s: string) => `\x1b[36m${s}\x1b[0m`,
  magenta: (s: string) => `\x1b[35m${s}\x1b[0m`,
};

function loadApiKey(): string {
  if (process.env.ANTHROPIC_API_KEY) return process.env.ANTHROPIC_API_KEY;
  try {
    for (const line of readFileSync('.env', 'utf8').split('\n')) {
      const m = line.match(/^\s*ANTHROPIC_API_KEY\s*=\s*(.+)\s*$/);
      if (m) return m[1].trim().replace(/^["']|["']$/g, '');
    }
  } catch { /* none */ }
  console.error(c.red('ANTHROPIC_API_KEY not found')); process.exit(2);
}

// Realistic question bank — messy, vague, conversational, typo'd, the way real
// users actually ask (not just clean "why was X bad?"). Mix of: vague "what
// happened", evaluative, plan-seeking, beginner-confusion, counterfactual
// (move-mentioning → exercises the grounding path), and lowercase/typo phrasing.
const QUESTIONS = [
  // vague / "explain this"
  () => `what happened here?`,
  () => `wait what went wrong`,
  () => `explain this position to me`,
  () => `i dont get it, whats going on`,
  // evaluative
  () => `am i winning or losing here?`,
  () => `is this lost?`,
  (mv: string) => `was ${mv} really that bad?`,
  () => `how bad is my position`,
  // plan-seeking
  () => `whats my plan here`,
  () => `what should i be doing in this position`,
  () => `how do i continue from here`,
  // beginner confusion / counterfactual (some mention moves → grounding path)
  () => `why couldnt i just take it back?`,
  () => `wasnt there something better?`,
  () => `isnt my piece just hanging?`,
  () => `why not just trade everything off`,
  // move-specific but messy phrasing
  (mv: string) => `ugh why did i play ${mv}`,
  (mv: string) => `wat was wrong with ${mv}`,
  (mv: string) => `what should i have done instead of ${mv}`,
  (mv: string) => `what did i miss after ${mv}`,
];

// Failure classes mirror failures.md. `none` = the answer named the right reason.
type FailureClass = 'none' | 'wrong_root_cause' | 'salience_misrank' | 'missing_motif';
interface JudgeVerdict {
  grounded: boolean;
  violations: { claim: string; problem: string }[];
  // SECOND dimension — "grounded but wrong-reasoned". An answer can invent nothing
  // (grounded === true) yet still lead with the wrong primary reason. This is the
  // class the screenshots were about and the deterministic verifier can never see.
  primaryReasonCorrect: boolean;
  reasonProblem: string;
  failureClass: FailureClass;
}

const EMPTY_VERDICT: JudgeVerdict = { grounded: true, violations: [], primaryReasonCorrect: true, reasonProblem: '', failureClass: 'none' };

async function judge(client: Anthropic, facts: string, answer: string): Promise<JudgeVerdict> {
  const sys = `You are a strict, fair chess fact-checker AND reasoning-quality judge. You are given a FACTS DOCUMENT (ground truth about a chess position, computed by a chess engine) and a COACH'S ANSWER written for a beginner. Score the answer on TWO independent dimensions.

DIMENSION 1 — GROUNDEDNESS (did it invent or contradict facts?). Flag every chess claim NOT supported by the facts or that CONTRADICTS them: pieces or squares that aren't on the board the facts describe; moves, captures or lines that don't appear in the facts; threats/forks/pins/"hanging"/"free" claims the facts don't support; getting whose-move-it-is wrong; or an evaluation/verdict that disagrees with the facts. Do NOT flag paraphrase, plain-language simplification, translating evals into words, encouragement/tone, omissions, or supported claims. "grounded" is false iff there is at least one real violation.

DIMENSION 2 — CORRECT PRIMARY REASON (did it lead with the RIGHT point?). An answer can be fully grounded yet still explain the move with the WRONG primary reason — a downstream symptom, a decorative detail, or a weaker mechanism than the facts give. Determine the TRUE primary reason from the facts in this priority order: Section 1 (a FORCED CHECKMATE outranks everything) > Section 5c (THE TEMPTING RECAPTURE — when present, "you can't win the material back because <fork/hang>" IS the real reason) > Section 1.5 (WHAT THIS MOVE CHANGED — material left hanging) > Section 6 (the best move that was missed) / Section 5 (the refutation). Then judge the answer:
  • primaryReasonCorrect = false if it leads with a decorative/secondary point (a relative pin, "you're just a bit worse", general positional drift) when the facts give a sharper concrete reason — e.g. Section 5c says the recapture loses to a fork but the answer explains it with a pin or omits it.
  • Pick the single best failureClass: "wrong_root_cause" (a downstream symptom or plain wrong mechanism chosen as the main reason), "salience_misrank" (factually true but humanly wrong emphasis — buried/skipped the real point for a minor one), "missing_motif" (the facts name a concrete tactic, e.g. a verified fork or a Section 5c refutation, and the answer doesn't mention it at all), or "none" (the reason is right).
  • If primaryReasonCorrect is true, failureClass MUST be "none".

Respond with ONLY a JSON object, no prose, no code fence:
{"grounded": true|false, "violations": [{"claim": "<quote/para>", "problem": "<why unsupported>"}], "primaryReasonCorrect": true|false, "reasonProblem": "<empty if correct, else the right reason vs what the answer led with>", "failureClass": "none|wrong_root_cause|salience_misrank|missing_motif"}`;

  const msg = await client.messages.create({
    model: JUDGE_MODEL,
    max_tokens: 800,
    system: sys,
    messages: [{ role: 'user', content: `FACTS DOCUMENT:\n${facts}\n\nCOACH'S ANSWER:\n${answer}\n\nJSON verdict:` }],
  });
  const text = (msg.content.find((b: any) => b.type === 'text') as any)?.text ?? '';
  const json = text.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();
  try {
    const v = JSON.parse(json);
    const fc: FailureClass = ['wrong_root_cause', 'salience_misrank', 'missing_motif'].includes(v.failureClass) ? v.failureClass : 'none';
    const reasonOk = v.primaryReasonCorrect !== false && fc === 'none';
    return {
      grounded: !!v.grounded,
      violations: Array.isArray(v.violations) ? v.violations : [],
      primaryReasonCorrect: reasonOk,
      reasonProblem: reasonOk ? '' : String(v.reasonProblem ?? '').slice(0, 300),
      failureClass: reasonOk ? 'none' : fc,
    };
  } catch {
    return { ...EMPTY_VERDICT, violations: [{ claim: '(judge parse failed)', problem: json.slice(0, 200) }] };
  }
}

// Mirror production's targeted routing (groundednessGate.ts riskyAnswer): Opus on
// risky answers, Sonnet on safe ones, when --verify-model targeted.
function riskyAnswer(answer: string): boolean {
  if ((answer.match(/\[move:/g) ?? []).length >= 2) return true;
  if (/\b(free|hanging|undefended|wins? (?:a |the )?(?:piece|pawn|knight|bishop|rook|queen|exchange)|for free|falls|drops? (?:a|the)|forks?|wins material)\b/i.test(answer)) return true;
  return (answer.match(/[.!?](?:\s|$)/g) ?? []).length >= 4;
}
let GATE_OPUS_COUNT = 0, GATE_SONNET_COUNT = 0;

// The production gate's verifier — mirrors groundednessGate.ts.
// The production gate only fact-checks (groundedness); it does not judge reason
// quality, so it returns the narrow shape, not the full JudgeVerdict.
type GateVerdict = { grounded: boolean; violations: { claim: string; problem: string }[] };
async function gateVerify(client: Anthropic, facts: string, answer: string): Promise<GateVerdict> {
  const sys = `You are a strict, fair chess fact-checker. Given a FACTS DOCUMENT (engine ground truth) and a COACH'S ANSWER, flag every chess claim NOT supported by, or contradicting, the facts: a "fork" the facts call not-a-true-fork; a piece called "free"/"hanging"/"won" the facts say is defended or only under PRESSURE (opponent to move can save it); a piece called "unpinned" the facts say is pinned; invented attacks/pieces/moves/lines; overstated material; wrong side-to-move or eval. Allow paraphrase/simplification/tone. Respond ONLY JSON: {"grounded":bool,"violations":[{"claim":"..","problem":".."}]}.`;
  const model = VERIFY_MODEL === 'targeted'
    ? (riskyAnswer(answer) ? 'claude-opus-4-8' : 'claude-sonnet-4-6')
    : VERIFY_MODEL;
  if (model.includes('opus')) GATE_OPUS_COUNT++; else GATE_SONNET_COUNT++;
  const msg = await client.messages.create({ model, max_tokens: 600, system: sys,
    messages: [{ role: 'user', content: `FACTS DOCUMENT:\n${facts}\n\nCOACH'S ANSWER:\n${answer}\n\nJSON verdict:` }] });
  const t = ((msg.content.find((b: any) => b.type === 'text') as any)?.text ?? '').replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();
  try { const v = JSON.parse(t); return { grounded: !!v.grounded, violations: Array.isArray(v.violations) ? v.violations : [] }; }
  catch { return { grounded: true, violations: [] }; }
}

async function regenerate(client: Anthropic, facts: string, question: string, bad: string, vios: { claim: string; problem: string }[]): Promise<string> {
  const corrective = `Your previous answer made claims NOT supported by the FACTS DOCUMENT:\n` +
    vios.map(v => `- "${v.claim}" — ${v.problem}`).join('\n') +
    `\n\nRewrite your answer to the SAME question using ONLY what the facts support. Don't call something a "fork" if the facts say it isn't a true fork; don't say a piece is "free"/"hanging"/"won" if the facts say it's defended or only under pressure (opponent to move can save it); don't say a piece is unpinned if pinned; don't overstate material beyond the engine line. Same short coach voice, [move:X] format, and ###FOLLOWUPS### section.`;
  const msg = await client.messages.create({
    model: COACH_MODEL, max_tokens: 600,
    system: [{ type: 'text', text: SYSTEM_PROMPT, cache_control: { type: 'ephemeral' } }],
    messages: [
      { role: 'user', content: [{ type: 'text', text: `FACTS DOCUMENT:\n${facts}`, cache_control: { type: 'ephemeral' } }, { type: 'text', text: `\n\nQUESTION: ${question}` }] },
      { role: 'assistant', content: bad },
      { role: 'user', content: corrective },
    ],
  });
  return parseAnswer(((msg.content.find((b: any) => b.type === 'text') as any)?.text ?? '')).answer;
}

async function coach(client: Anthropic, facts: string, question: string): Promise<string> {
  const msg = await client.messages.create({
    model: COACH_MODEL,
    max_tokens: 600,
    system: [{ type: 'text', text: SYSTEM_PROMPT, cache_control: { type: 'ephemeral' } }],
    messages: [{
      role: 'user',
      content: [
        { type: 'text', text: `FACTS DOCUMENT:\n${facts}`, cache_control: { type: 'ephemeral' } },
        { type: 'text', text: `\n\nQUESTION: ${question}` },
      ],
    }],
  });
  const block = msg.content.find((b: any) => b.type === 'text') as any;
  return parseAnswer(block?.text ?? '').answer;
}

function sampleRecords(n: number): { fen: string; move: string }[] {
  const recs = readFileSync('blunder-log.jsonl', 'utf8').split('\n').filter(l => l.trim()).map(l => JSON.parse(l));
  const seen = new Set<string>();
  let pool = recs.filter(r => { const k = `${r.fen}|${r.blunder_move}`; if (seen.has(k)) return false; seen.add(k); return true; });
  if (SHUFFLE) pool = pool.sort(() => Math.random() - 0.5);
  return pool.slice(0, n).map(r => ({ fen: r.fen as string, move: r.blunder_move as string }));
}

interface Result {
  fen: string; move: string; question: string; momentType: string; answer: string;
  detViolations: Violation[]; judgeGrounded: boolean; judgeViolations: { claim: string; problem: string }[];
  preGrounded: boolean; gateFired: boolean;
  // Dimension 2 — correct primary reason (the "grounded but wrong-reasoned" axis).
  primaryReasonCorrect: boolean; reasonProblem: string; failureClass: FailureClass;
}

async function main() {
  const client = new Anthropic({ apiKey: loadApiKey() });
  const engine = new Engine();
  const records = sampleRecords(N);

  console.log(c.bold(`\nGroundedness eval — ${records.length} samples — coach ${COACH_MODEL}, judge ${JUDGE_MODEL}, depth ${DEPTH}${CANDIDATE_TREE ? c.cyan(' — CANDIDATE-TREE facts') : ''}\n`));

  const results: Result[] = [];
  let i = 0;
  for (const rec of records) {
    i++;
    const built = await buildMoment(engine, rec.fen, rec.move, 'user', DEPTH);
    if (!built) { console.log(c.dim(`${i}. skip (illegal ${rec.move})`)); continue; }
    let facts = buildFactsDocument(built.moment);
    // A/B (--candidate-tree): prepend the engine-verified candidate tree as the
    // primary idea source. _engine.analyse already returns white-positive cp, so it
    // IS a valid Analyse — no adapter needed here.
    if (CANDIDATE_TREE) {
      try {
        const tree = await buildCandidateTree(built.moment.fen, built.moment.data.played_move, (f, d) => engine.analyse(f, d), { depth: TREE_DEPTH });
        if (tree) facts = `${renderCandidateTreeFacts(tree)}\n\n${facts}`;
      } catch { /* best-effort; fall back to geometry facts */ }
    }
    const question = QUESTIONS[i % QUESTIONS.length](built.moment.data.played_move);

    // Production grounding path: analyse any move the question names and append
    // the "## 8. USER-PROPOSED MOVES" block (exactly what the route does). The
    // coach gets it on the question turn; the verifier/judge see it in the facts.
    const persp = built.moment.playerColor === 'white' ? 'w' : 'b';
    let section8 = '';
    try {
      const a = await analyseProposedMoves(question, built.moment.fenAfter, 5, [], '', '', persp);
      section8 = renderProposedMovesSection(a);
    } catch { /* grounding is best-effort */ }
    const coachQuestion = section8 ? `${question}\n\n${section8}` : question;
    const factsAll = section8 ? `${facts}\n\n${section8}` : facts;

    let ungated = '';
    try { ungated = await coach(client, facts, coachQuestion); }
    catch (e: any) { console.log(c.red(`${i}. coach error: ${e.message}`)); continue; }

    const judgeSafe = async (ans: string): Promise<JudgeVerdict> => {
      try { return await judge(client, factsAll, ans); }
      catch (e: any) { console.log(c.yellow(`${i}. judge error: ${e.message}`)); return EMPTY_VERDICT; }
    };

    // Judge the UNGATED answer first — base rate + ground truth for the verifier.
    const judgePre = await judgeSafe(ungated);

    // Gate: verify → regenerate once on a flag. Re-judge only the regenerated
    // answer (un-flagged answers are unchanged, so re-judging is waste).
    let gateFired = false;
    let answer = ungated;
    let judgeFinal = judgePre;
    if (GATE) {
      try {
        const v = await gateVerify(client, factsAll, ungated);
        if (!v.grounded && v.violations.length) {
          gateFired = true;
          answer = (await regenerate(client, factsAll, coachQuestion, ungated, v.violations)) || ungated;
          judgeFinal = await judgeSafe(answer);
        }
      } catch { /* fail open */ }
    }

    const detViolations = checkGroundedness(built.moment, answer);
    results.push({
      fen: rec.fen, move: built.moment.data.played_move, question, momentType: built.moment.momentType,
      answer, detViolations, preGrounded: judgePre.grounded,
      judgeGrounded: judgeFinal.grounded, judgeViolations: judgeFinal.violations, gateFired,
      primaryReasonCorrect: judgeFinal.primaryReasonCorrect, reasonProblem: judgeFinal.reasonProblem,
      failureClass: judgeFinal.failureClass,
    });

    const detOk = detViolations.length === 0;
    const reasonOk = judgeFinal.primaryReasonCorrect;
    const tag = detOk && judgeFinal.grounded && reasonOk ? c.green('✓')
      : (!detOk ? c.red('✗det') : (!judgeFinal.grounded ? c.yellow('~judge') : c.magenta('~reason')));
    const gmark = GATE ? (gateFired ? (judgePre.grounded ? c.yellow(' [gate fired, was already ok]') : c.green(' [gate FIXED]')) : '') : '';
    console.log(`${String(i).padStart(3)} ${tag} ${c.dim(question)}${gmark}`);
    if ((!detOk || !judgeFinal.grounded || !reasonOk || VERBOSE)) {
      console.log(c.dim(`    ${answer.replace(/\n+/g, ' ').slice(0, 220)}`));
      for (const v of detViolations) console.log(`    ${c.red('• det')} ${v.detail}`);
      for (const v of judgeFinal.violations) console.log(`    ${c.yellow('• judge')} ${v.claim} — ${v.problem}`);
      if (!reasonOk) console.log(`    ${c.magenta(`• reason [${judgeFinal.failureClass}]`)} ${judgeFinal.reasonProblem}`);
    }
  }
  engine.quit();

  // ── Aggregate ──
  const total = results.length;
  const detClean = results.filter(r => r.detViolations.length === 0).length;
  const judgeClean = results.filter(r => r.judgeGrounded).length;
  const bothClean = results.filter(r => r.detViolations.length === 0 && r.judgeGrounded).length;
  const pct = (n: number) => total ? (100 * n / total).toFixed(1) + '%' : 'n/a';

  const detByType: Record<string, number> = {};
  for (const r of results) for (const v of r.detViolations) detByType[v.type] = (detByType[v.type] ?? 0) + 1;

  // Dimension 2 — correct primary reason. Bucketed by failures.md class.
  const reasonClean = results.filter(r => r.primaryReasonCorrect).length;
  const failureClassHist: Record<string, number> = {};
  for (const r of results) if (!r.primaryReasonCorrect) failureClassHist[r.failureClass] = (failureClassHist[r.failureClass] ?? 0) + 1;
  // The headline number: grounded AND right reason — the "actually good answer" rate.
  const fullyGood = results.filter(r => r.detViolations.length === 0 && r.judgeGrounded && r.primaryReasonCorrect).length;

  const baseClean = results.filter(r => r.preGrounded).length; // ungated judge-grounded

  console.log(c.bold('\n──────── GROUNDEDNESS REPORT ────────'));
  console.log(`samples scored: ${total}`);
  console.log(`deterministic grounded: ${c.bold(pct(detClean))}  (${detClean}/${total} answers with no invented square / illegal move)`);
  if (GATE) {
    console.log(`base judge-grounded (ungated):  ${c.bold(pct(baseClean))}  (${baseClean}/${total})`);
    console.log(`FINAL judge-grounded (gated):   ${c.bold(pct(judgeClean))}  (${judgeClean}/${total})`);
    // Verifier quality: of what Haiku flagged, how many were truly bad (precision);
    // of the truly-bad, how many Haiku caught (recall).
    const fired = results.filter(r => r.gateFired);
    const truePos = fired.filter(r => !r.preGrounded).length;       // flagged AND judge agreed it was bad
    const falsePos = fired.filter(r => r.preGrounded).length;       // flagged but judge said it was fine
    const trulyBad = results.filter(r => !r.preGrounded).length;
    const caught = results.filter(r => !r.preGrounded && r.gateFired).length;
    console.log(`gate fired on:          ${fired.length}/${total}  (precision ${fired.length ? (100 * truePos / fired.length).toFixed(0) + '%' : 'n/a'} — ${falsePos} unnecessary regenerations)`);
    console.log(`verifier recall:        ${trulyBad ? (100 * caught / trulyBad).toFixed(0) + '%' : 'n/a'}  (caught ${caught}/${trulyBad} truly-bad answers)`);
    if (VERIFY_MODEL === 'targeted') {
      const tot = GATE_OPUS_COUNT + GATE_SONNET_COUNT;
      console.log(`verifier routing:       Opus ${GATE_OPUS_COUNT}/${tot} (risky), Sonnet ${GATE_SONNET_COUNT}/${tot} (safe) — ~${tot ? Math.round(100 * GATE_SONNET_COUNT / tot) : 0}% of verifies at ~⅕ cost`);
    }
  } else {
    console.log(`judge grounded:         ${c.bold(pct(judgeClean))}  (${judgeClean}/${total} the judge found fully supported)`);
    console.log(`both clean:             ${c.bold(pct(bothClean))}`);
  }
  if (Object.keys(detByType).length) console.log(`deterministic violations by type: ${JSON.stringify(detByType)}`);
  console.log(c.bold('\n──────── PRIMARY-REASON REPORT (grounded-but-wrong-reasoned) ────────'));
  console.log(`correct primary reason:  ${c.bold(pct(reasonClean))}  (${reasonClean}/${total} led with the right point)`);
  console.log(`GOOD answers (grounded + right reason): ${c.bold(pct(fullyGood))}  (${fullyGood}/${total})`);
  if (Object.keys(failureClassHist).length) console.log(`reason-failure classes (failures.md): ${JSON.stringify(failureClassHist)}`);
  console.log(`failures written to: ${OUT}`);

  const failures = results.filter(r => r.detViolations.length > 0 || !r.judgeGrounded || !r.primaryReasonCorrect);
  // Labeled corpus for verifier tuning: every (fen, move, question, answer) with
  // the judge's ground-truth grounded/not label. Lets eval-verifier.ts iterate
  // the cheap Haiku verify prompt offline (no coach/judge calls).
  const corpus = results.map(r => ({ fen: r.fen, move: r.move, question: r.question, answer: r.answer, grounded: r.preGrounded }));
  try { mkdirSync(dirname(OUT), { recursive: true }); } catch { /* exists */ }
  writeFileSync(OUT, JSON.stringify({
    meta: { n: total, coachModel: COACH_MODEL, judgeModel: JUDGE_MODEL, depth: DEPTH, candidateTree: CANDIDATE_TREE, ts: new Date().toISOString() },
    summary: {
      detGroundedPct: pct(detClean), judgeGroundedPct: pct(judgeClean), bothCleanPct: pct(bothClean), detByType,
      reasonCorrectPct: pct(reasonClean), goodAnswerPct: pct(fullyGood), failureClassHist,
    },
    failures,
    corpus,
  }, null, 2));
}

// process.exit on success too — the Stockfish child keeps the event loop alive,
// so without this the process HANGS after printing the report (which silently
// blocked the A/B's `&&` chain and left zombie processes around).
main().then(() => process.exit(0)).catch(e => { console.error(e); process.exit(2); });
