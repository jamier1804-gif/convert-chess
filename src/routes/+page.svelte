<script lang="ts">
  import { onMount } from "svelte";
  import { goto } from "$app/navigation";
  import Navbar from "$lib/components/Navbar.svelte";
  import Footer from "$lib/components/Footer.svelte";
  import MiniBoard from "$lib/components/MiniBoard.svelte";
  import SkillNode from "$lib/components/journey/SkillNode.svelte";
  import { authLoading, currentUser } from "$lib/stores/auth";
  import { track } from "$lib/analytics";
  import { skillStatus } from "$lib/journey/mastery";
  import type { JourneySkill } from "$lib/journey/journey";
  import { EXAM_PASS_MARK, EXAM_SIZE, LEVEL_DISCLAIMER } from "$lib/levels";
  import type { HomeLevel, HomeSample } from "./+page.server";
  import "$lib/styles/theme.css";

  export let data: { levels: HomeLevel[]; samples: HomeSample[]; freeLessonHref: string };

  // The journey is a signed-in player's home; the marketing page is for visitors.
  $: if (!$authLoading && $currentUser) void goto("/journey", { replaceState: true });

  /* ── Hero illustration: an example journey, not anyone's real progress ── */
  const example = (id: string, name: string, glyph: JourneySkill["glyph"], done: number, total: number, solved: number): JourneySkill => ({
    id, name, glyph, levelId: 1600, lessons: [], href: "", premiumOnly: false,
    status: skillStatus({
      lessonsTotal: total, lessonsDone: done, measurable: true,
      evidence: Array.from({ length: solved }, (_, i) => ({ skillId: id, positionId: `${id}-${i}`, passed: true, at: `2026-10-0${i + 1}T00:00:00Z`, source: "exam" as const })),
    }),
  });
  const exampleSkills = [
    example("lucena", "Lucena", "R", 1, 1, 3),
    example("philidor", "Philidor defence", "R", 0, 1, 0),
    example("activity", "Rook activity", "R", 0, 2, 0),
  ];

  /* ── Optional: check your recent games (public scan) ── */
  let scanPlatform: "lichess" | "chesscom" = "lichess";
  let scanUsername = "";
  let scanLoading = false;
  let scanError = "";
  let scanSlow = false;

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
    const slowNote = setTimeout(() => { scanSlow = true; }, 10_000);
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
          body.error === "user_not_found" ? "We could not find that public profile."
          : body.error === "rate_limited" ? "Too many scans from this connection. Try again later."
          : body.error === "scan_timeout" ? "Chess.com or the endgame checker took too long. Please try your scan again."
          : body.error === "upstream_busy" ? "The chess website is busy right now. Please try again shortly."
          : "We could not finish this scan. Please try again.";
        return;
      }
      track("scan_completed", { platform: scanPlatform });
      location.href = body.url;
    } catch {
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

  function cta(name: string) {
    track("home_cta_clicked", { cta: name });
  }

  onMount(() => {
    track("home_viewed");
    try {
      const key = "cc_first_seen_at";
      const firstSeen = Number(localStorage.getItem(key));
      if (!firstSeen) localStorage.setItem(key, String(Date.now()));
      else {
        const daysSinceFirst = Math.floor((Date.now() - firstSeen) / 86_400_000);
        if (daysSinceFirst >= 1) track("return_visit", { days_since_first: daysSinceFirst });
      }
    } catch { /* analytics storage is best-effort */ }
  });
</script>

<svelte:head>
  <title>Master the Endgames Your Rating Demands | ConvertChess</title>
  <meta name="description" content="Interactive chess endgame training by level, from 1000 to 2000+. Learn each technique by playing it, prove it in level exams, and keep it sharp with a five-minute daily workout." />
  <meta property="og:title" content="Master the Endgames Your Rating Demands | ConvertChess" />
  <meta property="og:description" content="Learn the endgames that matter at your level through interactive lessons, exams against a perfect opponent, and a daily workout." />
</svelte:head>

<Navbar showStreakAndProfile={true} />

<main class="home">
  <!-- ── Hero ── -->
  <section class="hero">
    <div class="hero-copy">
      <span class="eyebrow">Endgame training, by level</span>
      <h1>Master the endgames your rating demands.</h1>
      <p class="lead">Learn through interactive challenges, prove your skills, and climb your personalised endgame journey. Five minutes at a time.</p>
      <div class="ctas">
        <a class="btn primary" href="/onboarding" on:click={() => cta("find_my_level")}>Find my level</a>
        <a class="btn secondary" href={data.freeLessonHref} on:click={() => cta("free_lesson")}>Try a free lesson</a>
      </div>
      <p class="trust">Free to start · No card required</p>
    </div>

    <figure class="hero-visual" aria-label="An example Endgame Journey">
      <div class="visual-card" inert aria-hidden="true">
        <span class="v-level">Level 1600</span>
        <span class="v-name">Rook endgame mastery</span>
        <div class="v-path">
          <div class="v-node" style="--x: -48px"><SkillNode skill={exampleSkills[0]} /></div>
          <div class="v-node" style="--x: 40px"><SkillNode skill={exampleSkills[1]} recommended cue="Start" /></div>
          <div class="v-node" style="--x: -24px"><SkillNode skill={exampleSkills[2]} /></div>
          <div class="v-exam">
            <span class="v-medal"><svg viewBox="0 0 24 24"><path d="M8 21h8M12 17v4M17 4H7v6a5 5 0 0 0 10 0V4Z" /><path d="M17 5h3a2 2 0 0 1 2 2 4 4 0 0 1-4 4M7 5H4a2 2 0 0 0-2 2 4 4 0 0 0 4 4" /></svg></span>
            <span>Level 1600 exam</span>
          </div>
        </div>
      </div>
      <figcaption>Example journey. Yours starts wherever your level is.</figcaption>
    </figure>
  </section>

  <!-- ── How it works ── -->
  <section class="how" aria-labelledby="how-title">
    <h2 id="how-title">How it works</h2>
    <ol class="steps">
      <li>
        <span class="step-num">1</span>
        <h3>Find your level</h3>
        <p>Tell us your approximate rating, or take a quick placement check. Strong players start high; nobody is made to grind the basics.</p>
      </li>
      <li>
        <span class="step-num">2</span>
        <h3>Learn by playing</h3>
        <p>Master the essential positions in short interactive lessons, then apply them against an opponent that never makes a mistake.</p>
      </li>
      <li>
        <span class="step-num">3</span>
        <h3>Prove your mastery</h3>
        <p>Pass a level exam ({EXAM_PASS_MARK} of {EXAM_SIZE} positions) to earn its badge, then keep it sharp with a daily five-minute workout.</p>
      </li>
    </ol>
  </section>

  <!-- ── The path ── -->
  <section class="path" aria-labelledby="path-title">
    <div class="section-head">
      <h2 id="path-title">From 1000 to 2000+</h2>
      <p>Each level holds the endgames players at that stage should know. Jump in anywhere.</p>
    </div>
    <ol class="levels">
      {#each data.levels as level (level.id)}
        <li class:soon={!level.skills.length}>
          <span class="dot" aria-hidden="true"></span>
          <div class="level-card">
            <div class="level-top">
              <span class="level-label">{level.label}</span>
              <strong>{level.name}</strong>
            </div>
            <p>{level.tagline}</p>
            {#if level.skills.length}
              <ul class="skill-links">
                {#each level.skills as skill (skill.id)}
                  <li>{#if skill.href}<a href={skill.href}>{skill.name}</a>{:else}<span>{skill.name}</span>{/if}</li>
                {/each}
              </ul>
            {:else}
              <span class="soon-tag">Being written</span>
            {/if}
          </div>
        </li>
      {/each}
    </ol>
    <p class="note">{LEVEL_DISCLAIMER}</p>
  </section>

  <!-- ── Training preview ── -->
  {#if data.samples.length}
    <section class="preview" aria-labelledby="preview-title">
      <div class="section-head">
        <h2 id="preview-title">The board is the lesson</h2>
        <p>Every technique is taught, practised and tested on real positions checked against the tablebase.</p>
      </div>
      <div class="samples">
        {#each data.samples as sample (sample.href)}
          <a class="sample" href={sample.href} on:click={() => cta(`sample_${sample.title}`)}>
            <span class="board"><MiniBoard fen={sample.fen} orientation={sample.orientation} size={220} /></span>
            <strong>{sample.title}</strong>
            <span>{sample.caption}</span>
          </a>
        {/each}
      </div>
    </section>
  {/if}

  <!-- ── Optional personalisation ── -->
  <section class="scan" aria-labelledby="scan-title">
    <form class="scan-form" id="scan" on:submit|preventDefault={startPublicScan}>
      <div class="scan-intro">
        <h2 id="scan-title">Want a more personal starting point?</h2>
        <label for="scan-username">Check your recent Lichess or Chess.com games for the endgames that slipped away.</label>
      </div>
      <div class="scan-controls">
        <div class="scan-platform" role="radiogroup" aria-label="Chess platform">
          <button type="button" class:active={scanPlatform === "lichess"} aria-pressed={scanPlatform === "lichess"} on:click={() => (scanPlatform = "lichess")}>Lichess</button>
          <button type="button" class:active={scanPlatform === "chesscom"} aria-pressed={scanPlatform === "chesscom"} on:click={() => (scanPlatform = "chesscom")}>Chess.com</button>
        </div>
        <div class="scan-row">
          <input id="scan-username" bind:value={scanUsername} autocomplete="off" placeholder="Your public username" aria-describedby="scan-trust scan-error" />
          <button type="submit" disabled={scanLoading}>{scanLoading ? "Checking…" : "Check my games"}</button>
        </div>
      </div>
      <p id="scan-trust" class="scan-trust">Optional, and no sign-up. We read up to 100 recent public games and never post anything.</p>
      {#if scanLoading && scanSlow}<p class="scan-trust" role="status">Still checking public games. This can take up to about 35 seconds.</p>{/if}
      {#if scanError}<p id="scan-error" class="scan-error" role="alert">{scanError}</p>{/if}
    </form>
  </section>

  <!-- ── Why endgames ── -->
  <section class="why" aria-labelledby="why-title">
    <h2 id="why-title">Why endgames?</h2>
    <div class="why-grid">
      <div><strong>Close games are decided here.</strong><p>Most games that reach an ending are won, drawn or lost on technique, not on the opening you played.</p></div>
      <div><strong>A little knowledge goes far.</strong><p>A handful of key positions, like the Lucena and Philidor, come up again and again. Know them and you know what to aim for.</p></div>
      <div><strong>Half points add up.</strong><p>Saving a lost-looking ending and converting a winning one are the cheapest rating points there are.</p></div>
    </div>
  </section>

  <!-- ── Final call ── -->
  <section class="final">
    <h2>Ready to master your endgames?</h2>
    <a class="btn primary" href="/onboarding" on:click={() => cta("find_my_level_final")}>Find my level</a>
  </section>

  <Footer />
</main>

<style>
  .home { max-width: 1120px; margin: 0 auto; padding: 0 20px; font-family: "Inter", sans-serif; color: #eeeae3; }
  h2 { margin: 0; color: #f5f3ee; font-size: clamp(1.5rem, 3vw, 2.1rem); letter-spacing: -.03em; line-height: 1.1; }
  .section-head { display: flex; flex-direction: column; gap: 8px; margin-bottom: 22px; }
  .section-head p { margin: 0; max-width: 60ch; color: #a8a49c; line-height: 1.55; }
  section { padding: clamp(40px, 6vw, 72px) 0 0; }

  /* Hero */
  .hero { display: grid; grid-template-columns: 1.1fr .9fr; gap: 40px; align-items: center; padding-top: clamp(28px, 5vw, 64px); }
  .eyebrow { color: #62db84; font-size: .74rem; font-weight: 900; letter-spacing: .14em; text-transform: uppercase; }
  h1 { margin: 12px 0 14px; color: #f5f3ee; font-size: clamp(2.4rem, 5.4vw, 4.2rem); line-height: .98; letter-spacing: -.05em; font-weight: 950; }
  .lead { margin: 0; max-width: 46ch; color: #b5b1a8; font-size: 1.08rem; line-height: 1.55; }
  .ctas { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 24px; }
  .btn { display: inline-flex; justify-content: center; padding: 15px 22px; border-radius: 14px; font-weight: 950; font-size: 1rem; text-decoration: none; }
  .btn.primary { background: #62db84; color: #07150a; box-shadow: 0 4px 0 #2b7a45; }
  .btn.primary:active { transform: translateY(2px); box-shadow: 0 2px 0 #2b7a45; }
  .btn.secondary { border: 1px solid #34322d; background: #151410; color: #eeeae3; }
  .btn.secondary:hover { border-color: #46433b; }
  .btn:focus-visible, .sample:focus-visible, .skill-links a:focus-visible { outline: 2px solid #f5f3ee; outline-offset: 3px; }
  .trust { margin: 12px 0 0; color: #7f7b74; font-size: .84rem; }

  .hero-visual { margin: 0; }
  .visual-card { position: relative; display: flex; flex-direction: column; align-items: center; padding: 22px 12px 18px; border: 1px solid #2c2a25; border-radius: 24px; background: radial-gradient(120% 80% at 50% 0%, #15241a 0%, #111010 60%); pointer-events: none; user-select: none; }
  .v-level { color: #62db84; font-size: .72rem; font-weight: 950; letter-spacing: .16em; text-transform: uppercase; }
  .v-name { margin: 2px 0 10px; color: #f5f3ee; font-weight: 900; font-size: 1.1rem; }
  .v-path { display: flex; flex-direction: column; align-items: center; gap: 4px; }
  .v-node { transform: translateX(var(--x)); }
  .v-exam { display: flex; flex-direction: column; align-items: center; gap: 6px; margin-top: 4px; color: #d6d2ca; font-size: .82rem; font-weight: 900; }
  .v-medal { display: grid; place-items: center; width: 64px; height: 64px; clip-path: polygon(30% 0, 70% 0, 100% 30%, 100% 70%, 70% 100%, 30% 100%, 0 70%, 0 30%); background: linear-gradient(#2a2822, #1b1a17); }
  .v-medal svg { width: 30px; height: 30px; fill: none; stroke: #8f8b84; stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; }
  figcaption { margin-top: 10px; color: #6f6b64; font-size: .78rem; text-align: center; }

  /* How it works */
  .how h2 { margin-bottom: 22px; }
  .steps { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; }
  .steps li { padding: 20px; border: 1px solid #24221e; border-radius: 18px; background: #12110e; }
  .step-num { display: grid; place-items: center; width: 34px; height: 34px; border-radius: 50%; background: #1c3a26; color: #8ce8a6; font-weight: 950; }
  .steps h3 { margin: 12px 0 6px; color: #f5f3ee; font-size: 1.1rem; }
  .steps p { margin: 0; color: #a8a49c; line-height: 1.55; font-size: .92rem; }

  /* Path */
  .levels { position: relative; list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; }
  .levels > li { position: relative; display: flex; }
  .dot { display: none; }
  .level-card { flex: 1; display: flex; flex-direction: column; gap: 8px; padding: 18px; border: 1px solid #24221e; border-radius: 18px; background: #12110e; }
  .level-top { display: flex; align-items: baseline; gap: 10px; }
  .level-label { color: #62db84; font-size: 1.4rem; font-weight: 950; letter-spacing: -.03em; font-variant-numeric: tabular-nums; }
  .level-top strong { color: #f5f3ee; }
  .level-card p { margin: 0; color: #a8a49c; font-size: .88rem; line-height: 1.45; }
  .skill-links { list-style: none; margin: 0; padding: 0; display: flex; flex-wrap: wrap; gap: 6px; }
  .skill-links a, .skill-links span { display: inline-block; padding: 5px 10px; border-radius: 999px; border: 1px solid #2c2a25; color: #d6d2ca; font-size: .78rem; font-weight: 800; text-decoration: none; }
  .skill-links a:hover { border-color: #2d6b3d; color: #8ce8a6; }
  .soon .level-label { color: #6f6b64; }
  .soon-tag { align-self: flex-start; padding: 3px 10px; border-radius: 999px; background: #1f1e1a; color: #a8a49c; font-size: .72rem; font-weight: 900; }
  .note { margin: 14px 0 0; color: #6f6b64; font-size: .76rem; }

  /* Preview */
  .samples { display: grid; grid-template-columns: repeat(3, 1fr); gap: 14px; }
  .sample { display: flex; flex-direction: column; gap: 6px; padding: 14px; border: 1px solid #24221e; border-radius: 18px; background: #12110e; color: inherit; text-decoration: none; }
  .sample:hover { border-color: #3d3a33; }
  .board { align-self: center; max-width: 100%; overflow: hidden; border-radius: 8px; }
  .sample strong { margin-top: 6px; color: #f5f3ee; }
  .sample span { color: #a8a49c; font-size: .88rem; line-height: 1.45; }

  /* Scan */
  .scan-form { display: flex; flex-direction: column; gap: 12px; padding: 22px; border: 1px solid #24221e; border-radius: 20px; background: #12110e; }
  .scan-intro { display: flex; flex-direction: column; gap: 6px; }
  .scan-intro h2 { font-size: 1.3rem; }
  .scan-intro label { color: #a8a49c; line-height: 1.5; }
  .scan-controls { display: flex; flex-wrap: wrap; gap: 10px; }
  .scan-platform { display: inline-flex; padding: 4px; border: 1px solid #302e29; border-radius: 12px; background: #151410; }
  .scan-platform button { padding: 9px 14px; border: 0; border-radius: 9px; background: none; color: #99958d; font: inherit; font-weight: 800; cursor: pointer; }
  .scan-platform button.active { background: #302e29; color: #fff; }
  .scan-row { display: flex; flex: 1; min-width: 260px; gap: 8px; }
  .scan-row input { flex: 1; min-width: 0; padding: 12px 14px; border: 1px solid #34322d; border-radius: 12px; background: #151410; color: #fff; font: inherit; }
  .scan-row input:focus-visible { outline: 2px solid #62db84; outline-offset: 1px; }
  .scan-row button { padding: 0 16px; border: 1px solid #2d6b3d; border-radius: 12px; background: #142018; color: #8ce8a6; font: inherit; font-weight: 900; cursor: pointer; }
  .scan-row button:disabled { opacity: .6; cursor: progress; }
  .scan-trust { margin: 0; color: #7f7b74; font-size: .82rem; }
  .scan-error { margin: 0; color: #f98b8b; font-size: .86rem; }

  /* Why */
  .why h2 { margin-bottom: 18px; }
  .why-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; }
  .why-grid div { padding: 18px; border-left: 3px solid #2d6b3d; }
  .why-grid strong { color: #f5f3ee; }
  .why-grid p { margin: 6px 0 0; color: #a8a49c; line-height: 1.55; font-size: .92rem; }

  /* Final */
  .final { display: flex; flex-direction: column; align-items: center; gap: 18px; padding-bottom: 64px; text-align: center; }

  @media (max-width: 900px) {
    .hero { grid-template-columns: 1fr; gap: 28px; }
    .steps, .why-grid, .samples { grid-template-columns: 1fr; }
    .levels { grid-template-columns: 1fr 1fr; }
  }
  @media (max-width: 600px) {
    .home { padding: 0 16px; }
    .ctas .btn { flex: 1 1 100%; }
    /* A vertical timeline on phones. */
    .levels { grid-template-columns: 1fr; gap: 10px; padding-left: 22px; }
    .levels::before { content: ""; position: absolute; left: 6px; top: 12px; bottom: 12px; width: 2px; background: #24221e; }
    .dot { display: block; position: absolute; left: -22px; top: 22px; width: 14px; height: 14px; border-radius: 50%; background: #62db84; box-shadow: 0 0 0 4px #0a0a09; }
    .soon .dot { background: #34322c; }
    .scan-row { min-width: 100%; }
  }
</style>
