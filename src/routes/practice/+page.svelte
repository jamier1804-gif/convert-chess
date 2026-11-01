<script lang="ts">
  import { onMount } from 'svelte';
  import Navbar from '$lib/components/Navbar.svelte';
  import GameCard from '$lib/components/GameCard.svelte';
  import Footer from '$lib/components/Footer.svelte';
  import { GAMES } from '$lib/data/skills';
  import { modeBest } from '$lib/arcade/modeBest';
  import { LADDER_LEVELS, currentLevel, isCleared, isLadderMode, placementLevel, readLadder, type LadderLevel } from '$lib/arcade/ladder';
  import { latestEstimate } from '$lib/journey/estimateStore';
  import { track } from '$lib/analytics';
  import { promptSignup } from '$lib/signupPrompt';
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
  let ladders: Record<string, { cleared: LadderLevel[]; current: LadderLevel }> = {};
  $: clearedTotal = Object.values(ladders).reduce((sum, ladder) => sum + ladder.cleared.length, 0);
  $: levelsTotal = Object.keys(ladders).length * LADDER_LEVELS.length;

  onMount(() => {
    const refresh = () => {
      best = Object.fromEntries(GAMES.map((game) => [game.key, modeBest(game.key)]));
      const progress = readLadder();
      const placement = placementLevel(latestEstimate());
      ladders = Object.fromEntries(GAMES.filter((game) => isLadderMode(game.key)).map((game) => {
        const mode = game.key as Parameters<typeof currentLevel>[1];
        return [game.key, {
          cleared: LADDER_LEVELS.filter((level) => isCleared(progress, mode, level)),
          current: currentLevel(progress, mode, placement),
        }];
      }));
    };
    refresh();
    // A guest back with Arcade levels cleared on this device only: offer to keep them, once per visit.
    try {
      if (!sessionStorage.getItem('cc_arcade_seen')) {
        sessionStorage.setItem('cc_arcade_seen', '1');
        if (Object.values(ladders).some((ladder) => ladder.cleared.length)) promptSignup('welcome-back', 'return_visit_arcade', { delayMs: 3000 });
      }
    } catch { /* storage unavailable */ }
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
  <header class="head cc-rise">
    <h1>Arcade</h1>
    <p>Every game has six levels, from 1000 to 2000+. Clear a level to unlock the next one.</p>
    {#if levelsTotal}
      <p class="climb"><strong>{clearedTotal} of {levelsTotal}</strong> levels cleared</p>
    {/if}
  </header>

  <section aria-label="Arcade games">
    <div class="modes">
      {#each availableGames as game, i (game.key)}
        <div class="card-in cc-rise" style={`--i: ${i + 1}`}><GameCard {game} stat={best[game.key] ?? null} ladder={ladders[game.key] ?? null} /></div>
      {/each}
    </div>
  </section>

  <!-- The Elo test lives here, as an Arcade challenge, rather than as the
       front door: most visitors didn't finish it, and beginners found it a wall. -->
  <a class="elo-test cc-rise" style="--i: 6" href="/rating-test" on:click={() => track('rating_test_cta_clicked', { from: 'arcade' })}>
    <span class="elo-icon" aria-hidden="true">⚡</span>
    <span class="elo-copy">
      <strong>Endgame Elo Test</strong>
      <small>Ten quick rounds that adapt to you. Find your endgame Elo in about 3 minutes.</small>
    </span>
    <span class="elo-go">Take the test →</span>
  </a>

</main>
<Footer />

<style>
  .practice { position:relative;isolation:isolate;max-width: 1080px; margin: 0 auto; padding: 42px 24px 72px; font-family: 'Inter', sans-serif; color: #eeeae3; }
  .practice::before{content:'';position:absolute;z-index:-1;top:-130px;left:50%;width:min(900px,100vw);height:520px;transform:translateX(-50%);background:radial-gradient(ellipse,rgba(77,227,255,.055),rgba(98,219,132,.035) 35%,transparent 70%);pointer-events:none}
  .head { max-width:850px;margin:0 auto;text-align:center; }
  h1 { margin:0;color:#f7f8f4;font-size:clamp(2.5rem,5vw,3.55rem);font-weight:950;letter-spacing:-.055em;line-height:1.03;text-shadow:0 1px 0 rgba(255,255,255,.06) }
  .head p { max-width:640px;margin:12px auto 0;color:#a1a1aa;font-size:1.06rem;line-height:1.55; }
  .climb { display: inline-block; margin: 14px auto 0 !important; padding: 7px 13px; border: 1px solid rgba(98,219,132,.3); border-radius: 999px; background: rgba(98,219,132,.07); color: #b9e8c5 !important; font-size: .88rem !important; }
  .climb strong { color: #fff; }
  section { margin-top: 34px; }
  .elo-test { display: flex; align-items: center; gap: 16px; margin-top: 14px; padding: 18px 22px; border: 1px solid #2b2925; border-radius: 20px; background: radial-gradient(120% 120% at 0% 0%, rgba(98,219,132,.1), transparent 55%), linear-gradient(158deg, #1d1c19, #151310); color: inherit; text-decoration: none; transition: border-color .2s, transform .2s; }
  .elo-test:hover { border-color: rgba(98,219,132,.5); transform: translateY(-2px); }
  .elo-icon { display: grid; width: 44px; height: 44px; flex: none; place-items: center; border-radius: 12px; background: rgba(98,219,132,.12); font-size: 1.2rem; }
  .elo-copy { display: flex; min-width: 0; flex: 1; flex-direction: column; gap: 3px; }
  .elo-copy strong { color: #f5f3ee; font-size: 1.05rem; }
  .elo-copy small { color: #aeaaa1; font-size: .86rem; line-height: 1.4; }
  .elo-go { flex: none; padding: 9px 13px; border: 1px solid rgba(98,219,132,.35); border-radius: 9px; background: rgba(98,219,132,.09); color: #8ce8a5; font-size: .83rem; font-weight: 800; }
  @media (max-width: 560px) { .elo-test { flex-wrap: wrap; gap: 12px; padding: 14px; border-radius: 14px; } .elo-go { width: 100%; text-align: center; } }
  /* Five modes: the two featured ones wide on top, then three across. */
  .modes { display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 14px; }
  .modes > :global(*) { grid-column: span 2; }
  /* The entrance-animation wrapper: the card still fills its grid cell. */
  .card-in { display: flex; min-width: 0; }
  .card-in > :global(*) { flex: 1; }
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
