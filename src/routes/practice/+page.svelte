<script lang="ts">
  import { onMount } from 'svelte';
  import Navbar from '$lib/components/Navbar.svelte';
  import GameCard from '$lib/components/GameCard.svelte';
  import DailyCard from '$lib/components/DailyCard.svelte';
  import Footer from '$lib/components/Footer.svelte';
  import { GAMES } from '$lib/data/skills';
  import { modeBest } from '$lib/arcade/modeBest';
  import { LADDER_LEVELS, currentLevel, isCleared, isLadderMode, placementLevel, readLadder, type LadderLevel } from '$lib/arcade/ladder';
  import { latestEstimate } from '$lib/journey/estimateStore';
  import { track } from '$lib/analytics';
  import { promptSignup } from '$lib/signupPrompt';
  import EndgameProgress from '$lib/components/journey/EndgameProgress.svelte';
  import { authLoading, currentUser } from '$lib/stores/auth';
  import { fetchServerJourney } from '$lib/journey/loader';
  import { loadJourneyProfile } from '$lib/journey/profileStore';
  import { estimateEndgameElo, estimateHistory, historyChange, type EndgameEstimate } from '$lib/journey/estimate';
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
  // The same Elo bar as the homepage, above the Elo test that measures it.
  let estimate: EndgameEstimate | null = null;
  let eloChange: number | null = null;
  let eloReady = false;
  const NO_TOTALS = { lessonsDone: 0, lessons: 0, mastered: 0, skills: 0, cleared: 0, chaptersWithContent: 0 };

  async function loadElo() {
    const [server, profile] = await Promise.all([fetchServerJourney(), loadJourneyProfile(!!$currentUser).catch(() => null)]);
    const inputs = { evidence: server.evidence, exams: server.exams, tests: server.tests, ratingValue: profile?.ratingValue ?? null };
    estimate = estimateEndgameElo(inputs);
    eloChange = historyChange(estimateHistory(inputs));
    eloReady = true;
  }

  onMount(() => {
    let eloLoaded = false;
    const stopAuth = authLoading.subscribe((loading) => {
      if (loading || eloLoaded) return;
      eloLoaded = true;
      void loadElo();
    });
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
    return () => { stopAuth(); window.removeEventListener('cc-progress-synced', refresh); };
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

  </header>

  <div class="cc-rise" style="--i: 1"><DailyCard from="arcade" /></div>

  <div class="elo cc-rise" style="--i: 1">
    <EndgameProgress compact {estimate} change={eloChange} totals={NO_TOTALS} ready={eloReady} />
    <a class="elo-btn" href="/rating-test" on:click={() => track('rating_test_cta_clicked', { from: 'arcade' })}>{estimate ? 'Retake the Endgame Elo test' : 'Take the Endgame Elo test'} →</a>
  </div>

  <section aria-label="Arcade games">
    <div class="modes">
      {#each availableGames as game, i (game.key)}
        <div class="card-in cc-rise" style={`--i: ${i + 1}`}><GameCard {game} stat={game.key === 'countdown' ? best[game.key] ?? null : null} ladder={ladders[game.key] ?? null} /></div>
      {/each}
    </div>
  </section>


</main>
<Footer />

<style>
  .practice { position:relative;isolation:isolate;max-width: 1080px; margin: 0 auto; padding: 42px 24px 72px; font-family: 'Inter', sans-serif; color: #eeeae3; }
  .practice::before{content:'';position:absolute;z-index:-1;top:-130px;left:50%;width:min(900px,100vw);height:520px;transform:translateX(-50%);background:radial-gradient(ellipse,rgba(77,227,255,.055),rgba(98,219,132,.035) 35%,transparent 70%);pointer-events:none}
  .head { max-width:850px;margin:0 auto;text-align:center; }
  h1 { margin:0;color:#f7f8f4;font-size:clamp(2.5rem,5vw,3.55rem);font-weight:950;letter-spacing:-.055em;line-height:1.03;text-shadow:0 1px 0 rgba(255,255,255,.06) }
  .head p { max-width:640px;margin:12px auto 0;color:#a1a1aa;font-size:1.06rem;line-height:1.55; }
  .elo { display: flex; flex-direction: column; align-items: center; gap: 4px; margin-top: 26px; }
  .elo > :global(.progress) { width: 100%; margin-bottom: 8px; }
  .elo-btn { position: relative; display: inline-flex; padding: 12px 20px; overflow: hidden; border-radius: 11px; background: linear-gradient(180deg, #72e293, #55c879); color: #07150a; font-size: .9rem; font-weight: 900; text-decoration: none; box-shadow: 0 3px 0 #28753c, 0 10px 28px rgba(68,204,68,.13); transition: background .15s, box-shadow .18s, transform .15s; }
  .elo-btn:hover { background: linear-gradient(180deg, #83eba0, #60d183); box-shadow: 0 4px 0 #28753c, 0 14px 32px rgba(68,204,68,.2); transform: translateY(-1px); }
  .elo-btn:focus-visible { outline: 2px solid #f5f3ee; outline-offset: 3px; }
  section { margin-top: 30px; }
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
