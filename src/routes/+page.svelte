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
  import { LEVELS, LEVEL_DISCLAIMER } from "$lib/levels";
  import { authedFetch } from "$lib/authedFetch";
  import { claimGuestLevelsOnce } from "$lib/levelClaim";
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
  }
  function buildTrackSections(
    catalog: TracksFile,
    includeProgress = false,
  ): TrackSection[] {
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
        return course.levels
          .map((level): CourseCardData => {
            const completed =
              includeProgress &&
              Boolean(readLineProgress(course.id, level.id).learnCompletedAt);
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
          })
          .concat(planned(course.plannedLessons ?? []));
      });
      return {
        id: track.id,
        title: track.title,
        description: track.description,
        courses: loaded,
      };
    });
  }

  let trackSections: TrackSection[] = buildTrackSections(data.catalog);
  let tracksState: "loading" | "loaded" | "error" = "loaded";
  let expandedTracks = new Set(
    data.catalog.tracks[0] ? [data.catalog.tracks[0].id] : [],
  );
  let continueLearningHref = DEFAULT_COURSE_HREF;
  let startedCourse = false;
  let scanPlatform: "lichess" | "chesscom" = "lichess";
  let scanUsername = "";
  let scanLoading = false;
  let scanError = "";
  let scanSlow = false;
  let currentLevelId: number | null =
    LEVELS.find((level) => level.examLive)?.id ?? null;
  let levelProgressLoadedFor: string | null | undefined = undefined;
  let ladderScroll: HTMLDivElement;

  interface LevelProgress {
    level: number;
    passed: boolean;
  }

  async function centerCurrentLevel() {
    await tick();
    requestAnimationFrame(() => {
      const current =
        ladderScroll?.querySelector<HTMLElement>(".current-level");
      if (!current || ladderScroll.scrollWidth <= ladderScroll.clientWidth)
        return;
      ladderScroll.scrollLeft =
        current.offsetLeft -
        (ladderScroll.clientWidth - current.offsetWidth) / 2;
    });
  }

  async function loadLevelProgress(userId: string | null) {
    if (userId) await claimGuestLevelsOnce(userId);
    const response = await authedFetch("/api/levels/progress", {
      cache: "no-store",
    }).catch(() => null);
    if (!response?.ok) return;
    const body = await response.json().catch(() => ({ progress: [] }));
    const earned = (body.progress as LevelProgress[])
      .filter((row) => row.passed)
      .sort((a, b) => b.level - a.level)[0];
    if (earned) currentLevelId = earned.level;
    void centerCurrentLevel();
  }

  $: if (
    !$authLoading &&
    levelProgressLoadedFor !== ($currentUser?.id ?? null)
  ) {
    levelProgressLoadedFor = $currentUser?.id ?? null;
    void loadLevelProgress(levelProgressLoadedFor);
  }

  async function startPublicScan() {
    if (scanLoading) return;
    scanError = "";
    scanSlow = false;
    const username = scanUsername.trim();
    if (!/^[a-zA-Z0-9_-]{2,30}$/.test(username)) {
      scanError = "Enter a valid public username.";
      return;
    }
    scanLoading = true;
    const controller = new AbortController();
    // Server responds by 35s; the browser has its own 43s safety net if
    // a proxy or interrupted upstream request doesn't return a response.
    const deadline = setTimeout(() => controller.abort(), 43_000);
    const slowNote = setTimeout(() => {
      scanSlow = true;
    }, 10_000);
    track("scan_started", { platform: scanPlatform });
    try {
      const response = await fetch("/api/public-scan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ platform: scanPlatform, username }),
        signal: controller.signal,
      });
      const body = await response.json().catch(() => ({}));
      if (!response.ok) {
        scanError =
          body.error === "user_not_found"
            ? "We could not find that public profile."
            : body.error === "rate_limited"
              ? "Too many scans from this connection. Try again later."
              : body.error === "scan_timeout"
                ? "Chess.com or the endgame checker took too long. Please try your scan again."
                : body.error === "upstream_busy"
                  ? "The chess website is busy right now. Please try again shortly."
                  : "We could not finish this scan. Please try again.";
        return;
      }
      track("scan_completed", { platform: scanPlatform });
      location.href = body.url;
    } catch (cause) {
      scanError = controller.signal.aborted
        ? "The scan took longer than expected. Please try again — no account is needed."
        : "We could not finish this scan. Please try again.";
    } finally {
      clearTimeout(deadline);
      clearTimeout(slowNote);
      scanLoading = false;
      scanSlow = false;
    }
  }

  // The homepage's first free lesson; the course list until the manifest loads.
  $: firstFreeHref =
    trackSections.flatMap((t) => t.courses).find((c) => c.free && !c.comingSoon)
      ?.href ?? "#courses";
  // Practice nudge: positions from the player's own games (Premium). Guests,
  // free and unconnected players are asked to connect; a scan older than
  // AUTO_RESCAN_DAYS is redone quietly in the background. Loaded lazily so the
  // scan code stays off the homepage bundle.
  let gamesState: "unknown" | "unlinked" | "linked" = "unknown";
  let gamesCheckedFor: string | null = null;
  $: if (!$authLoading && !$currentUser) gamesState = "unlinked";
  $: if ($currentUser && $tierState.loaded && !$isPremium)
    gamesState = "unlinked";
  $: if ($currentUser && $isPremium && gamesCheckedFor !== $currentUser.id) {
    gamesCheckedFor = $currentUser.id;
    gamesState = "unknown";
    void import("$lib/myGames/client").then(
      async ({ fetchMyGames, autoRescan }) => {
        const show = (games: Awaited<ReturnType<typeof fetchMyGames>>) => {
          gamesState = games ? "linked" : "unlinked";
        };
        show(await fetchMyGames());
        const rescanned = await autoRescan();
        if (rescanned) show(rescanned);
      },
    );
  }

  // Guests never load a tier, so they're gated as soon as auth settles.
  $: lessonsGated =
    !$isPremium && ($tierState.loaded || (!$authLoading && !$currentUser));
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
      const catalog = (await res.json()) as TracksFile;
      const sections = buildTrackSections(catalog, true);
      trackSections = sections;
      // Collapsed by default, except the first track. A lesson's back link
      // targets its track id, so also reopen that track before scrolling.
      const initialTracks = new Set<string>();
      if (sections[0]) initialTracks.add(sections[0].id);
      if (typeof window !== "undefined" && window.location.hash) {
        const requestedTrackId = decodeURIComponent(
          window.location.hash.slice(1),
        );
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
    void centerCurrentLevel();
    return () =>
      window.removeEventListener("cc-progress-synced", refreshContinueHref);
  });
