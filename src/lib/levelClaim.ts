import { authedFetch } from '$lib/authedFetch';

// After a guest signs in, move the exams they took on this browser onto
// their account (once per browser session; the server is idempotent).
const KEY = 'cc_level_claimed_v1';

export async function claimGuestLevelsOnce(userId: string): Promise<void> {
  try {
    if (sessionStorage.getItem(KEY) === userId) return;
    sessionStorage.setItem(KEY, userId);
  } catch { /* storage unavailable: claim anyway */ }
  await authedFetch('/api/levels/claim', { method: 'POST' }).catch(() => null);
}
