<script lang="ts" module>
  import type { RawGame as PulledGame } from '$lib/review/types';
  /**
   * Game lists already pulled, by lookup: flipping between speeds, or leaving the page and coming back, does not ask the
   * site again. Kept for the visit (not stored), and only for a few minutes, so new games still show up.
   */
  const PULL_TTL_MS = 10 * 60_000;
  const pulledAt = new Map<string, { at: number; value: { games: PulledGame[]; truncated: boolean } }>();
  const pulled = {
    get: (url: string) => { const hit = pulledAt.get(url); return hit && Date.now() - hit.at < PULL_TTL_MS ? hit.value : undefined; },
    set: (url: string, value: { games: PulledGame[]; truncated: boolean }) => { pulledAt.set(url, { at: Date.now(), value }); },
  };
</script>

<script lang="ts">
  // Two pages share this one: the coach report (/review, every recent game against peers) and game review (/games, one
  // game move by move). They share the username, the game list and the engine, so they are one component.
  import { onMount, onDestroy, tick } from 'svelte';
  import { goto } from '$app/navigation';
  import { progressPersistenceEnabled } from '$lib/progressPersistence';
  import '$lib/chessground.base.css';
  import '$lib/chessground.cburnett.css';
  import '$lib/chessground.custom.css';
  import '$lib/styles/board-theme.css';
  import ShellIcon from '$lib/components/redesign/ShellIcon.svelte';
  import MoveIcon from '$lib/components/review/MoveIcon.svelte';
  import GameReview from '$lib/components/review/GameReview.svelte';
  import { page } from '$app/state';
  import Flag from '$lib/components/review/Flag.svelte';
  import { opponentOf } from '$lib/review/geography';
  import { DEFAULT_RANGE, GRADED_PER_RANGE, RANGES, isTimeRange, rangeById, type RangeId } from '$lib/review/range';
  import { analyzeGame, type ReviewResult } from '$lib/review/analyze';
  import { gameKey, loadSummaries, saveSummary, summarise } from '$lib/review/cache';
  import { outcomeOf, type GameSummary } from '$lib/review/insights';
  import { loadMaiaGames, toRawGame, type MaiaGameRecord } from '$lib/review/maiaGames';
  import { readReviewAccounts, saveReviewAccount, type ReviewAccounts } from '$lib/review/accounts';
  import { isPremium } from '$lib/stores/tier';
  import { authLoading, currentUser, setAuthReturnPath, showSignInModal } from '$lib/stores/auth';
  import { shareReport } from '$lib/review/reportShare';
  import { longestThinks } from '$lib/review/clock';
  import { authedFetch } from '$lib/authedFetch';
  import { showFeaturePaywall } from '$lib/stores/paywall';
    import { gameReviewsAllowed } from '$lib/limits';
  import { get } from 'svelte/store';
  import { analysedSummary, recordFromAnalysis } from '$lib/review/precomputed';
  import { recordFromReview, type GameRecord } from '$lib/review/coach';
  import { ratingOf, skillReport, statsForGame, weakest, type PeerFile } from '$lib/review/skills';
  import { REVIEW_NODES } from '$lib/review/nodes';
  import peerFile from '$lib/review/peers.json';
  import SkillsReport from '$lib/components/review/SkillsReport.svelte';
  import { pushProgress } from '$lib/stores/progressSync';
  import { countStep, countStepOnce } from '$lib/funnelCount';
  import { track } from '$lib/analytics';
  import { baselineOf, changesSince, loadSnapshots, saveSnapshot, snapshotOf } from '$lib/review/progress';
  import { loadRecords, saveRecord, saveReportGames } from '$lib/review/coachStore';
  import { withOpening } from '$lib/review/openings';
  import { savePlayerRating } from '$lib/arcade/modeRating';
  import { createStockfishClient, type StockfishClient } from '$lib/engine/stockfishClient';
    import type { MoveClass, Platform, RawGame, ReviewedMove } from '$lib/review/types';

  // Time per position. Stockfish 17.1 (the analysis engine) searches more in 120ms than the old build did in 300ms.
  const SPEEDS = [
    { label: 'Quick', ms: 60, hint: 'about 5 seconds' },
    { label: 'Standard', ms: 120, hint: 'about 10 seconds' },
    { label: 'Deep', ms: 400, hint: 'about 30 seconds' },
  ];
  /** Today's free reviews: the day (UTC) and the games they went on, so reopening one of those later today costs nothing. */
  const FREE_KEY = 'cc-review-free-day';
  /** When this browser first used the site, for a guest's first-day extra review. */
  const FIRST_SEEN_KEY = 'cc-first-seen';
  const today = () => new Date().toISOString().slice(0, 10);

  let platform = $state<Platform>('lichess');
  /** Showing the games played here against Maia, instead of a site's games. */
  let maiaMode = $state(false);
  let maiaGames = $state<MaiaGameRecord[]>([]);
  /** The usernames saved for this player: kept with their account when signed in, for the tab otherwise. */
  let accounts = $state<ReviewAccounts>({});
  /** Typing a username: always for a new one, on request to change a saved one. */
  let editing = $state(true);
  /** False until the saved username has been read: the page waits rather than flash the empty form at a known player. */
  let mounted = $state(false);
  /** The games today's free reviews went on in this browser. */
  let freeKeys = $state<string[]>([]);
  /** How many free reviews today allows: two on a first day, one after. A signed-in account's is confirmed by the server. */
  let freeLimit = $state(1);
  let username = $state('');
  let loadingGames = $state(false);
  let gamesError = $state('');
  let games = $state<RawGame[] | null>(null);

  let { section }: { section: 'report' | 'games' } = $props();
  const tab = $derived(section === 'report' ? 'insights' : 'games');
  const INSIGHT_MS = 100;
  let insightRange = $state<RangeId>(DEFAULT_RANGE);
  // The range chips are folded away: most people want their recent games, not a choice of six.
  let showRanges = $state(false);
  // Which speeds the report covers; none picked means all of them. Kept in this browser.
  type SpeedPick = 'bullet' | 'blitz' | 'rapid';
  const SPEED_PICKS: SpeedPick[] = ['bullet', 'blitz', 'rapid'];
  const SPEEDS_KEY = 'review-speeds';
  let speedPick = $state<SpeedPick[]>([]);
  /** The speeds changed while a batch ran: start again with the new ones once it has stopped. */
  let rerun = false;
  /** The report page asks which speeds to review before it grades anything. */
  let started = $state(false);
  /** The range the games on screen were fetched for, which can differ from the one selected until it is rebuilt. */
  let builtRange = $state<RangeId | null>(null);
  /** The time range hit its cap, so older games in it are not included. */
  let insightsTruncated = $state(false);
  const chosenRange = $derived(rangeById(insightRange)!);
  let insightGames = $state<RawGame[]>([]);
  let summaries = $state.raw<Map<string, GameSummary>>(new Map());
  // The coach's record of each graded game: the costly moments and what kind of mistake each was.
  let records = $state.raw<Map<string, GameRecord>>(new Map());
  let batch = $state<{ done: number; total: number } | null>(null);
  /**
   * A refresh behind a report already on screen: the saved report stays up while the game list is fetched again, and
   * the grading screen only appears if there are new games to grade.
   */
  let quiet = $state(false);
  const grading = $derived(!!batch && (!quiet || batch.total > 0));
  /** When grading began, for the time-left estimate. */
  let batchStarted = 0;
  let now = $state(Date.now());
  // Minutes left, from the pace so far; nothing until two games have shown the pace.
  const minutesLeft = $derived(batch && batch.done >= 2 && batch.total > batch.done
    ? Math.max(1, Math.round(((now - batchStarted) / batch.done) * (batch.total - batch.done) / 60_000)) : null);
  let insightsError = $state('');
  let batchAbort: AbortController | null = null;

  // Where opponents are from, keyed `platform:username`. A name that is absent has
  // not been looked up yet; null means the site has no country for them.
  let countries = $state.raw<Map<string, string | null>>(new Map());
  let countriesBusy = $state(false);
  let countriesFailed = $state(false);

  let selected = $state<RawGame | null>(null);
  let speedIdx = $state(1);
  let progress = $state<{ done: number; total: number } | null>(null);
  let analysisError = $state('');
  let result = $state<ReviewResult | null>(null);
  let abort: AbortController | null = null;


  const me = $derived(selected?.platform === 'maia' ? 'you' : username.trim().toLowerCase());
  const myColor = $derived<'w' | 'b'>(selected && selected.black === me ? 'b' : 'w');
  // The plan from every game graded on this device, the same one the homepage shows.
  // The coach's read of the games in this review: only the ones in range, not every game ever graded here.
  /**
   * The report shows once the first EARLY_GAMES games are graded, from a copy of the records taken then, and changes
   * once more when the rest are done: no waiting for every game, and nothing moving while it is read.
   */
  const EARLY_GAMES = 10;
  let early = $state.raw<Map<string, GameRecord> | null>(null);
  const shownRecords = $derived(early ?? records);
  const inRange = $derived(insightGames.map((g) => gameKey(g.platform, g.id)).filter((k) => shownRecords.has(k)).map((k) => [k, shownRecords.get(k)!] as [string, GameRecord]));
  const gradedNow = $derived(insightGames.filter((g) => records.get(gameKey(g.platform, g.id))?.s).length);
  $effect(() => {
    if (grading && !early && batch && batch.total && gradedNow >= EARLY_GAMES && insightGames.length - gradedNow > 0) {
      early = new Map(records);
      countStepOnce('review_early_shown');
    }
  });
  // Skill scores against players at the same rating, from the games that have the counts (see review/skills.ts).
  const peers = peerFile as PeerFile;
  const skills = $derived(skillReport(inRange.flatMap(([, r]) => (r.s ? [{ s: r.s, result: r.result }] : [])), peers));
  // Last week's report for the same account, speeds and range, to show whether each skill is moving.
  const progressKey = $derived(`${platform}:${username.trim().toLowerCase()}:${speedPick.join(',') || 'all'}:${insightRange}`);
  let snapshotsSaved = $state(0);
  const changes = $derived.by(() => { void snapshotsSaved; return changesSince(skills, baselineOf(loadSnapshots(progressKey), Date.now())); });
  // A guest with a finished report is asked to keep it: an account carries it to other devices and tracks the leak.
  const guest = $derived(!$authLoading && !$currentUser);
  const askToSave = $derived(guest && !grading && skills.games > 0);
  // For a player who runs short on time: the moves in these games they spent longest on.
  const thinks = $derived(skills.skills.find((s) => s.id === 'time')?.verdict === 'weakness' ? longestThinks(insightGames.filter((g) => g.pgn), me) : []);
  // When the first week-on-week comparison will be ready: a week after the oldest report kept for this choice of games.
  const nextCheck = $derived.by(() => { void snapshotsSaved; const first = loadSnapshots(progressKey)[0]; return first ? new Date(first.t + 7 * 86_400_000) : null; });
  $effect(() => { if (askToSave) countStepOnce('review_signup_shown'); });
  function saveReport(where: string) {
    countStep('review_signup_clicked');
    track('review_signup_clicked', { where });
    setAuthReturnPath(`${location.pathname}${location.search}`);
    showSignInModal('review-save');
  }
  let shareNote = $state('');
  async function share() {
    const leak = weakest(skills);
    const outcome = await shareReport({ report: skills, leak: leak?.verdict === 'weakness' ? leak : null, site: siteName });
    if (outcome === 'shared' || outcome === 'downloaded') countStep('review_shared');
    track('review_shared', { outcome });
    shareNote = outcome === 'downloaded' ? 'Saved as an image. Post it anywhere.' : outcome === 'failed' ? 'Could not make the image on this device.' : '';
  }
  // Counted once a visit: the first read is on screen while the rest still grade.
  $effect(() => { if (grading && skills.games >= 10) countStepOnce('review_early_read'); });
  const countryOf = (game: RawGame, name: string) => countries.get(`${game.platform}:${name}`) ?? null;
  onMount(() => {
    accounts = readReviewAccounts();
    // Snapshots from another device arrive with the synced progress: compare against them too.
    // A signed-in player's usernames can arrive from another device after the page opened: use them if nothing was typed.
    const synced = () => {
      snapshotsSaved++;
      const fresh = readReviewAccounts();
      if (username || selected || maiaMode) { accounts = fresh; return; }
      accounts = fresh;
      platform = fresh.last ?? platform;
      username = fresh[platform] ?? '';
      if (username) { editing = false; void findGames(); }
    };
    window.addEventListener('cc-progress-synced', synced);
    platform = accounts.last ?? 'lichess';
    username = accounts[platform] ?? '';
    editing = !username;
    mounted = true;
    summaries = loadSummaries();
    records = loadRecords();
    maiaGames = loadMaiaGames();
    try {
      const saved = JSON.parse(localStorage.getItem(SPEEDS_KEY) ?? '[]');
      if (Array.isArray(saved)) speedPick = SPEED_PICKS.filter((p) => saved.includes(p));
    } catch { /* all speeds */ }
    try {
      const saved = JSON.parse(localStorage.getItem(FREE_KEY) ?? 'null');
      freeKeys = saved?.day === today() && Array.isArray(saved.keys) ? saved.keys.filter((k: unknown) => typeof k === 'string') : [];
      let firstSeen = localStorage.getItem(FIRST_SEEN_KEY);
      if (!firstSeen) { firstSeen = new Date().toISOString(); localStorage.setItem(FIRST_SEEN_KEY, firstSeen); }
      freeLimit = gameReviewsAllowed(firstSeen);
    } catch { /* storage unavailable */ }
    const params = new URLSearchParams(location.search);
    // The homepage sends a username straight here: look it up without another form.
    const fromHome = params.get('user')?.trim();
    const site = params.get('site');
    if (fromHome && (site === 'lichess' || site === 'chesscom')) {
      platform = site;
      username = fromHome;
      editing = false;
      // What the homepage promised: the games graded and the report built, with nothing more to click.
      if (section === 'report') insightRange = '30';
      void findGames();
      return () => window.removeEventListener('cc-progress-synced', synced);
    }
    // A game just finished against Maia opens straight into its review.
    const maiaId = params.get('maia');
    // Old links to a Maia game's review pointed at the report's address.
    if (maiaId && section === 'report') { void goto(`/games?maia=${encodeURIComponent(maiaId)}`, { replaceState: true }); return; }
    if (maiaId) {
      maiaMode = true;
      const record = maiaGames.find((r) => r.id === maiaId);
      if (record) void startReview(toRawGame(record));
    } else if (username) {
      // A report opened before comes straight back from the games graded here, then checks quietly for new ones.
      const last = section === 'report' ? lastReport() : null;
      const list = last ? savedReportList(last) : null;
      if (last && list) {
        speedPick = SPEED_PICKS.filter((p) => last.speeds.includes(p));
        started = true;
        editing = false;
        insightGames = list;
        builtRange = chosenRange.id;
        void buildInsightsFor(false, true);
      } else {
        // A saved username goes straight to its games; the report page then asks which speeds to review.
        void findGames();
      }
    }
    return () => window.removeEventListener('cc-progress-synced', synced);
  });
  // The single-game review's own engine, with the neural network on (see stockfishClient).
  let reviewEngine: StockfishClient | null = null;
  onDestroy(() => { abort?.abort(); batchAbort?.abort(); reviewEngine?.destroy(); });

  /** Switch between Lichess and Chess.com: each has its own saved username, and a saved one loads its games. */
  function selectPlatform(next: Platform) {
    maiaMode = false;
    if (next === platform && !editing) return;
    platform = next;
    username = accounts[next] ?? '';
    editing = !username;
    games = null; gamesError = ''; insightGames = []; builtRange = null;
    if (username) void findGames();
  }
  function startEditing() { editing = true; }
  // The coach report on its own: what a visitor from the homepage came for, with the site picker, the tabs and the
  // range choice put away until asked for.
  const reportMode = $derived(section === 'report' && !editing && !!username.trim());
  const siteName = $derived(platform === 'lichess' ? 'Lichess' : 'Chess.com');
  function cancelEditing() { username = accounts[platform] ?? ''; editing = !username; gamesError = ''; }

  async function findGames(e?: Event) {
    e?.preventDefault();
    const name = username.trim();
    if (!name) return;
    // Game review shows the last list for this player at once and refreshes it underneath (see keptGames).
    const kept = section === 'games' && !e ? keptGames(platform, name) : null;
    loadingGames = !kept; gamesError = ''; games = kept;
    // A new lookup on the report page starts over: the last player's report goes, and the speeds are asked again.
    if (section === 'report') { batchAbort?.abort(); started = false; insightGames = []; insightsError = ''; }
    try {
      // The report page asks for the same games the report grades first (every speed), so starting it needs no
      // second lookup: the list is kept where buildInsightsFor looks.
      const url = section === 'report' && !isTimeRange(chosenRange)
        ? `/api/review/games?platform=${platform}&username=${encodeURIComponent(name)}&count=${chosenRange.games}`
        : `/api/review/games?platform=${platform}&username=${encodeURIComponent(name)}`;
      const cached = url.includes('&count=') ? pulled.get(url) : undefined;
      const res = cached ? null : await fetch(url);
      const body = cached ?? await res!.json().catch(() => ({}));
      if (res?.ok && url.includes('&count=')) pulled.set(url, { games: body.games ?? [], truncated: false });
      if (res && !res.ok) {
        // A refresh that fails under a list already shown keeps the list; only a wrong name is worth saying.
        if (kept && body.error !== 'user_not_found') return;
        if (body.error === 'user_not_found') countStep('review_lookup_failed');
        gamesError = body.error === 'user_not_found' ? `We couldn’t find “${name}” on ${platform === 'lichess' ? 'Lichess' : 'Chess.com'}.`
          : body.error === 'rate_limited' ? 'Too many lookups just now. Give it a minute and try again.'
          : body.error === 'bad_username' ? 'That doesn’t look like a valid username.'
          : 'Couldn’t reach the site. Try again in a moment.';
        return;
      }
      // The name worked, so it is the one to keep.
      accounts = saveReviewAccount(platform, name);
      editing = false;
      games = body.games as RawGame[];
      if (section === 'games') keepGames(platform, name, games);
      if (!games.length) gamesError = 'No recent games found for that account.';
      else {
        void loadCountries(games);
        // Back on the page after a report was opened: reopen it, from the games already graded here.
        const last = section === 'report' && !started ? lastReport() : null;
        if (last) { speedPick = SPEED_PICKS.filter((p) => last.speeds.includes(p)); started = true; void buildInsightsFor(); }
      }
    } catch {
      if (!kept) gamesError = 'Couldn’t reach the site. Try again in a moment.';
    } finally {
      loadingGames = false;
    }
  }

  // The last game list on the Game review page, for this tab, so reopening it shows the list at once.
  const GAMES_LIST_KEY = 'cc-games-list';
  function keepGames(site: Platform, name: string, list: RawGame[]) {
    try { sessionStorage.setItem(GAMES_LIST_KEY, JSON.stringify({ site, user: name.toLowerCase(), games: list.map(({ analysis, ...g }) => g) })); } catch { /* not kept */ }
  }
  function keptGames(site: Platform, name: string): RawGame[] | null {
    try {
      const v = JSON.parse(sessionStorage.getItem(GAMES_LIST_KEY) ?? 'null');
      return v && v.site === site && v.user === name.toLowerCase() && Array.isArray(v.games) && v.games.length ? v.games : null;
    } catch { return null; }
  }

  /**
   * Fill in opponents' flags after a list of games is on screen: it never holds
   * the list up. A year of games can mean hundreds of opponents, more than one
   * request can look up in its time budget, so this asks again for whoever is
   * missing, until everyone has an answer or a round gets nowhere.
   */
  async function loadCountries(list: RawGame[]) {
    if (!list.length) return;
    const platformOfList = list[0].platform;
    const missing = () => [...new Set(list.map((g) => opponentOf(g, me)))].filter((n) => !countries.has(`${platformOfList}:${n}`));
    countriesBusy = true; countriesFailed = false;
    try {
      for (let round = 0; round < 12; round++) {
        const wanted = missing();
        if (!wanted.length) break;
        const before = countries.size;
        for (let i = 0; i < wanted.length; i += 60) {
          const names = wanted.slice(i, i + 60);
          const res = await fetch(`/api/review/countries?platform=${platformOfList}&names=${encodeURIComponent(names.join(','))}`);
          if (!res.ok) { countriesFailed = true; return; }
          const body = (await res.json()) as { countries?: Record<string, string | null> };
          const next = new Map(countries);
          // Only names the server answered for count as looked up; the rest stay pending.
          for (const [name, code] of Object.entries(body.countries ?? {})) next.set(`${platformOfList}:${name}`, code);
          countries = next;
        }
        if (countries.size === before) break; // a whole round found nothing new: stop rather than hammer the site
      }
    } catch {
      countriesFailed = true;
    } finally {
      countriesBusy = false;
    }
  }

  const gameError = (code: string) =>
    code === 'user_not_found' ? `We couldn’t find “${username.trim()}” on ${platform === 'lichess' ? 'Lichess' : 'Chess.com'}.`
    : code === 'rate_limited' ? 'Too many lookups just now. Give it a minute and try again.'
    : 'Couldn’t reach the site. Try again in a moment.';

  /**
   * The coach's record of a game graded here. Only a game graded at the review's node budgets gets the counts the
   * skill scores need: those are what its peers were graded at. A single review at a chosen depth is regraded.
   */
  /** Who the game was against and when, so a position replayed from it can say which game it came from. */
  const gameLabel = (g: RawGame) => ({ vs: g.opponentLabel ?? opponentOf(g, me), at: g.playedAt });

  function coachRecord(g: RawGame, r: ReviewResult, color: 'w' | 'b', result: GameRecord['result'], scored: boolean): GameRecord {
    const s = scored ? statsForGame(g, 'browser', color, result, [r.startCp, ...r.moves.map((m) => m.cp)], r.moves.map((m) => m.phase), r.moves[0]?.color ?? 'w') : undefined;
    return { ...recordFromReview(r.moves, color, result, r.startFen, r.startCp), ...(s ? { s } : {}), ...gameLabel(g) };
  }


  /** Pull the player's recent games, then grade any not already graded in this browser. */
  async function buildInsightsFor(refetch = false, behind = false) {
    const name = username.trim();
    if (!name || batch) return;
    quiet = behind;
    abort?.abort();
    batchAbort?.abort();
    const mine = (batchAbort = new AbortController());
    insightsError = '';
    batch = { done: 0, total: 0 };
    try {
      const query = isTimeRange(chosenRange)
        ? `range=${chosenRange.id}&graded=${GRADED_PER_RANGE}`
        : `count=${chosenRange.games}`;
      const speeds = speedPick.length ? `&speeds=${speedPick.join(',')}` : '';
      const url = `/api/review/games?platform=${platform}&username=${encodeURIComponent(name)}&${query}${speeds}`;
      let body = refetch ? undefined : pulled.get(url);
      if (!body) {
        const res = await fetch(url, { signal: mine.signal });
        const json = await res.json().catch(() => ({}));
        if (!res.ok) { insightsError = gameError(json.error); return; }
        body = json as { games: RawGame[]; truncated: boolean };
        pulled.set(url, body);
      }
      insightGames = body.games as RawGame[];
      if (!insightGames.length) insightsError = `No ${speedPick.length ? `${listSpeeds(speedPick)} ` : ''}games found in your recent games on ${siteName}.`;
      insightsTruncated = !!body.truncated;
      builtRange = chosenRange.id;
      // Games graded before openings or opponents were recorded get them now, from the game already in hand.
      for (const g of insightGames) {
        const k = gameKey(g.platform, g.id);
        const had = records.get(k);
        if (!had) continue;
        let patched = had.o === undefined && !had.m.some((m) => m.line) ? withOpening(had, g.pgn) : had;
        if (patched.vs === undefined) patched = { ...patched, ...gameLabel(g) };
        if (patched !== had) { saveRecord(k, patched); records = new Map(records).set(k, patched); }
      }
      const color = (g: RawGame) => (g.black === me ? 'b' : 'w');
      const remember = (g: RawGame, summary: GameSummary) => {
        saveSummary(g, summary);
        summaries = new Map(summaries).set(gameKey(g.platform, g.id), summary);
      };
      const keep = (g: RawGame, graded: GameRecord) => {
        const record = { ...withOpening(graded, g.pgn), ...gameLabel(g) };
        saveRecord(gameKey(g.platform, g.id), record);
        records = new Map(records).set(gameKey(g.platform, g.id), record);
      };
      // In a time range only the newest games carry their moves; the rest are counted, not graded.
      // A game graded before the coach (or its skill counts) existed is looked at again.
      const todo = insightGames.filter((g) => g.pgn && !records.get(gameKey(g.platform, g.id))?.s);

      // Games the site has already analysed need no engine for the overview, which shows straight away. Their costly
      // moves still need two short searches each (the better move, and the answer to the move played) to say what
      // kind of mistake each was. The rest are graded move by move.
      const fresh = new Map(summaries);
      const analysed: RawGame[] = [];
      const graded: RawGame[] = [];
      for (const g of todo) {
        const a = analysedSummary(g, color(g));
        if (a) {
          saveSummary(g, a.summary);
          fresh.set(gameKey(g.platform, g.id), a.summary);
          analysed.push(g);
        } else graded.push(g);
      }
      summaries = fresh;

      batch = { done: 0, total: todo.length };
      batchStarted = Date.now();
      if (todo.length) countStepOnce('review_grading_started');
      const tick = setInterval(() => (now = Date.now()), 5000);
      mine.signal.addEventListener('abort', () => clearInterval(tick));
      // Much of each search is fixed waiting, not CPU, so more engines than half the cores still pays: 8 grade a batch
      // about 35% faster than 4. Each engine holds its own 40MB network, so phones keep to 3.
      const phone = matchMedia('(pointer: coarse)').matches;
      const workers = Math.max(1, Math.min(phone ? 3 : 10, (navigator.hardwareConcurrency || 4) - 1, todo.length));
      const engines: StockfishClient[] = [];
      try {
        const queue = [...analysed, ...graded];
        await Promise.all(Array.from({ length: workers }, async () => {
          const client = createStockfishClient({ nnue: true });
          engines.push(client);
          await client.init();
          const bestMove = async (fen: string) => {
            if (mine.signal.aborted) throw new DOMException('aborted', 'AbortError');
            const [line] = await client.analyze(fen, { movetimeMs: INSIGHT_MS, multipv: 1 });
            return line?.uci || null;
          };
          for (let g = queue.shift(); g && !mine.signal.aborted; g = queue.shift()) {
            try {
              const result = outcomeOf(g, me);
              if (analysed.includes(g)) {
                const record = await recordFromAnalysis(g, color(g), result, bestMove);
                if (record) keep(g, record);
              } else {
                const r = await analyzeGame(g.pgn, { movetimeMs: INSIGHT_MS, nodes: REVIEW_NODES, signal: mine.signal, client, bookPlies: g.bookPlies });
                remember(g, summarise(r.moves, color(g), r.startFen));
                keep(g, coachRecord(g, r, color(g), result, true));
              }
            } catch (e: any) {
              if (e?.name === 'AbortError') return;
              // An unreadable game (variant, bad PGN) is left out rather than stopping the run.
            }
            batch = { done: (batch?.done ?? 0) + 1, total: todo.length };
          }
        }));
      } finally {
        engines.forEach((e) => e.destroy());
        clearInterval(tick);
      }
      // A finished report is kept, so next week's can say whether each skill moved.
      const newest = insightGames.find((g) => g.pgn);
      if (!mine.signal.aborted && newest && skills.games >= 10) {
        saveSnapshot(progressKey, snapshotOf(skills, gameKey(newest.platform, newest.id), Date.now()));
        snapshotsSaved++;
        pushProgress();
      }
      if (!mine.signal.aborted && skills.games) {
        saveReportGames(inRange.map(([k]) => k));
        keepReportList();
        savePlayerRating(skills.rating);
        countStepOnce('review_finished');
        track('review_finished', { games: skills.games, leak: weakest(skills)?.verdict === 'weakness' ? weakest(skills)!.id : null });
      }
    } catch (e: any) {
      if (e?.name !== 'AbortError') insightsError = gameError('fetch_failed');
    } finally {
      batch = null;
      quiet = false;
      early = null;
      if (rerun) { rerun = false; void buildInsightsFor(); }
    }
  }
  /** Turn one speed on or off (or back to all of them) and rebuild the report for it. */
  function pickSpeed(p: SpeedPick | null) {
    if (p === null && !speedPick.length) return;
    speedPick = p === null ? [] : speedPick.includes(p) ? speedPick.filter((s) => s !== p) : SPEED_PICKS.filter((s) => s === p || speedPick.includes(s));
    if (speedPick.length === SPEED_PICKS.length) speedPick = [];
    try { localStorage.setItem(SPEEDS_KEY, JSON.stringify(speedPick)); } catch { /* kept for this visit only */ }
    if (!started) return; // still choosing: nothing is graded until they start
    rememberReport();
    insightGames = [];
    if (batch) { rerun = true; stopBatch(); } else void buildInsightsFor();
  }
  const listSpeeds = (list: string[]) => list.length > 1 ? `${list.slice(0, -1).join(', ')} and ${list[list.length - 1]}` : list[0];
  // The report last opened, so coming back to the page reopens it instead of asking again. For the tab, and with the
  // account's other progress once signed in (a guest's report does not outlast the visit: see progressPersistence).
  const LAST_REPORT_KEY = 'cc-last-report';
  interface LastReport { platform: Platform; user: string; speeds: SpeedPick[] }
  function rememberReport() {
    const value = JSON.stringify({ platform, user: username.trim().toLowerCase(), speeds: speedPick } satisfies LastReport);
    try { sessionStorage.setItem(LAST_REPORT_KEY, value); } catch { /* not remembered */ }
    if (progressPersistenceEnabled()) try { localStorage.setItem(LAST_REPORT_KEY, value); } catch { /* not remembered */ }
  }
  // The last report's game list, so reopening the page shows the report at once from the games already graded here,
  // instead of waiting on the site for the list again. Kept like the report itself (see rememberReport).
  const REPORT_LIST_KEY = 'cc-report-list';
  interface ReportList { platform: Platform; user: string; speeds: SpeedPick[]; games: RawGame[] }
  function keepReportList() {
    const value = JSON.stringify({ platform, user: username.trim().toLowerCase(), speeds: speedPick, games: insightGames.map(({ analysis, ...g }) => g) } satisfies ReportList);
    try { sessionStorage.setItem(REPORT_LIST_KEY, value); } catch { /* not kept */ }
    if (progressPersistenceEnabled()) try { localStorage.setItem(REPORT_LIST_KEY, value); } catch { /* not kept */ }
  }
  function savedReportList(last: LastReport): RawGame[] | null {
    for (const store of [() => sessionStorage, () => localStorage]) {
      try {
        const v = JSON.parse(store().getItem(REPORT_LIST_KEY) ?? 'null') as ReportList | null;
        if (v && v.platform === last.platform && v.user === last.user && v.speeds.join() === last.speeds.join() && Array.isArray(v.games) && v.games.length) return v.games;
      } catch { /* try the next */ }
    }
    return null;
  }
  function lastReport(): LastReport | null {
    for (const store of [() => sessionStorage, () => localStorage]) {
      try {
        const v = JSON.parse(store().getItem(LAST_REPORT_KEY) ?? 'null');
        if (v && v.platform === platform && v.user === username.trim().toLowerCase() && Array.isArray(v.speeds)) return v;
      } catch { /* try the next */ }
    }
    return null;
  }
  /** Start the report with the speeds picked. */
  function startReport() {
    started = true;
    rememberReport();
    track('review_started', { speeds: speedPick.join(',') || 'all' });
    void buildInsightsFor();
  }
  /** How the player's recent games split by speed, for the choice before the report starts. */
  const speedMix = $derived.by(() => {
    const n: Record<SpeedPick, number> = { bullet: 0, blitz: 0, rapid: 0 };
    for (const g of games ?? []) {
      if (g.speed === 'bullet' || g.speed === 'blitz') n[g.speed]++;
      else if (g.speed === 'rapid' || g.speed === 'classical') n.rapid++;
    }
    return n;
  });
  const mixLine = $derived(listSpeeds(SPEED_PICKS.filter((p) => speedMix[p]).map((p) => `${speedMix[p]} ${p}`)));
  function stopBatch() { countStep('review_stopped'); batchAbort?.abort(); }

  /**
   * A full review is the one thing a free account gets once. Premium is unlimited; a signed-in free account is counted on
   * the server (so a second device does not reset it); a guest is counted in this browser. Reopening the game the free
   * review went on is always allowed. Insights never come through here: they are free.
   */
  async function mayReview(game: RawGame): Promise<boolean> {
    const key = gameKey(game.platform, game.id);
    if (get(isPremium) || freeKeys.includes(key)) return true;
    if (get(currentUser)) {
      // A refusal opens the Premium offer by itself (authedFetch handles the 429). The reply says how many today allows.
      const response = await authedFetch('/api/review/start', { method: 'POST' });
      if (!response.ok) return false;
      const body = await response.json().catch(() => null);
      if (typeof body?.limit === 'number') freeLimit = body.limit;
    } else if (freeKeys.length >= freeLimit) {
      showFeaturePaywall('game_review');
      return false;
    }
    freeKeys = [...freeKeys, key];
    try { localStorage.setItem(FREE_KEY, JSON.stringify({ day: today(), keys: freeKeys })); } catch { /* the server still counts a signed-in account */ }
    return true;
  }

  async function startReview(game: RawGame) {
    if (await mayReview(game)) void review(game);
  }

  const freeReviewLeft = $derived(!$isPremium && freeKeys.length < freeLimit);

  async function review(game: RawGame) {
    batchAbort?.abort();
    abort?.abort();
    abort = new AbortController();
    selected = game; result = null; analysisError = '';
    window.scrollTo({ top: 0 });
    progress = { done: 0, total: 1 };
    try {
      reviewEngine ??= createStockfishClient({ nnue: true });
      result = await analyzeGame(game.pgn, {
        client: reviewEngine,
        movetimeMs: SPEEDS[speedIdx].ms,
        bookPlies: game.bookPlies,
        signal: abort.signal,
        onProgress: (done, total) => { progress = { done, total }; },
      });
      progress = null;
      const mineColor = game.black === me ? 'b' : 'w';
      const summary = summarise(result.moves, mineColor, result.startFen);
      saveSummary(game, summary);
      summaries = new Map(summaries).set(gameKey(game.platform, game.id), summary);
      // Keep the scored record a batch may already have made; this one adds nothing the skills can use.
      const had = records.get(gameKey(game.platform, game.id));
      const record = withOpening({ ...coachRecord(game, result, mineColor, outcomeOf(game, me), false), ...(had?.s ? { s: had.s } : {}) }, game.pgn);
      saveRecord(gameKey(game.platform, game.id), record);
      records = new Map(records).set(gameKey(game.platform, game.id), record);
    } catch (e: any) {
      if (e?.name === 'AbortError') return;
      console.error('[review] single game failed', e);
      progress = null;
      analysisError = 'Something went wrong while analysing this game.';
    }
  }

  function backToGames() {
    abort?.abort();
    selected = null; result = null; progress = null; analysisError = '';
  }

  function outcome(g: RawGame): { text: string; tone: 'win' | 'loss' | 'draw' } {
    const mine = g.black === me ? 'black' : 'white';
    if (!g.winner) return { text: 'Draw', tone: 'draw' };
    return g.winner === mine ? { text: 'Win', tone: 'win' } : { text: 'Loss', tone: 'loss' };
  }
  const opponent = (g: RawGame) => g.opponentLabel ?? (g.black === me ? g.white : g.black);
  /** A player's name on screen: a Maia game shows "Maia 1500", a site game the username. */
  const labelOf = (g: RawGame, color: 'white' | 'black') => (g.platform === 'maia' && (color === 'white' ? g.white : g.black) !== 'you' ? g.opponentLabel : null) ?? (color === 'white' ? g.white : g.black);
  const when = (g: RawGame) => (g.playedAt ? new Date(g.playedAt).toLocaleDateString(undefined, { day: 'numeric', month: 'short' }) : '');
  const speedLabel = $derived(SPEEDS[speedIdx]);
