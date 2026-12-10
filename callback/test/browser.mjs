// Uses every feature in real Chrome, with fake AI replies. Saves screenshots.
// Run with: npm run test:browser
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import puppeteer from 'puppeteer-core';
import { SAMPLE } from '../lib/sample.js';

const chrome = [process.env.CHROME_PATH, 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome'].find((p) => p && fs.existsSync(p));
const PORT = 3458;
const BASE = `http://localhost:${PORT}`;
const SHOTS = 'submission/screenshots';
fs.rmSync(SHOTS, { recursive: true, force: true });
fs.mkdirSync(SHOTS, { recursive: true });
const cvFile = path.join(os.tmpdir(), 'callback-test-cv.txt');
fs.writeFileSync(cvFile, SAMPLE.resume);

// DEV=1 tests `npm run dev` instead of the built app.
const app = spawn(process.execPath, ['node_modules/next/dist/bin/next', process.env.DEV ? 'dev' : 'start', '-p', String(PORT)], { env: { ...process.env, FAKE_AI: '1' }, stdio: 'ignore' });
let browser;
let passed = 0;
try {
  for (let i = 0; i < 60; i++) {
    try { if ((await fetch(`${BASE}/api/status`)).ok) break; } catch {}
    await new Promise((r) => setTimeout(r, 500));
  }
  browser = await puppeteer.launch({ executablePath: chrome, headless: true });
  await browser.defaultBrowserContext().overridePermissions(BASE, ['clipboard-read', 'clipboard-write', 'clipboard-sanitized-write']);
  const page = await browser.newPage();
  await page.setViewport({ width: 1360, height: 880 });
  await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
  // Stand-ins for the microphone and speaker, which a test browser does not have.
  await page.evaluateOnNewDocument(() => {
    window.__spoken = [];
    window.speechSynthesis.speak = (u) => window.__spoken.push(`${u.lang}|${u.text}`);
    window.SpeechRecognition = class {
      start() { setTimeout(() => this.onresult?.({ results: [[{ transcript: 'I checked every vendor invoice' }]] }), 50); }
      stop() { this.onend?.(); }
      abort() {}
    };
  });
  const problems = [];
  const sent = [];
  let forceError = false;
  page.on('pageerror', (e) => problems.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !m.text().includes('429')) problems.push(m.text()); });
  page.on('dialog', (d) => d.accept());
  await page.setRequestInterception(true);
  page.on('request', (r) => {
    if (r.url().endsWith('/api/ai')) {
      sent.push(JSON.parse(r.postData()));
      if (forceError) return r.respond({ status: 429, contentType: 'application/json', body: '{"error":"Gemini says you have hit its free limit."}' });
    }
    r.continue();
  });

  const ok = (name) => { passed++; console.log(`ok ${passed} - ${name}`); };
  const shot = (name, fullPage = false) => page.screenshot({ path: `${SHOTS}/${name}.png`, fullPage });
  const body = () => page.$eval('body', (b) => b.innerText);
  const has = (text) => page.waitForFunction((t) => document.body.innerText.includes(t), { timeout: 30000 }, text);
  const click = async (text, tag = 'button') => {
    const el = await page.waitForSelector(`xpath/.//${tag}[not(@disabled)][contains(normalize-space(.), ${JSON.stringify(text)})]`, { timeout: 30000 });
    await el.evaluate((e) => e.click());
  };
  const fill = (sel, text) => page.$eval(sel, (el, v) => {
    Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set.call(el, v);
    el.dispatchEvent(new Event('input', { bubbles: true }));
  }, text);
  const wide = () => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);

  await page.goto(BASE, { waitUntil: 'networkidle0' });
  await has('Get the call back.');
  await shot('1-landing', true);
  await click('Start with your resume', 'a');
  await has('Start a new application');
  ok('landing page opens and leads into the workspace');

  await click('Documents');
  assert.equal(await page.$eval('.run', (b) => b.disabled), true);
  await (await page.$('input[type=file]')).uploadFile(cvFile);
  await page.waitForFunction(() => document.querySelector('#resume').value.includes('Asha Rao'));
  ok('uploading a resume file fills the box');

  await fill('#job', SAMPLE.job);
  await click('Hinglish', 'label');
  await shot('2-documents');
  forceError = true;
  await click('Run analysis');
  await has('hit its free limit');
  forceError = false;
  ok('an AI error is shown clearly and the work is kept');

  await click('Run analysis');
  await has('What they want');
  assert.equal(sent.at(-1).lang, 'Hinglish');
  assert.equal(await page.$eval('.match-score .ring text', (e) => e.textContent), '64');
  assert.ok(Number(await page.$eval('.ats .ring text', (e) => e.textContent)) > 0);
  assert.ok((await page.$$('.cv mark')).length >= 4);
  await shot('3-match', true);
  ok('analysis shows match score, ATS score and highlights');

  await click('Missing 1');
  assert.equal((await page.$$('.reqs li')).length, 1);
  await click('All 6');
  await click('Show in resume');
  assert.ok(await page.$('.cv mark.flash'));
  ok('requirements can be filtered and located in the resume');

  await click('Overview');
  await has('Gaps to close');
  await has('How this analysis ran');
  await has('Verified each claim against your resume');
  await shot('4-overview');
  ok('overview shows scores, gaps and the pipeline steps');

  await click('Resume rewrite');
  await click('Rewrite my resume');
  await has('Save as PDF');
  assert.match(await body(), /AI added: Power BI/);
  assert.ok(!(await page.$eval('.item li:nth-child(2) > p', (p) => p.innerText)).includes('Power BI'), 'an invented skill must not be used by default');
  assert.ok(!(await body()).includes('Not in your resume'), 'true experience must not be flagged');
  await shot('5-rewrite', true);
  ok('rewrite catches the invented skill and leaves it out');

  await click('Use mine');
  await has('AI wrote: Helped uncover');
  await click('Edit');
  await fill('.line', 'My own edited line');
  await click('Done');
  await has('My own edited line');
  await click('Leave out');
  assert.ok(await page.$('li.gone, .headline.gone'));
  await click('Add back');
  ok('lines can be swapped, edited, left out and put back');

  await click('Copy text');
  await has('Copied');
  const copied = await page.evaluate(() => navigator.clipboard.readText());
  assert.ok(copied.includes('Asha Rao') && copied.includes('My own edited line') && !copied.includes('Power BI'));
  ok('copy text gives exactly the chosen resume');

  await page.emulateMediaType('print');
  assert.equal(await page.$$eval('.tools, .side, .topbar, .toolbar', (els) => els.filter((e) => e.offsetParent).length), 0);
  const pdf = await page.pdf({ format: 'A4' });
  assert.ok(pdf.length > 5000);
  fs.writeFileSync(`${SHOTS}/sample-resume.pdf`, pdf);
  await page.emulateMediaType(null);
  ok('save as PDF contains only the resume');

  await click('Mock interview');
  await has(SAMPLE.match.questions[0].q);
  await click('Hear it');
  assert.match((await page.evaluate(() => window.__spoken))[0], /^en-IN\|You have not listed Power BI/);
  await click('Speak instead');
  await page.waitForFunction(() => document.querySelector('.say').value.includes('vendor invoice'));
  await click('Stop listening');
  ok('the question can be heard and the answer spoken');

  await fill('.say', SAMPLE.takes[0][0].answer);
  await click('Submit answer');
  await has('Everyone says that');
  await shot('6-interview');
  await click('Rewind and try again');
  await has('Try 2');
  await fill('.say', SAMPLE.takes[0][1].answer);
  await click('Submit answer');
  await page.waitForFunction(() => document.querySelectorAll('.tries button .marks').length === 2);
  ok('answers get a hidden thought, and rewinding adds a second try');

  await page.reload({ waitUntil: 'networkidle0' });
  await has('Try 2');
  ok('work is still there after a refresh');

  for (let i = 0; i < 4; i++) {
    await click('Next question');
    await page.waitForSelector('.say');
    await fill('.say', 'I checked each payment against the vendor list.');
    await click('Submit answer');
    await page.waitForSelector('blockquote');
  }
  await has('Read this before the real one');
  ok('finishing all 5 questions gives the cheat sheet');

  await click('Start over');
  await page.waitForSelector('#resume');
  assert.equal(await page.$eval('#resume', (e) => e.value), '');
  ok('start over clears everything');

  await page.goto(`${BASE}/app?sample=1`, { waitUntil: 'networkidle0' });
  await has('made-up candidate');
  await has('Gaps to close');
  ok('the sample opens straight from the landing page link');

  await page.setViewport({ width: 375, height: 760, isMobile: true, hasTouch: true });
  for (const step of ['Overview', 'Documents', 'Match & ATS', 'Resume rewrite', 'Mock interview']) {
    await click(step);
    await new Promise((r) => setTimeout(r, 250));
    assert.ok((await wide()) <= 0, `${step} is ${await wide()}px too wide on a phone`);
    await shot(`phone-${step.split(' ')[0].toLowerCase()}`);
  }
  await page.goto(BASE, { waitUntil: 'networkidle0' });
  assert.ok((await wide()) <= 0, 'landing page is too wide on a phone');
  await shot('phone-landing');
  ok('every screen fits a phone');

  assert.deepEqual(problems, []);
  ok('no errors in the browser');
  console.log(`\n${passed} browser checks passed`);
} catch (e) {
  console.error(`not ok after ${passed} checks:`, e.message);
  process.exitCode = 1;
} finally {
  await browser?.close();
  // `next dev` starts a child process, so on Windows the whole tree has to be stopped.
  if (process.platform === 'win32') spawnSync('taskkill', ['/pid', String(app.pid), '/T', '/F']);
  else app.kill();
}
