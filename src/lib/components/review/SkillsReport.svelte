<script lang="ts">
  // The coach report, top to bottom: the player's biggest weaknesses (in plain words, with their numbers and the
  // losses each one cost), a chart of every skill against players at their level (review/skills.ts), and the weekly
  // plan that fixes them: practice on their own mistakes, then a check week to week of whether the weak spots shrink.
  // Shown only once every game is graded.
  import ShellIcon from '$lib/components/redesign/ShellIcon.svelte';
  import MiniBoard from '$lib/components/MiniBoard.svelte';
  import { clockWords, type LongThink } from '$lib/review/clock';
  import { track } from '$lib/analytics';
  import { countStep, countStepOnce } from '$lib/funnelCount';
  import { SKILL_MOMENTS, courseForSkill, isDrillable, momentsForSkill, type GameRecord } from '$lib/review/coach';
  import { type Skill, type SkillId, type SkillReport } from '$lib/review/skills';
  import type { Change } from '$lib/review/progress';
  import { onMount } from 'svelte';
  import { FREE_TRAINER_POSITIONS } from '$lib/limits';
  import { DAILY_SIZE, doneThisWeek, emptyDaily, loadDaily } from '$lib/review/daily';
  import { isFreeSkill } from '$lib/courses/entitlements';

  let { report, records, changes = {}, premium = false, signedIn = false, chesscom = false, nextCheck = null, thinks = [], onsave, onshare }: {
    report: SkillReport; records: Array<[string, GameRecord]>;
    /** The moves the player spent longest on (review/clock.ts), for a player who runs short on time. */
    thinks?: LongThink[];
    /** Each skill against the report of a week or so ago (review/progress.ts): the weak spots' for any account, every skill's for Premium. */
    changes?: Partial<Record<SkillId, Change>>; premium?: boolean; signedIn?: boolean;
    /** The games are from Chess.com, whose ratings are mapped onto Lichess' for the comparison. */
    chesscom?: boolean;
    /** When the first week-on-week comparison will be ready, for a report with nothing to compare with yet. */
    nextCheck?: Date | null;
    /** A guest asked to keep the report (opens sign-up). */
    onsave?: () => void;
    /** Share the report as an image. */
    onshare?: () => void;
  } = $props();

  /** Each weak spot in plain words, and what doing well at it looks like. */
  const WEAK: Record<SkillId, string> = {
    time: 'You run short on time',
    blunders: 'You blunder more often',
    punish: "You miss your opponents' mistakes",
    convert: 'You let winning games slip',
    defend: 'You give up lost positions',
    opening: 'You come out of the opening worse',
    endgame: 'You blunder more in endgames',
  };
  const STRONG: Record<SkillId, string> = {
    time: 'managing your clock',
    blunders: 'avoiding blunders',
    punish: 'punishing mistakes',
    convert: 'winning won games',
    defend: 'saving lost positions',
    opening: 'the opening',
    endgame: 'endgames',
  };
  /** What today's practice starts with, for each weak spot. */
  const FIRST: Record<SkillId, string> = {
    convert: 'the wins you let slip', blunders: 'your blunders', punish: 'the mistakes you let your opponent off for', opening: 'your opening mistakes',
    endgame: 'your endgame mistakes', defend: 'the lost positions you could have saved', time: 'your blunders',
  };
  const TIP: Partial<Record<SkillId, string>> = {
    time: 'Play your first ten moves faster, and save your thinking for the moments when something is attacked.',
    opening: 'Get your pieces out, castle, and do not leave anything loose in the first ten moves.',
  };

  const ORDER = { weakness: 0, strength: 1, normal: 2, unknown: 3 } as const;
  const rows = $derived([...report.skills].sort((a, b) => ORDER[a.verdict] - ORDER[b.verdict] || a.z - b.z));
  const weak = $derived(rows.filter((s) => s.verdict === 'weakness'));
  const strong = $derived(rows.filter((s) => s.verdict === 'strength'));
  const fixes = $derived(weak.slice(0, 2));
  const top = $derived(fixes[0]);

  const fmt = (s: Skill, v: number, mine = false) => (s.chart?.unit === '%' ? `${Math.round(v)}%` : `${Math.round(v)}${mine && s.chart?.atLeast ? '+' : ''}`);
  /** Where a value sits on the track, in %: shares on a 0–100 scale, moves per blunder against the larger of the two. */
  const at = (s: Skill, v: number) => {
    const c = s.chart!;
    const max = c.unit === '%' ? 100 : Math.max(c.you, c.peers) * 1.3 || 1;
    return Math.max(1.5, Math.min(100, (v / max) * 100));
  };
  /** A weak spot as the player's number against their level's, in one sentence. */
  function compare(s: Skill): string {
    const lvl = 'players at your level';
    switch (s.id) {
      case 'convert': return `You won ${s.you} of the games you were winning. ${cap(lvl)} win ${s.peers}.`;
      case 'blunders': return `You blunder ${s.you}. ${cap(lvl)}: ${s.peers}.`;
      case 'punish': return `You punished ${s.you} of your opponents' blunders. ${cap(lvl)}: ${s.peers}.`;
      case 'opening': return `After ten moves your winning chance is ${s.you} on average. ${cap(lvl)}: ${s.peers}.`;
      case 'endgame': return `Once most pieces are off, you blunder ${s.you}. ${cap(lvl)}: ${s.peers}.`;
      case 'defend': return `You saved ${s.you} of your lost positions. ${cap(lvl)} save ${s.peers}.`;
      case 'time': return `You got into time trouble in ${s.you} of your games. ${cap(lvl)}: ${s.peers}.`;
    }
  }
  const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
  /** The losses a weak spot cost: lost games where a move of that kind threw away a big part of the player's chances. */
  function cost(id: SkillId): string | null {
    const pick = SKILL_MOMENTS[id];
    const losses = records.filter(([, r]) => r.result === 'loss');
    if (!pick || !losses.length) return null;
    const hit = losses.filter(([, r]) => r.m.some((m) => pick(m, r) && m.wb - m.wa >= 20)).length;
    if (!hit) return null;
    return id === 'convert' ? `${hit} of your ${losses.length} losses were games you were winning.` : `It went wrong here in ${hit} of your ${losses.length} losses.`;
  }

  /** The positions from the player's own games to replay for a skill. */
  function replay(id: SkillId): { href: string; label: string; note: string } | null {
    if (id === 'convert') {
      return momentsForSkill('convert', records).length
        ? { href: '/review/playout', label: premium ? 'Win them again' : 'Win one back, free', note: 'The games you were winning and let slip, from the move it went wrong.' }
        : null;
    }
    if (id === 'opening') {
      return momentsForSkill('opening', records).some(isDrillable)
        ? { href: '/review/openings', label: 'See them', note: 'Every opening you play, how you score in it, and the opening moves you keep getting wrong.' }
        : null;
    }
    // The clock: the same positions from their games, against a clock, so the practice is finding a sound move fast.
    const from: SkillId = id === 'time' ? 'blunders' : id;
    const n = momentsForSkill(from, records).filter(isDrillable).length;
    if (!n) return null;
    const free = !premium && n > FREE_TRAINER_POSITIONS.drill;
    return id === 'time'
      ? { href: `/review/drill?skill=${from}&timed=1`, label: free ? `Try ${FREE_TRAINER_POSITIONS.drill} free` : 'Start', note: 'Positions from your own games, 15 seconds a move. Practise finding a sound move fast.' }
      : { href: `/review/drill?skill=${from}`, label: free ? `Replay ${FREE_TRAINER_POSITIONS.drill} free` : 'Replay them', note: 'The exact positions from your games where it went wrong.' };
  }
  /** The course for a skill, and whether it needs Premium (then the link goes to the offer). */
  function lesson(id: SkillId) {
    const course = courseForSkill(id, records);
    if (!course) return null;
    const locked = !premium && !isFreeSkill(course.id);
    return { ...course, locked, href: locked ? `/pricing?from=plan&course=${course.id}` : course.href };
  }

  const since = (c: Change) => new Date(c.since).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
  const day = (d: Date) => d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'short' });
  /** The changes to show: the weak spots' for a free account, every skill's for Premium. */
  const tracked = $derived(rows.filter((s) => changes[s.id] && (premium || s.verdict === 'weakness')));
  // Today's plan: a set of positions from these games, a little each day.
  let daily = $state(emptyDaily());
  onMount(() => { daily = loadDaily(); });
  const planSize = $derived(Math.min(DAILY_SIZE, records.reduce((n, [, r]) => n + r.m.filter(isDrillable).length, 0)));
  const planDone = $derived(doneThisWeek(daily));
  const planHref = $derived(`/review/drill?plan=1${weak.length ? `&skills=${weak.map((w) => w.id).join(',')}` : ''}`);
  /** Counts once when the weekly plan scrolls into view: whether people reach it at all. */
  function seen(node: HTMLElement) {
    const io = new IntersectionObserver((entries) => { if (entries.some((e) => e.isIntersecting)) { countStepOnce('report_plan_seen'); io.disconnect(); } }, { threshold: 0.3 });
    io.observe(node);
    return { destroy: () => io.disconnect() };
  }
  const go = (s: SkillId, kind: 'replay' | 'lesson', extra: Record<string, unknown> = {}) => {
    countStep(kind === 'replay' ? 'review_practice_clicked' : 'review_course_clicked');
    track(kind === 'replay' ? 'coach_skill_practice' : 'coach_skill_course', { skill: s, ...extra });
  };
