import { writable } from 'svelte/store';
import { browser } from '$app/environment';

export type PieceSet = 'cburnett' | 'custom';
export const pieceSet = writable<PieceSet>('cburnett');

export type BoardTheme = 'green' | 'brown' | 'blue' | 'pink';
// Brown for new players; anyone who already has a theme stored keeps it.
export const boardTheme = writable<BoardTheme>('brown');

export type CoachTone = 'classic' | 'funny';
// Plain wording is the default everywhere (lessons and every game); the funny
// voice is opt-in, offered once in the first lesson and always in Profile &
// appearance. Only an explicit choice is stored, so nobody is on Funny by default.
export const coachTone = writable<CoachTone>('classic');

// Which arrows the lesson board draws: all of them, only the teaching ones
// (without the green arrow that points at the move to play), or none.
export type ArrowMode = 'all' | 'teaching' | 'off';
export const arrowMode = writable<ArrowMode>('all');

export const boardSize = writable<number>(560);

export const userName = writable<string>('Chess Player');
export const avatarPiece = writable<string>('♚');
export const customAvatarUrl = writable<string | null>(null);
// Private by default, especially for younger players. When enabled, the
// display name, chess-piece avatar and arcade scores can appear publicly.
export const leaderboardOptIn = writable<boolean>(false);

export const lastVisited = writable<string | null>(null);

export const userId = writable<string>('');

// 1. Define Stores
export const playerRating = writable<number>(800);

export const loginStreak = writable<number>(0);
export const loginDates = writable<string[]>([]);
export const puzzleStreak = writable<number>(0);
export const memberSince = writable<string | null>(null);

// 2. Browser Logic (Load/Save)
if (browser) {
  // v2: the old 'coachTone' key was written for everyone while Funny was the default.
  if (localStorage.getItem('cc-coach-tone-v2') === 'funny') coachTone.set('funny');
  let toneInitialised = false;
  coachTone.subscribe((value) => {
    if (!toneInitialised) { toneInitialised = true; return; }
    localStorage.setItem('cc-coach-tone-v2', value);
  });

  // --- LESSON ARROWS ---
  const storedArrowMode = localStorage.getItem('arrowMode');
  if (storedArrowMode === 'all' || storedArrowMode === 'teaching' || storedArrowMode === 'off') arrowMode.set(storedArrowMode);
  arrowMode.subscribe((value) => localStorage.setItem('arrowMode', value));

  // --- PLAYER RATING ---
  const storedRatingStr = localStorage.getItem('playerRating');
  if (storedRatingStr) {
    playerRating.set(parseInt(storedRatingStr));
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
  if (storedBoardTheme === 'green' || storedBoardTheme === 'brown' || storedBoardTheme === 'blue' || storedBoardTheme === 'pink') boardTheme.set(storedBoardTheme);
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

  // --- SAVE SUBSCRIPTIONS ---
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
            leaderboardOptIn: localStorage.getItem('leaderboardOptIn') === 'true',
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
    leaderboardOptIn.subscribe((val) => {
      localStorage.setItem('leaderboardOptIn', String(val));
      scheduleProfileSync();
    });
    playerRating.subscribe(() => scheduleProfileSync());
    // Cross-device progress: push to the server whenever a synced store changes.
    // (No-op until pullProgress has merged the server state in — see progressSync.)
    import('./progressSync').then(({ pushProgress }) => {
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
        leaderboardOptIn.set(profile.leaderboard_opt_in === true);
      }
    })
    .catch((e) => console.error('Profile load error:', e))
    .finally(() => { profileLoaded = true; });
}

// 3. Helper Functions
export function setLastVisited(path: string) {
  lastVisited.set(path);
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
