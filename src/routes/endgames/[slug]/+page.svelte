<script lang="ts">
  import Navbar from '$lib/components/Navbar.svelte';
  import Footer from '$lib/components/Footer.svelte';
  import MiniBoard from '$lib/components/MiniBoard.svelte';
  import { track } from '$lib/analytics';
  import { onMount } from 'svelte';
  import '$lib/styles/theme.css';
  import type { PageData } from './$types';

  export let data: PageData;
  $: p = data.endgamePage;

  onMount(() => track('endgame_page_viewed', { slug: p.slug }));
</script>

<svelte:head>
  <title>{p.title} — ConvertChess</title>
  <meta name="description" content={p.metaDescription} />
  <meta property="og:title" content="{p.title} — ConvertChess" />
  <meta property="og:description" content={p.metaDescription} />
</svelte:head>

<Navbar showStreakAndProfile={true} backHref="/" backLabel="Home" />

<div class="page-root">
  <header class="head">
    <span class="label">Endgame technique</span>
    <h1>{p.title}</h1>
    <p class="intro">{p.intro}</p>
  </header>

  <section class="example">
    <MiniBoard fen={p.exampleFen} size={280} />
    <p class="caption">{p.exampleCaption}</p>
  </section>

  <section class="block">
    <h2>Key ideas</h2>
    <ul>
      {#each p.keyIdeas as idea}<li>{idea}</li>{/each}
    </ul>
  </section>

  <section class="block">
    <h2>Common mistakes</h2>
    <ul>
      {#each p.commonMistakes as mistake}<li>{mistake}</li>{/each}
    </ul>
  </section>

  <section class="cta-block">
    <a class="cta-primary" href={p.practiceCta.href}>{p.practiceCta.label} →</a>
    <div class="related">
      <a href={p.relatedCourse.href}>{p.relatedCourse.label}</a>
      <a href={p.relatedTraining.href}>{p.relatedTraining.label}</a>
    </div>
  </section>
  <Footer />
</div>

<style>
  .page-root { max-width: 720px; margin: 0 auto; padding: 32px 24px 80px; color: #e8e8e6; }
  .head { text-align: center; margin-bottom: 28px; }
  .label { display: block; margin-bottom: 8px; color: #62db84; font-size: 0.72rem; font-weight: 800; letter-spacing: 0.14em; text-transform: uppercase; }
  .head h1 { margin: 0 0 12px; font-size: clamp(1.7rem, 3.4vw, 2.3rem); font-weight: 900; letter-spacing: -0.02em; color: #f5f3ee; }
  .intro { margin: 0 auto; max-width: 62ch; color: #b5b1a8; font-size: 1rem; line-height: 1.6; }

  .example { display: flex; flex-direction: column; align-items: center; gap: 12px; margin: 0 0 36px; }
  .caption { max-width: 46ch; text-align: center; color: #8f8c85; font-size: 0.88rem; line-height: 1.5; }

  .block { margin: 0 0 30px; }
  .block h2 { font-size: 1.1rem; font-weight: 800; color: #c8d8a0; margin: 0 0 12px; letter-spacing: 0.2px; }
  .block ul { margin: 0; padding: 0 0 0 20px; color: #d0d0c8; font-size: 0.95rem; line-height: 1.7; }
  .block li { margin-bottom: 6px; }

  .cta-block { text-align: center; padding-top: 12px; border-top: 1px solid #211f1c; }
  .cta-primary {
    display: inline-block; padding: 13px 22px; border-radius: 11px;
    background: #44cc44; color: #071009; font-weight: 850; text-decoration: none; font-size: 0.94rem;
    margin-bottom: 16px;
  }
  .related { display: flex; justify-content: center; gap: 20px; flex-wrap: wrap; }
  .related a { color: #a8a49c; text-decoration: none; font-size: 0.86rem; font-weight: 700; }
  .related a:hover { color: #e6e3db; }

  @media (max-width: 560px) {
    .page-root { padding: 24px 16px 60px; }
  }
</style>
