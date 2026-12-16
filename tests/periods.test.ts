import test from 'node:test';
import assert from 'node:assert/strict';
import {compile} from '../src/core/parser';
const error=(src:string)=>compile(src).diagnostics[0]?.message??'';
test("'o measures a gate in periods of the sound's own frequency",()=>{
 const twenty=compile("s220'o20").events[0];assert.equal(twenty.durationPeriods,20);assert.ok(Math.abs(twenty.dur-20/220)<1e-12);
 const two=compile("t880'o2").events[0];assert.ok(Math.abs(two.dur-2/880)<1e-12);
 const cloud=compile("(s?[200:2000]'o20)8");assert.deepEqual(cloud.diagnostics,[]);assert.equal(cloud.events.length,8);assert.ok(cloud.events.every(e=>e.durationPeriods===20));
});
test("'o explains where it applies",()=>{
 assert.match(error("s[220 330]'o4"),/repeat a single sound/);
 assert.match(error("n2'o4"),/pitched sound/);
 // The current grammar admits fractional periods down to .001; invalid
 // period counts must be distinguished from the resulting minimum gate.
 assert.match(error("s110'o0.0001"),/0\.001–100000/);
 assert.match(error("s110'o0.1"),/0\.001 and 86400 seconds/);
});
