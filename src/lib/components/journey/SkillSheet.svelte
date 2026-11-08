<script lang="ts">
  import { createEventDispatcher, onMount, tick } from 'svelte';
  import { showFeaturePaywall } from '$lib/stores/paywall';
  import type { JourneySkill } from '$lib/journey/journey';

  export let skill: JourneySkill;
  export let anchor: HTMLButtonElement;
  /** Catalogue info per `${courseId}.${lessonId}`. */
  export let lessonInfo: Record<string, { title: string; isFree: boolean }>;
  export let hasPremium: boolean;
  export let locked = false;
  export let lockedReason: string | null = null;

  const dispatch = createEventDispatcher<{ close: void }>();
  let popover: HTMLDivElement;
  let returnFocus: HTMLElement | null = null;
  let popoverStyle = '';
  let placement: 'above' | 'below' = 'below';

  $: status = skill.status;
  $: lessonsComplete = status.lessonsTotal > 0 && status.lessonsDone >= status.lessonsTotal;
  $: openLesson = skill.lessons.find((lesson) => !lesson.done) ?? skill.lessons[0];
  $: lessonLocked = !!openLesson && !hasPremium && !lessonInfo[`${openLesson.courseId}.${openLesson.lessonId}`]?.isFree;
  $: masteryNext = status.measurable && (lessonsComplete || status.state === 'mastered' || status.state === 'needs_review');
  $: primaryHref = masteryNext ? `/practice/skill/${skill.id}` : openLesson?.href ?? skill.href;
  $: primaryLabel = status.state === 'mastered' || status.state === 'needs_review'
    ? 'Review Skill'
    : masteryNext
      ? 'Take Mastery Test'
      : status.lessonsDone > 0 || status.state === 'learning'
        ? 'Continue Lesson'
        : 'Start Lesson';
  $: showPro = !masteryNext && lessonLocked;

  function place() {
    if (!popover || typeof window === 'undefined') return;
    const gap = 14;
    const edge = 12;
    const width = Math.min(328, window.innerWidth - edge * 2);
    const height = popover.offsetHeight;
    const rect = anchor.getBoundingClientRect();
    const anchorCenter = rect.left + rect.width / 2;
    const left = Math.max(edge, Math.min(window.innerWidth - width - edge, anchorCenter - width / 2));
    placement = rect.top >= height + gap + edge ? 'above' : 'below';
    const wantedTop = placement === 'above' ? rect.top - height - gap : rect.bottom + gap;
    const top = Math.max(edge, Math.min(window.innerHeight - height - edge, wantedTop));
    const arrowLeft = Math.max(22, Math.min(width - 22, anchorCenter - left));
    popoverStyle = `left:${left}px;top:${top}px;width:${width}px;--arrow-left:${arrowLeft}px`;
  }

  function activate(event: MouseEvent) {
    if (!showPro) return;
    event.preventDefault();
    dispatch('close');
    showFeaturePaywall('premium_lesson');
  }

  function onKey(event: KeyboardEvent) {
    if (event.key === 'Escape') dispatch('close');
  }

  onMount(() => {
    returnFocus = document.activeElement as HTMLElement | null;
    void tick().then(() => { place(); popover?.focus(); });
    return () => returnFocus?.focus();
  });
</script>

<svelte:window on:keydown={onKey} on:resize={place} on:scroll={place} />

