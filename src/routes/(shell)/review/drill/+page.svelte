<script lang="ts">
  // Your own mistakes, replayed: each costly moment from the reviewed games, set up one move before, so the player
  // finds the better move in the very position they got wrong, then plays it out for a few moves against the engine
  // (one right move is not the same as knowing what to do next). Any move the engine rates as good as the best one
  // counts, because a real game's position often has more than one. Free plays the first few of a set; the rest are Premium.
  import { onDestroy, onMount } from 'svelte';
  import { Chess } from 'chess.js';
  import { page } from '$app/state';
  import PuzzleBoard from '$lib/components/tactics/PuzzleBoard.svelte';
  import ShellIcon from '$lib/components/redesign/ShellIcon.svelte';
  import { createStockfishClient, type StockfishClient } from '$lib/engine/stockfishClient';
  import { scoreToCp, winPercent } from '$lib/review/grade';
  import { SKILL_MOMENTS, THEMES, THEME_CLUE, chanceWords, isDrillable, momentsForSkill, moveNote, refutationNote, swingSentence, type GameRecord, type Moment, type ThemeId } from '$lib/review/coach';
  import { SKILL_LABELS, type SkillId } from '$lib/review/skills';
  import { loadReportRecords } from '$lib/review/coachStore';
  import { track } from '$lib/analytics';
  import { countStep } from '$lib/funnelCount';
  import { trainerPositionStep } from '$lib/funnelSteps';
  import { isPremium } from '$lib/stores/tier';
  import { FREE_GAME_POSITIONS_PER_DAY } from '$lib/limits';
  import { canPlayPosition, positionsLeft, spendPosition } from '$lib/review/positionAllowance';
  import { openingReport } from '$lib/review/openings';
  import { DAILY_SIZE, backIn, finishDay, loadDaily, nextBox, pickDaily, saveDaily } from '$lib/review/daily';
  import type { TacticsPuzzle } from '$lib/tactics/pick';

  /**
   * A different move from the best counts when it is close enough: within SLACK winning-chance points of it, or, for a
   * real game's practice, still in the same broad state ("still winning", "still about equal") and within BROAD points.
   * A sound, natural move is not a mistake just because the engine found a slightly better one.
   */
  const SLACK = 6;
  const BROAD = 15;
  /** Beat the clock (?timed=1): seconds to find a move. For a player who runs short on time: sound moves, quickly. */
  const TIMED_SECONDS = 15;
  let timed = $state(false);
  /** This week's practice (?plan=1): a set from the player's own games, the weekly plan on the report. */
  let plan = $state(false);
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
  /** Played out (all but Beat the clock, which is about one sound move fast): the player's moves before it counts. */
  const playOut = $derived(!timed);
  const movesFor = (d: Moment) => d.phase === 'endgame' ? 6 : d.theme === 'allowed-mate' || d.theme === 'missed-mate' ? 5 : d.phase === 'opening' ? 2 : 3;
  /** The winning chance the player's next move has to keep, near enough: the game's before the first, then the engine's. */
  let target = $state(0);
  /** The moves played out so far, from the player's first, both sides. */
  let moves = $state<string[]>([]);
  /** A hint or the answer was shown (then it is not found first try); `gaveAway`: the answer itself. */
  let helped = $state(false);
  let gaveAway = $state(false);

  type Drill = Moment & { game: string; times?: number };
  /** The opening trainer (?opening=Name, or all): the opening mistakes in the player's own lines. */
  let opening = $state<string | null>(null);
  let all = $state<Drill[]>([]);
  const drills = $derived(all);
  /** A free account's positions from its games left today, and whether the one on screen is past them. */
  let freeLeft = $state(FREE_GAME_POSITIONS_PER_DAY);
  let outOfPositions = $state(false);
  /** Whether the position on screen can be played today (Premium: always). Opening it costs nothing. */
  function gate() {
    const d = drills[index];
    spent = false;
    if (!d || $isPremium) return;
    if (!canPlayPosition(drillId(d))) outOfPositions = true;
    freeLeft = positionsLeft();
  }
  /** The first move tried in a position uses one of today's free positions; nothing before that. */
  let spent = false;
  function spend() {
    if (spent || $isPremium || !drills[index]) return;
    spent = true;
    spendPosition(drillId(drills[index]));
    freeLeft = positionsLeft();
  }
  // Premium can arrive after the page has opened (the account loads late): nothing is held back then.
  $effect(() => { if ($isPremium) outOfPositions = false; });
  let theme = $state<ThemeId | null>(null);
  let skill = $state<SkillId | null>(null);
  let ready = $state(false);
  let index = $state(0);
  let solved = $state(0);
  let misses = $state(0);
  let hint = $state<0 | 1 | 2>(0);
  /** The first hint: what kind of thing to look for, in words. */
  let clue = $state(false);
  /** The last wrong move, the reply that beats it, and what that reply does. */
  let refuted = $state<{ san: string; reply: string; note: string | null } | null>(null);
  let records = new Map<string, GameRecord>();
  /** When the position on screen comes back, once it is answered (today's plan only). */
  let comesBack = $state('');
  let stage = $state<'playing' | 'checking' | 'thinking' | 'solved' | 'shown'>('playing');
  let played = $state('');
  let note = $state('');

  const drill = $derived(drills[index]);
  const drillId = (d: Drill) => `${d.game}:${d.ply}`;
  const last = $derived(index === drills.length - 1);
  const puzzle = $derived<TacticsPuzzle | null>(drill ? { id: `${drill.game}:${drill.ply}`, fen: drill.prevFen!, moves: [drill.prevUci!, drill.bestUci!], rating: 0, note: '' } : null);
  const toMove = $derived(drill ? (drill.fen.split(' ')[1] === 'w' ? 'White' : 'Black') : '');
  /** Which game the position is from: the opponent, the day and the result, when the record has them. */
  const from = $derived.by(() => {
    const r = drill ? records.get(drill.game) : undefined;
    if (!r) return '';
    const day = r.at ? new Date(r.at).toLocaleDateString(undefined, { day: 'numeric', month: 'short' }) : '';
    const result = r.result === 'win' ? 'you won' : r.result === 'loss' ? 'you lost' : 'a draw';
    return [r.vs ? `vs ${r.vs}` : 'Your game', day, result].filter(Boolean).join(' · ');
  });
  const moveNo = (m: Moment) => `${Math.ceil(m.ply / 2)}${m.ply % 2 ? '.' : '...'}`;
  const allowed = (m: Moment) => m.theme === 'hung-piece' || m.theme === 'allowed-mate' || m.theme.startsWith('walked-into');

  let engine: StockfishClient | null = null;
  let replyNote: string | null = null;
  async function acceptMove(uci: string, fen: string): Promise<{ ok: boolean; reply?: string | null }> {
    spend();
    stage = 'checking';
    try {
      engine ??= createStockfishClient({ nnue: true });
      await engine.init();
      const after = afterMove(fen, uci);
      const [line] = await engine.analyze(after, { movetimeMs: 400, multipv: 1 });
      const cp = scoreToCp(line?.cp ?? null, line?.mate ?? null);
      const mine = fen.split(' ')[1] === 'w' ? cp : -cp;
      const now = winPercent(mine);
      const ok = now >= target - SLACK || (now >= target - BROAD && chanceWords(now) === chanceWords(target));
      if (!ok && stage === 'checking') stage = 'playing';
      // A move that is not good enough is shown with the answer that beats it.
      const reply = ok ? null : line?.pv?.[0] ?? null;
      replyNote = reply ? refutationNote(after, reply) : null;
      return { ok, reply };
    } catch {
      if (stage === 'checking') stage = 'playing';
      return { ok: false };
    }
  }
  /** The opponent's reply to the player's move and the best answer to it, until the position has been played out. */
  async function extendLine(fen: string): Promise<{ reply: string; best: string | null } | null> {
    const at = index;
    const side = drill.fen.split(' ')[1];
    stage = 'thinking';
    engine ??= createStockfishClient({ nnue: true });
    await engine.init();
    const [l] = await engine.analyze(fen, { movetimeMs: 500, multipv: 1 });
    if (at !== index || !l) return null;
    const cp = scoreToCp(l.cp ?? null, l.mate ?? null);
    const chance = winPercent(side === 'w' ? cp : -cp);
    target = Math.round(chance);
    const n = Math.ceil(moves.length / 2);
    const mating = l.mate != null && l.mate !== 0 && (l.mate > 0) === (side === 'w');
    // A short mate is played to the end; a tactic that has clearly worked stops once it is two moves in.
    if (n >= movesFor(drill) && !(mating && Math.abs(l.mate!) <= 3)) return null;
    if (n >= 2 && chance >= 97 && !mating && drill.phase !== 'endgame') return null;
    const pv = l.pv?.length ? l.pv : [l.uci];
    return { reply: pv[0], best: pv[1] ?? null };
  }
  function afterMove(fen: string, uci: string): string {
    const game = new Chess(fen);
    game.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
    return game.fen();
  }

  // Phones: the site's header and tabs make way for the board while a position is on screen (AppShell).
  $effect(() => { document.body.classList.toggle('trainer-focus', ready && !!puzzle && index < drills.length && !outOfPositions); });

  onMount(() => {
    const wanted = page.url.searchParams.get('theme');
    theme = wanted && wanted in THEMES ? (wanted as ThemeId) : null;
    timed = page.url.searchParams.get('timed') === '1';
    const wantedSkill = page.url.searchParams.get('skill');
    skill = wantedSkill && SKILL_MOMENTS[wantedSkill as SkillId] ? (wantedSkill as SkillId) : null;
    records = loadReportRecords();
    const list = [...records];
    const found: Drill[] = skill ? momentsForSkill(skill, list) : [];
    if (!skill) for (const [game, r] of list) for (const m of r.m) if (!theme || m.theme === theme) found.push({ ...m, game });
    const swing = (a: Drill, b: Drill) => (b.wb - b.wa) - (a.wb - a.wa);
    plan = page.url.searchParams.get('plan') === '1';
    opening = page.url.searchParams.get('opening');
    if (opening) {
      const rows = openingReport(list);
      const pick = opening === 'all' ? rows : rows.filter((r) => r.name === opening);
      all = pick.flatMap((r) => r.drills).sort((a, b) => b.times - a.times || swing(a, b)).slice(0, MAX);
    } else if (plan) {
      // Positions from the skills being worked on first, then the rest, each most costly first; then the day's share of them.
      const focus = (page.url.searchParams.get('skills') ?? '').split(',').filter((id) => SKILL_MOMENTS[id as SkillId]) as SkillId[];
      const first = new Set(focus.flatMap((id) => momentsForSkill(id, list).map((m) => `${m.game}:${m.ply}`)));
      const every: Drill[] = [];
      for (const [game, r] of list) for (const m of r.m) every.push({ ...m, game });
      const pool = every.filter(isDrillable).map((d) => ({ ...d, id: drillId(d) })).sort((a, b) => Number(first.has(b.id)) - Number(first.has(a.id)) || swing(a, b));
      all = pickDaily(pool, loadDaily(), DAILY_SIZE);
    } else {
      all = found.filter(isDrillable).sort(swing).slice(0, MAX);
    }
    target = all[0]?.wb ?? 0;
    ready = true;
    track('coach_drill_opened', { theme: skill ?? theme ?? 'all', count: all.length });
    if (all.length) { countStep('trainer_opened'); countStep(trainerPositionStep(1)); gate(); }
    startClock();
  });
  onDestroy(() => { stopClock(); engine?.destroy(); fitObserver?.disconnect(); if (typeof document !== 'undefined') document.body.classList.remove('trainer-focus'); });

  // Phones: the board takes the room left between the panel and the tab bar, which changes as the panel's text does.
  let fit = $state<number | null>(null);
  let fitObserver: ResizeObserver | null = null;
  function measureFit() {
    const panel = document.querySelector('aside.panel');
    if (!panel || innerWidth > 860) { fit = null; return; }
    const tabs = document.querySelector('.tabs')?.getBoundingClientRect().height ?? 0;
    fit = Math.max(240, Math.floor(innerHeight - tabs - (panel.getBoundingClientRect().bottom + scrollY) - 20));
  }
  function watchPanel(node: HTMLElement) {
    fitObserver = new ResizeObserver(measureFit);
    fitObserver.observe(node);
    return { destroy: () => fitObserver?.disconnect() };
  }

  /** Found with no wrong move and no hint: only that moves a position further out on the schedule. */
  function answered(first: boolean) {
    results[drillId(drill)] = first;
    if (plan) comesBack = backIn(nextBox(loadDaily().boxes[drillId(drill)], first));
  }
  function onsolved() {
    if (stage === 'shown') return;
    stopClock(); stage = 'solved';
    countStep(helped ? 'trainer_position_helped' : 'trainer_position_solved');
    if (!gaveAway) solved++;
    answered(misses === 0 && !helped);
  }
  function onplayed(san: string) {
    spend();
    played = san; moves = [...moves, san]; stepMisses = 0;
    if (stage === 'checking') stage = 'playing';
    if (playOut) { hint = 0; clue = false; refuted = null; note = ''; }
  }
  /** Wrong tries at the move on the board now: the hints come in by themselves (a nudge, then the piece to move). */
  let stepMisses = 0;
  function onwrong(r?: { san: string; reply: string }) {
    if (stage === 'shown') return; // the answer is already on screen
    misses++;
    stepMisses++;
    // First a nudge in words (on the first move of a position) or the piece to move (later in the line); then the piece.
    if (stepMisses === 1 && !moves.length) clue = true;
    else if (hint < 1) hint = 1;
    spend();
    countStep('trainer_wrong_move');
    stage = 'playing';
    refuted = r ? { ...r, note: replyNote } : null;
    note = r ? '' : misses >= 2 ? 'Not that one either. Look for what your opponent left loose, or what they threaten.' : 'Not quite. That still loses too much. Try again.';
  }
  function showAnswer() {
    helped = true; gaveAway = true; hint = 2; refuted = null;
    // Played out, the answer is drawn and the player plays it and carries on; on the clock it ends the position.
    if (playOut) return;
    stopClock(); stage = 'shown'; answered(false); countStep('trainer_position_helped');
  }
  function nextHint() { helped = true; if (!clue && !moves.length) clue = true; else hint = 1; }
  function next() {
    if (last) {
      index = drills.length; countStep('trainer_finished');
      if (plan) { const next = finishDay(loadDaily(), results); saveDaily(next); countStep('daily_plan_finished'); }
      return;
    }
    index++; misses = 0; hint = 0; clue = false; refuted = null; comesBack = ''; stage = 'playing'; played = ''; note = '';
    moves = []; helped = false; gaveAway = false; stepMisses = 0; target = drills[index].wb;
    countStep(trainerPositionStep(index + 1));
    gate();
    startClock();
  }

  /** Moves as a game score from the given half-move: "31. Rd7 Kf8 32. Rxb7". */
  function numbered(ply: number, sans: string[]): string {
    return sans.map((san, i) => {
      const p = ply + i, no = Math.ceil(p / 2);
      return p % 2 ? `${no}. ${san}` : i === 0 ? `${no}... ${san}` : san;
    }).join(' ');
  }
  /** What the played-out line did, for the panel once it is over. */
  const wrapUp = $derived.by(() => {
    if (!drill || !moves.length) return null;
    const now = chanceWords(target);
    const headline = gaveAway ? 'Played through, with the answer shown'
      : now === 'winning' ? (drill.wb >= 85 ? 'This time you kept the win' : 'This time you made it winning')
      : now === 'better' ? 'This time you kept the edge'
      : now === 'about equal' ? 'This time you held the balance'
      : 'This time you kept it fighting';
    const before = chanceWords(drill.wb), after = chanceWords(drill.wa);
    const cost = before === after ? 'which cost you a lot of ground' : `which took you from ${before} to ${after}`;
    const game = allowed(drill) && drill.note
      ? `In the game you played ${drill.san}, ${cost}. ${drill.note}`
      : `In the game you played ${drill.san}${drill.replySan ? ` and ${drill.replySan} punished it` : ''}, ${cost}.`;
    // The first of the player's moves the detectors can name: what it actually did.
    let named: string | null = null;
    try {
      const g = new Chess(drill.fen);
      moves.forEach((san, i) => {
        const fen = g.fen();
        const m = g.move(san);
        if (i % 2 === 0 && !named) named = moveNote(fen, m.from + m.to + (m.promotion ?? ''));
      });
    } catch { /* the line stands without a note */ }
    const mine = Math.ceil(moves.length / 2);
    const time = named ? `This time: ${named}`
      : `This time ${moves[0]} ${drill.phase === 'endgame' ? 'kept the ending under control' : 'kept you out of trouble'}, and you were still ${now} ${mine > 1 ? `${mine} moves later` : 'after it'}, against the engine's best defence.`;
    return { headline, line: numbered(drill.ply, moves), game, time };
  });
