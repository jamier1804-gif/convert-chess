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
  .disc { position: relative; display: grid; place-items: center; width: 104px; height: 104px; border-radius: 50%; background: #0a0a09; }
  .ring { position: absolute; inset: 0; transform: rotate(-90deg); overflow: visible; }
  .ring circle { fill: none; stroke-width: 6; }
  .track { stroke: #282722; }
  .segment { stroke: #3b3933; stroke-linecap: round; transform-origin: 52px 52px; }
  .segment.filled { stroke: var(--chapter-accent,#5ddd82); }
  .face { position: relative; display: grid; place-items: center; width: 76px; height: 76px; border: 1px solid #3a3933; border-radius: 50%; background: linear-gradient(145deg,#22211d,#171714); box-shadow: inset 0 -4px 0 rgba(0,0,0,.28), 0 6px 16px rgba(0,0,0,.3); transition: transform .16s ease, box-shadow .16s ease, border-color .2s ease; }
  .glyph { color: #9b9891; font-family: 'Segoe UI Symbol','DejaVu Sans','Noto Sans Symbols 2',serif; font-size: 2.5rem; line-height: 1; transform: translateY(-1px); }
  .node:hover .face { border-color: var(--chapter-accent,#5ddd82); filter: brightness(1.1); }
  .node:active .face { filter: brightness(.94); }
  .state-learning .face,.state-practising .face { border-color: var(--chapter-accent,#5ddd82); background: linear-gradient(145deg,var(--chapter-soft,#1c3323),#141714); }
  .state-learning .glyph,.state-practising .glyph { color: #d9f6e1; }
  .state-needs_review .segment.filled { stroke: #d7b759; }
  .state-needs_review .face { border-color: #78652b; background: linear-gradient(145deg,#302817,#1f1b10); }
  .state-needs_review .glyph { color: #f0d77e; }
  .state-mastered .face { border-color: var(--chapter-accent,#8ce8a6); background: linear-gradient(145deg,var(--chapter-accent,#71e493),var(--chapter-dark,#45bd67)); box-shadow: inset 0 -4px 0 var(--chapter-shadow,#26743e),0 6px 22px var(--chapter-glow,rgba(45,190,88,.18)); }
  .state-mastered .glyph { color: #07150a; }
  .recommended .face { border-color: var(--chapter-accent,#83efa2); background: linear-gradient(145deg,var(--chapter-dark,#287b43),var(--chapter-soft,#174b2a)); box-shadow: inset 0 -4px 0 var(--chapter-shadow,#103b20),0 0 34px var(--chapter-glow,rgba(63,213,106,.35)); animation: breathe 2.4s ease-in-out infinite; }
  .recommended .glyph { color: #f1fff5; }
  .visual-completed .ring{display:none}.visual-completed .face{width:86px;height:86px;border-color:#9adf74;background:linear-gradient(145deg,#81e168,#3fb55c);box-shadow:inset 0 -5px 0 #278143,0 7px 22px rgba(63,181,92,.3)}
  .complete-mark{width:40px;height:40px;fill:none;stroke:#07150a;stroke-width:3.2;stroke-linecap:round;stroke-linejoin:round}
  .visual-active .track{stroke:color-mix(in srgb,var(--chapter-accent,#62dc86) 28%,#282722)}.visual-active .segment{stroke:var(--chapter-accent,#62dc86)}
  .visual-active .disc:after{content:'';position:absolute;inset:-7px;border:2px solid var(--chapter-accent,#62dc86);border-radius:50%;opacity:.42;animation:radar 2.2s ease-out infinite}
  .visual-available .ring{display:none}.visual-available .face{width:86px;height:86px;border:3px solid #aaa69e;background:linear-gradient(145deg,#25241f,#171714)}.visual-available .glyph{color:#f1eee7}
  .visual-locked{opacity:.42}.visual-locked .ring{display:none}.visual-locked .face{width:86px;height:86px;border:2px dashed #68655f;background:#121210;box-shadow:none}.visual-locked .glyph{color:#6c6963;filter:blur(.2px)}
  .lock-mark{position:absolute;right:-2px;bottom:-2px;width:27px;height:27px;padding:6px;border:3px solid #0a0a09;border-radius:50%;background:#34322d;fill:none;stroke:#bbb7af;stroke-width:2;box-sizing:border-box}
  .next-flag { position: absolute; z-index: 3; top: -30px;display:flex;align-items:center;gap:5px;padding: 5px 10px; border: 1px solid rgba(114,231,147,.45); border-radius: 999px; background: #14271a; color: #8ff0aa; font-size: .62rem; font-weight: 900; letter-spacing: .12em; text-transform: uppercase; }
  .next-flag i{width:6px;height:6px;border-radius:50%;background:currentColor;box-shadow:0 0 9px currentColor}
  .caption { position: relative; z-index: 2; display: flex; flex-direction: column; align-items: center; gap: 5px; max-width: 190px; margin-top: 8px; padding: 5px 10px; border-radius: 11px; background: #0a0a09; text-align: center; }
  .caption strong { color: #eeeae3; font-size: .88rem; line-height: 1.25; text-wrap: balance; }
  .state-not_started .caption strong { color: #b7b3ab; }
  .premium { padding: 1px 6px; border: 1px solid #5c4a17; border-radius: 999px; color: #d8b652; font-size: .58rem; font-weight:900; text-transform: uppercase; }
  .cue { display: inline-flex; align-items: center; gap: 3px; padding: 5px 10px 5px 12px; border-radius: 999px; background: var(--chapter-accent,#63df87); color: #07100a; font-size: .69rem; font-weight: 950; text-transform: uppercase; letter-spacing: .07em; box-shadow: 0 3px 0 var(--chapter-shadow,#287840); }
  .cue svg { width: 13px; height: 13px; fill: none; stroke: currentColor; stroke-width: 3; stroke-linecap: round; stroke-linejoin: round; }
  @keyframes breathe { 50% { box-shadow: inset 0 -4px 0 var(--chapter-shadow,#103b20),0 0 46px var(--chapter-glow,rgba(63,213,106,.46)); } }
  @keyframes radar{0%{transform:scale(.92);opacity:.55}70%,100%{transform:scale(1.12);opacity:0}}
  @media (max-width: 520px) { .node{width:160px}.caption{max-width:160px}.caption strong{font-size:.82rem}.disc{transform:scale(.92)} }
  @media (prefers-reduced-motion: reduce) { .recommended .face,.visual-active .disc:after{animation:none}.face{transition:none} }
</style>
