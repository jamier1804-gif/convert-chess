import confetti from 'canvas-confetti';

// The site CSP intentionally blocks blob workers. canvas-confetti's default
// singleton opts into a worker, which transfers its canvas offscreen before
// the browser blocks that worker and leaves every effect invisible. Keep one
// main-thread instance so course feedback and celebrations actually render.
let mainThreadConfetti: ReturnType<typeof confetti.create> | null = null;
let celebrationGeneration = 0;

function fireConfetti(options: confetti.Options) {
  mainThreadConfetti ??= confetti.create(undefined, { resize: true, useWorker: false });
  // People who ask their OS for less motion get none.
  return mainThreadConfetti({ disableForReducedMotion: true, ...options });
}

// A full-viewport celebration: twin cannons firing in from the bottom
// corners across the whole width, plus a spell of fireworks raining from
// random points over the whole screen — not just the board. Intensity and
// duration are tunable so lesson-complete can stay lighter than the rarer
// whole-course/new-personal-best moments while still covering the screen.
function fullScreenCelebration(opts: {
  colors: string[];
  cannonParticleCount: number;
  cannonVelocity: number;
  fireworksDurationMs: number;
  fireworksParticleCount: number;
}) {
  const generation = ++celebrationGeneration;
  const base = { colors: opts.colors, zIndex: 9999, disableForReducedMotion: true } as const;

  fireConfetti({ ...base, particleCount: opts.cannonParticleCount, angle: 60, spread: 85, startVelocity: opts.cannonVelocity, origin: { x: 0, y: 0.9 } });
  fireConfetti({ ...base, particleCount: opts.cannonParticleCount, angle: 120, spread: 85, startVelocity: opts.cannonVelocity, origin: { x: 1, y: 0.9 } });

  const end = Date.now() + opts.fireworksDurationMs;
  (function frame() {
    fireConfetti({
      ...base,
      particleCount: opts.fireworksParticleCount,
      startVelocity: 32,
      spread: 360,
      ticks: 90,
      scalar: 1,
      origin: { x: Math.random(), y: Math.random() * 0.7 },
    });
    if (generation === celebrationGeneration && Date.now() < end) requestAnimationFrame(frame);
  })();
}

/** Stop an in-flight celebration when its page is being left. */
export function stopConfetti() {
  celebrationGeneration += 1;
  mainThreadConfetti?.reset();
}

// --- WIN CONFETTI: Triggers when the entire course (every practice level) is completed ---
export function triggerWinConfetti() {
  fullScreenCelebration({
    colors: ['#44cc44', '#3b82f6', '#ffd700', '#ffffff'],
    cannonParticleCount: 110,
    cannonVelocity: 75,
    fireworksDurationMs: 1600,
    fireworksParticleCount: 10,
  });
}

// --- NEW PERSONAL BEST: a full-screen celebration for beating your record. ---
export function celebratePersonalBest() {
  fullScreenCelebration({
    colors: ['#f5c542', '#ffd700', '#ffec99', '#44cc44', '#60a5fa', '#ffffff'],
    cannonParticleCount: 90,
    cannonVelocity: 70,
    fireworksDurationMs: 1200,
    fireworksParticleCount: 8,
  });
}

// --- LESSON COMPLETE: finishing one course line. Still spans the full
// screen (not just the board) but shorter and lighter than the rarer
// whole-course/new-personal-best moments, since a course has several of
// these per session and a full-length show every time would numb rather
// than delight.
export function celebrateLessonComplete() {
  fullScreenCelebration({
    colors: ['#44cc44', '#3b82f6', '#ffd700', '#ffffff'],
    cannonParticleCount: 55,
    cannonVelocity: 60,
    fireworksDurationMs: 700,
    fireworksParticleCount: 6,
  });
}

// --- EXAMPLE COMPLETE: finishing one example inside a lesson. Just the two
// corner cannons, lighter than a whole lesson, so it lands every time without
// getting in the way of the next example.
export function celebrateExampleComplete() {
  const base = { colors: ['#44cc44', '#3b82f6', '#ffd700', '#ffffff'], zIndex: 9999, disableForReducedMotion: true };
  fireConfetti({ ...base, particleCount: 32, angle: 60, spread: 70, startVelocity: 50, origin: { x: 0, y: 0.9 } });
  fireConfetti({ ...base, particleCount: 32, angle: 120, spread: 70, startVelocity: 50, origin: { x: 1, y: 0.9 } });
}

// --- RATING TEST COMPLETE: ten adaptive positions is a real milestone.
// This bridges the final position into the Elo reveal that follows.
export function celebrateRatingComplete() {
  fullScreenCelebration({
    colors: ['#62db84', '#4de3ff', '#f5c542', '#ffffff'],
    cannonParticleCount: 54,
    cannonVelocity: 60,
    fireworksDurationMs: 700,
    fireworksParticleCount: 6,
  });
}

