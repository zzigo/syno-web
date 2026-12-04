import test from 'node:test';
import assert from 'node:assert/strict';
import {compile,eventData} from '../src/core/parser';
import {rampValueAt} from '../src/core/curves';

test('a modifier can move inside its own cell in articulated mode',()=>{
 const s=compile("!sa a[m 33 40f9>1]:0.5v4e0");assert.deepEqual(s.diagnostics,[]);
 const [first,second]=s.events;
 assert.equal(first.filter,undefined);
 assert.deepEqual({...second.filter},{start:9,end:1,duration:.5});
 const pan=compile("!sa a[m 33 40p-1>1]:0.5v4e0").events[1].pan;
 assert.equal(pan.start,-1);assert.equal(pan.end,1);assert.equal(pan.duration,.5);
});

test('< reverses a cell sweep and ^ makes it exponential',()=>{
 const reversed=compile("!sa a[m 33 40f1<9]:0.5v4e0").events[1].filter!;
 assert.equal(reversed.start,9);assert.equal(reversed.end,1);
 const exponential=compile("!sa a[m 33 40v3^7]:0.5v4e0").events[1].volume;
 assert.equal(exponential.start,3);assert.equal(exponential.end,7);assert.equal(exponential.exponential,true);
 assert.ok(Math.abs(rampValueAt(exponential,.25)-3*(7/3)**.5)<1e-9,'half way is geometric, not arithmetic');
});

test('a continuous sequence honours per-cell effects as stepped ramps',()=>{
 const s=compile("!sc\na[m 33f3 40f9 45f2]v5e0");
 assert.deepEqual(s.diagnostics,[]);assert.equal(s.events.length,1);
 const filter=s.events[0].filter!;
 assert.deepEqual(filter.points!.map(p=>p.value),[3,9,2]);
 assert.equal(filter.points!.every(p=>p.step===undefined),true);
 assert.equal(filter.step,true);
 const pan=compile("!sc\na[m 33p-1 40p1 45p0]v5e0").events[0].pan;
 assert.deepEqual(pan.points!.map(p=>p.value),[-1,1,0]);
});

test('a swept cell interpolates inside its step and steps everywhere else',()=>{
 const s=compile("!sc\na[m 33 40f9>1 45]v5e0");
 const filter=s.events[0].filter!;
 // base 20000 for the cells that do not write a filter, 9 jumps at the swept
 // cell, then the cell itself glides 9 -> 1 before the next step jumps back.
 assert.deepEqual(filter.points!.map(p=>[+p.time.toFixed(3),p.value,p.step??null]),[
  [0,20000,true],[.5,9,true],[1,1,false],[1,20000,true],
 ]);
 assert.equal(rampValueAt(filter,.75),5,'mid-cell is halfway between 9 and 1');
 assert.equal(rampValueAt(filter,.25),20000,'the first step stays open');
});

test('a per-cell volume is a stepped ramp, not a silent collapse',()=>{
 const s=compile("!sc\na[m 33v2 40v6 45v4]v5e0");
 assert.deepEqual(s.events[0].volume.points!.map(p=>p.value),[2,6,4]);
 assert.equal(s.events[0].volume.start,2);
});

test('per-cell delay or reverb keeps a continuous sequence articulated',()=>{
 const delay=compile("!sc\na[m 33d0.1 40d0.4]v5e0");
 assert.deepEqual(delay.diagnostics,[]);
 assert.equal(delay.events.length,2,'one voice cannot retrigger an echo, so the cells stay separate');
 assert.equal(delay.events[1].delay?.start,0.4);
 const reverb=compile("!sc\na[m 33r1 40r6]v5e0");
 assert.equal(reverb.events.length,2);
 assert.equal(reverb.events[1].reverb,6);
 // The same value on every cell still merges into one continuous voice.
 assert.equal(compile("!sc\na[m 33d0.1 40d0.1]v5e0").events.length,1);
 // An explicit articulated mode keeps working as before.
 assert.deepEqual(compile("!sa a[m 33d0.1 40d0.4]v5e0").diagnostics,[]);
});

test('sound-level sweeps keep their own duration when cells also carry effects',()=>{
 const s=compile("!sc\na[m 33f9 40f2]p-1>1'4v5e0").events[0];
 assert.equal(s.pan.duration,4);assert.equal(s.pan.end,1);
 assert.deepEqual(s.filter!.points!.map(p=>p.value),[9,2]);
});

test('per-cell sweeps stay deterministic and compile to the same data twice',()=>{
 const source="!sa a[m 33 40f9>1 45 40p-1<1]:0.3v4e0\na[m 33 40f9>1 45]v3e0";
 assert.deepEqual(compile(source,3181).diagnostics,[]);
 assert.deepEqual(eventData(compile(source,3181)),eventData(compile(source,3181)));
});
