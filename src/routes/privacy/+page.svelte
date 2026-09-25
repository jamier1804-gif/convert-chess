<script lang="ts">
  import { onMount } from 'svelte';
  import Navbar from '$lib/components/Navbar.svelte';
  import { getAnalyticsConsent, setAnalyticsConsent, type ConsentState } from '$lib/consent';
  import '$lib/styles/theme.css';

  let consent: ConsentState = null;
  onMount(() => { consent = getAnalyticsConsent(); });

  function choose(state: 'accepted' | 'declined') {
    setAnalyticsConsent(state);
    consent = state;
  }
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
      <p class="page-sub">Last updated 24 September 2026</p>
    </header>

    <section class="card">
      <p>
        ConvertChess ("we", "us") is an endgame chess training app. This page explains what
        data we collect, why, and how you can control it. If anything here is unclear, email
        <a href="mailto:support@convertchess.com">support@convertchess.com</a> and ask.
      </p>
    </section>

    <section class="card">
      <h2>Who operates this service</h2>
      <p>
        ConvertChess is operated by Jamie Rutherford, trading as ConvertChess, a sole trader
        based at 7 Woodlands Grove, Bathgate, West Lothian, EH48 2UH, United Kingdom. Contact:
        <a href="mailto:support@convertchess.com">support@convertchess.com</a>.
      </p>
    </section>

    <section class="card">
      <h2>What we collect</h2>
      <ul>
        <li><strong>Account info.</strong> Email address, and if you sign in with Google, your Google account ID and profile photo. Authentication is handled by Supabase — we never see or store your password.</li>
        <li><strong>Profile data you set.</strong> Display name and avatar.</li>
        <li><strong>Training activity.</strong> Scores, streaks, accuracy, and progress across the training modes and courses, so your stats and leaderboard position persist across devices.</li>
        <li><strong>Billing info.</strong> If you subscribe to Premium, payment is handled entirely by Lemon Squeezy, our merchant of record. We never see or store your card details — we only receive your subscription status and renewal dates from them.</li>
        <li><strong>Basic product analytics.</strong> First-party only — page views and in-app events, tied to an anonymous device ID and, once you're signed in, your account. We don't use third-party ad trackers and we don't sell data to anyone.</li>
        <li><strong>Error reports.</strong> If something crashes, we may capture a stack trace and basic browser/device info via Sentry, so we can fix it.</li>
      </ul>
    </section>

    <section class="card">
      <h2>Why we collect it, and our legal basis</h2>
      <ul>
        <li><strong>Running the product</strong> — authenticating you, saving your progress, processing your subscription, keeping leaderboards working. Legal basis: necessary to perform our contract with you (the account you've created).</li>
        <li><strong>Product analytics</strong> — understanding usage so we can improve the product. Legal basis: your consent, which you give or decline separately from these terms (see "Cookies and similar technologies" below) and can change at any time.</li>
        <li><strong>Error monitoring</strong> — catching crashes so we can fix them. Legal basis: our legitimate interest in keeping the service working.</li>
        <li><strong>Support emails</strong> (e.g. a reminder before your trial ends, or a note if a checkout wasn't completed) — legal basis: legitimate interest in providing customer service, and contract performance for trial/billing notices.</li>
      </ul>
      <p>We don't use your data for advertising, and we don't sell it.</p>
    </section>

    <section class="card">
      <h2>Cookies and similar technologies</h2>
      <p>
        ConvertChess doesn't set cookies, and doesn't use third-party advertising or tracking
        technology of any kind. Sign-in is handled by Supabase and stored in your browser's local
        storage, which is necessary for the account features to work.
      </p>
      <p>
        Our own first-party analytics uses a similar browser-storage identifier to tell repeat
        visits apart from new ones, so we can see things like which pages lead to someone starting
        a trial. That identifier is only created, and analytics events only sent, once you've said
        yes below — declining, or not choosing, means nothing is created and nothing is sent. This
        is never shared with, or matched against, any advertising network, and we never sell it.
      </p>
      <div class="consent-toggle">
        {#if consent === 'accepted'}
          <span class="consent-status">Analytics: <strong>on</strong>.</span>
          <button type="button" on:click={() => choose('declined')}>Turn off</button>
        {:else}
          <span class="consent-status">Analytics: <strong>off</strong>{consent === null ? ' (not yet chosen)' : ''}.</span>
          <button type="button" on:click={() => choose('accepted')}>Turn on</button>
        {/if}
      </div>
    </section>

    <section class="card">
      <h2>Who we share it with</h2>
      <ul>
        <li><strong>Supabase</strong> — database, authentication, and hosting for your account and app data.</li>
        <li><strong>Lemon Squeezy</strong> — billing and subscription management (merchant of record for Premium payments).</li>
        <li><strong>Resend</strong> — sends transactional emails (e.g. a trial-ending reminder, an abandoned-checkout nudge, or a note when you cancel).</li>
        <li><strong>Sentry</strong> — error monitoring.</li>
      </ul>
      <p>
        We don't share your data with anyone else, and we never sell it. Some of these providers
        may process data outside the UK/EEA as part of their own infrastructure; where that
        happens, we rely on the safeguards (such as standard contractual clauses) built into our
        agreements with them.
      </p>
    </section>

    <section class="card">
      <h2>Your rights</h2>
      <p>
        Under UK GDPR you have the right to access, correct, delete, restrict, or export
        (portability) the personal data we hold about you, and to object to processing based on
        our legitimate interests. You can withdraw analytics consent at any time using the toggle
        above — as easily as you gave it.
      </p>
      <p>
        You can delete your account and all associated data at any time from
        <a href="/account">Account</a> — this permanently removes your profile, progress, scores,
        and cancels any active subscription. It's immediate and irreversible. If you'd rather we
        do it for you, or you want a copy of your data first, email
        <a href="mailto:support@convertchess.com">support@convertchess.com</a>.
      </p>
      <p>
        If you're unhappy with how we've handled your data, you can also complain to the UK's
        data protection regulator, the
        <a href="https://ico.org.uk/make-a-complaint/" target="_blank" rel="noopener noreferrer">Information Commissioner's Office (ICO)</a>.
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

  .consent-toggle {
    display: flex; align-items: center; gap: 12px; margin-top: 4px;
    padding-top: 14px; border-top: 1px solid #1e1e1c;
  }
  .consent-status { color: #b0b0a8; font-size: 0.9rem; }
  .consent-status strong { color: #e0e0d8; }
  .consent-toggle button {
    padding: 7px 14px; border-radius: 8px; font-size: 0.84rem; font-weight: 800;
    cursor: pointer; border: 1px solid #34312c; background: #1d1b18; color: #d8d5cd;
  }
  .consent-toggle button:hover { border-color: #4a4640; color: #fff; }
</style>
