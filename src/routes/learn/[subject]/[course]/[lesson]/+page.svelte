<script lang="ts">
  // Same full-screen arena as the endgame lessons: dark page, big board, coach panel beside it.
  import '$lib/redesign/tokens.css';
  import Navbar from '$lib/components/Navbar.svelte';
  import PuzzleLesson from '$lib/components/tactics/PuzzleLesson.svelte';

  let { data } = $props();
</script>

<div class="arena-page cc-app s-{data.course.subject}">
  <Navbar showStreakAndProfile={true} mobileTitle={data.lesson.title} mobileBackHref="/learn/{data.course.subject}/{data.course.id}" />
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
</style>
