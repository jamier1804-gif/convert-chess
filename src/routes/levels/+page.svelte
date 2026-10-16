<script lang="ts">
  import Navbar from '$lib/components/Navbar.svelte';
  import Footer from '$lib/components/Footer.svelte';
  import { currentUser, authLoading } from '$lib/stores/auth';
  import { authedFetch } from '$lib/authedFetch';
  import { track } from '$lib/analytics';
  import { claimGuestLevelsOnce } from '$lib/levelClaim';
  import { EXAM_PASS_MARK, EXAM_SIZE, LEVEL_DISCLAIMER } from '$lib/levels';
  import type { LadderLevel } from './+page.server';
  import '$lib/styles/theme.css';

  export let data: { levels: LadderLevel[] };

  interface Progress { level: number; best: number; passed: boolean; perfect: boolean; attempts: number }
  let progress = new Map<number, Progress>();
  let progressLoaded = false;
  let loadedFor: string | null | undefined = undefined;

  async function loadProgress() {
    const response = await authedFetch('/api/levels/progress', { cache: 'no-store' }).catch(() => null);
    const body = response?.ok ? await response.json() : { progress: [] };
    progress = new Map((body.progress as Progress[]).map((row) => [row.level, row]));
    progressLoaded = true;
  }

  $: if (!$authLoading && loadedFor !== ($currentUser?.id ?? null)) {
    loadedFor = $currentUser?.id ?? null;
    const user = $currentUser;
    void (user ? claimGuestLevelsOnce(user.id) : Promise.resolve()).then(loadProgress);
  }

  $: current = [...data.levels].reverse().find((level) => progress.get(level.id)?.passed) ?? null;
  $: next = current ? data.levels.find((level) => level.id > current!.id) ?? null : null;
  $: firstLiveExam = data.levels.find((level) => level.examLive) ?? null;
  $: target = next?.examLive ? next : (current ? next : firstLiveExam);

  function examHref(level: LadderLevel) { return `/levels/${level.id}/exam`; }
</script>

<svelte:head>
  <title>Endgame levels — ConvertChess</title>
  <meta name="description" content="Climb the ConvertChess endgame ladder from 1000 to 2000+ ELO. Learn the key endgames, then clear each level challenge against a perfect opponent." />
</svelte:head>

<Navbar showStreakAndProfile={true} />

