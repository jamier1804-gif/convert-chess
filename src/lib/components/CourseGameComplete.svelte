<script lang="ts">
  import { createEventDispatcher } from 'svelte';
  // Shown when a player has solved every position of a course in a game.
  // One clear next step: back to the course.
  export let game = '';
  export let course = '';
  export let total = 0;
  export let backHref = '/';
  export let accent = '#b6eb88';
  /** What the player did to each position: solved, converted, held. */
  export let verb = 'solved';
  /** Quit part-way: show how far the player got, with a way back into the game. */
  export let partial = false;
  export let done = 0;
  const dispatch = createEventDispatcher<{ keep: void }>();
</script>

<div class="done" style={`--accent:${accent}`} role="status">
  <div class="card">
    {#if partial}
      <span class="mark" aria-hidden="true">{done}</span>
      <h1>{done} of {total} {verb}</h1>
      <p>Your progress in {course} is saved. The rest are waiting whenever you come back.</p>
      <a class="back" href={backHref} data-sveltekit-reload>Back to the course →</a>
      <a class="home" href="/" data-sveltekit-reload>Home</a>
      <button type="button" class="keep" on:click={() => dispatch('keep')}>Keep playing</button>
    {:else}
    <span class="mark" aria-hidden="true">✓&#xFE0E;</span>
    <h1>{game} cleared</h1>
    <p>You {verb} all {total} {total === 1 ? 'position' : 'positions'} in {course}.</p>
    <a class="back" href={backHref} data-sveltekit-reload>Back to the course →</a>
    {/if}
  </div>
</div>

<style>
  .done { position: fixed; inset: 0; z-index: 60; display: grid; place-items: center; padding: 20px; background: rgba(19, 31, 25, .86); backdrop-filter: blur(3px); font-family: 'Nunito Variable', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; }
  .card { width: min(100%, 420px); padding: 32px 28px 28px; border-radius: 22px; border: 1px solid #294132; background: #1f3326; text-align: center; box-shadow: 0 24px 80px rgba(0, 0, 0, .55); }
  .mark { display: grid; place-items: center; width: 64px; height: 64px; margin: 0 auto 18px; border-radius: 50%; background: color-mix(in srgb, var(--accent) 16%, transparent); border: 1px solid color-mix(in srgb, var(--accent) 45%, transparent); color: var(--accent); font-size: 1.9rem; font-weight: 900; }
  h1 { margin: 0 0 10px; color: #fff; font-size: 1.6rem; font-weight: 850; letter-spacing: -.02em; }
  p { margin: 0 0 24px; color: #a9a59d; font-size: 1rem; line-height: 1.5; }
  .back { display: block; padding: 14px 16px; border-radius: 12px; background: #b6eb88; color: #1e3225; font-weight: 900; text-decoration: none; box-shadow: 0 4px 0 #2b7a45; }
  .home { display: block; margin-top: 10px; padding: 12px 16px; border: 1px solid #2c4234; border-radius: 12px; color: #d8d5cd; font-weight: 800; text-decoration: none; }
  .home:hover { border-color: #406647; color: #fff; }
  .keep { display: block; width: 100%; margin-top: 10px; padding: 12px 16px; border: 0; border-radius: 12px; background: none; color: #a9a59d; font: inherit; font-weight: 800; cursor: pointer; }
  .keep:hover { color: #fff; }
  .back:active { transform: translateY(2px); box-shadow: 0 2px 0 #2b7a45; }
</style>
