<script lang="ts">
  import Navbar from '$lib/components/Navbar.svelte';
  import Footer from '$lib/components/Footer.svelte';
  import '$lib/styles/theme.css';
</script>

<svelte:head>
  <title>Terms of Service · ConvertChess</title>
  <meta name="description" content="The terms for using ConvertChess." />
</svelte:head>

<div class="page">
  <Navbar showStreakAndProfile={true} sticky={true} />

  <main class="content">
    <header class="page-head">
      <h1>Terms of Service</h1>
      <p class="page-sub">Last updated 27 September 2026</p>
    </header>

    <section class="card">
      <p>
        These terms cover your use of ConvertChess. Please read them before creating an account or
        purchasing Premium. Nothing in them takes away rights you have under consumer law.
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
        Arcade games. For signed-in users, we analyse your accuracy across your
        ConvertChess training activity to identify recurring endgame weaknesses and recommend
        what to train next. Free and Premium tiers are described on the
        <a href="/pricing">pricing page</a>.
      </p>
    </section>

    <section class="card">
      <h2>Your account</h2>
      <p>
        You're responsible for keeping your sign-in secure and for activity under your account.
        Tell us if you think someone else has access to it, and provide an accurate email address.
        Children may play: if you are under 13, a parent or guardian must help create and manage the
        account; if you are under 18, obtain their permission before using an account. Purchases must
        be made or approved by an adult.
      </p>
      <p>
        Profiles and leaderboard sharing are private by default. If you turn public sharing on, your
        display name, chess-piece avatar, membership month and arcade results may be visible to anyone.
        Do not use a child's real name or photo in a public profile.
      </p>
    </section>

    <section class="card">
      <h2>Subscriptions and billing</h2>
      <ul>
        <li>Premium is a yearly subscription that renews automatically at the price shown immediately before checkout. New subscribers get a 7-day free trial: you won’t be charged if you cancel before it ends. If you are charged and Premium isn’t for you, email <a href="mailto:support@convertchess.com">support@convertchess.com</a> within 14 days of that payment and we will refund it in full. Subscriptions that began with a free trial keep the trial terms shown at their checkout.</li>
        <li>Payments are processed by Lemon Squeezy, acting as merchant of record — they are the seller for your purchase, and their own terms govern the transaction alongside these. Your payment details are held by them, not by us.</li>
        <li>To cancel, go to <a href="/account">Account</a> or your <a href="/profile">Profile</a> and select "Manage" on your subscription — this opens Lemon Squeezy's customer portal, where you can cancel in a couple of clicks. You keep Premium access until the end of the period you've already paid for.</li>
        <li>Your statutory cancellation and refund rights are unaffected. Lemon Squeezy, as the seller, provides the legally required pre-contract information and handles statutory cancellation and refunds through its customer portal or support. Starting immediate access to digital services may affect the amount refundable where the law permits and the checkout obtains the required express request or acknowledgement.</li>
      </ul>
      <p>
        To exercise a statutory cancellation right, use Lemon Squeezy's customer portal or contact
        its support, and copy <a href="mailto:support@convertchess.com">support@convertchess.com</a>.
        You may say: “I give notice that I cancel my ConvertChess Premium contract”, followed by your
        name, account email, order date and the date of your request. We will help route the request.
      </p>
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
      <p>
        We may suspend an account where we reasonably believe there is serious abuse, fraud, a
        security risk or a material breach. Unless urgent action is needed to protect users or the
        service, we will explain the reason and give reasonable notice or an opportunity to fix it.
      </p>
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
        We do not exclude responsibility for death or personal injury caused by negligence, fraud or
        fraudulent misrepresentation, breach of statutory consumer rights, or anything else the law
        does not allow us to exclude. We are responsible for foreseeable loss caused by our breach of
        these terms or failure to use reasonable care and skill. We are not responsible for loss that
        was not reasonably foreseeable or for business losses suffered by a consumer.
      </p>
    </section>

    <section class="card">
      <h2>Governing law</h2>
      <p>
        These terms are governed by Scots law. If you are a consumer elsewhere in the UK, this does
        not remove mandatory protections of the law where you live or prevent you bringing a claim
        in the courts available to you under consumer law.
      </p>
    </section>

    <section class="card">
      <h2>Ending your account</h2>
      <p>
        You can delete your account at any time from <a href="/account">Account</a>. An active
        subscription is cancelled first so you are not left paying for an account you cannot access.
        Details of deletion and limited legal/provider retention are in the <a href="/privacy">Privacy Policy</a>.
      </p>
    </section>

    <section class="card">
      <h2>Changes</h2>
      <p>
        We may update these terms for legal, security or product reasons. We will give reasonable,
        prominent notice of a material change before it applies. A change will not retrospectively
        remove rights already earned. If a change materially disadvantages an active subscriber,
        they may cancel before it takes effect without a new penalty.
      </p>
    </section>

    <section class="card">
      <h2>Contact</h2>
      <p>Questions: <a href="mailto:support@convertchess.com">support@convertchess.com</a></p>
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
