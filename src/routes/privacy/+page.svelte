<script lang="ts">
  import Navbar from '$lib/components/Navbar.svelte';
  import '$lib/styles/theme.css';
</script>

<svelte:head>
  <title>Privacy Policy · ConvertChess</title>
  <meta name="description" content="How ConvertChess collects, uses, and protects your data." />
</svelte:head>

<div class="page">
  <Navbar backHref="/" backLabel="Home" centerBrand={true} sticky={true} />

  <main class="content">
    <header class="page-head">
      <h1>Privacy Policy</h1>
      <p class="page-sub">Last updated 17 September 2026</p>
    </header>

    <section class="card">
      <p>
        ConvertChess ("we", "us") is an endgame chess training app. This page explains what
        data we collect, why, and how you can control it. If anything here is unclear, email
        <a href="mailto:support@convertchess.com">support@convertchess.com</a> and ask.
      </p>
    </section>

    <section class="card">
      <h2>What we collect</h2>
      <ul>
        <li><strong>Account info.</strong> Email address, and if you sign in with Google, your Google account ID and profile photo. Authentication is handled by Supabase — we never see or store your password.</li>
        <li><strong>Profile data you set.</strong> Display name, avatar, and (if you link one) your Chess.com or Lichess username.</li>
        <li><strong>Game data.</strong> If you link a Chess.com/Lichess account or paste a username for analysis, we fetch your public game history from that platform's public API to diagnose endgame patterns. We don't post anything back to those platforms or access anything not already public.</li>
        <li><strong>Training activity.</strong> Scores, streaks, accuracy, and progress across the training modes, so your stats and leaderboard position persist across devices.</li>
        <li><strong>Billing info.</strong> If you subscribe to Premium, payment is handled entirely by Lemon Squeezy, our merchant of record. We never see or store your card details — we only receive your subscription status and renewal dates from them.</li>
        <li><strong>Basic product analytics.</strong> First-party only — page views and in-app events, tied to an anonymous device ID and, once you're signed in, your account. We don't use third-party ad trackers and we don't sell data to anyone.</li>
        <li><strong>Error reports.</strong> If something crashes, we may capture a stack trace and basic browser/device info via Sentry, so we can fix it.</li>
      </ul>
    </section>

    <section class="card">
      <h2>Why we collect it</h2>
      <p>
        To run the product: authenticate you, save your progress, run the endgame diagnosis you
        asked for, process your subscription, keep the leaderboards working, and fix bugs. We
        don't use your data for advertising, and we don't sell it.
      </p>
    </section>

    <section class="card">
      <h2>Who we share it with</h2>
      <ul>
        <li><strong>Supabase</strong> — database, authentication, and hosting for your account and app data.</li>
        <li><strong>Lemon Squeezy</strong> — billing and subscription management (merchant of record for Premium payments).</li>
        <li><strong>Sentry</strong> — error monitoring.</li>
        <li><strong>Chess.com / Lichess</strong> — we read your public game data from their APIs when you ask us to analyze a game history; we don't send them anything about you.</li>
      </ul>
      <p>We don't share your data with anyone else, and we never sell it.</p>
    </section>

    <section class="card">
      <h2>Your rights</h2>
      <p>
        You can delete your account and all associated data at any time from
        <a href="/account">Account</a> — this permanently removes your profile, progress, scores,
        and cancels any active subscription. It's immediate and irreversible. If you'd rather we
        do it for you, or you want a copy of your data first, email
        <a href="mailto:support@convertchess.com">support@convertchess.com</a>.
      </p>
    </section>

    <section class="card">
      <h2>Data retention</h2>
      <p>
        We keep your data while your account is active. If you delete your account, your data is
        deleted immediately — we don't keep a soft-deleted copy. Anonymous analytics events
        (not tied to any account) may be retained in aggregate for product decisions.
      </p>
    </section>

    <section class="card">
      <h2>Children</h2>
      <p>ConvertChess isn't directed at children under 13, and we don't knowingly collect data from them.</p>
    </section>

    <section class="card">
      <h2>Changes to this policy</h2>
      <p>
        If we make a material change, we'll update the date at the top of this page. Continued
        use of ConvertChess after a change means you accept the update.
      </p>
    </section>

    <section class="card">
      <h2>Contact</h2>
      <p>Questions or requests: <a href="mailto:support@convertchess.com">support@convertchess.com</a></p>
    </section>
  </main>
</div>

<style>
  .page { min-height: 100vh; background: #050505; color: #e8e8e6; }
  .content {
    max-width: 720px;
    margin: 0 auto;
    padding: 40px 24px 80px;
    display: flex;
    flex-direction: column;
    gap: 20px;
  }
  .page-head { margin-bottom: 8px; }
  .page-head h1 {
    font-size: 1.8rem; font-weight: 900; color: #fff;
    margin: 0 0 6px; letter-spacing: -0.5px;
  }
  .page-sub { color: #666; font-size: 0.88rem; margin: 0; }

  .card {
    background: #0d0d0c;
    border: 1px solid #1e1e1c;
    border-radius: 16px;
    padding: 24px 26px;
  }
  .card h2 {
    font-size: 1.05rem; font-weight: 800; color: #fff;
    margin: 0 0 12px; letter-spacing: -0.2px;
  }
  .card p {
    color: #b0b0a8; font-size: 0.92rem; line-height: 1.65;
    margin: 0 0 12px;
  }
  .card p:last-child { margin-bottom: 0; }
  .card ul {
    margin: 0; padding-left: 20px;
    color: #b0b0a8; font-size: 0.92rem; line-height: 1.7;
  }
  .card ul li { margin-bottom: 8px; }
  .card ul li:last-child { margin-bottom: 0; }
  .card strong { color: #e0e0d8; }
  .card a { color: #8fc95f; }
  .card a:hover { text-decoration: underline; }
</style>
