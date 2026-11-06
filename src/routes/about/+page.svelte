<script lang="ts">
  import Navbar from '$lib/components/Navbar.svelte';
  import Footer from '$lib/components/Footer.svelte';
</script>

<svelte:head>
  <title>About ConvertChess — Endgames for People Who Hate Endgames</title>
  <meta name="description" content="ConvertChess is the endgame trainer for people who hate studying endgames: real technique, explained with jokes, then proven against Maia, a human-like chess AI that never resigns." />
</svelte:head>

<Navbar showStreakAndProfile={true} />
<main class="about cc-rise">
  <h1>Endgames, for people who hate studying endgames.</h1>
  <p>Hi, I'm Jamie.</p>
  <p>I built ConvertChess because endgames were where my games went to die. I'd outplay someone for forty moves, reach a winning ending, and then shuffle my king around until it was a draw. Or worse.</p>
  <p>The usual advice is to watch videos or read an endgame book. I tried. I'd nod along to the Lucena position, feel like I understood it, and then a week later have no idea what to do with it on the board.</p>
  <p>Endgames are the vegetables of chess. Everyone knows they should study them. Nobody actually wants to.</p>
  <p>So I made the thing I wanted. You learn a technique move by move, with commentary that's actually fun to read. Then you have to win it yourself against an opponent that fights back like a real player.</p>
  <p>The jokes are there so it sticks. The chess underneath is the real thing. If you'd rather have it straight, switch Lesson coaching to Classic on your profile.</p>
  <p class="signoff">— Jamie</p>

  <h2>How it works</h2>
  <ol>
    <li><strong>Learn the technique.</strong> Short, move-by-move lessons that don't read like a textbook, from basic checkmates to 2000+ rook endings.</li>
    <li><strong>Prove it.</strong> Mastery Tests on fresh positions, against Maia, a human-like AI that never resigns.</li>
    <li><strong>Keep it sharp.</strong> Arcade games and the Endgame Elo Test show where you stand.</li>
  </ol>

  <h2>Nothing is guessed</h2>
  <p>Every position you're graded on is checked against an endgame tablebase: a complete database of perfect play. If I can't prove a position is won or drawn, it doesn't count.</p>

  <h2>Who you're playing</h2>
  <p>Your opponent is Maia, not a normal chess engine. Maia is a neural network from the <a href="https://www.maiachess.com" target="_blank" rel="noopener">Maia Chess</a> project, trained on millions of human games to play the moves a person at your rating would play.</p>
  <p>An engine like Stockfish defends with moves no human would find. Maia defends like the people you actually meet over the board.</p>
  <p>It still never hands you a free win. Every move it considers is checked against the tablebase first (or Stockfish, in bigger positions), so it only ever picks from moves that keep its result. Stockfish is only used to check moves and to show analysis after a game.</p>

  <h2>What's free</h2>
  <p>The rating test, the first lessons in every Elo tier and every Mastery Test and game on the free courses, and a few game plays a day on the rest, with no card.</p>

  <p class="contact">Questions, feedback or an endgame that drove you mad? Email me at <a href="mailto:support@convertchess.com">support@convertchess.com</a>.</p>
  <div class="ctas">
    <a class="cta" href="/">Start your first lesson free →</a>
  </div>
</main>
<Footer />

<style>
  .about { box-sizing: border-box; max-width: 720px; min-height: 55vh; margin: 0 auto; padding: 45px 22px; color: #eeeae3; font-family: 'Inter', sans-serif; }
  h1 { font-size: clamp(2.2rem, 6vw, 3.7rem); line-height: 1.05; letter-spacing: -.04em; }
  h2 { margin: 32px 0 8px; font-size: 1.2rem; }
  p, li { line-height: 1.65; color: #c4c0b7; }
  ol { padding-left: 20px; }
  li { margin-bottom: 6px; }
  strong { color: #eeeae3; }
  a { color: #72e992; }
  .signoff { color: #eeeae3; font-weight: 700; }
  .contact { margin-top: 32px; }
  .ctas { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 12px; }
  .cta { display: inline-block; padding: 13px 17px; background: #62db84; border-radius: 10px; color: #07140a; font-weight: 850; text-decoration: none; }
</style>
