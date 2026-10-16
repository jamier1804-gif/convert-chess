import { browser } from '$app/environment';
import { LEVELS, type LevelId } from '$lib/levels';

// The chapter a player chose to focus on. Kept in this browser for now;
// onboarding also saves it to the player's profile.
const KEY = 'cc-journey-focus';

export function readFocusLevel(): LevelId | null {
  if (!browser) return null;
  try {
    const value = Number(localStorage.getItem(KEY));
    return LEVELS.some((level) => level.id === value) ? (value as LevelId) : null;
  } catch {
    return null;
  }
}

export function writeFocusLevel(level: LevelId): void {
  if (!browser) return;
  try { localStorage.setItem(KEY, String(level)); } catch { /* storage disabled */ }
}
