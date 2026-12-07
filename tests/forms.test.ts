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

test('a form can transpose the whole phrase and its FM graph',()=>{
 const fifth=compile("base=s[110 220]'1f2\nfifth=base[t7]\nfifth");
 assert.deepEqual(fifth.diagnostics,[]);
 assert.ok(Math.abs(fifth.events[0].freq.start-110*Math.pow(2,7/12))<0.01);
 assert.ok(Math.abs(fifth.events[1].freq.start-220*Math.pow(2,7/12))<0.01);
 const high=compile("base=s110'1\nhigh=base[t12]\nhigh");assert.equal(high.events[0].freq.start,220);
 const low=compile("base=s110'1\nlow=base[t-12]\nlow");assert.equal(low.events[0].freq.start,55);
 const fm=compile("base=s110:s220i4\nup=base[t12]\nup");assert.equal(fm.events[0].freq.start,220);assert.equal(fm.events[0].modulation!.start,440);
 assert.ok(compile("base=s110'1\nbad=base[t49]\nbad").diagnostics.some(d=>/transposition is -48 to 48/.test(d.message)));
});

test('a form inherits the base parameters and is played as an instrument',()=>{
 const score=compile("base=s*'*f2r3\nbright=base[f7]\nbright220,0.5");
 assert.deepEqual(score.diagnostics,[]);
 assert.equal(score.events[0].freq.start,220);assert.equal(score.events[0].dur,0.5);assert.equal(score.events[0].filter!.start,7);
 const defaults=compile("base=s*(440)v*(3)f2\nbright=base[f7]\nbright");
 assert.deepEqual(defaults.diagnostics,[]);assert.equal(defaults.events[0].freq.start,440);assert.equal(defaults.events[0].volume.start,3);
 const one=compile("base=s*(440)v*(3)f2\nbright=base[f7]\nbright110");
 assert.equal(one.events[0].freq.start,110);assert.equal(one.events[0].volume.start,3);
 const nested=compile("base=s*'*f2r3\nbright=base[f7]\ndeeper=bright[f1]\ndeeper220,0.5");
 assert.deepEqual(nested.diagnostics,[]);assert.equal(nested.events[0].filter!.start,1);assert.equal(nested.events[0].dur,0.5);
 const fifth=compile("base=s*'*f2r3\nbright=base[f7]\nfifth=bright[t7]\nfifth220,0.5");
 assert.ok(Math.abs(fifth.events[0].freq.start-220*Math.pow(2,7/12))<0.01);
 assert.ok(compile("base=s*'*f2r3\nbright=base[f7]\nbright").diagnostics.some(d=>/expects 2 arguments/.test(d.message)));
});
