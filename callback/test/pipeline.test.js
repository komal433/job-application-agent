// Runs the LangGraph + LangChain pipeline against a stand-in server on this computer.
// Nothing here can reach Google, so it never costs anything.
import test, { before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';

process.env.FAKE_AI = '';
process.env.GEMINI_API_KEY = 'test-key';
process.env.DAILY_CALL_CAP = '8';
process.env.USAGE_FILE = path.join(os.tmpdir(), `callback-usage-${process.pid}.json`);

const { testHooks } = await import('../lib/gemini.js');
const { graph, runPipeline } = await import('../lib/pipeline.js');
const { SAMPLE } = await import('../lib/sample.js');
const data = { resume: SAMPLE.resume, job: SAMPLE.job, lang: 'Hinglish', question: 'Why you?', answer: 'Because I did it myself.' };

let seen = [];
let reply;
const good = (obj) => ({ code: 200, body: { candidates: [{ content: { role: 'model', parts: [{ text: typeof obj === 'string' ? obj : JSON.stringify(obj) }] }, finishReason: 'STOP' }] } });
const bad = (code, message) => ({ code, body: { error: { code, message, status: 'ERROR' } } });

const server = http.createServer((req, res) => {
  let raw = '';
  req.on('data', (c) => { raw += c; });
  req.on('end', () => {
    seen.push({ url: req.url, key: req.headers['x-goog-api-key'], body: JSON.parse(raw) });
    res.writeHead(reply.code, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(reply.body));
  });
});

before(async () => {
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  testHooks.endpoint = `http://127.0.0.1:${server.address().port}`;
});
after(() => { server.closeAllConnections(); server.close(); });
beforeEach(() => { seen = []; });

test('match: asks the cheap model once, with short replies', async () => {
  reply = good(SAMPLE.match);
  const out = await runPipeline('match', data);
  assert.equal(seen.length, 1);
  const { url, key, body } = seen[0];
  assert.match(url, /models\/gemini-3\.1-flash-lite:generateContent/);
  assert.equal(key, 'test-key');
  assert.equal(body.generationConfig.maxOutputTokens, 3000);
  assert.equal(body.generationConfig.thinkingConfig.thinkingLevel.toLowerCase(), 'minimal');
  assert.equal(body.generationConfig.responseMimeType, 'application/json');
  assert.ok(body.generationConfig.responseJsonSchema.properties.requirements);
  assert.match(JSON.stringify(body.systemInstruction), /Never invent facts/);
  assert.match(JSON.stringify(body.contents), /Hinglish/);
  assert.equal(out.role, 'Junior Data Analyst');
});

test('match: the graph verifies claims and scores in order', async () => {
  const lie = structuredClone(SAMPLE.match);
  lie.requirements[2] = { ...lie.requirements[2], status: 'have', quote: 'five years of Power BI dashboards' };
  reply = good(lie);
  const out = await runPipeline('match', data);
  assert.equal(out.requirements[2].status, 'partial');
  assert.equal(out.requirements[2].unproven, true);
  assert.ok(out.score > 0 && out.ats.score > 0);
  assert.deepEqual(out.steps, ['Checked your input', 'Gemini compared resume and job', 'Verified each claim against your resume', 'Worked out your ATS score']);
});

test('answer: made-up numbers in the suggested answer are flagged', async () => {
  reply = good({ ...SAMPLE.takes[0][0].result, example: 'I saved 500 hours.' });
  const out = await runPipeline('answer', data);
  assert.deepEqual(out.check, ['500']);
});

test('a busy Gemini is called once only, never retried', async () => {
  reply = bad(429, 'quota');
  await assert.rejects(runPipeline('answer', data), /free limit/);
  assert.equal(seen.length, 1);
});

test('a failing Gemini is called once only, never retried', async () => {
  reply = bad(503, 'overloaded');
  await assert.rejects(runPipeline('answer', data), /did not answer/);
  assert.equal(seen.length, 1);
});

test('a wrong key gives a clear message', async () => {
  reply = bad(400, 'API key not valid. Please pass a valid API key.');
  await assert.rejects(runPipeline('answer', data), /rejected the key/);
});

test('a cut-off reply is refused, not half-used', async () => {
  reply = good('{"thought": "I was abo');
  await assert.rejects(runPipeline('answer', data), /incomplete answer/);
});

test('rewrite: runs, and the daily limit then stops the next call', async () => {
  reply = good(SAMPLE.rewrite);
  const out = await runPipeline('rewrite', data); // the 8th call of a limit of 8
  assert.ok(Array.isArray(out.lost));
  assert.equal(seen[0].body.generationConfig.maxOutputTokens, 9000);
  seen = [];
  await assert.rejects(runPipeline('answer', data), /limit of 8/);
  assert.equal(seen.length, 0);
});

test('bad input and a missing key send nothing', async () => {
  await assert.rejects(runPipeline('match', { ...data, resume: 'short' }), /too short/);
  await assert.rejects(runPipeline('delete', data), /Unknown action/);
  process.env.GEMINI_API_KEY = '';
  await assert.rejects(runPipeline('answer', data), /No Gemini key/);
  assert.equal(seen.length, 0);
});

test('the pipeline has the expected steps', () => {
  const nodes = Object.keys(graph.getGraph().nodes);
  for (const n of ['guard', 'compare', 'rewrite', 'react', 'shape', 'check_claims', 'score_ats', 'check_facts', 'check_example']) assert.ok(nodes.includes(n), n);
});
