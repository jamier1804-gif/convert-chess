// Wrapper around fetch() that automatically attaches the Supabase session
// JWT as a Bearer token. Use this for every call to a paid/authenticated
// API endpoint so the server can verify "who" the request is from without
// trusting a userId field in the body.
//
// Also handles 429 quota_exceeded responses: when an endpoint returns one,
// we populate the global paywall store so PaywallModal can render. The
// caller still receives the failed Response (so existing `!res.ok` paths
// keep working) and doesn't need to know about quotas.

import { get } from 'svelte/store';
import { showPaywall, type QuotaExceededPayload } from './stores/paywall';
import { authAccessToken, authLoading, showSignInModal } from './stores/auth';

async function accessTokenWhenReady(): Promise<string | null> {
  if (!get(authLoading)) return get(authAccessToken);
  return new Promise((resolve) => {
    const unsubscribe = authLoading.subscribe((loading) => {
      if (!loading) {
        resolve(get(authAccessToken));
        queueMicrotask(unsubscribe);
      }
    });
  });
}

export async function authedFetch(input: RequestInfo | URL, init: RequestInit = {}): Promise<Response> {
  const token = await accessTokenWhenReady();

  const headers = new Headers(init.headers ?? {});
  if (token && !headers.has('authorization')) {
    headers.set('Authorization', `Bearer ${token}`);
  }
  if (!token) {
    // Every call here is guaranteed a 401 server-side with no Authorization
    // header at all — worth a trace, since from the caller's view this
    // looks identical to the server silently rejecting a valid session.
    console.error('[authedFetch] sending request with no access token', input);
  }

  const res = await fetch(input, { ...init, headers });

  // Authenticated product endpoints must never silently degrade into an
  // unlimited guest mode. Open the existing sign-in prompt and let callers
  // stop before beginning the run.
  if (res.status === 401) {
    console.error('[authedFetch] 401 from', input, '— session invalid or expired, reopening sign-in');
    showSignInModal();
  }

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
