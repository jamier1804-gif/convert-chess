import confetti from 'canvas-confetti';

// --- WIN CONFETTI: Triggers when the entire drill is completed ---
export function triggerWinConfetti() {
  const count = 200;
  const defaults = {
    origin: { y: 0.7 },
    zIndex: 150,
    colors: ['#44cc44', '#3b82f6', '#ffd700', '#ffffff'] // Theme colors: Green, Blue, Gold, White
  };

  function fire(particleRatio: number, opts: confetti.Options) {
    confetti({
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


export function triggerMoveSparkle(
  boardElement?: HTMLElement | null, 
  dest?: string, 
  orientation: 'white' | 'black' = 'white'
) {
  let origin = { x: 0.5, y: 0.5 };

  if (boardElement && dest) {
    const rect = boardElement.getBoundingClientRect();
    
    const file = dest.charCodeAt(0) - 97;
    const rank = 8 - parseInt(dest[1]);   
    
    const xGrid = orientation === 'white' ? file : 7 - file;
    const yGrid = orientation === 'white' ? rank : 7 - rank;

    const squareSize = rect.width / 8;
    const px = rect.left + (xGrid * squareSize) + (squareSize / 2);
    const py = rect.top + (yGrid * squareSize) + (squareSize / 2);

    origin.x = px / window.innerWidth;
    origin.y = py / window.innerHeight;
  }

  confetti({
    particleCount: 30,
    spread: 50,
    origin: origin,
    colors: ['#44cc44', '#aaffaa', '#ffffff'],
    // Removed 'star' temporarily just in case it was crashing your version of the library
    shapes: ['circle', 'square'], 
    ticks: 50,
    gravity: 0.6,
    scalar: 0.7,
    zIndex: 9999, // Super high to ensure it pops OVER the board
    disableForReducedMotion: true
  });
}