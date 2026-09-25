<script lang="ts">
  interface Step { n: string; title: string; body: string; }
  const STEPS: Step[] = [
    { n: '01', title: 'Learn', body: 'Learn the technique through a structured guided lesson.' },
    { n: '02', title: 'Test', body: 'Solve the same type of position without guidance.' },
    { n: '03', title: 'Pressure', body: 'Play the position against engine resistance and prove you can execute it.' },
    { n: '04', title: 'Improve', body: 'Use your results to identify what to train next.' },
  ];
</script>

<section class="loop" id="how-it-works">
  <div class="loop-head">
    <span class="loop-label">How it works</span>
    <h2>A deliberate-practice loop, not a course library.</h2>
    <p>Every technique goes through the same four stages before it counts as learned.</p>
  </div>
  <ol class="loop-grid">
    {#each STEPS as s, i (s.title)}
      <li class="loop-step">
        <span class="loop-n">{s.n}</span>
        <h3>{s.title}</h3>
        <p>{s.body}</p>
        {#if i < STEPS.length - 1}<span class="loop-arrow" aria-hidden="true">→</span>{/if}
      </li>
    {/each}
  </ol>
</section>

<style>
  .loop { width: 100%; max-width: 1120px; margin: 0 auto; padding: 40px 0 8px; }
  .loop-head { text-align: center; max-width: 620px; margin: 0 auto 28px; }
  .loop-label { display: block; margin-bottom: 8px; color: #62db84; font-size: 0.72rem; font-weight: 800; letter-spacing: 0.14em; text-transform: uppercase; }
  .loop-head h2 { margin: 0 0 8px; color: #f2f0ec; font-size: clamp(1.5rem, 2.6vw, 1.9rem); font-weight: 900; letter-spacing: -0.02em; }
  .loop-head p { margin: 0; color: #9a9791; font-size: 0.95rem; line-height: 1.5; }

  .loop-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 16px; list-style: none; margin: 0; padding: 0; }
  .loop-step {
    position: relative; padding: 22px 18px; border-radius: 16px;
    border: 1px solid #24221f; background: linear-gradient(158deg, #171613, #121110);
  }
  .loop-n { display: block; font-size: 0.75rem; font-weight: 800; color: #6f6c66; letter-spacing: 0.08em; margin-bottom: 10px; }
  .loop-step h3 { margin: 0 0 6px; font-size: 1.1rem; font-weight: 900; color: #f2f0ec; }
  .loop-step p { margin: 0; font-size: 0.86rem; line-height: 1.45; color: #9a9791; }
  .loop-arrow {
    display: none; position: absolute; top: 50%; right: -20px; transform: translateY(-50%);
    color: #3a3833; font-size: 1.2rem;
  }
  @media (min-width: 900px) { .loop-arrow { display: block; } }

  @media (max-width: 900px) {
    .loop-grid { grid-template-columns: repeat(2, 1fr); }
  }
  @media (max-width: 560px) {
    .loop-grid { grid-template-columns: 1fr; gap: 12px; }
  }
</style>
