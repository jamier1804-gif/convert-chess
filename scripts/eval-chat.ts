#!/usr/bin/env npx tsx
/**
 * scripts/eval-chat.ts
 *
 * Output-level regression harness for the game-review coach chat. Runs each
 * case in eval/chat-cases.jsonl through the REAL coach system prompt + model and
 * checks the answer against the case's `expect` block. This catches behaviour
 * the facts-document unit tests can't: whether the NARRATOR actually leads with
 * the right thing, stays inside the length budget, and — crucially — does NOT
 * say the forbidden things (a "free piece" that isn't free, "centipawns", etc.).
 *
 * It reuses the exact production SYSTEM_PROMPT and parseAnswer via
 * $lib/server/coachPrompt, so there is no drift between what we test and ship.
 *
 * Case schema (one JSON object per line):
 *   {
 *     "name":     "short-id",
 *     "question": "how bad was nf6?",
 *     // EITHER a precomputed facts document + fen …
 *     "fen":            "…",
 *     "factsDocument":  "## 1. MOMENT HEADER …",
 *     // … OR a full MomentInput, from which we rebuild fresh facts every run
 *     // (preferred — keeps the case in sync with factsDocument.ts):
 *     "moment":   { fen, fenAfter, moveNumber, playerColor, player, momentType,
 *                   evalBeforeCp, evalAfterCp, winChangePct, data: { … } },
 *     "expect": {
 *       "maxSentences": 3,                 // optional answer-length budget
 *       "mustMatch":    ["Qe7"],           // every regex (case-insensitive) must hit
 *       "mustNotMatch": ["\\bcp\\b", "free"]// no regex may hit
 *     }
 *   }
 *
 * Usage:
 *   npx tsx scripts/eval-chat.ts
 *   npx tsx scripts/eval-chat.ts --only tempo        # cases whose name includes "tempo"
 *   npx tsx scripts/eval-chat.ts --runs 3            # run each case 3x (nondeterminism)
 *   npx tsx scripts/eval-chat.ts --model claude-sonnet-4-6
 *   npx tsx scripts/eval-chat.ts --cases eval/chat-cases.jsonl --verbose
 *
 * Exit code is non-zero if any case fails (a run "fails" if any assertion fails;
 * with --runs N a case passes only when ALL N runs pass).
 */

// One engine is plenty for offline grounding; spawn just one (default is 3).
process.env.STOCKFISH_POOL_SIZE ??= '1';

import { readFileSync } from 'fs';
import Anthropic from '@anthropic-ai/sdk';
import { buildFactsDocument, type MomentInput } from '../src/lib/chess/factsDocument.ts';
import { SYSTEM_PROMPT, parseAnswer } from '../src/lib/server/coachPrompt.ts';
import { analyseProposedMoves, renderProposedMovesSection } from '../src/lib/server/proposedMoves.ts';

// ── CLI args ────────────────────────────────────────────────────────────────
const argv = process.argv.slice(2);
const arg = (flag: string, fallback = '') => {
  const i = argv.indexOf(flag);
  return i !== -1 && argv[i + 1] ? argv[i + 1] : fallback;
};
const has = (flag: string) => argv.includes(flag);

const CASES_PATH = arg('--cases', 'eval/chat-cases.jsonl');
const MODEL      = arg('--model', 'claude-sonnet-4-6');
const ONLY       = arg('--only', '');
const RUNS       = Math.max(1, parseInt(arg('--runs', '1'), 10) || 1);
const VERBOSE    = has('--verbose');

// ── ANSI ──────────────────────────────────────────────────────────────────
const c = {
  green: (s: string) => `\x1b[32m${s}\x1b[0m`,
  red:   (s: string) => `\x1b[31m${s}\x1b[0m`,
  yellow:(s: string) => `\x1b[33m${s}\x1b[0m`,
  dim:   (s: string) => `\x1b[2m${s}\x1b[0m`,
  bold:  (s: string) => `\x1b[1m${s}\x1b[0m`,
};

