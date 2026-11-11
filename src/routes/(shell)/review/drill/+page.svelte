<script lang="ts">
  // Your own mistakes, replayed: each costly moment from the reviewed games, set up one move before, so the player
  // finds the better move in the very position they got wrong. Any move the engine rates as good as the best one
  // counts, because a real game's position often has more than one. Free plays the first few of a set; the rest are Premium.
  import { onDestroy, onMount } from 'svelte';
  import { Chess } from 'chess.js';
  import { page } from '$app/state';
  import PuzzleBoard from '$lib/components/tactics/PuzzleBoard.svelte';
  import ShellIcon from '$lib/components/redesign/ShellIcon.svelte';
  import { createStockfishClient, type StockfishClient } from '$lib/engine/stockfishClient';
  import { scoreToCp, winPercent } from '$lib/review/grade';
  import { SKILL_MOMENTS, THEMES, isDrillable, momentsForSkill, swingSentence, type Moment, type ThemeId } from '$lib/review/coach';
  import { SKILL_LABELS, type SkillId } from '$lib/review/skills';
  import { loadReportRecords } from '$lib/review/coachStore';
  import { track } from '$lib/analytics';
  import { countStep } from '$lib/funnelCount';
  import { isPremium } from '$lib/stores/tier';
  import { FREE_TRAINER_POSITIONS } from '$lib/limits';
  import { lineWords, openingReport } from '$lib/review/openings';
  import { DAILY_SIZE, finishDay, liveStreak, loadDaily, pickDaily, saveDaily } from '$lib/review/daily';
  import type { TacticsPuzzle } from '$lib/tactics/pick';

  /** How close to the best move a different move has to be, in winning-chance points, to count. */
  const SLACK = 6;
  /** Beat the clock (?timed=1): seconds to find a move. For a player who runs short on time: sound moves, quickly. */
  const TIMED_SECONDS = 15;
  let timed = $state(false);
  /** Today's plan (?plan=1): a fixed set from the player's own games, finished once a day. */
  let plan = $state(false);
  let streak = $state(0);
  const results: Record<string, boolean> = {};
  let left = $state(TIMED_SECONDS);
  let ticker: ReturnType<typeof setInterval> | null = null;
  function startClock() {
    stopClock();
    if (!timed) return;
    left = TIMED_SECONDS;
    ticker = setInterval(() => {
      left = Math.max(0, left - 0.1);
      if (left > 0) return;
      stopClock();
      // Out of time counts as a miss, and the answer is shown.
      if (stage === 'playing' || stage === 'checking') { misses++; note = 'Out of time.'; showAnswer(); }
    }, 100);
  }
  function stopClock() { if (ticker) { clearInterval(ticker); ticker = null; } }
  const MAX = 10;

  type Drill = Moment & { game: string; times?: number };
  /** The opening trainer (?opening=Name, or all): the opening mistakes in the player's own lines. */
  let opening = $state<string | null>(null);
  let all = $state<Drill[]>([]);
  const drills = $derived($isPremium ? all : all.slice(0, FREE_TRAINER_POSITIONS.drill));
  /** Positions Premium would add. */
  const locked = $derived(all.length - drills.length);
  let theme = $state<ThemeId | null>(null);
  let skill = $state<SkillId | null>(null);
  let ready = $state(false);
  let index = $state(0);
  let solved = $state(0);
  let misses = $state(0);
  let hint = $state<0 | 1 | 2>(0);
  let stage = $state<'playing' | 'checking' | 'solved' | 'shown'>('playing');
  let played = $state('');
  let note = $state('');

  const drill = $derived(drills[index]);
  const drillId = (d: Drill) => `${d.game}:${d.ply}`;
  const last = $derived(index === drills.length - 1);
  const puzzle = $derived<TacticsPuzzle | null>(drill ? { id: `${drill.game}:${drill.ply}`, fen: drill.prevFen!, moves: [drill.prevUci!, drill.bestUci!], rating: 0, note: '' } : null);
  const toMove = $derived(drill ? (drill.fen.split(' ')[1] === 'w' ? 'White' : 'Black') : '');
  const moveNo = (m: Moment) => `${Math.ceil(m.ply / 2)}${m.ply % 2 ? '.' : '...'}`;
  const allowed = (m: Moment) => m.theme === 'hung-piece' || m.theme === 'allowed-mate' || m.theme.startsWith('walked-into');

  let engine: StockfishClient | null = null;
  async function acceptMove(uci: string, fen: string): Promise<boolean> {
    stage = 'checking';
    try {
      engine ??= createStockfishClient({ nnue: true });
      await engine.init();
      const [line] = await engine.analyze(afterMove(fen, uci), { movetimeMs: 400, multipv: 1 });
      const cp = scoreToCp(line?.cp ?? null, line?.mate ?? null);
      const mine = fen.split(' ')[1] === 'w' ? cp : -cp;
      const ok = winPercent(mine) >= drill.wb - SLACK;
      if (!ok && stage === 'checking') stage = 'playing';
      return ok;
    } catch {
      if (stage === 'checking') stage = 'playing';
      return false;
    }
  }
  function afterMove(fen: string, uci: string): string {
    const game = new Chess(fen);
    game.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
    return game.fen();
  }

  onMount(() => {
    const wanted = page.url.searchParams.get('theme');
    theme = wanted && wanted in THEMES ? (wanted as ThemeId) : null;
    timed = page.url.searchParams.get('timed') === '1';
    const wantedSkill = page.url.searchParams.get('skill');
    skill = wantedSkill && SKILL_MOMENTS[wantedSkill as SkillId] ? (wantedSkill as SkillId) : null;
    const records = [...loadReportRecords()];
    const found: Drill[] = skill ? momentsForSkill(skill, records) : [];
    if (!skill) for (const [game, r] of records) for (const m of r.m) if (!theme || m.theme === theme) found.push({ ...m, game });
    const swing = (a: Drill, b: Drill) => (b.wb - b.wa) - (a.wb - a.wa);
    plan = page.url.searchParams.get('plan') === '1';
    opening = page.url.searchParams.get('opening');
    if (opening) {
      const rows = openingReport(records);
      const pick = opening === 'all' ? rows : rows.filter((r) => r.name === opening);
      all = pick.flatMap((r) => r.drills).sort((a, b) => b.times - a.times || swing(a, b)).slice(0, MAX);
    } else if (plan) {
      // Positions from the skills being worked on first, then the rest, each most costly first; then the day's share of them.
      const focus = (page.url.searchParams.get('skills') ?? '').split(',').filter((id) => SKILL_MOMENTS[id as SkillId]) as SkillId[];
      const first = new Set(focus.flatMap((id) => momentsForSkill(id, records).map((m) => `${m.game}:${m.ply}`)));
      const every: Drill[] = [];
      for (const [game, r] of records) for (const m of r.m) every.push({ ...m, game });
      const pool = every.filter(isDrillable).map((d) => ({ ...d, id: drillId(d) })).sort((a, b) => Number(first.has(b.id)) - Number(first.has(a.id)) || swing(a, b));
      all = pickDaily(pool, loadDaily(), DAILY_SIZE);
      streak = liveStreak(loadDaily());
    } else {
      all = found.filter(isDrillable).sort(swing).slice(0, MAX);
    }
    ready = true;
    track('coach_drill_opened', { theme: skill ?? theme ?? 'all', count: all.length });
    if (all.length) countStep('trainer_opened');
    startClock();
  });
  onDestroy(() => { stopClock(); engine?.destroy(); });

  function onsolved() { if (stage !== 'shown') { stopClock(); stage = 'solved'; solved++; results[drillId(drill)] = misses === 0; } }
  function onwrong() {
    if (stage === 'shown') return; // the answer is already on screen
    misses++;
    stage = 'playing';
    note = misses >= 2 ? 'Not that one either. Look for what your opponent left loose, or what they threaten.' : 'Not quite. That still loses too much. Try again.';
  }
  function showAnswer() { stopClock(); hint = 2; stage = 'shown'; results[drillId(drill)] = false; }
  function next() {
    if (last) {
      index = drills.length; countStep('trainer_finished');
      if (plan) { const next = finishDay(loadDaily(), results); saveDaily(next); streak = next.streak; countStep('daily_plan_finished'); }
      return;
    }
    index++; misses = 0; hint = 0; stage = 'playing'; played = ''; note = '';
    startClock();
  }
