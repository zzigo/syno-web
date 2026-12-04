import test from 'node:test';
import assert from 'node:assert/strict';
import { compile } from '../src/core/parser';

// A per-cell `'arp` expands only the cell it is written on; the other cells and
// the phrase total stay as written. The conditional form `?N['arp…']` is a
// seeded per-cell decision.

test('only the marked cell arpeggiates and the phrase total is unchanged', () => {
  const plain = compile('s[220 330 440 660]:1');
  assert.deepEqual(plain.diagnostics, []);
  assert.equal(plain.events.length, 4);
  assert.equal(plain.duration, 4);

  const arped = compile("s[220 330 440 660'arp5]:1");
  assert.deepEqual(arped.diagnostics, []);
  assert.equal(arped.duration, 4);
  assert.equal(arped.events.length, 6, 'three arp steps replace the fourth cell');
  assert.deepEqual(
    arped.events.slice(0, 3).map((e) => [Number(e.t.toFixed(6)), e.freq.start]),
    [[0, 220], [1, 330], [2, 440]]
  );
  const tail = arped.events.slice(3);
  assert.deepEqual(tail.map((e) => Number(e.t.toFixed(6))), [3, 3.333333, 3.666667]);
  assert.ok(tail.every((e) => Math.abs(e.dur - 1 / 3) < 1e-9));
  assert.deepEqual(
    tail.map((e) => Number(e.freq.start.toFixed(2))),
    [660, 880.99, 1175.99]
  );
});

test('the local arp also works on a degree cell', () => {
  const s = compile("s[n 1 2 3 4'arp5]:1");
  assert.deepEqual(s.diagnostics, []);
  assert.equal(s.duration, 4);
  assert.equal(s.events.length, 6);
  assert.deepEqual(
    s.events.slice(0, 3).map((e) => Number(e.freq.start.toFixed(3))),
    [110, 116.541, 123.471]
  );
  assert.ok(Math.abs(s.events[3].freq.start - 130.813) < 0.01);
  assert.ok(Math.abs(s.events[4].freq.start - 174.614) < 0.01);
  assert.ok(Math.abs(s.events[5].freq.start - 233.082) < 0.01);
});

test('a written interval list and an explicit unit/count expand one cell', () => {
  const list = compile("s[220 330'arp[0 7 14]]:1");
  assert.deepEqual(list.diagnostics, []);
  assert.deepEqual(
    list.events.map((e) => Number(e.freq.start.toFixed(2))),
    [220, 330, 494.44, 740.82]
  );
  const down = compile("s[220 660'arp-12'/1)2]:1");
  assert.deepEqual(down.diagnostics, []);
  assert.deepEqual(
    down.events.map((e) => Number(e.freq.start.toFixed(2))),
    [220, 660, 330]
  );
  assert.equal(down.duration, 2);
});

test('the conditional form is seeded per cycle and only changes the marked cell', () => {
  const source = "s[n 1 2 3 4?1['arp5']]:1";
  const shapes = new Map<number, number>();
  for (let cycle = 0; cycle < 60; cycle++) {
    const s = compile(source, 3181, cycle);
    assert.deepEqual(s.diagnostics, [], `cycle ${cycle}`);
    assert.equal(s.duration, 4, `cycle ${cycle}`);
    shapes.set(cycle, s.events.length);
    assert.equal(compile(source, 3181, cycle).events.length, s.events.length, 'deterministic');
  }
  assert.ok([...shapes.values()].includes(4), 'some cycles keep the plain cell');
  assert.ok([...shapes.values()].includes(6), 'some cycles fire the arp');
  const fired = [...shapes].filter(([, n]) => n === 6).map(([c]) => c);
  assert.ok(fired.length < 30, 'the default 10% is not applied to every cycle');
});

test('the single-note arp keeps working', () => {
  const s = compile("s220'1'arp7'/2)3");
  assert.deepEqual(s.diagnostics, []);
  assert.equal(s.events.length, 3);
  assert.deepEqual(s.events.map((e) => e.t), [0, 0.5, 1]);
  assert.deepEqual(
    s.events.map((e) => Number(e.freq.start.toFixed(2))),
    [220, 329.63, 493.88]
  );
});
