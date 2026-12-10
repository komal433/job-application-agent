import test from 'node:test';
import assert from 'node:assert/strict';
import { clean, usable } from '../lib/clean.js';
import { missingLines } from '../lib/check.js';
import { SAMPLE } from '../lib/sample.js';

test('broken AI replies never crash the screens', () => {
  for (const action of Object.keys(clean)) {
    for (const junk of [null, {}, [], 'text', 7, { requirements: 'no', sections: [null, 3], questions: [{}] }]) {
      assert.doesNotThrow(() => usable[action](clean[action](junk)), `${action} with ${JSON.stringify(junk)}`);
    }
  }
});

test('empty replies are refused', () => {
  assert.equal(usable.match(clean.match({})), false);
  assert.equal(usable.rewrite(clean.rewrite({})), false);
  assert.equal(usable.answer(clean.answer({})), false);
});

test('scores stay between 1 and 5', () => {
  assert.deepEqual([99, -4, '3', 'x', null].map((score) => clean.answer({ score }).score), [5, 1, 3, 1, 1]);
});

test('an unknown status becomes missing, never a match', () => {
  const m = clean.match({ requirements: [{ need: 'SQL', status: 'amazing' }], questions: [] });
  assert.equal(m.requirements[0].status, 'missing');
});

test('the sample passes the same checks as real replies', () => {
  for (const a of ['match', 'rewrite']) assert.deepEqual(clean[a](SAMPLE[a]), SAMPLE[a]);
});

test('lines dropped by a rewrite are reported', () => {
  const r = structuredClone(SAMPLE.rewrite);
  r.sections[0].items[1].bullets = [];
  const lost = missingLines(SAMPLE.resume, r);
  assert.ok(lost.some((l) => l.includes('stock sheet')));
  assert.ok(!lost.some((l) => l.includes('duplicate payments')));
});
