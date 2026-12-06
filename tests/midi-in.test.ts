import test from 'node:test';
import assert from 'node:assert/strict';
import {compile} from '../src/core/parser';

test('m1…m16 declare live MIDI channels at score level',()=>{
 const one=compile("m1\ns220'1");
 assert.deepEqual(one.diagnostics,[]);
 assert.deepEqual(one.midiChannels,[1]);
 const two=compile("m1 m2\ns220'1");
 assert.deepEqual(two.midiChannels,[1,2]);
 assert.equal(two.events.length,1);
});

test('invalid MIDI channels are rejected',()=>{
 assert.ok(compile("m0\ns220'1").diagnostics.length);
 assert.ok(compile("m17\ns220'1").diagnostics.length);
});

test('m1n inside a list stays a MIDI note literal, not a live channel',()=>{
 const s=compile("s[m1n]");
 assert.deepEqual(s.diagnostics,[]);
 assert.equal(s.midiChannels,undefined);
});
