import test from 'node:test';
import assert from 'node:assert/strict';
import {compile} from '../src/core/parser';

test('tuning root o accepts note names and explicit frequencies', () => {
  const c3 = compile('uMIN oC3\ns[n 1]');
  assert.equal(c3.diagnostics.length, 0);
  assert.ok(Math.abs(c3.events[0].freq.start - 130.8128) < 0.01);

  const c4 = compile('uMIN oC4\ns[n 1]');
  assert.equal(c4.diagnostics.length, 0);
  assert.ok(Math.abs(c4.events[0].freq.start - 261.6256) < 0.01);

  const a220 = compile('uMIN oA220\ns[n 1]');
  assert.equal(a220.diagnostics.length, 0);
  assert.ok(Math.abs(a220.events[0].freq.start - 220) < 0.001);

  const eb3 = compile('uMIN oEb3\ns[n 1]');
  assert.equal(eb3.diagnostics.length, 0);
  assert.ok(Math.abs(eb3.events[0].freq.start - 155.5635) < 0.01);

  const fsharp2 = compile('uMIN oF#2\ns[n 1]');
  assert.equal(fsharp2.diagnostics.length, 0);
  assert.ok(Math.abs(fsharp2.events[0].freq.start - 92.4986) < 0.01);

  const a4 = compile('uMIN oA4\ns[n 1]');
  assert.equal(a4.diagnostics.length, 0);
  assert.equal(a4.events[0].freq.start, 440);
});

test('reverb r parses separate wet mix and roomsize in seconds', () => {
  const noteComma = compile('s440r1,10\x270.5');
  assert.equal(noteComma.diagnostics.length, 0);
  assert.equal(noteComma.events[0].reverb, 1);
  assert.equal(noteComma.events[0].roomSize, 10);

  const noteBracket = compile('s440r[1 12]\x270.5');
  assert.equal(noteBracket.diagnostics.length, 0);
  assert.equal(noteBracket.events[0].reverb, 1);
  assert.equal(noteBracket.events[0].roomSize, 12);

  const busComma = compile('{s440\x270.5}r2,15');
  assert.equal(busComma.diagnostics.length, 0);
  assert.equal(busComma.outputBuses[0].effects[0].value, 2);
  assert.equal(busComma.outputBuses[0].effects[0].roomSize, 15);
  assert.ok(busComma.outputBuses[0].tail >= 15);

  const groupComma = compile('(s440\x270.5)r3,8');
  assert.equal(groupComma.diagnostics.length, 0);
  assert.equal(groupComma.outputBuses[0].effects[0].value, 3);
  assert.equal(groupComma.outputBuses[0].effects[0].roomSize, 8);
  assert.ok(groupComma.outputBuses[0].tail >= 8);

  const invalidSmall = compile('s440r1,0.01');
  assert.ok(invalidSmall.diagnostics.some(d => d.message.includes('0.05–60')));

  const invalidLarge = compile('s440r1,65');
  assert.ok(invalidLarge.diagnostics.some(d => d.message.includes('0.05–60')));
});

test('Strudel pattern translates cleanly to syNo with C minor and roomsize', () => {
  const score = compile("uMIN oC3\n(t[n ?[1:12]]e0500\x270.5r1,10)4");
  assert.equal(score.diagnostics.length, 0);
  assert.equal(score.events.length, 4);
  assert.ok(score.events.every(e => e.wave === 't' && e.reverb === 1 && e.roomSize === 10));
});
