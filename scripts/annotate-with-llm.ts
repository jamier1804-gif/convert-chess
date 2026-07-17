#!/usr/bin/env npx tsx
/**
 * scripts/annotate-with-llm.ts
 *
 * Step 2 of the fine-tuning pipeline.
 *
 * Reads the JSONL output from generate-training-data.ts and asks an LLM to
 * rewrite each dry explanation into natural language (roast + praise + plain).
 *
 * The LLM receives ONLY the pre-verified dry explanation sentences — it is
 * not asked to reason about the position. Its only job is style and tone.
 * This eliminates hallucination: the chess facts are locked in before the LLM
 * sees them.
 *
 * Output JSONL adds three fields to each row:
 *   roast:  funny, gen-Z chaos energy explanation of the blunder
 *   praise: warm explanation shown after finding the correct move
 *   plain:  calm, coach-like explanation for beginners
 *
 * Requirements:
 *   ANTHROPIC_API_KEY or OPENAI_API_KEY in environment
 *
 * Usage:
 *   export ANTHROPIC_API_KEY=sk-ant-...
 *
 *   npx tsx scripts/annotate-with-llm.ts \
 *     --input  training.jsonl \
 *     --output training-annotated.jsonl \
 *     [--provider anthropic|openai]  # default: anthropic
 *     [--concurrency 5]              # parallel requests (default: 5)
 *     [--limit 0]                    # rows to annotate (0 = all)
 */

import { createReadStream, createWriteStream, existsSync } from 'fs';
import { createInterface }                                   from 'readline';

// ── CLI args ──────────────────────────────────────────────────────────────────

const argv = process.argv.slice(2);
const arg  = (flag: string, fallback: string) => {
  const i = argv.indexOf(flag);
  return i !== -1 && argv[i + 1] ? argv[i + 1] : fallback;
};

const INPUT       = arg('--input',       'training.jsonl');
const OUTPUT      = arg('--output',      'training-annotated.jsonl');
const PROVIDER    = arg('--provider',    'anthropic') as 'anthropic' | 'openai';
const CONCURRENCY = parseInt(arg('--concurrency', '5'), 10);
const LIMIT       = parseInt(arg('--limit', '0'), 10);

// ── LLM system prompt ─────────────────────────────────────────────────────────
//
// The LLM is given three pre-written sentences (mistake / punishment / lesson)
// and asked to rewrite them in three tones. It must not add or change any
// chess claims — only adjust style.

const SYSTEM_PROMPT = `You are rewriting chess blunder explanations in different tones.

You will receive three factually-verified sentences about a chess blunder:
  MISTAKE:    what the blunder was
  PUNISHMENT: what it immediately costs
  LESSON:     what the correct move does instead

Your job: rewrite these into three outputs. Do NOT add new chess reasoning or invent moves/captures not mentioned. Do NOT change which piece was lost, which move was best, or any factual claim. Only adjust tone and style.

Outputs:

roast — 2-3 sentences. Gen-Z energy. Funny, slightly savage, understated. Like a chess-addicted 19-year-old reacting to a terrible move on stream. No cringe slang — just dry wit and relatable chaos.

praise — 2-3 sentences. Shown after the player finds the correct move. Warm genuine encouragement, then a clear explanation of why the correct move works. Mention the specific piece/square from LESSON.

plain — 2-3 sentences. Calm, direct coaching for a beginner. No jargon. Explain the mistake and what to do next time in the simplest possible terms.

Respond with ONLY valid JSON (no markdown):
{
  "roast": "...",
  "praise": "...",
  "plain": "..."
}`;

// ── LLM call ──────────────────────────────────────────────────────────────────

async function callAnthropic(userMsg: string): Promise<string> {
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) throw new Error('ANTHROPIC_API_KEY not set');

  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'x-api-key':         key,
      'anthropic-version': '2023-06-01',
      'content-type':      'application/json',
    },
    body: JSON.stringify({
      model:      'claude-haiku-4-5-20251001',
      max_tokens: 600,
      system:     SYSTEM_PROMPT,
      messages:   [{ role: 'user', content: userMsg }],
    }),
  });
  if (!res.ok) throw new Error(`Anthropic ${res.status}: ${await res.text()}`);
  const data = await res.json() as { content: Array<{ text: string }> };
  return data.content[0]?.text ?? '';
}

