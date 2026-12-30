import { readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

// Run from any directory. Only the generated content.js in this project is written.
const root = dirname(fileURLToPath(import.meta.url));
const data = JSON.parse(await readFile(join(root, 'content.json'), 'utf8'));
const fail = message => { throw new Error(message); };
if (!Array.isArray(data.stories) || data.stories.length === 0) fail('content.json must contain stories.');
const ids = new Set();
for (const story of data.stories) {
  if (!story.id || ids.has(story.id)) fail('Story IDs must be present and unique.');
  ids.add(story.id);
  for (const key of ['title', 'englishTitle', 'tag', 'summary', 'text', 'translation', 'speakPrompt', 'speakExample', 'sourceTitle', 'sourceUrl']) {
    if (typeof story[key] !== 'string' || !story[key].trim()) fail(`Incomplete story ${story.id}: ${key}`);
  }
  if (!Number.isFinite(story.minutes) || story.minutes <= 0) fail(`Invalid reading time: ${story.id}`);
  if (!Array.isArray(story.words) || story.words.length === 0) fail(`Missing vocabulary: ${story.id}`);
  for (const word of story.words) {
    if (!['word', 'meaning', 'example', 'exampleZh'].every(key => typeof word[key] === 'string' && word[key].trim())) fail(`Incomplete vocabulary: ${story.id}`);
  }
  if (!Array.isArray(story.quiz) || story.quiz.length === 0) fail(`Missing questions: ${story.id}`);
  for (const question of story.quiz) {
    if (!Array.isArray(question.options) || question.options.length < 2 ||
        !Number.isInteger(question.answer) || question.answer < 0 || question.answer >= question.options.length ||
        !question.options.every(option => typeof option === 'string' && option.trim()) ||
        typeof question.explanation !== 'string' || !question.explanation.trim()) fail(`Invalid question: ${story.id}`);
  }
  if (!['http:', 'https:'].includes(new URL(story.sourceUrl).protocol)) fail(`Invalid reference URL: ${story.id}`);
}

const course = data.logicCourse;
if (!course?.book || !Array.isArray(course.originalLessons) || !course.originalLessons.length) fail('Missing logic course.');
for (const l of course.originalLessons) {
  if (!['id','level','title','word','meaning','sentence','translation','note'].every(k=>typeof l[k]==='string' && l[k].trim()) ||
      !l.id.startsWith('logic-') || ids.has(l.id)) fail('Invalid logic lesson.');
  ids.add(l.id);
  const q = l.quiz;
  if (!q?.question || !q.explanation || !Array.isArray(q.options) || q.options.length<2 ||
      !q.options.every(v=>typeof v==='string' && v.trim()) || !Number.isInteger(q.answer) ||
      q.answer<0 || q.answer>=q.options.length) fail('Invalid logic exercise: '+l.id);
}
const html = await readFile(join(root, 'index.html'), 'utf8');
for (const asset of ['style.css', 'app.js']) await readFile(join(root, asset), 'utf8');
for (const asset of ['style.css', 'content.js', 'app.js']) {
  if (!html.includes(`"${asset}"`)) fail(`index.html must reference ${asset} with a relative path.`);
}
if (/\b(?:src|href)\s*=\s*["']\//i.test(html)) fail('Root-relative assets are not portable to a GitHub Pages repository path.');

const generated = `window.LEARNING_CONTENT=${JSON.stringify(data)};`;
if (process.argv.includes('--check')) {
  if (await readFile(join(root, 'content.js'), 'utf8') !== generated) fail('content.js is out of date. Run node build.mjs.');
  console.log(`Checked ${data.stories.length} stories and relative page assets; no files changed.`);
} else {
  await writeFile(join(root, 'content.js'), generated, 'utf8');
  console.log(`Built content.js with ${data.stories.length} stories. No dependencies required.`);
}
