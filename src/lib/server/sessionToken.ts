import { createHmac, timingSafeEqual } from 'node:crypto';
import { SCORE_SESSION_SECRET } from '$env/static/private';

export const VALID_TIME_LIMITS = [60, 90, 120];
export const VALID_COURSE_IDS = new Set([
  'king-pawn', 'rook-endgames', 'queen-vs-pawn',
  'bishop-endgames', 'smothered-mate', 'backrank-mate', 'mixed',
]);

function sign(payload: string): string {
  return createHmac('sha256', SCORE_SESSION_SECRET).update(payload).digest('base64url');
}

export function makeToken(courseId: string, timeLimit: number, userId: string): string {
  const payload = Buffer.from(JSON.stringify({ courseId, timeLimit, userId, iat: Date.now() })).toString('base64url');
  return `${payload}.${sign(payload)}`;
}

export function verifyToken(token: string, expectedCourseId: string, expectedTimeLimit: number, expectedUserId: string): boolean {
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [payload, sig] = parts;

  const expected = sign(payload);
  try {
    if (!timingSafeEqual(Buffer.from(sig, 'base64url'), Buffer.from(expected, 'base64url'))) return false;
  } catch {
    return false;
  }

  let data: { courseId: string; timeLimit: number; userId: string; iat: number };
  try {
    data = JSON.parse(Buffer.from(payload, 'base64url').toString());
  } catch {
    return false;
  }

  if (data.courseId !== expectedCourseId || data.timeLimit !== expectedTimeLimit) return false;
  if (data.userId !== expectedUserId) return false;

  // Token expires after timeLimit + 5 minutes to accommodate the full game + submission delay
  const maxAge = (data.timeLimit + 300) * 1000;
  if (Date.now() - data.iat > maxAge) return false;

  return true;
}
