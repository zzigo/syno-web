import test from 'node:test';import assert from 'node:assert/strict';import {compile} from '../src/core/parser';

test('X is a spectral processor with five ordered amounts',()=>{
 const bare=compile("s220'2X").events[0];assert.equal(bare.spectral?.freeze,1);assert.equal(bare.spectral?.blur,0);assert.equal(bare.spectral?.stack,0);assert.equal(bare.spectral?.morph,0);assert.equal(bare.spectral?.scatter,0);
 const full=compile("s220'2X9,4,2,1,3").events[0].spectral!;
 assert.ok(Math.abs(full.freeze-1)<1e-9);assert.ok(Math.abs(full.blur-4/9)<1e-9);assert.ok(Math.abs(full.stack-2/9)<1e-9);assert.ok(Math.abs(full.morph-1/9)<1e-9);assert.ok(Math.abs(full.scatter-3/9)<1e-9);
 const zero=compile("s220'2X0").events[0].spectral!;assert.equal(zero.freeze,0);
});

test('X validates its amounts and leaves the eX window alone',()=>{
 assert.ok(compile("s220'2X10").diagnostics.some(d=>/Spectral freeze is 0–9/.test(d.message)));
 assert.ok(compile("s220'2X9,11").diagnostics.some(d=>/Spectral blur is 0–9/.test(d.message)));
 const window=compile("s220'2eX").events[0];assert.equal(window.envelope,'X');assert.equal(window.spectral,undefined);
});
