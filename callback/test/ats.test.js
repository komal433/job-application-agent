import test from 'node:test';
import assert from 'node:assert/strict';
import { atsScore } from '../lib/ats.js';
import { SAMPLE } from '../lib/sample.js';

const keywords = SAMPLE.match.requirements.map((r) => r.keyword);

test('ATS: finds the job words that are really there', () => {
  const a = atsScore(SAMPLE.resume, keywords);
  assert.deepEqual(a.found, ['Excel', 'SQL', 'sales data']);
  assert.deepEqual(a.missing, ['Power BI', 'findings', 'retail']);
});

test('ATS: adding a missing word raises the score', () => {
  const before = atsScore(SAMPLE.resume, keywords).score;
  assert.ok(atsScore(`${SAMPLE.resume}\nPower BI`, keywords).score > before);
});

test('ATS: score stays between 0 and 100', () => {
  assert.equal(atsScore('', ['SQL']).score, 0);
  const full = `me@example.com +91 98765 43210\nWORK EXPERIENCE\n2024\n- cut 10 hours\n- saved 20 files\nEDUCATION\nSKILLS\nSQL ${'word '.repeat(150)}`;
  assert.equal(atsScore(full, ['SQL', 'sql']).score, 100);
});
