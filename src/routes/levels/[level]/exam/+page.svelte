<script lang="ts">
  import { onMount, tick } from 'svelte';
  import Navbar from '$lib/components/Navbar.svelte';
  import MiniBoard from '$lib/components/MiniBoard.svelte';
  import SessionPlayer from '$lib/components/session/SessionPlayer.svelte';
  import type { SessionPosition } from '$lib/components/session/types';
  import { unlockAudio } from '$lib/sound';
  import { authedFetch } from '$lib/authedFetch';
  import { authLoading, currentUser, showSignInModal } from '$lib/stores/auth';
  import { track } from '$lib/analytics';
  import { triggerWinConfetti } from '$lib/confetti';
  import { claimGuestLevelsOnce } from '$lib/levelClaim';
  import { recordActivity, type ActivityResult } from '$lib/journey/activity';
  import { examFeedback } from '$lib/journey/examFeedback';
  import { scoreExam, skillBreakdown, type ExamPositionResult, type ExamScore, type SkillScore } from '$lib/exam';
  import { MOVE_CAP } from '$lib/practice/finish';
  import { EXAM_PASS_MARK, EXAM_SIZE, LEVEL_DISCLAIMER } from '$lib/levels';

  interface LessonLink { title: string; href: string; practiceHref: string | null }
  interface SkillInfo { id: string; name: string; glyph: 'K' | 'Q' | 'R' | 'P'; lessons: LessonLink[] }
  export let data: {
    level: {
      id: number; label: string; name: string; challengeName: string; examPitch: string; examLive: boolean;
      plan: { theme: string; skillId: string; count: number }[];
      skills: SkillInfo[];
    };
    next: { id: number; label: string; name: string } | null;
  };

  type Phase = 'intro' | 'loading' | 'playing' | 'summary' | 'review' | 'unavailable';

  const level = data.level;
  const storageKey = `cc_level_exam_${level.id}`;
  let phase: Phase = 'intro';
  let examId: string | null = null;
  let positions: SessionPosition[] = [];
  let results: (ExamPositionResult | null)[] = [];
  let score: ExamScore | null = null;
  let skills: SkillScore[] | null = null;
  let reward: ActivityResult | null = null;
  let heading: HTMLHeadingElement;
  /** This level was already cleared before this attempt (so no new badge). */
  let alreadyCleared = false;

  $: skillName = (id: string) => level.skills.find((skill) => skill.id === id)?.name ?? id;
  $: feedback = examFeedback(skills ?? [], skillName);
  $: misses = positions.filter((position) => results[position.index] && !results[position.index]!.passed);
  $: firstWeak = feedback.weak.length ? level.skills.find((skill) => skill.id === feedback.weak[0].skillId) : null;
  // Graded practice of the weakest skill feeds straight back into mastering it.
  $: practiseHref = firstWeak ? `/practice/skill/${firstWeak.id}` : '/journey';
  $: journeyHref = score?.passed && data.next ? `/journey#chapter-${data.next.id}` : `/journey#chapter-${level.id}`;

  const GOAL_TEXT = { win: 'to win', draw: 'to hold the draw', mate: 'to checkmate', promote: 'to win', 'win-pawn': 'to win' } as const;
  const PIECE_GLYPH = { K: '♔︎', Q: '♕︎', R: '♖︎', P: '♙︎' } as const;

  function skillGlyph(id: string) {
    return PIECE_GLYPH[level.skills.find((skill) => skill.id === id)?.glyph ?? 'K'];
  }

  function missText(position: SessionPosition, result: ExamPositionResult): string {
    if (result.passed) return '';
    if (result.reason === 'resigned') return 'Given up.';
    if (result.reason === 'repetition') return 'Repeated the position three times: a draw.';
    if (result.reason === 'move_cap') return `Still ${position.goal === 'draw' ? 'holding' : 'winning'} after ${MOVE_CAP} moves, but not finished.`;
    const played = result.played ? `${result.played} ` : 'Your move ';
    const lost = result.reason === 'stalemate' ? 'stalemated the king.' : position.goal === 'draw' ? 'lost the draw.' : 'threw away the win.';
    const fix = result.alternatives?.length ? ` ${position.goal === 'draw' ? 'Held' : 'Kept it'}: ${result.alternatives.join(', ')}.` : '';
    return `${played}${lost}${fix}`;
  }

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
    reward = null;
    remember(examId);
    track('level_exam_started', { level: level.id });
    phase = 'playing';
  }

  async function show(next: Phase) {
    phase = next;
    await tick();
    heading?.focus();
    window.scrollTo({ top: 0 });
  }

  function onDone(event: CustomEvent<{ results: (ExamPositionResult | null)[]; score: ExamScore | null; skills: SkillScore[] | null }>) {
    results = event.detail.results;
    score = event.detail.score ?? scoreExam(results, positions.length);
    skills = event.detail.skills ?? skillBreakdown(positions, results);
    remember(null);
    if (score.complete) {
      track('level_exam_finished', { level: level.id, score: score.score, passed: score.passed, perfect: score.perfect });
      if (examId) void recordActivity({ kind: 'session', sessionId: examId }).then((result) => { reward = result; });
      if (score.passed) setTimeout(() => triggerWinConfetti(), 350);
    }
    void show('summary');
  }

  function retry() {
    examId = null;
    positions = [];
    void startExam();
  }

  async function loadCleared() {
    const response = await authedFetch('/api/levels/progress', { cache: 'no-store' }).catch(() => null);
    const body = response?.ok ? await response.json() : null;
    alreadyCleared = !!(body?.progress as { level: number; passed: boolean }[] | undefined)?.some((row) => row.level === level.id && row.passed);
  }

  onMount(() => {
    void loadCleared();
    let saved: string | null = null;
    try { saved = localStorage.getItem(storageKey); } catch { /* optional */ }
    if (saved && level.examLive) void resume(saved);
  });

  $: if (!$authLoading && $currentUser && phase === 'summary') void claimGuestLevelsOnce($currentUser.id);