</script>

<svelte:head>
  <!-- Start the course manifest download with the page, not after hydration. -->
  <link
    rel="preload"
    href="/lesson-catalog.json"
    as="fetch"
    crossorigin="anonymous"
  />
  <title>Interactive Chess Endgame Training | ConvertChess</title>
  <meta
    name="description"
    content="Study essential chess endgame techniques in interactive lessons, then practise converting wins against an engine and judging whether moves are safe or blunders."
  />
  <meta
    property="og:title"
    content="Interactive Chess Endgame Training | ConvertChess"
  />
  <meta
    property="og:description"
    content="Study essential chess endgame techniques in interactive lessons, then practise converting wins against an engine and judging whether moves are safe or blunders."
  />
</svelte:head>

<Navbar showStreakAndProfile={true} />

<div class="page-root">
  <section class="hero">
    <div class="hero-copy">
      <span class="connect-eyebrow">ConvertChess Endgame Level</span>
      <h1>Your rating is 1500. Are your endgames?</h1>
      <p>
        See which won endgames slipped away, find your place on the path, and
        build the technique to finish them next time.
      </p>
    </div>
  </section>

  <section class="level-ladder" aria-labelledby="level-ladder-title">
    <div class="ladder-heading">
      <div>
        <span class="ladder-kicker">Your endgame path</span>
        <h2 id="level-ladder-title">Play. Improve. Climb.</h2>
      </div>
      <a
        href="/levels"
        on:click={() =>
          track("secondary_cta_clicked", { cta: "explore_all_levels" })}
      >
        Explore all levels <span aria-hidden="true">→</span>
      </a>
    </div>

    <div
      class="ladder-scroll"
      bind:this={ladderScroll}
      role="group"
      aria-label="Endgame levels from 1000 to 2000 plus"
    >
      <ol class="ladder-track">
        {#each LEVELS as level (level.id)}
          <li class:current-level={currentLevelId === level.id}>
            <a
              href={`/levels#level-${level.id}`}
              aria-current={currentLevelId === level.id ? "step" : undefined}
              aria-label={`Level ${level.label}: ${level.name}${currentLevelId === level.id ? ", your current level" : ""}`}
            >
              <span class="checkpoint" aria-hidden="true"></span>
              <strong>{level.label}</strong>
              <span class="level-name">{level.name}</span>
            </a>
          </li>
        {/each}
      </ol>
    </div>
    <p class="ladder-note">{LEVEL_DISCLAIMER}</p>

    <form class="scan-form" on:submit|preventDefault={startPublicScan}>
      <div class="scan-intro">
        <span>Find your starting point</span>
        <label for="scan-username"
          >Enter your Lichess or Chess.com username</label
        >
      </div>
      <div class="scan-controls">
        <div
          class="scan-platform"
          role="radiogroup"
          aria-label="Chess platform"
        >
          <button
            type="button"
            class:active={scanPlatform === "lichess"}
            aria-pressed={scanPlatform === "lichess"}
            on:click={() => (scanPlatform = "lichess")}>Lichess</button
          >
          <button
            type="button"
            class:active={scanPlatform === "chesscom"}
            aria-pressed={scanPlatform === "chesscom"}
            on:click={() => (scanPlatform = "chesscom")}>Chess.com</button
          >
        </div>
        <div class="scan-row">
          <input
            id="scan-username"
            bind:value={scanUsername}
            autocomplete="off"
            placeholder="Your public username"
            aria-describedby="scan-trust scan-error"
          />
          <button type="submit" disabled={scanLoading}
            >{scanLoading ? "Checking…" : "Check my games"}</button
          >
        </div>
      </div>
      <p id="scan-trust" class="scan-trust">
        No sign-up. We check up to 100 recent public games, show the wins that
        slipped away, and point you to the right place on the path.
      </p>
      {#if scanLoading && scanSlow}<p class="scan-trust" role="status">
          Still checking public games. This can take up to about 35 seconds.
        </p>{/if}
      {#if scanError}<p id="scan-error" class="scan-error" role="alert">
          {scanError}
        </p>{/if}
    </form>

    <nav class="hero-links" aria-label="Homepage shortcuts">
      {#if startedCourse}
        <a
          class="hero-link hero-link-practice"
          href={continueLearningHref}
          on:click={() =>
            track("secondary_cta_clicked", { cta: "continue_course" })}
          >Continue your course</a
        >
      {:else}
        <a
          class="hero-link hero-link-practice"
          href={firstFreeHref}
          on:click={() =>
            track("secondary_cta_clicked", { cta: "free_lesson" })}
          >Try a free lesson</a
        >
      {/if}
      <a
        class="hero-link hero-link-info"
        href="/how-it-works"
        on:click={() =>
          track("secondary_cta_clicked", { cta: "how_it_works" })}
        >How it works</a
      >
    </nav>
    {#if !startedCourse}<p class="hero-trust">No card required.</p>{/if}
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
        {@const freeCount = t.courses.filter(
          (c) => c.free && !c.comingSoon,
        ).length}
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
              >{totalLessons}
              {totalLessons === 1
                ? "lesson"
                : "lessons"}{#if lessonsGated && freeCount}<span
                  class="track-free">{" · "}{freeCount} free</span
                >{/if}</span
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

  <!-- Training modes reinforce the guided path after the visitor understands it. -->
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
    {#if gamesState === "unlinked"}
      <a
        class="games-nudge"
        href="/profile#your-games"
        on:click={() => track("my_games_promo_clicked", { source: "home" })}
      >
        <span>
          <strong>Replay the endgames you let slip.</strong>
          Connect your Lichess or Chess.com account and they turn up here as rounds
          to win back, rescanned every 3 days.
          {#if !$isPremium}<span class="games-nudge-tag">Premium</span>{/if}
        </span>
        <span class="games-nudge-go">Connect →</span>
      </a>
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
    padding: clamp(26px, 4vw, 44px) 0 20px;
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
  .scan-form {
    display: grid;
    grid-template-columns: minmax(180px, 0.7fr) minmax(0, 2fr);
    gap: 10px 22px;
    width: calc(100% - 20px);
    max-width: 900px;
    margin: 22px auto 0;
    padding: 18px;
    text-align: left;
    border: 1px solid #2a382d;
    border-radius: 12px;
    background: #0e130f;
    box-sizing: border-box;
  }
  .scan-intro {
    display: flex;
    flex-direction: column;
    justify-content: center;
    gap: 5px;
  }
  .scan-intro > span {
    color: #65f58c;
    font-size: 0.66rem;
    font-weight: 900;
    letter-spacing: 0.12em;
    text-transform: uppercase;
  }
  .scan-form label {
    display: block;
    margin: 0;
    color: #e9f5eb;
    font-size: 0.86rem;
    font-weight: 850;
    line-height: 1.3;
  }
  .scan-controls {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr);
    align-items: stretch;
    gap: 8px;
  }
  .scan-platform {
    display: inline-flex;
    gap: 3px;
    padding: 3px;
    border: 1px solid #343832;
    border-radius: 9px;
    background: #0c0e0c;
  }
  .scan-platform button {
    border: 0;
    border-radius: 6px;
    padding: 7px 12px;
    color: #989b94;
    background: transparent;
    font: inherit;
    font-size: 0.78rem;
    font-weight: 800;
    cursor: pointer;
  }
  .scan-platform button.active {
    color: #07140a;
    background: #62db84;
  }
  .scan-row {
    display: flex;
    gap: 8px;
  }
  .scan-row input {
    min-width: 0;
    flex: 1;
    border: 1px solid #41453e;
    border-radius: 9px;
    padding: 12px;
    color: #fff;
    background: #090b09;
    font: inherit;
  }
  .scan-row input:focus {
    outline: 2px solid #62db84;
    outline-offset: 1px;
  }
  .scan-row button {
    flex: 0 0 auto;
    border: 0;
    border-radius: 9px;
    padding: 0 17px;
    color: #07140a;
    background: #62db84;
    font: inherit;
    font-weight: 900;
    cursor: pointer;
  }
  .scan-row button:disabled {
    opacity: 0.6;
    cursor: wait;
  }
  .scan-trust,
  .scan-error {
    grid-column: 2;
    margin: 9px 0 0 !important;
    font-size: 0.75rem !important;
    line-height: 1.4 !important;
  }
  .scan-trust {
    color: #81867e !important;
  }
  .scan-error {
    color: #ff9c9c !important;
  }
  @media (max-width: 520px) {
    .scan-form {
      grid-template-columns: 1fr;
      width: 100%;
      padding: 14px;
    }
    .scan-controls {
      grid-template-columns: 1fr;
    }
    .scan-platform {
      justify-self: start;
    }
    .scan-row {
      flex-direction: column;
    }
    .scan-row button {
      min-height: 46px;
    }
    .hero-link {
      flex-basis: 100%;
    }
    .scan-trust,
    .scan-error {
      grid-column: 1;
    }
  }
  .hero-links {
    width: min(100%, 420px);
    display: flex;
    justify-content: center;
    flex-wrap: wrap;
    gap: 8px;
    margin: 28px auto 0;
  }
  .hero-trust {
    margin: 12px auto 0 !important;
    color: #77736c !important;
    font-size: 0.78rem !important;
    text-align: center;
  }
  .hero-link {
    flex: 1 1 0;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-height: 40px;
    padding: 0 14px;
    border: 1px solid;
    border-radius: 7px;
    font-size: 0.88rem;
    font-weight: 800;
    text-decoration: none;
    transition:
      color 0.16s ease,
      border-color 0.16s ease,
      background 0.16s ease;
  }
  .hero-link:focus-visible {
    outline: 2px solid currentColor;
    outline-offset: 3px;
  }
  .hero-link-practice {
    color: #f7e4d3;
    border-color: #805027;
    background: #291d14;
  }
  .hero-link-practice:hover {
    color: #ffffff;
    border-color: #a66b36;
    background: #362419;
  }
  .hero-link-info {
    color: #d0cec8;
    border-color: #454640;
    background: #181916;
  }
  .hero-link-info:hover {
    color: #f2f0ec;
    border-color: #666760;
    background: #20211e;
  }

  /* ── Endgame ladder ─────────────────────────────────────────────────── */
  .level-ladder {
    width: 100%;
    margin: 0 auto 20px;
    padding: 24px 6px 18px;
    border-top: 1px solid #242722;
    border-bottom: 1px solid #242722;
    box-sizing: border-box;
  }
  .ladder-heading {
    display: flex;
    align-items: flex-end;
    justify-content: space-between;
    gap: 20px;
    margin: 0 10px 24px;
  }
  .ladder-kicker {
    display: block;
    margin-bottom: 4px;
    color: #62db84;
    font-size: 0.68rem;
    font-weight: 850;
    letter-spacing: 0.14em;
    text-transform: uppercase;
  }
  .ladder-heading h2 {
    margin: 0;
    color: #f5f3ee;
    font-size: clamp(1.35rem, 2.2vw, 1.8rem);
    font-weight: 900;
    letter-spacing: -0.035em;
  }
  .ladder-heading > a {
    flex: 0 0 auto;
    padding-bottom: 2px;
    color: #aeb2aa;
    font-size: 0.8rem;
    font-weight: 800;
    text-decoration: none;
  }
  .ladder-heading > a:hover {
    color: #ffffff;
  }
  .ladder-heading > a span {
    color: #65f58c;
  }
  .ladder-scroll {
    overflow-x: auto;
    padding: 3px 4px 9px;
    scrollbar-width: thin;
    scrollbar-color: #343a34 transparent;
  }
  .ladder-track {
    position: relative;
    display: grid;
    grid-template-columns: repeat(6, minmax(100px, 1fr));
    min-width: 680px;
    margin: 0;
    padding: 0;
    list-style: none;
  }
  .ladder-track::before {
    content: "";
    position: absolute;
    z-index: 0;
    top: 8px;
    left: calc(100% / 12);
    right: calc(100% / 12);
    height: 1px;
    background: linear-gradient(90deg, #285f37, #62db84 50%, #285f37);
    box-shadow: 0 0 8px rgba(98, 219, 132, 0.28);
  }
  .ladder-track li {
    position: relative;
    z-index: 1;
    min-width: 0;
  }
  .ladder-track li a {
    display: flex;
    min-height: 92px;
    align-items: center;
    flex-direction: column;
    padding: 0 7px;
    color: inherit;
    text-align: center;
    text-decoration: none;
  }
  .checkpoint {
    width: 13px;
    height: 13px;
    margin: 1px 0 13px;
    border: 1px solid #a3ffba;
    border-radius: 50%;
    background: #65f58c;
    box-shadow:
      0 0 0 4px #0b130d,
      0 0 9px rgba(101, 245, 140, 0.82);
    transition:
      transform 0.16s ease,
      box-shadow 0.16s ease;
  }
  .ladder-track a:hover .checkpoint,
  .ladder-track a:focus-visible .checkpoint {
    transform: scale(1.18);
    box-shadow:
      0 0 0 4px #0b130d,
      0 0 14px rgba(101, 245, 140, 1);
  }
  .ladder-track a:focus-visible {
    border-radius: 8px;
    outline: 2px solid #62db84;
    outline-offset: 2px;
  }
  .ladder-track strong {
    color: #f2f4ef;
    font-size: 1.08rem;
    font-variant-numeric: tabular-nums;
    font-weight: 900;
    letter-spacing: -0.02em;
  }
  .level-name {
    max-width: 16ch;
    margin-top: 3px;
    color: #898d86;
    font-size: 0.7rem;
    line-height: 1.25;
  }
  .current-level .checkpoint {
    width: 15px;
    height: 15px;
    margin-top: 0;
    margin-bottom: 12px;
    border-color: #fff0a3;
    background: #ffd84d;
    box-shadow:
      0 0 0 5px #0b130d,
      0 0 16px rgba(255, 216, 77, 0.95);
  }
  .current-level strong {
    color: #ffe36f;
  }
  .current-level a:hover .checkpoint,
  .current-level a:focus-visible .checkpoint {
    box-shadow:
      0 0 0 5px #0b130d,
      0 0 20px rgba(255, 216, 77, 1);
  }
  .ladder-note {
    margin: 8px 10px 0;
    color: #666b64;
    font-size: 0.67rem;
    line-height: 1.4;
    text-align: center;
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
  .track-free {
    color: #77d45f;
    font-weight: 700;
  }
  .courses-grid {
    display: flex;
    flex-wrap: wrap;
    gap: 22px;
    margin-bottom: 26px;
  }
  .courses-grid[hidden] {
    display: none;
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
  }
  #practice .arcade-label {
    color: #ff9e4a;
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
    background: linear-gradient(
      145deg,
      rgba(24, 23, 20, 0.96),
      rgba(15, 15, 13, 0.98)
    );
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
    .level-ladder {
      margin-bottom: 12px;
      padding: 20px 0 14px;
    }
    .ladder-heading {
      align-items: flex-start;
      margin: 0 2px 20px;
    }
    .ladder-heading > a {
      padding-top: 4px;
    }
    .ladder-scroll {
      margin-right: -16px;
      padding-right: 16px;
    }
    .ladder-note {
      margin-right: 2px;
      margin-left: 2px;
      text-align: left;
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
