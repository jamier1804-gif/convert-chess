import { writable } from 'svelte/store';
import { browser } from '$app/environment';
import { supabase } from '$lib/supabase';
import type { User } from '@supabase/supabase-js';

// undefined = still loading, null = confirmed not logged in
export const currentUser = writable<User | null | undefined>(undefined);
export const authLoading = writable<boolean>(true);
export const isGuest = writable<boolean>(false);
// Separate an explicit user action ("save progress", gated replay, profile)
// from the automatic route guard. Public routes suppress the latter, but must
// still be able to open auth when the visitor asks for an account-bound action.
export const authModalRequested = writable<boolean>(false);
export type AuthPromptReason = 'default' | 'nav-signup' | 'profile-edit' | 'training-continue' | 'first-completed-run' | 'guest-limit' | 'premium-trial' | 'rating-save' | 'lesson-save' | 'sign-in';
export const authPromptReason = writable<AuthPromptReason>('default');

// Return the user to wherever they triggered sign-in from (e.g. /pricing),
// not always the homepage — otherwise a signed-out visitor starting a
// checkout from pricing gets stranded on / after actually completing auth.
function currentPath(): string {
  if (returnPath) return `${window.location.origin}${returnPath}`;
  return `${window.location.origin}${window.location.pathname}${window.location.search}`;
}

// A page to land on after sign-in instead of the current one (e.g. a guest
// saving their rating test lands on their journey, not back on the test).
let returnPath: string | null = null;
export function setAuthReturnPath(path: string | null): void {
  returnPath = path && path.startsWith('/') && !path.startsWith('//') ? path : null;
}

// If the auth service is slow (e.g. a stale session's refresh is hanging and
// holding supabase-js's auth lock), the redirect never starts and the button
// would look dead. Give up after this long so the modal can say so.
const GOOGLE_REDIRECT_TIMEOUT_MS = 8000;

/** Starts the Google redirect; resolves with an error message if it can't. */
export async function signInWithGoogle(): Promise<{ error: string | null }> {
  const attempt = supabase.auth
    .signInWithOAuth({ provider: 'google', options: { redirectTo: currentPath() } })
    .then(({ error }) => ({ error: error?.message ?? null }))
    .catch((e: unknown) => ({ error: e instanceof Error ? e.message : 'sign_in_failed' }));
  const timeout = new Promise<{ error: string }>((resolve) =>
    setTimeout(() => resolve({ error: 'timeout' }), GOOGLE_REDIRECT_TIMEOUT_MS),
  );
  return Promise.race([attempt, timeout]);
}

// A brand-new account sees the pricing page once, straight after signing
// up (Google or email). "Continue on the free plan" there carries on to
// wherever they were heading (?next=).
const NEW_ACCOUNT_MS = 10 * 60_000;
const PRICING_SKIP_PREFIXES = ['/pricing', '/onboarding', '/reset-password', '/admin', '/account'];
let redirectingToPricing = false;

function showPricingAfterSignup(event: string, user: User): void {
  if (event !== 'SIGNED_IN') return;
  const created = Date.parse(user.created_at ?? '');
  if (!Number.isFinite(created) || Date.now() - created > NEW_ACCOUNT_MS) return;
  const path = window.location.pathname;
  if (PRICING_SKIP_PREFIXES.some((prefix) => path.startsWith(prefix))) return;
  const key = `cc_signup_pricing_${user.id}`;
  try {
    if (localStorage.getItem(key)) return;
    localStorage.setItem(key, '1');
  } catch { return; }
  redirectingToPricing = true;
  const next = returnPath ?? `${path}${window.location.search}`;
  window.location.assign(`/pricing?from=signup&next=${encodeURIComponent(next)}`);
}

/** Where the page should go once a password sign-in succeeds (no redirect happens, unlike Google). */
function goToReturnPath(): void {
  if (redirectingToPricing) return;
  if (returnPath && returnPath !== `${window.location.pathname}${window.location.search}`) {
    window.location.assign(currentPath());
  }
}

/** Plain-language versions of Supabase's auth errors. */
function friendlyAuthError(message: string): string {
  const m = message.toLowerCase();
  if (m.includes('invalid login credentials')) return 'That email and password don’t match. Try again, or reset your password.';
  if (m.includes('already registered') || m.includes('already been registered')) return 'There’s already an account with that email. Sign in instead.';
  if (m.includes('email not confirmed')) return 'Confirm your email first: we sent you a link when you signed up.';
  if (m.includes('password should be') || m.includes('weak password')) return 'Choose a longer password (at least 8 characters).';
  if (m.includes('rate limit') || m.includes('too many')) return 'Too many attempts. Wait a minute and try again.';
  return message;
}

