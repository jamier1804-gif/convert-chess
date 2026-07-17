import { writable } from 'svelte/store';
import { browser } from '$app/environment';
import { supabase } from '$lib/supabase';
import type { User } from '@supabase/supabase-js';

// undefined = still loading, null = confirmed not logged in
export const currentUser = writable<User | null | undefined>(undefined);
export const authLoading = writable<boolean>(true);
export const isGuest = writable<boolean>(false);

export async function signInWithGoogle(): Promise<void> {
  await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo: `${window.location.origin}/` },
  });
}

export async function signInWithEmail(email: string): Promise<{ error: string | null }> {
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: { emailRedirectTo: `${window.location.origin}/` },
  });
  return { error: error?.message ?? null };
}

export function continueAsGuest(): void {
  localStorage.setItem('guestMode', 'true');
  isGuest.set(true);
}

export function showSignInModal(): void {
  localStorage.removeItem('guestMode');
  isGuest.set(false);
}

export async function signOut(): Promise<void> {
  await supabase.auth.signOut();
  localStorage.removeItem('guestMode');
  isGuest.set(false);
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
        onUserReady(user.id);
      }
    }
  );

  return () => subscription.unsubscribe();
}
