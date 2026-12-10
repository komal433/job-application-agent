import test from 'node:test';
import assert from 'node:assert/strict';
import { findQuote, verifyRequirements, matchScore, inventedFacts, highlight } from '../lib/check.js';

const CV = 'Built a billing app in React.\n• Cut load time by 40%\nC++ and Python, 1,200 users';

test('finds quotes across spacing, case and punctuation', () => {
  const [s, e] = findQuote(CV, 'react  cut LOAD time');
  assert.equal(CV.slice(s, e), 'React.\n• Cut load time');
  assert.equal(findQuote(CV, 'Kubernetes'), null);
  assert.equal(findQuote(CV, ''), null);
});
test('survives characters that change length when lowercased', () => {
  const t = 'İstanbul İ office, Python lead';
  const [s, e] = findQuote(t, 'Python lead');
  assert.equal(t.slice(s, e), 'Python lead');
});
test('finds Hindi text', () => assert.ok(findQuote('मैंने टीम का नेतृत्व किया', 'टीम का नेतृत्व')));
test('marks down claims the resume does not support', () => {
  const r = verifyRequirements(CV, [
    { status: 'have', quote: 'billing app in React' },
    { status: 'have', quote: 'led a team of ten' },
    { status: 'missing', quote: '' },
  ]);
  assert.deepEqual(r.map((x) => x.status), ['have', 'partial', 'missing']);
  assert.equal(r[1].unproven, true);
});
test('score weights must-haves double', () => {
  assert.equal(matchScore([{ must: true, status: 'have' }, { must: false, status: 'missing' }]), 67);
  assert.equal(matchScore([]), 0);
});
test('catches invented numbers and skills, allows real ones', () => {
  assert.deepEqual(inventedFacts(CV, 'Cut load time 40% for 1200 users.'), []);
  assert.deepEqual(inventedFacts(CV, 'Cut load time 75% using AWS', ['AWS', 'C++']), ['75', 'AWS']);
  assert.deepEqual(inventedFacts(CV, 'Wrote C++', ['C++']), []);
});
test('highlight keeps every character, even with overlaps', () => {
  const parts = highlight(CV, [{ span: [0, 10] }, { span: [5, 20] }, { span: null }]);
  assert.equal(parts.map((p) => p.text).join(''), CV);
  assert.equal(parts.filter((p) => p.mark).length, 1);
});
