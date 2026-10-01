import { readFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import type { Course, TracksFile } from "./types";

const root = process.cwd();
const tracks = JSON.parse(
  readFileSync(resolve(root, "static/tracks.json"), "utf8"),
) as TracksFile;

describe("homepage course summaries", () => {
  it("lists every shipped course exactly once", () => {
    const listed = tracks.tracks.flatMap((track) => track.courses.map((course) => course.id)).sort();
    const shipped = readdirSync(resolve(root, "static/courses"))
      .filter((filename) => filename.endsWith(".json"))
      .map((filename) => filename.replace(/\.json$/, ""))
      .sort();

    expect(listed).toEqual(shipped);
  });

  for (const track of tracks.tracks) {
    for (const listing of track.courses.filter((course) => course.available)) {
      it(`matches the full ${listing.id} course`, () => {
        const course = JSON.parse(
          readFileSync(
            resolve(root, `static/courses/${listing.id}.json`),
            "utf8",
          ),
        ) as Course;

        expect(listing.title).toBe(course.title);
        expect(listing.description).toBe(course.description);
        const lineIds = course.learnLineIds ?? course.lines.map((line) => line.id);
        const firstLearnLine = course.lines.find((line) => line.id === lineIds[0]);
        expect(listing.startFen).toBe(firstLearnLine?.startFen);
        expect(listing.lineIds).toEqual(lineIds);
      });
    }
  }
});
