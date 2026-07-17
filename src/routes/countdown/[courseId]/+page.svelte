<script lang="ts">
  import TimeTrial from '$lib/components/TimeTrial.svelte';
  import { getCourse } from '$lib/data/drills';
  import { page } from '$app/stores';
  import '$lib/chessground.base.css';
  import '$lib/chessground.cburnett.css';
  import '$lib/chessground.custom.css';
  import '$lib/styles/board-theme.css';

  const practiceIdMap: Record<string, string> = {
    'king-pawn':       'kp-practice',
    'rook-endgames':   'rook-practice',
    'queen-vs-pawn':   'queen-pawn-practice',
    'bishop-endgames': 'bishop-practice',
    'smothered-mate':  'level-1',
  };

  $: courseId = $page.params.courseId!;
  $: levelId = practiceIdMap[courseId] ?? '';
  $: course = getCourse(courseId);
  $: level = course?.levels?.find(l => l.id === levelId);
  $: drills = level?.drills ?? [];
  $: initialTime = (() => {
    const t = parseInt($page.url.searchParams.get('time') ?? '90');
    return [60, 90, 120].includes(t) ? t : 90;
  })();
</script>

{#if drills.length > 0}
  <TimeTrial {drills} {courseId} {levelId} {initialTime} />
{:else}
  <div class="error-page">
    <p>No countdown drills found for this course.</p>
    <a href="/">← Back to Home</a>
  </div>
{/if}

<style>
  .error-page {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    height: 100vh;
    gap: 16px;
    color: #888;
    font-family: 'Inter', sans-serif;
  }
  .error-page a {
    color: #44cc44;
    text-decoration: none;
    font-weight: 700;
  }
</style>