<!-- svelte-ignore a11y_click_events_have_key_events a11y_no_static_element_interactions -->
<div class="dismiss-layer" on:click={() => dispatch('close')}></div>
<div class="popover {placement}" role="dialog" aria-labelledby="skill-popover-title" tabindex="-1" bind:this={popover} style={popoverStyle}>
  <button type="button" class="close" aria-label="Close" on:click={() => dispatch('close')}>×</button>
  <h2 id="skill-popover-title">{skill.name}</h2>
  {#if locked}
    <div class="unlock"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></svg><p>{lockedReason ?? 'Complete the previous skill to unlock.'}</p></div>
  {:else}
    <a class="primary" class:locked={showPro} href={primaryHref} on:click={activate}>
      <span>{primaryLabel}</span>
      {#if showPro}<span class="pro"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></svg>Premium</span>{/if}
      <svg class="arrow" viewBox="0 0 24 24" aria-hidden="true"><polyline points="9 6 15 12 9 18"/></svg>
    </a>
  {/if}
  {#if status.measurable && !masteryNext}
    <a class="mastery-link" href={`/practice/skill/${skill.id}`}>Take Mastery Test →</a>
  {/if}
</div>

<style>
  .dismiss-layer { position: fixed; inset: 0; z-index: 60; background: transparent; }
  .popover {
    position: fixed; z-index: 61; box-sizing: border-box; padding: 16px;
    border: 1px solid #324d39; border-radius: 16px; background: #1f3326; color: #eeeae3;
    box-shadow: 0 18px 52px rgba(0,0,0,.52), 0 2px 8px rgba(0,0,0,.35);
    font-family: 'Nunito Variable',-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;
    animation: appear .14s cubic-bezier(.2,.8,.2,1); outline: none;
  }
  .popover::before { content:''; position:absolute; left:var(--arrow-left); width:14px; height:14px; border:inherit; background:#1f3326; transform:translateX(-50%) rotate(45deg); }
  .popover.above::before { bottom:-8px; border-left:0; border-top:0; }
  .popover.below::before { top:-8px; border-right:0; border-bottom:0; }
  h2 { margin: 0 32px 14px 0; color: #f5f3ee; font-size: 1.12rem; line-height: 1.2; letter-spacing: -.02em; }
  .close { position:absolute; top:8px; right:8px; display:grid; place-items:center; width:30px; height:30px; padding:0; border:0; border-radius:9px; background:transparent; color:#6b8c70; font:inherit; font-size:1.25rem; cursor:pointer; }
  .close:hover { background:#2b4234; color:#eeeae3; }
  .primary { display:flex; align-items:center; justify-content:center; gap:8px; min-height:46px; padding:0 13px; border-radius:12px; background:#b6eb88; color:#1e3225; font-size:.88rem; font-weight:950; text-decoration:none; box-shadow:0 3px 0 #2b7a45; }
  .primary:active { transform:translateY(1px); box-shadow:0 2px 0 #2b7a45; }
  .primary.locked { background:#2b4234; color:#eeeae3; box-shadow:0 3px 0 #1c2d22; }
  .primary > span:first-child { flex:1; text-align:center; }
  .unlock{display:flex;align-items:center;gap:10px;padding:11px 12px;border:1px solid #2b4234;border-radius:12px;background:#1c2d22}.unlock>svg{flex:none;width:20px;height:20px;fill:none;stroke:#6a8b6f;stroke-width:2}.unlock p{margin:0;color:#aaa69e;font-size:.82rem;font-weight:700;line-height:1.35}
  .pro { display:inline-flex; align-items:center; gap:3px; padding:3px 7px; border:1px solid #6b5518; border-radius:999px; color:#f0c95a; font-size:.62rem; letter-spacing:.05em; text-transform:uppercase; }
  .pro svg { width:11px; height:11px; fill:none; stroke:currentColor; stroke-width:2.2; stroke-linecap:round; stroke-linejoin:round; }
  .arrow { flex:none; width:15px; height:15px; fill:none; stroke:currentColor; stroke-width:3; stroke-linecap:round; stroke-linejoin:round; }
  .mastery-link { display:block; margin-top:12px; color:#b6eb88; font-size:.83rem; font-weight:800; text-align:center; text-decoration:none; }
  .mastery-link:focus-visible,.primary:focus-visible,.close:focus-visible { outline:2px solid #f5f3ee; outline-offset:3px; }
  @keyframes appear { from { opacity:0; transform:translateY(4px) scale(.98); } }
  @media(max-width:520px){.popover{padding:14px}h2{font-size:1.04rem;margin-bottom:12px}}
  @media(prefers-reduced-motion:reduce){.popover{animation:none}}
</style>
