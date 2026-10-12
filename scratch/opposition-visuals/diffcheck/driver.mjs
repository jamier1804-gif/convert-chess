import { readFileSync } from 'node:fs';

async function loadModule(path, label) {
  // dynamic import with a query param to bypass caching isn't needed since separate files
  const mod = await import(path);
  return mod.lessonVisuals;
}

const courses = ['square-of-the-pawn', 'cutting-off-the-king', 'short-side-defense'];

async function run(implPath) {
  const { lessonVisuals } = await import(implPath);
  const out = {};
  for (const courseId of courses) {
    const course = JSON.parse(readFileSync(`content/courses/${courseId}.json`, 'utf8'));
    out[courseId] = [];
    course.lines.forEach((line, lineIndex) => {
      line.mainLine.forEach((_, stepIndex) => {
        const v = lessonVisuals(courseId, line, stepIndex, lineIndex);
        out[courseId].push(v);
      });
    });
  }
  return out;
}

const oldOut = await run(process.argv[2]);
const newOut = await run(process.argv[3]);

const oldStr = JSON.stringify(oldOut);
const newStr = JSON.stringify(newOut);
console.log('identical:', oldStr === newStr);
if (oldStr !== newStr) {
  console.log('DIFFERS - dumping first mismatch');
  for (const courseId of courses) {
    for (let i = 0; i < oldOut[courseId].length; i++) {
      const a = JSON.stringify(oldOut[courseId][i]);
      const b = JSON.stringify(newOut[courseId][i]);
      if (a !== b) {
        console.log(courseId, i, 'OLD:', a, 'NEW:', b);
      }
    }
  }
}
