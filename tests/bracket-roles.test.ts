import test from 'node:test';
import assert from 'node:assert/strict';
import { compile } from '../src/core/parser';

// |a b| chooses one alternative per transport cycle. Brackets group and
// subdivide one slot; ( … )N repeats siblings, and [( … )N] keeps those
// repeated siblings inside one subdivided slot.

test('an alternation chooses one alternative per transport cycle', () => {
  const freqs = [0, 1, 2, 3].map((cycle) => compile('s[|110 220 330|]:1', 3181, cycle).events.map((e) => e.freq.start));
  assert.deepEqual(freqs, [[110], [220], [330], [110]]);
  for (const cycle of [0, 1, 2, 3]) {
    const score = compile('s[|110 220 330|]:1', 3181, cycle);
    assert.equal(score.duration, 1);
    assert.equal(score.events.length, 1);
  }
});

test('an alternation inside a list leaves its neighbours untouched', () => {
  const c0 = compile('s[110 |220 330| 440]:1', 3181, 0);
  const c1 = compile('s[110 |220 330| 440]:1', 3181, 1);
  assert.deepEqual(c0.events.map((e) => e.freq.start), [110, 220, 440]);
  assert.deepEqual(c1.events.map((e) => e.freq.start), [110, 330, 440]);
  assert.equal(c0.duration, 3);
  assert.equal(c1.duration, 3);
});

test('an alternative can be a subdivided group', () => {
  const c0 = compile('s[|(110 220) (330 440)|]:1', 3181, 0);
  const c1 = compile('s[|(110 220) (330 440)|]:1', 3181, 1);
  assert.deepEqual(c0.events.map((e) => e.freq.start), [110, 220]);
  assert.deepEqual(c1.events.map((e) => e.freq.start), [330, 440]);
  assert.equal(c0.duration, 1);
  assert.equal(c1.duration, 1);
});

test('[( … )N] repeats inside one slot while ( … )N repeats siblings', () => {
  const drums = compile('s[bd sd [(hh)4]]:1');
  assert.deepEqual(drums.diagnostics, []);
  assert.equal(drums.duration, 3);
  assert.deepEqual(
    drums.events.map((e) => Number(e.t.toFixed(3))),
    [0, 1, 2, 2.25, 2.5, 2.75]
  );
  const notes = compile('s[110 [(220 330)2] 440]:1');
  assert.equal(notes.duration, 3);
  assert.deepEqual(
    notes.events.map((e) => [Number(e.t.toFixed(3)), e.freq.start]),
    [[0, 110], [1, 220], [1.25, 330], [1.5, 220], [1.75, 330], [2, 440]]
  );
  const siblings = compile('s[bd (hh)4]:1');
  assert.equal(siblings.duration, 5);
  assert.equal(siblings.events.length, 5);
  assert.match(compile('s[bd sd [hh]4]:1').diagnostics[0]?.message ?? '', /no longer take a repetition count/);
});

test('alternation and repetition are deterministic and can be combined', () => {
  const source = 's[|110 220| [(330 440)2]]:1';
  const a = compile(source, 3181, 0);
  const b = compile(source, 3181, 0);
  assert.deepEqual(a.events, b.events);
  assert.deepEqual(a.events.map((e) => e.freq.start), [110, 330, 440, 330, 440]);
  assert.deepEqual(compile(source, 3181, 1).events.map((e) => e.freq.start), [220, 330, 440, 330, 440]);
});
