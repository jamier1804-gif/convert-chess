// Quota middleware. Every paid endpoint calls `enforceQuota(...)` near the
// top of its handler; if the user is over their tier's limit for that
// endpoint, the call throws a structured 429 the UI can render as a
// paywall / upgrade prompt.
//
// Tier resolution is centralised here too: a Premium subscription OR an
// in-progress trial both count as 'premium'. Expired trial silently
// reverts to 'free' without needing a daily cron sweeper.

import { error } from '@sveltejs/kit';
import { createClient } from '@supabase/supabase-js';
import { PUBLIC_SUPABASE_URL } from '$env/static/public';
import { SUPABASE_SERVICE_ROLE_KEY } from '$env/static/private';

const supabase = createClient(PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

// ── Types ────────────────────────────────────────────────────────────────

export type Tier = 'free' | 'premium';

export type Endpoint =
  | 'chat'
  | 'narrative'
  | 'explain'
  | 'game-report'
  | 'import'
  | 'drill_attempt';

export type LimitKind =
  | 'lifetime'    // never resets — chat trial, first game review
  | 'daily'       // UTC day
  | 'weekly'      // ISO week
  | 'monthly'     // UTC month
  | 'unlimited';  // bypass — but still count for analytics

export interface QuotaLimit {
  kind:  LimitKind;
  limit: number;  // ignored when kind === 'unlimited'
}

export interface QuotaCheckResult {
  allowed:      true;
  tier:         Tier;
  endpoint:     Endpoint;
  used:         number;
  limit:        number | null;  // null on unlimited
  limit_kind:   LimitKind;
}

export interface QuotaBlockedResult {
  allowed:      false;
  tier:         Tier;
  endpoint:     Endpoint;
  used:         number;
  limit:        number;
  limit_kind:   LimitKind;
  reset_at:     string | null;  // ISO timestamp for renewable limits
  upgrade_to:   Tier | null;
}

// ── Tier configuration ───────────────────────────────────────────────────
//
// Single source of truth. Edit here, no other files need changes. Numbers
// chosen so 99% of real users never see the soft caps on Premium.

const LIMITS: Record<Tier, Partial<Record<Endpoint, QuotaLimit>>> = {
  free: {
    chat:             { kind: 'daily',    limit: 5    },  // one real exchange per day
    narrative:        { kind: 'lifetime', limit: 1    },  // 1 diagnosis ever — upgrade to redo
    'game-report':    { kind: 'monthly',  limit: 3    },  // 3/month — the "wow" feature
    explain:          { kind: 'daily',    limit: 5    },  // taste, not unlimited browsing
    import:           { kind: 'lifetime', limit: 1    },  // 1 batch, 100 games
    drill_attempt:    { kind: 'daily',    limit: 20   },
  },
  premium: {
    // Soft caps — invisible to normal users, abuse circuit-breakers only.
    chat:             { kind: 'monthly',  limit: 500  },
    narrative:        { kind: 'monthly',  limit: 100  },
    'game-report':    { kind: 'monthly',  limit: 200  },
    explain:          { kind: 'monthly',  limit: 5000 },
    import:           { kind: 'monthly',  limit: 30   },
    drill_attempt:    { kind: 'daily',    limit: 500  },
  },
};

// ── Period key generators ────────────────────────────────────────────────

function dayKey(d = new Date()):    string { return `d:${d.toISOString().slice(0, 10)}`; }
function monthKey(d = new Date()):  string { return `m:${d.toISOString().slice(0, 7)}`;  }
function weekKey(d = new Date()):   string {
  // ISO week key (year-Wnn). Matches Postgres date_part('week', ...).
  const target = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  const dayNum = target.getUTCDay() || 7;
  target.setUTCDate(target.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(target.getUTCFullYear(), 0, 1));
  const weekNum = Math.ceil((((target.getTime() - yearStart.getTime()) / 86_400_000) + 1) / 7);
  return `w:${target.getUTCFullYear()}-W${String(weekNum).padStart(2, '0')}`;
}

function periodKeyFor(kind: LimitKind): string {
  switch (kind) {
    case 'daily':     return dayKey();
    case 'weekly':    return weekKey();
    case 'monthly':   return monthKey();
    case 'lifetime':  return 'lifetime';
    case 'unlimited': return 'unlimited';  // never used; written for completeness
  }
}

// End-of-period timestamp for the UI to show "resets in X hours".
function periodResetAt(kind: LimitKind): string | null {
  const now = new Date();
  switch (kind) {
    case 'daily': {
      const t = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1));
      return t.toISOString();
    }
    case 'weekly': {
      const days = (7 - (now.getUTCDay() || 7)) + 1;
      const t = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + days));
      return t.toISOString();
    }
    case 'monthly': {
      const t = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1));
      return t.toISOString();
    }
    case 'lifetime':
    case 'unlimited':
      return null;
  }
}

// ── Tier resolution ──────────────────────────────────────────────────────

interface ProfileTierRow {
  tier:                TierString | null;
  trial_ends_at:       string | null;
  subscription_status: string | null;
}
type TierString = 'free' | 'premium';

