<script context="module" lang="ts">
  export interface Testimonial {
    quote: string;
    firstName: string;
    approxRating?: string; // e.g. "~1450 Chess.com"
    avatarUrl?: string;
    result?: string; // e.g. "+120 rating in 6 weeks"
  }
</script>

<script lang="ts">
  // Testimonial grid — built to render real user feedback once it exists.
  // No fabricated quotes/counts: while `testimonials` is empty, this shows a
  // verification/founding-player message instead of a populated wall of praise.
  export let testimonials: Testimonial[] = [];
</script>

<section class="social-proof">
  {#if testimonials.length}
    <div class="sp-head">
      <span class="sp-label">From players training on ConvertChess</span>
    </div>
    <div class="sp-grid">
      {#each testimonials as t (t.firstName + t.quote)}
        <figure class="sp-card">
          {#if t.avatarUrl}
            <img class="sp-avatar" src={t.avatarUrl} alt="" loading="lazy" />
          {:else}
            <div class="sp-avatar sp-avatar-fallback" aria-hidden="true">{t.firstName.charAt(0)}</div>
          {/if}
          <blockquote>"{t.quote}"</blockquote>
          <figcaption>
            <strong>{t.firstName}</strong>
            {#if t.approxRating}<span class="sp-rating">{t.approxRating}</span>{/if}
            {#if t.result}<span class="sp-result">{t.result}</span>{/if}
          </figcaption>
        </figure>
      {/each}
    </div>
  {:else}
    <div class="sp-invite">
      <h2>Built to make chess ideas playable, not just memorable.</h2>
      <p>Every lesson line is replay-checked for legal moves, and the coaching is checked against the position before it ships. ConvertChess is still early, so founding players can help shape what gets improved next.</p>
      <a class="sp-invite-cta" href="/support">Help shape ConvertChess →</a>
    </div>
  {/if}
</section>

<style>
  .social-proof { width: 100%; max-width: 1120px; margin: 0 auto; padding: 40px 0; }
  .sp-head { text-align: center; margin-bottom: 22px; }
  .sp-label { font-size: 0.72rem; font-weight: 800; letter-spacing: 0.14em; text-transform: uppercase; color: #6b8c70; }
  .sp-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; }
  .sp-card {
    margin: 0; padding: 22px; border-radius: 16px;
    border: 1px solid #2a4233; background: linear-gradient(158deg, #1f3326, #1c2d22);
  }
  .sp-avatar {
    width: 36px; height: 36px; border-radius: 50%; margin-bottom: 12px;
    object-fit: cover;
  }
  .sp-avatar-fallback {
    display: flex; align-items: center; justify-content: center;
    background: #213629; color: #b6eb88; font-weight: 800; font-size: 0.95rem;
  }
  .sp-card blockquote { margin: 0 0 14px; padding: 0; color: #d8d5cd; font-size: 0.95rem; line-height: 1.55; }
  .sp-card figcaption { display: flex; flex-wrap: wrap; gap: 8px; align-items: baseline; font-size: 0.82rem; color: #8f8c85; }
  .sp-card figcaption strong { color: #f2f0ec; }
  .sp-result { color: #b6eb88; font-weight: 700; }

  .sp-invite {
    text-align: center; max-width: 560px; margin: 0 auto; padding: 34px 24px;
    border: 1px solid #2a4233; border-radius: 18px;
    background: linear-gradient(158deg, #1f3326, #1c2d22);
  }
  .sp-invite h2 { margin: 0 0 10px; font-size: 1.25rem; font-weight: 900; color: #f2f0ec; letter-spacing: -0.01em; }
  .sp-invite p { margin: 0 0 16px; color: #9a9791; font-size: 0.92rem; line-height: 1.55; }
  .sp-invite-cta { color: #b6eb88; font-weight: 800; text-decoration: none; font-size: 0.92rem; }
  .sp-invite-cta:hover { text-decoration: underline; }

  @media (max-width: 900px) { .sp-grid { grid-template-columns: 1fr 1fr; } }
  @media (max-width: 560px) { .sp-grid { grid-template-columns: 1fr; } }
</style>