</script>

<svelte:head>
  {#if section === 'report'}
    <title>Your chess coach report | ConvertChess</title>
    <meta name="description" content="Free: your Lichess or Chess.com games graded move by move and compared with players at your rating, so you see the leak that costs you most and fix it in your own positions." />
    <meta property="og:title" content="Your free chess coach report" />
    <meta property="og:description" content="Your games compared with players at your rating: your biggest leak, and your own positions to fix it." />
  {:else}
    <title>Game review | ConvertChess</title>
    <meta name="description" content="Review any of your Lichess or Chess.com games move by move: every move graded, live Stockfish lines you can play out, and the better move each time." />
    <meta property="og:title" content="Chess game review, move by move" />
    <meta property="og:description" content="Every move graded, live engine lines, and the better move each time. Free." />
  {/if}
</svelte:head>

<div class="page" class:reviewing={!!selected}>
  {#if !mounted}
    <div class="waiting" aria-hidden="true"></div>
  {:else if !selected}
    {#if reportMode}
    <header class="report-head">
      <h1 class="ui-h2">{username.trim()}'s coach report</h1>
      <p class="report-meta">
        {siteName}<span class="sep">·</span>{isTimeRange(chosenRange) ? chosenRange.label.toLowerCase() : `last ${chosenRange.games}`} {speedPick.length ? listSpeeds(speedPick) : ''} games
        {#if !grading}<span class="sep">·</span><button type="button" class="link" onclick={startEditing}>Change player</button>{/if}
      </p>
      {#if started && !grading}
      <div class="speed" role="group" aria-label="Which games">
        <button type="button" aria-pressed={!speedPick.length} class:on={!speedPick.length} onclick={() => pickSpeed(null)}>All</button>
        {#each SPEED_PICKS as p (p)}
          <button type="button" aria-pressed={speedPick.includes(p)} class:on={speedPick.includes(p)} onclick={() => pickSpeed(p)}>{p.charAt(0).toUpperCase() + p.slice(1)}</button>
        {/each}
      </div>
      {/if}
    </header>
    {:else}
    <header>
      {#if section === 'report'}
        <span class="ui-eyebrow">Coach report</span>
        <h1 class="ui-h1">Where you lose <span class="ui-accent-text">your games.</span></h1>
        <p class="ui-lede">Enter your username. We grade your recent games and compare you with players at your rating, so you see the leak that costs you most.</p>
      {:else}
        <span class="ui-eyebrow">Game review</span>
        <h1 class="ui-h1">One game, <span class="ui-accent-text">move by move.</span></h1>
        {#if editing || !username}<p class="ui-lede">Pick a game and see every move graded, where it turned, and the better move each time.</p>{/if}
      {/if}
    </header>

    <form class="ui-card finder" onsubmit={findGames}>
      <div class="seg" role="radiogroup" aria-label="Where the game was played">
        <button type="button" role="radio" aria-checked={!maiaMode && platform === 'lichess'} class:on={!maiaMode && platform === 'lichess'} onclick={() => selectPlatform('lichess')}>Lichess</button>
        <button type="button" role="radio" aria-checked={!maiaMode && platform === 'chesscom'} class:on={!maiaMode && platform === 'chesscom'} onclick={() => selectPlatform('chesscom')}>Chess.com</button>
        {#if section === 'games'}<button type="button" role="radio" aria-checked={maiaMode} class:on={maiaMode} onclick={() => { maiaMode = true; maiaGames = loadMaiaGames(); }}>Maia games</button>{/if}
      </div>
      {#if !maiaMode && !editing && username}
        <div class="saved">
          <span><ShellIcon name="user" size={18} /> Reviewing games for <strong>{username}</strong> on {platform === 'lichess' ? 'Lichess' : 'Chess.com'}</span>
          <button type="button" class="ui-btn ghost" onclick={startEditing}>Change</button>
        </div>
      {:else if !maiaMode}
        <label class="field">
          <ShellIcon name="user" size={18} />
          <input bind:value={username} placeholder="Your {platform === 'lichess' ? 'Lichess' : 'Chess.com'} username" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Username" />
        </label>
        <button class="ui-btn" type="submit" disabled={loadingGames || !username.trim()}>{loadingGames ? 'Finding games…' : accounts[platform] ? 'Save and find games' : 'Find my games'}</button>
        {#if accounts[platform]}<button type="button" class="ui-btn ghost" onclick={cancelEditing}>Cancel</button>{/if}
      {:else}
        <p class="maia-hint">Games you play against Maia show up here when they finish, and review exactly like a game from a site.</p>
      {/if}
    </form>
    {/if}

    {#if gamesError}<p class="note err" role="alert">{gamesError}</p>{/if}

    {#if maiaMode}
      <section>
        <div class="list-head">
          <h2 class="ui-h2">Your games against Maia</h2>
          <div class="speed" role="radiogroup" aria-label="Analysis depth">
            {#each SPEEDS as s, i (s.label)}
              <button type="button" role="radio" aria-checked={speedIdx === i} class:on={speedIdx === i} onclick={() => (speedIdx = i)} title={s.hint}>{s.label}</button>
            {/each}
          </div>
        </div>
        {#if freeReviewLeft}<p class="foot">You get one free game review a day, and a second on your first day. More are Premium. Your coach report is always free.</p>
        {:else if !$isPremium}<p class="foot">You have used today's free review. Reviewing more games is Premium.</p>{/if}
        {#if maiaGames.length}
          <ul class="games">
            {#each maiaGames as r (r.id)}
              {@const g = toRawGame(r)}
              {@const won = (r.result === '1-0') === (r.color === 'white') && r.result !== '1/2-1/2'}
              <li>
                <button class="ui-card game" onclick={() => startReview(g)}>
                  <span class="res {r.result === '1/2-1/2' ? 'draw' : won ? 'win' : 'loss'}">{r.result === '1/2-1/2' ? 'Draw' : won ? 'Win' : 'Loss'}</span>
                  <span class="who"><strong>vs {g.opponentLabel}</strong><small>as {r.color} · {when(g)}</small></span>
                  <span class="go">Review <ShellIcon name="arrow" size={16} /></span>
                </button>
              </li>
            {/each}
          </ul>
        {:else}
          <p class="note">No games yet. <a href="/play-bot">Play Maia</a> and your finished games will appear here.</p>
        {/if}
      </section>
    {:else}

    {#if tab === 'insights'}
      {#if grading && batch && early}
        <!-- The report is up from the first games; the rest grade underneath, and it updates once when they are done. -->
        <section class="ui-card early" aria-live="polite">
          <p><b>Based on your first {inRange.length} games.</b> Grading the other {Math.max(0, insightGames.filter((g) => g.pgn).length - gradedNow)}{#if minutesLeft}{`, about ${minutesLeft} min left`}{/if}. Your report updates when they are done.</p>
          <span class="ui-bar"><i style:width="{(gradedNow / Math.max(1, insightGames.filter((g) => g.pgn).length)) * 100}%"></i></span>
        </section>
      {:else if grading && batch}
        <!-- Nothing else until the first games are graded: the report appears from those, then updates once at the end. -->
        <section class="ui-card progress" aria-live="polite">
          <h2 class="ui-h2">Analysing your games</h2>
          <p class="progress-line">{batch.total ? `Game ${Math.min(batch.done + 1, batch.total)} of ${batch.total}` : 'Finding your games…'}{#if minutesLeft}{` · about ${minutesLeft} min left`}{/if}</p>
          <span class="ui-bar big"><i style:width="{batch.total ? (batch.done / batch.total) * 100 : 5}%"></i></span>
          <p class="foot">Every move is graded on your device, so keep this tab open. Your report appears after the first {EARLY_GAMES} games, and fills in as the rest finish.</p>
          <button type="button" class="link stop" onclick={stopBatch}>Stop</button>
        </section>
      {:else if !started && games?.length}
        <section class="ui-card builder">
          <h2 class="ui-h2">Which games should we review?</h2>
          <p class="ui-lede">Pick one speed or several. Your report covers your last {chosenRange.games ?? 30} games of the speeds you choose, each compared with players at that speed.</p>
          <div class="speed" role="group" aria-label="Which games">
            <button type="button" aria-pressed={!speedPick.length} class:on={!speedPick.length} onclick={() => pickSpeed(null)}>All</button>
            {#each SPEED_PICKS as p (p)}
              <button type="button" aria-pressed={speedPick.includes(p)} class:on={speedPick.includes(p)} onclick={() => pickSpeed(p)}>{p.charAt(0).toUpperCase() + p.slice(1)}</button>
            {/each}
          </div>
          {#if mixLine}<p class="foot">In your last {games.length} games: {mixLine}.</p>{/if}
          <button class="ui-btn" onclick={startReport}>Review my last {chosenRange.games ?? 30} {speedPick.length ? listSpeeds(speedPick) : ''} games</button>
        </section>
      {/if}
      {#if insightsError && insightsError !== gamesError}<p class="note err" role="alert">{insightsError}</p>{/if}
      {#if insightGames.length && (!grading || early)}
        {#if skills.games}<SkillsReport report={skills} records={inRange} {changes} premium={$isPremium} signedIn={!!$currentUser} chesscom={platform === 'chesscom'}
          {nextCheck} {thinks} onsave={guest ? () => saveReport('progress') : undefined} onshare={share} />{/if}
        {#if shareNote}<p class="foot" role="status">{shareNote}</p>{/if}
        {#if !grading}
          <div class="more">
            {#if showRanges}
              <div class="speed" role="radiogroup" aria-label="How far back">
                {#each RANGES as r (r.id)}
                  <button type="button" role="radio" aria-checked={insightRange === r.id} class:on={insightRange === r.id} onclick={() => (insightRange = r.id)}>{r.label}</button>
                {/each}
              </div>
            {/if}
            <!-- Everything else, quietly: the report's one button is the practice above. -->
            <p class="quiet">
              <a class="link" href="/review/openings">Your openings</a>
              <span class="sep">·</span><a class="link" href="/progress">More stats</a>
              <span class="sep">·</span><button type="button" class="link" onclick={() => buildInsightsFor(builtRange === insightRange)}>{builtRange === insightRange ? 'Check for new games' : 'Review these games'}</button>
              {#if !showRanges}<span class="sep">·</span><button type="button" class="link" onclick={() => (showRanges = true)}>Review more games</button>{/if}
            </p>
            {#if insightsTruncated && builtRange === insightRange}<p class="foot">That is more games than we can pull at once, so this covers your newest {insightGames.length}.</p>{/if}
          </div>
        {/if}
      {/if}
    {:else if games?.length}
      <section>
        <div class="list-head">
          <h2 class="ui-h2">Pick a game</h2>
          <div class="speed" role="radiogroup" aria-label="Analysis depth">
            {#each SPEEDS as s, i (s.label)}
              <button type="button" role="radio" aria-checked={speedIdx === i} class:on={speedIdx === i} onclick={() => (speedIdx = i)} title={s.hint}>{s.label}</button>
            {/each}
          </div>
        </div>
        {#if freeReviewLeft}<p class="foot">You get one free game review a day, and a second on your first day. More are Premium. Your coach report is always free.</p>
        {:else if !$isPremium}<p class="foot">You have used today's free review. Reviewing more games is Premium. Your coach report is always free.</p>{/if}
        <ul class="games">
          {#each games as g (g.id)}
            {@const o = outcome(g)}
            <li>
              <button class="ui-card game" onclick={() => startReview(g)}>
                <span class="res {o.tone}">{o.text}</span>
                <span class="who"><strong>vs <Flag code={countryOf(g, opponent(g))} /> {opponent(g)}</strong><small>{g.speed ?? 'game'} · {when(g)}</small></span>
                <span class="go">Review <ShellIcon name="arrow" size={16} /></span>
              </button>
            </li>
          {/each}
        </ul>
      </section>
    {:else if games === null && !loadingGames}
      <section class="ui-card intro-card" aria-label="What a game review gives you">
        <span class="ui-eyebrow">What you get</span>
        <ul>
          <li><MoveIcon cls="brilliant" size={26} /><span><strong>Every move graded</strong><small>From brilliant to blunder, with the evaluation graph and a better move for each mistake.</small></span></li>
          <li><MoveIcon cls="mistake" size={26} /><span><strong>Your costliest moments</strong><small>The turning points of the game, one tap away, plus an accuracy score for you and your opponent.</small></span></li>
          <li><MoveIcon cls="best" size={26} /><span><strong>Lessons for what cost you</strong><small>Missed a fork? We point you to the lesson that teaches it.</small></span></li>
        </ul>
        <p class="foot">Grading runs on your device and nothing is uploaded. No username handy? <button type="button" class="linklike" onclick={() => { maiaMode = true; maiaGames = loadMaiaGames(); }}>Review a game you played against Maia</button>.</p>
      </section>
    {/if}
    {/if}
  {:else}
    <div class="topline">
      <button class="ui-btn ghost" onclick={backToGames} aria-label="Your games"><ShellIcon name="back" size={16} /> <span class="long">Your games</span></button>
      <span class="vs">
        {#if myColor === 'w'}You{:else}<Flag code={countryOf(selected, selected.white)} /> {labelOf(selected, 'white')}{/if}
        <span class="lc">vs</span>
        {#if myColor === 'b'}You{:else}<Flag code={countryOf(selected, selected.black)} /> {labelOf(selected, 'black')}{/if}
        {#if selected.platform !== 'maia'}· {selected.speed ?? 'game'}{/if} · {when(selected)}
      </span>
      {#if selected.url}<a class="src" href={selected.url} target="_blank" rel="noopener noreferrer"><span class="long">Open on </span>{selected.platform === 'lichess' ? 'Lichess' : 'Chess.com'}</a>{/if}
    </div>

    {#if progress}
      <section class="ui-card working" aria-live="polite">
        <span class="ui-eyebrow">{progress.total > 1 ? `Position ${Math.min(progress.done + 1, progress.total)} of ${progress.total}` : "Starting the engine"}</span>
        <h2 class="ui-h2">Analysing your game</h2>
        <div class="pct"><strong>{Math.round((progress.done / progress.total) * 100)}%</strong></div>
        <span class="ui-bar"><i style:width="{(progress.done / progress.total) * 100}%"></i></span>
        <ul class="steps">
          {#each ['Importing game', 'Checking opening moves', 'Evaluating tactical mistakes', 'Preparing your report'] as label, i (label)}
            {@const at = progress.done / progress.total}
            {@const from = [0, 0.01, 0.25, 0.9][i]}
            {@const to = [0.01, 0.25, 0.9, 1.01][i]}
            <li class:done={at >= to} class:now={at >= from && at < to}>{label}</li>
          {/each}
        </ul>
        <p class="ui-lede">{speedLabel.label} analysis runs on your device, nothing is uploaded.</p>
        <button class="ui-btn ghost" onclick={backToGames}>Cancel</button>
      </section>
    {:else if analysisError}
      <p class="note err" role="alert">{analysisError}</p>
    {:else if result}
      <GameReview {result} pgn={selected.pgn} me={selected.platform === 'maia' || selected.white === me || selected.black === me ? myColor : null}
        white={{ name: labelOf(selected, 'white'), rating: ratingOf(selected.pgn, 'w'), flag: countryOf(selected, selected.white) }}
        black={{ name: labelOf(selected, 'black'), rating: ratingOf(selected.pgn, 'b'), flag: countryOf(selected, selected.black) }} />
    {/if}
  {/if}
</div>

<style>
  .waiting { min-height: 60vh; }
  .page { max-width: 1180px; margin: 0 auto; padding: 36px 32px 80px; display: flex; flex-direction: column; gap: 24px; }
  header { display: flex; flex-direction: column; gap: 10px; }
  header .ui-lede { max-width: 560px; }
  .finder { display: flex; gap: 12px; padding: 16px; flex-wrap: wrap; align-items: center; }
  .seg, .speed { display: inline-flex; flex-wrap: wrap; max-width: 100%; background: var(--surface-3); border-radius: var(--r-md); padding: 4px; gap: 4px; }
  .seg button, .speed button { border: 0; background: transparent; color: var(--muted); font-weight: 800; font-size: 13px; padding: 9px 14px; border-radius: 9px; white-space: nowrap; }
  @media (max-width: 560px) { .seg button, .speed button { padding: 9px 11px; font-size: 12px; } }
  .seg button.on, .speed button.on { background: var(--accent); color: var(--accent-ink); }
  .field { flex: 1 1 220px; display: flex; align-items: center; gap: 10px; padding: 0 14px; border: 1px solid var(--line-strong); border-radius: var(--r-md); background: var(--bg); color: var(--muted); }
  .field input { flex: 1; min-width: 0; background: transparent; border: 0; outline: 0; color: var(--text); padding: 14px 0; font-size: 15px; font-weight: 700; }
  .field:focus-within { border-color: var(--accent); }
  .builder { padding: 22px; display: flex; flex-direction: column; gap: 14px; align-items: flex-start; }
  .report-head { gap: 8px; }
  .report-head .speed { align-self: flex-start; margin-top: 4px; }
  .report-meta { margin: 0; color: var(--muted); font-size: 14px; font-weight: 750; }
  .report-meta .sep, .more .sep { margin: 0 8px; color: var(--faint); }
  .link { padding: 0; border: 0; background: none; color: var(--accent); font: inherit; font-weight: 850; cursor: pointer; }
  .progress { display: grid; gap: 12px; justify-items: start; padding: 28px; }
  .progress .ui-h2 { margin: 0; }
  .progress-line { margin: 0; color: var(--text); font-size: 16px; font-weight: 850; font-variant-numeric: tabular-nums; }
  .progress .ui-bar.big { width: 100%; height: 10px; }
  .progress .foot { margin: 0; }
  .progress .stop { color: var(--muted); font-size: 13px; }
  .more { display: grid; gap: 10px; padding-top: 4px; }
  .more p { margin: 0; color: var(--muted); font-size: 14px; line-height: 1.8; }
  .builder .ui-btn { padding: 12px 18px; }
  .foot { color: var(--muted); font-size: 13px; }
  .note.err { color: var(--danger); font-weight: 700; }
  .list-head { display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap; margin-bottom: 14px; }
  .games { list-style: none; margin: 0; padding: 0; display: grid; gap: 10px; }
  .game { width: 100%; display: flex; align-items: center; gap: 16px; padding: 14px 18px; color: var(--text); text-align: left; transition: border-color .15s, background .15s; }
  .game:hover { border-color: var(--accent); background: var(--surface-2); }
  .res { min-width: 56px; text-align: center; font-size: 12px; font-weight: 900; padding: 6px 10px; border-radius: 8px; background: var(--surface-3); }
  .res.win { color: var(--accent); } .res.loss { color: var(--danger); }
  .who { flex: 1; display: flex; flex-direction: column; gap: 2px; }
  .who small { color: var(--muted); text-transform: capitalize; font-size: 12px; }
  .go { display: inline-flex; align-items: center; gap: 6px; color: var(--accent); font-weight: 850; font-size: 13px; }

  .topline { display: flex; align-items: center; gap: 16px; flex-wrap: wrap; }
  .topline .vs { color: var(--muted); font-weight: 700; flex: 1; text-transform: capitalize; }
  .topline .lc { text-transform: none; }
  .topline .ui-btn { padding: 10px 14px; }
  /* A game on the board: less around it, so the board can be as big as the window allows (GameReview --review-space). */
  .page.reviewing { padding: 0; margin-inline: -24px; gap: 10px; max-width: 1320px; }
  @media (max-width: 900px) { .page.reviewing { margin-inline: 0; } }
  .reviewing .topline .ui-btn { padding: 6px 12px; font-size: 13px; }
  .reviewing .topline .vs { font-size: 14px; }
  /* Phones: the game's header in one compact line, so the review starts near the top like Chess.com's. */
  @media (max-width: 640px) {
    .topline { flex-wrap: nowrap; gap: 6px; height: 48px; margin: 0 -10px; }
    .topline .ui-btn { flex: none; padding: 8px; border: 0; background: none; }
    .topline .long { display: none; }
    .topline .vs { flex: 1 1 0; min-width: 0; color: var(--text); font-size: 14px; font-weight: 850; text-align: center; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .topline .src { flex: none; font-size: 12px; }
    .reviewing .topline .ui-btn { padding: 8px; }
  }
  .src { color: var(--accent); font-weight: 800; font-size: 13px; }
  .working { padding: 28px; display: flex; flex-direction: column; gap: 14px; max-width: 560px; align-items: flex-start; }
  .working .ui-bar { width: 100%; height: 10px; }
  .working .pct strong { font-size: 2.2rem; font-weight: 900; color: #b6eb88; line-height: 1; }
  .steps { list-style: none; margin: 0; padding: 0; display: grid; gap: 8px; width: 100%; }
  .steps li { display: flex; align-items: center; gap: 10px; color: var(--faint); font-size: .95rem; font-weight: 700; }
  .steps li::before { content: ''; width: 10px; height: 10px; border-radius: 50%; border: 2px solid currentColor; }
  .steps li.now { color: var(--text); }
  .steps li.now::before { background: #b6eb88; border-color: #b6eb88; }
  .steps li.done { color: #b6eb88; }
  .steps li.done::before { background: #b6eb88; border-color: #b6eb88; }


  .report { padding: 18px; display: flex; flex-direction: column; gap: 14px; }
  .intro-card { display: grid; gap: 16px; padding: 22px; }
  .intro-card ul { display: grid; gap: 14px; margin: 0; padding: 0; list-style: none; }
  .intro-card li { display: flex; gap: 14px; align-items: flex-start; }
  .intro-card li > span { display: grid; gap: 3px; }
  .intro-card strong { font-size: 15px; }
  .intro-card small { color: var(--muted); font-size: 13px; line-height: 1.45; }
  .linklike { padding: 0; border: 0; background: none; color: var(--accent); font: inherit; font-weight: 850; cursor: pointer; text-decoration: underline; }

  @media (max-width: 600px) {
    .page { padding: 20px 16px 100px; }
  }
  .maia-hint { margin: 0; color: var(--muted); font-size: 13px; line-height: 1.5; }
  .saved { display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; color: var(--muted); font-size: 14px; }
  .saved span { display: inline-flex; align-items: center; gap: 8px; }
  .saved strong { color: var(--text); }
  .early { display: grid; gap: 8px; padding: 12px 16px; }
  .early p { margin: 0; color: var(--muted); font-size: 13.5px; line-height: 1.45; }
  .early b { color: var(--text); }
  .quiet .link { color: var(--muted); font-weight: 800; }
  .quiet .link:hover { color: var(--text); }
</style>