/**
 * Create an account with email and password. `confirm` is true when the
 * Supabase project requires email confirmation, so there's no session yet.
 */
export async function signUpWithPassword(email: string, password: string): Promise<{ error: string | null; confirm: boolean }> {
  const { data, error } = await supabase.auth.signUp({ email, password, options: { emailRedirectTo: currentPath() } });
  if (error) return { error: friendlyAuthError(error.message), confirm: false };
  // An existing, confirmed email comes back with no identities (Supabase
  // doesn't reveal it as an error); say so rather than "check your inbox".
  if (data.user && (data.user.identities?.length ?? 0) === 0) {
    return { error: 'There’s already an account with that email. Sign in instead.', confirm: false };
  }
  if (!data.session) return { error: null, confirm: true };
  goToReturnPath();
  return { error: null, confirm: false };
}

export async function signInWithPassword(email: string, password: string): Promise<{ error: string | null }> {
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return { error: friendlyAuthError(error.message) };
  goToReturnPath();
  return { error: null };
}

/** Email a link to /reset-password, where the player chooses a new password. */
export async function sendPasswordReset(email: string): Promise<{ error: string | null }> {
  const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/reset-password` });
  return { error: error ? friendlyAuthError(error.message) : null };
}

export async function updatePassword(password: string): Promise<{ error: string | null }> {
  const { error } = await supabase.auth.updateUser({ password });
  return { error: error ? friendlyAuthError(error.message) : null };
}

export function continueAsGuest(): void {
  try { localStorage.setItem('guestMode', 'true'); } catch { /* private/storage-restricted browser */ }
  isGuest.set(true);
  authModalRequested.set(false);
  authPromptReason.set('default');
}

export function showSignInModal(reason: AuthPromptReason = 'default'): void {
  try { localStorage.removeItem('guestMode'); } catch { /* private/storage-restricted browser */ }
  isGuest.set(false);
  authPromptReason.set(reason);
  authModalRequested.set(true);
}

export async function signOut(options: { flush?: boolean; redirectTo?: string | null } = {}): Promise<void> {
  const { flush = true, redirectTo = '/' } = options;
  // Save the last unsynced progress while still signed in, then remove the
  // account's data from this browser (it's all on the server and comes back
  // on sign-in). A full reload resets the in-memory stores too, so nothing
  // from the old session is shown or written back.
  const { flushProgress, clearLocalProgress } = await import('./progressSync');
  if (flush) await flushProgress();
  await supabase.auth.signOut();
  clearLocalProgress();
  localStorage.removeItem('guestMode');
  isGuest.set(false);
  authModalRequested.set(false);
  authPromptReason.set('default');
  if (redirectTo !== null) window.location.assign(redirectTo);
}

// Call once from +layout.svelte onMount.
// Returns an unsubscribe function for cleanup.
export function initAuth(onUserReady: (uid: string) => void): () => void {
  if (!browser) return () => {};

  if (localStorage.getItem('guestMode') === 'true') {
    isGuest.set(true);
  }

  // onAuthStateChange fires immediately with the current session,
  // and again after an OAuth redirect (Supabase parses the URL hash automatically).
  const { data: { subscription } } = supabase.auth.onAuthStateChange(
    (event, session) => {
      const user = session?.user ?? null;
      currentUser.set(user);
      authLoading.set(false);

      if (user) {
        localStorage.removeItem('guestMode');
        isGuest.set(false);
        authModalRequested.set(false);
        authPromptReason.set('default');
        onUserReady(user.id);
        showPricingAfterSignup(event, user);
      }
    }
  );

  // onAuthStateChange only fires once any stored session has been checked,
  // which needs the auth service when that session must be refreshed. If the
  // service is slow, don't leave the sign-in modal blocked behind it: treat
  // the visitor as signed out until a session actually arrives.
  const loadingFallback = setTimeout(() => {
    currentUser.update((u) => (u === undefined ? null : u));
    authLoading.set(false);
  }, 4000);

  return () => { clearTimeout(loadingFallback); subscription.unsubscribe(); };
}
