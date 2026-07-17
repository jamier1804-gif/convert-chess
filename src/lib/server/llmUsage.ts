// Per-call cost telemetry for Claude API requests. Wrap every
// `client.messages.create(...)` call with `recordLlmUsage(...)` so the
// usage row gets written before the response is returned to the user.
//
// Fire-and-forget by design: telemetry failures must NEVER take a Claude
// response down with them. All writes are swallowed and logged.

import { createClient } from '@supabase/supabase-js';
import { PUBLIC_SUPABASE_URL } from '$env/static/public';
import { SUPABASE_SERVICE_ROLE_KEY } from '$env/static/private';

const supabase = createClient(PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

// Per-million-token pricing as of writing. Numbers track Anthropic's
// published rates for each model; update when their pricing page changes.
// All four buckets — input / cache-creation / cache-read / output — are
// billed independently, so we keep all four.
interface ModelPrice {
  input:           number;  // $/MTok
  cacheCreation:   number;
  cacheRead:       number;
  output:          number;
}

const PRICE_TABLE: Record<string, ModelPrice> = {
  'claude-opus-4-7':            { input: 15.00, cacheCreation: 18.75, cacheRead: 1.50, output: 75.00 },
  'claude-opus-4-8':            { input: 15.00, cacheCreation: 18.75, cacheRead: 1.50, output: 75.00 },
  'claude-sonnet-4-6':          { input:  3.00, cacheCreation:  3.75, cacheRead: 0.30, output: 15.00 },
  'claude-haiku-4-5-20251001':  { input:  1.00, cacheCreation:  1.25, cacheRead: 0.10, output:  5.00 },
};
// Fallback for unknown / future model strings — use mid-tier (Sonnet) so
// we still get a reasonable estimate instead of zero.
const FALLBACK_PRICE: ModelPrice = PRICE_TABLE['claude-sonnet-4-6'];

interface AnthropicUsage {
  input_tokens?:                  number | null;
  output_tokens?:                 number | null;
  cache_creation_input_tokens?:   number | null;
  cache_read_input_tokens?:       number | null;
}

export interface RecordUsageArgs {
  userId:    string | null | undefined;
  endpoint:  'narrative' | 'explain' | 'chat' | 'game-report' | 'chat-gate-verify' | 'chat-gate-regen' | 'chat-intent';
  model:     string;
  usage:     AnthropicUsage | null | undefined;
  success?:  boolean;
  meta?:     Record<string, unknown>;
}

export function estimateUsd(model: string, usage: AnthropicUsage | null | undefined): number {
  if (!usage) return 0;
  const p = PRICE_TABLE[model] ?? FALLBACK_PRICE;
  const inTok       = usage.input_tokens                ?? 0;
  const cacheCreate = usage.cache_creation_input_tokens ?? 0;
  const cacheRead   = usage.cache_read_input_tokens     ?? 0;
  const outTok      = usage.output_tokens               ?? 0;
  const cost =
    (inTok       * p.input)         / 1_000_000 +
    (cacheCreate * p.cacheCreation) / 1_000_000 +
    (cacheRead   * p.cacheRead)     / 1_000_000 +
    (outTok      * p.output)        / 1_000_000;
  // Round to 6 decimal places — matches the NUMERIC(12,6) column.
  return Math.round(cost * 1_000_000) / 1_000_000;
}

// Records one row asynchronously. Returns immediately; the actual insert
// happens in the background. Never throws.
export function recordLlmUsage(args: RecordUsageArgs): void {
  if (process.env.VITEST) return;
  const { userId, endpoint, model, usage, success, meta } = args;
  const row = {
    user_id:               userId ?? null,
    endpoint,
    model,
    input_tokens:          usage?.input_tokens                ?? 0,
    cache_creation_tokens: usage?.cache_creation_input_tokens ?? 0,
    cache_read_tokens:     usage?.cache_read_input_tokens     ?? 0,
    output_tokens:         usage?.output_tokens               ?? 0,
    estimated_usd:         estimateUsd(model, usage),
    success:               success ?? true,
    meta:                  meta ?? {},
  };
  void supabase
    .from('llm_usage')
    .insert(row)
    .then(({ error }) => {
      if (error) console.warn('[llm_usage] insert failed:', error.message);
    })
    .catch((error: unknown) => {
      console.warn('[llm_usage] insert failed:', error instanceof Error ? error.message : String(error));
    });
}

// Records a "short-circuited" call — one where our own DB cache served
// the response and Claude was never hit. Tokens are zero; cost is zero.
// Useful to compute cache hit-rate per endpoint and to distinguish "we
// saved money" from "this user just didn't call".
export function recordShortCircuit(args: {
  userId:   string | null | undefined;
  endpoint: RecordUsageArgs['endpoint'];
  model:    string;
  meta?:    Record<string, unknown>;
}): void {
  if (process.env.VITEST) return;
  const row = {
    user_id:               args.userId ?? null,
    endpoint:              args.endpoint,
    model:                 args.model,
    input_tokens:          0,
    cache_creation_tokens: 0,
    cache_read_tokens:     0,
    output_tokens:         0,
    estimated_usd:         0,
    short_circuited:       true,
    success:               true,
    meta:                  args.meta ?? {},
  };
  void supabase
    .from('llm_usage')
    .insert(row)
    .then(({ error }) => {
      if (error) console.warn('[llm_usage] short-circuit insert failed:', error.message);
    })
    .catch((error: unknown) => {
      console.warn('[llm_usage] short-circuit insert failed:', error instanceof Error ? error.message : String(error));
    });
}
