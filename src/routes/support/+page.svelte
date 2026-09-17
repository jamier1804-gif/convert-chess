<script lang="ts">
  import Navbar from '$lib/components/Navbar.svelte';
  import '$lib/styles/theme.css';
</script>

<svelte:head>
  <title>Support · ConvertChess</title>
  <meta name="description" content="Get help with ConvertChess." />
</svelte:head>

<div class="page">
  <Navbar backHref="/" backLabel="Home" centerBrand={true} sticky={true} />

  <main class="content">
    <header class="page-head">
      <h1>Support</h1>
      <p class="page-sub">We usually reply within a day or two.</p>
    </header>

    <section class="card">
      <h2>Contact us</h2>
      <p>
        For anything — a bug, a billing question, a feature idea, or something that just felt
        unfair in one of the training modes — email
        <a href="mailto:support@convertchess.com">support@convertchess.com</a>.
      </p>
    </section>

    <section class="card">
      <h2>Common questions</h2>
      <dl>
        <dt>How do I cancel my subscription?</dt>
        <dd>Go to <a href="/account">Account</a> → Manage subscription. You keep Premium until the end of the period you've already paid for.</dd>

        <dt>How do I delete my account?</dt>
        <dd>Go to <a href="/account">Account</a> → Delete account. This is immediate, permanent, and also cancels any active subscription.</dd>

        <dt>I hit my daily run limit but I'm on Premium.</dt>
        <dd>That shouldn't happen — Premium's limits are generous soft-caps, not a real restriction. Email us with your account email and which mode, and we'll sort it quickly.</dd>

        <dt>My Chess.com/Lichess games aren't showing up.</dt>
        <dd>Double-check the username is spelled exactly as it appears on that platform, and that the account has public game history. If it still doesn't work, email us the username and platform.</dd>
      </dl>
    </section>

    <section class="card">
      <p>
        For anything about how we handle your data, see the <a href="/privacy">Privacy Policy</a>;
        for the rules of using ConvertChess, see the <a href="/terms">Terms of Service</a>.
      </p>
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
    margin: 0;
  }
  .card a { color: #8fc95f; }
  .card a:hover { text-decoration: underline; }

  dl { margin: 0; }
  dt {
    color: #e0e0d8; font-size: 0.95rem; font-weight: 700;
    margin: 18px 0 6px;
  }
  dt:first-child { margin-top: 0; }
  dd {
    color: #b0b0a8; font-size: 0.9rem; line-height: 1.6;
    margin: 0 0 4px;
  }
</style>
