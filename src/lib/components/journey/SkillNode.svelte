<script lang="ts">
  import { createEventDispatcher } from 'svelte';
  import { SKILL_STATE_LABEL, skillProgressFraction } from '$lib/journey/mastery';
  import type { JourneySkill } from '$lib/journey/journey';

  export let skill: JourneySkill;
  /** This is the recommended next step. */
  export let recommended = false;
  /** Label on the recommendation bubble. */
  export let cue = 'Start';
  /** Every lesson in the skill needs Premium for this player. */
  export let premium = false;

  const dispatch = createEventDispatcher<{ open: JourneySkill }>();

  // White figurines with the text presentation selector, so phones never swap in an emoji.
  const FIGURE: Record<JourneySkill['glyph'], string> = { K: '♔︎', Q: '♕︎', R: '♖︎', P: '♙︎' };
  const RADIUS = 40;
  const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

  $: state = skill.status.state;
  $: fraction = skillProgressFraction(skill.status);
  $: stateLabel = SKILL_STATE_LABEL[state];
</script>

<button
  type="button"
  class="node state-{state}"
  class:recommended
  aria-label={`${skill.name}: ${stateLabel}${recommended ? ', recommended next' : ''}${premium ? ', Premium' : ''}`}
  on:click={() => dispatch('open', skill)}
