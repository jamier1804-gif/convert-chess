<script lang="ts">
  import Navbar from '$lib/components/Navbar.svelte';
  import Footer from '$lib/components/Footer.svelte';
  import { BRAND } from '$lib/brand';
</script>

<svelte:head>
  <title>About ConvertChess: {BRAND.tagline.replace(/\.$/, '').toLowerCase()}</title>
  <meta name="description" content="{BRAND.tagline} ConvertChess teaches chess by playing it: short lessons, real positions, then proof against Maia, a human-like chess AI that never resigns." />
</svelte:head>

<Navbar showStreakAndProfile={true} />
<main class="about cc-rise">
  <h1>{BRAND.tagline}</h1>
  <p class="tag">{BRAND.promise} {BRAND.status}</p>
  <p>Hi, I'm Jamie.</p>
  <p>ConvertChess started with endgames, where my games went to die. I'd outplay someone for forty moves, reach a winning ending, and then shuffle my king around until it was a draw. Or worse.</p>
  <p>The usual advice is to watch videos or read a book. I tried. I'd nod along, feel like I understood it, and then a week later have no idea what to do with it on the board.</p>
  <p>That wasn't really an endgame problem. It was the gap between knowing an idea and being able to play it, and most chess study stops at the first half. Endgames were just where it hurt most.</p>
  <p>So I made the thing I wanted. You learn an idea move by move, with commentary that's actually fun to read. Then you have to win it yourself against an opponent that fights back like a real player.</p>
  <p>The jokes are there so it sticks. The chess underneath is the real thing. If you'd rather have it straight, switch Lesson coaching to Classic on your profile.</p>
  <p class="signoff">— Jamie</p>

  <h2>How it works</h2>
  <ol>
    <li><strong>Learn the technique.</strong> Short, move-by-move lessons that don't read like a textbook. Endgames are live today; tactics, openings and strategy are on the way.</li>
    <li><strong>Prove it.</strong> Mastery Tests on fresh positions, against Maia, a human-like AI that never resigns.</li>
    <li><strong>Keep it sharp.</strong> Practice modes and the rating test show where you stand.</li>
  </ol>

  <h2>Nothing is guessed</h2>
  <p>Every position you're graded on is checked by an engine or, for endgames, a tablebase: a complete database of perfect play. If I can't prove an answer, it doesn't count.</p>

  <h2>Who you're playing</h2>
  <p>Your opponent is Maia, not a normal chess engine. Maia is a neural network from the <a href="https://www.maiachess.com" target="_blank" rel="noopener">Maia Chess</a> project, trained on millions of human games to play the moves a person at your rating would play.</p>
  <p>An engine like Stockfish defends with moves no human would find. Maia defends like the people you actually meet over the board.</p>
  <p>It still never hands you a free win. Every move it considers is checked against the tablebase first (or Stockfish, in bigger positions), so it only ever picks from moves that keep its result. Stockfish is only used to check moves and to show analysis after a game.</p>

  <h2>What's free</h2>
  <p>The rating test, the first lessons in every level and every game and Mastery Test on the free courses, with no card.</p>

  <p class="contact">Questions, feedback or a position that drove you mad? Email me at <a href="mailto:support@convertchess.com">support@convertchess.com</a>.</p>
  <div class="ctas">
    <a class="cta" href="/">Start your first lesson free →</a>
  </div>
</main>
<Footer />

<style>
  .about { box-sizing: border-box; max-width: 720px; min-height: 55vh; margin: 0 auto; padding: 45px 22px; color: #eeeae3; font-family: 'Nunito Variable', sans-serif; }
  h1 { font-size: clamp(2.2rem, 6vw, 3.7rem); line-height: 1.05; letter-spacing: -.04em; }
  .tag { margin: 14px 0 26px; font-size: 1.15rem; color: #d7e4d2; }
  h2 { margin: 32px 0 8px; font-size: 1.2rem; }
  p, li { line-height: 1.65; color: #c4c0b7; }
  ol { padding-left: 20px; }
  li { margin-bottom: 6px; }
  strong { color: #eeeae3; }
  a { color: #b6eb88; }
  .signoff { color: #eeeae3; font-weight: 700; }
  .contact { margin-top: 32px; }
  .ctas { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 12px; }
  .cta { display: inline-block; padding: 13px 17px; background: #b6eb88; border-radius: 10px; color: #1e3124; font-weight: 850; text-decoration: none; }
</style>
