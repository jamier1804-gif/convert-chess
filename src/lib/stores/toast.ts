// Lightweight, non-blocking toast queue — for frequent, low-stakes dopamine
// hits (streaks, leaderboard rank-ups) that don't warrant the big centered
// CelebrationOverlay modal (reserved for achievements/course completion).
import { writable } from 'svelte/store';

// A closed set, not an arbitrary string — ToastStack renders each kind as a
// custom neon SVG badge (matching CelebrationOverlay's trophy treatment),
// not a native OS emoji, so every toast needs a matching badge design.
export type ToastKind = 'streak' | 'rank-up';

export interface ToastEvent {
  id: number;
  kind: ToastKind;
  text: string;
}

export const toastQueue = writable<ToastEvent[]>([]);

let nextId = 0;

export function pushToast(kind: ToastKind, text: string): void {
  toastQueue.update((q) => [...q, { id: nextId++, kind, text }]);
}

export function dismissToast(id: number): void {
  toastQueue.update((q) => q.filter((t) => t.id !== id));
}
