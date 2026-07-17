<script lang="ts">
  import { page } from '$app/stores';
  import { getCourse } from '$lib/data/drills';
  import { completedDrills } from '$lib/stores/progress';
  import '$lib/styles/theme.css';
  import Navbar from '$lib/components/Navbar.svelte';
  import { gateCourse } from '$lib/courseGate';

  $: courseId = $page.params.courseId!;
  $: course = getCourse(courseId);
  $: gateCourse(courseId);

  // --- PROGRESS LOGIC ---
  $: totalDrillsCount = learnLevels.reduce((acc: number, lvl: any) => acc + lvl.drills.length, 0) || 0;

  $: courseCompletedCount = course
    ? $completedDrills.filter(id =>
        learnLevels.some((l: any) => l.drills.some((d: any) => d.id === id))
      ).length
    : 0;

  $: courseProgressPct = totalDrillsCount > 0 
    ? Math.round((courseCompletedCount / totalDrillsCount) * 100) 
    : 0;

  function isLevelComplete(level: any) {
    if (!level.drills.length) return false;
    return level.drills.every((d: any) => $completedDrills.includes(d.id));
  }

  $: learnLevels = course?.levels?.filter((l: any) => !l.id.includes('practice')) ?? [];
</script>

<div class="page-container">
  <Navbar backHref="/" backLabel="Dashboard" />

  <main class="content-wrapper">
    {#if !course}
      <div class="error-state">
        <h1>Course Not Found</h1>
        <a href="/" class="cta-button">Return Home</a>
      </div>
    {:else}
      <header class="course-header">
        <div class="header-content">
          <div class="badge-row">
            <span class="badge">COURSE</span>
            {#if courseProgressPct === 100}
              <span class="badge-completed">COMPLETED</span>
            {/if}
          </div>
          
          <h1>{course.title}</h1>
          <p class="subtitle">{course.description}</p>

          <div class="header-progress">
            <div class="progress-labels">
              <span class="prog-text">{courseProgressPct}% Mastered</span>
              <span class="prog-count">{courseCompletedCount} / {totalDrillsCount} Drills</span>
            </div>
            <div class="progress-track">
              <div class="progress-fill" style="width: {courseProgressPct}%"></div>
            </div>
          </div>
        </div>
      </header>

      <div class="level-grid">
        {#if course.levels}
          {#each learnLevels as level, i}
            {@const complete = isLevelComplete(level)}

            <div class="level-card-wrapper">
            <a
              href={`/train/${courseId}/${level.id}`}
              class="level-card"
              class:done={complete}
            >
              <div class="card-left">
                <div class="level-number">
                  {#if complete}
                    <span class="checkmark">✔</span>
                  {:else}
                    <span class="num">{i + 1}</span>
                  {/if}
                </div>
              </div>

              <div class="card-right">
                <div class="card-title-row">
                  <h3>{level.subtitle || `Level ${i+1}`}</h3>
                  {#if complete}
                    <span class="status-badge">DONE</span>
                  {/if}
                </div>

                <p>{level.description}</p>

                <div class="card-meta">
                  <div class="drill-count">
                    <svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                      <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>
                      <line x1="3" y1="9" x2="21" y2="9"></line>
                      <line x1="9" y1="21" x2="9" y2="9"></line>
                    </svg>
                    {level.drills.length} Drills
                  </div>
                  <span class="start-btn">{complete ? 'Review' : 'Start'} →</span>
                </div>
              </div>
            </a>
            </div>
          {/each}
        {:else}
          <p class="empty-state">No levels defined yet.</p>
        {/if}
      </div>
    {/if}
  </main>

  <footer class="app-footer">
    © 2026 ConvertChess
  </footer>
</div>

<style>
  /* --- BASE LAYOUT --- */
  .page-container {
    min-height: 100vh;
    background: #0f0f0f;
    color: white;
    font-family: 'Inter', sans-serif;
    display: flex;
    flex-direction: column;
  }

  .content-wrapper {
    max-width: 800px;
    margin: 0 auto;
    width: 100%;
    padding: 20px 20px 80px 20px;
    flex-grow: 1;
  }

  /* --- HEADER & PROGRESS --- */
  .course-header { margin-bottom: 50px; padding: 40px 0; border-bottom: 1px solid #222; }
  h1 { font-size: 3.5rem; margin: 16px 0; font-weight: 900; letter-spacing: -2px; }
  .subtitle { color: #888; font-size: 1.25rem; max-width: 600px; line-height: 1.6; margin-bottom: 30px; }

  .header-progress { max-width: 440px; background: #1a1a1a; padding: 20px; border-radius: 16px; border: 1px solid #333; }
  .progress-labels { display: flex; justify-content: space-between; margin-bottom: 10px; font-size: 0.9rem; font-weight: 700; }
  .progress-track { height: 10px; background: #2a2a2a; border-radius: 5px; overflow: hidden; }
  .progress-fill { height: 100%; background: #44cc44; box-shadow: 0 0 15px rgba(68, 204, 68, 0.3); transition: width 0.8s ease-out; }

  /* --- LEVEL CARDS --- */
  .level-grid { display: flex; flex-direction: column; gap: 16px; }
  .level-card-wrapper { display: flex; flex-direction: column; gap: 0; }

  .level-card {
    display: flex; gap: 24px; background: #161513; border: 1px solid #2a2a2a;
    padding: 24px; border-radius: 16px; text-decoration: none; color: inherit;
    transition: all 0.2s ease; position: relative; overflow: hidden;
  }
  .level-card:hover { transform: translateY(-3px); border-color: #444; background: #1c1b19; }
  .level-card.done { border-color: rgba(68, 204, 68, 0.3); background: rgba(68, 204, 68, 0.03); }

  /* --- THE BIG NUMBER BOX --- */
  .level-number {
    background: #222; border: 1px solid #333; width: 64px; height: 64px;
    border-radius: 14px; display: flex; align-items: center;
    justify-content: center; color: #44cc44; flex-shrink: 0;
    transition: 0.3s cubic-bezier(0.175, 0.885, 0.32, 1.275);
  }

  .level-card.done .level-number { background: #44cc44; color: #000; border-color: #44cc44; }
  .num { font-size: 2rem; font-weight: 900; line-height: 1; }
  .checkmark { font-size: 2rem; font-weight: bold; }

  /* CARD TEXT */
  .card-right { flex-grow: 1; display: flex; flex-direction: column; justify-content: center; }
  h3 { margin: 0; font-size: 1.4rem; font-weight: 800; color: #fff; }

  .status-badge { font-size: 0.65rem; background: #44cc44; color: #000; padding: 3px 8px; border-radius: 5px; font-weight: 900; }

  p { margin: 8px 0 20px 0; color: #777; line-height: 1.6; font-size: 1rem; max-width: 550px; }

  /* CARD FOOTER */
  .card-meta { display: flex; justify-content: space-between; align-items: center; margin-top: auto; }
  .drill-count { display: flex; align-items: center; gap: 8px; color: #555; font-size: 0.85rem; font-weight: 700; }

  .icon { width: 18px; height: 18px; }

  .start-btn { color: #555; font-weight: 800; font-size: 0.95rem; transition: 0.2s; }
  .level-card:hover .start-btn { color: #44cc44; transform: translateX(5px); }

  .app-footer { text-align: center; padding: 60px; color: #333; font-size: 0.85rem; }

  @media (max-width: 640px) {
    .content-wrapper { padding: 16px 16px 60px; }
    .course-header { padding: 24px 0; margin-bottom: 28px; }
    h1 { font-size: 2.2rem; letter-spacing: -1px; margin: 12px 0; }
    .subtitle { font-size: 1rem; margin-bottom: 20px; }
    .header-progress { padding: 14px; }
    .level-card { padding: 16px; gap: 14px; }
    .level-number { width: 52px; height: 52px; border-radius: 10px; }
    .num { font-size: 1.6rem; }
    h3 { font-size: 1.15rem; }
    p { font-size: 0.88rem; margin-bottom: 14px; }
  }
</style>