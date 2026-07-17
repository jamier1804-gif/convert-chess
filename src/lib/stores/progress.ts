import { writable } from 'svelte/store';
import { browser } from '$app/environment';

export type PieceSet = 'cburnett' | 'custom';
export const pieceSet = writable<PieceSet>('cburnett');

export type BoardTheme = 'green' | 'brown' | 'blue' | 'pink';
export const boardTheme = writable<BoardTheme>('green');

export const boardSize = writable<number>(560);

export const userName = writable<string>('Chess Player');
export const avatarPiece = writable<string>('♚');
export const customAvatarUrl = writable<string | null>(null);

export const lastVisited = writable<string | null>(null);

export const userId = writable<string>('');

// 1. Define Stores
export const completedDrills = writable<string[]>([]);
export const practiceCompletedDrills = writable<string[]>([]);
export const playerRating = writable<number>(800);
export const drillFailCounts = writable<Record<string, number>>({});

export const loginStreak = writable<number>(0);
export const loginDates = writable<string[]>([]);
export const puzzleStreak = writable<number>(0);
export const memberSince = writable<string | null>(null);

// 2. Browser Logic (Load/Save)
if (browser) {
  // --- LOAD LEARN DATA ---
  const storedLearn = localStorage.getItem('completedDrills');
  let initialCompletedCount = 0;
  if (storedLearn) {
    try {
      const arr = JSON.parse(storedLearn);
      completedDrills.set(arr);
      initialCompletedCount = arr.length;
    } catch (e) { console.error(e); }
  }

  // --- PLAYER RATING ---
  // v2: recalculate for all users to fix old inflated migration formula
  const RATING_VERSION = '2';
  const storedRatingStr = localStorage.getItem('playerRating');
  const storedRatingVersion = localStorage.getItem('ratingVersion');
  if (storedRatingStr && storedRatingVersion === RATING_VERSION) {
    playerRating.set(parseInt(storedRatingStr));
  } else {
    // Reset to fair baseline: 2 pts per completed drill, capped at 1000
    const recalculated = Math.min(1000, 800 + initialCompletedCount * 2);
    playerRating.set(recalculated);
    localStorage.setItem('playerRating', String(recalculated));
    localStorage.setItem('ratingVersion', RATING_VERSION);
  }

  const storedPractice = localStorage.getItem('practiceCompletedDrills');
  if (storedPractice) {
    try { practiceCompletedDrills.set(JSON.parse(storedPractice)); }
    catch (e) { console.error(e); }
  }

  // --- PUZZLE STREAK ---
  const storedPuzzleStreak = parseInt(localStorage.getItem('puzzleStreak') || '0');
  puzzleStreak.set(storedPuzzleStreak);
  puzzleStreak.subscribe(val => localStorage.setItem('puzzleStreak', String(val)));

  // --- LOGIN DATES (for 7-day calendar) ---
  const today = new Date().toDateString();
  const storedDates = localStorage.getItem('loginDates');
  if (storedDates) {
    try { loginDates.set(JSON.parse(storedDates)); } catch (e) { /* noop */ }
  }
  loginDates.update(dates => {
    if (!dates.includes(today)) return [...dates, today];
    return dates;
  });
  loginDates.subscribe(val => localStorage.setItem('loginDates', JSON.stringify(val)));

  // --- MEMBER SINCE ---
  const storedMemberSince = localStorage.getItem('memberSince');
  if (storedMemberSince) {
    memberSince.set(storedMemberSince);
  } else {
    const firstVisit = new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
    localStorage.setItem('memberSince', firstVisit);
    memberSince.set(firstVisit);
  }

  // --- PIECE SET ---
  const storedPieceSet = localStorage.getItem('pieceSet');
  if (storedPieceSet === 'custom') pieceSet.set('custom');
  pieceSet.subscribe(val => localStorage.setItem('pieceSet', val));

  // --- BOARD THEME ---
  const storedBoardTheme = localStorage.getItem('boardTheme');
  if (storedBoardTheme === 'brown' || storedBoardTheme === 'blue' || storedBoardTheme === 'pink') boardTheme.set(storedBoardTheme);
  boardTheme.subscribe(val => localStorage.setItem('boardTheme', val));

  // --- BOARD SIZE ---
  const storedBoardSize = parseInt(localStorage.getItem('boardSize') || '');
  if (!isNaN(storedBoardSize) && storedBoardSize >= 400 && storedBoardSize <= 800) boardSize.set(storedBoardSize);
  boardSize.subscribe(val => localStorage.setItem('boardSize', String(val)));

  // --- USER NAME ---
  const storedUserName = localStorage.getItem('userName');
  if (storedUserName) userName.set(storedUserName);
  userName.subscribe(val => localStorage.setItem('userName', val));

  // --- AVATAR PIECE ---
  const storedAvatarPiece = localStorage.getItem('avatarPiece');
  if (storedAvatarPiece) avatarPiece.set(storedAvatarPiece);
  avatarPiece.subscribe(val => localStorage.setItem('avatarPiece', val));

  // --- CUSTOM AVATAR URL ---
  const storedAvatarUrl = localStorage.getItem('customAvatarUrl');
  if (storedAvatarUrl) customAvatarUrl.set(storedAvatarUrl);
  customAvatarUrl.subscribe(val => {
    if (val) localStorage.setItem('customAvatarUrl', val);
    else localStorage.removeItem('customAvatarUrl');
  });

  // --- LOAD LAST VISITED ---
  const storedLastVisited = localStorage.getItem('lastVisited');
  if (storedLastVisited) lastVisited.set(storedLastVisited);

  // --- DRILL FAIL COUNTS ---
  const storedFailCounts = localStorage.getItem('drillFailCounts');
  if (storedFailCounts) {
    try { drillFailCounts.set(JSON.parse(storedFailCounts)); } catch (e) { /* noop */ }
  }

  // --- SAVE SUBSCRIPTIONS ---
  completedDrills.subscribe((val) => localStorage.setItem('completedDrills', JSON.stringify(val)));
  practiceCompletedDrills.subscribe((val) => localStorage.setItem('practiceCompletedDrills', JSON.stringify(val)));
  drillFailCounts.subscribe((val) => localStorage.setItem('drillFailCounts', JSON.stringify(val)));
  lastVisited.subscribe((val) => { if (val) localStorage.setItem('lastVisited', val); });
  playerRating.subscribe((val) => localStorage.setItem('playerRating', String(val)));

}

