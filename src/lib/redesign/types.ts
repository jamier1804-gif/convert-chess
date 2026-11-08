// Shapes the app shell shares between its server load and its components.

export interface HomeLesson { courseId: string; lessonId: string; examples: number; isFree: boolean }
export interface HomeCourse {
  id: string;
  title: string;
  description: string;
  startFen: string;
  /** Free in full; every other course is Premium in full. */
  free: boolean;
  /** Positions in the course's Mastery Test (the same total the lesson page shows). */
  masteryTotal: number;
  lessons: HomeLesson[];
}
export interface HomeLevel { id: number; label: string; name: string; courses: HomeCourse[] }
export type HomePageData = { levels: HomeLevel[] };
