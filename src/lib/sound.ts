// src/lib/sound.ts
//
// Web Audio API instead of cloned <audio> elements. The old approach created
// a brand-new HTMLAudioElement per play() call (cloneNode), which is exactly
// the pattern that makes browsers (mobile Safari especially) silently drop
// playback once a handful of concurrent audio elements are in flight — the
// exact "sometimes it plays, sometimes it doesn't" symptom. Decoding each
// clip once into an AudioBuffer and firing lightweight BufferSourceNodes
// (near-zero allocation, no decode/network per call) fixes both the dropped
// sounds and the GC churn from constant `new Audio()` on every move.
const SOUNDS = {
  move: '/sounds/move.mp3',
  capture: '/sounds/capture.mp3',
  success: '/sounds/move.mp3',
  fail: '/sounds/error.mp3',
};

let ctx: AudioContext | null = null;
const buffers: Partial<Record<string, AudioBuffer>> = {};
const loading: Partial<Record<string, Promise<AudioBuffer | null>>> = {};

function getContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!ctx) {
    const Ctor = window.AudioContext ?? (window as any).webkitAudioContext;
    if (!Ctor) return null;
    ctx = new Ctor();
  }
  return ctx;
}

function loadBuffer(src: string): Promise<AudioBuffer | null> {
  if (buffers[src]) return Promise.resolve(buffers[src]!);
  if (loading[src]) return loading[src]!;
  const context = getContext();
  if (!context) return Promise.resolve(null);
  const p = fetch(src)
    .then((r) => r.arrayBuffer())
    .then((data) => context.decodeAudioData(data))
    .then((buf) => {
      buffers[src] = buf;
      return buf;
    })
    .catch(() => null);
  loading[src] = p;
  return p;
}

// Decoding needs no user gesture (only playback does), so kick it off as
// soon as we're in the browser — by the time a game actually needs a sound,
// it's almost always already decoded.
if (typeof window !== 'undefined') {
  for (const src of Object.values(SOUNDS)) loadBuffer(src);
}

// Playback is gated behind a resumed AudioContext, which browsers only allow
// inside a user gesture — call this from a click handler once per session.
export const unlockAudio = () => {
  const context = getContext();
  if (!context) return;
  if (context.state === 'suspended') context.resume().catch(() => {});
};

export const playSound = (type: keyof typeof SOUNDS) => {
  const context = getContext();
  if (!context) return;
  const src = SOUNDS[type];
  const buf = buffers[src];
  if (!buf) {
    loadBuffer(src); // rare race (played before decode finished) — ready next time
    return;
  }
  try {
    const source = context.createBufferSource();
    source.buffer = buf;
    const gain = context.createGain();
    gain.gain.value = 0.5;
    source.connect(gain).connect(context.destination);
    source.start(0);
  } catch {
    // Never let sound break a game.
  }
};
