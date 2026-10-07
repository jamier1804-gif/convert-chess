import { error } from '@sveltejs/kit';
import { loadReviewFlags } from '$lib/courses/reviewFlags';
import type { TracksFile } from '$lib/courses/types';
import type { PageLoad } from './$types';

export const load: PageLoad = async ({ fetch, params }) => {
  // Fetch the course and its review flags together; doing them one after
  // another made opening a course noticeably slow on the live host.
  const [response, reviewFlags] = await Promise.all([
    fetch(`/courses/${params.courseId}.json`),
    loadReviewFlags(fetch),
  ]);
  if (response.ok) {
    const course = await response.json();
    return { course, listing: null, reviewFlags };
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