</script>

<svelte:head><title>{level.challengeName} — ConvertChess</title></svelte:head>

<div class="page">
  <Navbar showStreakAndProfile={true} mobileTitle={level.challengeName} mobileBackHref="/journey" />

  {#if phase === 'playing' && examId}
    {#key examId}
      <SessionPlayer
        sessionId={examId}
        {positions}
        {results}
        title={level.challengeName}
        {skillName}
        on:done={onDone}
        on:unavailable={() => (phase = 'unavailable')}
      />
    {/key}
  {:else}
    <main class="card-wrap">
      {#if !level.examLive}
        <section class="card">
          <span class="eyebrow">{level.label} ELO</span>
          <h1 bind:this={heading} tabindex="-1">This challenge is being built</h1>
          <p>We only open a level challenge once every position has been checked against the tablebase. Prepare with the lessons for {level.name} in the meantime.</p>
          <a class="primary link" href={`/journey#chapter-${level.id}`}>Back to the journey</a>
        </section>
      {:else if phase === 'intro' || phase === 'loading'}
        <section class="card intro">
          <span class="medal-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24"><path d="M8 21h8M12 17v4M17 4H7v6a5 5 0 0 0 10 0V4Z" /><path d="M17 5h3a2 2 0 0 1 2 2 4 4 0 0 1-4 4M7 5H4a2 2 0 0 0-2 2 4 4 0 0 0 4 4" /></svg>
          </span>
          <span class="eyebrow">{level.challengeName} · {level.label} ELO</span>
          <h1 bind:this={heading} tabindex="-1">{level.examPitch}</h1>
          <p>Win or hold each position against an opponent that never makes a mistake.</p>
          <div class="facts">
            <div><strong>{EXAM_SIZE}</strong><span>positions</span></div>
            <div><strong>{EXAM_PASS_MARK}</strong><span>to pass</span></div>
            <div><strong>{EXAM_SIZE}/{EXAM_SIZE}</strong><span>perfect</span></div>
          </div>
          <ul class="plan" aria-label="What’s tested">
            {#each level.plan as slot}
              <li aria-label={`${skillName(slot.skillId)}, ${slot.count} positions`}>
                <span class="piece" aria-hidden="true">{skillGlyph(slot.skillId)}</span>
                <span class="plan-name">{skillName(slot.skillId)}</span>
                <strong><span aria-hidden="true">×</span>{slot.count}</strong>
              </li>
            {/each}
          </ul>
          <p class="small">No hints and no takebacks. One move that throws the result away ends that position. Free players get one level challenge a day.</p>
          <button class="primary" on:click={startExam} disabled={phase === 'loading'}>{phase === 'loading' ? 'Dealing your positions…' : 'Start challenge'}</button>
          <a class="secondary link" href={`/journey#chapter-${level.id}`}>Prepare first</a>
        </section>
      {:else if phase === 'unavailable'}
        <section class="card">
          <h1 bind:this={heading} tabindex="-1">The challenge is temporarily unavailable</h1>
          <p>We couldn’t reach the server just now. Nothing was lost; please try again in a minute.</p>
          <a class="primary link" href="/journey">Back to the journey</a>
        </section>
      {:else if phase === 'summary' && score?.passed}
        <section class="card pass">
          <div class="badge" class:perfect={score.perfect} aria-hidden="true">
            <span class="badge-label">{level.label}</span>
          </div>
          <span class="eyebrow gold">{score.perfect ? 'Perfect score' : alreadyCleared ? 'Passed again' : 'Badge earned'}</span>
          <h1 bind:this={heading} tabindex="-1" class="cleared">{level.challengeName} cleared!</h1>
          <p class="sub">{level.name} · {score.score}/{score.total} positions</p>
          {#if reward && (reward.awarded > 0 || reward.current > 0)}
            <div class="chips">
              {#if reward.awarded > 0}<span class="chip-xp">+{reward.awarded} XP</span>{/if}
              {#if reward.current > 0}<span class="chip-plain">{reward.current}-day streak</span>{/if}
            </div>
          {/if}
          {#if data.next}
            <p class="next">Next up: <strong>{data.next.label} ELO · {data.next.name}</strong></p>
          {:else}
            <p class="next">That’s the most advanced level we have. Expert technique is being written.</p>
          {/if}
          {#if !$currentUser}<p class="guest">Sign up to keep your badge on every device.</p>{/if}
          <div class="actions">
            {#if !$currentUser}<button class="primary" on:click={() => showSignInModal()}>Save my badge</button>{/if}
            <a class={`${$currentUser ? 'primary' : 'secondary'} link`} href={journeyHref}>Continue journey</a>
            {#if misses.length}<button class="secondary" on:click={() => show('review')}>Review mistakes</button>{/if}
            {#if $currentUser}<a class="text link" href="/profile#achievements">View achievement</a>{/if}
          </div>
          <p class="disclaimer">{LEVEL_DISCLAIMER}</p>
        </section>
      {:else if phase === 'summary' && score}
        <section class="card fail">
          <span class="eyebrow">{level.challengeName}</span>
          <h1 bind:this={heading} tabindex="-1">{score.score >= EXAM_PASS_MARK - 2 ? 'Almost there!' : 'Good practice run'}</h1>
          <p class="sub">You scored {score.score}/{score.total}. {EXAM_PASS_MARK} passes.</p>
          <p>{feedback.line}</p>
          {#if skills}
            <ul class="breakdown">
              {#each skills as entry}
                {@const info = level.skills.find((skill) => skill.id === entry.skillId)}
                <li class:weak={entry.passed < entry.total}>
                  <div class="row"><span>{skillName(entry.skillId)}</span><strong>{entry.passed}/{entry.total}</strong></div>
                  {#if entry.passed < entry.total && info?.lessons.length}
                    <div class="links">
                      {#each info.lessons as lesson}
                        <a href={lesson.practiceHref ?? lesson.href}>{lesson.title}{lesson.practiceHref ? ' · drills' : ''}</a>
                      {/each}
                    </div>
                  {/if}
                </li>
              {/each}
            </ul>
          {/if}
          <div class="actions">
            <a class="primary link" href={practiseHref}>Practise weak skills</a>
            <button class="secondary" on:click={retry}>Try challenge again</button>
            {#if misses.length}<button class="text" on:click={() => show('review')}>Review mistakes</button>{/if}
          </div>
          {#if !$currentUser}<p class="guest">Sign up to keep your results and track your progress. <button class="inline" on:click={() => showSignInModal()}>Sign up</button></p>{/if}
          <p class="disclaimer">{LEVEL_DISCLAIMER}</p>
        </section>
      {:else if phase === 'review'}
        <section class="card wide">
          <span class="eyebrow">{level.challengeName}</span>
          <h1 bind:this={heading} tabindex="-1">Review mistakes</h1>
          <p>The positions you missed, with the move that went wrong and what kept the result.</p>
          <ol class="misses">
            {#each misses as position (position.id)}
              <li>
                <MiniBoard fen={position.fen} orientation={position.sideToPlay} size={112} />
                <div>
                  <span class="miss-skill">{skillName(position.skillId)}</span>
                  <strong>{position.sideToPlay === 'white' ? 'White' : 'Black'} {GOAL_TEXT[position.goal]}</strong>
                  <p>{missText(position, results[position.index]!)}</p>
                </div>
              </li>
            {/each}
          </ol>
          <button class="primary" on:click={() => show('summary')}>Back to my result</button>
        </section>
      {/if}
    </main>
  {/if}
</div>

<style>
  .page{min-height:100vh;background:#0b0b09;color:#eeeae3;font-family:Inter,sans-serif}
  .card-wrap{display:grid;place-items:start center;padding:28px 16px 60px}
  .card{display:flex;flex-direction:column;gap:12px;width:min(100%,520px);padding:26px;border:1px solid #2c2a25;border-radius:20px;background:#151410;box-sizing:border-box}
  .card.wide{width:min(100%,640px)}
  .eyebrow{color:#62db84;font-size:.72rem;font-weight:900;letter-spacing:.12em;text-transform:uppercase}
  .eyebrow.gold{color:#f2c94c}
  h1{margin:0;font-size:clamp(1.6rem,4.6vw,2.1rem);letter-spacing:-.02em;line-height:1.1;outline:none}
  p{margin:0;color:#b7b2a9;line-height:1.55}
  .sub{color:#d6d2ca;font-weight:700}
  .small{font-size:.82rem;color:#7f7b74}

  .intro{border-color:#3d3320;background:radial-gradient(120% 120% at 50% 0%,#221d10 0%,#151410 55%)}
  .medal-icon{display:grid;place-items:center;width:64px;height:64px;clip-path:polygon(30% 0,70% 0,100% 30%,100% 70%,70% 100%,30% 100%,0 70%,0 30%);background:linear-gradient(#f6d36b,#c99a22)}
  .medal-icon svg{width:30px;height:30px;fill:none;stroke:#2a1f00;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round}
  .facts{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
  .facts div{display:flex;flex-direction:column;align-items:center;padding:12px 6px;border-radius:12px;background:#1d1c18;border:1px solid #302e28}
  .facts strong{font-size:1.35rem;color:#f5f3ee;font-variant-numeric:tabular-nums}
  .facts span{color:#8f8b84;font-size:.7rem;font-weight:800;text-transform:uppercase;letter-spacing:.06em}
  .plan{list-style:none;margin:2px 0;padding:0;display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:8px}
  .plan li{position:relative;display:grid;grid-template-columns:auto 1fr;grid-template-rows:1fr auto;align-items:center;column-gap:9px;min-height:76px;padding:10px 11px;border:1px solid #342f23;border-radius:14px;background:linear-gradient(145deg,#211e16,#191814);overflow:hidden}
  .piece{grid-row:1 / 3;color:#e7c35c;font-family:'Segoe UI Symbol','DejaVu Sans','Noto Sans Symbols 2',serif;font-size:2.35rem;line-height:1;text-shadow:0 0 20px rgba(231,195,92,.15)}
  .plan-name{align-self:end;overflow:hidden;color:#aaa59a;font-size:.68rem;font-weight:800;line-height:1.2;text-overflow:ellipsis;white-space:nowrap}
  .plan strong{align-self:start;justify-self:start;margin-top:3px;padding:2px 8px;border:1px solid #765f22;border-radius:999px;background:#33280e;color:#f4d572;font-size:.76rem;font-weight:950;letter-spacing:.03em;box-shadow:0 2px 8px rgba(0,0,0,.2)}

  .pass{align-items:center;text-align:center;border-color:#6b5520;background:radial-gradient(120% 90% at 50% 0%,#3a2e10 0%,#17140c 65%)}
  .badge{display:grid;place-items:center;width:120px;height:120px;margin:4px 0 6px;clip-path:polygon(30% 0,70% 0,100% 30%,100% 70%,70% 100%,30% 100%,0 70%,0 30%);background:linear-gradient(#f6d36b,#c99a22);animation:badge-in .7s cubic-bezier(.2,1.4,.4,1) both}
  .badge.perfect{background:linear-gradient(#fff1b8,#e0ad2b)}
  .badge-label{color:#2a1f00;font-size:1.9rem;font-weight:950;letter-spacing:-.03em;font-variant-numeric:tabular-nums}
  .cleared{text-transform:uppercase;letter-spacing:.01em}
  .chips{display:flex;gap:6px;justify-content:center}
  .chip-xp{padding:4px 11px;border-radius:999px;background:#62db84;color:#07150a;font-weight:950;font-size:.82rem;animation:xp-pop .5s .5s cubic-bezier(.2,1.6,.4,1) both}
  .chip-plain{padding:4px 11px;border-radius:999px;background:#3a2a12;color:#ffc46b;font-weight:900;font-size:.82rem}
  .next{color:#d6d2ca}
  .next strong{color:#f5f3ee}
  .pass .actions{width:100%}

  .breakdown{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:6px}
  .breakdown li{display:flex;flex-direction:column;gap:6px;padding:10px 12px;border-radius:12px;background:#1d1c18;border:1px solid #2a2823}
  .breakdown .row{display:flex;justify-content:space-between;color:#d6d2ca;font-size:.92rem}
  .breakdown li.weak{border-color:#5a4520}
  .breakdown li.weak strong{color:#f2c94c}
  .links{display:flex;flex-wrap:wrap;gap:6px}
  .links a{padding:5px 10px;border-radius:999px;border:1px solid #2d6b3d;color:#8ce8a6;font-size:.8rem;font-weight:800;text-decoration:none}
  .links a:hover{background:#142018}

  .misses{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:10px}
  .misses li{display:flex;gap:14px;align-items:flex-start;padding:12px;border-radius:14px;background:#1d1c18;border:1px solid #2a2823}
  .misses li > div{display:flex;flex-direction:column;gap:4px;min-width:0}
  .miss-skill{color:#62db84;font-size:.68rem;font-weight:900;letter-spacing:.08em;text-transform:uppercase}
  .misses p{font-size:.88rem}

  .guest{color:#82d99a}
  .inline{padding:0;border:0;background:none;color:#62db84;font:inherit;font-weight:900;text-decoration:underline;cursor:pointer}
  .disclaimer{color:#6f6b64;font-size:.74rem;line-height:1.5}
  .actions{display:flex;flex-direction:column;gap:9px}
  .primary,.secondary,.text{box-sizing:border-box;width:100%;border:0;border-radius:12px;padding:14px 16px;font:inherit;font-weight:900;cursor:pointer;text-align:center}
  .primary{background:#62db84;color:#07150a;box-shadow:0 4px 0 #2b7a45}
  .primary:active{transform:translateY(2px);box-shadow:0 2px 0 #2b7a45}
  .primary:disabled{opacity:.7;cursor:progress}
  .secondary{background:#24221e;color:#d1cdc5;border:1px solid #39362f}
  .text{padding:8px;background:none;color:#a8a49c}
  .primary:focus-visible,.secondary:focus-visible,.text:focus-visible,.links a:focus-visible{outline:2px solid #f5f3ee;outline-offset:3px}
  .link{display:block;text-decoration:none}
  @keyframes badge-in{from{opacity:0;transform:scale(.4) rotate(-20deg)}}
  @keyframes xp-pop{from{opacity:0;transform:scale(.6)}}
  @media(prefers-reduced-motion:reduce){.badge,.chip-xp{animation:none}}
</style>
