<script lang="ts">
  // Same full-screen arena as the endgame lessons: dark page, big board, coach panel beside it.
  import '$lib/redesign/tokens.css';
  import Navbar from '$lib/components/Navbar.svelte';
  import PuzzleLesson from '$lib/components/tactics/PuzzleLesson.svelte';

  let { data } = $props();
</script>

<div class="arena-page cc-app s-{data.course.subject}">
  <div class="site-nav"><Navbar showStreakAndProfile={true} mobileTitle={data.lesson.title} mobileBackHref="/learn/{data.course.subject}/{data.course.id}" /></div>
  <PuzzleLesson course={data.course} lesson={data.lesson} />
</div>

<style>
  .arena-page { min-height: 100vh; min-height: 100dvh; background: #16241c; display: flex; flex-direction: column; font-family: 'Nunito Variable', sans-serif; }
  /* Desktop: the endgame lessons' shape, a square board with a fixed-width panel against it. */
  @media (min-width: 1001px) {
    .arena-page :global(.stage) { grid-template-columns: auto clamp(440px, calc(100vw - 85vh - 48px), 540px); gap: 0; align-items: stretch; margin: auto; width: fit-content; background: #2c4234; border-radius: 4px; overflow: hidden; }
    .arena-page :global(.board-col) { box-sizing: border-box; width: min(85vh, calc(100vw - 440px)); height: min(85vh, calc(100vw - 440px)); padding: 24px; background: #1e3225; }
    .arena-page :global(.board-col .board-wrap), .arena-page :global(.board-col > *) { width: 100%; }
    .arena-page :global(.stage .panel) { max-height: 85vh; align-content: start; padding: 20px; overflow-y: auto; border: 0; border-radius: 0; background: #1f3326; box-shadow: none; }
  }
  /* The coach's words, one bubble in every player (taught scenes, puzzles, questions) and every size. */
  .arena-page :global(.ask), .arena-page :global(.result) { padding: 14px 15px; border: 1px solid #2b4234; border-radius: 13px; background: #22382a; }
  .arena-page :global(.ask p), .arena-page :global(.result p) { margin: 8px 0 0; color: #eeeae3; font-size: 1.0625rem; line-height: 1.55; }
  .arena-page :global(.ask strong), .arena-page :global(.result strong) { color: #f2f0e9; font-size: 1.0625rem; }
  .arena-page :global(.result strong) { color: #b6eb88; }

  /* Phones: exactly the endgame lessons' shape. No site header, the coach bubble on top, the board full width below it with
     nothing to scroll: the board is sized from what is left after the header and the bubble. */
  @media (max-width: 860px) {
    .arena-page { --panel-h: max(190px, calc(100svh - 118px - 100vw)); --board: min(100vw, calc(100svh - 118px - var(--panel-h))); }
    .site-nav { display: none; }
    .arena-page :global(.stage) { display: flex; flex-direction: column; gap: 0; width: 100%; margin: 0; }
    .arena-page :global(.stage .panel) { order: 1; height: var(--panel-h); padding: 0 12px 8px; gap: 8px; overflow-y: auto; align-content: start; border: 0; background: none; box-shadow: none; overscroll-behavior: contain; }
    .arena-page :global(.stage .panel .count) { display: none; }
    .arena-page :global(.stage .board-col) { order: 2; width: var(--board); margin: 0 auto; }
    .arena-page :global(.stage .board-col .board-wrap), .arena-page :global(.stage .board-col > *) { width: 100%; }
    .arena-page :global(.stage .say p), .arena-page :global(.stage .say .intro p), .arena-page :global(.stage .ask p), .arena-page :global(.stage .result p), .arena-page :global(.stage .ask strong) { font-size: .98rem; line-height: 1.48; }
  }
</style>
