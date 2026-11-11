<script lang="ts">
  // The player's games in numbers, for the Progress page: results, accuracy, game phases, move quality and where their
  // opponents are from, over their last 30 games or the last 3, 6 or 12 months. The game list covers the whole stretch;
  // the engine numbers come from the games their coach report graded.
  // Asks for a username when none has been given yet.
  import { onMount } from 'svelte';
  import InsightsPanel from './InsightsPanel.svelte';
  import GeographyPanel from './GeographyPanel.svelte';
  import { buildInsights } from '$lib/review/insights';
  import { buildGeography, opponentOf } from '$lib/review/geography';
  import { loadSummaries } from '$lib/review/cache';
  import { readReviewAccounts, saveReviewAccount } from '$lib/review/accounts';
  import { progressPersistenceEnabled } from '$lib/progressPersistence';
  import { track } from '$lib/analytics';
  import { MAX_RANGE_GAMES } from '$lib/review/range';
  import type { Platform, RawGame } from '$lib/review/types';

  const COUNT = 30;
  const SPANS = [
    { id: '30', label: 'Last 30 games' },
    { id: '3m', label: '3 months' },
    { id: '6m', label: '6 months' },
    { id: '1y', label: '1 year' },
  ] as const;
  type SpanId = (typeof SPANS)[number]['id'];
  let span = $state<SpanId>('30');
  let truncated = $state(false);
  let platform = $state<Platform>('lichess');
  let username = $state('');
  let asked = $state(false);
  /** Nothing is shown until the saved username has been read, so the form never flashes up for a known player. */
  let ready = $state(false);
  let busy = $state(false);
  let error = $state('');
  let games = $state.raw<RawGame[]>([]);
  let summaries = $state.raw(new Map());
  let countries = $state.raw<Map<string, string | null>>(new Map());
  let countriesBusy = $state(false);
  let countriesFailed = $state(false);

  const me = $derived(username.trim().toLowerCase());
  const SPAN_WORDS: Record<SpanId, string> = { '30': '', '3m': 'the last 3 months', '6m': 'the last 6 months', '1y': 'the last year' };
  const spanWords = $derived(span === '30' ? `last ${games.length} games` : `${games.length} games in ${SPAN_WORDS[span]}`);
  const site = $derived(platform === 'lichess' ? 'Lichess' : 'Chess.com');
  const insights = $derived(buildInsights(games, me, summaries));
  const geography = $derived(buildGeography(games, me, countries, summaries));
  const reportHref = $derived(`/review?site=${platform}&user=${encodeURIComponent(username.trim())}`);

  /** The speeds of the player's last coach report, so these numbers cover the same games. */
  function reportSpeeds(): string[] {
    for (const store of [() => sessionStorage, () => localStorage]) {
      try {
        const v = JSON.parse(store().getItem('cc-last-report') ?? 'null');
        if (v && v.platform === platform && v.user === me && Array.isArray(v.speeds)) return v.speeds;
      } catch { /* try the next */ }
    }
    return [];
  }

  // The last list shown, so coming back shows it at once and refreshes it quietly, instead of a loading card each time.
  const LIST_KEY = 'cc-insights-list';
  interface Kept { platform: Platform; user: string; span: SpanId; games: RawGame[]; truncated: boolean }
  function keepList() {
    const value = JSON.stringify({ platform, user: me, span, games: games.map(({ analysis, ...g }) => g), truncated } satisfies Kept);
    try { sessionStorage.setItem(LIST_KEY, value); } catch { /* not kept */ }
    if (progressPersistenceEnabled()) try { localStorage.setItem(LIST_KEY, value); } catch { /* not kept */ }
  }
  function keptList(): Kept | null {
    for (const store of [() => sessionStorage, () => localStorage]) {
      try {
        const v = JSON.parse(store().getItem(LIST_KEY) ?? 'null') as Kept | null;
        if (v && v.platform === platform && v.user === me && Array.isArray(v.games) && v.games.length) return v;
      } catch { /* try the next */ }
    }
    return null;
  }

  onMount(() => {
    try {
      const accounts = readReviewAccounts();
      const last = accounts.last ?? (accounts.chesscom && !accounts.lichess ? 'chesscom' : 'lichess');
      platform = last;
      username = accounts[last] ?? '';
    } catch { /* storage unavailable */ }
    const kept = username ? keptList() : null;
    if (kept) {
      span = kept.span; games = kept.games; truncated = kept.truncated; summaries = loadSummaries();
      void loadCountries(games);
    }
    if (username) void load();
    ready = true;
  });

  async function load() {
    const name = username.trim();
    if (!name || busy) return;
    asked = true; busy = true; error = '';
    try {
      const speeds = reportSpeeds();
      // A time range only needs the list: the engine numbers come from games already graded on this device.
      const which = span === '30' ? `count=${COUNT}` : `range=${span}&graded=0`;
      const res = await fetch(`/api/review/games?platform=${platform}&username=${encodeURIComponent(name)}&${which}${speeds.length ? `&speeds=${speeds.join(',')}` : ''}`);
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        error = body.error === 'user_not_found' ? `We couldn’t find “${name}” on ${site}.` : body.error === 'rate_limited' ? 'Too many lookups just now. Try again in a few minutes.' : `We couldn’t reach ${site}. Try again in a moment.`;
        // A refresh that fails behind a list already on screen leaves it there; only a wrong name clears it.
        if (body.error === 'user_not_found' || !games.length) games = [];
        return;
      }
      games = (body.games ?? []) as RawGame[];
      truncated = !!body.truncated;
      keepList();
      if (!games.length) error = `No recent games found on ${site}.`;
      summaries = loadSummaries();
      try { saveReviewAccount(platform, name); } catch { /* not remembered */ }
      track('progress_insights_loaded', { platform, games: games.length });
      void loadCountries(games);
    } catch {
      error = `We couldn’t reach ${site}. Try again in a moment.`;
    } finally {
      busy = false;
    }
  }

  async function loadCountries(list: RawGame[]) {
    if (!list.length) return;
    const names = [...new Set(list.map((g) => opponentOf(g, me)))];
    countriesBusy = true; countriesFailed = false;
    try {
      const next = new Map(countries);
      for (let i = 0; i < names.length; i += 60) {
        const res = await fetch(`/api/review/countries?platform=${platform}&names=${encodeURIComponent(names.slice(i, i + 60).join(','))}`);
        if (!res.ok) { countriesFailed = true; return; }
        const body = (await res.json()) as { countries?: Record<string, string | null> };
        for (const [n, code] of Object.entries(body.countries ?? {})) next.set(`${platform}:${n}`, code);
      }
      countries = next;
    } catch {
      countriesFailed = true;
    } finally {
      countriesBusy = false;
    }
  }

  function submit(e: Event) { e.preventDefault(); void load(); }
  function change() { games = []; asked = false; error = ''; }
  function pickSpan(id: SpanId) {
    if (id === span || busy) return;
    span = id;
    void load();
  }