</script>

<!-- 1. The biggest weaknesses, in words, with the player's numbers against their level's and what they cost. -->
<section class="summary ui-card" aria-labelledby="summary-h">
  <div class="top">
    <span class="eyebrow">{report.games} games · against {report.peerLabel}</span>
  </div>
  {#if weak.length}
    <h2 class="ui-h2" id="summary-h">{weak.length === 1 ? 'Your biggest weakness' : 'Your biggest weaknesses'}</h2>
    <ol class="findings">
      {#each weak.slice(0, 3) as s, i (s.id)}
        {@const c = cost(s.id)}
        <li><b>{weak.length > 1 ? `${i + 1}. ` : ''}{WEAK[s.id]}</b><span>{compare(s)}</span>{#if c}<span class="cost">{c}</span>{/if}</li>
      {/each}
    </ol>
  {:else}
    <h2 class="ui-h2" id="summary-h">No clear weakness</h2>
    <p class="lede">You are at or above players at your level in everything we measure.</p>
  {/if}
  {#if strong.length}
    <p class="good">You're better than your level at {strong.map((s) => STRONG[s.id]).join(' and ')}.</p>
  {/if}
</section>

<!-- 2. Every skill, you against players at your level. -->
<section class="chart ui-card" aria-labelledby="chart-h">
  <div class="chart-head">
    <h3 id="chart-h">You vs players at your level</h3>
    <span class="legend"><i class="you"></i>You <i class="lvl"></i>Players at your level
      {#if onshare}<button type="button" class="share" onclick={onshare}><ShellIcon name="share" size={14} /> Share</button>{/if}</span>
  </div>
  <p class="hint">A longer bar is always better.</p>
  <ul>
    {#each rows as s (s.id)}
      <li class={s.verdict}>
        <div class="label">
          <b>{s.label}</b>
          <small>{s.chart?.measure ?? s.measures}</small>
        </div>
        {#if s.chart && s.verdict !== 'unknown'}
          <div class="track" role="img" aria-label="{s.label}: you {fmt(s, s.chart.you, true)}, players at your level {fmt(s, s.chart.peers)}">
            <span class="fill" style:width="{at(s, s.chart.you)}%"></span>
            <span class="tick" style:left="{at(s, s.chart.peers)}%"></span>
          </div>
          <span class="nums"><b>{fmt(s, s.chart.you, true)}</b><small>level {fmt(s, s.chart.peers)}</small></span>
          <span class="tag">{s.verdict === 'weakness' ? 'Weak spot' : s.verdict === 'strength' ? 'Strength' : 'On par'}</span>
        {:else}
          <div class="track empty">Not enough games yet</div>
          <span class="nums"></span>
          <span class="tag"></span>
        {/if}
      </li>
    {/each}
  </ul>
  <p class="foot">"Players at your level" are Lichess players at your rating and speed, their games graded the same way as yours.{#if chesscom}{' '}Chess.com ratings are converted to Lichess' scale.{/if} A weak spot or strength is only called when the gap is too big to be chance.</p>
</section>

<!-- 3. The weekly plan: what it does in three steps, the one button to start it, and under it the extra each weak
     spot has (its lesson, or the trainer made for it) and the week-to-week check. -->
<section class="plan ui-card" aria-labelledby="plan-h" use:seen>
  <span class="eyebrow">Your weekly plan</span>
  <h3 id="plan-h">{top ? `Fix ${weak.length > 1 ? 'these' : 'it'} in your own games` : 'Keep it up in your own games'}</h3>
  <ol class="steps">
    <li><b>Your new games come in.</b> Every time you open your report, your latest games are graded and added.</li>
    <li><b>You practise your own mistakes.</b> {planSize || DAILY_SIZE} positions a week from your games{top ? `, starting with ${FIRST[top.id]}` : ''}. You play each one out against the engine, and the ones you miss come back.</li>
    <li><b>You see if it's working.</b> Each week your report shows whether your weak spots are shrinking.</li>
  </ol>
  {#if planSize}
    <a class="go-btn" href={planHref} onclick={() => { countStep('daily_plan_clicked'); track('coach_daily_plan', { weak: weak.length }); }}>
      <span class="go-icon"><ShellIcon name="target" size={24} /></span>
      <span class="go-text">
        <b>{planDone ? "This week's practice is done" : "Start this week's practice"}</b>
        <small>{planDone ? 'Nice. Go again any time, or come back next week with new games.' : `${planSize} positions, about ten minutes.`}</small>
      </span>
      <ShellIcon name="arrow" size={20} stroke={2.5} />
    </a>
  {/if}
  {#if fixes.length}
    <ul class="extras">
      {#each fixes as s (s.id)}
        {@const r = s.id === 'time' || s.id === 'convert' || s.id === 'opening' ? replay(s.id) : null}
        {@const l = lesson(s.id)}
        {#if r}
          <li><a href={r.href} onclick={() => go(s.id, 'replay')}><ShellIcon name={s.id === 'time' ? 'bolt' : 'target'} size={16} /><span><b>{s.id === 'time' ? 'Beat the clock' : s.id === 'convert' ? 'Win it again' : 'Your openings'}</b> · {r.note}</span></a></li>
        {/if}
        {#if l}
          <li><a href={l.href} onclick={() => go(s.id, 'lesson', { course: l.id, locked: l.locked })}><ShellIcon name={l.locked ? 'lock' : 'learn'} size={16} /><span><b>Lesson: {l.title}</b> · the idea behind {FIRST[s.id]}{l.locked ? ' (Premium)' : ''}</span></a></li>
        {:else if TIP[s.id] && s.id !== 'time'}
          <li class="tip-li"><ShellIcon name="bolt" size={16} /><span><b>Try this</b> · {TIP[s.id]}</span></li>
        {/if}
      {/each}
    </ul>
  {/if}
  {#if fixes.some((s) => s.id === 'time') && thinks.length}
    <div class="thinks">
      <b>Where your time goes</b>
      <small>The moves you spent longest on in these games.</small>
      <ul>
        {#each thinks as t (t.game)}
          <li>
            <MiniBoard fen={t.fen} orientation={t.ply % 2 ? 'white' : 'black'} size={132} highlights={[t.uci.slice(0, 2), t.uci.slice(2, 4)]} />
            <span><strong>{clockWords(t.seconds)}</strong> on move {Math.ceil(t.ply / 2)} ({t.san})</span>
            <small>{Math.round((t.seconds / t.base) * 100)}% of your starting time</small>
          </li>
        {/each}
      </ul>
      {#if TIP.time}<p class="tip">{TIP.time}</p>{/if}
    </div>
  {/if}

  <!-- Week to week: the check that the plan is working. -->
  <div class="week">
    <b>Week to week</b>
    {#if onsave}
      <!-- A guest, whatever else is true: keeping the plan and the check needs an account. -->
      <p>A free account keeps your report and your practice, so next week you can see whether your weak spots are shrinking.</p>
      <button class="ui-btn ghost" onclick={onsave}>Keep my plan, free</button>
    {:else if (premium || signedIn) && tracked.length}
      <ul class="changes">
        {#each tracked as s (s.id)}
          {@const c = changes[s.id]!}
          <li class:up={c.better === true} class:down={c.better === false}>
            <b>{s.label}</b>
            <span>{c.before.you} → {c.after.you}</span>
            <em>{c.better === null ? 'About the same' : c.better ? 'Better' : 'Worse'}</em>
          </li>
        {/each}
      </ul>
      <p class="foot">Since {since(changes[tracked[0].id]!)}.{#if !premium}{' '}<a href="/pricing?from=progress">Premium tracks every skill.</a>{/if}</p>
    {:else}
      <p>{nextCheck ? `Your first check is ready ${day(nextCheck)}: come back then to see whether your weak spots are shrinking.` : 'Come back next week to see whether your weak spots are shrinking.'}</p>
    {/if}
  </div>
</section>

<style>
  section { --warn: #ff8a8a; }
  .eyebrow { color: var(--accent); font-size: 12px; font-weight: 900; letter-spacing: .08em; text-transform: uppercase; }
  .eyebrow.bad { color: var(--warn); }
  .lede { margin: 0; color: var(--muted); font-size: 15px; line-height: 1.55; }

  .summary { display: grid; gap: 14px; padding: 24px; border-color: color-mix(in srgb, var(--accent) 40%, var(--line)); }
  .top { display: flex; justify-content: space-between; align-items: center; gap: 12px; }
  .top .eyebrow { color: var(--faint); }
  .summary h2 { margin: 0; }
  .findings { display: grid; gap: 10px; margin: 0; padding: 0; list-style: none; }
  .findings li { display: grid; gap: 2px; padding: 12px 16px; border-left: 4px solid var(--warn); border-radius: 0 var(--r-md) var(--r-md) 0; background: color-mix(in srgb, var(--warn) 8%, var(--surface-2)); }
  .findings b { font-size: 18px; font-weight: 900; }
  .findings span { color: var(--muted); font-size: 14px; }
  .findings .cost { color: var(--text); font-weight: 750; }
  .good { margin: 0; color: var(--accent); font-size: 14px; font-weight: 750; }
  .legend .share { margin-left: 12px; }
  .share { display: inline-flex; align-items: center; gap: 6px; padding: 6px 11px; border: 1px solid var(--line-strong); border-radius: 999px; background: transparent; color: var(--muted); font: inherit; font-size: 12px; font-weight: 850; cursor: pointer; }
  .share:hover { color: var(--text); border-color: var(--accent); }

  .chart { display: grid; gap: 6px; padding: 22px 24px; }
  .chart-head { display: flex; justify-content: space-between; align-items: baseline; gap: 12px; flex-wrap: wrap; padding-bottom: 8px; }
  h3 { margin: 0; font-size: 18px; font-weight: 900; letter-spacing: -.02em; }
  .legend { display: inline-flex; align-items: center; gap: 6px; color: var(--muted); font-size: 12.5px; font-weight: 750; }
  .legend i { display: inline-block; width: 12px; height: 12px; border-radius: 3px; margin-left: 8px; }
  .legend i.you { background: #8a9a87; }
  .legend i.lvl { width: 3px; height: 14px; border-radius: 2px; background: var(--text); }
  .hint { margin: -6px 0 2px; color: var(--faint); font-size: 12.5px; }
  .chart ul { display: grid; margin: 0; padding: 0; list-style: none; }
  .chart li { display: grid; grid-template-columns: 230px minmax(0, 1fr) 84px 76px; gap: 18px; align-items: center; padding: 14px 0; border-top: 1px solid var(--line); }
  .label { display: grid; gap: 2px; }
  .label b { font-size: 15px; font-weight: 900; }
  .label small { color: var(--faint); font-size: 12.5px; line-height: 1.35; }
  .track { position: relative; height: 16px; border-radius: 5px; background: var(--surface-3); }
  .fill { position: absolute; left: 0; top: 0; bottom: 0; border-radius: 5px; background: #8a9a87; }
  .weakness .fill { background: var(--warn); }
  .strength .fill { background: var(--accent); }
  .tick { position: absolute; top: -5px; bottom: -5px; width: 3px; margin-left: -1.5px; border-radius: 2px; background: var(--text); box-shadow: 0 0 0 2px var(--surface); }
  .track.empty { display: flex; align-items: center; background: none; color: var(--faint); font-size: 13px; }
  .nums { display: grid; justify-items: end; line-height: 1.2; font-variant-numeric: tabular-nums; }
  .nums b { font-size: 16px; font-weight: 900; color: var(--muted); }
  .weakness .nums b { color: var(--warn); }
  .strength .nums b { color: var(--accent); }
  .nums small { color: var(--faint); font-size: 12px; font-weight: 750; }
  .unknown .label b { color: var(--faint); }
  .tag { justify-self: end; font-size: 12px; font-weight: 900; color: var(--faint); white-space: nowrap; }
  .weakness .tag { color: var(--warn); }
  .strength .tag { color: var(--accent); }
  .foot { margin: 8px 0 0; color: var(--faint); font-size: 12px; line-height: 1.5; }
  .foot a { color: var(--accent); font-weight: 800; }

  .plan { display: grid; gap: 14px; padding: 22px 24px; border-color: color-mix(in srgb, var(--accent) 35%, var(--line)); }
  .plan h3 { margin: -6px 0 0; }
  .steps { display: grid; gap: 10px; margin: 0; padding: 0; list-style: none; counter-reset: step; }
  .steps li { position: relative; padding-left: 36px; color: var(--muted); font-size: 14px; line-height: 1.5; counter-increment: step; }
  .steps li::before { content: counter(step); position: absolute; left: 0; top: 0; display: grid; place-items: center; width: 24px; height: 24px; border-radius: 50%; background: color-mix(in srgb, var(--accent) 20%, var(--surface-2)); color: var(--accent); font-size: 12.5px; font-weight: 900; }
  .steps b { color: var(--text); font-weight: 900; }
  .week { display: grid; gap: 8px; padding-top: 14px; border-top: 1px solid var(--line); }
  .week > b { font-size: 15.5px; font-weight: 900; }
  .week > p { margin: 0; color: var(--muted); font-size: 14px; line-height: 1.5; }
  .week .ui-btn { justify-self: start; }
  /* The one thing to do: big, and the only filled button on the report. */
  .go-btn { display: grid; grid-template-columns: auto minmax(0, 1fr) auto; gap: 14px; align-items: center; padding: 16px 18px; border-radius: 14px; background: var(--accent); color: #12201a; text-decoration: none; box-shadow: 0 4px 0 color-mix(in srgb, var(--accent) 55%, #000); }
  .go-btn:active { transform: translateY(2px); box-shadow: 0 2px 0 color-mix(in srgb, var(--accent) 55%, #000); }
  .go-icon { display: grid; place-items: center; width: 44px; height: 44px; border-radius: 12px; background: #12201a22; }
  .go-text b { display: block; font-size: 17px; font-weight: 900; }
  .go-text small { display: block; margin-top: 2px; font-size: 13.5px; font-weight: 700; line-height: 1.4; opacity: .8; }
  /* What else helps with each weak spot: quiet links, not more buttons. */
  .extras { display: grid; gap: 2px; margin: 2px 0 0; padding: 0; list-style: none; }
  .extras a, .extras .tip-li { display: flex; align-items: flex-start; gap: 10px; padding: 8px 4px; color: var(--muted); font-size: 13.5px; line-height: 1.45; text-decoration: none; }
  .extras :global(svg) { flex: none; margin-top: 2px; color: var(--accent); }
  .extras b { color: var(--text); font-weight: 900; }
  .extras a:hover b { color: var(--accent); }

  .thinks { display: grid; gap: 4px; padding-top: 6px; }
  .thinks > b { font-size: 15.5px; font-weight: 900; }
  .thinks > small { color: var(--muted); font-size: 13px; }
  .thinks ul { display: flex; flex-wrap: wrap; gap: 18px; margin: 10px 0 4px; padding: 0; list-style: none; }
  .thinks li { display: grid; gap: 4px; }
  .thinks li span { font-size: 13.5px; color: var(--muted); }
  .thinks li strong { color: var(--warn); font-size: 15px; font-weight: 900; }
  .thinks li small { color: var(--faint); font-size: 12px; }
  .tip { margin: 6px 0 0; padding: 10px 14px; border-left: 3px solid var(--accent); border-radius: 0 var(--r-md) var(--r-md) 0; background: var(--surface-2); color: var(--muted); font-size: 13.5px; line-height: 1.5; }
    .changes { display: grid; margin: 0; padding: 0; list-style: none; }
  .changes li { display: grid; grid-template-columns: minmax(0, 1fr) auto 110px; gap: 14px; align-items: center; padding: 10px 0; border-top: 1px solid var(--line); }
  .changes b { font-size: 14.5px; font-weight: 850; }
  .changes span { font-size: 14px; font-weight: 850; font-variant-numeric: tabular-nums; }
  .changes em { justify-self: end; font-style: normal; font-size: 12.5px; font-weight: 900; color: var(--muted); }
  .changes li.up em { color: var(--accent); }
  .changes li.down em { color: var(--warn); }

  @media (max-width: 760px) {
    .summary, .chart, .plan { padding: 18px; }
    .chart li { grid-template-columns: minmax(0, 1fr) auto auto; gap: 10px 12px; }
    .label { grid-column: 1 / -1; }
    .track { grid-column: 1; grid-row: 2; }
    .nums { grid-column: 2; grid-row: 2; }
    .tag { grid-column: 3; grid-row: 2; }
    .week .ui-btn { width: 100%; justify-content: center; }
  }
</style>
