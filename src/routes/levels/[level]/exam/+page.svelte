<script lang="ts">
  import { onMount } from 'svelte';
  import Navbar from '$lib/components/Navbar.svelte';
  import SessionPlayer from '$lib/components/session/SessionPlayer.svelte';
  import type { SessionPosition } from '$lib/components/session/types';
  import { unlockAudio } from '$lib/sound';
  import { authedFetch } from '$lib/authedFetch';
  import { authLoading, currentUser, showSignInModal } from '$lib/stores/auth';
  import { track } from '$lib/analytics';
  import { claimGuestLevelsOnce } from '$lib/levelClaim';
  import { recordActivity, type ActivityResult } from '$lib/journey/activity';
  import { scoreExam, type ExamPositionResult, type ExamScore, type SkillScore } from '$lib/exam';
  import { EXAM_PASS_MARK, EXAM_SIZE, LEVEL_DISCLAIMER } from '$lib/levels';

  interface SkillInfo { id: string; name: string; lessons: { title: string; href: string }[] }
  export let data: {
    level: {
      id: number; label: string; name: string; examLive: boolean;
      plan: { theme: string; skillId: string; count: number }[];
      skills: SkillInfo[];
    };
  };

  type Phase = 'intro' | 'loading' | 'playing' | 'summary' | 'unavailable';

  const level = data.level;
  const storageKey = `cc_level_exam_${level.id}`;
  let phase: Phase = 'intro';
  let examId: string | null = null;
  let positions: SessionPosition[] = [];
  let results: (ExamPositionResult | null)[] = [];
  let score: ExamScore | null = null;
  let skills: SkillScore[] | null = null;
  let reward: ActivityResult | null = null;

  $: skillName = (id: string) => level.skills.find((skill) => skill.id === id)?.name ?? id;
  $: weakSkills = (skills ?? []).filter((entry) => entry.passed < entry.total);

  function remember(id: string | null) {
    try { if (id) localStorage.setItem(storageKey, id); else localStorage.removeItem(storageKey); } catch { /* optional */ }
  }

  async function resume(id: string) {
    const response = await authedFetch(`/api/levels/exam/${id}`, { cache: 'no-store' }).catch(() => null);
    if (!response?.ok) { remember(null); return; }
    const body = await response.json() as { examId: string; positions: SessionPosition[]; results: (ExamPositionResult | null)[]; finished: boolean };
    if (body.finished) { remember(null); return; }
    examId = body.examId;
    positions = body.positions;
    results = body.results;
    phase = 'playing';
  }

  async function startExam() {
    unlockAudio();
    phase = 'loading';
    const response = await authedFetch(`/api/levels/${level.id}/exam`, { method: 'POST' }).catch(() => null);
    if (!response?.ok) {
      // 429 opens the paywall (via authedFetch); stay on the intro.
      phase = response?.status === 429 ? 'intro' : 'unavailable';
      return;
    }
    const body = await response.json() as { examId: string; positions: SessionPosition[] };
    examId = body.examId;
    positions = body.positions;
    results = positions.map(() => null);
    score = null;
    skills = null;
    remember(examId);
    track('level_exam_started', { level: level.id });
    phase = 'playing';
  }

  function onDone(event: CustomEvent<{ results: (ExamPositionResult | null)[]; score: ExamScore | null; skills: SkillScore[] | null }>) {
    results = event.detail.results;
    score = event.detail.score ?? scoreExam(results, positions.length);
    skills = event.detail.skills;
    remember(null);
    if (score.complete) track('level_exam_finished', { level: level.id, score: score.score, passed: score.passed, perfect: score.perfect });
    if (score.complete && examId) void recordActivity({ kind: 'session', sessionId: examId }).then((result) => { reward = result; });
    phase = 'summary';
  }

  function retry() {
    examId = null;
    positions = [];
    void startExam();
  }

  onMount(() => {
    let saved: string | null = null;
    try { saved = localStorage.getItem(storageKey); } catch { /* optional */ }
    if (saved && level.examLive) void resume(saved);
  });

  $: if (!$authLoading && $currentUser && phase === 'summary') void claimGuestLevelsOnce($currentUser.id);
</script>

<svelte:head><title>Level {level.label} exam — ConvertChess</title></svelte:head>

