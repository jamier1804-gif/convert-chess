// Commercial course boundary. Visitors can complete one representative
// course in each track before upgrading; Premium unlocks the full library.
// Keep this list aligned with the first available course in static/tracks.json.
export const FREE_COURSE_IDS = new Set([
  'basic-checkmates',
  'opposition-key-squares',
  'cutting-off-the-king',
  'bishop-knight-mate',
  'queen-vs-pawn-7th',
]);

export function isFreeCourse(courseId: string): boolean {
  return FREE_COURSE_IDS.has(courseId);
}
