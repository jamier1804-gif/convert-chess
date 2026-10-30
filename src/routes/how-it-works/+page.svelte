<script lang="ts">
  import { onMount } from 'svelte';
  import Navbar from '$lib/components/Navbar.svelte';
  import Footer from '$lib/components/Footer.svelte';
  import HowItWorksSteps from '$lib/components/HowItWorksSteps.svelte';
  import { track } from '$lib/analytics';
  import '$lib/styles/theme.css';

  onMount(() => track('how_it_works_viewed'));
</script>

<svelte:head>
  <title>How it works — ConvertChess</title>
  <meta name="description" content="How ConvertChess works: pick your Elo tier, learn each endgame skill and pass its Mastery Test against Maia, a human-like chess AI, find your endgame Elo with the adaptive rating test, and keep it sharp in the Arcade." />
</svelte:head>

<Navbar showStreakAndProfile={true} />

<div class="page-root">
  <header class="intro">
    <span class="connect-eyebrow">How it works</span>
    <h1>Knowing a technique isn't the same as being able to play it.</h1>
    <p>ConvertChess is one journey through the endgames each level needs. You learn a technique by playing it, then prove it against Maia, a human-like chess AI that plays like someone at your rating and never throws the game away.</p>
  </header>

  <HowItWorksSteps />

  <section class="opponent">
    <h2>Who you're playing: Maia, not a normal engine</h2>
    <p>The computer side in every Mastery Test, rating test and Arcade game is Maia, a neural network from the <a href="https://www.maiachess.com" target="_blank" rel="noopener">Maia Chess</a> project. It was trained on millions of human games to play the moves a person at your rating would play.</p>
    <p>It never throws its result away. Each move it considers is checked against the endgame tablebase first (or Stockfish in bigger positions), and Maia picks the most human of the moves that hold. Stockfish only checks moves and powers the analysis you see after a round.</p>
  </section>

  <section class="final-cta">
    <a
      class="final-cta-btn"
      href="/"
      on:click={() => track('primary_cta_clicked', { cta: 'start_journey', source: 'how_it_works' })}
    >Start your Journey →</a>
  </section>
  <Footer />
</div>

<style>
  .page-root {
    max-width: 1120px; margin: 0 auto; padding: 0 40px 60px;
    font-family: 'Inter', sans-serif; min-height: 100vh;
  }
  .intro { text-align: center; max-width: 640px; margin: 40px auto 8px; }
  .connect-eyebrow { display: block; margin-bottom: 9px; color: #62db84; font-size: 0.72rem; font-weight: 800; letter-spacing: 0.14em; text-transform: uppercase; }
  .intro h1 { margin: 0 0 10px; color: #f5f3ee; font-size: clamp(1.8rem, 3.6vw, 2.6rem); line-height: 1.1; letter-spacing: -0.03em; font-weight: 950; }
  .intro p { margin: 0; color: #b5b1a8; font-size: 1rem; line-height: 1.55; }

  .opponent { max-width: 640px; margin: 36px auto 0; padding: 22px 24px; border: 1px solid rgba(255,255,255,0.08); border-radius: 14px; background: rgba(255,255,255,0.03); }
  .opponent h2 { margin: 0 0 10px; color: #f5f3ee; font-size: 1.2rem; font-weight: 850; letter-spacing: -0.01em; }
  .opponent p { margin: 0 0 10px; color: #b5b1a8; font-size: 0.95rem; line-height: 1.55; }
  .opponent p:last-child { margin-bottom: 0; }
  .opponent a { color: #62db84; }

  /* ── Final CTA ────────────────────────────────────────────────────────── */
  .final-cta { display: flex; justify-content: center; padding: 32px 0 8px; }
  .final-cta-btn {
    padding: 15px 26px; border-radius: 11px; font-size: 0.96rem; font-weight: 850;
    text-decoration: none; color: #071009; background: #44cc44;
  }
  .final-cta-btn:hover { background: #5ad95a; }

  @media (max-width: 640px) {
    .page-root { padding: 0 16px 40px; }
  }
</style>
