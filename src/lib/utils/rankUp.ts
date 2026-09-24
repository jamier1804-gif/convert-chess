// Leaderboard rank-up toast: after a score submits, check whether the
// player's weekly rank for that mode improved since last time we checked,
// and if so, surface it. Reuses the same ranking the leaderboard page
// itself computes server-side — no separate scoring logic to keep in sync.
import { get } from 'svelte/store';
import { currentUser } from '$lib/stores/auth';
import { pushToast } from '$lib/stores/toast';

function storageKey(mode: string): string {
  return `arcade-rank-${mode}`;
}

export async function checkRankUpAndNotify(mode: string): Promise<void> {
  const user = get(currentUser);
  if (!user?.id || typeof localStorage === 'undefined') return;

  let userRank: number | null;
  try {
    const res = await fetch(
      `/api/arcade/leaderboard?mode=${encodeURIComponent(mode)}&period=weekly&userId=${encodeURIComponent(user.id)}`,
    );
    if (!res.ok) return;
    const data = await res.json();
    userRank = typeof data.userRank === 'number' ? data.userRank : null;
  } catch {
    return;
  }
  if (userRank === null) return;

  const key = storageKey(mode);
  const prevRaw = localStorage.getItem(key);
  const prevRank = prevRaw ? parseInt(prevRaw, 10) : null;

  if (prevRank !== null && Number.isFinite(prevRank) && userRank < prevRank) {
    const passed = prevRank - userRank;
    const text = userRank === 1
      ? `You're #1 on the leaderboard this week!`
      : passed === 1
        ? `You climbed to #${userRank} this week!`
        : `You passed ${passed} players — now #${userRank} this week!`;
    pushToast('rank-up', text);
  }
  localStorage.setItem(key, String(userRank));
}
