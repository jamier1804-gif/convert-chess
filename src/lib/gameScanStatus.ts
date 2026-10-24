// Remembers, on this device, whether the player has already run the free
// game scan (GameScanCard.svelte). Lets prompts like the lesson-end button
// hide themselves for players who already have a report.

const KEY = 'cc_game_scanned';

export function hasScanned(): boolean {
  try {
    return localStorage.getItem(KEY) === '1';
  } catch {
    return false;
  }
}

export function markScanned(): void {
  try {
    localStorage.setItem(KEY, '1');
  } catch {
    // storage disabled — the prompt may reappear next visit, harmless
  }
}
