<script lang="ts">
  import { createEventDispatcher } from 'svelte';
  import { MASTERY_RULES } from '$lib/journey/config';
  import { SKILL_STATE_LABEL } from '$lib/journey/mastery';
  import type { JourneySkill } from '$lib/journey/journey';

  export let skill: JourneySkill;
  export let recommended = false;
  export let cue = 'Start';
  export let premium = false;
  export let visualState: 'completed' | 'active' | 'available' | 'locked' = 'available';
  export let lockedReason: string | null = null;

  const dispatch = createEventDispatcher<{ open: { skill: JourneySkill; anchor: HTMLButtonElement; locked: boolean; lockedReason: string | null } }>();
  const FIGURE: Record<JourneySkill['glyph'], string> = { K: '♔︎', Q: '♕︎', R: '♖︎', P: '♙︎', N: '♘︎' };
  const RADIUS = 43;
  const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
  const SEGMENT = CIRCUMFERENCE * .205;

  $: state = skill.status.state;
  $: stateLabel = SKILL_STATE_LABEL[state];
  $: toMaster = skill.status.toMaster ?? MASTERY_RULES.distinctPositionsToMaster;
  $: solved = Math.min(skill.status.distinctSolved, toMaster);
  $: lessonComplete = skill.status.lessonsTotal > 0 && skill.status.lessonsDone >= skill.status.lessonsTotal;
  // Four segments: the lesson, then three for the Mastery Test, filled in
  // proportion however many positions it takes.
  $: completedSegments = state === 'mastered' || state === 'needs_review' ? 4 : (lessonComplete ? 1 : 0) + Math.floor((3 * solved) / toMaster);
  $: actionLabel = state === 'mastered'
    ? 'Review'
    : state === 'needs_review'
      ? 'Review'
      : lessonComplete && skill.status.measurable
        ? `Mastery ${solved}/${toMaster}`
        : skill.status.lessonsDone > 0
          ? 'Continue'
          : cue;

  function openNode(event: MouseEvent) {
    dispatch('open', { skill, anchor: event.currentTarget as HTMLButtonElement, locked: visualState === 'locked', lockedReason });
  }
</script>

