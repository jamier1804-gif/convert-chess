<script lang="ts">
  import { onMount } from 'svelte';
  import Navbar from '$lib/components/Navbar.svelte';
  import GameCard from '$lib/components/GameCard.svelte';
  import Footer from '$lib/components/Footer.svelte';
  import { GAMES } from '$lib/data/skills';
  import { modeBest } from '$lib/arcade/modeBest';
  import '$lib/styles/theme.css';

  let best: Record<string, string | null> = {};

  onMount(() => {
    const refresh = () => { best = Object.fromEntries(GAMES.map((game) => [game.key, modeBest(game.key)])); };
    refresh();
    window.addEventListener('cc-progress-synced', refresh);
    return () => window.removeEventListener('cc-progress-synced', refresh);
  });
</script>

<svelte:head>
  <title>Arcade — ConvertChess</title>
  <meta name="description" content="Play endless chess endgame drills, timed rushes, conversion challenges and defensive games." />
</svelte:head>

<Navbar showStreakAndProfile={true} />

<main class="practice">
  <header class="head">
    <span class="eyebrow">Endless play</span>
    <h1>Arcade</h1>
    <p>Build speed, pattern recognition and high scores in standalone endgame games. Campaign progress lives in your Journey.</p>
  </header>

  <section aria-labelledby="modes-title">
    <h2 id="modes-title">Choose a game</h2>
    <div class="modes">
      {#each GAMES.filter((game) => game.available) as game (game.key)}
        <GameCard {game} stat={best[game.key] ?? null} />
      {/each}
    </div>
  </section>

</main>
<Footer />

<style>
  .practice { max-width: 960px; margin: 0 auto; padding: 0 16px 48px; font-family: 'Inter', sans-serif; color: #eeeae3; }
  .head { padding: 26px 0 10px; }
  .eyebrow { display:block; margin-bottom:6px; color:#62db84; font-size:.68rem; font-weight:900; letter-spacing:.13em; text-transform:uppercase; }
  h1 { margin: 0; color: #f5f3ee; font-size: clamp(1.8rem, 4vw, 2.4rem); letter-spacing: -.03em; }
  .head p { max-width: 62ch; margin: 8px 0 0; color: #a8a49c; font-size: .92rem; line-height: 1.5; }
  section { margin-top: 26px; }
  h2 { margin: 0 0 12px; color: #f5f3ee; font-size: 1.15rem; }
  /* Five modes: three across, then two wider cards beneath. */
  .modes { display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 14px; }
  .modes > :global(*) { grid-column: span 2; }
  .modes > :global(:nth-child(4)), .modes > :global(:nth-child(5)) { grid-column: span 3; }
  @media (max-width: 820px) {
    .modes { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    .modes > :global(*), .modes > :global(:nth-child(4)) { grid-column: span 1; }
    .modes > :global(:nth-child(5)) { grid-column: 1 / -1; }
  }
  @media (max-width: 560px) {
    .modes { grid-template-columns: minmax(0, 1fr); gap: 10px; }
    .modes > :global(*), .modes > :global(:nth-child(5)) { grid-column: auto; }
  }
</style>
