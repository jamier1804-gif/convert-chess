<script lang="ts">
  // "N reviews due" widget — the entry point into a spaced-repetition
  // session. Reads the Leitner schedule (spacedRepetition.ts), which
  // diagnostics.ts auto-enrolls concepts into once they're detected weak.
  // Renders nothing until something is actually due, so it never nags.
  import { reviewSchedule, dueConcepts } from '$lib/training/spacedRepetition';
  import { CONCEPT_INFO } from '$lib/endgame/concepts';

  $: due = dueConcepts($reviewSchedule);
  $: labels = due.map((c) => CONCEPT_INFO[c].label);
  $: href = `/train?concepts=${due.join(',')}`;
</script>

{#if due.length}
  <a class="review-due card" {href}>
    <div class="review-due-copy">
      <span class="review-due-k">{due.length === 1 ? 'Review due' : `${due.length} reviews due`}</span>
      <span class="review-due-v">{labels.join(', ')}</span>
    </div>
    <span class="review-due-cta">Start review →</span>
  </a>
{/if}

<style>
  .review-due {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 1rem;
    text-decoration: none;
    color: inherit;
    padding: 1rem 1.25rem;
    border: 1px solid rgba(67, 199, 106, 0.35);
    background: rgba(67, 199, 106, 0.08);
    border-radius: 0.75rem;
    transition: background 0.15s ease, border-color 0.15s ease;
  }
  .review-due:hover {
    background: rgba(67, 199, 106, 0.14);
    border-color: rgba(67, 199, 106, 0.55);
  }
  .review-due-copy {
    display: flex;
    flex-direction: column;
    gap: 0.15rem;
    min-width: 0;
  }
  .review-due-k {
    font-size: 0.75rem;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.04em;
    color: #43c76a;
  }
  .review-due-v {
    font-size: 0.95rem;
    font-weight: 500;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .review-due-cta {
    flex-shrink: 0;
    font-size: 0.9rem;
    font-weight: 600;
    color: #43c76a;
    white-space: nowrap;
  }
</style>