// Returns the effective tier for a user, considering trial expiry. Anon
// users (null userId) are always 'free'. Missing profile row is also
// treated as 'free' — should be rare since the app creates profiles on
// signup, but we don't want to crash on a race.
export async function getEffectiveTier(userId: string | null): Promise<Tier> {
  if (!userId) return 'free';
  const { data } = await supabase
    .from('profiles')
    .select('tier, trial_ends_at, subscription_status')
    .eq('user_id', userId)
    .maybeSingle<ProfileTierRow>();
  if (!data) return 'free';

  // Premium with an active subscription always wins.
  if (data.tier === 'premium' && data.subscription_status === 'active') return 'premium';

  // Trial in progress (regardless of stored tier).
  if (data.trial_ends_at && Date.parse(data.trial_ends_at) > Date.now()) return 'premium';

  return 'free';
}

// ── Public API ───────────────────────────────────────────────────────────

export interface EnforceArgs {
  userId:   string | null;
  endpoint: Endpoint;
  // Skip the increment but still return the current state. Useful for
  // pre-flight checks where the endpoint may short-circuit on cache hit
  // and shouldn't be billed against the user's quota for that call.
  countOnly?: boolean;
  // Force a tier (for testing). Production should never set this.
  forceTier?: Tier;
}

// Throws a structured 429 when blocked. Returns the allowed result for
// the happy path. Anon users (null userId) are treated as free-tier;
// their counters are tracked under the special user_id 'anon:<ip-or-uid>'
// — but we don't have a UID for them yet, so we skip the counter and
// just allow if the free limit permits "0 used" (which it always does
// for endpoints that have a free allowance).
export async function enforceQuota(args: EnforceArgs): Promise<QuotaCheckResult> {
  const { userId, endpoint, countOnly } = args;
  const tier = args.forceTier ?? await getEffectiveTier(userId);
  const cfg = LIMITS[tier][endpoint];

  // Endpoint isn't gated for this tier — allow freely (no counter touch).
  if (!cfg) {
    return {
      allowed: true, tier, endpoint,
      used: 0, limit: null, limit_kind: 'unlimited',
    };
  }
  if (cfg.kind === 'unlimited') {
    return {
      allowed: true, tier, endpoint,
      used: 0, limit: null, limit_kind: 'unlimited',
    };
  }

  // Anonymous user hitting a gated endpoint → block immediately. They
  // need to sign up to start using their free allowance.
  if (!userId) {
    await logBlock(null, endpoint, tier, cfg.kind);
    throw structured429({
      tier, endpoint,
      used: 0, limit: cfg.limit, limit_kind: cfg.kind,
      reset_at: periodResetAt(cfg.kind),
      upgrade_to: 'premium',
    });
  }

  const period = periodKeyFor(cfg.kind);

  if (countOnly) {
    const { data } = await supabase.rpc('read_quota', {
      p_user_id: userId, p_period: period, p_endpoint: endpoint,
    });
    const used = (typeof data === 'number' ? data : 0);
    if (used >= cfg.limit) {
      await logBlock(userId, endpoint, tier, cfg.kind);
      throw structured429({
        tier, endpoint, used, limit: cfg.limit, limit_kind: cfg.kind,
        reset_at: periodResetAt(cfg.kind),
        upgrade_to: tier === 'free' ? 'premium' : null,
      });
    }
    return { allowed: true, tier, endpoint, used, limit: cfg.limit, limit_kind: cfg.kind };
  }

  // Atomic check-and-increment via Postgres function.
  const { data, error: dbErr } = await supabase.rpc('increment_quota_if_allowed', {
    p_user_id:  userId,
    p_period:   period,
    p_endpoint: endpoint,
    p_limit:    cfg.limit,
  });
  if (dbErr) {
    // Fail-open on infrastructure errors — better to serve a request and
    // log it than to block a paying user because the DB hiccupped.
    console.warn('[quota] rpc failed, allowing through:', dbErr.message);
    return { allowed: true, tier, endpoint, used: 0, limit: cfg.limit, limit_kind: cfg.kind };
  }
  const row = Array.isArray(data) ? data[0] : data;
  const allowed   = !!row?.allowed;
  const new_count = (row?.new_count ?? 0) as number;

  if (!allowed) {
    await logBlock(userId, endpoint, tier, cfg.kind);
    throw structured429({
      tier, endpoint,
      used:       new_count,
      limit:      cfg.limit,
      limit_kind: cfg.kind,
      reset_at:   periodResetAt(cfg.kind),
      upgrade_to: tier === 'free' ? 'premium' : null,
    });
  }

  return {
    allowed: true, tier, endpoint,
    used: new_count, limit: cfg.limit, limit_kind: cfg.kind,
  };
}

// ── helpers ──────────────────────────────────────────────────────────────

async function logBlock(
  userId:   string | null,
  endpoint: Endpoint,
  tier:     Tier,
  kind:     LimitKind,
): Promise<void> {
  try {
    await supabase.from('quota_429s').insert({
      user_id:      userId,
      endpoint,
      current_tier: tier,
      limit_kind:   kind,
    });
  } catch (e: any) {
    // Telemetry failures must NEVER take a real response down with them.
    console.warn('[quota] block-telemetry insert failed:', e?.message ?? e);
  }
}

function structured429(body: Omit<QuotaBlockedResult, 'allowed'>): App.Error {
  // SvelteKit's `error()` accepts a string; we encode the structured payload
  // as JSON so the client can parse it back. The first-line error message
  // is human-readable for log readers.
  return error(429, JSON.stringify({
    error: 'quota_exceeded',
    ...body,
  })) as unknown as App.Error;
}