<button type="button" class="node state-{state} visual-{visualState}" class:recommended aria-label={`${skill.name}: ${visualState}${recommended ? ', you are here' : ''}${premium ? ', Premium' : ''}`} on:click={openNode}>
  {#if visualState === 'active'}<span class="next-flag"><i></i>You are here</span>{/if}
  <span class="disc">
    <svg class="ring" viewBox="0 0 104 104" aria-hidden="true">
      <circle class="track" cx="52" cy="52" r={RADIUS} />
      {#each [0, 1, 2, 3] as segment}
        <circle
          class="segment"
          class:filled={segment < completedSegments}
          cx="52"
          cy="52"
          r={RADIUS}
          stroke-dasharray={`${SEGMENT} ${CIRCUMFERENCE - SEGMENT}`}
          style:transform={`rotate(${segment * 90 + 3}deg)`}
        />
      {/each}
    </svg>
    <span class="face">
      {#if visualState === 'completed'}
        <svg class="complete-mark" viewBox="0 0 24 24" aria-hidden="true"><polyline points="5 12.5 10 17 19 7" /></svg>
      {:else}
        <span class="glyph" aria-hidden="true">{FIGURE[skill.glyph]}</span>
        {#if visualState === 'locked'}<svg class="lock-mark" viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></svg>{/if}
      {/if}
    </span>
  </span>
  <span class="caption">
    <strong>{skill.name}</strong>
    {#if visualState === 'active'}
      <span class="cue">{actionLabel}<svg viewBox="0 0 24 24" aria-hidden="true"><polyline points="9 6 15 12 9 18" /></svg></span>
    {:else if premium && visualState !== 'locked'}
      <span class="premium">Premium</span>
    {/if}
  </span>
</button>

<style>
  .node { position: relative; flex: none; display: flex; flex-direction: column; align-items: center; width: 190px; padding: 0; border: 0; background: transparent; color: inherit; font: inherit; cursor: pointer; -webkit-tap-highlight-color: transparent; }
  .node:focus-visible { outline: none; }
  .node:focus-visible .face { outline: 2px solid #f5f3ee; outline-offset: 5px; }
  .disc { position: relative; display: grid; place-items: center; width: 104px; height: 104px; border-radius: 50%; background: #16241c; }
  .ring { position: absolute; inset: 0; transform: rotate(-90deg); overflow: visible; }
  .ring circle { fill: none; stroke-width: 6; }
  .track { stroke: #22382a; }
  .segment { stroke: #344f3a; stroke-linecap: round; transform-origin: 52px 52px; }
  .segment.filled { stroke: var(--chapter-accent,#b6eb88); }
  .face { position: relative; display: grid; place-items: center; width: 76px; height: 76px; border: 1px solid #344f3a; border-radius: 50%; background: linear-gradient(145deg,#2a4133,#1f3326); box-shadow: inset 0 -4px 0 rgba(0,0,0,.28), 0 6px 16px rgba(0,0,0,.3); transition: transform .16s ease, box-shadow .16s ease, border-color .2s ease; }
  .glyph { color: #9b9891; font-family: 'Segoe UI Symbol','DejaVu Sans','Noto Sans Symbols 2',serif; font-size: 2.5rem; line-height: 1; transform: translateY(-1px); }
  .node:hover .face { border-color: var(--chapter-accent,#b6eb88); filter: brightness(1.1); }
  .node:active .face { filter: brightness(.94); }
  .state-learning .face,.state-practising .face { border-color: var(--chapter-accent,#b6eb88); background: linear-gradient(145deg,var(--chapter-soft,#1c3323),#1f3326); }
  .state-learning .glyph,.state-practising .glyph { color: #b6eb88; }
  .state-needs_review .segment.filled { stroke: #d7b759; }
  .state-needs_review .face { border-color: #78652b; background: linear-gradient(145deg,#302817,#243a2c); }
  .state-needs_review .glyph { color: #f0d77e; }
  .state-mastered .face { border-color: var(--chapter-accent,#b6eb88); background: linear-gradient(145deg,var(--chapter-accent,#b6eb88),var(--chapter-dark,#b6eb88)); box-shadow: inset 0 -4px 0 var(--chapter-shadow,#26743e),0 6px 22px var(--chapter-glow,rgba(182, 235, 136,.18)); }
  .state-mastered .glyph { color: #1e3225; }
  .recommended .face { border-color: var(--chapter-accent,#b6eb88); background: linear-gradient(145deg,var(--chapter-dark,#287b43),var(--chapter-soft,#174b2a)); box-shadow: inset 0 -4px 0 var(--chapter-shadow,#103b20),0 0 34px var(--chapter-glow,rgba(182, 235, 136,.35)); animation: breathe 2.4s ease-in-out infinite; }
  .recommended .glyph { color: #f1fff5; }
  .visual-completed .ring{display:none}.visual-completed .face{width:86px;height:86px;border-color:#b6eb88;background:linear-gradient(145deg,#b6eb88,#b6eb88);box-shadow:inset 0 -5px 0 #278143,0 7px 22px rgba(182, 235, 136,.3)}
  .complete-mark{width:40px;height:40px;fill:none;stroke:#1e3225;stroke-width:3.2;stroke-linecap:round;stroke-linejoin:round}
  .visual-active .track{stroke:color-mix(in srgb,var(--chapter-accent,#b6eb88) 28%,#22382a)}.visual-active .segment{stroke:var(--chapter-accent,#b6eb88)}
  .visual-active .disc:after{content:'';position:absolute;inset:-7px;border:2px solid var(--chapter-accent,#b6eb88);border-radius:50%;opacity:.42;animation:radar 2.2s ease-out infinite}
  .visual-available .ring{display:none}.visual-available .face{width:86px;height:86px;border:3px solid #aaa69e;background:linear-gradient(145deg,#2c4234,#1f3326)}.visual-available .glyph{color:#f1eee7}
  .visual-locked{opacity:.42}.visual-locked .ring{display:none}.visual-locked .face{width:86px;height:86px;border:2px dashed #5c7e62;background:#1c2e23;box-shadow:none}.visual-locked .glyph{color:#608266;filter:blur(.2px)}
  .lock-mark{position:absolute;right:-2px;bottom:-2px;width:27px;height:27px;padding:6px;border:3px solid #16241c;border-radius:50%;background:#2b4234;fill:none;stroke:#bbb7af;stroke-width:2;box-sizing:border-box}
  .next-flag { position: absolute; z-index: 3; top: -30px;display:flex;align-items:center;gap:5px;padding: 5px 10px; border: 1px solid rgba(182, 235, 136,.45); border-radius: 999px; background: #22382a; color: #b6eb88; font-size: .62rem; font-weight: 900; letter-spacing: .12em; text-transform: uppercase; }
  .next-flag i{width:6px;height:6px;border-radius:50%;background:currentColor;box-shadow:0 0 9px currentColor}
  .caption { position: relative; z-index: 2; display: flex; flex-direction: column; align-items: center; gap: 5px; max-width: 190px; margin-top: 8px; padding: 5px 10px; border-radius: 11px; background: #16241c; text-align: center; }
  .caption strong { color: #eeeae3; font-size: .88rem; line-height: 1.25; text-wrap: balance; }
  .state-not_started .caption strong { color: #b7b3ab; }
  .premium { padding: 1px 6px; border: 1px solid #5c4a17; border-radius: 999px; color: #d8b652; font-size: .58rem; font-weight:900; text-transform: uppercase; }
  .cue { display: inline-flex; align-items: center; gap: 3px; padding: 5px 10px 5px 12px; border-radius: 999px; background: var(--chapter-accent,#b6eb88); color: #1b2c21; font-size: .69rem; font-weight: 950; text-transform: uppercase; letter-spacing: .07em; box-shadow: 0 3px 0 var(--chapter-shadow,#287840); }
  .cue svg { width: 13px; height: 13px; fill: none; stroke: currentColor; stroke-width: 3; stroke-linecap: round; stroke-linejoin: round; }
  @keyframes breathe { 50% { box-shadow: inset 0 -4px 0 var(--chapter-shadow,#103b20),0 0 46px var(--chapter-glow,rgba(182, 235, 136,.46)); } }
  @keyframes radar{0%{transform:scale(.92);opacity:.55}70%,100%{transform:scale(1.12);opacity:0}}
  @media (max-width: 520px) { .node{width:160px}.caption{max-width:160px}.caption strong{font-size:.82rem}.disc{transform:scale(.92)} }
  @media (prefers-reduced-motion: reduce) { .recommended .face,.visual-active .disc:after{animation:none}.face{transition:none} }
</style>
