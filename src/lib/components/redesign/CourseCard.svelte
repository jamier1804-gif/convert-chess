<script lang="ts">
  import MiniBoard from '$lib/components/MiniBoard.svelte';
  import ShellIcon from './ShellIcon.svelte';
  import type { SubjectId } from '$lib/redesign/subjects';

  /** Where the card goes; null for a placeholder that has no course yet. */
  export let href: string | null;
  export let title: string;
  export let description: string;
  export let fen: string;
  export let subject: SubjectId;
  /** Small coloured line above the title, e.g. "Endgames · 1200 stage". */
  export let kicker: string;
  export let access: 'free' | 'premium' | 'soon' = 'free';
  /** Positions learned / total; null hides the progress bar. */
  export let progress: { done: number; total: number } | null = null;
  /** What `progress` counts: "positions" for endgames, "puzzles" or "lessons" elsewhere. */
  export let unit = 'positions';

  $: pct = progress && progress.total ? Math.min(100, (progress.done / progress.total) * 100) : 0;
  // A Premium course opens its course page (lessons listed, "Unlock with Premium"), so the card does not promise a start.
  $: action = access === 'soon' ? 'Coming soon' : progress?.done ? 'Continue' : access === 'premium' ? 'See course' : 'Start course';
  // Identify well-known endgame families; leave ambiguous techniques generic.
  $: family = subject !== 'endgames' ? null
    : /rook|lucena|philidor|vancura/i.test(title) ? 'rook'
    : /queen/i.test(title) ? 'queen'
    : /pawn|opposition|outflank|shoulder|triangulation/i.test(title) ? 'pawn'
    : null;
  $: familyLabel = family === 'rook' ? 'Rook' : family === 'queen' ? 'Queen' : family === 'pawn' ? 'Pawn' : '';
  $: familyPiece = family === 'rook' ? 'wR' : family === 'queen' ? 'wQ' : 'wP';
</script>

<svelte:element this={href ? 'a' : 'div'} {href} class="ui-card course s-{subject}" class:soon={access === 'soon'} class:family-rook={family === 'rook'} class:family-queen={family === 'queen'} class:family-pawn={family === 'pawn'}>
  <span class="art">
    <span class="board"><MiniBoard {fen} size={116} /></span>
    <span class="ui-chip" class:soon={access === 'soon'}>
      {#if access === 'premium'}<ShellIcon name="lock" size={11} />{/if}
      {access === 'free' ? 'Free' : access === 'premium' ? 'Premium' : 'Soon'}
    </span>
    {#if family}<span class="family-label"><img src="/pieces/cburnett/{familyPiece}.svg" alt="" width="14" height="14" />{familyLabel}</span>{/if}
    {#if progress && progress.total > 0 && progress.done > 0}
      <span class="progress-ring" style={`--progress: ${pct}%`} role="progressbar" aria-label={`${title} ${unit} done`} aria-valuemin="0" aria-valuemax={progress.total} aria-valuenow={Math.min(progress.done, progress.total)} aria-valuetext={`${progress.done} of ${progress.total} ${unit} done`}><span>{Math.round(pct)}%</span></span>
    {/if}
  </span>
  <span class="body">
    <span class="kicker">{kicker}</span>
    <strong>{title}</strong>
    <span class="desc">{description}</span>
    <span class="foot">
      <span class="meta">
        {#if progress?.done}<span>{progress.done}/{progress.total} {unit}</span>{:else if progress}<span>{progress.total} {unit}</span>{/if}
      </span>
      <b>{action}{#if access !== 'soon'}<ShellIcon name="arrow" size={14} stroke={2.5} />{/if}</b>
    </span>
    {#if progress?.done}<span class="ui-bar" style="--c: var(--c)"><i style="width:{pct}%"></i></span>{/if}
  </span>
</svelte:element>

<style>
  .course { display: flex; min-height: 156px; overflow: hidden; transition: border-color .15s, transform .15s; }
  a.course:hover { border-color: var(--c); transform: translateY(-2px); }
  .course.soon { opacity: 1; }
  .course { --art-accent: var(--c); }
  .course.family-pawn { --art-accent: #a7dc7a; }
  .course.family-rook { --art-accent: #8ec8ee; }
  .course.family-queen { --art-accent: #d6a2e9; }
  .art {
    position: relative; flex: 0 0 124px; display: grid; place-items: center;
    background: radial-gradient(circle at 45% 55%, color-mix(in srgb, var(--art-accent) 25%, var(--surface-2)), color-mix(in srgb, var(--art-accent) 7%, var(--surface)) 76%); border-right: 1px solid color-mix(in srgb, var(--art-accent) 25%, var(--line));
  }
  .board { display: block; transform: scale(.72) rotate(-3deg); border-radius: 6px; box-shadow: 0 6px 0 rgba(0, 0, 0, .28); }
  .art .ui-chip { position: absolute; top: 9px; left: 9px; }
  .family-label { position: absolute; bottom: 7px; left: 8px; display: inline-flex; align-items: center; gap: 3px; padding: 3px 6px; border-radius: 6px; background: #102017e8; color: #e4f0df; font-size: 10px; font-weight: 850; }
  .progress-ring { position: absolute; right: 7px; bottom: 7px; display: grid; place-items: center; width: 37px; height: 37px; border-radius: 50%; background: conic-gradient(var(--accent) var(--progress), #526d56 0); box-shadow: 0 2px 8px #0007; }
  .progress-ring span { display: grid; place-items: center; width: 29px; height: 29px; border-radius: 50%; background: #17281d; color: #f3faee; font-size: 9px; font-weight: 900; }
  .body { flex: 1; min-width: 0; display: flex; flex-direction: column; padding: 15px 16px; }
  .kicker { color: var(--c); font-size: 10px; font-weight: 850; letter-spacing: .1em; text-transform: uppercase; }
  strong { margin-top: 7px; font-size: 16px; line-height: 1.25; letter-spacing: -.02em; }
  .desc { margin-top: 6px; color: var(--muted); font-size: 12px; line-height: 1.5; display: -webkit-box; -webkit-line-clamp: 2; line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
  .foot { margin-top: auto; padding-top: 14px; display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 8px; color: var(--faint); font-size: 11px; font-weight: 700; }
  .meta { display: grid; gap: 2px; }
  .meta span { white-space: nowrap; }
  .foot b { display: inline-flex; align-items: center; gap: 5px; padding: 6px 8px; border: 1px solid color-mix(in srgb, var(--c) 48%, var(--line)); border-radius: 8px; color: var(--c); font-weight: 850; white-space: nowrap; transition: background .15s, border-color .15s; }
  a.course:hover .foot b { background: color-mix(in srgb, var(--c) 16%, transparent); border-color: var(--c); }
  .soon .foot b { border-color: transparent; color: var(--muted); }
  .ui-bar { margin-top: 9px; }
  @media (max-width: 480px) { .art { flex-basis: 100px; } .board { transform: scale(.6) rotate(-3deg); } }
</style>