<div class="page">
  <Navbar showStreakAndProfile={true} mobileTitle={`Level ${level.label} exam`} mobileBackHref="/journey" />

  {#if phase === 'playing' && examId}
    {#key examId}
      <SessionPlayer
        sessionId={examId}
        {positions}
        {results}
        title={`Level ${level.label} exam`}
        {skillName}
        on:done={onDone}
        on:unavailable={() => (phase = 'unavailable')}
      />
    {/key}
  {:else}
    <main class="card-wrap">
      <section class="card">
        {#if !level.examLive}
          <span class="eyebrow">Level {level.label}</span>
          <h1>Exam coming soon</h1>
          <p>The Level {level.label} exam isn’t ready yet. Prepare with the lessons for {level.name}.</p>
          <a class="primary link" href={`/journey#chapter-${level.id}`}>Back to the journey</a>
        {:else if phase === 'intro' || phase === 'loading'}
          <span class="eyebrow">Level {level.label} exam</span>
          <h1>{level.name}</h1>
          <p>{EXAM_SIZE} positions against an opponent that never makes a mistake. Win or hold each one.</p>
          <div class="facts">
            <div><strong>{EXAM_SIZE}</strong><span>positions</span></div>
            <div><strong>{EXAM_PASS_MARK}</strong><span>to pass</span></div>
            <div><strong>{EXAM_SIZE}/{EXAM_SIZE}</strong><span>for gold</span></div>
          </div>
          <ul class="plan">
            {#each level.plan as slot}<li><span>{skillName(slot.skillId)}</span><strong>×{slot.count}</strong></li>{/each}
          </ul>
          <p class="small">No hints and no takebacks. One move that throws the result away ends that position. Free players get one exam a day.</p>
          <button class="primary" on:click={startExam} disabled={phase === 'loading'}>{phase === 'loading' ? 'Dealing your positions…' : 'Start the exam'}</button>
          <a class="secondary link" href={`/journey#chapter-${level.id}`}>Prepare first</a>
        {:else if phase === 'unavailable'}
          <h1>The exam is temporarily unavailable</h1>
          <p>We couldn’t load the exam right now. Please try again in a minute.</p>
          <a class="primary link" href="/journey">Back to the journey</a>
        {:else if phase === 'summary' && score}
          <span class="eyebrow">Level {level.label} · {level.name}</span>
          <h1>{score.perfect ? `Gold: ${score.score}/${score.total}` : score.passed ? `Passed: ${score.score}/${score.total}` : `${score.score}/${score.total}. Not yet`}</h1>
          <p>{score.passed ? `Level ${level.label} cleared.` : `You need ${EXAM_PASS_MARK} to pass.`}</p>
          {#if reward && reward.awarded > 0}<p class="xp">+{reward.awarded} XP</p>{/if}
          {#if skills}
            <ul class="plan">
              {#each skills as entry}
                <li class:weak={entry.passed < entry.total}><span>{skillName(entry.skillId)}</span><strong>{entry.passed}/{entry.total}</strong></li>
              {/each}
            </ul>
          {/if}
          {#if weakSkills.length}
            <p class="small">Work on:</p>
            <ul class="lessons">
              {#each weakSkills as entry}
                {#each level.skills.find((skill) => skill.id === entry.skillId)?.lessons ?? [] as lesson}
                  <li><a href={lesson.href}>{lesson.title} →</a></li>
                {/each}
              {/each}
            </ul>
          {/if}
          {#if !$currentUser}<p class="guest">Sign up to keep your result and track your progress.</p>{/if}
          <div class="actions">
            {#if !$currentUser}<button class="primary" on:click={() => showSignInModal()}>Save my result</button>{/if}
            <a class={`${$currentUser ? 'primary' : 'secondary'} link`} href="/journey">Continue journey</a>
            <button class="secondary" on:click={retry}>Retry with new positions</button>
          </div>
          <p class="disclaimer">{LEVEL_DISCLAIMER}</p>
        {/if}
      </section>
    </main>
  {/if}
</div>

<style>
  .page{min-height:100vh;background:#0b0b09;color:#eeeae3;font-family:Inter,sans-serif}
  .card-wrap{display:grid;place-items:start center;padding:32px 16px 60px}
  .card{display:flex;flex-direction:column;gap:12px;width:min(100%,520px);padding:26px;border:1px solid #2c2a25;border-radius:20px;background:#151410}
  .eyebrow{color:#62db84;font-size:.72rem;font-weight:900;letter-spacing:.12em;text-transform:uppercase}
  h1{margin:0;font-size:clamp(1.6rem,4vw,2.1rem);letter-spacing:-.02em;line-height:1.1}
  p{margin:0;color:#b7b2a9;line-height:1.55}
  .small{font-size:.82rem;color:#7f7b74}
  .facts{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
  .facts div{display:flex;flex-direction:column;align-items:center;padding:12px 6px;border-radius:12px;background:#1d1c18;border:1px solid #302e28}
  .facts strong{font-size:1.35rem;color:#f5f3ee;font-variant-numeric:tabular-nums}
  .facts span{color:#8f8b84;font-size:.72rem;font-weight:800;text-transform:uppercase;letter-spacing:.06em}
  .plan{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:6px}
  .plan li{display:flex;justify-content:space-between;padding:9px 12px;border-radius:10px;background:#1d1c18;color:#d6d2ca;font-size:.9rem}
  .plan li.weak strong{color:#ff9c9c}
  .lessons{margin:0;padding-left:18px}
  .lessons a{color:#62db84;font-weight:800;text-decoration:none}
  .guest{color:#82d99a}
  .xp{align-self:flex-start;padding:4px 10px;border-radius:999px;background:#62db84;color:#07150a;font-weight:900;font-size:.8rem}
  .disclaimer{color:#6f6b64;font-size:.74rem;line-height:1.5}
  .actions{display:flex;flex-direction:column;gap:9px}
  .primary,.secondary{box-sizing:border-box;width:100%;border:0;border-radius:12px;padding:14px 16px;font:inherit;font-weight:900;cursor:pointer;text-align:center}
  .primary{background:#62db84;color:#07150a;box-shadow:0 4px 0 #2b7a45}
  .primary:disabled{opacity:.7;cursor:progress}
  .secondary{background:#24221e;color:#d1cdc5;border:1px solid #39362f}
  .primary:focus-visible,.secondary:focus-visible{outline:2px solid #f5f3ee;outline-offset:3px}
  .link{display:block;text-decoration:none}
</style>
