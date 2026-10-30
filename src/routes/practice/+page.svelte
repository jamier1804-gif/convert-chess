<script lang="ts">
  import { onMount } from 'svelte';
  import Navbar from '$lib/components/Navbar.svelte';
  import GameCard from '$lib/components/GameCard.svelte';
  import Footer from '$lib/components/Footer.svelte';
  import { GAMES } from '$lib/data/skills';
  import { modeBest } from '$lib/arcade/modeBest';
  import '$lib/styles/theme.css';

  // The two best modes lead, as the wide top row.
  const FEATURED = ['safe-or-blunder', 'convert-it'];
  const availableGames = GAMES.filter((game) => game.available).sort(
    (a, b) => rank(a.key) - rank(b.key),
  );
  function rank(key: string) {
    const i = FEATURED.indexOf(key);
    return i === -1 ? FEATURED.length : i;
  }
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
    <span class="eyebrow">Play · improve · repeat</span>
    <h1>Arcade</h1>
    <p>Train one skill at a time, chase a personal best, and jump straight back in whenever you have a few minutes.</p>
  </header>

  <section aria-label="Arcade games">
    <div class="modes">
      {#each availableGames as game (game.key)}
        <GameCard {game} stat={best[game.key] ?? null} />
      {/each}
    </div>
  </section>

</main>
<Footer />

<style>
  .practice { position:relative;isolation:isolate;max-width: 1080px; margin: 0 auto; padding: 42px 24px 72px; font-family: 'Inter', sans-serif; color: #eeeae3; }
  .practice::before{content:'';position:absolute;z-index:-1;top:-130px;left:50%;width:min(900px,100vw);height:520px;transform:translateX(-50%);background:radial-gradient(ellipse,rgba(77,227,255,.055),rgba(98,219,132,.035) 35%,transparent 70%);pointer-events:none}
  .head { max-width:850px;margin:0 auto;text-align:center; }
  .eyebrow{display:inline-flex;margin-bottom:8px;color:#7edc94;font-size:.68rem;font-weight:900;letter-spacing:.13em;text-transform:uppercase}
  h1 { margin:0;color:#f7f8f4;font-size:clamp(2.5rem,5vw,3.55rem);font-weight:950;letter-spacing:-.055em;line-height:1.03;text-shadow:0 1px 0 rgba(255,255,255,.06) }
  .head p { max-width:640px;margin:12px auto 0;color:#a1a1aa;font-size:1.06rem;line-height:1.55; }
  section { margin-top: 34px; }
  /* Five modes: the two featured ones wide on top, then three across. */
  .modes { display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 14px; }
  .modes > :global(*) { grid-column: span 2; }
  .modes > :global(:nth-child(1)), .modes > :global(:nth-child(2)) { grid-column: span 3; }
  @media (max-width: 820px) {
    .practice { padding-top:24px; }
    .modes { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    .modes > :global(*), .modes > :global(:nth-child(1)), .modes > :global(:nth-child(2)) { grid-column: span 1; }
    .modes > :global(:nth-child(5)) { grid-column: 1 / -1; }
  }
  @media (max-width: 560px) {
    .practice { padding:16px 14px 48px; }
    .head h1 { font-size:2.1rem; }
    .head p { font-size:.94rem; }
    section { margin-top:26px; }
    .modes { grid-template-columns: minmax(0, 1fr); gap: 10px; }
    .modes > :global(*), .modes > :global(:nth-child(1)), .modes > :global(:nth-child(2)), .modes > :global(:nth-child(5)) { grid-column: auto; }
  }
</style>