<div class="page-root">
  <header class="intro">
    <span class="eyebrow">ConvertChess Endgame Level</span>
    <h1>Climb the endgame ladder.</h1>
    <p>Every ELO stage teaches the endgames you should know there. Clear its level challenge—{EXAM_PASS_MARK} of {EXAM_SIZE} positions against an opponent that never makes a mistake—to prove it.</p>

    <div class="status" aria-live="polite">
      {#if !progressLoaded}
        <div class="status-card skeleton" aria-hidden="true"></div>
      {:else}
        <div class="status-card">
          <span class="status-label">Your endgame level</span>
          <strong class="status-value">{current ? `${current.label} ELO` : 'Not placed yet'}</strong>
          {#if current && progress.get(current.id)?.perfect}<span class="gold">Perfect score</span>{/if}
        </div>
        {#if target}
          <div class="status-card next">
            <span class="status-label">{current ? 'Next' : 'Start here'}</span>
            <strong class="status-value">{target.label} ELO</strong>
            <span class="status-sub">{target.name}</span>
            {#if target.examLive}
              <a class="cta" href={examHref(target)} on:click={() => track('level_exam_cta_clicked', { level: target?.id, source: 'ladder_status' })}>{target.challengeName} →</a>
            {:else}
              <span class="status-sub">Challenge coming soon. Prepare with its lessons below.</span>
            {/if}
          </div>
        {/if}
      {/if}
    </div>
    <p class="note">{LEVEL_DISCLAIMER}</p>
    <a class="journey-link" href="/journey">Learn these skills step by step in your Endgame Journey →</a>
  </header>

  <ol class="ladder">
    {#each data.levels as level (level.id)}
      {@const mine = progress.get(level.id)}
      <li class="rung" class:passed={mine?.passed} class:live={level.examLive} id={`level-${level.id}`}>
        <div class="rung-num">{level.label}<small>ELO</small></div>
        <div class="rung-body">
          <div class="rung-head">
            <h2>{level.name}</h2>
            {#if mine?.perfect}<span class="chip gold-chip">Gold · {EXAM_SIZE}/{EXAM_SIZE}</span>
            {:else if mine?.passed}<span class="chip pass-chip">Passed · {mine.best}/{EXAM_SIZE}</span>
            {:else if mine}<span class="chip best-chip">Best {mine.best}/{EXAM_SIZE}</span>
            {:else if level.examLive}<span class="chip live-chip">Challenge open</span>
            {:else}<span class="chip soon-chip">Challenge coming soon</span>{/if}
          </div>
          <p class="summary">{level.summary}</p>
          {#if level.skills.length}
            <ul class="skills">
              {#each level.skills as skill}
                <li>
                  <span class="skill-name">{skill.name}{#if level.examLive && skill.examined}<span class="tested" title="Tested in the level challenge">· tested</span>{/if}</span>
                  {#if skill.lessons.length}
                    <span class="skill-lessons">
                      {#each skill.lessons as lesson, i}{#if i}, {/if}<a href={lesson.href}>{lesson.title}</a>{/each}
                    </span>
                  {/if}
                </li>
              {/each}
            </ul>
          {:else}
            <p class="empty">Lessons for this level are on the way.</p>
          {/if}
          {#if level.examLive}
            <a class="rung-cta" href={examHref(level)} on:click={() => track('level_exam_cta_clicked', { level: level.id, source: 'ladder_rung' })}>
              {mine?.passed ? `Retake ${level.challengeName}` : mine ? `Try ${level.challengeName} again` : level.challengeName} →
            </a>
          {/if}
        </div>
      </li>
    {/each}
  </ol>

  <Footer />
</div>

<style>
  .page-root { max-width: 920px; margin: 0 auto; padding: 0 40px; font-family: 'Inter', sans-serif; color: #eeeae3; }
  .intro { padding: clamp(26px, 4vw, 44px) 0 24px; text-align: center; }
  .eyebrow { display: block; margin-bottom: 9px; color: #62db84; font-size: .72rem; font-weight: 800; letter-spacing: .14em; text-transform: uppercase; }
  .intro h1 { margin: 0 auto; color: #f5f3ee; font-size: clamp(2.2rem, 4.4vw, 3.4rem); line-height: 1; letter-spacing: -.05em; font-weight: 950; }
  .intro > p { max-width: 60ch; margin: 14px auto 0; color: #b5b1a8; line-height: 1.55; }
  .intro .note { font-size: .78rem; color: #7f7b74; }
  .journey-link { display: inline-block; margin-top: 10px; color: #62db84; font-weight: 800; font-size: .9rem; text-decoration: none; }
  .journey-link:hover { text-decoration: underline; }
  .status { display: grid; grid-template-columns: 1fr 1.4fr; gap: 10px; max-width: 620px; margin: 24px auto 0; text-align: left; }
  .status-card { display: flex; flex-direction: column; gap: 4px; min-height: 92px; padding: 16px; border: 1px solid #2c2a25; border-radius: 14px; background: #151410; box-sizing: border-box; }
  .status-card.next { border-color: #326a40; background: #111a13; }
  .status-card.skeleton { grid-column: 1 / -1; background: #151410; }
  .status-label { color: #8f8b84; font-size: .7rem; font-weight: 800; letter-spacing: .1em; text-transform: uppercase; }
  .status-value { font-size: 1.6rem; font-weight: 950; letter-spacing: -.03em; color: #f5f3ee; }
  .status-sub { color: #a8a49c; font-size: .82rem; }
  .gold { color: #f2c94c; font-size: .78rem; font-weight: 900; }
  .cta { margin-top: 8px; padding: 10px 14px; border-radius: 10px; background: #62db84; color: #07150a; font-weight: 900; text-align: center; text-decoration: none; }
  .ladder { list-style: none; margin: 8px 0 56px; padding: 0; display: flex; flex-direction: column; gap: 10px; }
  .rung { display: grid; grid-template-columns: 96px 1fr; gap: 16px; padding: 18px; border: 1px solid #2c2a25; border-radius: 16px; background: #151410; }
  .rung-num small { display: block; margin-top: 2px; font-size: .56rem; letter-spacing: .1em; }
  .rung.live { border-color: #326a40; }
  .rung.passed { border-color: #2d6b3d; background: #111a13; }
  .rung-num { font-size: 1.7rem; font-weight: 950; letter-spacing: -.04em; color: #62db84; font-variant-numeric: tabular-nums; }
  .rung:not(.live):not(.passed) .rung-num { color: #6f6b64; }
  .rung-head { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px; }
  .rung h2 { margin: 0; font-size: 1.2rem; color: #f5f3ee; }
  .chip { padding: 3px 9px; border-radius: 999px; font-size: .68rem; font-weight: 900; white-space: nowrap; }
  .live-chip { color: #07150a; background: #62db84; }
  .soon-chip { color: #b7b2a9; background: #24221e; }
  .pass-chip { color: #cfeedd; background: #1c3a26; }
  .gold-chip { color: #2a1f00; background: #f2c94c; }
  .best-chip { color: #f7e4d3; background: #3a2616; }
  .summary { margin: 6px 0 10px; color: #b5b1a8; font-size: .9rem; line-height: 1.5; }
  .skills { margin: 0; padding: 0; list-style: none; display: flex; flex-direction: column; gap: 7px; }
  .skills li { display: flex; flex-direction: column; gap: 2px; font-size: .84rem; }
  .skill-name { color: #e6e2da; font-weight: 800; }
  .tested { margin-left: 6px; color: #62db84; font-weight: 800; font-size: .74rem; }
  .skill-lessons { color: #8f8b84; }
  .skill-lessons a { color: #b7b2a9; text-decoration: none; }
  .skill-lessons a:hover { color: #fff; text-decoration: underline; }
  .empty { margin: 0; color: #7f7b74; font-size: .84rem; }
  .rung-cta { display: inline-block; margin-top: 14px; padding: 10px 16px; border-radius: 10px; background: #62db84; color: #07150a; font-weight: 900; text-decoration: none; }
  @media (max-width: 640px) {
    .page-root { padding: 0 16px; }
    .status { grid-template-columns: 1fr; }
    .rung { grid-template-columns: 1fr; gap: 6px; }
  }
</style>
