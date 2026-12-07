import test from 'node:test';import assert from 'node:assert/strict';import {compile} from '../src/core/parser';

test('a named form inherits its base and overrides only the written slots',()=>{
 const score=compile("base=s110f2r3d0.12'0.8\nbright=base[f6]\nbright");
 assert.deepEqual(score.diagnostics,[]);
 assert.equal(score.events.length,1);
 assert.equal(score.events[0].filter!.start,6);
 assert.equal(score.events[0].reverb,3);
 assert.ok(Math.abs(score.events[0].delay!.start-0.12)<1e-9);
 const both=compile("base=s110f2r3'0.8\nchild=base[f6 r1]\nchild");
 assert.deepEqual(both.diagnostics,[]);assert.equal(both.events[0].filter!.start,6);assert.equal(both.events[0].reverb,1);
});

test('an empty override list is an alias, and groups keep every event',()=>{
 const alias=compile("base=s110f2r3'0.8\nchild=base[]\nchild");assert.deepEqual(alias.diagnostics,[]);assert.equal(alias.events[0].filter!.start,2);assert.equal(alias.events[0].reverb,3);
 const group=compile("base=(s110f2'0.5 s220r4'0.5)\nchild=base[f7]\nchild");assert.deepEqual(group.diagnostics,[]);assert.equal(group.events.length,2);assert.ok(group.events.every(e=>e.filter!.start===7));assert.equal(group.events[1].reverb,4);
});

test('form overrides accept ramps and reject lists or a missing base',()=>{
 const ramp=compile("base=s110f2'0.8\nchild=base[f2>8]\nchild");assert.deepEqual(ramp.diagnostics,[]);assert.ok(ramp.events[0].filter);
 assert.equal(ramp.events[0].filter!.start,2);assert.equal(ramp.events[0].filter!.end,8);
 assert.ok(compile("base=s110f2'0.8\nchild=base[f[2 4]]\nchild").diagnostics.length>0);
 assert.ok(compile("child=missing[f6]\nchild").diagnostics.some(d=>/Unknown variable 'missing'/.test(d.message)));
});
