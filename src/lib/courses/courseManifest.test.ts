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
    const listed = tracks.tracks
      .flatMap((track) =>
        track.courses
          .filter((course) => course.available)
          .map((course) => course.id),
      )
      .sort();
    const shipped = readdirSync(resolve(root, "static/courses"))
      .filter((filename) => filename.endsWith(".json"))
      .map((filename) => filename.replace(/\.json$/, ""))
      .sort();

    expect(listed).toEqual(shipped);
  });

  it("gives every planned course a syllabus without pretending it is shipped", () => {
    const planned = tracks.tracks.flatMap((track) =>
      track.courses.filter((course) => !course.available),
    );
    expect(planned.length).toBeGreaterThan(0);
    for (const course of planned) {
      expect(
        course.lessons?.length,
        `${course.id} has no planned lessons`,
      ).toBeGreaterThan(0);
      expect(
        course.startFen,
        `${course.id} should not have a generated position`,
      ).toBeUndefined();
      expect(
        course.lineIds,
        `${course.id} should not have generated lines`,
      ).toBeUndefined();
      expect(
        course.levels,
        `${course.id} should not have generated levels`,
      ).toBeUndefined();
    }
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
        const lineIds =
          course.learnLineIds ?? course.lines.map((line) => line.id);
        const firstLearnLine = course.lines.find(
          (line) => line.id === lineIds[0],
        );
        expect(listing.startFen).toBe(firstLearnLine?.startFen);
        expect(listing.lineIds).toEqual(lineIds);
        expect(listing.levels).toEqual(
          lineIds.map((lineId) => {
            const line = course.lines.find(
              (candidate) => candidate.id === lineId,
            );
            return {
              id: line?.id,
              title: line?.name,
              description: line?.techniqueSummary,
              startFen: line?.startFen,
            };
          }),
        );
      });
    }
  }
});
