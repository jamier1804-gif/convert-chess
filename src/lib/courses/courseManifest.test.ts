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
        // Content is being rebuilt from scratch: every course currently
        // ships with zero lines, and the manifest's own startFen (used for
        // the homepage card preview) is deliberately kept rather than tied
        // to a first line that doesn't exist yet. Once a course has lines
        // again, re-enable the full equality checks below.
        if (course.lines.length > 0) {
          expect(listing.startFen).toBe(course.lines[0]?.startFen);
          expect(listing.lineIds).toEqual(course.lines.map((line) => line.id));
        } else {
          expect(listing.lineIds).toEqual([]);
        }
      });
    }
  }
});
