// Wrapper around fetch() that automatically attaches the Supabase session
// JWT as a Bearer token. Use this for every call to a paid/authenticated
// API endpoint so the server can verify "who" the request is from without
// trusting a userId field in the body.
//
// Also handles 429 quota_exceeded responses: when an endpoint returns one,
// we populate the global paywall store so PaywallModal can render. The
// caller still receives the failed Response (so existing `!res.ok` paths
// keep working) and doesn't need to know about quotas.

import { supabase } from './supabase';
import { showPaywall, type QuotaExceededPayload } from './stores/paywall';

export async function authedFetch(input: RequestInfo | URL, init: RequestInit = {}): Promise<Response> {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;

  const headers = new Headers(init.headers ?? {});
  if (token && !headers.has('authorization')) {
    headers.set('Authorization', `Bearer ${token}`);
  }
  const res = await fetch(input, { ...init, headers });

  if (res.status === 429) {
    // SvelteKit serialises thrown errors as { message: "<our-payload>" }.
    // Try both that shape and the raw payload (in case middleware ever
    // returns it directly).
    try {
      const cloned = res.clone();
      const body = await cloned.json();
      const inner = typeof body?.message === 'string' ? safeParse(body.message) : body;
      if (inner?.error === 'quota_exceeded') {
        showPaywall(inner as QuotaExceededPayload);
      }
    } catch {
      // Non-JSON 429 (e.g. upstream rate-limit) — ignore, return as-is.
    }
  }
  return res;
}

function safeParse(s: string): unknown {
  try { return JSON.parse(s); } catch { return null; }
}
