<script lang="ts">
  interface Step { n: string; title: string; body: string; href: string; linkLabel: string; }
  const STEPS: Step[] = [
    {
      n: '01',
      title: 'Pick your level',
      body: 'Choose the Elo tier that fits you, from 1000 to 2000+. Every tier stays open, so you can jump up or go back whenever you like.',
      href: '/',
      linkLabel: 'Browse the courses',
    },
    {
      n: '02',
      title: 'Learn each skill',
      body: 'Each tier is a handful of skills, from queen mates to the Lucena and Philidor. Learn one in a short interactive lesson, then pass its Mastery Test against Maia, a human-like chess AI.',
      href: '/',
      linkLabel: 'Start a lesson',
    },
    {
      n: '03',
      title: 'Find your endgame Elo',
      body: 'Master every skill in a tier to clear it. The Endgame Elo Test in the Arcade mixes ten quick rounds from every course and adapts to you, so you see your Elo and which skills to work on.',
      href: '/rating-test',
      linkLabel: 'Take the Elo test',
    },
    {
      n: '04',
      title: 'Keep it sharp',
      body: 'Five Arcade games, six levels each, test what you’ve learned in fresh positions, from Mate Rush to Hold the Draw.',
      href: '/arcade',
      linkLabel: 'Play the Arcade',
    },
  ];
</script>

<section class="steps">
  <div class="steps-head">
    <h2>Learn it, prove it, keep it.</h2>
  </div>
  <ol class="steps-grid">
    {#each STEPS as s, i (s.title)}
      <li class="step">
        <span class="step-n">{s.n}</span>
        <h3>{s.title}</h3>
        <p>{s.body}</p>
        <a class="step-link" href={s.href}>{s.linkLabel} →</a>
        {#if i < STEPS.length - 1}<span class="step-arrow" aria-hidden="true">→</span>{/if}
      </li>
    {/each}
  </ol>
</section>

<style>
  .steps { width: 100%; max-width: 1120px; margin: 0 auto; padding: 40px 0 8px; }
  .steps-head { text-align: center; max-width: 620px; margin: 0 auto 24px; }
  .steps-head h2 { margin: 0; color: #f2f0ec; font-size: clamp(1.5rem, 2.6vw, 1.9rem); font-weight: 900; letter-spacing: -0.02em; }

  .steps-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 16px; list-style: none; margin: 0; padding: 0; }
  .step {
    position: relative; padding: 22px 20px; border-radius: 16px;
    border: 1px solid #24221f; background: linear-gradient(158deg, #171613, #121110);
    display: flex; flex-direction: column;
  }
  .step-n { display: block; font-size: 0.75rem; font-weight: 800; color: #6f6c66; letter-spacing: 0.08em; margin-bottom: 10px; }
  .step h3 { margin: 0 0 6px; font-size: 1.15rem; font-weight: 900; color: #f2f0ec; }
  .step p { margin: 0 0 14px; font-size: 0.86rem; line-height: 1.5; color: #9a9791; flex: 1; }
  .step-link { color: #62db84; font-weight: 800; text-decoration: none; font-size: 0.86rem; }
  .step-link:hover { text-decoration: underline; }
  .step-arrow {
    display: none; position: absolute; top: 50%; right: -20px; transform: translateY(-50%);
    color: #3a3833; font-size: 1.2rem;
  }
  @media (min-width: 900px) { .step-arrow { display: block; } }

  @media (max-width: 900px) {
    .steps-grid { grid-template-columns: 1fr; gap: 12px; }
  }
</style>
