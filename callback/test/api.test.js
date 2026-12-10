// Starts the real app with fake AI replies and talks to it. Run `npm run build` first.
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import JSZip from 'jszip';
import { SAMPLE } from '../lib/sample.js';

const PORT = 3457;
const URL_ = `http://127.0.0.1:${PORT}`;
let app;

before(async () => {
  app = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'start', '-p', String(PORT)], { env: { ...process.env, FAKE_AI: '1' }, stdio: 'ignore' });
  for (let i = 0; i < 60; i++) {
    try { if ((await fetch(`${URL_}/api/status`)).ok) return; } catch {}
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error('The app did not start. Run npm run build first.');
});
after(() => app.kill());

const ai = async (body, raw) => {
  const res = await fetch(`${URL_}/api/ai`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: raw ?? JSON.stringify(body) });
  return { code: res.status, data: await res.json() };
};
const upload = async (bytes, name) => {
  const form = new FormData();
  form.append('file', new Blob([bytes]), name);
  const res = await fetch(`${URL_}/api/extract`, { method: 'POST', body: form });
  return { code: res.status, data: await res.json() };
};
const base = { resume: SAMPLE.resume, job: SAMPLE.job, lang: 'English' };

function makePdf(lines) {
  const stream = `BT /F1 12 Tf 50 740 Td ${lines.map((l) => `(${l}) Tj 0 -18 Td`).join(' ')} ET`;
  const objs = [
    '<</Type/Catalog/Pages 2 0 R>>', '<</Type/Pages/Kids[3 0 R]/Count 1>>',
    '<</Type/Page/Parent 2 0 R/MediaBox[0 0 612 792]/Contents 4 0 R/Resources<</Font<</F1 5 0 R>>>>>>',
    `<</Length ${stream.length}>>\nstream\n${stream}\nendstream`, '<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>',
  ];
  let out = '%PDF-1.4\n';
  const at = objs.map((o, i) => { const p = out.length; out += `${i + 1} 0 obj\n${o}\nendobj\n`; return p; });
  const x = out.length;
  out += `xref\n0 6\n0000000000 65535 f \n${at.map((p) => `${String(p).padStart(10, '0')} 00000 n \n`).join('')}trailer\n<</Size 6/Root 1 0 R>>\nstartxref\n${x}\n%%EOF`;
  return out;
}

test('home page loads', async () => {
  const html = await (await fetch(URL_)).text();
  assert.match(html, /Callback/);
});

test('match, rewrite and answer all reply', async () => {
  assert.equal((await ai({ ...base, action: 'match' })).data.questions.length, 5);
  assert.equal((await ai({ ...base, action: 'rewrite' })).data.name, 'Asha Rao');
  const a = await ai({ ...base, action: 'answer', question: 'Why should we hire you?', answer: 'I found duplicate payments.' });
  assert.ok(a.data.thought && a.data.score >= 1 && a.data.score <= 5);
});

test('bad requests are refused before any AI call', async () => {
  const cases = [
    [{ ...base, action: 'hack' }, /Unknown/], [{ ...base, action: 'constructor' }, /Unknown/],
    [{ ...base, action: 'match', resume: 'short' }, /resume looks too short/],
    [{ ...base, action: 'match', job: '' }, /job post looks too short/],
    [{ ...base, action: 'match', resume: { a: 1 } }, /resume looks too short/],
    [{ ...base, action: 'answer', question: 'Q', answer: 'no' }, /longer answer/],
  ];
  for (const [body, message] of cases) {
    const r = await ai(body);
    assert.equal(r.code, 400);
    assert.match(r.data.error, message);
  }
  assert.equal((await ai(null, '{broken')).code, 400);
  assert.equal((await ai(null, 'null')).code, 400);
});

test('reads a PDF and keeps its lines', async () => {
  const r = await upload(makePdf(['Asha Rao, Accounts Assistant at Meadow Foods', 'Made monthly expense reports in Excel using pivot tables', 'Helped the team find duplicate payments']), 'cv.pdf');
  assert.equal(r.code, 200, r.data.error);
  assert.match(r.data.text, /Meadow Foods\s*\n\s*Made monthly/);
});

test('reads a Word file', async () => {
  const zip = new JSZip();
  zip.file('[Content_Types].xml', '<?xml version="1.0"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>');
  zip.file('_rels/.rels', '<?xml version="1.0"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="r1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>');
  zip.file('word/document.xml', `<?xml version="1.0"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${['Asha Rao, Accounts Assistant at Meadow Foods', 'Made monthly expense reports in Excel using pivot tables'].map((t) => `<w:p><w:r><w:t>${t}</w:t></w:r></w:p>`).join('')}</w:body></w:document>`);
  const r = await upload(await zip.generateAsync({ type: 'uint8array' }), 'cv.docx');
  assert.equal(r.code, 200, r.data.error);
  assert.match(r.data.text, /Meadow Foods\s+Made monthly/);
});

test('wrong, broken, empty and huge files get a clear message', async () => {
  assert.equal((await upload('x'.repeat(500), 'cv.exe')).code, 415);
  assert.equal((await upload('not really a pdf', 'cv.pdf')).code, 422);
  assert.equal((await upload('hi', 'cv.txt')).code, 422);
  assert.equal((await upload(new Uint8Array(4 * 1024 * 1024 + 1), 'cv.pdf')).code, 413);
});

test('the key is never sent to the browser', async () => {
  const s = await (await fetch(`${URL_}/api/status`)).json();
  assert.deepEqual(Object.keys(s).sort(), ['cap', 'fake', 'ready', 'used']);
});
