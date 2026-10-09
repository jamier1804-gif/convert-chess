import { error, redirect } from '@sveltejs/kit';
import type { Course, TracksFile } from '$lib/courses/types';
import type { PageLoad } from './$types';

export const load: PageLoad = async ({ fetch, params }) => {
  const response = await fetch(`/courses/${params.courseId}.json`);
  if (response.ok) {
    const course = await response.json() as Course;
    // Live lessons are listed directly on the homepage now. Keep old links
    // useful without exposing the retired aggregate course page.
    throw redirect(307, `/#${encodeURIComponent(course.trackId)}`);
  }

  const tracksResponse = await fetch('/tracks.json');
  if (!tracksResponse.ok) throw error(404, 'Course not found');
  const tracks = await tracksResponse.json() as TracksFile;
  const listing = tracks.tracks
    .flatMap((track) => track.courses)
    .find((course) => course.id === params.courseId && !course.available);
  if (!listing) throw error(404, 'Course not found');
  return { course: null, listing, reviewFlags: null };
};
