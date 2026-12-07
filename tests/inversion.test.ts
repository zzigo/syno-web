import test from 'node:test';import assert from 'node:assert/strict';import {compile} from '../src/core/parser';

test('! inverts the polarity of a whole voice, sample, cloud or structure',()=>{
 assert.equal(compile("s220!").events[0].invert,true);
 assert.equal(compile("s220").events[0].invert,undefined);
 assert.equal(compile("s[sd]!").events[0].invert,true);
 assert.equal(compile("M40(s110)!").events[0].invert,true);
 const group=compile("(s110 s220)!");assert.deepEqual(group.diagnostics,[]);assert.ok(group.events.every(e=>e.invert===true));
 const nested=compile("((s110) s220)!");assert.deepEqual(nested.diagnostics,[]);assert.equal(nested.events.length,2);assert.ok(nested.events.every(e=>e.invert===true));
});

test('! toggles: two inversions are the written polarity again',()=>{
 assert.equal(compile("s220!!").events[0].invert,false);
 assert.equal(compile("(s110 s220)!!").events[0].invert,false);
 const named=compile("xx=(s110 s220)\nxx!");assert.deepEqual(named.diagnostics,[]);assert.ok(named.events.every(e=>e.invert===true));
 const twice=compile("xx=(s110 s220)\nxx!!");assert.deepEqual(twice.diagnostics,[]);assert.ok(twice.events.every(e=>e.invert!==true));
});

test('the old inversions keep their own meaning',()=>{
 const row=compile("aa=[pc 0 2 4]\ns[pc aa!]"),plain=compile("aa=[pc 0 2 4]\ns[pc aa]");assert.deepEqual(row.diagnostics,[]);assert.notDeepEqual(row.events.map(e=>e.freq.start),plain.events.map(e=>e.freq.start));assert.equal(row.events[0].invert,undefined);
 const genome=compile("W!(s220'1)2");assert.deepEqual(genome.diagnostics,[]);assert.equal(genome.events[0].invert,undefined);
 const polarity=compile("W(s220'1)2!");assert.deepEqual(polarity.diagnostics,[]);assert.equal(polarity.events[0].invert,true);
});

test('a group inverts the calls inside it too',()=>{
 const score=compile("xx=(s110 s220)\n(xx)!");assert.deepEqual(score.diagnostics,[]);assert.ok(score.events.every(e=>e.invert===true));
 const twice=compile("xx=(s110 s220)\n(xx)!!");assert.deepEqual(twice.diagnostics,[]);assert.ok(twice.events.every(e=>e.invert!==true));
});