</script>

<svelte:head><title>Replay your mistakes | ConvertChess</title><meta name="robots" content="noindex" /></svelte:head>

<div class="page">
  <a class="back" href={opening ? '/review/openings' : '/review'}><ShellIcon name="back" size={16} /> {opening ? 'Your openings' : 'Your review'}</a>

  {#if !ready}
    <p class="note">Loading your positions…</p>
  {:else if !drills.length}
    <section class="ui-card empty">
      <h1 class="ui-h1">Nothing to replay yet</h1>
      <p>Review your games first. Every costly move becomes a position you can replay here.</p>
      <a class="ui-btn" href="/review">Review my games →</a>
    </section>
  {:else if index >= drills.length}
    <section class="ui-card empty">
      <span class="ui-eyebrow ui-accent-text">Done</span>
      <h1 class="ui-h1">{plan ? `Today's plan done: ${solved} of ${drills.length}` : `You found ${solved} of ${drills.length}`}</h1>
      {#if plan}<p class="streak"><b>{streak}</b> {streak === 1 ? 'day' : 'days'} in a row. Come back tomorrow for the next set. The ones you missed come back too.</p>{/if}
      {#if locked}
        <p>You have {locked} more {locked === 1 ? 'position' : 'positions'} from your own games where a move cost you. Premium replays every one, tracks every skill week to week, and unlocks every course.</p>
        <div class="row"><a class="ui-btn" href="/pricing?from=trainer" onclick={() => { countStep('trainer_locked_clicked'); track('coach_trainer_locked', { trainer: 'drill', locked }); }}>Replay the other {locked} · 7 days free →</a><a class="again" href="/review">Back to your review</a></div>
      {:else}
      <p>These were real positions from your own games. The ones you missed will be here next time, so come back after a few more games.</p>
      <div class="row"><a class="ui-btn" href={opening ? '/review/openings' : '/review'}>{opening ? 'Back to your openings' : 'Back to your review'} →</a>{#if !plan && !opening}<a class="again" href="/review/drill{skill ? `?skill=${skill}` : theme ? `?theme=${theme}` : ''}{timed ? `${skill || theme ? '&' : '?'}timed=1` : ''}" data-sveltekit-reload>Go again</a>{/if}</div>
      {/if}
    </section>
  {:else if puzzle}
    <div class="stage">
      <div class="board-col">
        <PuzzleBoard {puzzle} {hint} {onsolved} {onwrong} accept={acceptMove} onplayed={(san) => (played = san)} />
      </div>
      <aside class="panel ui-card">
        <div class="count">
          <span class="ui-eyebrow">{opening ? (opening === 'all' ? 'Your openings' : opening) : plan ? "Today's plan" : timed ? 'Beat the clock' : skill ? SKILL_LABELS[skill] : theme ? THEMES[theme].label : 'Your mistakes'} · {index + 1} of {drills.length}{locked ? ` · ${locked} more with Premium` : ''}</span>
          <span class="ui-bar"><i style="width:{(index / drills.length) * 100}%"></i></span>
        </div>
        {#if stage === 'solved' || stage === 'shown'}
          <div class="say" aria-live="polite">
            <strong class:ok={stage === 'solved'}>{stage === 'solved' ? (played === drill.bestSan ? `Yes: ${played}` : `${played} works too`) : `${note === 'Out of time.' ? 'Out of time. ' : ''}The move was ${drill.bestSan}`}</strong>
            <p>In your game you played <b>{drill.san}</b>. {allowed(drill) && drill.note ? `Your opponent's best answer: ${drill.note}` : drill.note ? `Better: ${drill.note}` : ''}</p>
            <p class="faint">{swingSentence(drill)}</p>
          </div>
          <button class="ui-btn" onclick={next}>{last ? 'Finish' : 'Next position'} →</button>
        {:else}
          <div class="say" aria-live="polite">
            <strong>{toMove} to move · move {moveNo(drill)}</strong>
            {#if timed}<span class="clock" class:low={left <= 5}><i style:width="{(left / TIMED_SECONDS) * 100}%"></i><b>{Math.ceil(left)}s</b></span>{/if}
            {#if drill.line?.length}<p class="line">{lineWords(drill.line)}</p>{/if}
            {#if (drill.times ?? 1) > 1}<p class="again-note">You played {drill.san} here in {drill.times} games.</p>{/if}
            <p>{note || (timed ? `Your own game. Find a sound move in ${TIMED_SECONDS} seconds: you played ${drill.san} here, and it cost you.` : `Your own game. Here you played ${drill.san}, and it cost you. Find a better move.`)}</p>
            {#if stage === 'checking'}<p class="faint">Checking your move…</p>{/if}
          </div>
          <div class="hints">
            <button class="hint" onclick={() => (hint = 1)} disabled={hint > 0}>Show a hint</button>
            <button class="hint" onclick={showAnswer}>Show the answer</button>
          </div>
        {/if}
      </aside>
    </div>
  {/if}
</div>

<style>
  .page { display: grid; gap: 18px; }
  .back { justify-self: start; display: inline-flex; align-items: center; gap: 7px; color: var(--muted); font-size: 12px; font-weight: 850; }
  .note { color: var(--muted); }
  .line { font-size: 13px !important; color: var(--muted) !important; font-variant-numeric: tabular-nums; }
  .again-note { color: var(--danger) !important; font-size: 13.5px !important; font-weight: 800; }
  .streak b { color: var(--accent); font-size: 18px; }
  .empty { display: grid; gap: 12px; max-width: 560px; padding: 28px; }
  .empty p { margin: 0; color: var(--muted); font-size: 15px; line-height: 1.55; }
  .empty .ui-btn { justify-self: start; }
  .row { display: flex; flex-wrap: wrap; gap: 18px; align-items: center; }
  .again { color: var(--muted); font-size: 13px; font-weight: 800; }
  .stage { display: grid; grid-template-columns: minmax(0, 1fr) 320px; gap: 24px; align-items: start; }
  .board-col { display: grid; place-items: center; }
  .board-col :global(.board-wrap), .board-col > :global(*) { width: min(100%, var(--board-d, 560px)); }
  .panel { display: grid; gap: 16px; padding: 22px; }
  .count { display: grid; gap: 8px; }
  .say { display: grid; gap: 8px; padding: 14px 15px; border: 1px solid #2b4234; border-radius: 13px; background: #22382a; }
  .say strong { font-size: 17px; font-weight: 900; }
  .say strong.ok { color: var(--accent); }
  .say p { margin: 0; color: #e6e3dc; font-size: 15px; line-height: 1.5; }
  .say b { color: #fff; }
  .faint { color: var(--muted) !important; font-size: 13px !important; }
  .hints { display: flex; gap: 8px; flex-wrap: wrap; }
  .clock { position: relative; display: flex; align-items: center; height: 26px; border-radius: 8px; background: #1a2b20; overflow: hidden; }
  .clock i { position: absolute; left: 0; top: 0; bottom: 0; background: color-mix(in srgb, var(--accent) 55%, transparent); transition: width .1s linear; }
  .clock.low i { background: color-mix(in srgb, var(--danger) 65%, transparent); }
  .clock b { position: relative; margin-left: 10px; font-size: 13px; font-weight: 900; color: #fff; font-variant-numeric: tabular-nums; }
  .hint { padding: 10px 14px; border: 1px solid var(--line-strong); border-radius: var(--r-md); background: transparent; color: var(--text); font: inherit; font-size: 13px; font-weight: 800; cursor: pointer; }
  .hint:disabled { opacity: .5; cursor: default; }
  /* Phones: the panel on top and the board under it, like every lesson. */
  @media (max-width: 860px) {
    .stage { display: flex; flex-direction: column; gap: 12px; }
    .panel { order: 1; padding: 16px; }
    .board-col { order: 2; width: 100%; }
    /* The whole board fits between the panel and the tab bar. */
    .board-col :global(.board-wrap), .board-col > :global(*) { width: min(100%, max(260px, calc(100svh - 430px))); }
    .say strong { font-size: 15px; }
    .say p { font-size: 14px; }
  }
</style>
