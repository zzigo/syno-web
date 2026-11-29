import test from 'node:test';
import assert from 'node:assert/strict';
import {compile} from '../src/core/parser';

test('a single FM modulator is unchanged (backward compatible)',()=>{
  const r=compile("s440:s100i6'1");
  assert.deepEqual(r.diagnostics,[]);
  const e=r.events[0];
  assert.equal(e.modulation!.start,100);
  assert.equal(e.index.start,6);
  assert.equal(e.subModulators,undefined);
});

test('nested colons build a modulator cascade, carrier ← mod ← sub',()=>{
  const r=compile("s440:s100i6:s50i3'1");
  assert.deepEqual(r.diagnostics,[]);
  const e=r.events[0];
  assert.equal(e.freq.start,440);                 // carrier
  assert.equal(e.modulation!.start,100);          // first modulator
  assert.equal(e.index.start,6);                  // its index
  assert.equal(e.subModulators!.length,1);
  assert.equal(e.subModulators![0].freq.start,50);
  assert.equal(e.subModulators![0].index.start,3);
});

test('three modulators deep, each with its own index',()=>{
  const e=compile("s440:s100i6:s50i3:s25i2'1").events[0];
  assert.deepEqual(e.subModulators!.map(s=>[s.freq.start,s.index.start]),[[50,3],[25,2]]);
});

test('a sub-modulator without i defaults to index 1',()=>{
  const e=compile("s440:s100:s50'1").events[0];
  assert.equal(e.subModulators![0].index.start,1);
});

test('i before the first colon still sets the first modulator index',()=>{
  const e=compile("s440i6:s100'1").events[0];
  assert.equal(e.index.start,6);
  assert.equal(e.subModulators,undefined);
});

test('a sampled carrier rejects a second colon (vocoder is one carrier)',()=>{
  const r=compile("@y=yaxu/clean-breaks\ns[@y amen]:s82.5:s40'1");
  assert.match(r.diagnostics[0].message,/cascade FM is for tonal sounds/);
});

test('the cascade is capped at four operators',()=>{
  const r=compile("s440:s100:s50:s25:s12'1");
  assert.match(r.diagnostics[0].message,/at most four operators/);
});
