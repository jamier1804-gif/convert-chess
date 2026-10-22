<script lang="ts">
  import { onMount } from 'svelte';
  import Navbar from '$lib/components/Navbar.svelte';
  import GameCard from '$lib/components/GameCard.svelte';
  import Footer from '$lib/components/Footer.svelte';
  import { GAMES } from '$lib/data/skills';
  import { modeBest } from '$lib/arcade/modeBest';
  import '$lib/styles/theme.css';

  const availableGames = GAMES.filter((game) => game.available);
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
    <h1>Arcade</h1>
    <p>Train one skill at a time, chase a personal best, and jump straight back in whenever you have a few minutes.</p>
  </header>

  <section aria-labelledby="modes-title">
    <div class="section-head">
      <div>
        <span class="section-kicker">Pick your challenge</span>
        <h2 id="modes-title">Choose a game</h2>
      </div>
      <p>Your best score is saved for every mode.</p>
    </div>
    <div class="modes">
      {#each availableGames as game (game.key)}
        <GameCard {game} stat={best[game.key] ?? null} />
      {/each}
    </div>
  </section>

</main>
<Footer />

<style>
  .practice { max-width: 1080px; margin: 0 auto; padding: 34px 24px 64px; font-family: 'Inter', sans-serif; color: #eeeae3; }
  .head { max-width:850px;margin:0 auto;text-align:center; }
  h1 { margin:0;color:#fff;font-size:clamp(2.35rem,5vw,3.35rem);font-weight:950;letter-spacing:-.05em;line-height:1.03; }
  .head p { max-width:640px;margin:12px auto 0;color:#a1a1aa;font-size:1.06rem;line-height:1.55; }
  section { margin-top: 34px; }
  .section-head { display:flex;align-items:flex-end;justify-content:space-between;gap:24px;margin-bottom:14px; }
  .section-kicker { display:block;margin-bottom:3px;color:#6f716a;font-size:.62rem;font-weight:900;letter-spacing:.12em;text-transform:uppercase; }
  h2 { margin: 0; color: #f5f3ee; font-size: 1.25rem;letter-spacing:-.02em; }
  .section-head p { margin:0;color:#77746d;font-size:.76rem; }
  /* Five modes: three across, then two wider cards beneath. */
  .modes { display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 14px; }
  .modes > :global(*) { grid-column: span 2; }
  .modes > :global(:nth-child(4)), .modes > :global(:nth-child(5)) { grid-column: span 3; }
  @media (max-width: 820px) {
    .practice { padding-top:24px; }
    .section-head { align-items:flex-start;flex-direction:column;gap:4px; }
    .modes { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    .modes > :global(*), .modes > :global(:nth-child(4)) { grid-column: span 1; }
    .modes > :global(:nth-child(5)) { grid-column: 1 / -1; }
  }
  @media (max-width: 560px) {
    .practice { padding:16px 14px 48px; }
    .head h1 { font-size:2.1rem; }
    .head p { font-size:.94rem; }
    section { margin-top:26px; }
    .modes { grid-template-columns: minmax(0, 1fr); gap: 10px; }
    .modes > :global(*), .modes > :global(:nth-child(5)) { grid-column: auto; }
  }
</style>
