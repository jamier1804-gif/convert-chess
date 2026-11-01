<script lang="ts">
  import { onMount } from 'svelte';
  import Navbar from '$lib/components/Navbar.svelte';
  import Footer from '$lib/components/Footer.svelte';
  import { aggregateMetricsEnabled, setAggregateMetricsEnabled } from '$lib/analytics';
  import { adsOptedOut, setAdsOptOut } from '$lib/analytics/gtag';
  import '$lib/styles/theme.css';

  let aggregateMetrics = $state(true);
  let adsOptOut = $state(false);
  onMount(() => { aggregateMetrics = aggregateMetricsEnabled(); adsOptOut = adsOptedOut(); });
  function changeAdsOptOut(optOut: boolean) {
    setAdsOptOut(optOut);
    adsOptOut = adsOptedOut();
  }
  function changeAggregateMetrics(enabled: boolean) {
    setAggregateMetricsEnabled(enabled);
    aggregateMetrics = aggregateMetricsEnabled();
  }
</script>

<svelte:head>
  <title>Privacy Policy · ConvertChess</title>
  <meta name="description" content="How ConvertChess collects, uses, and protects your data." />
</svelte:head>

<div class="page">
  <Navbar showStreakAndProfile={true} sticky={true} />

  <main class="content">
    <header class="page-head">
      <h1>Privacy Policy</h1>
      <p class="page-sub">Last updated 1 November 2026</p>
    </header>

    <section class="card">
      <p>
        ConvertChess ("we", "us") is an endgame chess training app for adults and younger players.
        This notice explains what personal information we use, why, and the choices available to you.
        If anything is unclear, email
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
        <li><strong>Profile data.</strong> The display name, chess-piece avatar, optional uploaded profile image, membership month, rating and leaderboard visibility choice you set.</li>
        <li><strong>Training activity.</strong> Course progress, attempts, scores, streaks, accuracy, recommendations and arcade results.</li>
        <li><strong>Public information you choose to share.</strong> Leaderboard sharing is off by default. If you turn it on, your display name, chess-piece avatar, membership month and arcade results can appear publicly. Do not use your real name if you want to remain private. Turning sharing off hides your profile and scores.</li>
        <li><strong>Billing records.</strong> Lemon Squeezy is the merchant of record. We receive customer and subscription identifiers, plan, status, trial, renewal and cancellation dates, but not full card details. If a checkout link contains an <code>aff</code> or UTM campaign tag, we save that tag with the billing record so we can tell which campaign or creator led to the sale.</li>
        <li><strong>Anonymous product counts.</strong> We count product actions (for example a check-up finished or the pricing page opened) directly into daily totals by page and campaign. We do not retain an individual event record. No identifier is created or sent, and a single visit can't be picked out of the totals.</li>
        <li><strong>Service and security information.</strong> Request, quota and anti-abuse records, and minimised crash reports such as a stack trace, page, browser/device details and IP information processed by our infrastructure. We do not use session replay.</li>
        <li><strong>Email records.</strong> Administrative message type, time, delivery status and provider message ID.</li>
      </ul>
    </section>

    <section class="card">
      <h2>Why we collect it, and our legal basis</h2>
      <ul>
        <li><strong>Providing the service</strong> — authentication, saved progress, recommendations, subscriptions and features you request. Legal basis: performance of our contract with you, or steps requested before entering it.</li>
        <li><strong>Security and reliability</strong> — preventing abuse, enforcing limits and fixing faults. Legal basis: our legitimate interests in securing and operating ConvertChess. We balance those interests against your rights and minimise what is collected.</li>
        <li><strong>Administrative emails</strong> — account confirmation and password-reset emails, support replies and billing/trial notices. Legal basis: contract performance.</li>
        <li><strong>Training emails</strong> — when you create an account we send one welcome email (with your check-up weak spot and a free lesson) if you haven't been back after a few days, one practice reminder; and a week after an Endgame Rating Test, one reminder to retest (one per test you take). We tell you about this when you sign up, and every one of these emails has a one-click unsubscribe link. Legal basis: our legitimate interests in helping you use the service, under the "soft opt-in" rules for electronic marketing (PECR). We do not send abandoned-checkout emails.</li>
        <li><strong>Legal and accounting duties</strong> — responding to lawful requests and retaining records where required. Legal basis: legal obligation.</li>
      </ul>
      <p>We do not sell personal data or use session replay.</p>
    </section>

    <section class=”card”>
      <h2>Cookies and similar technologies</h2>
      <p>
        ConvertChess uses browser local/session storage for sign-in, security, game progress and preferences such as board theme.
        These are needed to provide the features you request or remember your settings.
      </p>
      <p>
        We load Google Analytics and Google Ads tags to measure how many visits lead to sign-ups and trials.
        In the UK, the EEA and Switzerland they run in a cookieless mode: they set no cookies and store no identifiers on your device.
        Elsewhere (for example the US, Canada, Australia and New Zealand) they may set Google measurement cookies, so we can see which
        of our ads led to a sign-up or trial. They are never used to personalise ads. We don’t send them anything if your browser sends
        Global Privacy Control or “Do Not Track”, or if you opt out below.
      </p>
      <p>
        We retain anonymous daily totals for product actions, page paths and campaign labels. These counters do not use cookies,
        browser identifiers, account identifiers or session identifiers and cannot distinguish one visitor from another.
      </p>
      <div class="metric-choice">
        <p><strong>Anonymous product counts:</strong> {aggregateMetrics ? 'On' : 'Off'}</p>
        <button type="button" onclick={() => changeAggregateMetrics(!aggregateMetrics)}>
          Turn {aggregateMetrics ? 'off' : 'on'}
        </button>
      </div>
      <div class="metric-choice" id="your-choices">
        <p><strong>Do not sell or share my info:</strong> {adsOptOut ? 'Opted out' : 'Not opted out'}. Opting out stops Google measurement on this browser and removes its cookies.</p>
        <button type="button" onclick={() => changeAdsOptOut(!adsOptOut)}>
          {adsOptOut ? 'Undo opt-out' : 'Opt out'}
        </button>
      </div>
    </section>

    <section class=”card”>
      <h2>Who we share it with</h2>
      <ul>
        <li><strong>Supabase</strong> — database, authentication, file storage and account data.</li>
        <li><strong>Google</strong> — authentication, only if you choose “Continue with Google”; and Google Analytics and Google Ads measurement of visits, sign-ups and trials (cookieless in the UK, EEA and Switzerland).</li>
        <li><strong>Render and Cloudflare</strong> — application hosting, delivery, security and network logs.</li>
        <li><strong>Lemon Squeezy</strong> — billing and subscription management (merchant of record for Premium payments).</li>
        <li><strong>Resend</strong> — administrative and account emails.</li>
        <li><strong>Sentry</strong> — minimised error monitoring without session replay.</li>
      </ul>
      <p>
        We do not sell personal information. Providers may process it outside the UK. Where a
        restricted transfer occurs, we use an applicable UK adequacy decision or contractual
        safeguards such as the UK International Data Transfer Agreement or UK Addendum. You may
        ask us for information about the safeguard used for a particular provider.
      </p>
    </section>

    <section class="card">
      <h2>Your rights</h2>
      <p>
        Under UK GDPR you have the right to access, correct, delete, restrict, or export
        (portability) the personal data we hold about you, and to object to processing based on
        our legitimate interests.
      </p>
      <p>
        You can delete your account from <a href="/account">Account</a>. This cancels an active
        subscription and removes active account, profile, progress and score
        records. Providers may retain limited backups, security logs, delivery records or transaction
        records for the periods described below or where legally required. If you'd rather we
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
        Account, profile and training data are kept while your account is active. Cost telemetry is
        deleted after 12 months; our own email-send ledger after 12 months;
        security and quota incident logs after 90 days; and single-use arcade security records after
        30 days. Sentry error reports are retained for no more than its hosted plan's 90-day maximum.
        Email and hosting providers may retain their service records under their published terms,
        and provider backups may persist temporarily on their normal backup cycle. Lemon Squeezy may retain transaction and
        tax records for its legal obligations as merchant of record. Truly anonymised aggregate
        statistics may be kept because they no longer identify anyone.
      </p>
    </section>

    <section class="card">
      <h2>Children</h2>
      <p>
        Children may use ConvertChess. Privacy is high by default: visitor profiles and advertising analytics
        are not used, leaderboard sharing is off, and session replay is not used. A parent or guardian should help
        a child under 13 create or manage an account. Purchases must be
        made or approved by an adult. Children and parents can contact us to access or delete an
        account. Do not put a child's real name or photo in a public profile.
      </p>
    </section>

    <section class="card">
      <h2>Changes to this policy</h2>
      <p>
        We will update the date above and provide a prominent notice before a material new use of
        personal information begins. Where consent is required, we will ask again rather than assume it.
      </p>
    </section>

    <section class="card">
      <h2>Contact</h2>
      <p>Questions or requests: <a href="mailto:support@convertchess.com">support@convertchess.com</a></p>
    </section>
  </main>
  <Footer />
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
  .metric-choice { display: flex; align-items: center; justify-content: space-between; gap: 16px; margin-top: 16px; padding: 14px; border: 1px solid #2a2a26; border-radius: 10px; }
  .metric-choice p { margin: 0; }
  .metric-choice button { border: 0; border-radius: 8px; padding: 9px 13px; background: #c8d8a0; color: #11120d; font: inherit; font-weight: 800; cursor: pointer; }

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
