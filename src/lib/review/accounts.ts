// The Lichess and Chess.com usernames a player reviews games for. A signed-in player's are kept with their account (they
// ride in the synced progress blob), so they are there on every device and never typed twice; a guest's last only for
// the tab, because nothing a guest does is saved. Changing one is a single edit.

import { progressPersistenceEnabled } from '$lib/progressPersistence';
import type { Platform } from './types';

export const REVIEW_ACCOUNTS_KEY = 'cc-review-accounts';
/** What the page used before usernames could be changed: one name and the site it was for. */
const LEGACY_KEY = 'cc-review-account';

export interface ReviewAccounts {
  lichess?: string;
  chesscom?: string;
  /** The site reviewed last, so the page opens on it. */
  last?: Platform;
  /** When it was last changed (ISO): the newer of two devices' copies wins. */
  at?: string;
}

const valid = (value: unknown): value is ReviewAccounts => !!value && typeof value === 'object' && !Array.isArray(value);
const clean = (name: unknown) => (typeof name === 'string' ? name.trim().slice(0, 40) : '');

function parse(text: string | null): ReviewAccounts {
  try {
    const value = JSON.parse(text ?? 'null');
    if (!valid(value)) return {};
    const out: ReviewAccounts = {};
    if (clean(value.lichess)) out.lichess = clean(value.lichess);
    if (clean(value.chesscom)) out.chesscom = clean(value.chesscom);
    if (value.last === 'chesscom' || value.last === 'lichess') out.last = value.last;
    if (typeof value.at === 'string') out.at = value.at;
    return out;
  } catch {
    return {};
  }
}

const fromStorage = (storage: () => Storage, key: string): ReviewAccounts => {
  try { return parse(storage().getItem(key)); } catch { return {}; }
};

/** The saved usernames: the account's if there is one, else this tab's. */
export function readReviewAccounts(): ReviewAccounts {
  const kept = fromStorage(() => localStorage, REVIEW_ACCOUNTS_KEY);
  const tab = fromStorage(() => sessionStorage, REVIEW_ACCOUNTS_KEY);
  const best = (kept.at ?? '') >= (tab.at ?? '') ? { ...tab, ...kept } : { ...kept, ...tab };
  if (best.lichess || best.chesscom) return best;
  // The one-name format from before: carry it over so nobody has to type theirs again.
  try {
    const legacy = JSON.parse(localStorage.getItem(LEGACY_KEY) ?? 'null');
    const name = clean(legacy?.username);
    if (name) return legacy.platform === 'chesscom' ? { chesscom: name, last: 'chesscom' } : { lichess: name, last: 'lichess' };
  } catch { /* nothing saved */ }
  return best;
}

/** Remember `username` for `platform` (an empty one forgets it). Returns what is now saved. */
export function saveReviewAccount(platform: Platform, username: string, now: Date = new Date()): ReviewAccounts {
  const name = clean(username);
  const next: ReviewAccounts = { ...readReviewAccounts(), last: platform, at: now.toISOString() };
  if (name) next[platform] = name; else delete next[platform];
  const storage = progressPersistenceEnabled() ? () => localStorage : () => sessionStorage;
  try { storage().setItem(REVIEW_ACCOUNTS_KEY, JSON.stringify(next)); } catch { /* storage unavailable: not remembered */ }
  if (progressPersistenceEnabled()) import('$lib/stores/progressSync').then(({ pushProgress }) => pushProgress()).catch(() => { /* synced next time */ });
  return next;
}

/** Two devices' copies: whichever was changed last. */
export function mergeReviewAccounts(local: ReviewAccounts | null | undefined, server: ReviewAccounts | null | undefined): ReviewAccounts {
  const a = valid(local) ? local : {};
  const b = valid(server) ? server : {};
  return (b.at ?? '') > (a.at ?? '') ? { ...a, ...b } : { ...b, ...a };
}
