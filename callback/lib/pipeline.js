// The LangGraph pipeline. Every AI request goes through it:
// check input -> ask Gemini -> tidy the reply -> verify it with plain code.
import { Annotation, END, START, StateGraph } from '@langchain/langgraph';
import { atsScore } from './ats.js';
import { inventedFacts, matchScore, missingLines, trimMeta, verifyRequirements } from './check.js';
import { clean, usable } from './clean.js';
import { AppError, callGemini, fake, ready } from './gemini.js';
import { LANGUAGES } from './prompts.js';
import { SAMPLE } from './sample.js';
import { CAP, takeOne } from './usage.js';

const State = Annotation.Root({
  action: Annotation(),
  data: Annotation(),
  raw: Annotation(),
  result: Annotation(),
  steps: Annotation({ reducer: (a, b) => a.concat(b), default: () => [] }),
});

const ACTIONS = ['match', 'rewrite', 'answer'];
const text = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

// 1. Refuse bad input here, before it can cost anything.
function guard({ action, data: body }) {
  if (!ACTIONS.includes(action)) throw new AppError(400, 'Unknown action.');
  const data = {
    resume: text(body.resume, 12000), job: text(body.job, 8000),
    question: text(body.question, 500), answer: text(body.answer, 2000),
    lang: Object.hasOwn(LANGUAGES, body.lang) ? body.lang : 'English',
  };
  if (data.resume.length < 100) throw new AppError(400, 'Your resume looks too short. Add a bit more of it.');
  if (data.job.length < 80) throw new AppError(400, 'The job post looks too short. Paste the full description.');
  if (action === 'answer' && (!data.question || data.answer.length < 10)) throw new AppError(400, 'Write a slightly longer answer first.');
  return { data, steps: ['Checked your input'] };
}

// 2. One Gemini call, within the daily limit.
const draft = (action, label) => async ({ data }) => {
  if (!ready()) throw new AppError(503, 'No Gemini key yet. Add GEMINI_API_KEY to .env.local, save, and restart the app.');
  if (fake()) {
    await new Promise((r) => setTimeout(r, 400));
    return { raw: action === 'answer' ? SAMPLE.takes[0][0].result : SAMPLE[action], steps: [label] };
  }
  if (!takeOne()) throw new AppError(429, `Today's limit of ${CAP} AI calls is used up. It resets tomorrow.`);
  const raw = await callGemini(action, { ...data, language: LANGUAGES[data.lang] });
  return { raw, steps: [label] };
};

// 3. Force the reply into the shape the screens expect.
function shape({ action, raw }) {
  const result = clean[action](raw);
  if (!usable[action](result)) throw new AppError(502, 'Gemini sent back an empty answer. Try again.');
  return { result };
}

// 4. Verify with ordinary code.
function checkClaims({ data, result }) {
  const requirements = verifyRequirements(data.resume, result.requirements);
  return { result: { ...result, requirements, score: matchScore(requirements) }, steps: ['Verified each claim against your resume'] };
}
const scoreAts = ({ data, result }) => ({
  result: { ...result, ats: atsScore(data.resume, result.requirements.map((r) => r.keyword)) },
  steps: ['Worked out your ATS score'],
});
const checkFacts = ({ data, result }) => {
  const sections = result.sections.map((s) => ({ ...s, items: s.items.map((i) => ({ ...i, meta: trimMeta(data.resume, i.meta) })) }));
  const tidy = { ...result, sections };
  return { result: { ...tidy, lost: missingLines(data.resume, tidy) }, steps: ['Checked dates and looked for dropped lines'] };
};
const checkExample = ({ data, result }) => ({
  result: { ...result, check: inventedFacts(`${data.resume}\n${data.answer}`, result.example) },
  steps: ['Checked the suggested answer for made-up numbers'],
});

export const graph = new StateGraph(State)
  .addNode('guard', guard)
  .addNode('compare', draft('match', 'Gemini compared resume and job'))
  .addNode('rewrite', draft('rewrite', 'Gemini rewrote the resume'))
  .addNode('react', draft('answer', 'Gemini reacted as the interviewer'))
  .addNode('shape', shape)
  .addNode('check_claims', checkClaims)
  .addNode('score_ats', scoreAts)
  .addNode('check_facts', checkFacts)
  .addNode('check_example', checkExample)
  .addEdge(START, 'guard')
  .addConditionalEdges('guard', (s) => s.action, { match: 'compare', rewrite: 'rewrite', answer: 'react' })
  .addEdge('compare', 'shape')
  .addEdge('rewrite', 'shape')
  .addEdge('react', 'shape')
  .addConditionalEdges('shape', (s) => s.action, { match: 'check_claims', rewrite: 'check_facts', answer: 'check_example' })
  .addEdge('check_claims', 'score_ats')
  .addEdge('score_ats', END)
  .addEdge('check_facts', END)
  .addEdge('check_example', END)
  .compile();

export async function runPipeline(action, body) {
  const out = await graph.invoke({ action, data: body ?? {} });
  return { ...out.result, steps: out.steps };
}
