// First-party analytics ingest.
//
// POST /api/analytics  { events: EnrichedEvent[] }  → { ok: true, accepted: n }
//
// Anonymous-friendly: no auth required. If a valid bearer token is present we
// stamp the AUTHORITATIVE user_id from it (never trusting a user_id in the
// body). Environment is likewise stamped server-side when ANALYTICS_ENV is set,
// so a production deploy can't be polluted by a mislabelled client. Events are
// written with the service role into `analytics_events` (see supabase/analytics_events.sql).
//
// Responses: 200 when stored (or deliberately ignored), 4xx for requests that
// will never be accepted, 500 when the database write failed — the client
// retries those, and the per-event event_id makes a retry safe: an event
// already stored is skipped, not stored twice.

import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { createClient } from '@supabase/supabase-js';
import { PUBLIC_SUPABASE_URL } from '$env/static/public';
import { SUPABASE_SERVICE_ROLE_KEY } from '$env/static/private';
import { env } from '$env/dynamic/private';
import { getUserFromRequest } from '$lib/server/auth';
import { isNewAccount } from '$lib/server/funnel';
import { isDeclaredCrawler, validEventId } from '$lib/server/analyticsIngest';

const supabase = createClient(PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const MAX_BATCH = 50;
const MAX_EVENT_LEN = 64;
const MAX_PROPS_BYTES = 8_000;
const ALLOWED_ENVIRONMENTS = new Set(['production', 'preview', 'development']);
const ALLOWED_DEVICES = new Set(['mobile', 'tablet', 'desktop']);
// Clients may never send these: they are recorded by the server only.
const SERVER_ONLY_EVENTS = new Set(['sign_up', 'trial_started', 'first_payment', 'recurring_payment', 'checkout_paid', 'payment_refunded', 'payment_failed']);
// Accounts already given their sign_up row by this server process.
const signUpRecorded = new Set<string>();

function clampStr(v: unknown, max = 512): string | null {
  if (typeof v !== 'string') return null;
  return v.slice(0, max);
}

// Postgres / PostgREST errors meaning "event_id isn't set up yet"
// (supabase/20261013_analytics_event_id.sql hasn't run).
const MISSING_EVENT_ID_SUPPORT = new Set(['42703', 'PGRST204', '42P10']);

type Row = Record<string, unknown>;

async function store(rows: Row[]): Promise<{ message: string; code?: string } | null> {
  const { error } = await supabase
    .from('analytics_events')
    .upsert(rows, { onConflict: 'event_id', ignoreDuplicates: true });
  if (!error || !MISSING_EVENT_ID_SUPPORT.has(error.code ?? '')) return error;
  console.warn('[analytics] event_id not available yet, storing without de-duplication:', error.message);
  const { error: plainErr } = await supabase
    .from('analytics_events')
    .insert(rows.map(({ event_id: _drop, ...rest }) => rest));
  return plainErr;
}

export const POST: RequestHandler = async ({ request }) => {
  // Our pages send this same-origin. A browser marks a post from another
  // site 'cross-site'; refuse it so other pages can't inject events.
  if (request.headers.get('sec-fetch-site') === 'cross-site') {
    return json({ ok: false, error: 'cross_site' }, { status: 403 });
  }

  const body = await request.json().catch(() => undefined);
  if (body === undefined) return json({ ok: false, error: 'invalid_json' }, { status: 400 });
  const rawEvents: unknown[] = Array.isArray(body?.events) ? body.events : [];
  if (rawEvents.length === 0) return json({ ok: true, accepted: 0 });

  // Self-declared crawlers and headless tools rendering our pages. Checked
  // against the request header only; the user agent is never stored.
  if (isDeclaredCrawler(request.headers.get('user-agent'))) {
    return json({ ok: true, accepted: 0, ignored: rawEvents.length });
  }

  const user = await getUserFromRequest(request); // null when anonymous — that's fine

  // Environment is authoritative server-side when configured, else trust the
  // client's self-report (so preview/dev deployments can label themselves).
  const forcedEnv = env.ANALYTICS_ENV && ALLOWED_ENVIRONMENTS.has(env.ANALYTICS_ENV)
    ? env.ANALYTICS_ENV
    : null;

  const rows = rawEvents.slice(0, MAX_BATCH).flatMap((raw: any) => {
    const event = clampStr(raw?.event, MAX_EVENT_LEN);
    const anonymous_id = clampStr(raw?.anonymous_id, 64);
    // Drop malformed / bot-ish events (no event name or no anonymous id).
    if (!event || !anonymous_id || SERVER_ONLY_EVENTS.has(event)) return [];

    let props = raw?.props;
    if (props == null || typeof props !== 'object' || Array.isArray(props)) props = {};
    if (JSON.stringify(props).length > MAX_PROPS_BYTES) props = { _dropped: 'props_too_large' };

    const clientEnv = clampStr(raw?.environment, 16);
    const environment = forcedEnv
      ?? (clientEnv && ALLOWED_ENVIRONMENTS.has(clientEnv) ? clientEnv : 'production');

    const device = clampStr(raw?.device, 12);

    return [{
      event,
      event_id: validEventId(raw?.event_id),
      anonymous_id,
      session_id: clampStr(raw?.session_id, 64),
      user_id: user?.id ?? null, // AUTHORITATIVE — from token, never from body
      environment,
      experience_version: clampStr(raw?.experience_version, 32),
      intro_set_version: clampStr(raw?.intro_set_version, 32),
      path: clampStr(raw?.path, 512),
      referrer: clampStr(raw?.referrer, 1024),
      acquisition: raw?.acquisition && typeof raw.acquisition === 'object' ? raw.acquisition : null,
      device: device && ALLOWED_DEVICES.has(device) ? device : null,
      client_ts: clampStr(raw?.client_ts, 40),
      props,
    }];
  });

  if (rows.length === 0) return json({ ok: true, accepted: 0 });

  const insErr = await store(rows);
  if (insErr) {
    // Reported as a failure so the client retries and the error is visible
    // in the server logs; the page itself never depends on this response.
    console.error('[analytics] insert failed:', insErr.code ?? '', insErr.message);
    return json({ ok: false, accepted: 0, error: 'store_failed' }, { status: 500 });
  }

  // A new account's first consented analytics records one server-confirmed
  // sign_up, attributed to this browser. Returning sign-ins never qualify,
  // and a unique index (supabase/20261012_funnel_billing_events.sql) stops a
  // second one for the same account.
  if (user && !signUpRecorded.has(user.id) && isNewAccount(user.createdAt, Date.now())) {
    signUpRecorded.add(user.id);
    const first = rows[0];
    const { error: signUpErr } = await supabase.from('analytics_events').insert({
      event: 'sign_up',
      anonymous_id: first.anonymous_id,
      session_id: first.session_id,
      user_id: user.id,
      environment: first.environment,
      path: first.path,
      referrer: first.referrer,
      acquisition: first.acquisition,
      device: first.device,
      props: { account_created_at: user.createdAt },
    });
    if (signUpErr && signUpErr.code !== '23505') console.warn('[analytics] sign_up insert failed:', signUpErr.message);
  }
  return json({ ok: true, accepted: rows.length });
};
