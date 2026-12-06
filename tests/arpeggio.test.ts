import {test} from 'node:test';
import assert from 'node:assert/strict';
import {compile} from '../src/core/parser';
import {readArpeggio,arpeggioBase,arpeggioAt,arpeggioAttacks,arpeggioExplicitCount} from '../src/core/arpeggio';

const pitches=(source:string)=>compile(source).events.map(event=>Number(event.freq.start.toFixed(2)));

test('arpeggio defaults read as the reference orders', () => {
  assert.deepEqual(arpeggioBase(readArpeggio('arp').spec), [0, 1, 2, 3]);
  assert.deepEqual(arpeggioBase(readArpeggio('arpd').spec), [4, 3, 2, 1, 0]);
  assert.deepEqual(arpeggioBase(readArpeggio('arp5s').spec), [0, 1, 2, 3, 4, 5]);
  assert.deepEqual(arpeggioBase(readArpeggio('arp5l').spec), [0, 1, 2, 3, 4, 5, 4, 3, 2, 1]);
  assert.deepEqual(arpeggioBase(readArpeggio('arp5s014235').spec), [0, 1, 4, 2, 3, 5]);
});

test('arpeggio random forms keep the obbligato prefix', () => {
  const all = readArpeggio('arp5s?').spec;
  assert.equal(all.random, true);
  assert.equal(all.obbligato, undefined);
  const fixed = readArpeggio('arp5s15?').spec;
  assert.equal(fixed.random, true);
  assert.equal(fixed.obbligato, 15);
});

test('arpeggio rejects malformed operators', () => {
  assert.throws(() => readArpeggio('arp16'), /0–15/);
  assert.throws(() => readArpeggio('arp5z'), /Arpeggio/);
  assert.throws(() => readArpeggio('arp5s99'), /0–5/);
});

test('a chord list arpeggiates sixteen attacks per 4/4 bar at 60 BPM', () => {
  const events = compile("!b60\ns[cm]'arp5s").events;
  assert.equal(events.length, 16);
  assert.equal(events[0].dur, 0.25);
  assert.deepEqual(events.slice(0, 7).map(event => Number(event.freq.start.toFixed(1))), [130.8, 155.6, 196, 261.6, 392, 261.6, 130.8]);
});

test('down, looped and written orders follow the operator', () => {
  const down = compile("!b60\ns[cm]'arpd").events.slice(0, 5).map(event => Number(event.freq.start.toFixed(1)));
  assert.deepEqual(down, [392, 261.6, 196, 155.6, 130.8]);
  const written = compile("!b60\ns[cm]'arp5s014235").events.slice(0, 6).map(event => Number(event.freq.start.toFixed(1)));
  assert.deepEqual(written, [130.8, 155.6, 392, 196, 261.6, 261.6]);
});

test('random arpeggios are seeded and repeat deterministically', () => {
  const once = pitches("!b60\ns[cm gm]'arp5s?");
  assert.deepEqual(pitches("!b60\ns[cm gm]'arp5s?"), once);
  assert.notDeepEqual(once, pitches("!b60\ns[cm gm]'arp5s"));
  const obbligato = compile("!b60\ns[cm]'arp5s15?").events;
  const straight = compile("!b60\ns[cm]'arp5s").events;
  for (let i = 0; i < 15; i++) assert.equal(obbligato[i].freq.start, straight[i].freq.start);
});

test('arpeggio attacks follow the tempo and the written gate', () => {
  assert.equal(arpeggioAttacks(4, 60), 16);
  assert.equal(arpeggioAttacks(2, 120), 16);
  assert.equal(compile("!b120\ns[cm]'arp5s").events.length, 16);
  assert.equal(compile("!b60\ns[cm]'arp5s'8").events.length, 5); // an explicit gate makes 5 the attack count
});

test('an explicit gate makes the written number the attack count', () => {
  const five = compile("!b60\ns[cm]'arp5l'n4").events;
  assert.equal(five.length, 5);
  assert.equal(five[0].dur, 0.2);
  const three = compile("!b60\ns[cm]'arp3l'n4").events;
  assert.equal(three.length, 3);
  assert.ok(Math.abs(three[0].dur - 1 / 3) < 1e-9);
  const order = compile("!b60\ns[cm]'arp3s021012'n1").events;
  assert.equal(order.length, 6, 'the written order contributes one attack per number');
  assert.ok(Math.abs(order[0].dur - 4 / 6) < 1e-9);
  const grid = compile("!b60\ns[cm]'arp5l").events;
  assert.equal(grid.length, 16, 'without a gate the sixteenth grid still rules');
  assert.equal(grid[0].dur, 0.25);
  assert.equal(arpeggioExplicitCount(readArpeggio('arp5l').spec), 5);
  assert.equal(arpeggioExplicitCount(readArpeggio('arp3s021012').spec), 6);
  assert.equal(arpeggioExplicitCount(readArpeggio('arp').spec), 4);
  assert.equal(arpeggioExplicitCount(readArpeggio('arpd').spec), 5);
  assert.equal(arpeggioExplicitCount(readArpeggio('arpl').spec), 6);
});

test('the header preview finds the operator under the caret', () => {
  const source = "!b60\ns[cm gm]'arp5l";
  const at = source.indexOf("'arp5l") + 3;
  const found = arpeggioAt(source, at);
  assert.ok(found);
  assert.equal(found.spec.span, 5);
  assert.equal(found.spec.mode, 'l');
  assert.equal(arpeggioAt(source, 0), undefined);
});

test("'bass holds one bass tone per chord in the bass register", () => {
  const bass = compile("!b60\n{s[cm7 gm9 fm13]'arp5? a[cm7 gm9 fm13]'bass}").events.filter(event => event.wave === 'a');
  assert.deepEqual(bass.map(event => [event.t, event.dur, Number(event.freq.start.toFixed(2))]), [[0, 4, 65.41], [4, 4, 98], [8, 4, 87.31]]);
});

test("'bass follows the slash bass and the written gate", () => {
  const bass = compile("!b60\n{s[cm7/bb gm9]'arp5s'8 a[cm7/bb gm9]'bass'8}").events.filter(event => event.wave === 'a');
  assert.deepEqual(bass.map(event => [event.t, event.dur, Number(event.freq.start.toFixed(2))]), [[0, 8, 116.54], [8, 8, 98]]);
});

test('the bracket operator form accepts the arpeggio', () => {
  assert.equal(compile("!b60\ns[cm]'[arp5s]").events.length, 16);
});