</script>

{#if !ready}
  <section class="ask ui-card placeholder" aria-hidden="true"></section>
{:else if !games.length && busy}
  <section class="ask ui-card" aria-live="polite"><h2 class="ui-h2">Your games in numbers</h2><p>Loading {username.trim()}'s games from {site}…</p></section>
{:else if !games.length}
  <section class="ask ui-card" aria-labelledby="insights-h">
    <h2 class="ui-h2" id="insights-h">Your games in numbers</h2>
    <p>Enter your username to see your results, accuracy, game phases and where your opponents are from, across your last {COUNT} games.</p>
    <form onsubmit={submit}>
      <div class="sites" role="radiogroup" aria-label="Where you play">
        <button type="button" role="radio" aria-checked={platform === 'lichess'} class:on={platform === 'lichess'} onclick={() => (platform = 'lichess')}>Lichess</button>
        <button type="button" role="radio" aria-checked={platform === 'chesscom'} class:on={platform === 'chesscom'} onclick={() => (platform = 'chesscom')}>Chess.com</button>
      </div>
      <div class="row">
        <input type="text" bind:value={username} placeholder="Your {site} username" aria-label="Your username" autocomplete="off" autocapitalize="off" spellcheck="false" />
        <button class="ui-btn" type="submit" disabled={!username.trim() || busy}>{busy ? 'Loading…' : 'Show my stats'}</button>
      </div>
    </form>
    {#if error}<p class="err" role="alert">{error}</p>{:else if busy && asked}<p class="faint">Loading your games…</p>{/if}
  </section>
{:else}
  <div class="insights">
    <div class="head">
      <p><b>{username.trim()}</b> on {site} · {spanWords} · <button type="button" class="link" onclick={change}>Change</button></p>
      <div class="spans" role="radiogroup" aria-label="How far back">
        {#each SPANS as x (x.id)}
          <button type="button" role="radio" aria-checked={span === x.id} class:on={span === x.id} disabled={busy} onclick={() => pickSpan(x.id)}>{x.label}</button>
        {/each}
        {#if busy}<small class="faint">Loading…</small>{/if}
      </div>
      {#if truncated && span !== '30'}<p class="faint">That is more games than we can pull at once, so this covers your newest {MAX_RANGE_GAMES[platform]}.</p>{/if}
      {#if insights.analysed < games.length}
        <p class="faint">{#if insights.analysed}Accuracy, game phases and move quality cover the {insights.analysed} of these games your coach report has graded.{:else}Accuracy, game phases and move quality need graded games.{/if} <a href={reportHref}>{insights.analysed ? 'Grade more' : 'Get your coach report'} →</a></p>
      {/if}
    </div>
    <InsightsPanel {insights} />
    <GeographyPanel {geography} busy={countriesBusy} failed={countriesFailed} {platform} />
  </div>
{/if}

<style>
  .ask { display: grid; gap: 12px; padding: 24px; }
  .placeholder { min-height: 180px; }
  .ask p { margin: 0; color: var(--muted); font-size: 15px; line-height: 1.5; }
  form { display: grid; gap: 10px; }
  .sites { display: inline-flex; justify-self: start; gap: 4px; padding: 4px; border-radius: 12px; background: var(--surface-2); }
  .sites button { padding: 7px 14px; border: 0; border-radius: 9px; background: transparent; color: var(--muted); font: inherit; font-size: 13px; font-weight: 850; cursor: pointer; }
  .sites button.on { background: var(--accent); color: #12201a; }
  .row { display: flex; gap: 8px; flex-wrap: wrap; }
  .row input { flex: 1 1 220px; min-width: 0; padding: 12px 14px; border: 1px solid var(--line-strong); border-radius: var(--r-md); background: var(--surface-2); color: var(--text); font: inherit; font-size: 15px; }
  .err { color: var(--danger) !important; font-weight: 800; font-size: 14px !important; }
  .faint { color: var(--faint) !important; font-size: 13px !important; }
  .faint a { color: var(--accent); font-weight: 800; }
  .insights { display: grid; gap: 14px; }
  .head { display: grid; gap: 4px; }
  .head p { margin: 0; color: var(--muted); font-size: 14px; }
  .head b { color: var(--text); }
  .spans { display: inline-flex; flex-wrap: wrap; align-items: center; gap: 4px; justify-self: start; margin-top: 6px; padding: 4px; border-radius: 12px; background: var(--surface-2); }
  .spans button { padding: 7px 12px; border: 0; border-radius: 9px; background: transparent; color: var(--muted); font: inherit; font-size: 13px; font-weight: 850; cursor: pointer; }
  .spans button.on { background: var(--accent); color: #12201a; }
  .spans small { padding: 0 8px; }
  .link { padding: 0; border: 0; background: none; color: var(--accent); font: inherit; font-weight: 800; cursor: pointer; }
</style>