</script>

<svelte:window onresize={measureFit} />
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
      <h1 class="ui-h1">{plan ? `This week's practice done: ${solved} of ${drills.length}` : `You found ${solved} of ${drills.length}`}</h1>
      {#if plan}<p>Come back next week: your new games go into the next set. The ones you missed come back sooner, and the ones you found come back further and further apart, until they stick.</p>{/if}
      <p>These were real positions from your own games. The ones you missed will be here next time, so come back after a few more games.</p>
      <div class="row"><a class="ui-btn" href={opening ? '/review/openings' : '/review'}>{opening ? 'Back to your openings' : 'Back to your review'} →</a>{#if !plan && !opening}<a class="again" href="/review/drill{skill ? `?skill=${skill}` : theme ? `?theme=${theme}` : ''}{timed ? `${skill || theme ? '&' : '?'}timed=1` : ''}" data-sveltekit-reload>Go again</a>{/if}</div>
    </section>
  {:else if outOfPositions}
    <!-- A free account past today's positions: where it got to, and the two ways on. -->
    <section class="ui-card empty">
      <span class="ui-eyebrow ui-accent-text">That's today's {FREE_GAME_POSITIONS_PER_DAY}</span>
      <h1 class="ui-h1">You've played today's free positions</h1>
      <p>A free account plays {FREE_GAME_POSITIONS_PER_DAY} positions from your games a day, across your weekly plan and the replays. {drills.length - index} more {drills.length - index === 1 ? 'is' : 'are'} waiting in this set: they'll be here tomorrow, or go unlimited with Premium.</p>
      <div class="row"><a class="ui-btn" href="/pricing?from=trainer" onclick={() => { countStep('trainer_locked_clicked'); track('coach_trainer_locked', { trainer: 'drill', left: drills.length - index }); }}>Play them all · 7 days free →</a><a class="again" href="/review">Back to your review</a></div>
    </section>
  {:else if puzzle}
    <div class="stage">
      <div class="board-col" style:--fit={fit ? `${fit}px` : null}>
        <PuzzleBoard {puzzle} {hint} {onsolved} {onwrong} {onplayed} accept={acceptMove} animateSetup
          extend={playOut ? extendLine : undefined} onreply={(san) => { moves = [...moves, san]; if (stage === 'thinking') stage = 'playing'; }} />
      </div>
      <aside class="panel ui-card" use:watchPanel>
        <div class="count">
          <span class="ui-eyebrow">{opening ? (opening === 'all' ? 'Your openings' : opening) : plan ? "This week's practice" : timed ? 'Beat the clock' : skill ? SKILL_LABELS[skill] : theme ? THEMES[theme].label : 'Your mistakes'} · {index + 1} of {drills.length}{$isPremium ? '' : ` · ${freeLeft} free left today`}</span>
          <span class="ui-bar"><i style="width:{(index / drills.length) * 100}%"></i></span>
        </div>
        {#if playOut && stage === 'solved' && wrapUp}
          <div class="say" aria-live="polite">
            <strong class:ok={!gaveAway}>{wrapUp.headline}</strong>
            <p class="line">{wrapUp.line}</p>
            <p>{wrapUp.time}</p>
            <p class="faint">{wrapUp.game}</p>
            {#if comesBack}<p class="back-in">{results[drillId(drill)] ? `Comes back ${comesBack}, to check it stuck.` : `Comes back ${comesBack}.`}</p>{/if}
          </div>
          <button class="ui-btn" onclick={next}>{last ? 'Finish' : 'Next position'} →</button>
        {:else if stage === 'solved' || stage === 'shown'}
          <div class="say" aria-live="polite">
            <strong class:ok={stage === 'solved'}>{stage === 'solved' ? (played === drill.bestSan ? `Yes: ${played}` : `${played} works too`) : `${note === 'Out of time.' ? 'Out of time. ' : ''}The move was ${drill.bestSan}`}</strong>
            {#if allowed(drill) && drill.note}
              <p>In your game you played <b>{drill.san}</b>. Then {drill.note}</p>
            {:else}
              <p>In your game you played <b>{drill.san}</b>{drill.replySan ? `, and ${drill.replySan} was the answer` : ''}. {drill.note ? `Better: ${drill.note}` : ''}</p>
            {/if}
            <p class="faint">{swingSentence(drill)}</p>
            {#if comesBack}<p class="back-in">{results[drillId(drill)] ? `Comes back ${comesBack}, to check it stuck.` : `Comes back ${comesBack}.`}</p>{/if}
          </div>
          <button class="ui-btn" onclick={next}>{last ? 'Finish' : 'Next position'} →</button>
        {:else}
          <div class="say" aria-live="polite">
            {#if moves.length}
              <span class="from">Playing it out · move {Math.floor(moves.length / 2) + 1} of {movesFor(drill)}</span>
              <strong>{moves.length % 2 ? `${moves[moves.length - 1]}, good` : `Good. They answered ${moves[moves.length - 1]}`}</strong>
            {:else}
              {#if from}<span class="from">{from}</span>{/if}
              <strong>{toMove} to move · move {moveNo(drill)}</strong>
            {/if}
            {#if timed}<span class="clock" class:low={left <= 5}><i style:width="{(left / TIMED_SECONDS) * 100}%"></i><b>{Math.ceil(left)}s</b></span>{/if}
            {#if (drill.times ?? 1) > 1}<p class="again-note">You played {drill.san} here in {drill.times} games.</p>{/if}
            {#if refuted}
              <p class="refuted"><b>{refuted.san}</b>? {refuted.note ?? `Their best reply is ${refuted.reply}, and you lose too much.`} Try again.</p>
            {:else if moves.length}
              <p>{note || (hint === 2 ? 'Play the arrow move and carry on.' : `You're ${chanceWords(target)}. Keep it that way: what's your next move?`)}</p>
            {:else}
              <p>{note || (timed ? `Find a sound move in ${TIMED_SECONDS} seconds: you played ${drill.san} here, and it cost you.` : `You were ${chanceWords(drill.wb)} here. You played ${drill.san} and ${chanceWords(drill.wa) === chanceWords(drill.wb) ? 'it cost you a lot of ground' : `went to ${chanceWords(drill.wa)}`}. Find a better move${playOut ? ', then play it out' : ''}.`)}</p>
            {/if}
            {#if clue}<p class="clue">{THEME_CLUE[drill.theme]}</p>{/if}
            {#if stage === 'checking'}<p class="faint">Checking your move…</p>{:else if stage === 'thinking'}<p class="faint">Your opponent is thinking…</p>{/if}
          </div>
          <div class="hints">
            <button class="hint" onclick={nextHint} disabled={hint > 0}>{clue || moves.length ? 'Show the piece' : 'Show a hint'}</button>
            <button class="hint" onclick={showAnswer} disabled={playOut && hint === 2}>{playOut ? 'Show the move' : 'Show the answer'}</button>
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
  .from { color: var(--muted); font-size: 12px; font-weight: 850; letter-spacing: .02em; }
  .refuted { color: #f3c3b4 !important; }
  .refuted b { color: #fff; }
  .clue { padding: 9px 11px; border-radius: 10px; background: #1a2b20; font-size: 14px !important; }
  .back-in { color: var(--accent) !important; font-size: 13px !important; font-weight: 800; }
  .again-note { color: var(--danger) !important; font-size: 13.5px !important; font-weight: 800; }
  .empty { display: grid; gap: 12px; max-width: 560px; padding: 28px; }
  .empty p { margin: 0; color: var(--muted); font-size: 15px; line-height: 1.55; }
  .empty .ui-btn { justify-self: start; }
  .row { display: flex; flex-wrap: wrap; gap: 18px; align-items: center; }
  .again { color: var(--muted); font-size: 13px; font-weight: 800; }
  /* The board and a roomy panel side by side, centred together, with no gap between them to cross. */
  .stage { display: grid; grid-template-columns: minmax(0, min(var(--board-d, 560px), calc(100svh - 170px))) clamp(360px, 30vw, 460px); justify-content: center; gap: 20px; align-items: start; }
  .board-col { display: grid; place-items: center; }
  .board-col :global(.board-wrap), .board-col > :global(*) { width: min(100%, min(var(--board-d, 560px), calc(100svh - 170px))); }
  .panel { display: grid; gap: 16px; padding: 26px; }
  .count { display: grid; gap: 8px; }
  .say { display: grid; gap: 8px; padding: 14px 15px; border: 1px solid #2b4234; border-radius: 13px; background: #22382a; }
  .say strong { font-size: 19px; font-weight: 900; }
  .say strong.ok { color: var(--accent); }
  .say p { margin: 0; color: #e6e3dc; font-size: 16px; line-height: 1.55; }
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
  /* Phones: the panel on top, kept short (it scrolls inside), and the board the full width under it, with the site's
     header and tab bar out of the way while a position is being played (AppShell, body.trainer-focus). */
  @media (max-width: 860px) {
    .stage { display: flex; flex-direction: column; gap: 10px; }
    .panel { order: 1; gap: 10px; padding: 12px; max-height: max(150px, calc(100svh - min(100vw, 560px) - 64px)); overflow-y: auto; }
    .board-col { order: 2; width: 100%; }
    .say { gap: 6px; padding: 10px 12px; }
    .say strong { font-size: 15px; }
    .say p { font-size: 14px; line-height: 1.45; }
    .hint { padding: 8px 11px; font-size: 12px; }
    .board-col :global(.board-wrap), .board-col > :global(*) { width: min(100%, var(--fit, 100%)); }
  }
</style>
