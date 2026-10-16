<script lang="ts">
  import { EXAM_PASS_MARK, EXAM_SIZE, type Level } from '$lib/levels';
  import type { ExamRecord } from '$lib/journey/journey';

  export let level: Level;
  export let exam: ExamRecord | null;
  export let recommended = false;

  $: cleared = !!exam?.passed;
  $: status = exam?.perfect
    ? `Cleared · ${EXAM_SIZE}/${EXAM_SIZE}`
    : cleared
      ? `Cleared · best ${exam!.best}/${EXAM_SIZE}`
      : exam
        ? `Best ${exam.best}/${EXAM_SIZE} · ${EXAM_PASS_MARK} to pass`
        : `${EXAM_SIZE} positions · ${EXAM_PASS_MARK} to pass`;
</script>

<a
  class="exam"
  class:cleared
  class:perfect={exam?.perfect}
  class:recommended
  href={`/levels/${level.id}/exam`}
  aria-label={`Level ${level.label} exam: ${cleared ? 'cleared' : 'not cleared yet'}. ${status}`}
>
  <span class="medal">
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M8 21h8M12 17v4M17 4H7v6a5 5 0 0 0 10 0V4Z" />
      <path d="M17 5h3a2 2 0 0 1 2 2 4 4 0 0 1-4 4M7 5H4a2 2 0 0 0-2 2 4 4 0 0 0 4 4" />
    </svg>
  </span>
  <span class="title">Level {level.label} exam</span>
  <span class="status">{status}</span>
  {#if recommended}<span class="cue">Take the exam</span>{/if}
</a>

<style>
  .exam { flex: none; position: relative; display: flex; flex-direction: column; align-items: center; gap: 6px; width: 170px; color: inherit; text-decoration: none; -webkit-tap-highlight-color: transparent; }
  .exam:focus-visible { outline: none; }
  .exam:focus-visible .medal { box-shadow: 0 0 0 3px #0a0a09, 0 0 0 5px #f5f3ee; }

  /* An octagon medal: the one shape on the path that isn't a skill. */
  .medal {
    display: grid; place-items: center; width: 92px; height: 92px;
    clip-path: polygon(30% 0, 70% 0, 100% 30%, 100% 70%, 70% 100%, 30% 100%, 0 70%, 0 30%);
    background: linear-gradient(#2a2822, #1b1a17); transition: transform .15s ease;
  }
  .medal svg { width: 40px; height: 40px; fill: none; stroke: #8f8b84; stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; }
  .exam:hover .medal { transform: translateY(-2px) scale(1.02); }
  .exam:active .medal { transform: translateY(2px); }

  .recommended .medal { background: linear-gradient(#2e7a47, #1d4f2d); }
  .recommended .medal svg { stroke: #eafff0; }
  .cleared .medal { background: linear-gradient(#f6d36b, #c99a22); }
  .cleared .medal svg { stroke: #2a1f00; }
  .perfect .medal { background: linear-gradient(#fff1b8, #e0ad2b); }

  .title { color: #f5f3ee; font-size: .92rem; font-weight: 900; text-align: center; }
  .status { color: #8f8b84; font-size: .72rem; font-weight: 700; text-align: center; white-space: nowrap; }
  .title, .status { position: relative; z-index: 1; padding: 0 6px; background: #0a0a09; border-radius: 6px; }
  .cleared .status { color: #f2c94c; }

  .cue { position: relative; z-index: 1; margin-top: 2px; padding: 4px 11px; border-radius: 999px; background: #62db84; color: #07150a; font-size: .68rem; font-weight: 950; letter-spacing: .08em; text-transform: uppercase; }
  @media (prefers-reduced-motion: reduce) { .medal { transition: none; } }
</style>
