import { error, redirect } from '@sveltejs/kit';
import type { TracksFile } from '$lib/courses/types';
import type { PageLoad } from './$types';

export const load: PageLoad = async ({ fetch, params }) => {
  const tracksResponse = await fetch('/lesson-catalog.json');
  if (!tracksResponse.ok) throw error(404, 'Course not found');
  const tracks = await tracksResponse.json() as TracksFile;
  const track = tracks.tracks.find((candidate) => candidate.courses.some((course) => course.id === params.courseId));
  const listing = track?.courses.find((course) => course.id === params.courseId);
  if (!listing) throw error(404, 'Course not found');
  if (listing.available) throw redirect(307, `/#${encodeURIComponent(track!.id)}`);
  return { course: null, listing, reviewFlags: null };
};
