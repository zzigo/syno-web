import test from 'node:test';import assert from 'node:assert/strict';import {compile} from '../src/core/parser';
const hz=(src:string)=>compile(src).events.map(e=>+e.freq.start.toFixed(2));
const near=(a:number,b:number,eps=.01)=>assert.ok(Math.abs(a-b)<eps,`${a} ≠ ${b}`);

test('a pitch-class clef may name its root',()=>{
 assert.deepEqual(hz("s[pc 0 2 4]"),[261.63,293.66,329.63]);
 assert.deepEqual(hz("s[pcD 0 2 4]"),[293.66,329.63,369.99]);
 assert.deepEqual(hz("s[pcD3 0 2 4]"),[146.83,164.81,185]);
 assert.deepEqual(hz("s[pcF# 0 2]"),[369.99,415.3]);
 assert.deepEqual(hz("s[pcBb 0 2]"),[466.16,523.25]);
 assert.deepEqual(hz("s[pcD 024]"),[293.66,329.63,369.99]);
});

test('the root transposes the list, so 0 is the root and 5 is a fourth above it',()=>{
 near(hz("s[pcD 0]")[0],293.66);
 near(hz("s[pcD 5]")[0],392);            // G4, five semitones above D4
 near(hz("s[pcD 10]")[0],523.25);        // C5, ten semitones above D4
 assert.deepEqual(compile("s[pcD ?[0 4 7]]").diagnostics,[]);
});

test('rows and their forms keep the root',()=>{
 const score=compile("aa=[pc 0 2 4]\ns[pcD aa< aa aa!<]");
 assert.deepEqual(score.diagnostics,[]);
 const pitches=score.events.map(e=>+e.freq.start.toFixed(2));
 assert.deepEqual(pitches,[369.99,329.63,293.66,293.66,329.63,369.99,466.16,523.25,293.66]);
 const plain=compile("aa=[pc 0 2 4]\ns[pc aa< aa aa!<]");
 assert.deepEqual(plain.events.map(e=>+e.freq.start.toFixed(2)),[329.63,293.66,261.63,261.63,293.66,329.63,415.3,466.16,261.63]);
});

test('nested lists and registers inherit the root clef',()=>{
 assert.deepEqual(hz("s[pcD [0 2] 4]"),[293.66,329.63,369.99]);
 const high=compile("s[pcD5 0 2]").events.map(e=>+e.freq.start.toFixed(2));
 assert.deepEqual(high,[587.33,659.26]);
 assert.ok(compile("s[pcH 0 2]").diagnostics.length>0);
});
