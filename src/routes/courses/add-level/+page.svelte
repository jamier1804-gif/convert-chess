<script lang="ts">
  // Temporary course picker for the "paste your own game" level builder.
  // Lists every real course and links straight to its
  // /courses/<id>/add-level builder — exists so you never have to hand-type
  // a courseId into the URL again. Delete alongside the rest of the custom
  // level feature (see src/routes/courses/[courseId]/add-level/+page.svelte
  // for the full removal list).

  import Navbar from '$lib/components/Navbar.svelte';
  import type { TracksFile } from '$lib/courses/types';

  export let data: { tracks: TracksFile };

  const availableCourses = data.tracks.tracks
    .flatMap((track) => track.courses)
    .filter((course) => course.available);
</script>

<svelte:head>
  <title>Add custom course — pick a course</title>
  <meta name="robots" content="noindex, nofollow" />
</svelte:head>

<Navbar showStreakAndProfile={true} backHref="/" backLabel="Home" />

<div class="page-root">
  <p class="temp-banner">
    Temporary admin tool. Pick which course to add a custom course to — this
    only lists courses that actually exist (static JSON built), since a
    custom course is merged into a real course at request time.
  </p>

  <ul class="course-list">
    {#each availableCourses as course (course.id)}
      <li>
        <a href={`/courses/${course.id}/add-level`}>
          <span class="course-title">{course.title}</span>
          <span class="course-id">{course.id}</span>
        </a>
      </li>
    {/each}
  </ul>
</div>

<style>
  .page-root { max-width: 640px; margin: 0 auto; padding: 24px 24px 80px; font-family: 'Nunito Variable', sans-serif; color: #e8e6df; }
  .temp-banner {
    background: #241b0a; border: 1px solid #4a3a16; color: #e8c97a;
    border-radius: 10px; padding: 12px 16px; font-size: 0.85rem; line-height: 1.5; margin-bottom: 20px;
  }
  .course-list { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 10px; }
  .course-list a {
    display: flex; justify-content: space-between; align-items: center; gap: 12px;
    padding: 14px 16px; border-radius: 12px; border: 1px solid #253c2e;
    background: linear-gradient(158deg, #253c2e, #1d2f24); color: inherit; text-decoration: none;
    transition: border-color 0.18s ease;
  }
  .course-list a:hover { border-color: rgba(182, 235, 136,0.55); }
  .course-title { font-weight: 800; color: #f2f0ec; }
  .course-id { font-size: 0.78rem; color: #8a877e; }
</style>
