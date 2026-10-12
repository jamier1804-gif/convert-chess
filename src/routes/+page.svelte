<script lang="ts">
  import { onMount, tick } from "svelte";
  import GameCard from "$lib/components/GameCard.svelte";
  import CourseCard from "$lib/components/CourseCard.svelte";
  import Navbar from "$lib/components/Navbar.svelte";
  import Footer from "$lib/components/Footer.svelte";
  import { authLoading, currentUser } from "$lib/stores/auth";
  import { isPremium, tierState } from "$lib/stores/tier";
  import { track } from "$lib/analytics";
  import { GAMES } from "$lib/data/skills";
  import { freeLessonKeys, isFreeLesson } from "$lib/courses/entitlements";
  import {
    DEFAULT_COURSE_HREF,
    hasCourseProgress,
    readLastCourseHref,
    readLineProgress,
  } from "$lib/courses/progress";
  import type { TracksFile } from "$lib/courses/types";
  import "$lib/styles/theme.css";

  export let data: { catalog: TracksFile };

  /* ───────────────────────── Tracks of courses ──────────────────────────── */

  interface CourseCardData {
    id: string;
    courseId: string;
    title: string;
    description: string;
    startFen: string | null;
    completed: boolean;
    href: string;
    ctaLabel: string;
    comingSoon: boolean;
    /** One of the section's free lessons. */
    free?: boolean;
  }
  interface TrackSection {
    id: string;
    title: string;
    description: string;
    courses: CourseCardData[];
    courseLinks: { id: string; title: string }[];
  }
  function buildTrackSections(catalog: TracksFile, includeProgress = false): TrackSection[] {
    const freeLessons = freeLessonKeys(catalog);
    return catalog.tracks.map((track): TrackSection => {
      const loaded = track.courses.flatMap((course): CourseCardData[] => {
        const planned = (lessons: string[]): CourseCardData[] =>
          lessons.map((lesson, index) => ({
            id: `${course.id}-planned-${index}`,
            courseId: course.id,
            title: lesson,
            description: course.description,
            startFen: null,
            completed: false,
            href: "",
            ctaLabel: "Coming soon",
            comingSoon: true,
          }));
        if (!course.available) return planned(course.lessons ?? []);
        if (!course.levels?.length) return [];
        return course.levels.map((level): CourseCardData => {
          const completed = includeProgress && Boolean(readLineProgress(course.id, level.id).learnCompletedAt);
          return {
            id: `${course.id}:${level.id}`,
            courseId: course.id,
            free: isFreeLesson(freeLessons, course.id, level.id),
            title: level.title,
            description: level.description,
            startFen: level.startFen,
            completed,
            href: `/courses/${course.id}/${level.id}/learn`,
            ctaLabel: completed ? "Review lesson" : "Start lesson",
            comingSoon: false,
          };
        }).concat(planned(course.plannedLessons ?? []));
      });
      return {
        id: track.id,
        title: track.title,
        description: track.description,
        courses: loaded,
        courseLinks: track.courses.filter((course) => course.available).map((course) => ({ id: course.id, title: course.title })),
      };
    });
  }

  let trackSections: TrackSection[] = buildTrackSections(data.catalog);
  let tracksState: "loading" | "loaded" | "error" = "loaded";
  let expandedTracks = new Set(data.catalog.tracks[0] ? [data.catalog.tracks[0].id] : []);
  let continueLearningHref = DEFAULT_COURSE_HREF;
  let startedCourse = false;

  // The homepage's first free lesson; the course list until the manifest loads.
  $: firstFreeHref =
    trackSections.flatMap((t) => t.courses).find((c) => c.free && !c.comingSoon)?.href ?? "#courses";
  // Practice nudge: positions from the player's own games (Premium). Guests,
  // free and unconnected players are asked to connect; connected players see
  // how many are waiting, and a scan older than AUTO_RESCAN_DAYS is redone
  // quietly in the background. Loaded lazily so the scan code stays off the
  // homepage bundle.
  let gamesState: "unknown" | "unlinked" | "linked" = "unknown";
  let gamesWaiting = 0;
  let gamesCheckedFor: string | null = null;
  $: if (!$authLoading && !$currentUser) gamesState = "unlinked";
  $: if ($currentUser && $tierState.loaded && !$isPremium) gamesState = "unlinked";
  $: if ($currentUser && $isPremium && gamesCheckedFor !== $currentUser.id) {
    gamesCheckedFor = $currentUser.id;
    gamesState = "unknown";
    void Promise.all([import("$lib/myGames/client"), import("$lib/myGames/build")]).then(
      async ([{ fetchMyGames, autoRescan }, { positionState }]) => {
        const show = (games: Awaited<ReturnType<typeof fetchMyGames>>) => {
          gamesWaiting = games?.positions.filter((p) => positionState(games.results[p.id]) === "open").length ?? 0;
          gamesState = games ? "linked" : "unlinked";
        };
        show(await fetchMyGames());
        const rescanned = await autoRescan();
        if (rescanned) show(rescanned);
      },
    );
  }

  // Guests never load a tier, so they're gated as soon as auth settles.
  $: lessonsGated = !$isPremium && ($tierState.loaded || (!$authLoading && !$currentUser));
  function toggleTrack(id: string) {
    if (expandedTracks.has(id)) expandedTracks.delete(id);
    else expandedTracks.add(id);
    expandedTracks = expandedTracks; // trigger reactivity
    track("home_track_toggled", {
      track_id: id,
      expanded: expandedTracks.has(id),
    });
  }

  // The course manifest loads after the browser performs its initial hash
  // jump. Re-apply any requested homepage anchor after the tracks have been
  // inserted so links returning from a lesson land on the right section.
  async function restoreHomeAnchor() {
    if (typeof window === "undefined" || !window.location.hash) return;
    const targetId = decodeURIComponent(window.location.hash.slice(1));
    await tick();
    requestAnimationFrame(() => {
      document.getElementById(targetId)?.scrollIntoView({ block: "start" });
    });
  }

  async function loadTracks() {
    tracksState = "loading";
    try {
      const res = await fetch("/lesson-catalog.json");
      if (!res.ok) throw new Error("tracks unavailable");
      const catalog = await res.json() as TracksFile;
      const sections = buildTrackSections(catalog, true);
      trackSections = sections;
      // Collapsed by default, except the first track. A lesson's back link
      // targets its track id, so also reopen that track before scrolling.
      const initialTracks = new Set<string>();
      if (sections[0]) initialTracks.add(sections[0].id);
      if (typeof window !== "undefined" && window.location.hash) {
        const requestedTrackId = decodeURIComponent(window.location.hash.slice(1));
        if (sections.some((section) => section.id === requestedTrackId)) {
          initialTracks.add(requestedTrackId);
        }
      }
      expandedTracks = initialTracks;
      tracksState = "loaded";
      await restoreHomeAnchor();
    } catch {
      tracksState = "error";
      await restoreHomeAnchor();
    }
  }

  /* ───────────────────────── Mode grid stat badges ─────────────────────── */

  let statByGame: Record<string, string | null> = {};
  function readJson(key: string): any {
    try {
      return JSON.parse(localStorage.getItem(key) || "null");
    } catch {
      return null;
    }
  }
  const STAT_UNIT: Record<string, string> = {
    countdown: "solved",
    "safe-or-blunder": "pts",
    "mate-rush": "pts",
    "convert-it": "pts",
    "hold-the-draw": "pts",
  };
  function bestFor(gameKey: string): string | null {
    if (typeof localStorage === "undefined") return null;
    try {
      let n = 0;
      if (gameKey === "countdown") {
        for (let i = 0; i < localStorage.length; i++) {
          const k = localStorage.key(i);
          if (k && k.startsWith("countdown-best-")) {
            const v = parseInt(localStorage.getItem(k) ?? "");
            if (!Number.isNaN(v) && v > n) n = v;
          }
        }
      } else if (gameKey === "safe-or-blunder") {
        n = parseInt(localStorage.getItem("sob-best-run") ?? "") || 0;
      } else if (
        gameKey === "mate-rush" ||
        gameKey === "convert-it" ||
        gameKey === "hold-the-draw"
      ) {
        n = readJson(`${gameKey}-stats`)?.bestScore || 0;
      }
      return n > 0 ? `${n} ${STAT_UNIT[gameKey] ?? "pts"}` : null;
    } catch {
      /* ignore */
    }
    return null;
  }

  onMount(() => {
    track("home_viewed");
    continueLearningHref = readLastCourseHref();
    startedCourse = hasCourseProgress();
    const refreshContinueHref = () => {
      continueLearningHref = readLastCourseHref();
      startedCourse = hasCourseProgress();
    };
    window.addEventListener("cc-progress-synced", refreshContinueHref);
    try {
      const key = "cc_first_seen_at";
      const firstSeen = Number(localStorage.getItem(key));
      if (!firstSeen) {
        localStorage.setItem(key, String(Date.now()));
      } else {
        const daysSinceFirst = Math.floor(
          (Date.now() - firstSeen) / 86_400_000,
        );
        if (daysSinceFirst >= 1)
          track("return_visit", { days_since_first: daysSinceFirst });
      }
    } catch {
      /* analytics storage is best-effort */
    }
    const map: Record<string, string | null> = {};
    for (const g of GAMES) map[g.key] = bestFor(g.key);
    statByGame = map;
    trackSections = buildTrackSections(data.catalog, true);
    void restoreHomeAnchor();
    return () =>
      window.removeEventListener("cc-progress-synced", refreshContinueHref);
  });
