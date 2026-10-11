<script lang="ts">
  import { onMount, tick } from "svelte";
  import GameCard from "$lib/components/GameCard.svelte";
  import CourseCard from "$lib/components/CourseCard.svelte";
  import Navbar from "$lib/components/Navbar.svelte";
  import Footer from "$lib/components/Footer.svelte";
  import SpeedIcon from "$lib/components/SpeedIcon.svelte";
  import { authLoading, currentUser } from "$lib/stores/auth";
  import { track } from "$lib/analytics";
  import { GAMES } from "$lib/data/skills";
  import { isPremium, tierState } from "$lib/stores/tier";
  import { freeLessonKeys, isFreeLesson } from "$lib/courses/entitlements";
  import {
    DEFAULT_COURSE_HREF,
    hasCourseProgress,
    readLastCourseHref,
    readLineProgress,
  } from "$lib/courses/progress";
  import type { TracksFile } from "$lib/courses/types";
  import { goto } from "$app/navigation";
  import { PACK_SPEEDS, USERNAME_RE, type PackSpeed } from "$lib/import";
  import { fetchFocus } from "$lib/pack/client";
  import { describeAgo, formatPoints, isFreeRefreshLocked, isPackExpired, isRematch, ledgerFor, pointsAtStake, rematchStatus } from "$lib/pack/build";
  import { checkNewGames, freshRematch } from "$lib/pack/fresh";
  import { rematchWarmupHref } from "$lib/pack/play";
  import { unfinishedScan } from "$lib/pack/scanCache";
  import { cachePack, cachedPack } from "$lib/pack/cache";
  import type { PointsLedger, TrainingPack } from "$lib/pack/types";
  import { focusModeHref } from "$lib/training/focusFlow";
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
    /** One of the section's free lessons. */
    free?: boolean;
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

  // Adaptive focus: a username form in the hero, or the current diagnosis
  // once the player's public games have been scanned.
  let pack: TrainingPack | null = null;
  let packChecked = false;
  let packLoading = false;
  let packPlatform: "lichess" | "chesscom" = "lichess";
  let packUsername = "";
  let packSpeeds: PackSpeed[] = ["blitz", "rapid"];
  let packFormError = "";
  let resumeHref: string | null = null;
  // Whose pack is showing from the browser cache while /api/pack loads, so a
  // return visit draws the card at once instead of a placeholder.
  let cachedFor: string | null = null;
  let ledger: PointsLedger | null = null;
  async function loadPack() {
    if (packLoading || packChecked) return;
    packLoading = true;
    const pending = unfinishedScan();
    if (pending) {
      resumeHref = `/pack?${new URLSearchParams({
        platform: pending.platform,
        username: pending.username,
        speeds: pending.speeds.join(","),
      })}`;
    }
    const userId = $currentUser?.id;
    try {
      ({ pack, ledger } = await fetchFocus());
      if (userId) cachePack(userId, pack);
    } catch {
      if (cachedFor !== userId) pack = null;
    } finally {
      packChecked = true;
      packLoading = false;
    }
  }
  $: if ($currentUser && !packChecked && !packLoading) void loadPack();
  // Premium: slips from games played since the scan become rematches now.
  // Waits for both the server copy of the focus and the tier to load.
  let freshChecked = false;
  $: if (!freshChecked && packChecked && pack && $currentUser && $isPremium) {
    freshChecked = true;
    void checkNewGames(pack, $currentUser.id).then((updated) => {
      if (!updated || updated.id !== pack?.id) return;
      pack = updated;
      void fetchFocus().then((f) => { ledger = f.ledger; }).catch(() => undefined);
    });
  }
  // Signed out, or someone else's cache: drop it.
  $: if (!$authLoading && cachedFor && $currentUser?.id !== cachedFor) {
    cachedFor = null;
    if (!packChecked) pack = null;
  }
  // Set on mount from the pre-paint flag in app.html. Guests have no pack,
  // so they get the form at once instead of waiting on auth.
  let mounted = false;
  let sessionHint = false;
  $: showPackSkeleton = !packShown && (($authLoading && sessionHint) || ($currentUser && !packChecked));
  $: packShown = packChecked || (cachedFor !== null && ($authLoading || $currentUser?.id === cachedFor));
  // The homepage's first free lesson; the course list until the manifest loads.
  $: firstFreeHref =
    trackSections.flatMap((t) => t.courses).find((c) => c.free && !c.comingSoon)?.href ?? "#courses";
  $: packExpired = pack ? isPackExpired(pack) : false;
  // Guests never load a tier, so they're gated as soon as auth settles.
  $: lessonsGated = !$isPremium && ($tierState.loaded || (!$authLoading && !$currentUser));
  $: packLocked = $tierState.loaded && isFreeRefreshLocked(pack, $isPremium);
  $: packHref = pack
    ? packExpired && $isPremium
      ? "/pack"
      : focusModeHref(pack.weakness)
    : "/pack";
  // "Win back your points": the card leads with the ledger and the next rematch.
  $: rematchRows = pack ? pack.drills.filter(isRematch) : [];
  $: points = ledger && ledger.lost > 0 ? ledger : pack ? ledgerFor(pack) : null;
  $: freshDrill = pack ? freshRematch(pack) : null;
  $: nextRematchDrill = freshDrill
    ?? (pack ? rematchRows.find((d) => rematchStatus(pack?.results[d.id]).state === "open") ?? null : null);
  $: showLedgerCard = !!pack && (rematchRows.length > 0 || (points?.lost ?? 0) > 0);
  $: ledgerNote = freshDrill
    ? `Rematch ready: you let a ${freshDrill.kind === "convert" ? "win" : "draw"} slip${freshDrill.meta.opponent ? ` vs ${freshDrill.meta.opponent}` : ""} ${freshDrill.meta.playedAt ? describeAgo(freshDrill.meta.playedAt) : "recently"}.`
    : nextRematchDrill
      ? `Next rematch${nextRematchDrill.meta.opponent ? ` vs ${nextRematchDrill.meta.opponent}` : ""}, worth ${formatPoints(pointsAtStake(nextRematchDrill))}.`
      : "Nothing left to win back right now. New rematches arrive as you play.";
  $: packNote = !pack
    ? ""
    : packExpired
      ? packLocked
        ? "Keep training this focus, or upgrade to rescan your new games."
        : "Your latest games are ready to rescan."
      : pack.diagnosis?.reason ?? "Your adaptive endgame focus.";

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
    track("primary_cta_clicked", { cta: "find_focus", platform: packPlatform });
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
      const res = await fetch("/tracks.json");
      if (!res.ok) throw new Error("tracks unavailable");
      const data: TracksFile = await res.json();
      const freeLessons = freeLessonKeys(data);
      // The manifest carries only the metadata these cards need. Full lesson
      // files are fetched after a player opens a course, not on the homepage.
      const sections = data.tracks.map((t): TrackSection => {
        const loaded = t.courses.flatMap((course): CourseCardData[] => {
          // Planned lessons render as "coming soon" cards: every lesson of an
          // unavailable course, and the not-yet-built ones of a live course.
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
          if (!course.levels?.length)
            throw new Error(`Level summaries missing for ${course.id}`);
          return course.levels.map((level): CourseCardData => {
            const completed = Boolean(
              readLineProgress(course.id, level.id).learnCompletedAt,
            );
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
          id: t.id,
          title: t.title,
          description: t.description,
          courses: loaded,
        };
      });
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
    sessionHint = document.documentElement.classList.contains("cc-session");
    mounted = true;
    const saved = cachedPack();
    if (saved && !packChecked) {
      cachedFor = saved.userId;
      pack = saved.pack;
    }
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
  <!-- Start the course manifest download with the page, not after hydration. -->
  <link rel="preload" href="/tracks.json" as="fetch" crossorigin="anonymous" />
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
        Follow a plan built from your own mistakes, learn the techniques that
        matter, and practise turning winning positions into actual wins.
      </p>
      <div class="hero-dashboard">
        {#snippet packSkeleton(only = "")}
          <div class="pack-card pack-card-loading {only}" aria-live="polite" aria-label="Loading your endgame focus">
            <span class="pack-card-content">
              <span class="pack-loading-line pack-loading-line-title" aria-hidden="true"></span>
              <span class="pack-loading-line pack-loading-line-detail" aria-hidden="true"></span>
            </span>
            <span class="pack-loading-action pack-loading-block" aria-hidden="true"></span>
          </div>
        {/snippet}
        {#snippet packForm(only = "")}
          <form class="pack-form {only}" on:submit|preventDefault={submitPackForm}>
            <div class="pack-form-head">
              <div>
                <span class="pack-form-kicker">Find your focus{$isPremium ? "" : " · first diagnosis free"}</span>
                <p class="pack-form-title">
                  We analyse your recent games, find the endgame weakness costing you most, and train it until it sticks.
                </p>
              </div>
            </div>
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
                aria-label={`${packPlatform === "lichess" ? "Lichess" : "Chess.com"} username`}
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
                  <span class="speed-checkbox" aria-hidden="true">
                    <svg viewBox="0 0 16 16"><path d="m3.2 8.2 3 3 6.6-6.7" /></svg>
                  </span>
                  <SpeedIcon {speed} />
                  <span>{speed[0].toUpperCase() + speed.slice(1)}</span>
                </label>
              {/each}
              <button class="pack-submit" type="submit">Find my focus →</button>
            </div>
            <p class="pack-trust">
              Public games only. No password or account connection required.
            </p>
            {#if packFormError}<p class="pack-form-error">{packFormError}</p>{/if}
          </form>
        {/snippet}
        <!-- Before hydration, whether the visitor is signed in is unknown: the
             app.html flag (a stored session) picks the skeleton or the form. -->
        {#if !mounted}
          {@render packSkeleton("session-only")}
          {@render packForm("guest-only")}
        {:else if showPackSkeleton}
          {@render packSkeleton()}
        {:else if resumeHref && !(pack && !packExpired)}
          <a class="pack-card" href={resumeHref}>
            <span class="pack-card-icon" aria-hidden="true">↻</span>
            <span class="pack-card-content">
              <span class="pack-card-head">
                <strong>Finish finding your endgame focus</strong>
                <span class="pack-card-count">Paused</span>
              </span>
              <span class="pack-card-detail">Pick up where your game scan stopped.</span>
            </span>
            <span class="pack-card-go">Finish it <span aria-hidden="true">→</span></span>
          </a>
        {:else if pack && showLedgerCard && points}
          <div class="pack-card" class:pack-card-fresh={!!freshDrill}>
            <span class="pack-card-content">
              <span class="pack-card-head">
                <a class="pack-card-title" href="/pack">Endgame points won back</a>
                <span class="pack-card-count">{formatPoints(points.reclaimed)} / {formatPoints(points.lost)}</span>
              </span>
              <span class="pack-card-detail">{ledgerNote}</span>
            </span>
            <a class="pack-card-go" href={nextRematchDrill ? rematchWarmupHref(nextRematchDrill) : focusModeHref(pack.weakness)}
              >{nextRematchDrill ? "Rematch" : "Practise"}
              <span aria-hidden="true">→</span></a
            >
          </div>
        {:else if pack}
          <div class="pack-card">
            <span class="pack-card-content">
              <span class="pack-card-head">
                <a class="pack-card-title" href="/pack">Your focus · {pack.weakness === "other" ? "Mixed endings" : `${pack.weakness[0].toUpperCase()}${pack.weakness.slice(1)} endings`}</a>
              </span>
              <span class="pack-card-detail">{packNote}</span>
            </span>
            <a class="pack-card-go" href={packHref}
              >{packExpired && $isPremium ? "Rescan" : "Train now"}
              <span aria-hidden="true">→</span></a
            >
          </div>
        {:else}
          {@render packForm()}
        {/if}
      </div>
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
  .hero-dashboard {
    width: min(100%, 600px);
    margin: 26px auto 0;
  }
  .pack-form {
    padding: 18px;
    border: 1px solid #2a2928;
    border-radius: 16px;
    background:
      radial-gradient(circle at 12% 0%, rgba(68, 204, 68, 0.07), transparent 36%),
      linear-gradient(145deg, rgba(24, 23, 20, 0.96), rgba(15, 15, 13, 0.98));
    text-align: left;
  }
  .pack-form-head {
    display: flex;
    align-items: center;
    gap: 12px;
  }
  .pack-form-kicker {
    display: block;
    margin-bottom: 3px;
    color: #65f58c;
    font-size: 0.66rem;
    font-weight: 900;
    letter-spacing: 0.13em;
    text-transform: uppercase;
  }
  .pack-form-title {
    margin: 0;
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
  .pack-form-head + .pack-form-row {
    margin-top: 16px;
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
    position: absolute;
    width: 1px;
    height: 1px;
    margin: -1px;
    padding: 0;
    overflow: hidden;
    clip: rect(0 0 0 0);
    clip-path: inset(50%);
    white-space: nowrap;
    border: 0;
  }
  .speed-checkbox {
    width: 17px;
    height: 17px;
    flex: 0 0 17px;
    display: grid;
    place-items: center;
    border: 1px solid #4a4842;
    border-radius: 5px;
    background: #11110f;
    transition:
      border-color 0.15s ease,
      background 0.15s ease,
      box-shadow 0.15s ease;
  }
  .speed-checkbox svg {
    width: 13px;
    height: 13px;
    fill: none;
    stroke: #72f495;
    stroke-width: 2.2;
    stroke-linecap: round;
    stroke-linejoin: round;
    opacity: 0;
    transform: scale(0.65);
    transition:
      opacity 0.15s ease,
      transform 0.15s ease;
  }
  .pack-speed input:checked + .speed-checkbox {
    border-color: #65f58c;
    background: rgba(68, 204, 68, 0.1);
    box-shadow:
      inset 0 0 7px rgba(68, 204, 68, 0.1),
      0 0 7px rgba(68, 204, 68, 0.48);
  }
  .pack-speed input:checked + .speed-checkbox svg {
    opacity: 1;
    transform: scale(1);
    filter: drop-shadow(0 0 3px rgba(101, 245, 140, 0.9));
  }
  .pack-speed input:focus-visible + .speed-checkbox {
    outline: 2px solid #65f58c;
    outline-offset: 2px;
  }
  .pack-submit {
    margin-left: auto;
    padding: 10px 16px;
    border: 1px solid #65f58c;
    border-radius: 10px;
    background: #57e07c;
    color: #071009;
    font: inherit;
    font-size: 0.9rem;
    font-weight: 850;
    cursor: pointer;
    box-shadow: 0 0 14px rgba(68, 204, 68, 0.2);
    transition:
      background 0.16s ease,
      box-shadow 0.16s ease,
      transform 0.16s ease;
  }
  .pack-submit:hover {
    background: #72f495;
    box-shadow: 0 0 18px rgba(68, 204, 68, 0.34);
    transform: translateY(-1px);
  }
  .pack-form-error {
    margin: 10px 0 0;
    color: #f87171;
    font-size: 0.85rem;
  }
  .pack-trust {
    margin: 12px 0 0;
    color: #77746d;
    font-size: 0.76rem;
    line-height: 1.35;
    text-align: center;
  }
  .pack-card {
    display: flex;
    align-items: center;
    gap: 18px;
    padding: 18px 20px;
    border-radius: 16px;
    border: 1px solid rgba(101, 245, 140, 0.28);
    background:
      radial-gradient(circle at 10% 0%, rgba(68, 204, 68, 0.1), transparent 45%),
      linear-gradient(145deg, rgba(24, 23, 20, 0.96), rgba(15, 15, 13, 0.98));
    box-shadow: 0 16px 44px rgba(0, 0, 0, 0.24);
    color: #b1aea6;
  }
  /* Pre-hydration pair: see the cc-session flag in app.html. */
  .session-only { display: none; }
  :global(html.cc-session) .session-only { display: flex; }
  :global(html.cc-session) .guest-only { display: none; }
  .pack-card-loading {
    min-height: 70px;
    pointer-events: none;
  }
  .pack-loading-block,
  .pack-loading-line,
  .pack-loading-action {
    background: linear-gradient(90deg, #22221e 25%, #2d2d28 50%, #22221e 75%);
    background-size: 200% 100%;
    animation: pack-loading-shimmer 1.25s ease-in-out infinite;
  }
  .pack-loading-line {
    display: block;
    height: 10px;
    border-radius: 999px;
  }
  .pack-loading-line-title { width: min(72%, 260px); }
  .pack-loading-line-detail { width: min(90%, 360px); height: 8px; }
  .pack-loading-action {
    width: 82px;
    height: 34px;
    flex: 0 0 82px;
    border-radius: 9px;
  }
  @keyframes pack-loading-shimmer {
    from { background-position: 200% 0; }
    to { background-position: -200% 0; }
  }
  @media (prefers-reduced-motion: reduce) {
    .pack-loading-block,
    .pack-loading-line,
    .pack-loading-action { animation: none; }
  }
  .pack-card-icon {
    width: 38px;
    height: 38px;
    flex: 0 0 38px;
    display: grid;
    place-items: center;
    border: 1px solid rgba(101, 245, 140, 0.5);
    border-radius: 11px;
    background: rgba(68, 204, 68, 0.09);
    color: #72f495;
    font-size: 0.76rem;
    font-weight: 950;
    box-shadow:
      inset 0 0 10px rgba(68, 204, 68, 0.08),
      0 0 12px rgba(68, 204, 68, 0.14);
  }
  .pack-card-content {
    min-width: 0;
    flex: 1;
    display: flex;
    flex-direction: column;
    gap: 8px;
    text-align: left;
  }
  .pack-card-head {
    display: flex;
    align-items: center;
    gap: 10px;
  }
  .pack-card-title {
    color: #f2f0ec;
    font-size: 1.02rem;
    font-weight: 800;
    text-decoration: none;
  }
  .pack-card-title:hover {
    color: #72f495;
  }
  .pack-card-fresh {
    border-color: rgba(248, 113, 113, 0.45) !important;
  }
  .pack-card-count {
    margin-left: auto;
    color: #aaa79f;
    font-size: 0.8rem;
    font-weight: 700;
    white-space: nowrap;
  }
  .pack-card-detail {
    color: #8f8c85;
    font-size: 0.78rem;
    line-height: 1.35;
  }
  .pack-progress {
    width: 100%;
    height: 5px;
    margin-top: 2px;
    overflow: hidden;
    border-radius: 999px;
    background: #292823;
  }
  .pack-progress > span {
    display: block;
    height: 100%;
    border-radius: inherit;
    background: #65f58c;
    box-shadow: 0 0 8px rgba(68, 204, 68, 0.7);
  }
  .pack-card-go {
    display: inline-flex;
    align-items: center;
    gap: 7px;
    padding: 10px 16px;
    border-radius: 10px;
    background: #57e07c;
    color: #071009;
    font-size: 0.88rem;
    font-weight: 850;
    white-space: nowrap;
    text-decoration: none;
    transition: background 0.16s ease;
  }
  .pack-card-go:hover {
    background: #72f495;
  }
  @media (max-width: 520px) {
    .pack-submit {
      width: 100%;
      margin-left: 0;
    }
    .pack-card {
      align-items: flex-start;
      flex-wrap: wrap;
    }
    .pack-card-content {
      flex-basis: 100%;
    }
    .pack-card-go {
      width: 100%;
      justify-content: center;
    }
    .hero-link {
      flex-basis: 100%;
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


  /* Phones: tighter spacing everywhere, but the headline and the pack form
     stay the biggest things on the first screen. */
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
    .hero-dashboard {
      margin-top: 16px;
    }
    .pack-form {
      padding: 14px;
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
