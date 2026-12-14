import test from 'node:test';
import assert from 'node:assert/strict';
import {compile} from '../src/core/parser';
import {catalogue, randomCombination} from '../src/core/combinatorics';

test('combinatorial catalogue is an incremental, compiled ladder', () => {
  const context = {hz: 220, gate: "'1"};
  const entries = catalogue(context);
  assert.ok(entries.length >= 20);
  assert.deepEqual([...new Set(entries.map(entry => entry.level))], [0, 1, 2, 3, 4]);
  for (const entry of entries) {
    assert.equal(entry.valid, true, `${entry.id}: ${entry.error ?? 'invalid'}`);
    assert.equal(compile(entry.syntax, 3181).diagnostics.length, 0, entry.syntax);
  }
  const sample = catalogue({...context, sample: {repo: 'yaxu/clean-breaks', name: 'amen'}});
  assert.ok(sample.some(entry => entry.id === 'vocoder'));
  assert.ok(sample.some(entry => entry.id === 'convolution'));
});

test('seeded random combinations compile and stay deterministic', () => {
  const context = {hz: 220, gate: "'1"};
  let valid = 0;
  for (let index = 0; index < 12; index++) {
    const first = randomCombination(context, 4, 1000 + index);
    const second = randomCombination(context, 4, 1000 + index);
    assert.equal(first?.syntax, second?.syntax);
    if (!first) continue;
    valid++;
    assert.equal(compile(first.syntax, 3181).diagnostics.length, 0, first.syntax);
  }
  assert.ok(valid >= 8);
});
