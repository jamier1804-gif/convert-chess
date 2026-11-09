<script lang="ts">
  import { onMount, onDestroy, tick } from 'svelte';
  import { Chessground } from 'chessground';
  import type { Api } from 'chessground/api';
  import type { Key } from 'chessground/types';
  import type { DrawShape } from 'chessground/draw';
  import '$lib/chessground.base.css';
  import '$lib/chessground.cburnett.css';
  import '$lib/chessground.custom.css';
  import '$lib/styles/board-theme.css';
  import { pieceSet, boardTheme } from '$lib/stores/progress';
  import Board from '$lib/components/Board.svelte';
  import ShellIcon from '$lib/components/redesign/ShellIcon.svelte';
  import MoveIcon from '$lib/components/review/MoveIcon.svelte';
  import { CLASS_META, boardBadge } from '$lib/review/classMeta';
  import InsightsPanel from '$lib/components/review/InsightsPanel.svelte';
  import Flag from '$lib/components/review/Flag.svelte';
  import GeographyPanel from '$lib/components/review/GeographyPanel.svelte';
  import { buildGeography, opponentOf } from '$lib/review/geography';
  import { DEFAULT_RANGE, GRADED_PER_RANGE, RANGES, isTimeRange, rangeById, type RangeId } from '$lib/review/range';
  import { analyzeGame, type ReviewResult } from '$lib/review/analyze';
  import { gameKey, loadSummaries, saveSummary, summarise } from '$lib/review/cache';
  import { CLASSES, buildInsights, tallyMissed, workOn, type GameSummary } from '$lib/review/insights';
  import { isArea, missedPointer } from '$lib/review/missed';
  import { loadMaiaGames, toRawGame, type MaiaGameRecord } from '$lib/review/maiaGames';
  import { readReviewAccounts, saveReviewAccount, type ReviewAccounts } from '$lib/review/accounts';
  import { isPremium } from '$lib/stores/tier';
  import { currentUser } from '$lib/stores/auth';
  import { authedFetch } from '$lib/authedFetch';
  import { showFeaturePaywall } from '$lib/stores/paywall';
    import { gameReviewsAllowed } from '$lib/limits';
  import { get } from 'svelte/store';
  import { summaryFromAnalysis } from '$lib/review/precomputed';
  import { createStockfishClient, type StockfishClient } from '$lib/engine/stockfishClient';
  import { accuracy, accuracyLabel, counts, evalLabel, keyMoments, winPercent } from '$lib/review/grade';
  import type { MoveClass, Platform, RawGame, ReviewedMove } from '$lib/review/types';

  const CLASS_ORDER = CLASSES;
  const SPEEDS = [
    { label: 'Quick', ms: 150, hint: 'about 15 seconds' },
    { label: 'Standard', ms: 300, hint: 'about 30 seconds' },
    { label: 'Deep', ms: 700, hint: 'about a minute' },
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
  /** The games today's free reviews went on in this browser. */
  let freeKeys = $state<string[]>([]);
  /** How many free reviews today allows: two on a first day, one after. A signed-in account's is confirmed by the server. */
  let freeLimit = $state(1);
  let username = $state('');
  let loadingGames = $state(false);
  let gamesError = $state('');
  let games = $state<RawGame[] | null>(null);

  let tab = $state<'games' | 'insights'>('games');
  const INSIGHT_MS = 100;
  let insightRange = $state<RangeId>(DEFAULT_RANGE);
  /** The range the games on screen were fetched for, which can differ from the one selected until it is rebuilt. */
  let builtRange = $state<RangeId | null>(null);
  /** The time range hit its cap, so older games in it are not included. */
  let insightsTruncated = $state(false);
  const chosenRange = $derived(rangeById(insightRange)!);
  let insightGames = $state<RawGame[]>([]);
  let summaries = $state.raw<Map<string, GameSummary>>(new Map());
  let batch = $state<{ done: number; total: number } | null>(null);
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

  let cur = $state(0);
  let boardEl = $state<HTMLDivElement | null>(null);
  // $state so the board-follows-ply effect re-runs once the board exists.
  let cg = $state.raw<Api | null>(null);

  const me = $derived(selected?.platform === 'maia' ? 'you' : username.trim().toLowerCase());
  const myColor = $derived<'w' | 'b'>(selected && selected.black === me ? 'b' : 'w');
  const moves = $derived(result?.moves ?? []);
  const move = $derived(cur > 0 ? moves[cur - 1] : null);
  // When a costly move had a tactic as the better one, or was played in an ending we teach, say so and point at the lesson.
  const missed = $derived(move && move.color === myColor && ['mistake', 'blunder', 'missedwin'].includes(move.cls)
    ? missedPointer(cur === 1 ? result!.startFen : moves[cur - 2].fen, move.bestUci, move.phase) : null);
  const curCp = $derived(cur === 0 ? (result?.startCp ?? 0) : moves[cur - 1]?.cp ?? 0);
  const curMate = $derived(move?.mate ?? null);
  const whitePct = $derived(winPercent(curCp));
  const insights = $derived(buildInsights(insightGames, me, summaries));
  const geography = $derived(buildGeography(insightGames, me, countries, summaries));
  const countryOf = (game: RawGame, name: string) => countries.get(`${game.platform}:${name}`) ?? null;
  const myAcc = $derived(accuracy(moves, myColor));
  const oppAcc = $derived(accuracy(moves, myColor === 'w' ? 'b' : 'w'));
  const myCounts = $derived(counts(moves, myColor));
  const oppCounts = $derived(counts(moves, myColor === 'w' ? 'b' : 'w'));
  const moments = $derived(keyMoments(moves, myColor));
  // What this game says to work on: see workOn for the rules.
  const workOnGame = $derived(result ? workOn(tallyMissed([summarise(moves, myColor, result.startFen)])) : []);

  onMount(() => {
    accounts = readReviewAccounts();
    platform = accounts.last ?? 'lichess';
    username = accounts[platform] ?? '';
    editing = !username;
    summaries = loadSummaries();
    maiaGames = loadMaiaGames();
    try {
      const saved = JSON.parse(localStorage.getItem(FREE_KEY) ?? 'null');
      freeKeys = saved?.day === today() && Array.isArray(saved.keys) ? saved.keys.filter((k: unknown) => typeof k === 'string') : [];
      let firstSeen = localStorage.getItem(FIRST_SEEN_KEY);
      if (!firstSeen) { firstSeen = new Date().toISOString(); localStorage.setItem(FIRST_SEEN_KEY, firstSeen); }
      freeLimit = gameReviewsAllowed(firstSeen);
    } catch { /* storage unavailable */ }
    const params = new URLSearchParams(location.search);
    if (params.get('tab') === 'insights') tab = 'insights';
    // A game just finished against Maia opens straight into its review.
    const maiaId = params.get('maia');
    if (maiaId) {
      maiaMode = true;
      const record = maiaGames.find((r) => r.id === maiaId);
      if (record) void startReview(toRawGame(record));
    } else if (username) {
      // A saved username goes straight to its games.
      void findGames();
    }
    return () => {};
  });
  onDestroy(() => { abort?.abort(); batchAbort?.abort(); cg?.destroy(); });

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
  function cancelEditing() { username = accounts[platform] ?? ''; editing = !username; gamesError = ''; }

  async function findGames(e?: Event) {
    e?.preventDefault();
    const name = username.trim();
    if (!name) return;
    loadingGames = true; gamesError = ''; games = null;
    try {
      const res = await fetch(`/api/review/games?platform=${platform}&username=${encodeURIComponent(name)}`);
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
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
      if (!games.length) gamesError = 'No recent games found for that account.';
      else void loadCountries(games);
    } catch {
      gamesError = 'Couldn’t reach the site. Try again in a moment.';
    } finally {
      loadingGames = false;
    }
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

  /** Pull the player's recent games, then grade any not already graded in this browser. */
  async function buildInsightsFor() {
    const name = username.trim();
    if (!name || batch) return;
    abort?.abort();
    batchAbort?.abort();
    const mine = (batchAbort = new AbortController());
    insightsError = '';
    batch = { done: 0, total: 0 };
    try {
      const query = isTimeRange(chosenRange)
        ? `range=${chosenRange.id}&graded=${GRADED_PER_RANGE}`
        : `count=${chosenRange.games}`;
      const res = await fetch(`/api/review/games?platform=${platform}&username=${encodeURIComponent(name)}&${query}`, { signal: mine.signal });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) { insightsError = gameError(body.error); return; }
      insightGames = body.games as RawGame[];
      insightsTruncated = !!body.truncated;
      builtRange = chosenRange.id;
      void loadCountries(insightGames);
      const color = (g: RawGame) => (g.black === me ? 'b' : 'w');
      const remember = (g: RawGame, summary: GameSummary) => {
        saveSummary(g, summary);
        summaries = new Map(summaries).set(gameKey(g.platform, g.id), summary);
      };
      // In a time range only the newest games carry their moves; the rest are counted, not graded.
      let todo = insightGames.filter((g) => g.pgn && !summaries.has(gameKey(g.platform, g.id)));

      // Games the site has already analysed need no engine at all.
      const fresh = new Map(summaries);
      for (const g of todo) {
        const s = summaryFromAnalysis(g, color(g));
        if (s) { saveSummary(g, s); fresh.set(gameKey(g.platform, g.id), s); }
      }
      summaries = fresh;
      todo = todo.filter((g) => !fresh.has(gameKey(g.platform, g.id)));

      // The rest are graded by several engines at once, one game each.
      batch = { done: 0, total: todo.length };
      const workers = Math.max(1, Math.min(4, Math.floor((navigator.hardwareConcurrency || 4) / 2), todo.length));
      const engines: StockfishClient[] = [];
      try {
        const queue = [...todo];
        await Promise.all(Array.from({ length: workers }, async () => {
          const client = createStockfishClient();
          engines.push(client);
          await client.init();
          for (let g = queue.shift(); g && !mine.signal.aborted; g = queue.shift()) {
            try {
              const r = await analyzeGame(g.pgn, { movetimeMs: INSIGHT_MS, signal: mine.signal, client, bookPlies: g.bookPlies });
              remember(g, summarise(r.moves, color(g)));
            } catch (e: any) {
              if (e?.name === 'AbortError') return;
              // An unreadable game (variant, bad PGN) is left out rather than stopping the run.
            }
            batch = { done: (batch?.done ?? 0) + 1, total: todo.length };
          }
        }));
      } finally {
        engines.forEach((e) => e.destroy());
      }
    } catch (e: any) {
      if (e?.name !== 'AbortError') insightsError = gameError('fetch_failed');
    } finally {
      batch = null;
    }
  }
  function openInsights() {
    tab = 'insights';
    if (username.trim() && !insightGames.length && !batch) void buildInsightsFor();
  }
  function stopBatch() { batchAbort?.abort(); }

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
    selected = game; result = null; analysisError = ''; cur = 0;
    progress = { done: 0, total: 1 };
    try {
      result = await analyzeGame(game.pgn, {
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
      // Open at the start: the costliest moments are one tap away in the report card.
      cur = 0;
    } catch (e: any) {
      if (e?.name === 'AbortError') return;
      progress = null;
      analysisError = 'Something went wrong while analysing this game.';
    }
  }

  function backToGames() {
    abort?.abort();
    cg?.destroy(); cg = null;
    selected = null; result = null; progress = null; analysisError = '';
  }

  // Mount the board once a result exists and its element is in the page.
  $effect(() => {
    if (!result || !boardEl || cg) return;
    cg = Chessground(boardEl, {
      fen: result.startFen,
      orientation: myColor === 'w' ? 'white' : 'black',
      viewOnly: true,
      animation: { enabled: true, duration: 180 },
      coordinates: true,
      highlight: { lastMove: true, check: true },
    });
  });
  $effect(() => { if (!result && cg) { cg.destroy(); cg = null; } });

  // Keep the board on the selected ply.
  $effect(() => {
    if (!cg || !result) return;
    const fen = cur === 0 ? result.startFen : moves[cur - 1].fen;
    const m = cur > 0 ? moves[cur - 1] : null;
    const shapes: DrawShape[] = [];
    if (m) {
      // A badge on the destination square, like the one in the move list.
      shapes.push({ orig: m.uci.slice(2, 4) as Key, customSvg: { html: boardBadge(m.cls) } });
      if (m.bestUci && (m.cls === 'inaccuracy' || m.cls === 'mistake' || m.cls === 'blunder')) {
        shapes.push({ orig: m.bestUci.slice(0, 2) as Key, dest: m.bestUci.slice(2, 4) as Key, brush: 'green' });
      }
    }
    cg.set({
      fen,
      lastMove: m ? [m.uci.slice(0, 2) as Key, m.uci.slice(2, 4) as Key] : undefined,
      drawable: { autoShapes: shapes },
    });
  });

  function onKey(e: KeyboardEvent) {
    if (!result || (e.target as HTMLElement)?.tagName === 'INPUT') return;
    if (e.key === 'ArrowRight') { cur = Math.min(moves.length, cur + 1); e.preventDefault(); }
    else if (e.key === 'ArrowLeft') { cur = Math.max(0, cur - 1); e.preventDefault(); }
    else if (e.key === 'Home') cur = 0;
    else if (e.key === 'End') cur = moves.length;
  }

  // Eval graph: win chance for White across the game.
  const GW = 600, GH = 90;
  const graph = $derived.by(() => {
    if (!result) return { line: '', area: '', x: 0 };
    const pts = [result.startCp, ...moves.map((m) => m.cp)].map((cp, i, a) => [
      (i / Math.max(1, a.length - 1)) * GW,
      GH - (winPercent(cp) / 100) * GH,
    ]);
    const line = pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join(' ');
    return { line, area: `${line} L${GW} ${GH} L0 ${GH} Z`, x: (cur / Math.max(1, moves.length)) * GW };
  });
  function graphClick(e: MouseEvent) {
    const rect = (e.currentTarget as SVGElement).getBoundingClientRect();
    cur = Math.round(((e.clientX - rect.left) / rect.width) * moves.length);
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
  const moveNo = (m: ReviewedMove) => `${Math.ceil(m.ply / 2)}${m.color === 'w' ? '.' : '…'}`;
  const pairs = $derived.by(() => {
    const out: Array<{ n: number; w?: ReviewedMove; b?: ReviewedMove }> = [];
    for (const m of moves) {
      const n = Math.ceil(m.ply / 2);
      if (!out[n - 1]) out[n - 1] = { n };
      out[n - 1][m.color === 'w' ? 'w' : 'b'] = m;
    }
    return out.filter(Boolean);
  });

  function annotation(m: ReviewedMove): string {
    const mover = m.color === myColor ? 'You' : 'Your opponent';
    const meta = CLASS_META[m.cls];
    if (['brilliant', 'best', 'excellent', 'good', 'book'].includes(m.cls)) return `${m.san} — ${meta.blurb}.`;
    const best = m.bestSan ? ` ${mover === 'You' ? 'The engine preferred' : 'Better was'} ${m.bestSan}.` : '';
    return `${m.san} is ${/^[aeiou]/i.test(meta.label) ? 'an' : 'a'} ${meta.label.toLowerCase()} — ${meta.blurb}.${best}`;
  }
  const speedLabel = $derived(SPEEDS[speedIdx]);
</script>

<svelte:head>
  <title>Analyse your chess games | ConvertChess</title>
  <meta name="description" content="Bring your Lichess or Chess.com games, or play Maia, and get every move graded on your device, with lessons for the mistakes that cost you most." />
</svelte:head>
<svelte:window onkeydown={onKey} />

<div class="page">
  {#if !selected}
    <header>
      <span class="ui-eyebrow">Game review</span>
      <h1 class="ui-h1">Analyse <span class="ui-accent-text">your games.</span></h1>
      <p class="ui-lede">Enter your username once and we will remember it. We pull your recent games, grade every move, and show you exactly where each one turned.</p>
    </header>

    <form class="ui-card finder" onsubmit={findGames}>
      <div class="seg" role="radiogroup" aria-label="Where the game was played">
        <button type="button" role="radio" aria-checked={!maiaMode && platform === 'lichess'} class:on={!maiaMode && platform === 'lichess'} onclick={() => selectPlatform('lichess')}>Lichess</button>
        <button type="button" role="radio" aria-checked={!maiaMode && platform === 'chesscom'} class:on={!maiaMode && platform === 'chesscom'} onclick={() => selectPlatform('chesscom')}>Chess.com</button>
        <button type="button" role="radio" aria-checked={maiaMode} class:on={maiaMode} onclick={() => { maiaMode = true; tab = 'games'; maiaGames = loadMaiaGames(); }}>Maia games</button>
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
        {#if freeReviewLeft}<p class="foot">You get one free game review a day, and a second on your first day. More are Premium. Insights are always free.</p>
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
    <div class="tabs" role="tablist">
      <button role="tab" aria-selected={tab === 'games'} class:on={tab === 'games'} onclick={() => (tab = 'games')}>Games</button>
      <button role="tab" aria-selected={tab === 'insights'} class:on={tab === 'insights'} onclick={openInsights}>Insights</button>
    </div>

    {#if tab === 'insights'}
      <section class="ui-card builder">
        <div>
          <h2 class="ui-h2">Insights from your games</h2>
          <p class="ui-lede">Games Lichess has already analysed show up instantly. Any others are graded on your device by several engines at once, and every graded game is remembered for next time.</p>
        </div>
        <div class="builder-row">
          <div class="speed" role="radiogroup" aria-label="How far back">
            {#each RANGES as r (r.id)}
              <button type="button" role="radio" aria-checked={insightRange === r.id} class:on={insightRange === r.id} disabled={!!batch} onclick={() => (insightRange = r.id)}>{r.label}</button>
            {/each}
          </div>
          {#if batch}
            <button class="ui-btn ghost" onclick={stopBatch}>Stop</button>
          {:else}
            <button class="ui-btn" onclick={buildInsightsFor} disabled={!username.trim()}>{insightGames.length && builtRange === insightRange ? 'Update insights' : 'Build my insights'}</button>
          {/if}
        </div>
        {#if batch}
          <div aria-live="polite">
            <span class="ui-bar big"><i style:width="{batch.total ? (batch.done / batch.total) * 100 : 5}%"></i></span>
            <p class="foot">{batch.total ? `Grading game ${Math.min(batch.done + 1, batch.total)} of ${batch.total}…` : 'Finding your games…'}</p>
          </div>
        {/if}
        {#if isTimeRange(chosenRange)}
          <p class="foot">Results, months and opponent countries cover every game in the range. Move accuracy is graded for your newest {GRADED_PER_RANGE}, plus any you have graded before.</p>
        {/if}
        {#if insightsError}<p class="note err" role="alert">{insightsError}</p>{/if}
        {#if insightsTruncated && builtRange === insightRange}
          <p class="foot" role="status">That is more games than we can pull at once, so this covers your newest {insightGames.length}, not the whole range.</p>
        {/if}
      </section>
      {#if insightGames.length}
        <InsightsPanel {insights} />
        <GeographyPanel {geography} busy={countriesBusy} failed={countriesFailed} platform={platform} />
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
        {#if freeReviewLeft}<p class="foot">You get one free game review a day, and a second on your first day. More are Premium. Insights are always free.</p>
        {:else if !$isPremium}<p class="foot">You have used today's free review. Reviewing more games is Premium. Insights are always free.</p>{/if}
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
    {/if}
    {/if}
  {:else}
    <div class="topline">
      <button class="ui-btn ghost" onclick={backToGames}><ShellIcon name="back" size={16} /> Your games</button>
      <span class="vs">
        {#if myColor === 'w'}You{:else}<Flag code={countryOf(selected, selected.white)} /> {labelOf(selected, 'white')}{/if}
        vs
        {#if myColor === 'b'}You{:else}<Flag code={countryOf(selected, selected.black)} /> {labelOf(selected, 'black')}{/if}
        {#if selected.platform !== 'maia'}· {selected.speed ?? 'game'}{/if} · {when(selected)}
      </span>
      {#if selected.url}<a class="src" href={selected.url} target="_blank" rel="noopener noreferrer">Open on {selected.platform === 'lichess' ? 'Lichess' : 'Chess.com'}</a>{/if}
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
      <div class="review">
        <div class="boardcol">
          <div class="boardrow">
            <div class="evalbar" aria-label="Evaluation {evalLabel(curCp, curMate)}" class:flip={myColor === 'b'}>
              <div class="white" style:height="{whitePct}%"></div>
              <span class="lbl" class:top={whitePct < 50 !== (myColor === 'b')}>{evalLabel(curCp, curMate)}</span>
            </div>
            <div class="boardwrap" class:pieces-custom={$pieceSet === 'custom'} class:board-brown={$boardTheme === 'brown'} class:board-blue={$boardTheme === 'blue'} class:board-pink={$boardTheme === 'pink'}><Board bind:el={boardEl} /></div>
          </div>
          <div class="controls">
            <button class="ui-btn ghost" onclick={() => (cur = 0)} disabled={cur === 0} aria-label="Start">«</button>
            <button class="ui-btn ghost" onclick={() => (cur = Math.max(0, cur - 1))} disabled={cur === 0} aria-label="Previous move">‹</button>
            <button class="ui-btn ghost" onclick={() => (cur = Math.min(moves.length, cur + 1))} disabled={cur === moves.length} aria-label="Next move">›</button>
            <button class="ui-btn ghost" onclick={() => (cur = moves.length)} disabled={cur === moves.length} aria-label="End">»</button>
          </div>
          <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions (the arrow keys already step through moves) -->
          <svg class="graph" viewBox="0 0 {GW} {GH}" preserveAspectRatio="none" role="img" aria-label="Who was winning through the game" onclick={graphClick}>
            <rect width={GW} height={GH} fill="#2a3b30" />
            <path d={graph.area} fill="#eef3ea" />
            <line x1="0" x2={GW} y1={GH / 2} y2={GH / 2} stroke="#7a8f7f" stroke-width="1" vector-effect="non-scaling-stroke" />
            <line x1={graph.x} x2={graph.x} y1="0" y2={GH} stroke="var(--accent)" stroke-width="2" vector-effect="non-scaling-stroke" />
          </svg>
        </div>

        <div class="side">
          <section class="ui-card note-card" aria-live="polite">
            {#if move}
              <MoveIcon cls={move.cls} size={36} />
              <div>
                <strong>{moveNo(move)} {move.san}</strong>
                <p>{annotation(move)}</p>
                {#if missed}
                  <p class="missed">{missed.note} <a href={missed.href}>Learn {missed.topic} →</a></p>
                {/if}
              </div>
            {:else}
              <div><strong>Start of the game</strong><p>Step through with the arrow keys, or jump to a moment below.</p></div>
            {/if}
          </section>

          <section class="ui-card report">
            <h2 class="ui-h2">Report card</h2>
            <div class="accs">
              <div><small>You</small><strong>{myAcc === null ? '—' : myAcc.toFixed(0)}<i>%</i></strong><em>{accuracyLabel(myAcc)}</em></div>
              <div><small>Opponent</small><strong>{oppAcc === null ? '—' : oppAcc.toFixed(0)}<i>%</i></strong><em>{accuracyLabel(oppAcc)}</em></div>
            </div>
            <ul class="tally">
              <li class="head" aria-hidden="true"><span></span><b>You</b><b>Opp.</b></li>
              {#each CLASS_ORDER as c (c)}
                <li><span class="what"><MoveIcon cls={c} size={20} /><span style:color={CLASS_META[c].color}>{CLASS_META[c].label}</span></span><b>{myCounts[c]}</b><b class="opp">{oppCounts[c]}</b></li>
              {/each}
            </ul>
            {#if moments.length}
              <h3>Your costliest moments</h3>
              <div class="moments">
                {#each moments as m (m.ply)}
                  <button class:active={cur === m.ply} onclick={() => (cur = m.ply)}>
                    <MoveIcon cls={m.cls} size={20} />
                    {moveNo(m)} {m.san}<small>better: {m.bestSan ?? '—'}</small>
                  </button>
                {/each}
              </div>
            {:else}
              <p class="clean">No mistakes or blunders from you in this one. Clean game.</p>
            {/if}
            {#if workOnGame.length}
              <h3>What to work on</h3>
              <ul class="workon">
                {#each workOnGame as w (w.id)}
                  <li><span>{w.label} <small>{isArea(w.id) ? `${w.count} costly moves here` : w.count === 1 ? 'missed once' : `missed ${w.count} times`}</small></span><a class="ui-btn ghost" href={w.href}>Learn {w.topic} →</a></li>
                {/each}
              </ul>
            {/if}
          </section>

          <section class="ui-card moves" aria-label="Moves">
            {#each pairs as p (p.n)}
              <span class="n">{p.n}.</span>
              {#each [p.w, p.b] as m, i (i)}
                {#if m}
                  <button class:active={cur === m.ply} onclick={() => (cur = m.ply)}>
                    <MoveIcon cls={m.cls} size={16} />{m.san}
                  </button>
                {:else}<span></span>{/if}
              {/each}
            {/each}
          </section>
        </div>
      </div>
    {/if}
  {/if}
</div>

<style>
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
  .tabs { display: inline-flex; gap: 4px; background: var(--surface-3); padding: 4px; border-radius: var(--r-md); align-self: flex-start; }
  .tabs button { border: 0; background: transparent; color: var(--muted); font-weight: 800; font-size: 14px; padding: 9px 22px; border-radius: 9px; }
  .tabs button.on { background: var(--accent); color: var(--accent-ink); }
  .builder { padding: 22px; display: flex; flex-direction: column; gap: 16px; }
  .builder-row { display: flex; gap: 14px; align-items: center; flex-wrap: wrap; }
  .builder .ui-btn { padding: 12px 18px; }
  .builder .ui-bar.big { height: 10px; margin-bottom: 8px; }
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
  .topline .ui-btn { padding: 10px 14px; }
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

  .review { display: grid; grid-template-columns: minmax(0, 1fr) 380px; gap: 24px; align-items: start; }
  .boardcol { display: flex; flex-direction: column; gap: 14px; min-width: 0; }
  .boardrow { display: flex; gap: 10px; align-items: stretch; justify-content: center; }
  /* Square by construction: a width taken from the height budget, never a height clamp on a wider box. */
  .boardwrap { flex: 0 1 auto; width: min(100%, calc(100vh - 270px)); aspect-ratio: 1; min-width: 0; }
  .evalbar { position: relative; width: 26px; border-radius: 6px; overflow: hidden; background: #2a2f2c; display: flex; flex-direction: column-reverse; flex-shrink: 0; }
  .evalbar.flip { flex-direction: column; }
  .evalbar .white { background: #eef3ea; transition: height .25s ease; }
  .evalbar .lbl { position: absolute; left: 0; right: 0; bottom: 4px; text-align: center; font-size: 10px; font-weight: 900; color: #1a221d; }
  .evalbar .lbl.top { top: 4px; bottom: auto; color: #eef3ea; }
  .controls { display: flex; gap: 8px; justify-content: center; }
  .controls .ui-btn { padding: 8px 20px; font-size: 18px; line-height: 1; }
  .graph { width: 100%; height: 90px; border-radius: var(--r-md); cursor: pointer; display: block; }

  .side { display: flex; flex-direction: column; gap: 16px; min-width: 0; }
  .note-card { display: flex; gap: 14px; padding: 16px 18px; align-items: flex-start; min-height: 84px; }
  .note-card p { color: var(--muted); font-size: 14px; line-height: 1.5; margin-top: 4px; }
  .report { padding: 18px; display: flex; flex-direction: column; gap: 14px; }
  .workon { list-style: none; margin: 0; padding: 0; display: grid; gap: 8px; }
  .workon li { display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap; font-weight: 800; }
  .workon small { color: var(--muted); font-weight: 700; }
  .missed { margin-top: 8px; padding-top: 8px; border-top: 1px solid var(--line); }
  .missed a { color: var(--accent); font-weight: 850; white-space: nowrap; }
  .accs { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
  .accs div { background: var(--surface-2); border-radius: var(--r-md); padding: 12px 14px; display: flex; flex-direction: column; }
  .accs small { color: var(--muted); font-size: 11px; font-weight: 800; letter-spacing: .08em; text-transform: uppercase; }
  .accs strong { font-size: 32px; font-weight: 900; letter-spacing: -.04em; }
  .accs i { font-size: 16px; font-style: normal; color: var(--muted); }
  .accs em { font-style: normal; color: var(--accent); font-size: 12px; font-weight: 800; }
  .tally { list-style: none; margin: 0; padding: 0; display: grid; gap: 6px; font-size: 13px; font-weight: 700; }
  .tally li { display: grid; grid-template-columns: 1fr 48px 48px; align-items: center; }
  .tally .what { display: flex; align-items: center; gap: 8px; }
  .tally b { text-align: right; }
  .tally .opp { color: var(--muted); }
  .tally .head b { color: var(--muted); font-size: 11px; font-weight: 800; letter-spacing: .08em; text-transform: uppercase; }
  .report h3 { font-size: 12px; letter-spacing: .1em; text-transform: uppercase; color: var(--muted); font-weight: 800; }
  .moments { display: grid; gap: 6px; }
  .moments button { display: flex; align-items: center; gap: 10px; background: var(--surface-2); border: 1px solid transparent; color: var(--text); padding: 9px 12px; border-radius: 10px; font-weight: 800; text-align: left; }
  .moments button small { margin-left: auto; color: var(--muted); font-weight: 700; }
  .moments button.active, .moments button:hover { border-color: var(--accent); }
  .clean { color: var(--accent); font-weight: 700; font-size: 14px; }
  .moves { padding: 12px; display: grid; grid-template-columns: 34px 1fr 1fr; gap: 2px 6px; max-height: 300px; overflow-y: auto; align-items: center; }
  .moves .n { color: var(--faint); font-size: 12px; font-weight: 800; text-align: right; padding-right: 4px; }
  .moves button { display: flex; align-items: center; gap: 8px; background: transparent; border: 0; color: var(--text); font-weight: 750; font-size: 14px; padding: 6px 8px; border-radius: 8px; text-align: left; }
  .moves button:hover { background: var(--surface-2); }
  .moves button.active { background: var(--surface-3); outline: 1px solid var(--accent); }

  @media (max-width: 960px) {
    .review { grid-template-columns: 1fr; }
    .boardwrap { width: 100%; }
  }
  @media (max-width: 600px) {
    .page { padding: 20px 16px 100px; }
  }
  .maia-hint { margin: 0; color: var(--muted); font-size: 13px; line-height: 1.5; }
  .saved { display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; color: var(--muted); font-size: 14px; }
  .saved span { display: inline-flex; align-items: center; gap: 8px; }
  .saved strong { color: var(--text); }
</style>
