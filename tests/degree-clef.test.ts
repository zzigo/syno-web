import test from 'node:test';
import assert from 'node:assert/strict';
import { compile } from '../src/core/parser';

// The scale-degree clef is `n<octave>` at the start of a list. It is context,
// not a note: [n3 1 2 3 4] sounds four degrees in octave 3. Without a digit the
// clef keeps the default register (octave 4); without any `n`, 1–12 are still
// scale degrees and 20+ are Hz.

test('a leading n3 is a clef and does not sound', () => {
  const s = compile('s[n3 1 2 3 4]:1');
  assert.deepEqual(s.diagnostics, []);
  assert.equal(s.events.length, 4);
  assert.equal(s.duration, 4);
  assert.deepEqual(
    s.events.map((e) => Number(e.freq.start.toFixed(2))),
    [55, 58.27, 61.74, 65.41]
  );
});

test('n1 is a clef with octave 1 (three octaves below the default register)', () => {
  const s = compile('o880 s[n1 3 5 3]:1');
  assert.deepEqual(s.diagnostics, []);
  assert.equal(s.events.length, 3, 'the clef itself is not a fourth note');
  assert.deepEqual(
    s.events.map((e) => Number(e.freq.start.toFixed(2))),
    [123.47, 138.59, 123.47]
  );
});

test('a bare n keeps the default register; no clef is also degrees', () => {
  const bare = compile('s[n 1 3 5 8]:1');
  assert.deepEqual(bare.diagnostics, []);
  assert.deepEqual(
    bare.events.map((e) => Number(e.freq.start.toFixed(2))),
    [110, 123.47, 138.59, 164.81]
  );
  const none = compile('s[1 3 5 8]:1');
  assert.deepEqual(none.diagnostics, []);
  assert.deepEqual(
    none.events.map((e) => Number(e.freq.start.toFixed(2))),
    [110, 123.47, 138.59, 164.81]
  );
});

test('the note clef keeps its scientific octave and needs n for letters', () => {
  const american = compile('s[n c e f]:1');
  assert.deepEqual(american.diagnostics, []);
  assert.deepEqual(
    american.events.map((e) => Number(e.freq.start.toFixed(2))),
    [261.63, 329.63, 349.23]
  );
  const octave = compile('s[n4 c d]:1');
  assert.deepEqual(octave.diagnostics, []);
  assert.deepEqual(
    octave.events.map((e) => Number(e.freq.start.toFixed(2))),
    [261.63, 293.66]
  );
});

test('multi-digit positions stay notes and register signs add to the clef', () => {
  const high = compile('s[n16 15 14]:1');
  assert.deepEqual(high.diagnostics, []);
  assert.equal(high.events.length, 3);
  assert.deepEqual(
    high.events.map((e) => Number(e.freq.start.toFixed(2))),
    [261.63, 246.94, 233.08]
  );
  const shifted = compile('s[n3 +1 1]:1');
  assert.deepEqual(shifted.diagnostics, []);
  assert.equal(shifted.events.length, 2);
  assert.deepEqual(
    shifted.events.map((e) => Number(e.freq.start.toFixed(2))),
    [110, 55]
  );
});

test('the clef is not counted as a cell when the list starts with a rest', () => {
  const s = compile('s[n3 ~ 1 2]:1');
  assert.deepEqual(s.diagnostics, []);
  assert.equal(s.events.length, 2);
  assert.deepEqual(s.events.map((e) => e.t), [1, 2]);
});

test('the note clef octave is scientific: n4 a is A4 = 440 Hz', () => {
  const a4 = compile('s[n4 a]:1');
  assert.deepEqual(a4.diagnostics, []);
  assert.equal(a4.events.length, 1);
  assert.equal(a4.events[0].freq.start, 440);
  const bare = compile('s[n a]:1');
  assert.equal(bare.events[0].freq.start, 440, 'a bare n means n4');
  const c4 = compile('s[n4 c]:1');
  assert.ok(Math.abs(c4.events[0].freq.start - 261.6255653) < 1e-6);
  assert.equal(compile('s[n3 a]:1').events[0].freq.start, 220);
  assert.equal(compile('s[n5 a]:1').events[0].freq.start, 880);
});

test('the degree clef register depends on the root; note names do not', () => {
  const c4 = compile('oC4 s[n4 1 3 5 8]:1');
  assert.deepEqual(c4.diagnostics, []);
  assert.ok(Math.abs(c4.events[0].freq.start - 261.6255653) < 1e-6);
  assert.ok(Math.abs(c4.events[2].freq.start - 329.6275569) < 1e-6);
  const a2 = compile('o110 s[n4 1]:1');
  assert.equal(a2.events[0].freq.start, 110);
  const c3 = compile('oC4 s[n3 1]:1');
  assert.ok(Math.abs(c3.events[0].freq.start - 130.8127827) < 1e-6);
  // The note clef is absolute: n4 a is A4 under any root.
  assert.ok(Math.abs(compile('o110 s[n4 a]:1').events[0].freq.start - 440) < 1e-9);
  assert.ok(Math.abs(compile('oC4 s[n4 a]:1').events[0].freq.start - 440) < 1e-9);
});