async function callOpenAI(userMsg: string): Promise<string> {
  const key = process.env.OPENAI_API_KEY;
  if (!key) throw new Error('OPENAI_API_KEY not set');

  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${key}`,
      'Content-Type':  'application/json',
    },
    body: JSON.stringify({
      model:           'gpt-4o-mini',
      max_tokens:      600,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user',   content: userMsg },
      ],
    }),
  });
  if (!res.ok) throw new Error(`OpenAI ${res.status}: ${await res.text()}`);
  const data = await res.json() as { choices: Array<{ message: { content: string } }> };
  return data.choices[0]?.message?.content ?? '';
}

async function callLLM(userMsg: string): Promise<string> {
  return PROVIDER === 'openai' ? callOpenAI(userMsg) : callAnthropic(userMsg);
}

// ── Build the user message from a JSONL row ───────────────────────────────────

function buildUserMessage(row: {
  blunderSAN:    string;
  bestMoveSAN:   string;
  blunderColor:  string;
  evalSwingPawns: number;
  dry: { mistake: string; punishment: string; lesson: string };
}): string {
  const { dry, blunderSAN, bestMoveSAN, blunderColor, evalSwingPawns } = row;
  return [
    `CONTEXT: ${blunderColor === 'white' ? 'White' : 'Black'} played ${blunderSAN} (blunder, ~${evalSwingPawns.toFixed(1)} pawns lost). Correct move: ${bestMoveSAN}.`,
    '',
    `MISTAKE:    ${dry.mistake}`,
    `PUNISHMENT: ${dry.punishment}`,
    `LESSON:     ${dry.lesson}`,
  ].join('\n');
}

// ── Validate LLM output has all three fields ──────────────────────────────────

function parseAndValidate(raw: string): { roast: string; praise: string; plain: string } | null {
  try {
    const text = raw.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim();
    const parsed = JSON.parse(text) as Record<string, unknown>;
    const roast  = typeof parsed.roast  === 'string' ? parsed.roast.trim()  : '';
    const praise = typeof parsed.praise === 'string' ? parsed.praise.trim() : '';
    const plain  = typeof parsed.plain  === 'string' ? parsed.plain.trim()  : '';
    if (!roast || !praise || !plain) return null;
    return { roast, praise, plain };
  } catch {
    return null;
  }
}

// ── Concurrency helper ────────────────────────────────────────────────────────

async function processWithConcurrency<T, R>(
  items:       T[],
  concurrency: number,
  fn:          (item: T) => Promise<R>,
): Promise<R[]> {
  const results: R[] = new Array(items.length);
  let idx = 0;

  async function worker() {
    while (idx < items.length) {
      const i = idx++;
      results[i] = await fn(items[i]);
    }
  }

  await Promise.all(Array.from({ length: concurrency }, worker));
  return results;
}

// ── Main ──────────────────────────────────────────────────────────────────────

async function main() {
  console.error(`[init] Provider: ${PROVIDER}`);
  console.error(`[init] Concurrency: ${CONCURRENCY}`);

  // Load already-annotated puzzle IDs (resume support)
  const done = new Set<string>();
  if (existsSync(OUTPUT)) {
    const existing = createReadStream(OUTPUT);
    const rli = createInterface({ input: existing, crlfDelay: Infinity });
    for await (const l of rli) {
      try {
        const r = JSON.parse(l);
        if (r.puzzleId) done.add(r.puzzleId);
      } catch { /* skip */ }
    }
    console.error(`[resume] ${done.size} rows already annotated\n`);
  }

  // Read all input rows
  const rows: Array<Record<string, unknown>> = [];
  const inp = createReadStream(INPUT);
  const rl  = createInterface({ input: inp, crlfDelay: Infinity });
  for await (const line of rl) {
    if (!line.trim()) continue;
    try {
      const r = JSON.parse(line) as Record<string, unknown>;
      if (r.puzzleId && !done.has(r.puzzleId as string)) rows.push(r);
    } catch { /* skip malformed */ }
  }

  const toProcess = LIMIT > 0 ? rows.slice(0, LIMIT) : rows;
  console.error(`[init] Rows to annotate: ${toProcess.length}\n`);

  const out = createWriteStream(OUTPUT, { flags: 'a' });

  let written = 0;
  let errors  = 0;

  // Process in batches of CONCURRENCY
  const BATCH = CONCURRENCY;
  for (let i = 0; i < toProcess.length; i += BATCH) {
    const batch = toProcess.slice(i, i + BATCH);

    const results = await processWithConcurrency(batch, CONCURRENCY, async (row) => {
      try {
        const userMsg = buildUserMessage(row as Parameters<typeof buildUserMessage>[0]);
        const raw     = await callLLM(userMsg);
        const parsed  = parseAndValidate(raw);
        if (!parsed) {
          // One retry with explicit format reminder
          const raw2   = await callLLM(userMsg + '\n\nRespond with ONLY a JSON object with keys: roast, praise, plain.');
          const parsed2 = parseAndValidate(raw2);
          if (!parsed2) return null;
          return { ...row, ...parsed2 };
        }
        return { ...row, ...parsed };
      } catch (err) {
        process.stderr.write(`[error][${row.puzzleId}] ${(err as Error).message}\n`);
        return null;
      }
    });

    for (const result of results) {
      if (!result) { errors++; continue; }
      out.write(JSON.stringify(result) + '\n');
      written++;
    }

    if ((i + BATCH) % 100 < BATCH) {
      process.stderr.write(`[progress] ${written}/${toProcess.length} written  errors=${errors}\n`);
    }
  }

  out.end();
  process.stderr.write('\n=== Complete ===\n');
  process.stderr.write(`Written: ${written}  Errors: ${errors}\n`);
  process.stderr.write(`Output: ${OUTPUT}\n`);
}

main().catch(err => {
  console.error('Fatal:', err);
  process.exit(1);
});
