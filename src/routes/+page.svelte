<script lang="ts">
  import { onMount } from "svelte";
  import Navbar from "$lib/components/Navbar.svelte";
  import Footer from "$lib/components/Footer.svelte";
  import MiniBoard from "$lib/components/MiniBoard.svelte";
  import { authLoading, currentUser } from "$lib/stores/auth";
  import { authedFetch } from "$lib/authedFetch";
  import { claimGuestLevelsOnce } from "$lib/levelClaim";
  import { track } from "$lib/analytics";
  import "$lib/styles/theme.css";

  const HOME_LEVELS = [
    { id: 800, label: "800", name: "Core endings" },
    { id: 1000, label: "1000", name: "Essential mates" },
    { id: 1200, label: "1200", name: "Pawn basics" },
    { id: 1400, label: "1400", name: "Winning technique" },
    { id: 1600, label: "1600", name: "Rook endings" },
    { id: 1800, label: "1800", name: "Advanced conversion" },
    { id: 2000, label: "2000", name: "Precision" },
    { id: 2200, label: "2200+", name: "Expert technique" },
  ] as const;

  const PREVIEW_FEN = "4K3/4P1k1/8/8/7r/5R2/8/8 w - - 0 1";

  interface LevelProgress { level: number; passed: boolean }
  let earnedLevel: number | null = null;
  let progressLoaded = false;
  let progressLoadedFor: string | null | undefined = undefined;

  async function loadLevelProgress(userId: string | null) {
    if (userId) await claimGuestLevelsOnce(userId);
    const response = await authedFetch("/api/levels/progress", { cache: "no-store" }).catch(() => null);
    if (response?.ok) {
      const body = await response.json().catch(() => ({ progress: [] }));
      earnedLevel = (body.progress as LevelProgress[])
        .filter((row) => row.passed)
        .sort((a, b) => b.level - a.level)[0]?.level ?? null;
    }
    progressLoaded = true;
  }

  $: if (!$authLoading && progressLoadedFor !== ($currentUser?.id ?? null)) {
    progressLoadedFor = $currentUser?.id ?? null;
    void loadLevelProgress(progressLoadedFor);
  }

  onMount(() => track("home_viewed"));
</script>

<svelte:head>
  <title>Find Your Chess Endgame Level | ConvertChess</title>
  <meta name="description" content="Take a two-minute chess endgame test, get your level, and train to the next one. No sign-up required." />
  <meta property="og:title" content="What level are your endgames?" />
  <meta property="og:description" content="Take a 2-minute test, get your level, train to the next one. No sign-up." />
</svelte:head>

<Navbar showStreakAndProfile={true} />

