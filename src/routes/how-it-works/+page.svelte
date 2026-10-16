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
  <meta name="description" content="How ConvertChess works: find your endgame level, learn and prove each skill against a perfect opponent, pass level exams, and keep it sharp with a daily workout." />
</svelte:head>

<Navbar showStreakAndProfile={true} backHref="/" backLabel="Home" />

<div class="page-root">
  <header class="intro">
    <span class="connect-eyebrow">How it works</span>
    <h1>Knowing a technique isn't the same as being able to play it.</h1>
    <p>ConvertChess is one journey through the endgames each level needs. You learn a technique by playing it, prove it on positions you haven’t seen, and come back to it before it fades.</p>
  </header>

  <HowItWorksSteps />

  <!-- ── Your own games promo ──────────────────────────────────────────── -->
  <section class="weakness">
    <div class="weakness-copy">
      <span class="connect-eyebrow">Your own games · Premium</span>
      <h2>Replay the endgames you let slip.</h2>
      <p>Connect your Lichess or Chess.com account on your profile. We find the endgames where you were winning, or holding a draw, and let it go. Each one comes back as a round in Convert It or Hold the Draw, from the moment it went wrong. We rescan every three days, so it's always your latest mistakes.</p>
      <a
        class="weakness-cta"
        href="/profile"
        on:click={() => track('my_games_promo_clicked', { source: 'how_it_works' })}
      >Connect your games →</a>
    </div>
  </section>

  <section class="final-cta">
    <a
      class="final-cta-btn"
      href="/onboarding"
      on:click={() => track('primary_cta_clicked', { cta: 'find_my_level', source: 'how_it_works' })}
    >Find my level →</a>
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

  /* ── Your own games promo ────────────────────────────────────────────── */
  .weakness { width: 100%; margin: 32px 0 8px; }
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
