import confetti from 'canvas-confetti';

// The site CSP intentionally blocks blob workers. canvas-confetti's default
// singleton opts into a worker, which transfers its canvas offscreen before
// the browser blocks that worker and leaves every effect invisible. Keep one
// main-thread instance so course feedback and celebrations actually render.
let mainThreadConfetti: ReturnType<typeof confetti.create> | null = null;

function fireConfetti(options: confetti.Options) {
  mainThreadConfetti ??= confetti.create(undefined, { resize: true, useWorker: false });
  return mainThreadConfetti(options);
}

// --- WIN CONFETTI: Triggers when the entire drill is completed ---
export function triggerWinConfetti() {
  const count = 200;
  const defaults = {
    origin: { y: 0.7 },
    zIndex: 150,
    colors: ['#44cc44', '#3b82f6', '#ffd700', '#ffffff'] // Theme colors: Green, Blue, Gold, White
  };

  function fire(particleRatio: number, opts: confetti.Options) {
    fireConfetti({
      ...defaults,
      ...opts,
      particleCount: Math.floor(count * particleRatio)
    });
  }

  fire(0.25, { spread: 26, startVelocity: 55 });
  fire(0.2, { spread: 60 });
  fire(0.35, { spread: 100, decay: 0.91, scalar: 0.8 });
  fire(0.1, { spread: 120, startVelocity: 25, decay: 0.92, scalar: 1.2 });
  fire(0.1, { spread: 120, startVelocity: 45 });
}


// --- NEW PERSONAL BEST: a full-screen celebration for beating your record. ---
// Two big side cannons spanning the width, plus ~1.2s of firework bursts
// scattered across the whole screen so it feels like the whole page erupts.
export function celebratePersonalBest() {
  const colors = ['#f5c542', '#ffd700', '#ffec99', '#44cc44', '#60a5fa', '#ffffff'];
  const base = { colors, zIndex: 9999, disableForReducedMotion: true } as const;

  // Instant twin cannons from the bottom corners, firing across the screen.
  fireConfetti({ ...base, particleCount: 90, angle: 60, spread: 85, startVelocity: 70, origin: { x: 0, y: 0.85 } });
  fireConfetti({ ...base, particleCount: 90, angle: 120, spread: 85, startVelocity: 70, origin: { x: 1, y: 0.85 } });

  // Fireworks raining from random points across the full width for a moment.
  const end = Date.now() + 1200;
  (function frame() {
    fireConfetti({ ...base, particleCount: 8, startVelocity: 28, spread: 360, ticks: 70, scalar: 0.9, origin: { x: Math.random(), y: Math.random() * 0.6 } });
    if (Date.now() < end) requestAnimationFrame(frame);
  })();
}

// --- LESSON COMPLETE: a quick, modest burst for finishing one course line. ---
// Lighter than celebratePersonalBest/triggerWinConfetti on purpose — a
// course has several of these per session, so a full fireworks show every
// time would numb rather than delight. Reserve the big ones for the rarer
// "finished the whole course" and "new personal best" moments.
export function celebrateLessonComplete() {
  fireConfetti({
    particleCount: 70,
    spread: 75,
    startVelocity: 45,
    origin: { y: 0.7 },
    zIndex: 9999,
    colors: ['#44cc44', '#3b82f6', '#ffd700', '#ffffff'],
    disableForReducedMotion: true,
  });
}

