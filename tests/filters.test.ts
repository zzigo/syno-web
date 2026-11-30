import test from 'node:test';
import assert from 'node:assert/strict';
import {compile} from '../src/core/parser';

test('f is low-pass; fh high-pass; fb band-pass',()=>{
  assert.equal(compile("s440f5'1").events[0].filterType,'lowpass');
  assert.equal(compile("s440fh5'1").events[0].filterType,'highpass');
  assert.equal(compile("s440fb5'1").events[0].filterType,'bandpass');
});

test('a filter value below 20 is perceptual 0..9, 20 and above is literal Hz',()=>{
  const seq=compile("s440f[100 200 300]'1").events[0].filter!;
  assert.deepEqual(seq.points!.map(p=>p.value),[100,200,300]);  // discrete Hz steps
  assert.equal(compile("s440f9'1").events[0].filter!.start,9);   // still 0..9 scalar
});

test('band-pass takes an optional ,Q',()=>{
  const e=compile("s440fb1200,4'1").events[0];
  assert.equal(e.filterType,'bandpass');
  assert.equal(e.filterQ,4);
  assert.equal(e.filter!.start,1200);
});

test('f[a e i o u] is a vowel/formant filter, not a cutoff',()=>{
  const e=compile("s440f[a e i o u]'2").events[0];
  assert.deepEqual(e.vowels,['a','e','i','o','u']);
  assert.equal(e.filter,undefined);
});

test('a single vowel is a fixed formant; vowels work on any source',()=>{
  assert.deepEqual(compile("s440f[a]'1").events[0].vowels,['a']);
  assert.deepEqual(compile("n2f[a o u]'2").events[0].vowels,['a','o','u']);
  assert.deepEqual(compile("a440f[e i]'1").events[0].vowels,['e','i']);
});

test('fh and fb do not take vowels, and the vowel set is validated',()=>{
  assert.match(compile("s440fh[a e]'1").diagnostics[0].message,/vowel|Chord|frequency/);
  assert.match(compile("s440f[a e i o u y]'1").diagnostics[0].message,/[Cc]hord|vowel/);
});

test('out-of-range cutoff is rejected, old 0..9 scores keep working',()=>{
  assert.match(compile("s440f30000'1").diagnostics[0].message,/0–9|Hz/);
  assert.deepEqual(compile("s440f6'1").diagnostics,[]);
});
