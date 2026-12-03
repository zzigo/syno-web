import test from 'node:test';
import assert from 'node:assert/strict';
import {compile} from '../src/core/parser';

test('y is a vocal-tract voice: vowels then pitch', () => {
  const score=compile("!b96\ny[a e i]220'2v3");
  assert.deepEqual(score.diagnostics,[]);
  const event=score.events[0];
  assert.equal(event.wave,'y');
  assert.equal(event.freq.start,220);
  assert.deepEqual(event.vowels,['a','e','i']);
  assert.equal(event.dur,2);
});

test('y defaults to vowel a and accepts a bare pitch', () => {
  const score=compile("!b96\ny220'1");
  assert.deepEqual(score.diagnostics,[]);
  assert.deepEqual(score.events[0].vowels,['a']);
  const list=compile("!b96\ny[a o u]'1").events[0];
  assert.deepEqual(list.vowels,['a','o','u']);
});

test('y keeps the tonal frequency range and a vowel list', () => {
  assert.match(compile("!b96\ny10'1").diagnostics[0].message,/20 and 20000/);
  assert.ok(compile("!b96\ny[xyz]220'1").diagnostics.length);
});
