<script lang="ts">
  import Navbar from '$lib/components/Navbar.svelte';
  import '$lib/styles/theme.css';
</script>

<svelte:head>
  <title>Terms of Service · ConvertChess</title>
  <meta name="description" content="The terms for using ConvertChess." />
</svelte:head>

<div class="page">
  <Navbar backHref="/" backLabel="Home" centerBrand={true} sticky={true} />

  <main class="content">
    <header class="page-head">
      <h1>Terms of Service</h1>
      <p class="page-sub">Last updated 24 September 2026</p>
    </header>

    <section class="card">
      <p>
        These terms cover your use of ConvertChess. By creating an account or using the site,
        you agree to them. If you don't agree, please don't use ConvertChess.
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
      <h2>The service</h2>
      <p>
        ConvertChess is an endgame chess training app: guided courses, tests, and arcade-style
        pressure-training modes. For signed-in users, we analyse your accuracy across your
        ConvertChess training activity to identify recurring endgame weaknesses and recommend
        what to train next. Free and Premium tiers are described on the
        <a href="/pricing">pricing page</a>.
      </p>
    </section>

    <section class="card">
      <h2>Your account</h2>
      <p>
        You're responsible for keeping your sign-in secure and for activity under your account.
        Tell us if you think someone else has access to it. You must be old enough to use online
        services in your country, and you must provide an accurate email address.
      </p>
    </section>

    <section class="card">
      <h2>Subscriptions and billing</h2>
      <ul>
        <li>Premium is billed monthly or yearly, as shown at checkout. New subscriptions include a 7-day free trial — cancel before it ends and you won't be charged. We'll email you a reminder before the trial ends and you're charged.</li>
        <li>Payments are processed by Lemon Squeezy, acting as merchant of record — they are the seller for your purchase, and their own terms govern the transaction alongside these. Your payment details are held by them, not by us.</li>
        <li>To cancel, go to <a href="/account">Account</a> or your <a href="/profile">Profile</a> and select "Manage" on your subscription — this opens Lemon Squeezy's customer portal, where you can cancel in a couple of clicks. You keep Premium access until the end of the period you've already paid for.</li>
        <li>We don't offer refunds for partial billing periods, except where required by law.</li>
      </ul>
    </section>

    <section class="card">
      <h2>Acceptable use</h2>
      <p>You agree not to:</p>
      <ul>
        <li>Automate, scrape, or script interactions with ConvertChess outside normal use.</li>
        <li>Attempt to bypass usage limits, quotas, or the free/Premium boundary.</li>
        <li>Interfere with leaderboards through manipulated or automated scores.</li>
        <li>Use the service to harm, abuse, or impersonate others.</li>
      </ul>
      <p>We may suspend or terminate accounts that violate this.</p>
    </section>

    <section class="card">
      <h2>No guarantees</h2>
      <p>
        ConvertChess is provided "as is." Engine analysis, diagnoses, and training content are
        aids for improvement, not a guarantee of rating gains or infallible chess advice. We
        don't guarantee the service will be uninterrupted or error-free.
      </p>
    </section>

    <section class="card">
      <h2>Liability</h2>
      <p>
        To the extent permitted by law, ConvertChess isn't liable for indirect or consequential
        losses arising from your use of the service. Nothing here limits liability that can't
        legally be limited.
      </p>
    </section>

    <section class="card">
      <h2>Governing law</h2>
      <p>
        These terms are governed by the law of Scotland, and any dispute arising from them is
        subject to the exclusive jurisdiction of the Scottish courts.
      </p>
    </section>

    <section class="card">
      <h2>Ending your account</h2>
      <p>
        You can delete your account at any time from <a href="/account">Account</a> — this is
        immediate and permanent. We may suspend or terminate accounts that violate these terms.
      </p>
    </section>

    <section class="card">
      <h2>Changes</h2>
      <p>
        We may update these terms as the product changes. If we make a material change, we'll
        update the date at the top of this page. Continued use after a change means you accept it.
      </p>
    </section>

    <section class="card">
      <h2>Contact</h2>
      <p>Questions: <a href="mailto:support@convertchess.com">support@convertchess.com</a></p>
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
    margin: 0 0 12px; padding-left: 20px;
    color: #b0b0a8; font-size: 0.92rem; line-height: 1.7;
  }
  .card ul:last-child { margin-bottom: 0; }
  .card ul li { margin-bottom: 8px; }
  .card ul li:last-child { margin-bottom: 0; }
  .card a { color: #8fc95f; }
  .card a:hover { text-decoration: underline; }
</style>
