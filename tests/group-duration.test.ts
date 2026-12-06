import test from 'node:test';
import assert from 'node:assert/strict';
import { compile } from '../src/core/parser';

// A multi-action group takes one shared duration suffix; a child's own gate
// wins, and the suffix descends into nested groups.

test('a multi-action group shares its duration with every child', () => {
  const s = compile("(s220 a330)'n1");
  assert.deepEqual(s.diagnostics, []);
  assert.equal(s.events.length, 2);
  assert.deepEqual(s.events.map((e) => e.t), [0, 0]);
  assert.deepEqual(s.events.map((e) => e.dur), [2, 2]);
  assert.equal(s.duration, 2);
});

test('an explicit child gate keeps priority over the group suffix', () => {
  const s = compile("(s220'1 a330)'n1");
  assert.deepEqual(s.diagnostics, []);
  assert.deepEqual(s.events.map((e) => e.dur), [1, 2]);
  assert.equal(s.duration, 2);
});

test('the group suffix descends into nested groups', () => {
  const nested = compile("((s220 a330) (s440 a550))'n1");
  assert.deepEqual(nested.diagnostics, []);
  assert.equal(nested.events.length, 4);
  assert.deepEqual(nested.events.map((e) => e.dur), [2, 2, 2, 2]);
  assert.equal(nested.duration, 2);
  const explicit = compile("((s220'0.5 a330) s440)'n1");
  assert.deepEqual(explicit.events.map((e) => e.dur), [0.5, 2, 2]);
  assert.equal(explicit.duration, 2);
});

test('the reported chord group matches the per-line n1 durations', () => {
  const group = compile("(s[em9 cmaj7 g6 d]'arp3s021012\na[em9 cmaj7 g6 d]'bass)'n1");
  const lines = compile("s[em9 cmaj7 g6 d]'arp3s021012'n1\na[em9 cmaj7 g6 d]'bass'n1");
  assert.deepEqual(group.diagnostics, []);
  assert.equal(group.duration, 16);
  assert.equal(group.events.length, lines.events.length);
  assert.deepEqual(group.events.map((e) => [e.t, e.dur, e.freq.start]), lines.events.map((e) => [e.t, e.dur, e.freq.start]));
});

test('a single-action group keeps the timed root loop, and repeats stay unchanged', () => {
  const timed = compile("(s220e0)'1");
  assert.deepEqual(timed.diagnostics, []);
  assert.equal(timed.period, 1);
  assert.equal(timed.events.length, 1);
  const repeated = compile("(s220 a330)2");
  assert.deepEqual(repeated.events.map((e) => [e.t, e.dur]), [[0, 1], [0, 1], [1, 1], [1, 1]]);
});

test('a comma inside a group is still rejected, not a sequential block', () => {
  const s = compile("(s220, a330)'n1");
  assert.ok(s.diagnostics.length > 0);
});
