import test from 'node:test';
import assert from 'node:assert/strict';
import {compile} from '../src/core/parser';

test('T[harmonics](frequency) is an IOS-like carrier with normal suffixes', () => {
  const score = compile("T[1 .5 .25](110)'4v0.5", 3181);
  assert.deepEqual(score.diagnostics, []);
  assert.equal(score.events.length, 1);
  assert.equal(score.events[0].tableCarrier?.frequency, 110);
  assert.deepEqual(score.events[0].tableCarrier?.harmonics, [1, .5, .25]);
  assert.equal(score.events[0].dur, 4);
  assert.equal(score.events[0].volume.start, .5);

  const offset = compile("0.12T[1](220)'4", 3181);
  assert.deepEqual(offset.diagnostics, []);
  assert.equal(offset.events[0].t, .12);
  assert.equal(offset.events[0].tableCarrier?.frequency, 220);

  const morph = compile("T[1>.2 0>.5](110>20)'6p-0.3", 3181);
  assert.deepEqual(morph.diagnostics, []);
  assert.deepEqual(morph.events[0].tableCarrier?.frequency, {start: 110, end: 20, direction: '>'});
  assert.deepEqual(morph.events[0].pan, {start: -.3, end: -.3, duration: 0});
});
