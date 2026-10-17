<script lang="ts">
  import { createEventDispatcher } from 'svelte';
  import { MASTERY_RULES } from '$lib/journey/config';
  import { SKILL_STATE_LABEL } from '$lib/journey/mastery';
  import type { JourneySkill } from '$lib/journey/journey';

  export let skill: JourneySkill;
  export let recommended = false;
  export let cue = 'Start';
  export let premium = false;

  type AnchorRect = { top: number; right: number; bottom: number; left: number; width: number; height: number };
  const dispatch = createEventDispatcher<{ open: { skill: JourneySkill; anchor: AnchorRect } }>();
  const FIGURE: Record<JourneySkill['glyph'], string> = { K: '♔︎', Q: '♕︎', R: '♖︎', P: '♙︎' };
  const RADIUS = 43;
  const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
  const SEGMENT = CIRCUMFERENCE * .205;

  $: state = skill.status.state;
  $: stateLabel = SKILL_STATE_LABEL[state];
  $: solved = Math.min(skill.status.distinctSolved, MASTERY_RULES.distinctPositionsToMaster);
  $: lessonComplete = skill.status.lessonsTotal > 0 && skill.status.lessonsDone >= skill.status.lessonsTotal;
  $: completedSegments = state === 'mastered' || state === 'needs_review' ? 4 : (lessonComplete ? 1 : 0) + solved;
  $: progressLabel = state === 'mastered'
    ? 'Mastered'
    : state === 'needs_review'
      ? 'Needs review'
      : lessonComplete && skill.status.measurable
        ? `Mastery ${solved}/${MASTERY_RULES.distinctPositionsToMaster}`
        : skill.status.lessonsTotal
          ? `${skill.status.lessonsDone}/${skill.status.lessonsTotal} lessons`
          : stateLabel;
  $: actionLabel = state === 'mastered'
    ? 'Review'
    : state === 'needs_review'
      ? 'Review'
      : lessonComplete && skill.status.measurable
        ? `Mastery ${solved}/${MASTERY_RULES.distinctPositionsToMaster}`
        : skill.status.lessonsDone > 0
          ? 'Continue'
          : cue;

  function openNode(event: MouseEvent) {
    const rect = (event.currentTarget as HTMLButtonElement).getBoundingClientRect();
    dispatch('open', {
      skill,
      anchor: { top: rect.top, right: rect.right, bottom: rect.bottom, left: rect.left, width: rect.width, height: rect.height },
    });
  }
</script>

<button type="button" class="node state-{state}" class:recommended aria-label={`${skill.name}: ${stateLabel}${recommended ? ', recommended next' : ''}${premium ? ', Premium' : ''}`} on:click={openNode}>
  {#if recommended}<span class="next-flag">Next challenge</span>{/if}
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
    <span class="face"><span class="glyph" aria-hidden="true">{FIGURE[skill.glyph]}</span></span>
    {#if state === 'mastered'}
      <span class="badge" aria-hidden="true"><svg viewBox="0 0 24 24"><polyline points="5 12.5 10 17 19 7" /></svg></span>
    {:else if state === 'needs_review'}
      <span class="badge" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M20 12a8 8 0 1 1-2.3-5.6M20 4v5h-5" /></svg></span>
    {/if}
  </span>
  <span class="caption">
    <strong>{skill.name}</strong>
    {#if recommended}
      <span class="cue">{actionLabel}<svg viewBox="0 0 24 24" aria-hidden="true"><polyline points="9 6 15 12 9 18" /></svg></span>
    {:else}
      <span class="meta">{progressLabel}{#if premium}<i>Premium</i>{/if}</span>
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
  .badge { position: absolute; right: 3px; bottom: 5px; display: grid; place-items: center; width: 27px; height: 27px; border: 4px solid #0a0a09; border-radius: 50%; background: #f0c95a; color: #281f08; }
  .badge svg { width: 14px; height: 14px; fill: none; stroke: currentColor; stroke-width: 3.1; stroke-linecap: round; stroke-linejoin: round; }
  .next-flag { position: absolute; z-index: 3; top: -28px; padding: 5px 10px; border: 1px solid rgba(114,231,147,.45); border-radius: 999px; background: #14271a; color: #8ff0aa; font-size: .62rem; font-weight: 900; letter-spacing: .12em; text-transform: uppercase; }
  .caption { position: relative; z-index: 2; display: flex; flex-direction: column; align-items: center; gap: 5px; max-width: 190px; margin-top: 8px; padding: 5px 10px; border-radius: 11px; background: #0a0a09; text-align: center; }
  .caption strong { color: #eeeae3; font-size: .88rem; line-height: 1.25; text-wrap: balance; }
  .state-not_started .caption strong { color: #b7b3ab; }
  .meta { display: flex; align-items: center; gap: 6px; white-space: nowrap; color: #817e77; font-size: .69rem; font-weight: 750; }
  .state-mastered .meta { color: var(--chapter-accent,#67d887); }
  .state-needs_review .meta { color: #d6b95f; }
  .meta i { padding: 1px 6px; border: 1px solid #5c4a17; border-radius: 999px; color: #d8b652; font-size: .58rem; font-style: normal; text-transform: uppercase; }
  .cue { display: inline-flex; align-items: center; gap: 3px; padding: 5px 10px 5px 12px; border-radius: 999px; background: var(--chapter-accent,#63df87); color: #07100a; font-size: .69rem; font-weight: 950; text-transform: uppercase; letter-spacing: .07em; box-shadow: 0 3px 0 var(--chapter-shadow,#287840); }
  .cue svg { width: 13px; height: 13px; fill: none; stroke: currentColor; stroke-width: 3; stroke-linecap: round; stroke-linejoin: round; }
  @keyframes breathe { 50% { box-shadow: inset 0 -4px 0 var(--chapter-shadow,#103b20),0 0 46px var(--chapter-glow,rgba(63,213,106,.46)); } }
  @media (max-width: 520px) { .node{width:160px}.caption{max-width:160px}.caption strong{font-size:.82rem}.disc{transform:scale(.92)} }
  @media (prefers-reduced-motion: reduce) { .recommended .face{animation:none}.face{transition:none} }
</style>