// Called from +layout.svelte once a real Supabase auth user is confirmed.
// Sets the userId store and syncs the profile to/from Supabase.
let profileLoaded = false;
let syncTimer: ReturnType<typeof setTimeout> | null = null;
let profileInitialized = false;

export function initProfile(uid: string): void {
  if (!browser || !uid) return;

  userId.set(uid);
  localStorage.setItem('userId', uid);

  function scheduleProfileSync() {
    if (!profileLoaded) return;
    if (syncTimer) clearTimeout(syncTimer);
    syncTimer = setTimeout(() => {
      import('$lib/authedFetch').then(({ authedFetch }) =>
        authedFetch('/api/profile', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            username: localStorage.getItem('userName') ?? 'Chess Player',
            avatarPiece: localStorage.getItem('avatarPiece') ?? '♚',
            customAvatarUrl: localStorage.getItem('customAvatarUrl') ?? null,
            memberSince: localStorage.getItem('memberSince') ?? null,
            playerRating: parseInt(localStorage.getItem('playerRating') ?? '800'),
          }),
        })
      ).catch((e) => console.error('Profile sync error:', e));
    }, 1500);
  }

  // Only register the Supabase sync subscribers once per session to avoid leaks.
  if (!profileInitialized) {
    profileInitialized = true;
    userName.subscribe(() => scheduleProfileSync());
    avatarPiece.subscribe(() => scheduleProfileSync());
    customAvatarUrl.subscribe(() => scheduleProfileSync());
    playerRating.subscribe(() => scheduleProfileSync());
    // Cross-device progress: push to the server whenever a synced store changes.
    // (No-op until pullProgress has merged the server state in — see progressSync.)
    import('./progressSync').then(({ pushProgress }) => {
      completedDrills.subscribe(() => pushProgress());
      practiceCompletedDrills.subscribe(() => pushProgress());
      drillFailCounts.subscribe(() => pushProgress());
      loginDates.subscribe(() => pushProgress());
    });
  }

  // Pull cross-device progress + minigame stats + Countdown bests, union with
  // whatever is local, and write the merged result back. Runs once per login.
  import('./progressSync').then(({ pullProgress }) => pullProgress());

  profileLoaded = false;
  import('$lib/authedFetch')
    .then(({ authedFetch }) => authedFetch('/api/profile'))
    .then((r) => (r.ok ? r.json() : null))
    .then((profile) => {
      if (profile) {
        if (profile.username) userName.set(profile.username);
        if (profile.avatar_piece) avatarPiece.set(profile.avatar_piece);
        if (profile.custom_avatar_url !== undefined) customAvatarUrl.set(profile.custom_avatar_url);
        if (profile.member_since) memberSince.set(profile.member_since);
        if (typeof profile.player_rating === 'number') playerRating.set(profile.player_rating);
      }
    })
    .catch((e) => console.error('Profile load error:', e))
    .finally(() => { profileLoaded = true; });
}

// 3. Helper Functions
export function markDrillComplete(id: string) {
  completedDrills.update(list => {
    if (!list.includes(id)) return [...list, id];
    return list;
  });
}

export function markPracticeDrillComplete(id: string) {
  practiceCompletedDrills.update(list => {
    if (!list.includes(id)) return [...list, id];
    return list;
  });
}

export function setLastVisited(path: string) {
  lastVisited.set(path);
}

export function recordDrillFail(drillId: string) {
  drillFailCounts.update(counts => ({
    ...counts,
    [drillId]: (counts[drillId] ?? 0) + 1,
  }));
}

// Awards a rating gain (or loss if negative) and returns the new total. Safe to call server-side (no-ops).
export function addRatingGain(gain: number): number {
  let newRating = 800;
  playerRating.update(r => {
    newRating = Math.max(800, Math.min(3000, r + gain));
    return newRating;
  });
  return newRating;
}