// ── env (.env, parsed manually — no dotenv dependency) ──────────────────────
function loadApiKey(): string {
  if (process.env.ANTHROPIC_API_KEY) return process.env.ANTHROPIC_API_KEY;
  try {
    for (const line of readFileSync('.env', 'utf8').split('\n')) {
      const m = line.match(/^\s*ANTHROPIC_API_KEY\s*=\s*(.+)\s*$/);
      if (m) return m[1].trim().replace(/^["']|["']$/g, '');
    }
  } catch { /* no .env */ }
  console.error(c.red('ANTHROPIC_API_KEY not found in env or .env'));
  process.exit(2);
}

// ── Types ───────────────────────────────────────────────────────────────────
interface Expect {
  maxSentences?: number;
  mustMatch?: string[];
  mustNotMatch?: string[];
}
interface ChatCase {
  name: string;
  question: string;
  fen?: string;
  factsDocument?: string;
  moment?: MomentInput;
  // When true, the harness runs the REAL engine-grounding the route does for
  // moves the user names in their question (proposedMoves.ts), and appends the
  // resulting "## 8. USER-PROPOSED MOVES" block beneath the question — exactly
  // as production does. Grounded from `groundFen` (falls back to the moment's
  // post-move position, then `fen`).
  groundMoves?: boolean;
  groundFen?: string;
  userColor?: 'white' | 'black';
  expect: Expect;
}

// ── Helpers ─────────────────────────────────────────────────────────────────
function stripChips(s: string): string {
  // [move:Nf3] → Nf3, [sq:e5] → e5, so chip punctuation doesn't skew counts.
  return s.replace(/\[(?:move|sq):([^\]]+)\]/g, '$1');
}
function countSentences(answer: string): number {
  const plain = stripChips(answer)
    .replace(/\b\d+\.\d+\b/g, '0')           // don't count the dot in "0.6"
    .replace(/\b[A-Za-z]\.[a-h]\b/g, 'x');    // or rare "e.g"-like artifacts
  const hits = plain.match(/[.!?](?:\s|$)/g);
  return hits ? hits.length : (plain.trim() ? 1 : 0);
}

function evaluate(answer: string, exp: Expect): string[] {
  const failures: string[] = [];
  const a = answer;
  for (const pat of exp.mustMatch ?? []) {
    if (!new RegExp(pat, 'i').test(a)) failures.push(`mustMatch /${pat}/ — not found`);
  }
  for (const pat of exp.mustNotMatch ?? []) {
    const m = a.match(new RegExp(pat, 'i'));
    if (m) failures.push(`mustNotMatch /${pat}/ — found "${m[0]}"`);
  }
  if (exp.maxSentences != null) {
    const n = countSentences(a);
    if (n > exp.maxSentences) failures.push(`maxSentences ${exp.maxSentences} — got ${n}`);
  }
  return failures;
}

function loadCases(path: string): ChatCase[] {
  return readFileSync(path, 'utf8')
    .split('\n')
    .map(l => l.trim())
    .filter(Boolean)
    .map((l, i) => {
      try { return JSON.parse(l) as ChatCase; }
      catch (e: any) { console.error(c.red(`Bad JSON on line ${i + 1}: ${e.message}`)); process.exit(2); }
    })
    .filter((cs): cs is ChatCase => !!cs);
}

// ── Model call (mirrors the route's single-turn path) ───────────────────────
async function runOnce(client: Anthropic, facts: string, questionText: string): Promise<string> {
  const message = await client.messages.create({
    model: MODEL,
    max_tokens: 600,
    system: [{ type: 'text', text: SYSTEM_PROMPT, cache_control: { type: 'ephemeral' } }],
    messages: [{
      role: 'user',
      content: [
        { type: 'text', text: `FACTS DOCUMENT:\n${facts}`, cache_control: { type: 'ephemeral' } },
        { type: 'text', text: `\n\n${questionText}` },
      ],
    }],
  });
  const block = message.content.find((b: any) => b.type === 'text') as { text: string } | undefined;
  return parseAnswer(block?.text ?? '').answer;
}

// ── Main ────────────────────────────────────────────────────────────────────
async function main() {
  const client = new Anthropic({ apiKey: loadApiKey() });
  let cases = loadCases(CASES_PATH);
  if (ONLY) cases = cases.filter(cs => cs.name.includes(ONLY));
  if (cases.length === 0) { console.error(c.yellow('No cases matched.')); process.exit(0); }

  console.log(c.bold(`\nCoach chat eval — ${cases.length} case(s) × ${RUNS} run(s) — model ${MODEL}\n`));

  let passedCases = 0;
  for (const cs of cases) {
    // Resolve the facts: prefer rebuilding from a MomentInput (always current).
    let facts: string;
    try {
      facts = cs.moment ? buildFactsDocument(cs.moment) : (cs.factsDocument ?? '');
    } catch (e: any) {
      console.log(`${c.red('✗')} ${c.bold(cs.name)} — buildFactsDocument threw: ${e.message}`);
      continue;
    }
    if (!facts) {
      console.log(`${c.red('✗')} ${c.bold(cs.name)} — no factsDocument or moment provided`);
      continue;
    }

    // Optional live engine-grounding of moves named in the question (the
    // proposedMoves path), appended under the question exactly like the route.
    let questionText = `QUESTION: ${cs.question}`;
    if (cs.groundMoves) {
      const groundFen = cs.groundFen ?? cs.moment?.fenAfter ?? cs.fen;
      const persp = cs.userColor === 'white' ? 'w'
                  : cs.userColor === 'black' ? 'b'
                  : cs.moment ? (cs.moment.player === 'user'
                      ? (cs.moment.playerColor === 'white' ? 'w' : 'b')
                      : (cs.moment.playerColor === 'white' ? 'b' : 'w'))
                  : undefined;
      if (!groundFen) {
        console.log(`${c.yellow('!')} ${c.bold(cs.name)} — groundMoves set but no groundFen/moment/fen; skipping grounding`);
      } else {
        try {
          const analysis = await analyseProposedMoves(cs.question, groundFen, 5, [], '', '', persp);
          const block = renderProposedMovesSection(analysis);
          if (block) questionText = `QUESTION: ${cs.question}\n\n${block}`;
        } catch (e: any) {
          console.log(`${c.yellow('!')} ${c.bold(cs.name)} — grounding failed: ${e.message}`);
        }
      }
    }

    const runFailures: string[][] = [];
    let lastAnswer = '';
    for (let r = 0; r < RUNS; r++) {
      let answer = '';
      try { answer = await runOnce(client, facts, questionText); }
      catch (e: any) { runFailures.push([`model error: ${e.message}`]); continue; }
      lastAnswer = answer;
      runFailures.push(evaluate(answer, cs.expect));
    }

    const passedRuns = runFailures.filter(f => f.length === 0).length;
    const ok = passedRuns === RUNS;
    if (ok) passedCases++;

    const tag = ok ? c.green('✓') : c.red('✗');
    const ratio = RUNS > 1 ? c.dim(` [${passedRuns}/${RUNS} runs]`) : '';
    console.log(`${tag} ${c.bold(cs.name)}${ratio}  ${c.dim(cs.question)}`);
    if (!ok || VERBOSE) {
      console.log(c.dim(`    answer: ${lastAnswer.replace(/\n+/g, ' ')}`));
      const shown = new Set<string>();
      for (const f of runFailures.flat()) {
        if (shown.has(f)) continue; shown.add(f);
        console.log(`    ${c.red('•')} ${f}`);
      }
    }
  }

  const allOk = passedCases === cases.length;
  console.log('\n' + (allOk ? c.green(c.bold(`All ${cases.length} cases passed.`))
                              : c.red(c.bold(`${cases.length - passedCases}/${cases.length} cases failed.`))) + '\n');
  process.exit(allOk ? 0 : 1);
}

main().catch(e => { console.error(c.red(e?.stack ?? String(e))); process.exit(2); });
