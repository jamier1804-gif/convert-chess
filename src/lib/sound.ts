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
import { Chess } from 'chess.js';

const SOUNDS = {
  move: '/sounds/move.mp3',
  capture: '/sounds/capture.mp3',
  success: '/sounds/move.mp3',
  fail: '/sounds/error.mp3',
};

// The two chess-piece clips contain roughly 58 ms of silence before their
// transient. Starting the decoded buffer at the audible sample keeps the
// click aligned with the piece landing without rewriting the source assets.
// error.mp3 starts immediately, so fail has no offset.
const START_OFFSETS: Record<keyof typeof SOUNDS, number> = {
  move: 0.058,
  capture: 0.058,
  success: 0.058,
  fail: 0,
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
    .then((r) => {
      if (!r.ok) throw new Error(`Could not load sound: ${r.status}`);
      return r.arrayBuffer();
    })
    .then((data) => context.decodeAudioData(data))
    .then((buf) => {
      buffers[src] = buf;
      return buf;
    })
    .catch(() => {
      // A transient network/decode failure should not poison this sound for
      // the rest of the session. The next request gets one clean retry.
      delete loading[src];
      return null;
    });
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
function warmAudioOutput(context: AudioContext): void {
  if (context.state !== 'running') return;
  try {
    const warmup = context.createBufferSource();
    warmup.buffer = context.createBuffer(1, 1, context.sampleRate);
    warmup.connect(context.destination);
    warmup.start(0);
  } catch { /* audio is optional */ }
}

export const unlockAudio = async (): Promise<void> => {
  const context = getContext();
  if (!context) return;
  // Safari also exposes a non-standard `interrupted` state. Treat every
  // non-running, non-closed context as resumable instead of checking only
  // the standard `suspended` state.
  if (context.state !== 'running' && context.state !== 'closed') {
    await context.resume().catch(() => {});
    // Waking the output route with a silent single-sample buffer avoids iOS
    // paying its hardware start-up cost on the first audible move/error.
    warmAudioOutput(context);
  }
};

// iOS Safari suspends or "interrupts" the context (backgrounding, calls, the
// ringer switch) and only lets it resume inside a user gesture. Re-arm it at
// the start of the gesture, before a dragged piece lands and renders, so the
// sound is ready by move completion. touchstart is the older-iOS fallback;
// keydown covers keyboard-operated controls.
if (typeof window !== 'undefined') {
  window.addEventListener('pointerdown', () => { void unlockAudio(); }, { passive: true, capture: true });
  window.addEventListener('touchstart', () => { void unlockAudio(); }, { passive: true, capture: true });
  window.addEventListener('keydown', () => { void unlockAudio(); }, { capture: true });
}

async function startSound(type: keyof typeof SOUNDS): Promise<void> {
  const context = getContext();
  if (!context) return;
  const src = SOUNDS[type];
  // Do not silently lose the first sound when it races initial decoding.
  const buf = buffers[src] ?? await loadBuffer(src);
  if (!buf) return;

  if (context.state !== 'running' && context.state !== 'closed') {
    await context.resume().catch(() => {});
  }
  if (context.state !== 'running') return;

  try {
    const source = context.createBufferSource();
    source.buffer = buf;
    const gain = context.createGain();
    gain.gain.value = 0.5;
    source.connect(gain).connect(context.destination);
    source.start(0, START_OFFSETS[type]);
  } catch {
    // Never let sound break a game.
  }
}

export const playSound = (type: keyof typeof SOUNDS): void => {
  void startSound(type);
};

/** Work out whether a legal chess move is a capture before the live game mutates. */
export function soundForMove(
  fen: string,
  from: string,
  to: string,
  promotion = 'q',
): 'move' | 'capture' {
  try {
    const move = new Chess(fen).move({ from, to, promotion });
    return move?.captured ? 'capture' : 'move';
  } catch {
    // Sound must never interfere with play if a stale/partial move slips in.
    return 'move';
  }
}

export const playMoveSound = (
  fen: string,
  from: string,
  to: string,
  promotion?: string,
): void => {
  playSound(soundForMove(fen, from, to, promotion));
};
