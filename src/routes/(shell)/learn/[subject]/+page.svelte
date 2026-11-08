<script lang="ts">
  import PathNode from '$lib/components/redesign/PathNode.svelte';
  import Rail from '$lib/components/redesign/Rail.svelte';
  import ShellIcon from '$lib/components/redesign/ShellIcon.svelte';
  import { computeTotals, courseStats, examplesIn } from '$lib/redesign/progress';
  import { isPremium } from '$lib/stores/tier';
  import type { HomePageData } from '$lib/redesign/types';
  import type { Subject } from '$lib/redesign/subjects';

  export let data: HomePageData & { subject: Subject };

  // The trail winds left and right so a long list of courses reads as a path.
  const WIND = [0, 46, 74, 46, 0, -46, -74, -46];
  const wind = (i: number) => WIND[i % WIND.length];

  $: subject = data.subject;
  $: totals = computeTotals(data.levels, $courseStats);
  $: pct = totals.total ? (totals.learned / totals.total) * 100 : 0;

  type TrailNode = { id: string; title: string; href: string | null; done: boolean; pct: number; premium: boolean; sub: string };
  type Unit = { key: string; label: string; title: string; nodes: TrailNode[] };

  // Only endgames has content; other subjects show an outline of units and nodes.
  $: units = (subject.live
    ? data.levels.map((level) => ({
        key: String(level.id), label: level.label, title: level.name,
        nodes: level.courses.map((course) => {
          const s = $courseStats[course.id] ?? { learned: 0, learnedLessons: 0 };
          const total = examplesIn(course);
          return {
            id: course.id, title: course.title, href: `/learn/${subject.id}/${course.id}`,
            done: s.learnedLessons >= course.lessons.length, pct: total ? (s.learned / total) * 100 : 0,
            premium: !course.free && !$isPremium, sub: course.free ? 'Free' : 'Premium',
          };
        }),
      }))
    : [1, 2, 3].map((n) => ({
        key: `ph-${n}`, label: `Unit ${n}`, title: 'Unit title',
        nodes: Array.from({ length: 4 }, (_, i) => ({ id: `ph-${n}-${i}`, title: 'Course title', href: null, done: false, pct: 0, premium: false, sub: '' })),
      }))) as Unit[];

  // The first unfinished course is "up next".
  $: nextId = subject.live ? units.flatMap((u) => u.nodes).find((n) => !n.done)?.id : undefined;
</script>

<svelte:head><title>{subject.name} | ConvertChess</title></svelte:head>

<div class="page s-{subject.id}">
  <div class="main">
    <a class="back" href="/"><ShellIcon name="back" size={16} /> All subjects</a>

    <header class="banner">
      <span class="badge"><img src="/pieces/cburnett/{subject.piece}.svg" alt="" width="52" height="52" /></span>
      <div class="copy">
        <span class="ui-eyebrow">{subject.live ? 'Subject' : 'Coming soon'}</span>
        <h1 class="ui-h1">{subject.name}</h1>
        <p class="ui-lede">{subject.blurb}</p>
      </div>
      {#if subject.live}
        <div class="meter"><span>{totals.learned} / {totals.total}</span><small>positions learned</small><span class="ui-bar"><i style="width:{pct}%"></i></span></div>
      {/if}
    </header>

    {#if !subject.live}
      <p class="soon-note"><ShellIcon name="spark" size={16} /> {subject.name} courses are being built. The path below shows how it will look. <a href="/learn/endgames">Try Endgames meanwhile <ShellIcon name="arrow" size={14} stroke={2.5} /></a></p>
    {/if}

    <div class="trail" class:dim={!subject.live}>
      {#each units as unit (unit.key)}
        <section class="unit" aria-label="{unit.label}: {unit.title}">
          <div class="unit-head"><div><span class="ui-eyebrow">{unit.label}</span><strong>{unit.title}</strong></div></div>
          {#each unit.nodes as node, i (node.id)}
            <PathNode
              href={node.href} title={node.title} sub={node.sub} offset={wind(i)} pct={node.pct}
              state={!node.href ? 'locked' : node.done ? 'done' : node.id === nextId ? 'current' : node.premium ? 'locked' : 'open'} />
          {/each}
          <PathNode href={null} title="Unit challenge" offset={wind(unit.nodes.length)} state="locked" />
        </section>
      {/each}
    </div>
  </div>

  <Rail />
</div>

<style>
  .page { display: grid; grid-template-columns: minmax(0, 1fr) 300px; gap: 32px; align-items: start; }
  .main { min-width: 0; }
  .back { display: inline-flex; align-items: center; gap: 7px; margin-bottom: 20px; color: var(--muted); font-size: 12px; font-weight: 850; }
  .back:hover { color: var(--text); }
  .banner {
    display: flex; align-items: center; gap: 20px; padding: 24px 28px; border-radius: var(--r-xl);
    background: color-mix(in srgb, var(--c) 14%, var(--surface)); border: 1px solid color-mix(in srgb, var(--c) 40%, var(--line));
  }
  .badge { display: grid; place-items: center; flex: none; width: 84px; height: 84px; border-radius: 24px; background: color-mix(in srgb, var(--c) 24%, var(--surface-2)); box-shadow: 0 5px 0 color-mix(in srgb, var(--c) 35%, var(--bg)); }
  .copy { flex: 1; min-width: 0; }
  .copy .ui-eyebrow { color: var(--c); }
  .copy .ui-h1 { margin-top: 6px; font-size: clamp(28px, 3vw, 36px); }
  .copy .ui-lede { margin-top: 6px; font-size: 14px; }
  .meter { flex: none; width: 170px; display: grid; gap: 4px; }
  .meter span:first-child { font-size: 22px; font-weight: 900; letter-spacing: -.03em; }
  .meter small { color: var(--muted); font-size: 11px; font-weight: 700; margin-bottom: 4px; }
  .soon-note { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; margin-top: 16px; padding: 13px 16px; border: 1px dashed var(--line-strong); border-radius: var(--r-md); color: var(--muted); font-size: 13px; }
  .soon-note a { display: inline-flex; align-items: center; gap: 5px; color: var(--accent); font-weight: 850; }

  .trail { margin-top: 28px; }
  .trail.dim { opacity: .6; }
  .unit { padding-bottom: 36px; }
  .unit-head {
    margin-bottom: 30px; padding: 16px 20px; border-radius: var(--r-lg); background: var(--c); color: var(--accent-ink);
    box-shadow: 0 4px 0 color-mix(in srgb, var(--c) 40%, #000);
  }
  .unit-head .ui-eyebrow { color: color-mix(in srgb, var(--accent-ink) 75%, transparent); }
  .unit-head strong { display: block; margin-top: 3px; font-size: 18px; letter-spacing: -.02em; font-weight: 900; }
  .unit :global(.node) { margin-bottom: 18px; }

  @media (max-width: 1100px) { .page { grid-template-columns: 1fr; } }
  @media (max-width: 640px) { .banner { flex-wrap: wrap; padding: 20px; } .meter { width: 100%; } .badge { width: 64px; height: 64px; } .badge img { width: 40px; height: 40px; } }
</style>
