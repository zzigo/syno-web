import test from 'node:test';
import assert from 'node:assert/strict';
import {compile} from '../src/core/parser';

test('measured group repetitions fit each note value', () => {
  const scale = compile("(s220'1)n4 n8 n16", 120);
  assert.deepEqual(scale.diagnostics, []);
  assert.deepEqual(scale.events.map(event => [event.t, event.dur]), [[0, .5], [.5, .25], [.75, .125]]);
  assert.equal(scale.duration, .875);

  const cell = compile("(0s220'0.5 0.5s330'0.5)n4", 120);
  assert.deepEqual(cell.diagnostics, []);
  assert.deepEqual(cell.events.map(event => [event.t, event.dur]), [[0, .25], [.25, .25]]);
  assert.equal(cell.duration, .5);

  const beats = compile("(s220'1)b2", 120);
  assert.deepEqual(beats.diagnostics, []);
  assert.deepEqual(beats.events.map(event => [event.t, event.dur]), [[0, 1]]);
});

test('a measured list stops at a newline and does not swallow noise', () => {
  const score = compile("(s220'1)n4\nn1v0.2", 120);
  assert.deepEqual(score.diagnostics, []);
  assert.equal(score.events.length, 2);
  assert.equal(score.events[0].dur, .5);
  assert.equal(score.events[1].wave, 'n');
});
