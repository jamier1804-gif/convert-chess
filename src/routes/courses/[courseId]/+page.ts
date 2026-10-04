import { error } from '@sveltejs/kit';
import { loadReviewFlags } from '$lib/courses/reviewFlags';
import { mergeCustomLevels } from '$lib/courses/customLevels';
import type { TracksFile } from '$lib/courses/types';
import type { PageLoad } from './$types';

export const load: PageLoad = async ({ fetch, params }) => {
  const response = await fetch(`/courses/${params.courseId}.json`);
  if (response.ok) {
    const reviewFlags = await loadReviewFlags(fetch);
    const course = await mergeCustomLevels(await response.json(), fetch);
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
