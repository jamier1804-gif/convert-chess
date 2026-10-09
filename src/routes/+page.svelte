<script lang="ts">
  import { onMount, tick } from "svelte";
  import GameCard from "$lib/components/GameCard.svelte";
  import CourseCard from "$lib/components/CourseCard.svelte";
  import Navbar from "$lib/components/Navbar.svelte";
  import { currentUser } from "$lib/stores/auth";
  import { track } from "$lib/analytics";
  import { GAMES } from "$lib/data/skills";
  import { isPremium, tierState } from "$lib/stores/tier";
  import { isFreeCourse } from "$lib/courses/entitlements";
  import {
    DEFAULT_COURSE_HREF,
    hasCourseProgress,
    readLastCourseHref,
    readLineProgress,
  } from "$lib/courses/progress";
  import type { TracksFile } from "$lib/courses/types";
  import { dailyReviewQueue } from "$lib/reviews/schedule";
  import {
    enrollCompletedLessons,
    fetchReviewItems,
  } from "$lib/reviews/client";
  import { goto } from "$app/navigation";
  import { PACK_SPEEDS, USERNAME_RE, type PackSpeed } from "$lib/import";
  import { fetchCurrentPack } from "$lib/pack/client";
  import { isPackExpired, packProgress } from "$lib/pack/build";
  import { unfinishedScan } from "$lib/pack/scanCache";
  import type { TrainingPack } from "$lib/pack/types";
  import "$lib/styles/theme.css";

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
  }
  interface TrackSection {
    id: string;
    title: string;
    description: string;
    courses: CourseCardData[];
  }
  let trackSections: TrackSection[] = [];
  let tracksState: "loading" | "loaded" | "error" = "loading";
  let expandedTracks = new Set<string>();
  let continueLearningHref = DEFAULT_COURSE_HREF;
  let startedCourse = false;

  // Signed-in learners with lessons due see a review prompt above the hero
  // actions. Checked once per visit, after auth settles.
  let reviewsDue = 0;
  let reviewsChecked = false;
  async function loadReviewsDue() {
    reviewsChecked = true;
    await enrollCompletedLessons();
    const items = await fetchReviewItems();
    reviewsDue = items ? dailyReviewQueue(items).length : 0;
  }
  $: if ($currentUser && !reviewsChecked) void loadReviewsDue();

  // The weekly pack: a username form in the hero, or the current pack's
  // status once there is one.
  let pack: TrainingPack | null = null;
  let packChecked = false;
  let packPlatform: "lichess" | "chesscom" = "lichess";
  let packUsername = "";
  let packSpeeds: PackSpeed[] = ["blitz", "rapid"];
  let packFormError = "";
  let resumeHref: string | null = null;
  async function loadPack() {
    packChecked = true;
    const pending = unfinishedScan();
    if (pending) {
      resumeHref = `/pack?${new URLSearchParams({
        platform: pending.platform,
        username: pending.username,
        speeds: pending.speeds.join(","),
      })}`;
    }
    try {
      pack = await fetchCurrentPack();
    } catch {
      pack = null;
    }
  }
  $: if ($currentUser && !packChecked) void loadPack();
  $: packStatus = pack ? packProgress(pack) : null;
  $: packExpired = pack ? isPackExpired(pack) : false;

  function togglePackSpeed(speed: PackSpeed) {
    packSpeeds = packSpeeds.includes(speed)
      ? packSpeeds.filter((s) => s !== speed)
      : [...packSpeeds, speed];
  }

  function submitPackForm() {
    const name = packUsername.trim();
    if (!USERNAME_RE.test(name)) {
      packFormError = "That doesn’t look like a username.";
      return;
    }
    if (!packSpeeds.length) {
      packFormError = "Pick at least one time control.";
      return;
    }
    packFormError = "";
    track("primary_cta_clicked", { cta: "build_pack", platform: packPlatform });
    const params = new URLSearchParams({
      platform: packPlatform,
      username: name,
      speeds: PACK_SPEEDS.filter((s) => packSpeeds.includes(s)).join(","),
    });
    void goto(`/pack?${params}`);
  }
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
  // jump. On narrow screens, inserting the expanded first course track can
  // then push #practice almost a full viewport down again. Re-apply the
  // requested anchor after that layout-changing content has rendered.
  async function restorePracticeAnchor() {
    if (typeof window === "undefined" || window.location.hash !== "#practice")
      return;
    await tick();
    requestAnimationFrame(() => {
      document.getElementById("practice")?.scrollIntoView({ block: "start" });
    });
  }

  async function loadTracks() {
    tracksState = "loading";
    try {
      const res = await fetch("/tracks.json");
      if (!res.ok) throw new Error("tracks unavailable");
      const data: TracksFile = await res.json();
      // The manifest carries only the metadata these cards need. Full lesson
      // files are fetched after a player opens a course, not on the homepage.
      const sections = data.tracks.map((t): TrackSection => {
        const loaded = t.courses.flatMap((course): CourseCardData[] => {
          if (!course.available) {
            return (course.lessons ?? []).map((lesson, index) => ({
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
          }
          if (!course.levels?.length)
            throw new Error(`Level summaries missing for ${course.id}`);
          return course.levels.map((level) => {
            const completed = Boolean(
              readLineProgress(course.id, level.id).learnCompletedAt,
            );
            return {
              id: `${course.id}:${level.id}`,
              courseId: course.id,
              title: level.title,
              description: level.description,
              startFen: level.startFen,
              completed,
              href: `/courses/${course.id}/${level.id}/learn`,
              ctaLabel: completed ? "Review level" : "Start level",
              comingSoon: false,
            };
          });
        });
        return {
          id: t.id,
          title: t.title,
          description: t.description,
          courses: loaded,
        };
      });
      trackSections = sections;
      // Collapsed by default, except the first track — gives a sense of
      // what a course card looks like without the page opening onto a
      // huge wall of them once there are several tracks.
      if (sections[0]) expandedTracks = new Set([sections[0].id]);
      tracksState = "loaded";
      await restorePracticeAnchor();
    } catch {
      tracksState = "error";
      await restorePracticeAnchor();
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
    void loadTracks();
    return () =>
      window.removeEventListener("cc-progress-synced", refreshContinueHref);
  });
</script>

<svelte:head>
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
        Learn the techniques that decide real games, then prove you can convert
        wins and hold draws against an engine that fights back.
      </p>
      {#if resumeHref && !(pack && packStatus && !packExpired)}
        <a class="pack-card" href={resumeHref}>
          <span><strong>Your pack is half built</strong> · pick up where the scan stopped</span>
          <span class="pack-card-go">Finish it →</span>
        </a>
      {:else if pack && packStatus}
        <a class="pack-card" href="/pack">
          <span>
            <strong>This week’s pack</strong>
            {#if packExpired}
              · your new pack is ready to build
            {:else if packStatus.finished}
              · done, {packStatus.correct} of {packStatus.total} right
            {:else}
              · {packStatus.done} of {packStatus.total} done
            {/if}
          </span>
          <span class="pack-card-go"
            >{packExpired ? "Build it" : packStatus.finished ? "See it" : "Continue"} →</span
          >
        </a>
      {:else}
        <form class="pack-form" on:submit|preventDefault={submitPackForm}>
          <p class="pack-form-title">
            Get drills from the endgames you misplayed in your own games.
          </p>
          <div class="pack-form-row">
            <div class="pack-seg" role="radiogroup" aria-label="Site">
              <button
                type="button"
                class:active={packPlatform === "lichess"}
                on:click={() => (packPlatform = "lichess")}>Lichess</button
              >
              <button
                type="button"
                class:active={packPlatform === "chesscom"}
                on:click={() => (packPlatform = "chesscom")}>Chess.com</button
              >
            </div>
            <input
              class="pack-input"
              type="text"
              placeholder="Your username"
              autocomplete="off"
              autocapitalize="off"
              spellcheck="false"
              bind:value={packUsername}
            />
          </div>
          <div class="pack-form-row">
            {#each PACK_SPEEDS as speed}
              <label class="pack-speed">
                <input
                  type="checkbox"
                  checked={packSpeeds.includes(speed)}
                  on:change={() => togglePackSpeed(speed)}
                />
                <span>{speed[0].toUpperCase() + speed.slice(1)}</span>
              </label>
            {/each}
            <button class="pack-submit" type="submit">Build my pack</button>
          </div>
          {#if packFormError}<p class="pack-form-error">{packFormError}</p>{/if}
        </form>
      {/if}
      {#if reviewsDue > 0}
        <a
          class="review-due"
          href="/review"
          on:click={() => track("review_prompt_clicked", { due: reviewsDue })}
        >
          <span
            ><strong
              >{reviewsDue}
              {reviewsDue === 1 ? "lesson" : "lessons"} due for review</strong
            > · about {Math.max(1, Math.round(reviewsDue * 0.75))} min</span
          >
          <span class="review-due-go">Start review →</span>
        </a>
      {/if}
      <div class="hero-actions">
        <a
          class="hero-cta"
          href={continueLearningHref}
          on:click={() =>
            track("primary_cta_clicked", {
              cta: startedCourse ? "continue_course" : "start_course",
              href: continueLearningHref,
            })}>{startedCourse ? "Continue Course" : "Start Course"}</a
        >
        <a
          class="hero-secondary"
          href="#practice"
          on:click={() =>
            track("primary_cta_clicked", { cta: "start_training" })}
          >Start Training</a
        >
        <a
          class="hero-tertiary"
          href="/how-it-works"
          on:click={() =>
            track("secondary_cta_clicked", { cta: "how_it_works" })}
          >How It Works</a
        >
      </div>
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
        {@const totalCourses = t.courses.length}
        <div class="track-section">
          <button
            type="button"
            class="track-head"
            aria-expanded={expanded}
            on:click={() => toggleTrack(t.id)}
          >
            <span class="track-chevron" class:open={expanded}>›</span>
            <h2 class="track-title">{t.title}</h2>
            <span class="track-count"
              >{totalCourses} {totalCourses === 1 ? "course" : "courses"}</span
            >
          </button>
          {#if expanded}
            <div class="courses-grid">
              {#each t.courses as c (c.id)}
                <CourseCard
                  title={c.title}
                  description={c.description}
                  startFen={c.startFen}
                  linesTotal={1}
                  linesLearned={c.completed ? 1 : 0}
                  progressLabel={c.comingSoon
                    ? "Planned level"
                    : c.completed
                      ? "Level complete"
                      : "Level"}
                  completed={c.completed}
                  href={c.href}
                  ctaLabel={c.ctaLabel}
                  comingSoon={c.comingSoon}
                  locked={!c.comingSoon &&
                    !isFreeCourse(c.courseId) &&
                    $tierState.loaded &&
                    !$isPremium}
                />
              {/each}
            </div>
          {/if}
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
        <span class="arcade-label">Training modes</span>
        <span class="arcade-sub">
          Five ways to put the courses under pressure — each one trains a
          different part of actually converting an endgame, not just knowing it.
        </span>
      </div>
      {#if $currentUser}
        <a class="progress-link" href="/profile">Your stats →</a>
      {/if}
    </div>
    <div class="arcade-grid">
      {#each GAMES as game (game.key)}
        <GameCard {game} stat={statByGame[game.key]} />
      {/each}
    </div>
  </section>

  <footer class="app-footer">
    <div class="footer-links">
      <a href="/privacy">Privacy Policy</a>
      <a href="/terms">Terms of Service</a>
      <a href="/support">Support</a>
      <a href="/courses/add-level">Add custom level</a>
    </div>
    <div class="footer-copy">© 2026 ConvertChess. All rights reserved.</div>
  </footer>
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
  .pack-form {
    max-width: 560px;
    margin: 24px auto 0;
    padding: 16px;
    border: 1px solid #2a2928;
    border-radius: 14px;
    background: #121210;
    text-align: left;
  }
  .pack-form-title {
    margin: 0 0 12px;
    color: #e6e3db;
    font-size: 0.95rem;
    font-weight: 700;
  }
  .pack-form-row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 10px 16px;
  }
  .pack-form-row + .pack-form-row {
    margin-top: 12px;
  }
  .pack-seg {
    display: inline-flex;
    background: #1a1917;
    border: 1px solid #2a2928;
    border-radius: 10px;
    padding: 3px;
  }
  .pack-seg button {
    border: none;
    background: none;
    color: #9a978f;
    font: inherit;
    font-size: 0.85rem;
    font-weight: 800;
    padding: 7px 12px;
    border-radius: 8px;
    cursor: pointer;
  }
  .pack-seg button.active {
    background: #2c2a26;
    color: #f2f0ec;
  }
  .pack-input {
    flex: 1 1 180px;
    min-width: 0;
    padding: 10px 12px;
    border-radius: 10px;
    border: 1px solid #2a2928;
    background: #1a1917;
    color: #f2f0ec;
    font: inherit;
    font-size: 0.95rem;
  }
  .pack-input:focus {
    outline: none;
    border-color: #44cc44;
  }
  .pack-speed {
    display: flex;
    align-items: center;
    gap: 7px;
    color: #d8d5cd;
    font-size: 0.9rem;
    cursor: pointer;
  }
  .pack-speed input {
    width: 17px;
    height: 17px;
    accent-color: #44cc44;
  }
  .pack-submit {
    margin-left: auto;
    padding: 10px 16px;
    border: none;
    border-radius: 10px;
    background: #44cc44;
    color: #071009;
    font: inherit;
    font-size: 0.9rem;
    font-weight: 850;
    cursor: pointer;
  }
  .pack-form-error {
    margin: 10px 0 0;
    color: #f87171;
    font-size: 0.85rem;
  }
  .pack-card {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    flex-wrap: wrap;
    max-width: 560px;
    margin: 24px auto 0;
    padding: 14px 16px;
    border-radius: 12px;
    border: 1px solid #2a2928;
    background: #121210;
    color: #b1aea6;
    font-size: 0.92rem;
    text-decoration: none;
  }
  .pack-card strong {
    color: #f2f0ec;
  }
  .pack-card-go {
    color: #44cc44;
    font-weight: 850;
  }
  .pack-card:hover {
    border-color: #3a3833;
  }
  @media (max-width: 520px) {
    .pack-submit {
      width: 100%;
      margin-left: 0;
    }
  }
  .review-due {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    flex-wrap: wrap;
    max-width: 520px;
    margin: 20px auto 0;
    padding: 12px 16px;
    border-radius: 12px;
    border: 1px solid rgba(167, 139, 250, 0.35);
    background: rgba(167, 139, 250, 0.1);
    color: #e6e3db;
    font-size: 0.9rem;
    text-decoration: none;
  }
  .review-due strong {
    color: #f2f0ec;
  }
  .review-due-go {
    color: #c4b5fd;
    font-weight: 850;
  }
  .review-due:hover {
    border-color: rgba(167, 139, 250, 0.6);
  }
  .hero-actions {
    display: flex;
    justify-content: center;
    gap: 12px;
    margin-top: 20px;
    flex-wrap: wrap;
  }
  .hero-cta,
  .hero-secondary,
  .hero-tertiary {
    padding: 13px 18px;
    border-radius: 11px;
    font-size: 0.9rem;
    font-weight: 850;
    text-decoration: none;
  }
  .hero-cta {
    color: #071009;
    background: #44cc44;
  }
  .hero-secondary {
    color: #1a0d02;
    border: 1px solid #ffad55;
    background: #fb923c;
  }
  .hero-secondary:hover {
    background: #ffa353;
    border-color: #ffb66c;
  }
  .hero-tertiary {
    color: #d8d5cd;
    border: 1px solid #34312c;
    background: transparent;
  }
  .hero-tertiary:hover {
    border-color: #4a4640;
    color: #fff;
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
  .courses-grid > :global(.course-card) {
    flex: 1 1 calc(50% - 11px);
    max-width: calc(50% - 11px);
  }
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
    .arcade-grid > :global(*) {
      flex-basis: 100%;
      max-width: 100%;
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

  .app-footer {
    border-top: 1px solid #1a1917;
    padding: 26px 4px;
    margin-top: 44px;
    display: flex;
    justify-content: space-between;
    align-items: center;
    color: #747169;
    font-size: 0.8rem;
    font-weight: 500;
  }
  .footer-links {
    display: flex;
    gap: 24px;
  }
  .footer-links a {
    color: inherit;
    text-decoration: none;
  }
  .footer-links a:hover {
    color: #8f8c85;
  }

  @media (max-width: 640px) {
    .page-root {
      padding: 0 16px;
    }
    .hero {
      padding-top: 28px;
    }
    .hero-copy h1 {
      font-size: clamp(2.35rem, 13vw, 3.5rem);
    }
    .arcade-grid {
      gap: 14px;
    }
    .app-footer {
      flex-direction: column;
      gap: 18px;
      text-align: center;
    }
    .footer-links {
      justify-content: center;
      flex-wrap: wrap;
      gap: 16px;
    }
  }
</style>
