import { readFile, writeFile } from "node:fs/promises";

const tracksUrl = new URL("../../static/lesson-catalog.json", import.meta.url);
const coursesUrl = new URL("../../content/courses/", import.meta.url);

const tracks = JSON.parse(await readFile(tracksUrl, "utf8"));

for (const track of tracks.tracks) {
  for (const listing of track.courses) {
    if (!listing.available) {
      delete listing.startFen;
      delete listing.lineIds;
      delete listing.levels;
      continue;
    }

    const courseUrl = new URL(`${listing.id}.json`, coursesUrl);
    const course = JSON.parse(await readFile(courseUrl, "utf8"));
    if (!course.lines?.length)
      throw new Error(`Course ${listing.id} has no lines`);

    listing.title = course.title;
    listing.description = course.description;
    const lineIds = course.learnLineIds?.length
      ? course.learnLineIds
      : course.lines.map((line) => line.id);
    const byId = new Map(course.lines.map((line) => [line.id, line]));
    const firstLearnLine = byId.get(lineIds[0]);
    if (!firstLearnLine)
      throw new Error(
        `Course ${listing.id} has an unknown learn line ${lineIds[0]}`,
      );
    listing.startFen = firstLearnLine.startFen;
    listing.lineIds = lineIds;
    listing.levels = lineIds.map((lineId) => {
      const line = byId.get(lineId);
      if (!line)
        throw new Error(
          `Course ${listing.id} has an unknown learn line ${lineId}`,
        );
      return {
        id: line.id,
        title: line.name,
        description: line.techniqueSummary,
        startFen: line.startFen,
      };
    });
  }
}

await writeFile(tracksUrl, `${JSON.stringify(tracks, null, 2)}\n`);
console.log("Synced homepage summaries in static/lesson-catalog.json");
