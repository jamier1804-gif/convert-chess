<!-- Site footer for the content pages (homepage, courses, legal,
     profile…). Deliberately left off the full-screen board pages — the five
     modes, lessons and /train — where it would only add scroll mid-game. -->
<script lang="ts">
  /** Match the page's own content width so the footer lines up with its edges. */
  export let maxWidth = 1120;
  /** The page already pads its content (so don't add side gutters). */
  export let flush = false;
  const year = new Date().getFullYear();
</script>

<footer class="site-footer">
  <div class="site-footer-inner" class:flush style:--footer-max={`${maxWidth}px`}>
    <nav class="footer-links" aria-label="Footer">
      <a href="/about">About</a>
      <a href="/privacy">Privacy Policy</a>
      <a href="/terms">Terms of Service</a>
      <a href="/support">Support</a>
      <a href="/privacy#your-choices">Do not sell or share my info</a>
    </nav>
    <div class="footer-copy">© {year} ConvertChess. All rights reserved.</div>
  </div>
</footer>

<style>
  .site-footer {
    margin-top: 44px;
    border-top: 1px solid #213629;
    font-family: 'Nunito Variable', sans-serif;
  }
  .site-footer-inner {
    box-sizing: border-box;
    width: min(var(--footer-max), 100% - 48px);
    margin: 0 auto;
    padding: 26px 0;
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 18px;
    color: #68896d;
    font-size: 0.8rem;
    font-weight: 500;
  }
  .footer-links {
    display: flex;
    gap: 24px;
  }
  .footer-links a {
    color: inherit;
    text-decoration: none;
  }
  .footer-links a:hover {
    color: #8f8c85;
  }

  .site-footer-inner.flush { width: min(var(--footer-max), 100%); }

  @media (max-width: 640px) {
    .site-footer-inner {
      width: calc(100% - 32px);
      flex-direction: column;
      padding: 22px 0;
      text-align: center;
    }
    .site-footer-inner.flush { width: 100%; }
    .footer-links {
      justify-content: center;
      flex-wrap: wrap;
      gap: 16px;
    }
  }
</style>
