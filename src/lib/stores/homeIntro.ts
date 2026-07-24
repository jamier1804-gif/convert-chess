import { writable } from 'svelte/store';

// True once the visitor has finished (or moved past) the homepage cold-open
// Safe-or-Blunder test. Until then, the global auth modal is suppressed on `/`
// (see +layout.svelte) so a first-time visitor can play five positions before
// being asked to sign up. Session-scoped: a reload mid-session won't re-gate.

const KEY = 'cc-home-intro-done';

function read(): boolean {
  try {
    return typeof sessionStorage !== 'undefined' && sessionStorage.getItem(KEY) === '1';
  } catch {
    return false;
  }
}

function createHomeIntro() {
  const { subscribe, set } = writable<boolean>(read());
  return {
    subscribe,
    /** Mark the intro as done — lets the auth modal show on the homepage. */
    complete() {
      try {
        sessionStorage.setItem(KEY, '1');
      } catch {
        /* storage disabled — in-memory flag still flips */
      }
      set(true);
    }
  };
}

export const homeIntro = createHomeIntro();