<main class="page-root">
  <section class="hero" aria-labelledby="hero-title">
    <span class="eyebrow">ConvertChess Endgame Levels</span>
    <h1 id="hero-title">What level are your endgames?</h1>
    <p>Take a 2-minute test, get your level, train to the next one. No sign-up.</p>
    <a class="primary-cta" href="/levels/1000/exam" on:click={() => track("level_test_cta_clicked", { source: "home" })}>Find my level</a>
  </section>

  <section class="milestones" aria-labelledby="milestone-title">
    <div class="section-heading">
      <span class="section-kicker">Eight milestones</span>
      <h2 id="milestone-title">A clear path forward.</h2>
    </div>
    <div class="level-strip" role="list" aria-label="Endgame levels from 800 to 2200 plus">
      {#each HOME_LEVELS as level (level.id)}
        <article role="listitem" class="level-card" class:earned={earnedLevel === level.id} aria-current={earnedLevel === level.id ? "step" : undefined}>
          <span class="level-number">{level.label}</span>
          <span class="level-name">{level.name}</span>
          {#if earnedLevel === level.id}<span class="you-are-here">Your level</span>{/if}
        </article>
      {/each}
    </div>
  </section>

  <section class="product-preview" aria-label="ConvertChess level test preview">
    <div class="preview-copy">
      <span class="section-kicker">Your result</span>
      <div class="result-row" aria-live="polite">
        <span>Your endgame level</span>
        <strong class:loading={!progressLoaded}>{progressLoaded ? (earnedLevel ? earnedLevel : "Not placed yet") : "Checking…"}</strong>
      </div>
      <p>Solve real positions against a perfect opponent. Your level appears only after you earn it.</p>
    </div>
    <div class="board-window" aria-label="Example rook endgame position">
      <div class="window-bar"><span>Level test</span><span>Position 3 of 10</span></div>
      <div class="board-stage">
        <div class="board-wrap"><MiniBoard fen={PREVIEW_FEN} size={440} /></div>
        <div class="position-meta">
          <span>White to move</span>
          <strong>Find the winning move.</strong>
          <span class="engine-note"><i></i> Perfect defence</span>
        </div>
      </div>
    </div>
  </section>

  <Footer />
</main>

<style>
  :global(body) { background: #0a0a09; }
  .page-root { width: min(1180px, calc(100% - 48px)); margin: 0 auto; color: #f4f2ed; font-family: "Inter", sans-serif; }
  .hero { display: flex; min-height: 500px; padding: 78px 16px 66px; box-sizing: border-box; align-items: center; flex-direction: column; justify-content: center; text-align: center; }
  .eyebrow, .section-kicker { color: #65ee8c; font-size: .72rem; font-weight: 900; letter-spacing: .16em; text-transform: uppercase; }
  h1 { max-width: 900px; margin: 14px 0 18px; color: #f7f5f0; font-size: clamp(3.1rem, 7vw, 6.5rem); font-weight: 950; letter-spacing: -.07em; line-height: .94; }
  .hero p { max-width: 650px; margin: 0; color: #aaa69e; font-size: clamp(1rem, 1.8vw, 1.2rem); line-height: 1.55; }
  .primary-cta { display: inline-flex; min-width: 170px; margin-top: 30px; padding: 15px 24px; border: 1px solid #80f6a0; border-radius: 10px; background: #62db84; box-shadow: 0 0 28px rgb(98 219 132 / 18%); color: #07140a; font-size: 1rem; font-weight: 950; justify-content: center; text-decoration: none; transition: transform 140ms ease, box-shadow 140ms ease; }
  .primary-cta:hover { box-shadow: 0 0 36px rgb(98 219 132 / 28%); transform: translateY(-2px); }
  .milestones { padding: 44px 0 58px; border-top: 1px solid #24231f; }
  .section-heading { margin-bottom: 21px; }
  .section-heading h2 { margin: 7px 0 0; color: #f4f2ed; font-size: clamp(1.75rem, 3vw, 2.5rem); letter-spacing: -.045em; }
  .level-strip { display: grid; grid-template-columns: repeat(8, minmax(125px, 1fr)); gap: 8px; overflow-x: auto; padding: 4px 0 12px; scrollbar-width: thin; }
  .level-card { position: relative; display: flex; min-height: 128px; padding: 18px 16px; border: 1px solid #302f2a; border-radius: 12px; background: #141411; box-sizing: border-box; flex-direction: column; justify-content: space-between; }
  .level-card::before { position: absolute; top: 18px; right: 16px; width: 7px; height: 7px; border-radius: 50%; background: #62db84; box-shadow: 0 0 10px rgb(98 219 132 / 75%); content: ""; }
  .level-card.earned { border-color: #d6b94f; background: #1b180e; box-shadow: inset 0 0 24px rgb(243 207 74 / 5%); }
  .level-card.earned::before { width: 9px; height: 9px; background: #f3cf4a; box-shadow: 0 0 14px rgb(243 207 74 / 90%); }
  .level-number { color: #f7f5f0; font-size: 1.35rem; font-weight: 950; letter-spacing: -.04em; }
  .level-name { max-width: 12ch; color: #8f8b84; font-size: .73rem; font-weight: 700; line-height: 1.3; }
  .you-are-here { margin-top: 7px; color: #f3cf4a; font-size: .62rem; font-weight: 900; letter-spacing: .08em; text-transform: uppercase; }
  .product-preview { display: grid; grid-template-columns: minmax(240px, .75fr) minmax(480px, 1.35fr); gap: clamp(40px, 7vw, 92px); padding: 76px 0 86px; border-top: 1px solid #24231f; align-items: center; }
  .result-row { margin-top: 15px; }
  .result-row > span { display: block; color: #8e8a82; font-size: .78rem; font-weight: 800; letter-spacing: .08em; text-transform: uppercase; }
  .result-row strong { display: block; min-height: 1.08em; margin-top: 3px; color: #f7f5f0; font-size: clamp(2.5rem, 5vw, 4.5rem); font-weight: 950; letter-spacing: -.065em; line-height: 1.05; }
  .result-row strong.loading { color: #6f6c66; font-size: 2rem; }
  .preview-copy p { max-width: 36ch; margin: 18px 0 0; color: #99958d; line-height: 1.6; }
  .board-window { overflow: hidden; border: 1px solid #34332e; border-radius: 18px; background: #10100e; box-shadow: 0 28px 80px rgb(0 0 0 / 38%); }
  .window-bar { display: flex; padding: 13px 16px; border-bottom: 1px solid #2b2a26; color: #8f8b84; font-size: .72rem; font-weight: 800; justify-content: space-between; }
  .board-stage { display: grid; grid-template-columns: minmax(260px, 440px) 1fr; gap: 22px; padding: 22px; align-items: center; }
  .board-wrap { width: 100%; }
  .board-wrap :global(.mini-board) { width: 100% !important; height: auto !important; aspect-ratio: 1; border-radius: 8px; }
  .position-meta { display: flex; flex-direction: column; gap: 7px; }
  .position-meta > span:first-child { color: #65ee8c; font-size: .7rem; font-weight: 900; letter-spacing: .1em; text-transform: uppercase; }
  .position-meta strong { color: #eeece6; font-size: 1.05rem; line-height: 1.35; }
  .engine-note { display: flex; margin-top: 14px; color: #86827b !important; font-size: .72rem !important; font-weight: 700 !important; letter-spacing: 0 !important; text-transform: none !important; align-items: center; gap: 7px; }
  .engine-note i { width: 7px; height: 7px; border-radius: 50%; background: #62db84; box-shadow: 0 0 9px rgb(98 219 132 / 70%); }
  @media (max-width: 860px) {
    .page-root { width: min(100% - 32px, 680px); }
    .hero { min-height: 460px; padding-top: 62px; }
    .level-strip { grid-template-columns: repeat(8, 140px); }
    .product-preview { grid-template-columns: 1fr; gap: 30px; padding-top: 58px; }
    .preview-copy { text-align: center; }
    .preview-copy p { margin-right: auto; margin-left: auto; }
  }
  @media (max-width: 600px) {
    .page-root { width: calc(100% - 28px); }
    .hero { min-height: 430px; padding: 52px 6px 48px; }
    h1 { font-size: clamp(3rem, 15vw, 4.25rem); }
    .hero p { font-size: .98rem; }
    .milestones { padding-top: 36px; }
    .level-strip { margin-right: -14px; padding-right: 14px; }
    .board-stage { grid-template-columns: 1fr; padding: 14px; }
    .position-meta { padding: 4px 3px 8px; }
  }
</style>
