// The only test that uses real Gemini: 3 calls with the made-up sample, a few paise at most.
// Run with: npm run test:live
import { runPipeline } from '../lib/pipeline.js';
import { MODEL } from '../lib/gemini.js';
import { SAMPLE } from '../lib/sample.js';

if (process.env.FAKE_AI === '1' || !process.env.GEMINI_API_KEY?.trim()) {
  console.error('Add GEMINI_API_KEY to .env.local first (and remove FAKE_AI).');
  process.exit(1);
}
const base = { resume: SAMPLE.resume, job: SAMPLE.job, lang: 'English' };
console.log(`Model: ${MODEL}`);
try {
  const m = await runPipeline('match', base);
  console.log(`ok 1 - match: score ${m.score}, ATS ${m.ats.score}, ${m.requirements.length} requirements, ${m.questions.length} questions`);
  const r = await runPipeline('rewrite', base);
  console.log(`ok 2 - rewrite: ${r.sections.length} sections, ${r.lost.length} lines dropped`);
  const a = await runPipeline('answer', { ...base, question: m.questions[0].q, answer: SAMPLE.takes[0][0].answer });
  console.log(`ok 3 - answer: ${a.score}/5, "${a.thought}"`);
} catch (e) {
  console.error(`not ok: ${e.message}`);
  process.exit(1);
}
