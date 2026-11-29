import test from 'node:test';
import assert from 'node:assert/strict';
import {compile, eventData} from '../src/core/parser';
import {syntaxSpans} from '../src/editor/syntax';

test('soli symbol § solos marked voices and mutes unmarked voices', () => {
  const full = compile("s220'1\nt330'1\nq440'1");
  assert.equal(full.events.length, 3);
  assert.deepEqual(full.events.map(e => e.freq.start), [220, 330, 440]);

  // Solo one voice
  const soloSine = compile("§ s220'1\nt330'1\nq440'1");
  assert.equal(soloSine.events.length, 1);
  assert.equal(soloSine.events[0].freq.start, 220);

  // Solo multiple voices (soli)
  const soliTwo = compile("§ s220'1\nt330'1\n§ q440'1");
  assert.equal(soliTwo.events.length, 2);
  assert.deepEqual(soliTwo.events.map(e => e.freq.start), [220, 440]);

  // No space after § works too
  const noSpace = compile("§s220'1\nt330'1");
  assert.equal(noSpace.events.length, 1);
  assert.equal(noSpace.events[0].freq.start, 220);
});

test('soli preserves overall score duration so loop timing does not collapse', () => {
  const full = compile("s220'1\nt330'4");
  assert.equal(full.duration, 4);

  // Soloing the 1-second voice retains the 4-second loop duration
  const soloShort = compile("§ s220'1\nt330'4");
  assert.equal(soloShort.events.length, 1);
  assert.equal(soloShort.duration, 4);
});

test('soli applies across groups, audio buses, definitions and named calls', () => {
  // Soli on a group
  const group = compile("§ (s220'1 s330'1)\nq440'1");
  assert.equal(group.events.length, 2);
  assert.deepEqual(group.events.map(e => e.freq.start), [220, 330]);

  // Soli on an audio bus
  const bus = compile("§ {s220'1}v0.5r3\nt440'1");
  assert.equal(bus.events.length, 1);
  assert.equal(bus.events[0].freq.start, 220);

  // Soli on a definition
  const defSoli = compile("§ lead = (s220'1 s330'1)\nbass = (q110'2)\nlead\nbass");
  assert.equal(defSoli.events.length, 2);
  assert.deepEqual(defSoli.events.map(e => e.freq.start), [220, 330]);

  // Soli on a call site
  const callSoli = compile("lead = (s220'1 s330'1)\nbass = (q110'2)\n§ lead\nbass");
  assert.equal(callSoli.events.length, 2);
  assert.deepEqual(callSoli.events.map(e => e.freq.start), [220, 330]);
});

test('soli status does not pollute eventData musical hash', () => {
  const a = compile("s220'1");
  const b = compile("§ s220'1");
  assert.deepEqual(eventData(a), eventData(b));
});

test('syntax spans classify § as syno-soli', () => {
  const spans = syntaxSpans("§ s220'1");
  assert.ok(spans.some(s => s.cls === 'syno-soli'));
  const soliSpan = spans.find(s => s.cls === 'syno-soli')!;
  assert.equal(soliSpan.from, 0);
  assert.equal(soliSpan.to, 1);
});
