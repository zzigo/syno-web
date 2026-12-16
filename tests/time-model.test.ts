import test from 'node:test';
import assert from 'node:assert/strict';
import { compile } from '../src/core/parser';

// Normative time model: an explicit gate commands, a free gate uses the
// operator's default grid. See docs/13-time-model.md.

test("' is the phrase total and : is per cell", () => {
  const phrase = compile("!b60\ns[220 330]'n1");
  assert.deepEqual(phrase.diagnostics, []);
  assert.equal(phrase.duration, 4);
  assert.deepEqual(phrase.events.map((e) => e.dur), [2, 2]);
  const cells = compile("!b60\ns[220 330]:n4");
  assert.deepEqual(cells.diagnostics, []);
  assert.equal(cells.duration, 2);
  assert.deepEqual(cells.events.map((e) => e.dur), [1, 1]);
  assert.ok(compile("!b60\ns[220 330]'n1:n4").diagnostics.length > 0);
});

test('an explicit gate divides the chord arp evenly', () => {
  const five = compile("!b60\ns[cm]'arp5l'n4");
  assert.deepEqual(five.diagnostics, []);
  assert.equal(five.events.length, 5);
  assert.ok(five.events.every((e) => Math.abs(e.dur - 0.2) < 1e-9));
  const three = compile("!b60\ns[cm]'arp3l'n4");
  assert.equal(three.events.length, 3);
  assert.ok(three.events.every((e) => Math.abs(e.dur - 1 / 3) < 1e-9));
  const seven = compile("!b60\ns[cm]'arp7l'n4");
  assert.equal(seven.events.length, 7);
  assert.ok(seven.events.every((e) => Math.abs(e.dur - 1 / 7) < 1e-9));
});

test('a written order contributes one attack per number inside the gate', () => {
  const order = compile("!b60\ns[cm]'arp3s021012'n1");
  assert.deepEqual(order.diagnostics, []);
  assert.equal(order.events.length, 6);
  assert.equal(order.duration, 4);
  assert.ok(order.events.every((e) => Math.abs(e.dur - 4 / 6) < 1e-9));
  assert.deepEqual(order.events.slice(0, 6).map((e) => Number(e.freq.start.toFixed(1))), [130.8, 196, 155.6, 130.8, 155.6, 196]);
});

test('without a gate the sixteenth grid and the span rule stay', () => {
  const grid = compile("!b60\ns[cm]'arp5l");
  assert.deepEqual(grid.diagnostics, []);
  assert.equal(grid.events.length, 16);
  assert.ok(grid.events.every((e) => Math.abs(e.dur - 0.25) < 1e-9));
  const written = compile("!b60\ns[cm]'arp3s021012");
  assert.equal(written.events.length, 16);
  assert.ok(written.events.every((e) => Math.abs(e.dur - 0.25) < 1e-9));
});

test("(':n4' and \"'n4\" set the same chord gate", () => {
  const quote = compile("!b60\ns[cm]'arp5l'n4");
  const colon = compile("!b60\ns[cm]'arp5l:n4");
  assert.equal(quote.events.length, 5);
  assert.equal(colon.events.length, 5);
  assert.deepEqual(quote.events.map((e) => [e.t, e.dur, e.freq.start]), colon.events.map((e) => [e.t, e.dur, e.freq.start]));
});

test('other chord ornaments already fill their explicit gate', () => {
  const up = compile("!b60\ns[cm]'up'n4");
  assert.equal(up.events.length, 5);
  assert.ok(up.events.every((e) => Math.abs(e.dur - 0.2) < 1e-9));
  const alberti = compile("!b60\ns[cm]'alberti'n8");
  assert.equal(alberti.events.length, 8);
  assert.ok(alberti.events.every((e) => Math.abs(e.dur - 0.125) < 1e-9));
});

test('group gates descend with child precedence', () => {
  const both = compile("!b120\n(s220 a330)'n1");
  assert.deepEqual(both.events.map((e) => e.dur), [2, 2]);
  const child = compile("!b120\n(s220'1 a330)'n1");
  assert.deepEqual(child.events.map((e) => e.dur), [1, 2]);
  const nested = compile("!b120\n((s220 a330) s440)'n1");
  assert.deepEqual(nested.events.map((e) => e.dur), [2, 2, 2]);
});

test('the local and note arps keep their own division and count grammar', () => {
  const local = compile("s[n 1 2 3 4'arp5]:n1");
  const last = local.events.slice(-3);
  assert.equal(last.length, 3);
  assert.ok(last.every((e) => Math.abs(e.dur - 2 / 3) < 1e-9));
  const note = compile("s220'1'arp7'/2)3");
  assert.equal(note.events.length, 3);
  assert.ok(note.events.every((e) => Math.abs(e.dur - 0.5) < 1e-9));
});

test('tempo changes the seconds, not the counted tuplet', () => {
  const slow = compile("!b60\ns[cm]'arp5l'n4");
  const fast = compile("!b120\ns[cm]'arp5l'n4");
  assert.equal(slow.events.length, 5);
  assert.equal(fast.events.length, 5);
  assert.ok(Math.abs(slow.events[0].dur - 0.2) < 1e-9);
  assert.ok(Math.abs(fast.events[0].dur - 0.1) < 1e-9);
});
