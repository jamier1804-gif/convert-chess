import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { conciseCoachText, openingCoachText, uniqueLevelNamesFor } from './copy.mjs';
import { levelNameFor } from './output.mjs';

const coursesDir = new URL('../../content/courses/', import.meta.url);
let courseCount = 0;
let renamedCount = 0;
let shortenedCount = 0;

for (const file of readdirSync(coursesDir).filter((name) => name.endsWith('.json'))) {
  const path = join(coursesDir.pathname, file);
  const course = JSON.parse(readFileSync(path, 'utf8'));
  const names = uniqueLevelNamesFor(course.id, course.lines, levelNameFor);

  course.lines.forEach((line, index) => {
    if (line.name !== names[index]) renamedCount += 1;
    line.name = names[index];

    const first = line.mainLine.find((step) => step.mover === 'white');
    for (const step of line.mainLine) {
      if (!step.coachText) continue;
      if (step === first) continue;
      const concise = conciseCoachText(step.coachText, step.moveSan);
      if (concise !== step.coachText) shortenedCount += 1;
      step.coachText = concise;
    }

    const opening = openingCoachText(course.id, line);
    if (opening && first) first.coachText = opening;
  });

  writeFileSync(path, `${JSON.stringify(course, null, 2)}\n`);
  courseCount += 1;
}

console.log(`Updated ${courseCount} courses: ${renamedCount} level names, ${shortenedCount} coach prompts.`);
