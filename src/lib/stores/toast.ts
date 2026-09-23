// Lightweight, non-blocking toast queue — for frequent, low-stakes dopamine
// hits (streaks, leaderboard rank-ups) that don't warrant the big centered
// CelebrationOverlay modal (reserved for achievements/course completion).
import { writable } from 'svelte/store';

export interface ToastEvent {
  id: number;
  icon: string;
  text: string;
}

export const toastQueue = writable<ToastEvent[]>([]);

let nextId = 0;

export function pushToast(icon: string, text: string): void {
  toastQueue.update((q) => [...q, { id: nextId++, icon, text }]);
}

export function dismissToast(id: number): void {
  toastQueue.update((q) => q.filter((t) => t.id !== id));
}
