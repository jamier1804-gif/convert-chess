<script lang="ts">
  import { createEventDispatcher, onMount, tick } from 'svelte';
  import { MASTERY_RULES } from '$lib/journey/config';
  import { SKILL_STATE_LABEL } from '$lib/journey/mastery';
  import type { JourneySkill } from '$lib/journey/journey';
  import type { Level } from '$lib/levels';

  export let skill: JourneySkill;
  export let level: Level;
  /** Catalogue info per `${courseId}.${lessonId}`. */
  export let lessonInfo: Record<string, { title: string; isFree: boolean }>;
  export let hasPremium: boolean;

  const dispatch = createEventDispatcher<{ close: void }>();
  let sheet: HTMLDivElement;
  let returnFocus: HTMLElement | null = null;

  $: status = skill.status;
  $: canOpen = (lessonId: string, courseId: string) => hasPremium || !!lessonInfo[`${courseId}.${lessonId}`]?.isFree;
  $: open = skill.lessons.find((lesson) => !lesson.done) ?? skill.lessons[0];
  $: openLocked = open ? !canOpen(open.lessonId, open.courseId) : false;
  // Once the lessons are done, proving the skill is the next step.
  $: proveFirst = status.measurable && status.lessonsTotal > 0 && status.lessonsDone >= status.lessonsTotal && status.state !== 'mastered';
  $: primaryLabel = !open
    ? 'Open'
    : openLocked
      ? 'See the Premium lesson'
      : status.state === 'needs_review'
        ? 'Review the lesson'
        : status.lessonsDone >= status.lessonsTotal
          ? 'Replay the lesson'
          : status.lessonsDone > 0 || status.state === 'learning'
            ? 'Continue learning'
            : 'Start lesson';
  $: proof = !status.measurable
    ? 'Practice positions for this skill are still being built, so it can’t be proved yet. Finish its lessons to mark it practised.'
    : status.state === 'mastered'
      ? `Proved on ${status.distinctSolved} different positions.`
      : status.state === 'needs_review'
        ? 'Recent attempts have slipped. A quick review will bring it back.'
        : `Prove it on ${MASTERY_RULES.distinctPositionsToMaster} different positions to master it. Solved so far: ${Math.min(status.distinctSolved, MASTERY_RULES.distinctPositionsToMaster)}.`;

  function onKey(event: KeyboardEvent) {
    if (event.key === 'Escape') dispatch('close');
  }

  onMount(() => {
    returnFocus = document.activeElement as HTMLElement | null;
    void tick().then(() => sheet?.focus());
    return () => returnFocus?.focus();
  });
</script>

<svelte:window on:keydown={onKey} />

