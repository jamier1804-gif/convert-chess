<script lang="ts">
  // The site's own 404/error page, so a dead link still looks like
  // ConvertChess and always has a way back.
  import { page } from '$app/stores';
  import Navbar from '$lib/components/Navbar.svelte';
  import Footer from '$lib/components/Footer.svelte';

  $: notFound = $page.status === 404;
</script>

<svelte:head>
  <title>{notFound ? 'Page not found' : 'Something went wrong'} — ConvertChess</title>
</svelte:head>

<Navbar showStreakAndProfile={true} />
<main class="error-page cc-rise">
  <span class="code">{$page.status}</span>
  <h1>{notFound ? 'This page got stalemated.' : 'We blundered.'}</h1>
  <p>{notFound ? 'No legal moves here. The link is broken or the page has moved.' : 'Something broke on our side. Try again in a moment, and if it keeps happening, email support@convertchess.com.'}</p>
  <a class="cta" href="/">Back to the lessons →</a>
</main>
<Footer />

<style>
  .error-page { box-sizing: border-box; max-width: 620px; min-height: 55vh; margin: 0 auto; padding: 70px 22px; color: #eeeae3; font-family: 'Nunito Variable', sans-serif; text-align: center; }
  .code { color: #b6eb88; font-size: .8rem; font-weight: 900; letter-spacing: .14em; }
  h1 { margin: 10px 0 12px; font-size: clamp(2rem, 6vw, 3rem); line-height: 1.05; letter-spacing: -.04em; }
  p { margin: 0 0 26px; color: #c4c0b7; line-height: 1.6; }
  .cta { display: inline-block; padding: 13px 17px; background: #b6eb88; border-radius: 10px; color: #1e3124; font-weight: 850; text-decoration: none; }
  .cta:focus-visible { outline: 2px solid #f5f3ee; outline-offset: 3px; }
</style>
