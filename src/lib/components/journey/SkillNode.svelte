<script lang="ts">
  import { createEventDispatcher } from 'svelte';
  import { SKILL_STATE_LABEL, skillProgressFraction } from '$lib/journey/mastery';
  import type { JourneySkill } from '$lib/journey/journey';

  export let skill: JourneySkill;
  export let step = 1;
  export let recommended = false;
  export let cue = 'Start';
  export let premium = false;

  const dispatch = createEventDispatcher<{ open: JourneySkill }>();
  $: state = skill.status.state;
  $: fraction = skillProgressFraction(skill.status);
  $: stateLabel = SKILL_STATE_LABEL[state];
  $: lessonProgress = skill.status.lessonsTotal > 1 ? `${skill.status.lessonsDone} of ${skill.status.lessonsTotal} lessons` : null;
</script>

<button
  type="button"
  class="lesson state-{state}"
  class:recommended
  aria-label={`${skill.name}: ${stateLabel}${recommended ? ', recommended next' : ''}${premium ? ', Premium' : ''}`}
  on:click={() => dispatch('open', skill)}
>
  <span class="step" aria-hidden="true">
    {#if state === 'mastered'}
      <svg viewBox="0 0 24 24"><polyline points="5 12.5 10 17 19 7" /></svg>
    {:else if state === 'needs_review'}
      <svg viewBox="0 0 24 24"><path d="M20 12a8 8 0 1 1-2.3-5.6M20 4v5h-5" /></svg>
    {:else}
      {step}
    {/if}
  </span>
  <span class="copy">
    {#if recommended}<span class="next-label">Continue learning</span>{/if}
    <strong>{skill.name}</strong>
    <span class="meta">
      <span class="state-label">{stateLabel}</span>
      {#if lessonProgress}<span class="dot" aria-hidden="true"></span><span>{lessonProgress}</span>{/if}
      {#if premium}<span class="premium">Premium</span>{/if}
    </span>
    {#if fraction > 0 && state !== 'mastered'}
      <span class="mini-progress" aria-hidden="true"><span style:width={`${Math.round(fraction * 100)}%`}></span></span>
    {/if}
  </span>
  <span class="action" class:primary={recommended}>
    {recommended ? cue : state === 'mastered' ? 'Review' : state === 'needs_review' ? 'Refresh' : state === 'not_started' ? 'Explore' : 'Continue'}
    <svg viewBox="0 0 24 24" aria-hidden="true"><polyline points="9 6 15 12 9 18" /></svg>
  </span>
</button>

<style>
  .lesson { position: relative; display: grid; grid-template-columns: 38px minmax(0, 1fr) auto; align-items: center; gap: 15px; width: 100%; min-height: 88px; padding: 16px 16px 16px 13px; border: 1px solid #292823; border-radius: 16px; background: #151512; color: inherit; font: inherit; text-align: left; cursor: pointer; -webkit-tap-highlight-color: transparent; transition: transform .16s ease, border-color .16s ease, background-color .16s ease, box-shadow .16s ease; }
  .lesson:hover { transform: translateY(-2px); border-color: #3a3932; background: #181815; box-shadow: 0 10px 28px rgba(0, 0, 0, .18); }
  .lesson:active { transform: translateY(0); }
  .lesson:focus-visible { outline: 2px solid #f4f1ea; outline-offset: 3px; }
  .step { display: grid; place-items: center; width: 36px; height: 36px; border: 1px solid #383730; border-radius: 11px; background: #1d1c19; color: #8f8b84; font-size: .8rem; font-weight: 850; font-variant-numeric: tabular-nums; }
  .step svg { width: 18px; height: 18px; fill: none; stroke: currentColor; stroke-width: 2.6; stroke-linecap: round; stroke-linejoin: round; }
  .copy { display: flex; flex-direction: column; align-items: flex-start; min-width: 0; }
  .copy strong { color: #f1eee8; font-size: .98rem; line-height: 1.25; letter-spacing: -.01em; }
  .next-label { margin-bottom: 4px; color: #75dd93; font-size: .68rem; font-weight: 850; letter-spacing: .08em; text-transform: uppercase; }
  .meta { display: flex; align-items: center; flex-wrap: wrap; gap: 6px; margin-top: 5px; color: #88857e; font-size: .74rem; line-height: 1.25; }
  .dot { width: 3px; height: 3px; border-radius: 50%; background: #55524b; }
  .state-label { color: #aaa69e; }
  .premium { padding: 2px 6px; border: 1px solid #5c4a17; border-radius: 999px; color: #d8b652; font-size: .61rem; font-weight: 850; }
  .mini-progress { width: min(170px, 65%); height: 3px; margin-top: 9px; overflow: hidden; border-radius: 999px; background: #292823; }
  .mini-progress span { display: block; height: 100%; border-radius: inherit; background: #55cc78; transition: width .45s cubic-bezier(.2, .8, .2, 1); }
  .action { display: inline-flex; align-items: center; gap: 3px; padding: 8px 10px; border-radius: 10px; color: #a8a49c; font-size: .75rem; font-weight: 800; white-space: nowrap; }
  .action svg { width: 14px; height: 14px; fill: none; stroke: currentColor; stroke-width: 2.4; stroke-linecap: round; stroke-linejoin: round; }
  .action.primary { padding: 9px 12px; background: #66dc88; color: #07150a; box-shadow: 0 2px 0 #2e7e47; }
  .state-learning .step, .state-practising .step { border-color: #315f3d; background: #18271c; color: #9ce6b1; }
  .state-mastered .step { border-color: #3c8951; background: #245f36; color: #dff9e7; }
  .state-mastered .state-label { color: #71d68d; }
  .state-needs_review .step { border-color: #756025; background: #2b2515; color: #efd270; }
  .state-needs_review .state-label { color: #d9bd62; }
  .recommended { min-height: 108px; padding-top: 18px; padding-bottom: 18px; border-color: #357147; background: linear-gradient(110deg, #17271c, #141915 72%); box-shadow: 0 12px 34px rgba(0, 0, 0, .2); }
  .recommended:hover { border-color: #4a9b61; background: linear-gradient(110deg, #1a2d20, #161c17 72%); }
  .recommended .step { border-color: #4b9a61; background: #255f37; color: #effff3; }
  .recommended .copy strong { font-size: 1.08rem; }
  @media (max-width: 520px) {
    .lesson { grid-template-columns: 34px minmax(0, 1fr) auto; gap: 11px; min-height: 78px; padding: 13px 11px; }
    .step { width: 34px; height: 34px; }
    .copy strong { font-size: .92rem; }
    .action { padding: 7px 3px; font-size: 0; }
    .action svg { width: 18px; height: 18px; }
    .action.primary { padding: 9px 10px; font-size: .72rem; }
    .recommended { min-height: 98px; }
    .meta { font-size: .7rem; }
  }
  @media (prefers-reduced-motion: reduce) { .lesson, .mini-progress span { transition: none; } .lesson:hover { transform: none; } }
</style>
