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
  move: '/sounds/move.wav',
  capture: '/sounds/capture.wav',
  success: '/sounds/move.wav',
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
export const unlockAudio = async (): Promise<void> => {
  const context = getContext();
  if (!context) return;
  // Safari also exposes a non-standard `interrupted` state. Treat every
  // non-running, non-closed context as resumable instead of checking only
  // the standard `suspended` state.
  if (context.state !== 'running' && context.state !== 'closed') {
    await context.resume().catch(() => {});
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
    source.start(0);
  } catch {
    // Never let sound break a game.
  }
}

export const playSound = (type: keyof typeof SOUNDS | 'fail'): void => {
  if (type === 'fail') playVerdictSound(false);
  else void startSound(type);
};

/** Short, distinct verdict tones for Safe or Blunder's answer buttons. */
export function playVerdictSound(correct: boolean): void {
  void startVerdictSound(correct);
}

async function startVerdictSound(correct: boolean): Promise<void> {
  const context = getContext();
  if (!context || context.state === 'closed') return;
  if (context.state !== 'running') await context.resume().catch(() => {});
  if (context.state !== 'running') return;
  try {
    const now = context.currentTime;
    const notes = correct ? [660, 880] : [440, 330];
    notes.forEach((frequency, i) => {
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      const start = now + i * 0.09;
      oscillator.type = 'sine';
      oscillator.frequency.value = frequency;
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(0.16, start + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.16);
      oscillator.connect(gain).connect(context.destination);
      oscillator.start(start);
      oscillator.stop(start + 0.17);
    });
  } catch { /* Sound must never interrupt play. */ }
}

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

// --- Reward sounds -----------------------------------------------------
// Synthesised on the fly (no extra assets to load). Each is a short run of
// notes; `streak` climbs a major scale so consecutive correct answers sound
// like they're building towards something.
const MAJOR_STEPS = [0, 2, 4, 5, 7, 9, 11, 12];

function playNotes(
  notes: { freq: number; at: number; len: number; vol?: number; type?: OscillatorType }[],
): void {
  void (async () => {
    const context = getContext();
    if (!context || context.state === 'closed') return;
    if (context.state !== 'running') await context.resume().catch(() => {});
    if (context.state !== 'running') return;
    try {
      const now = context.currentTime;
      for (const note of notes) {
        const oscillator = context.createOscillator();
        const gain = context.createGain();
        const start = now + note.at;
        oscillator.type = note.type ?? 'triangle';
        oscillator.frequency.value = note.freq;
        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.exponentialRampToValueAtTime(note.vol ?? 0.14, start + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + note.len);
        oscillator.connect(gain).connect(context.destination);
        oscillator.start(start);
        oscillator.stop(start + note.len + 0.02);
      }
    } catch { /* Sound must never interrupt play. */ }
  })();
}

const pitch = (base: number, semitones: number) => base * 2 ** (semitones / 12);

/** A bright two-note ping that climbs with each consecutive correct answer. */
export function playStreakSound(streak: number): void {
  const step = MAJOR_STEPS[Math.min(Math.max(streak, 1), MAJOR_STEPS.length) - 1];
  const base = pitch(523.25, step); // C5 upward
  playNotes([
    { freq: base, at: 0, len: 0.14 },
    { freq: base * 1.5, at: 0.07, len: 0.2, vol: 0.12 },
  ]);
}

/** Example finished: a quick rising arpeggio. */
export function playExampleCompleteSound(): void {
  playNotes([523.25, 659.25, 783.99, 1046.5].map((freq, i) => ({ freq, at: i * 0.09, len: 0.22 })));
}
