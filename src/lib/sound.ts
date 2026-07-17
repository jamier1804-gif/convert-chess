// src/lib/sound.ts
const SOUNDS = {
  move: '/sounds/move.mp3',
  capture: '/sounds/capture.mp3',
  success: '/sounds/move.mp3',
  fail: '/sounds/error.mp3',
};

const cache: Partial<Record<string, HTMLAudioElement>> = {};

if (typeof window !== 'undefined') {
  for (const src of Object.values(SOUNDS)) {
    if (!cache[src]) {
      const a = new Audio(src);
      a.preload = 'auto';
      cache[src] = a;
    }
  }
}

let audioUnlocked = false;

export const unlockAudio = () => {
  if (audioUnlocked) return;
  const audio = cache[SOUNDS.move];
  if (!audio) return;
  audio.play().then(() => {
    audio.pause();
    audio.currentTime = 0;
    audioUnlocked = true;
  }).catch(() => {});
};

export const playSound = (type: keyof typeof SOUNDS) => {
  if (typeof window === 'undefined') return;
  const src = SOUNDS[type];
  const original = cache[src];
  if (!original) return;
  const clone = original.cloneNode() as HTMLAudioElement;
  clone.volume = 0.5;
  clone.play().catch(() => {});
};