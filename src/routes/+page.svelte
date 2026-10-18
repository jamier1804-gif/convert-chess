<script lang="ts">
  import { onMount } from 'svelte';
  import { goto } from '$app/navigation';
  import Navbar from '$lib/components/Navbar.svelte';
  import Footer from '$lib/components/Footer.svelte';
  import MiniBoard from '$lib/components/MiniBoard.svelte';
  import { authLoading, currentUser } from '$lib/stores/auth';
  import { track } from '$lib/analytics';
  import type { HomeLevel, HomeSample } from './+page.server';
  import '$lib/styles/theme.css';

  export let data: { levels: HomeLevel[]; samples: HomeSample[]; freeLessonHref: string };

  $: if (!$authLoading && $currentUser) void goto('/journey', { replaceState: true });

  const EDGE_LEVELS = [
    { id: 800, label: '800', name: 'Board basics', tagline: 'Learn the essential finishing patterns.', examLive: false, skills: [] },
    { id: 2200, label: '2200+', name: 'Master technique', tagline: 'Elite conversion and defensive resources.', examLive: false, skills: [] },
  ] satisfies HomeLevel[];
  $: previewLevels = [EDGE_LEVELS[0], ...data.levels, EDGE_LEVELS[1]];
  $: previewBoard = data.samples[1] ?? data.samples[0] ?? null;

  function cta(name: string) { track('home_cta_clicked', { cta: name }); }

  onMount(() => {
    track('home_viewed');
    try {
      const key = 'cc_first_seen_at';
      if (!Number(localStorage.getItem(key))) localStorage.setItem(key, String(Date.now()));
    } catch { /* analytics storage is best-effort */ }
  });
</script>

<svelte:head>
  <title>What level are your endgames? | ConvertChess</title>
  <meta name="description" content="Take a two-minute endgame test, find your level, and train to the next one. No sign-up needed." />
</svelte:head>

<Navbar showStreakAndProfile={true} />

