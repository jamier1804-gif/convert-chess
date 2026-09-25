<script lang="ts">
  import { onMount } from 'svelte';
  import Navbar from '$lib/components/Navbar.svelte';
  import HowItWorksSteps from '$lib/components/HowItWorksSteps.svelte';
  import MiniBoard from '$lib/components/MiniBoard.svelte';
  import { track } from '$lib/analytics';
  import '$lib/styles/theme.css';

  onMount(() => track('how_it_works_viewed'));
</script>

<svelte:head>
  <title>How it works — ConvertChess</title>
  <meta name="description" content="Learn a technique, test it without guidance, then prove you can play it against an engine that fights back — the ConvertChess training loop, explained." />
</svelte:head>

<Navbar showStreakAndProfile={true} backHref="/" backLabel="Home" />

<div class="page-root">
  <header class="intro">
    <span class="connect-eyebrow">How it works</span>
    <h1>Knowing a technique isn't the same as being able to play it.</h1>
    <p>You learn the technique through the courses, practise it under pressure in the training games, then your profile tells you exactly what to work on next.</p>
  </header>

  <HowItWorksSteps />

  <!-- ── Product demo: Convert It / Hold the Draw ─────────────────────── -->
  <section class="demo">
    <div class="demo-card">
      <MiniBoard fen="3K4/3P1k2/8/8/8/8/4R3/2r5 w - - 0 1" size={200} />
      <div class="demo-copy">
        <span class="demo-label" style="color:#fb923c">Convert It</span>
        <h2>Knowing the technique isn't enough. You have to convert it.</h2>
        <p>This position is winning. You still have to finish the game — against full-strength Stockfish, with a move and time budget. One careless move and the advantage is gone.</p>
      </div>
    </div>
    <div class="demo-card reverse">
      <div class="demo-copy">
        <span class="demo-label" style="color:#60a5fa">Hold the Draw</span>
        <h2>The position looks lost. The tablebase says draw. Survive.</h2>
        <p>Here White has only a king against king, bishop and pawn — the engine's shallow eval screams "lost." The tablebase disagrees: this is a known drawn fortress. Find the accurate defence and hold it.</p>
      </div>
      <MiniBoard fen="8/8/8/2b5/6k1/7p/8/6K1 w - - 0 1" size={200} />
    </div>
  </section>

  <!-- ── Weakness diagnosis promo ──────────────────────────────────────── -->
  <section class="weakness">
    <div class="weakness-copy">
      <span class="connect-eyebrow">Personalised training</span>
      <h2>Train what you're actually bad at.</h2>
      <p>Every test and pressure-mode run feeds your profile. ConvertChess tracks your accuracy across pawn, rook, minor-piece and queen endings, finds your weakest technique, and builds a training pack to fix it — no guessing about what to practise next.</p>
      <a
        class="weakness-cta"
        href="/profile"
        on:click={() => track('recommendation_viewed', { source: 'how_it_works' })}
      >See your weakest endgame →</a>
    </div>
  </section>

  <section class="final-cta">
    <a
      class="final-cta-btn"
      href="/#practice"
      on:click={() => track('primary_cta_clicked', { cta: 'start_training', source: 'how_it_works' })}
    >Start training free →</a>
  </section>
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

  /* ── Product demo ────────────────────────────────────────────────────── */
  .demo { width: 100%; margin: 8px 0 32px; display: flex; flex-direction: column; gap: 18px; }
  .demo-card {
    display: flex; align-items: center; gap: 28px; padding: 24px;
    border-radius: 18px; border: 1px solid #24221f; background: linear-gradient(158deg, #171613, #121110);
  }
  .demo-card.reverse { flex-direction: row-reverse; }
  .demo-copy { min-width: 0; flex: 1; }
  .demo-label { display: block; margin-bottom: 8px; font-size: 0.72rem; font-weight: 800; letter-spacing: 0.14em; text-transform: uppercase; }
  .demo-copy h2 { margin: 0 0 8px; font-size: 1.25rem; font-weight: 900; color: #f2f0ec; letter-spacing: -0.01em; line-height: 1.25; }
  .demo-copy p { margin: 0; color: #9a9791; font-size: 0.9rem; line-height: 1.55; }
  @media (max-width: 700px) {
    .demo-card, .demo-card.reverse { flex-direction: column; text-align: center; }
  }

  /* ── Weakness diagnosis promo ────────────────────────────────────────── */
  .weakness { width: 100%; margin: 24px 0 8px; }
  .weakness-copy {
    max-width: 640px; margin: 0 auto; text-align: center; padding: 32px 28px;
    border-radius: 18px; border: 1px solid #24221f; background: linear-gradient(158deg, #171613, #121110);
  }
  .weakness-copy h2 { margin: 8px 0 12px; font-size: 1.5rem; font-weight: 900; color: #f2f0ec; letter-spacing: -0.02em; }
  .weakness-copy p { margin: 0 0 18px; color: #9a9791; font-size: 0.94rem; line-height: 1.6; }
  .weakness-cta { color: #62db84; font-weight: 800; text-decoration: none; font-size: 0.92rem; }
  .weakness-cta:hover { text-decoration: underline; }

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
