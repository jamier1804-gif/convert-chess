import { readFile, writeFile } from "node:fs/promises";

const tracksUrl = new URL("../../static/tracks.json", import.meta.url);
const coursesUrl = new URL("../../static/courses/", import.meta.url);

const tracks = JSON.parse(await readFile(tracksUrl, "utf8"));

for (const track of tracks.tracks) {
  for (const listing of track.courses) {
    if (!listing.available) {
      delete listing.startFen;
      delete listing.lineIds;
      continue;
    }

    const courseUrl = new URL(`${listing.id}.json`, coursesUrl);
    const course = JSON.parse(await readFile(courseUrl, "utf8"));
    if (!course.lines?.length)
      throw new Error(`Course ${listing.id} has no lines`);

    listing.title = course.title;
    listing.description = course.description;
    listing.startFen = course.lines[0].startFen;
    listing.lineIds = course.lines.map((line) => line.id);
  }
}

await writeFile(tracksUrl, `${JSON.stringify(tracks, null, 2)}\n`);
console.log("Synced homepage summaries in static/tracks.json");