<main class="home">
  <section class="hero">
    <span class="eyebrow">Your endgame journey starts here</span>
    <h1>What level are your endgames?</h1>
    <p>Take a 2-minute test, get your level, train to the next one. No sign-up.</p>
    <a class="primary-cta" href="/onboarding" on:click={() => cta('find_my_level')}>Find my level <span aria-hidden="true">→</span></a>
    <span class="trust">Free diagnostic · Instant result</span>
  </section>

  <section class="levels-preview" aria-labelledby="levels-title">
    <div class="section-heading">
      <div>
        <span class="kicker">The path</span>
        <h2 id="levels-title">Eight levels. One clear next step.</h2>
      </div>
      <a href="/journey">Explore the journey <span aria-hidden="true">→</span></a>
    </div>
    <div class="level-strip">
      {#each previewLevels as level, i (level.id)}
        <a class:coming={!level.skills.length} class="level-card" href={`/journey#chapter-${level.id}`}>
          <span class="level-number">Level {i + 1}</span>
          <strong>{level.name}</strong>
          <span class="elo-band">{level.label} ELO</span>
          <span class="level-state">{level.skills.length ? '◆ Ready' : '🔒 Coming soon'}</span>
        </a>
      {/each}
    </div>
  </section>

  {#if previewBoard}
    <section class="board-preview" aria-labelledby="board-title">
      <div class="board-frame">
        <MiniBoard fen={previewBoard.fen} orientation={previewBoard.orientation} size={300} />
      </div>
      <div class="board-copy">
        <span class="kicker">Learn on the board</span>
        <h2 id="board-title">See the position. Find the plan. Prove it.</h2>
        <p>Short, playable lessons teach the positions strong players recognise instantly.</p>
        <a href={previewBoard.href} on:click={() => cta('board_preview')}>Preview an endgame <span aria-hidden="true">→</span></a>
      </div>
    </section>
  {/if}

  <Footer />
</main>

<style>
  :global(body){background:#090a08}
  .home{max-width:1180px;margin:0 auto;padding:0 24px;color:#f4f2ec;font-family:Inter,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif}
  .hero{display:flex;min-height:520px;flex-direction:column;align-items:center;justify-content:center;padding:58px 16px 72px;text-align:center}
  .eyebrow,.kicker{color:#68e58b;font-size:.72rem;font-weight:950;letter-spacing:.14em;text-transform:uppercase}
  h1{max-width:900px;margin:14px 0 18px;font-size:clamp(3rem,8vw,6.6rem);font-weight:950;letter-spacing:-.065em;line-height:.92}
  .hero>p{max-width:620px;margin:0;color:#a8aaa3;font-size:clamp(1.04rem,2vw,1.25rem);line-height:1.55}
  .primary-cta{display:inline-flex;align-items:center;gap:12px;margin-top:30px;padding:18px 27px;border:1px solid #80f09d;border-radius:14px;background:linear-gradient(135deg,#76eb94,#45cf6c);color:#071309;font-size:1.08rem;font-weight:950;text-decoration:none;box-shadow:0 5px 0 #238446,0 16px 42px rgba(69,207,108,.2);transition:transform .15s,box-shadow .15s}
  .primary-cta:hover{transform:translateY(-2px);box-shadow:0 7px 0 #238446,0 20px 48px rgba(69,207,108,.26)}
  .primary-cta span{font-size:1.35rem}.trust{margin-top:16px;color:#6f736c;font-size:.78rem;font-weight:750}
  .levels-preview{padding:54px 0 72px;border-top:1px solid #242620}
  .section-heading{display:flex;align-items:end;justify-content:space-between;gap:24px;margin-bottom:22px}
  h2{margin:7px 0 0;font-size:clamp(1.7rem,4vw,2.65rem);letter-spacing:-.04em;line-height:1.05}
  .section-heading>a,.board-copy>a{color:#86e9a0;font-weight:850;text-decoration:none}.section-heading>a:hover,.board-copy>a:hover{text-decoration:underline}
  .level-strip{display:grid;grid-template-columns:repeat(8,minmax(132px,1fr));gap:10px;overflow-x:auto;padding:4px 1px 14px;scrollbar-color:#34372f transparent}
  .level-card{display:flex;min-height:154px;box-sizing:border-box;flex-direction:column;padding:16px;border:1px solid #2d3029;border-radius:16px;background:linear-gradient(145deg,#171914,#11120f);color:inherit;text-decoration:none;transition:transform .15s,border-color .15s,background .15s}
  .level-card:hover{transform:translateY(-3px);border-color:#55bd70;background:linear-gradient(145deg,#1b241b,#11140f)}
  .level-card.coming{opacity:.55}.level-number{color:#777b73;font-size:.63rem;font-weight:900;letter-spacing:.1em;text-transform:uppercase}
  .level-card strong{margin-top:16px;font-size:.93rem;line-height:1.2}.elo-band{margin-top:5px;color:#c9cec5;font-size:.75rem;font-weight:800}.level-state{margin-top:auto;color:#70da8c;font-size:.67rem;font-weight:850}.coming .level-state{color:#aaa69b}
  .board-preview{display:grid;grid-template-columns:auto minmax(0,1fr);align-items:center;gap:clamp(34px,8vw,92px);margin:0 0 80px;padding:clamp(28px,5vw,58px);border:1px solid #292c25;border-radius:26px;background:radial-gradient(circle at 10% 0,rgba(77,193,107,.12),transparent 45%),#12130f}
  .board-frame{padding:10px;border:1px solid #3a3f34;border-radius:12px;background:#0c0d0b;box-shadow:0 26px 60px rgba(0,0,0,.38)}
  .board-copy{max-width:500px}.board-copy p{margin:16px 0 22px;color:#9da098;font-size:1.03rem;line-height:1.65}
  @media(max-width:720px){.home{padding:0 16px}.hero{min-height:440px;padding-top:40px}h1{font-size:clamp(2.75rem,14vw,4.3rem)}.section-heading{align-items:flex-start;flex-direction:column}.level-strip{grid-template-columns:repeat(8,150px)}.board-preview{grid-template-columns:1fr;justify-items:center;padding:24px}.board-frame :global(.mini-board){width:min(300px,78vw)!important;height:min(300px,78vw)!important}.board-copy{text-align:center}}
  @media(prefers-reduced-motion:reduce){.primary-cta,.level-card{transition:none}}
</style>
