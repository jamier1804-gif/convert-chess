<!-- Site footer for the content pages (homepage, pricing, courses, legal,
     profile…). Deliberately left off the full-screen board pages — the five
     modes, lessons and /train — where it would only add scroll mid-game. -->
<script lang="ts">
  const year = new Date().getFullYear();
</script>

<footer class="site-footer">
  <div class="site-footer-inner">
    <nav class="footer-links" aria-label="Footer">
      <a href="/pricing">Pricing</a>
      <a href="/about">About</a>
      <a href="/privacy">Privacy Policy</a>
      <a href="/terms">Terms of Service</a>
      <a href="/support">Support</a>
    </nav>
    <div class="footer-copy">© {year} ConvertChess. All rights reserved.</div>
  </div>
</footer>

<style>
  .site-footer {
    margin-top: 44px;
    border-top: 1px solid #1a1917;
    font-family: 'Inter', sans-serif;
  }
  .site-footer-inner {
    max-width: 1120px;
    margin: 0 auto;
    padding: 26px 24px;
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 18px;
    color: #747169;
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

  @media (max-width: 640px) {
    .site-footer-inner {
      flex-direction: column;
      padding: 22px 16px;
      text-align: center;
    }
    .footer-links {
      justify-content: center;
      flex-wrap: wrap;
      gap: 16px;
    }
  }
</style>