<!-- svelte-ignore a11y_click_events_have_key_events a11y_no_static_element_interactions -->
<div class="backdrop" on:click={() => dispatch('close')}></div>
<div class="sheet" role="dialog" aria-modal="true" aria-labelledby="skill-sheet-title" tabindex="-1" bind:this={sheet}>
  <div class="grab" aria-hidden="true"></div>
  <header>
    <span class="eyebrow">{level.label} ELO · {level.name}</span>
    <h2 id="skill-sheet-title">{skill.name}</h2>
    <span class="state state-{status.state}">{SKILL_STATE_LABEL[status.state]}</span>
  </header>

  <p class="proof">{proof}</p>

  <ol class="lessons">
    {#each skill.lessons as lesson, i}
      {@const info = lessonInfo[`${lesson.courseId}.${lesson.lessonId}`]}
      {@const locked = !canOpen(lesson.lessonId, lesson.courseId)}
      <li>
        <a href={lesson.href} class:done={lesson.done}>
          <span class="tick" aria-hidden="true">{#if lesson.done}<svg viewBox="0 0 24 24"><polyline points="5 12.5 10 17 19 7" /></svg>{:else}{i + 1}{/if}</span>
          <span class="lesson-title">{info?.title ?? lesson.lessonId}</span>
          {#if lesson.done}<span class="sr">(finished)</span>{/if}
          {#if locked}<span class="premium">Premium</span>{/if}
        </a>
      </li>
    {/each}
  </ol>

  {#if proveFirst}
    <a class="primary" href={`/practice/skill/${skill.id}`}>Prove it</a>
  {:else if open}
    <a class="primary" href={open.href}>{primaryLabel}</a>
  {/if}
  {#if openLocked}
    <p class="note">This lesson is part of Premium. You can still take {level.challengeName ?? `the ${level.label} ELO challenge`} and open any free lesson.</p>
  {/if}
  {#if status.measurable && !proveFirst}
    <a class="prove" href={`/practice/skill/${skill.id}`}>
      <strong>Prove it</strong>
      <span>{status.state === 'mastered' ? 'Keep it sharp on fresh positions' : `Win positions against a perfect opponent (${Math.min(status.distinctSolved, MASTERY_RULES.distinctPositionsToMaster)}/${MASTERY_RULES.distinctPositionsToMaster} proved)`}</span>
    </a>
  {/if}
  {#if level.examLive && status.measurable}
    <a class="secondary" href={`/levels/${level.id}/exam`}>Already know it? Take {level.challengeName ?? `the ${level.label} ELO challenge`}</a>
  {/if}
  <button type="button" class="close" on:click={() => dispatch('close')}>Close</button>
</div>

<style>
  .backdrop { position: fixed; inset: 0; z-index: 60; background: rgba(5, 5, 4, .66); animation: fade .15s ease; }
  .sheet {
    position: fixed; z-index: 61; left: 50%; bottom: 0; width: min(100%, 460px); max-height: 86vh; overflow-y: auto;
    padding: 10px 20px calc(18px + env(safe-area-inset-bottom)); box-sizing: border-box;
    border: 1px solid #2c2a25; border-bottom: 0; border-radius: 22px 22px 0 0; background: #151410; color: #eeeae3;
    transform: translateX(-50%); animation: rise .22s cubic-bezier(.2, .8, .2, 1); outline: none;
  }
  @media (min-width: 720px) {
    .sheet { top: 50%; bottom: auto; border-bottom: 1px solid #2c2a25; border-radius: 20px; transform: translate(-50%, -50%); animation: pop .18s ease; padding-bottom: 18px; }
    .grab { display: none; }
  }
  .grab { width: 40px; height: 4px; margin: 0 auto 12px; border-radius: 4px; background: #3a3832; }
  header { display: flex; flex-direction: column; align-items: flex-start; gap: 6px; }
  .eyebrow { color: #8f8b84; font-size: .7rem; font-weight: 800; letter-spacing: .1em; text-transform: uppercase; }
  h2 { margin: 0; font-size: 1.45rem; line-height: 1.1; letter-spacing: -.02em; color: #f5f3ee; }
  .state { padding: 3px 10px; border-radius: 999px; font-size: .72rem; font-weight: 900; background: #24221e; color: #b7b2a9; }
  .state-learning, .state-practising { background: #1c3a26; color: #cfeedd; }
  .state-mastered { background: #62db84; color: #07150a; }
  .state-needs_review { background: #3a3016; color: #f6e7b8; }
  .proof { margin: 12px 0 14px; color: #b5b1a8; font-size: .88rem; line-height: 1.5; }
  .lessons { list-style: none; margin: 0 0 16px; padding: 0; display: flex; flex-direction: column; gap: 6px; }
  .lessons a { display: flex; align-items: center; gap: 10px; padding: 10px 12px; border: 1px solid #2c2a25; border-radius: 12px; color: #eeeae3; text-decoration: none; font-size: .9rem; font-weight: 700; }
  .lessons a:hover { border-color: #3d3a33; background: #1b1a17; }
  .lessons a:focus-visible { outline: 2px solid #f5f3ee; outline-offset: 2px; }
  .tick { display: grid; place-items: center; flex: none; width: 24px; height: 24px; border-radius: 8px; background: #24221e; color: #8f8b84; font-size: .75rem; font-weight: 900; }
  .done .tick { background: #62db84; }
  .tick svg { width: 14px; height: 14px; fill: none; stroke: #07150a; stroke-width: 3.2; stroke-linecap: round; stroke-linejoin: round; }
  .lesson-title { flex: 1; }
  .premium { padding: 1px 7px; border-radius: 999px; border: 1px solid #5c4a17; color: #f2c94c; font-size: .66rem; font-weight: 900; }
  .sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); }
  .primary { display: block; padding: 14px; border-radius: 14px; background: #62db84; color: #07150a; font-weight: 950; font-size: 1rem; text-align: center; text-decoration: none; box-shadow: 0 4px 0 #2b7a45; }
  .primary:active { transform: translateY(2px); box-shadow: 0 2px 0 #2b7a45; }
  .primary:focus-visible, .secondary:focus-visible, .close:focus-visible { outline: 2px solid #f5f3ee; outline-offset: 3px; }
  .prove { display: flex; flex-direction: column; gap: 2px; margin-top: 10px; padding: 12px 14px; border: 1px solid #2d6b3d; border-radius: 14px; background: #111a13; color: #eeeae3; text-decoration: none; }
  .prove strong { color: #8ce8a6; }
  .prove span { color: #a8a49c; font-size: .82rem; }
  .prove:hover { background: #142018; }
  .prove:focus-visible { outline: 2px solid #f5f3ee; outline-offset: 3px; }
  .note { margin: 10px 2px 0; color: #a8a49c; font-size: .8rem; line-height: 1.45; }
  .secondary { display: block; margin-top: 12px; color: #62db84; font-size: .86rem; font-weight: 800; text-align: center; text-decoration: none; }
  .secondary:hover { text-decoration: underline; }
  .close { display: block; width: 100%; margin-top: 10px; padding: 10px; border: 0; background: none; color: #8f8b84; font: inherit; font-weight: 800; cursor: pointer; }
  @keyframes fade { from { opacity: 0; } }
  @keyframes rise { from { transform: translate(-50%, 30px); opacity: 0; } }
  @keyframes pop { from { transform: translate(-50%, -48%) scale(.97); opacity: 0; } }
  @media (prefers-reduced-motion: reduce) { .backdrop, .sheet { animation: none; } }
</style>
