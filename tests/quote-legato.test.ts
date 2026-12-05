import test from 'node:test';
import assert from 'node:assert/strict';
import { compile } from '../src/core/parser';

test('a quoted group is legato: one attack, stepped pitches, one slot', () => {
  const s = compile('s[n5 "1 3 5 8"]:n1');
  assert.deepEqual(s.diagnostics, []);
  assert.equal(s.events.length, 1);
  assert.equal(s.duration, 2);
  assert.equal(s.events[0].dur, 2);
  assert.equal(s.events[0].freq.start, 220);
  assert.equal(Number(s.events[0].freq.end!.toFixed(2)), 329.63);
  assert.equal(s.events[0].freq.step, true);
  assert.deepEqual(
    s.events[0].freq.points!.map((p) => [Number(p.time.toFixed(3)), Number(p.value.toFixed(1))]),
    [[0, 220], [0.5, 246.9], [1, 277.2], [1.5, 329.6]]
  );
});

test('quoted portamento glides into each note without moving the rhythm', () => {
  const s = compile('s[n5 "1 3 5 8"_5]:n1');
  assert.deepEqual(s.diagnostics, []);
  assert.equal(s.duration, 2);
  assert.equal(s.events[0].dur, 2);
  const points = s.events[0].freq.points!.map((p) => [Number(p.time.toFixed(3)), Number(p.value.toFixed(1))]);
  assert.deepEqual(points, [[0, 220], [0.222, 220], [0.5, 246.9], [0.722, 246.9], [1, 277.2], [1.222, 277.2], [1.5, 329.6]]);
  assert.equal(s.events[0].freq.step, undefined);
});

test('the bare and maximum quote marks are the two ends of the glide', () => {
  const bare = compile('s[n5 "1 3 5 8"_]:n1');
  assert.deepEqual(bare.diagnostics, []);
  assert.ok(Math.abs(bare.events[0].freq.points![1].time - (0.5 - 0.5 / 16)) < 1e-9);
  const full = compile('s[n5 "1 3 5 8"_9]:n1');
  assert.deepEqual(full.diagnostics, []);
  assert.deepEqual(
    full.events[0].freq.points!.map((p) => Number(p.time.toFixed(3))),
    [0, 0.5, 1, 1.5]
  );
  assert.equal(full.events[0].freq.points!.every((p) => p.step === undefined), true);
});

test('quoted groups leave their neighbours and the sample URLs intact', () => {
  const s = compile('s[n5 1 "3 5" 8]:n1');
  assert.deepEqual(s.diagnostics, []);
  assert.equal(s.events.length, 3);
  assert.equal(s.duration, 6);
  assert.deepEqual(s.events.map((e) => e.t), [0, 2, 4]);
  assert.equal(s.events[1].dur, 2);
  const sample = compile('s["https://example.com/x.wav"]:1');
  assert.deepEqual(sample.diagnostics, []);
  assert.equal(sample.events[0].sample?.url, 'https://example.com/x.wav');
});

test('a bad quoted portamento grade is a precise error', () => {
  for (const source of ['s[n5 "1 3"_0]:n1', 's[n5 "1 3"_10]:n1']) {
    const s = compile(source);
    assert.ok(s.diagnostics.length > 0, source);
  }
});
