// Only Basic Checkmates is currently shipped. Add new course IDs here when
// their generated lessons are approved for the free tier.
export const FREE_COURSE_IDS = new Set([
  'basic-checkmates',
]);

export function isFreeCourse(courseId: string): boolean {
  return FREE_COURSE_IDS.has(courseId);
}
