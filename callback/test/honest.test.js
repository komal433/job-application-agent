// Cases taken from what the real Gemini model actually wrote.
import test from 'node:test';
import assert from 'node:assert/strict';
import { lostLevel, overstated, verifyRequirements } from '../lib/check.js';
import { clean } from '../lib/clean.js';
import { atsScore } from '../lib/ats.js';
import { SAMPLE } from '../lib/sample.js';

test('taking sole credit for helped work is caught', () => {
  assert.deepEqual(overstated('Helped the team find duplicate payments', 'Identified duplicate payments'), ['dropped "helped"']);
  assert.deepEqual(overstated('Helped the team find duplicate payments', 'Helped uncover duplicate payments'), []);
});

test('an update turned into managing is caught', () => {
  assert.deepEqual(overstated('Updated the stock sheet daily', 'Managed daily inventory updates'), ['says "managed"']);
});

test('basic SQL turned into strong SQL is caught', () => {
  assert.deepEqual(lostLevel(SAMPLE.resume, 'Strong Excel and SQL skills'), ['dropped "basic"']);
  assert.deepEqual(lostLevel(SAMPLE.resume, 'Excel and basic SQL'), []);
});

test('only basic knowledge never counts as a full match', () => {
  const [r] = verifyRequirements(SAMPLE.resume, [{ need: 'Working SQL', status: 'have', quote: 'basic SQL' }]);
  assert.equal(r.status, 'partial');
});

test('copied bullet symbols and repeated degree lines are removed', () => {
  const out = clean.rewrite({ sections: [
    { title: 'Work', items: [{ heading: 'Shop', meta: '', bullets: [{ before: '• Sold books', after: '• Sold books daily' }] }] },
    { title: 'Education', items: [{ heading: 'B.Com', meta: 'Pune, 2023', bullets: [{ before: 'B.Com, Pune, 2023', after: 'B.Com, Pune, 2023' }] }] },
  ] });
  assert.equal(out.sections[0].items[0].bullets[0].after, 'Sold books daily');
  assert.equal(out.sections[0].items[0].bullets[0].before, 'Sold books');
  assert.equal(out.sections[1].items[0].bullets.length, 0);
});

test('ATS looks for the skill, not the word experience', () => {
  assert.deepEqual(atsScore('Worked in finance', ['finance experience']).found, ['finance']);
});

test('a city borrowed from the contact line is removed', async () => {
  const { trimMeta } = await import('../lib/check.js');
  assert.equal(trimMeta(SAMPLE.resume, 'June 2024 to present, Pune'), 'June 2024 to present');
  assert.equal(trimMeta(SAMPLE.resume, 'Pune, 2023'), 'Pune, 2023');
});

test('a heading that repeats the section title is removed', () => {
  const out = clean.rewrite({ sections: [{ title: 'Skills', items: [{ heading: 'Skills', meta: '', bullets: [{ before: 'Excel', after: 'Excel' }] }] }] });
  assert.equal(out.sections[0].items[0].heading, '');
});
