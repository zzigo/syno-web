import test from 'node:test';
import assert from 'node:assert/strict';
import { compile } from '../src/core/parser';

// Acceptance tests for the marks on a sequence group:
//   (a b c)_    one frequency sweep from the first to the last cell
//   ((a b c))   the cells connected without re-attacking
// The default stays articulated: every cell is its own note.

test('a portamento group collapses its cells into one sweep and keeps the phrase span', () => {
  const marked = compile("s[220 (330 440 660)_ 880]:1");
  assert.deepEqual(marked.diagnostics, []);
  assert.equal(marked.events.length, 3, 'the three grouped cells become one event');
  const [first, sweep, last] = marked.events;
  assert.equal(first.freq.start, 220);
  assert.equal(sweep.freq.start, 330);
  assert.equal(sweep.freq.end, 660);
  assert.equal(sweep.freq.duration, 1, 'the sweep spans the whole group slot');
  assert.equal(sweep.dur, 1);
  assert.equal(last.freq.start, 880);
  assert.equal(marked.duration, 3, 'the total phrase duration is unchanged');
  // Only the marked group changed: same first cell, same last cell, same span.
  const plain = compile("s[220 (330 440 660) 880]:1");
  assert.equal(plain.events.length, 5);
  assert.equal(plain.duration, 3);
  assert.equal(plain.events[0].freq.start, 220);
  assert.equal(plain.events.at(-1)!.freq.start, 880);
});

test('a portamento mark on the whole list is the old one-gesture line', () => {
  const s = compile("s[(220 330 440 660)_]'2");
  assert.deepEqual(s.diagnostics, []);
  assert.equal(s.events.length, 1);
  const [line] = s.events;
  assert.equal(line.freq.start, 220);
  assert.equal(line.freq.end, 660);
  assert.equal(line.freq.duration, 2);
  assert.equal(line.dur, 2);
});

test('a legato group keeps every cell pitch but attacks only once', () => {
  const s = compile("s[220 ((330 440 660)) 880]:1");
  assert.deepEqual(s.diagnostics, []);
  assert.equal(s.events.length, 3, 'the three connected cells are one sounding event');
  const [first, legato, last] = s.events;
  assert.equal(first.freq.start, 220);
  assert.equal(last.freq.start, 880);
  assert.equal(legato.freq.start, 330);
  assert.equal(legato.freq.end, 660);
  assert.equal(legato.dur, 1, 'one gate over the whole group');
  assert.equal(legato.freq.duration, 1);
  assert.equal(legato.freq.step, true, 'pitch steps between cells, no glissando');
  assert.deepEqual(legato.freq.points!.map((p) => p.value), [330, 440, 660]);
  assert.deepEqual(
    legato.freq.points!.map((p) => Number(p.time.toFixed(6))),
    [0, 0.333333, 0.666667]
  );
  assert.equal(s.duration, 3);
});

test('the marked and unmarked groups share one total duration', () => {
  for (const source of [
    "s[220 (330 440 660)_ 880]:0.5",
    "s[220 (330 440 660) 880]:0.5",
    "s[220 ((330 440 660)) 880]:0.5",
  ]) {
    const s = compile(source);
    assert.deepEqual(s.diagnostics, [], source);
    assert.equal(s.duration, 1.5, source);
  }
});

test('a connected group rejects what it cannot connect', () => {
  for (const source of [
    "s[(c dm)_]'1",
    "s[((bd sd))]'1",
    "s[(220 330)_?1['arp5']]'1",
  ]) {
    const s = compile(source);
    assert.equal(s.diagnostics.length, 1, source);
  }
});

test('the chord arpeggio is untouched by the group marks', () => {
  const s = compile("s[cm gm]'arp5s");
  assert.deepEqual(s.diagnostics, []);
  assert.equal(s.events.length, 32);
  assert.equal(s.duration, 8);
  assert.ok(s.events.every((event) => !!event.chord));
});

// --- durations: ' is the phrase total, : is per cell ------------------------

test("an apostrophe gives the whole phrase one duration", () => {
  const total = compile("!b60 s[220 330 440 550]'2");
  assert.deepEqual(total.diagnostics, []);
  assert.equal(total.duration, 2);
  assert.deepEqual(total.events.map((e) => Number(e.dur.toFixed(6))), [0.5, 0.5, 0.5, 0.5]);
  assert.deepEqual(total.events.map((e) => Number(e.t.toFixed(6))), [0, 0.5, 1, 1.5]);
  const figure = compile("!b60 s[220 330]'n4");
  assert.equal(figure.duration, 1);
  assert.deepEqual(figure.events.map((e) => Number(e.dur.toFixed(6))), [0.5, 0.5]);
});

test("a colon gives every cell its own duration", () => {
  const same = compile("!b60 s[220 330]:n4");
  assert.deepEqual(same.diagnostics, []);
  assert.equal(same.duration, 2);
  assert.deepEqual(same.events.map((e) => Number(e.dur.toFixed(6))), [1, 1]);
  const list = compile("s[220 330]:[0.2 0.3]");
  assert.deepEqual(list.diagnostics, []);
  assert.equal(list.duration, 0.5);
  assert.deepEqual(list.events.map((e) => Number(e.dur.toFixed(6))), [0.2, 0.3]);
});

test("total and per-cell durations reject each other precisely", () => {
  for (const source of ["s[220 330]'1:0.5", "s[220 330]:0.5'1", "s[220 330]'1:[0.2 0.3]"]) {
    const s = compile(source);
    assert.equal(s.diagnostics.length, 1, source);
    assert.match(s.diagnostics[0].message, /total duration|per-cell/i, source);
  }
});

test("the colon still opens FM and convolution on a sound", () => {
  const fm = compile("s[220 330]:s100");
  assert.deepEqual(fm.diagnostics, []);
  assert.equal(fm.events.length, 2);
  assert.equal(fm.events[0].modulation?.start, 100);
  const noList = compile("s220:0.5");
  assert.equal(noList.diagnostics.length, 1);
});

test("a chord list keeps ' per chord", () => {
  const s = compile("!b60 s[c c]'n1");
  assert.deepEqual(s.diagnostics, []);
  assert.equal(s.duration, 4);
});
