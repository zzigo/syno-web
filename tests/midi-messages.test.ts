import test from 'node:test';
import assert from 'node:assert/strict';
import {midiMessageInfo,midiNoteName} from '../src/core/midi-messages';

test('note on, note off and velocity zero', () => {
  assert.equal(midiMessageInfo([0x90,60,100]).kind,'noteon');
  assert.match(midiMessageInfo([0x90,60,100]).text,/note C4 · vel 100 · ch 1/);
  assert.equal(midiMessageInfo([0x90,60,0]).kind,'noteoff');
  assert.equal(midiMessageInfo([0x81,60,0]).kind,'noteoff');
  assert.equal(midiNoteName(69),'A4');
});

test('CC, pitch bend, program, aftertouch and sysex', () => {
  assert.match(midiMessageInfo([0xb2,74,64]).text,/CC 74 = 64 · ch 3/);
  assert.match(midiMessageInfo([0xe0,0,64]).text,/pitch bend \+0 · ch 1/);
  assert.match(midiMessageInfo([0xc0,5]).text,/program 5 · ch 1/);
  assert.match(midiMessageInfo([0xa1,60,20]).text,/aftertouch C4 20 · ch 2/);
  assert.equal(midiMessageInfo([0xf0,1,2,3]).kind,'sysex');
  assert.match(midiMessageInfo([0xf0,1,2,3]).text,/sysex · 3 bytes/);
});