>
  <span class="disc">
    <svg class="ring" viewBox="0 0 92 92" aria-hidden="true">
      <circle class="track" cx="46" cy="46" r={RADIUS} />
      {#if fraction > 0}
        <circle class="fill" cx="46" cy="46" r={RADIUS} stroke-dasharray={`${fraction * CIRCUMFERENCE} ${CIRCUMFERENCE}`} />
      {/if}
    </svg>
    <span class="face"><span class="glyph" aria-hidden="true">{FIGURE[skill.glyph]}</span></span>
    {#if state === 'mastered'}
      <span class="badge done" aria-hidden="true"><svg viewBox="0 0 24 24"><polyline points="5 12.5 10 17 19 7" /></svg></span>
    {:else if state === 'needs_review'}
      <span class="badge review" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M20 12a8 8 0 1 1-2.3-5.6M20 4v5h-5" /></svg></span>
    {/if}
  </span>
  <span class="caption">
    <span class="name">{skill.name}</span>
    {#if recommended}
      <span class="cue">{cue}<svg viewBox="0 0 24 24" aria-hidden="true"><polyline points="9 6 15 12 9 18" /></svg></span>
    {:else}
      <span class="meta">
        {stateLabel}{#if premium}<span class="premium">Premium</span>{/if}
      </span>
    {/if}
  </span>
</button>

<style>
  .node {
    position: relative; display: flex; flex-direction: column; align-items: center; gap: 6px;
    flex: none; width: 176px; padding: 0; border: 0; background: none; color: inherit; font: inherit; cursor: pointer;
    -webkit-tap-highlight-color: transparent;
  }
  .node:focus-visible { outline: none; }
  .node:focus-visible .face { box-shadow: 0 0 0 3px #0a0a09, 0 0 0 5px #f5f3ee; }

  .disc { position: relative; display: grid; place-items: center; width: 92px; height: 92px; border-radius: 50%; background: #0a0a09; }
  .ring { position: absolute; inset: 0; transform: rotate(-90deg); }
  .ring circle { fill: none; stroke-width: 5; }
  .track { stroke: #24221e; }
  .fill { stroke: #62db84; stroke-linecap: round; transition: stroke-dasharray .6s cubic-bezier(.2, .8, .2, 1); }
  .state-needs_review .fill { stroke: #f2c94c; }

  /* A rounded square, slightly turned, so skills read differently from the round exam medal. */
  .face {
    display: grid; place-items: center; width: 66px; height: 66px; border-radius: 22px;
    background: #1b1a17; border: 2px solid #34322c; box-shadow: 0 5px 0 #0f0e0c;
    transition: transform .15s ease, box-shadow .15s ease, background-color .2s ease;
  }
  .glyph { font-size: 2.15rem; line-height: 1; color: #8f8b84; font-family: 'Segoe UI Symbol', 'DejaVu Sans', 'Noto Sans Symbols 2', serif; transform: translateY(-1px); }
  .node:hover .face { transform: translateY(-2px); box-shadow: 0 7px 0 #0f0e0c; }
  .node:active .face { transform: translateY(3px); box-shadow: 0 2px 0 #0f0e0c; }

  .state-learning .face, .state-practising .face { background: #16241a; border-color: #2d6b3d; }
  .state-learning .glyph, .state-practising .glyph { color: #cfeedd; }
  .state-needs_review .face { background: #241f12; border-color: #7a6424; }
  .state-needs_review .glyph { color: #f6e7b8; }
  .state-mastered .face { background: #62db84; border-color: #8ce8a6; box-shadow: 0 5px 0 #2b7a45; }
  .state-mastered .glyph { color: #07150a; }
  .state-mastered:hover .face { box-shadow: 0 7px 0 #2b7a45; }
  .state-mastered:active .face { box-shadow: 0 2px 0 #2b7a45; }

  .recommended .face { border-color: #62db84; box-shadow: 0 5px 0 #1f4f2c, 0 0 0 6px rgba(98, 219, 132, .16), 0 0 28px rgba(98, 219, 132, .35); }
  .recommended .glyph { color: #f5f3ee; }
  .recommended.state-mastered .glyph { color: #07150a; }

  .badge {
    position: absolute; right: 6px; bottom: 6px; display: grid; place-items: center; width: 24px; height: 24px;
    border-radius: 50%; border: 3px solid #0a0a09;
  }
  .badge svg { width: 13px; height: 13px; fill: none; stroke-width: 3.2; stroke-linecap: round; stroke-linejoin: round; }
  .badge.done { background: #f2c94c; }
  .badge.done svg { stroke: #2a1f00; }
  .badge.review { background: #f2c94c; }
  .badge.review svg { stroke: #2a1f00; stroke-width: 2.8; }

  .cue {
    display: inline-flex; align-items: center; gap: 2px; margin-top: 2px; padding: 4px 8px 4px 11px; border-radius: 999px;
    background: #62db84; color: #07150a; font-size: .68rem; font-weight: 950; letter-spacing: .08em; text-transform: uppercase;
  }
  .cue svg { width: 13px; height: 13px; fill: none; stroke: currentColor; stroke-width: 3; stroke-linecap: round; stroke-linejoin: round; }
  .recommended .face { animation: breathe 2.2s ease-in-out infinite; }
  @keyframes breathe { 50% { box-shadow: 0 5px 0 #1f4f2c, 0 0 0 9px rgba(98, 219, 132, .12), 0 0 34px rgba(98, 219, 132, .45); } }

  /* The caption sits on the page colour so the path's dots pass behind it. */
  .caption { position: relative; z-index: 1; display: flex; flex-direction: column; align-items: center; gap: 3px; padding: 3px 8px 4px; border-radius: 10px; background: #0a0a09; }
  .name { max-width: 168px; color: #eeeae3; font-size: .84rem; font-weight: 800; line-height: 1.2; text-align: center; }
  .state-not_started .name { color: #b5b1a8; }
  .meta { display: flex; align-items: center; gap: 6px; color: #8f8b84; font-size: .7rem; font-weight: 700; }
  .state-mastered .meta { color: #62db84; }
  .state-needs_review .meta { color: #f2c94c; }
  .premium { padding: 1px 6px; border-radius: 999px; border: 1px solid #5c4a17; color: #f2c94c; font-size: .62rem; font-weight: 900; }

  @media (prefers-reduced-motion: reduce) {
    .recommended .face { animation: none; }
    .face, .fill { transition: none; }
  }
</style>