</script>

<svelte:head>
  <!-- Start the course manifest download with the page, not after hydration. -->
  <link rel="preload" href="/lesson-catalog.json" as="fetch" crossorigin="anonymous" />
  <title>ConvertChess — Stop throwing away winning endgames</title>
  <meta
    name="description"
    content="Learn the endgame techniques that decide real games, then prove you can convert wins and hold draws against an engine that fights back."
  />
  <meta
    property="og:title"
    content="ConvertChess — Stop throwing away winning endgames"
  />
  <meta
    property="og:description"
    content="Learn the endgame techniques that decide real games, then prove you can convert wins and hold draws against an engine that fights back."
  />
</svelte:head>

<Navbar showStreakAndProfile={true} />

<div class="page-root">
  <section class="hero">
    <div class="hero-copy">
      <span class="connect-eyebrow">Endgames, actually explained</span>
      <h1>Stop throwing away winning endgames.</h1>
      <p>
        Learn the techniques that matter, then practise turning winning
        positions into actual wins against an engine that fights back.
      </p>
      <nav class="hero-links" aria-label="Homepage shortcuts">
        <a
          class="hero-link hero-link-course"
          href={startedCourse ? continueLearningHref : firstFreeHref}
          on:click={() =>
            track("primary_cta_clicked", {
              cta: startedCourse ? "continue_course" : "free_lesson",
            })}>{startedCourse ? "Continue your course" : "Try a free lesson"}</a
        >
        <a
          class="hero-link hero-link-practice"
          href="#practice"
          on:click={() =>
            track("primary_cta_clicked", { cta: "practice_modes" })}
          >Practice modes</a
        >
        <a
          class="hero-link hero-link-info"
          href="/how-it-works"
          on:click={() =>
            track("secondary_cta_clicked", { cta: "how_it_works" })}
          >How it works</a
        >
      </nav>
    </div>
  </section>

  <!-- ── Courses ───────────────────────────────────────────────────────── -->
  <section class="courses" id="courses">
    <div class="arcade-head">
      <div class="arcade-head-text">
        <span class="arcade-label">Courses</span>
        <span class="arcade-sub"
          >Guided lessons on the techniques that win and hold endgames.</span
        >
      </div>
    </div>
    {#if trackSections.length}
      {#each trackSections as t (t.id)}
        {@const expanded = expandedTracks.has(t.id)}
        {@const totalLessons = t.courses.length}
        <div class="track-section" id={t.id}>
          <button
            type="button"
            class="track-head"
            aria-expanded={expanded}
            on:click={() => toggleTrack(t.id)}
          >
            <span class="track-chevron" class:open={expanded}>›</span>
            <h2 class="track-title">{t.title}</h2>
            <span class="track-count"
              >{totalLessons} {totalLessons === 1 ? "lesson" : "lessons"}</span
            >
          </button>
          <div class="courses-grid" hidden={!expanded}>
              {#each t.courses as c (c.id)}
                <CourseCard
                  title={c.title}
                  description={c.description}
                  startFen={c.startFen}
                  linesTotal={1}
                  linesLearned={c.completed ? 1 : 0}
                  progressLabel={c.comingSoon
                    ? "Planned lesson"
                    : c.completed
                      ? "Lesson complete"
                      : "Lesson"}
                  completed={c.completed}
                  href={c.href}
                  ctaLabel={c.ctaLabel}
                  comingSoon={c.comingSoon}
                  locked={!c.comingSoon && !c.free && lessonsGated}
                />
              {/each}
          </div>
          <nav class="course-landing-links" aria-label={`${t.title} course pages`} hidden={!expanded}>
            {#each t.courseLinks as course}
              <a href={`/courses/${course.id}`}>View {course.title} course →</a>
            {/each}
          </nav>
        </div>
      {/each}
    {:else if tracksState === "loading"}
      <div
        class="course-loading"
        aria-live="polite"
        aria-label="Loading courses"
      >
        <div class="course-loading-head skeleton"></div>
        <div class="courses-grid">
          <div class="course-loading-card skeleton"></div>
          <div class="course-loading-card skeleton"></div>
        </div>
      </div>
    {:else}
      <div class="course-load-error">
        <span>Courses couldn’t load.</span>
        <button type="button" on:click={() => void loadTracks()}
          >Try again</button
        >
      </div>
    {/if}
  </section>

  <!-- Practice modes reinforce the guided path after the visitor understands it. -->
  <section class="arcade" id="practice">
    <div class="arcade-head">
      <div class="arcade-head-text">
        <span class="arcade-label">Practice</span>
        <span class="arcade-sub">
          Five ways to put the courses under pressure — each one trains a
          different part of actually converting an endgame, not just knowing it.
        </span>
      </div>
      {#if $currentUser}
        <a class="progress-link" href="/profile">Your stats →</a>
      {/if}
    </div>
    {#if gamesState === "unlinked"}
      <a class="games-nudge" href="/profile#your-games" on:click={() => track("my_games_promo_clicked", { source: "home" })}>
        <span>
          <strong>Replay the endgames you let slip.</strong>
          Connect your Lichess or Chess.com account and they turn up here as rounds to win back, rescanned every 3 days.
          {#if !$isPremium}<span class="games-nudge-tag">Premium</span>{/if}
        </span>
        <span class="games-nudge-go">Connect →</span>
      </a>
    {:else if gamesState === "linked" && gamesWaiting > 0}
      <p class="games-waiting">
        <strong>{gamesWaiting} {gamesWaiting === 1 ? "endgame" : "endgames"} from your games</strong>
        {gamesWaiting === 1 ? "is" : "are"} waiting as the last round of Convert It and Hold the Draw.
      </p>
    {/if}
    <div class="arcade-grid">
      {#each GAMES as game (game.key)}
        <GameCard {game} stat={statByGame[game.key]} />
      {/each}
    </div>
  </section>

  <Footer />
</div>

<style>
  .page-root {
    position: relative;
    max-width: 1120px;
    margin: 0 auto;
    padding: 0 40px;
    font-family: "Inter", sans-serif;
    min-height: 100vh;
    display: flex;
    flex-direction: column;
  }
  .page-root::before {
    content: "";
    position: fixed;
    inset: 0;
    z-index: -1;
    pointer-events: none;
    background:
      radial-gradient(
        80% 46% at 50% -8%,
        rgba(67, 199, 106, 0.07),
        transparent 62%
      ),
      radial-gradient(
        120% 70% at 50% -18%,
        rgba(255, 255, 255, 0.035),
        transparent 60%
      );
  }

  .hero {
    padding: clamp(26px, 4vw, 44px) 0 24px;
    display: flex;
    justify-content: center;
  }

  /* ── Hero ──────────────────────────────────────────────────────────────── */
  .hero-copy {
    min-width: 0;
    max-width: 780px;
    text-align: center;
  }
  .connect-eyebrow {
    display: block;
    margin-bottom: 9px;
    color: #62db84;
    font-size: 0.72rem;
    font-weight: 800;
    letter-spacing: 0.14em;
    text-transform: uppercase;
  }
  .hero-copy h1 {
    margin: 0 auto;
    max-width: 15ch;
    color: #f5f3ee;
    font-size: clamp(2.35rem, 4.6vw, 3.85rem);
    line-height: 1;
    letter-spacing: -0.05em;
    font-weight: 950;
  }
  .hero-copy > p {
    max-width: 58ch;
    margin: 14px auto 0;
    color: #b5b1a8;
    font-size: 1rem;
    line-height: 1.55;
  }
  @media (max-width: 520px) {
    .hero-link {
      flex-basis: 100%;
    }
  }
  .hero-links {
    width: min(100%, 620px);
    display: flex;
    justify-content: center;
    flex-wrap: wrap;
    gap: 8px;
    margin: 28px auto 0;
  }
  .hero-link {
    flex: 1 1 0;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-height: 40px;
    padding: 0 14px;
    border: 1px solid;
    border-radius: 10px;
    font-size: 0.88rem;
    font-weight: 800;
    text-decoration: none;
    transition:
      color 0.16s ease,
      border-color 0.16s ease,
      background 0.16s ease,
      box-shadow 0.16s ease,
      transform 0.16s ease;
  }
  .hero-link:hover {
    transform: translateY(-1px);
  }
  .hero-link:focus-visible {
    outline: 2px solid currentColor;
    outline-offset: 3px;
  }
  .hero-link-course {
    color: #72f495;
    border-color: rgba(101, 245, 140, 0.62);
    background: rgba(68, 204, 68, 0.09);
    box-shadow:
      inset 0 0 12px rgba(68, 204, 68, 0.07),
      0 0 10px rgba(68, 204, 68, 0.2);
  }
  .hero-link-course:hover {
    color: #a1ffb9;
    border-color: #65f58c;
    background: rgba(68, 204, 68, 0.15);
    box-shadow:
      inset 0 0 14px rgba(68, 204, 68, 0.12),
      0 0 16px rgba(68, 204, 68, 0.36);
  }
  .hero-link-practice {
    color: #ff9e4a;
    border-color: rgba(251, 146, 60, 0.62);
    background: rgba(251, 146, 60, 0.09);
    box-shadow:
      inset 0 0 12px rgba(251, 146, 60, 0.07),
      0 0 10px rgba(251, 146, 60, 0.2);
  }
  .hero-link-practice:hover {
    color: #ffc28a;
    border-color: #ff9e4a;
    background: rgba(251, 146, 60, 0.15);
    box-shadow:
      inset 0 0 14px rgba(251, 146, 60, 0.12),
      0 0 16px rgba(251, 146, 60, 0.36);
  }
  .hero-link-info {
    color: #c6c4bf;
    border-color: rgba(184, 181, 174, 0.5);
    background: rgba(184, 181, 174, 0.07);
    box-shadow:
      inset 0 0 12px rgba(220, 218, 212, 0.05),
      0 0 10px rgba(184, 181, 174, 0.12);
  }
  .hero-link-info:hover {
    color: #f2f0ec;
    border-color: #aaa7a0;
    background: rgba(184, 181, 174, 0.12);
    box-shadow:
      inset 0 0 14px rgba(220, 218, 212, 0.08),
      0 0 16px rgba(184, 181, 174, 0.24);
  }

  /* ── Courses ─────────────────────────────────────────────────────────── */
  .courses {
    width: 100%;
    max-width: 1120px;
    margin: 0 auto;
    padding: 18px 0 0;
  }
  .track-section {
    margin: 0 0 14px;
    scroll-margin-top: 16px;
  }
  .track-section:last-child {
    margin-bottom: 0;
  }
  .track-head {
    display: flex;
    align-items: center;
    gap: 12px;
    width: 100%;
    margin: 0 0 18px;
    padding: 14px 4px;
    border: none;
    background: none;
    cursor: pointer;
    text-align: left;
    border-bottom: 1px solid #211f1c;
  }
  .track-head:hover .track-title {
    color: #ffffff;
  }
  .track-chevron {
    flex-shrink: 0;
    display: inline-block;
    font-size: 1.3rem;
    color: #6f6c66;
    transition: transform 0.18s ease;
  }
  .track-chevron.open {
    transform: rotate(90deg);
  }
  .track-title {
    flex: 1;
    font-size: 1.5rem;
    font-weight: 900;
    letter-spacing: -0.02em;
    color: #f2f0ec;
    margin: 0;
    transition: color 0.15s;
  }
  .track-count {
    flex-shrink: 0;
    font-size: 0.82rem;
    font-weight: 700;
    color: #6f6c66;
  }
  .courses-grid {
    display: flex;
    flex-wrap: wrap;
    gap: 22px;
    margin-bottom: 26px;
  }
  .courses-grid[hidden],
  .course-landing-links[hidden] {
    display: none;
  }
  .courses-grid > :global(.course-card) {
    flex: 1 1 calc(50% - 11px);
    max-width: calc(50% - 11px);
  }
  .course-landing-links { display: flex; flex-wrap: wrap; gap: 10px 18px; margin: -12px 0 28px; }
  .course-landing-links a { color: #8f8b83; font-size: 0.82rem; font-weight: 750; text-decoration: none; }
  .course-landing-links a:hover { color: #7ee29a; }
  .course-loading {
    min-height: 330px;
  }
  .skeleton {
    position: relative;
    overflow: hidden;
    background: #191816;
    border: 1px solid #24221f;
  }
  .skeleton::after {
    content: "";
    position: absolute;
    inset: 0;
    transform: translateX(-100%);
    background: linear-gradient(
      90deg,
      transparent,
      rgba(255, 255, 255, 0.035),
      transparent
    );
    animation: course-shimmer 1.25s infinite;
  }
  .course-loading-head {
    width: 100%;
    height: 64px;
    margin-bottom: 18px;
    border-radius: 10px;
  }
  .course-loading-card {
    flex: 1 1 calc(50% - 11px);
    max-width: calc(50% - 11px);
    min-height: 240px;
    border-radius: 18px;
  }
  .course-load-error {
    min-height: 160px;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 12px;
    color: #8f8c85;
    font-size: 0.9rem;
  }
  .course-load-error button {
    border: 1px solid #34312c;
    border-radius: 9px;
    padding: 8px 12px;
    cursor: pointer;
    background: #1d1b18;
    color: #d8d5cd;
    font: inherit;
    font-weight: 700;
  }
  .course-load-error button:hover {
    border-color: #4a4640;
    color: #fff;
  }
  @keyframes course-shimmer {
    to {
      transform: translateX(100%);
    }
  }
  @media (max-width: 700px) {
    .courses-grid > :global(.course-card),
    .course-loading-card {
      flex-basis: 100%;
      max-width: 100%;
    }
    .course-loading-card:nth-child(2) {
      display: none;
    }
  }
  @media (max-width: 560px) {
    .courses-grid {
      gap: 10px;
      margin-bottom: 18px;
    }
    .course-loading-card {
      min-height: 110px;
      border-radius: 14px;
    }
  }

  /* ── Modes grid ──────────────────────────────────────────────────────── */
  .arcade {
    flex-grow: 1;
    width: 100%;
    max-width: 1040px;
    margin: 0 auto;
    padding: 18px 0 0;
    scroll-margin-top: 16px;
  }
  .arcade-head {
    display: flex;
    align-items: flex-end;
    justify-content: space-between;
    gap: 16px;
    margin: 0 0 14px;
  }
  .arcade-head-text {
    display: flex;
    flex-direction: column;
    gap: 4px;
    min-width: 0;
  }
  .arcade-label {
    font-size: 0.88rem;
    font-weight: 900;
    letter-spacing: 0.18em;
    text-transform: uppercase;
  }
  #courses .arcade-label {
    color: #65f58c;
    text-shadow:
      0 0 8px rgba(68, 204, 68, 0.72),
      0 0 20px rgba(68, 204, 68, 0.34);
  }
  #practice .arcade-label {
    color: #ff9e4a;
    text-shadow:
      0 0 8px rgba(251, 146, 60, 0.72),
      0 0 20px rgba(251, 146, 60, 0.34);
  }
  .arcade-sub {
    font-size: 0.86rem;
    color: #918e86;
    line-height: 1.45;
  }
  .arcade-grid {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 18px;
  }
  .arcade-grid > :global(*) {
    flex: 1 1 calc(33.333% - 12px);
    max-width: calc(33.333% - 12px);
  }
  .arcade-grid > :global(.game-card) {
    min-height: 196px;
    padding: 22px;
    opacity: 0.88;
  }
  .arcade-grid > :global(.game-card:hover) {
    opacity: 1;
  }
  @media (max-width: 900px) {
    .arcade-grid > :global(*) {
      flex-basis: calc(50% - 9px);
      max-width: calc(50% - 9px);
    }
  }
  @media (max-width: 560px) {
    .arcade .arcade-grid {
      gap: 10px;
    }
    .arcade-grid > :global(*) {
      flex-basis: 100%;
      max-width: 100%;
    }
    .arcade-grid > :global(.game-card) {
      min-height: 0;
      padding: 12px 14px;
    }
  }

  .progress-link {
    font-size: 0.82rem;
    font-weight: 700;
    color: #a8a49c;
    text-decoration: none;
  }
  .progress-link:hover {
    color: #e6e3db;
  }
  .games-nudge {
    display: flex;
    align-items: center;
    gap: 16px;
    margin: 0 0 18px;
    padding: 14px 18px;
    border: 1px solid #2a2928;
    border-radius: 14px;
    background: linear-gradient(145deg, rgba(24, 23, 20, 0.96), rgba(15, 15, 13, 0.98));
    color: #b5b1a8;
    font-size: 0.88rem;
    line-height: 1.45;
    text-decoration: none;
    transition: border-color 0.16s ease;
  }
  .games-nudge:hover {
    border-color: rgba(68, 204, 68, 0.45);
  }
  .games-nudge strong {
    color: #f2f0ec;
  }
  .games-nudge-tag {
    margin-left: 6px;
    padding: 2px 7px;
    border-radius: 6px;
    background: rgba(251, 146, 60, 0.12);
    color: #ff9e4a;
    font-size: 0.7rem;
    font-weight: 800;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    white-space: nowrap;
  }
  .games-nudge-go {
    margin-left: auto;
    color: #65f58c;
    font-weight: 800;
    white-space: nowrap;
  }
  .games-waiting {
    margin: 0 0 18px;
    color: #b5b1a8;
    font-size: 0.88rem;
  }
  .games-waiting strong {
    color: #72f495;
  }
  @media (max-width: 560px) {
    .games-nudge {
      flex-direction: column;
      align-items: flex-start;
      gap: 8px;
    }
    .games-nudge-go {
      margin-left: 0;
    }
  }


  /* Phones: tighter spacing everywhere, but the headline stays the
     biggest thing on the first screen. */
  @media (max-width: 640px) {
    .page-root {
      padding: 0 16px;
    }
    .hero {
      padding: 20px 0 16px;
    }
    .hero-copy h1 {
      font-size: clamp(2.1rem, 11.5vw, 3.1rem);
    }
    .hero-copy > p {
      margin-top: 10px;
      font-size: 0.92rem;
      line-height: 1.45;
    }
    .hero-links {
      margin-top: 14px;
      gap: 6px;
    }
    .hero-link {
      min-height: 44px;
      padding: 0 8px;
      font-size: 0.8rem;
      line-height: 1.15;
      text-align: center;
    }
    .courses,
    .arcade {
      padding-top: 12px;
    }
    .track-head {
      margin-bottom: 12px;
      padding: 10px 2px;
    }
    .track-title {
      font-size: 1.2rem;
    }
    .arcade-grid {
      gap: 14px;
    }
  }
</style>
