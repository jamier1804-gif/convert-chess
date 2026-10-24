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
export type AuthPromptReason = 'default' | 'profile-edit' | 'training-continue' | 'first-completed-run' | 'guest-limit' | 'premium-trial' | 'rating-save' | 'lesson-save' | 'free-sample';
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

export async function signInWithEmail(email: string): Promise<{ error: string | null }> {
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: { emailRedirectTo: currentPath() },
  });
  return { error: error?.message ?? null };
}

/** Password login used by the private reporting page's dedicated viewer. */
export async function signInWithPassword(email: string, password: string): Promise<{ error: string | null }> {
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  return { error: error?.message ?? null };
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

export async function signOut(): Promise<void> {
  await supabase.auth.signOut();
  localStorage.removeItem('guestMode');
  isGuest.set(false);
  authModalRequested.set(false);
  authPromptReason.set('default');
  // currentUser will be updated by onAuthStateChange listener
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
    (_event, session) => {
      const user = session?.user ?? null;
      currentUser.set(user);
      authLoading.set(false);

      if (user) {
        localStorage.removeItem('guestMode');
        isGuest.set(false);
        authModalRequested.set(false);
        authPromptReason.set('default');
        onUserReady(user.id);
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
