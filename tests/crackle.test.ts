import test from 'node:test';
import assert from 'node:assert/strict';
import {compile} from '../src/core/parser';
import {crackleStep} from '../src/audio/crackle';

test('crackle is the absolute map used by SuperCollider', () => {
  const step = crackleStep(0.3, 0, 1.32);
  assert.ok(Math.abs(step.out - Math.abs(0.3 * 1.32 - 0.05)) < 1e-12);
  assert.equal(step.y1, step.out);
  assert.equal(step.y2, 0.3);
});

test('n4 is crackle at chaos 1.5, and the comma sets 1–2', () => {
  const plain = compile("n4'1");
  assert.deepEqual(plain.diagnostics, []);
  assert.equal(plain.events[0].freq.start, 4);
  assert.equal(plain.events[0].noiseChaos, 1.5);
  const tuned = compile("n4,1.32'1");
  assert.deepEqual(tuned.diagnostics, []);
  assert.equal(tuned.events[0].noiseChaos, 1.32);
  assert.match(compile('n1,1.5').diagnostics[0]?.message ?? '', /n4/);
  assert.match(compile('n4,0.5').diagnostics[0]?.message ?? '', /1/);
  assert.match(compile('n4,2.5').diagnostics[0]?.message ?? '', /2/);
  assert.ok(compile('n5').diagnostics.length);
});
