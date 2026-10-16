<script lang="ts">
  import { EXAM_PASS_MARK, EXAM_SIZE, type Level } from '$lib/levels';
  import type { ExamRecord } from '$lib/journey/journey';

  export let level: Level;
  export let exam: ExamRecord | null;
  export let recommended = false;
  $: cleared = !!exam?.passed;
  $: status = exam?.perfect
    ? `Perfect score · ${EXAM_SIZE}/${EXAM_SIZE}`
    : cleared ? `Cleared · best ${exam!.best}/${EXAM_SIZE}`
    : exam ? `Best ${exam.best}/${EXAM_SIZE} · ${EXAM_PASS_MARK} to pass`
    : `${EXAM_SIZE} positions · ${EXAM_PASS_MARK} to pass`;
</script>

<a class="exam" class:cleared class:perfect={exam?.perfect} class:recommended href={`/levels/${level.id}/exam`} aria-label={`Level ${level.label} exam: ${cleared ? 'cleared' : 'not cleared yet'}. ${status}`}>
  <span class="medal" aria-hidden="true">
    <svg viewBox="0 0 24 24"><path d="M8 21h8M12 17v4M17 4H7v6a5 5 0 0 0 10 0V4Z" /><path d="M17 5h3a2 2 0 0 1 2 2 4 4 0 0 1-4 4M7 5H4a2 2 0 0 0-2 2 4 4 0 0 0 4 4" /></svg>
  </span>
  <span class="copy">
    {#if recommended}<span class="milestone">Chapter milestone</span>{/if}
    <strong>Level {level.label} exam</strong>
    <span>{status}</span>
  </span>
  <span class="action" class:primary={recommended}>{cleared ? 'Retake' : recommended ? 'Take exam' : 'View'}<svg viewBox="0 0 24 24" aria-hidden="true"><polyline points="9 6 15 12 9 18" /></svg></span>
</a>

<style>
  .exam { display: grid; grid-template-columns: 42px minmax(0, 1fr) auto; align-items: center; gap: 15px; min-height: 92px; padding: 15px 16px 15px 13px; border: 1px solid #4a4023; border-radius: 16px; background: #19170f; color: inherit; text-decoration: none; transition: transform .16s ease, border-color .16s ease, background-color .16s ease, box-shadow .16s ease; }
  .exam:hover { transform: translateY(-2px); border-color: #77652d; background: #1d1a10; box-shadow: 0 10px 28px rgba(0, 0, 0, .18); }
  .exam:active { transform: translateY(0); }
  .exam:focus-visible { outline: 2px solid #f4f1ea; outline-offset: 3px; }
  .medal { display: grid; place-items: center; width: 40px; height: 40px; clip-path: polygon(30% 0, 70% 0, 100% 30%, 100% 70%, 70% 100%, 30% 100%, 0 70%, 0 30%); background: #3b321a; color: #d4b75f; }
  .medal svg { width: 21px; height: 21px; fill: none; stroke: currentColor; stroke-width: 1.9; stroke-linecap: round; stroke-linejoin: round; }
  .copy { display: flex; flex-direction: column; min-width: 0; }
  .copy strong { color: #f3eee0; font-size: .98rem; line-height: 1.25; }
  .copy > span:last-child { margin-top: 4px; color: #978d6c; font-size: .74rem; }
  .milestone { margin-bottom: 4px !important; color: #d8bb62 !important; font-size: .68rem !important; font-weight: 850; letter-spacing: .08em; text-transform: uppercase; }
  .action { display: inline-flex; align-items: center; gap: 3px; padding: 8px 10px; border-radius: 10px; color: #baa75f; font-size: .75rem; font-weight: 800; white-space: nowrap; }
  .action svg { width: 14px; height: 14px; fill: none; stroke: currentColor; stroke-width: 2.4; stroke-linecap: round; stroke-linejoin: round; }
  .action.primary { padding: 9px 12px; background: #d8b954; color: #211a05; box-shadow: 0 2px 0 #77601a; }
  .recommended { min-height: 104px; border-color: #77652d; background: linear-gradient(110deg, #25200f, #18160e 72%); }
  .cleared .medal { background: linear-gradient(#f1d47b, #bf9026); color: #2a1f00; }
  .perfect { border-color: #8e7530; }
  @media (max-width: 520px) {
    .exam { grid-template-columns: 36px minmax(0, 1fr) auto; gap: 11px; min-height: 80px; padding: 13px 11px; }
    .medal { width: 36px; height: 36px; }
    .action { padding: 7px 3px; font-size: 0; }
    .action svg { width: 18px; height: 18px; }
    .action.primary { padding: 9px 10px; font-size: .72rem; }
  }
  @media (prefers-reduced-motion: reduce) { .exam { transition: none; } .exam:hover { transform: none; } }
</style>
