import test from 'node:test';
import assert from 'node:assert/strict';
import {compile} from '../src/core/parser';

const ok=(source:string)=>{
  const score=compile(source);
  assert.deepEqual(score.diagnostics,[],source);
  return score;
};
const durations=(source:string)=>ok(source).events.map(event=>+event.dur.toFixed(6));

test('* multiplies a duration and + sums additive groups of the same figure',()=>{
  assert.equal(ok("!b60 s220'n4*4").duration,4);
  assert.equal(ok("!b60 s220'n4*3").duration,3);
  assert.equal(ok("!b60 s220'n8*3+3+2").duration,4);
  assert.equal(ok("!b60 s220'2*3").duration,6);
  assert.deepEqual(durations("!b60 s[220 330 440]'n4*3"),[1,1,1]);
  assert.deepEqual(durations("!b60 ban[n4 c4'n4*2 d4]"),[2,2]);
  assert.deepEqual(durations("!b60 s[220 330]:[n 4*4 8]"),[4,0.5]);
  assert.ok(compile("!b60 s220'n8*0").diagnostics.length);
  assert.ok(compile("!b60 s220'n8*3+").diagnostics.length);
});

test('top-level bar groups in one instrument header use their own meters and sum',()=>{
  const two=ok("!b60 ban[pc [1 2]'n4 [3 4]'n4]");
  assert.equal(two.duration,2);
  assert.deepEqual(two.events.map(event=>+event.dur.toFixed(6)),[0.5,0.5,0.5,0.5]);
  const mixed=ok("!b60 ban[pc [1 2]'n4*2 [3 4]'n4*3]");
  assert.equal(mixed.duration,5);
  assert.deepEqual(mixed.events.map(event=>+event.dur.toFixed(6)),[1,1,1.5,1.5]);
  const additive=ok("!b60 ban[pc [1 2]'n8*3+3+2 [3 4]'n8*3+2+2]");
  assert.equal(additive.duration,7.5);
  assert.deepEqual(additive.events.map(event=>+event.dur.toFixed(6)),[2,2,1.75,1.75]);
  const nested=ok("!b60 ban[pc [1 [2 3] 4]'n4]");
  assert.equal(nested.duration,1);
  assert.deepEqual(nested.events.map(event=>+event.dur.toFixed(6)),[0.333333,0.166667,0.166667,0.333333]);
});

test('bar gates require one complete layer, while an outer gate can still scale them',()=>{
  assert.ok(compile("!b60 ban[pc [1 2]'n4 [3 4]]").diagnostics.length);
  assert.ok(compile("!b60 ban[pc [1 2]'n4 [3 4]'n4, [5 6]'n4]").diagnostics.length);
  const outer=ok("!b60 ban[pc [1 2]'n4*4 [3 4]'n4*4]'n1");
  assert.equal(outer.duration,4);
  assert.deepEqual(outer.events.map(event=>+event.dur.toFixed(6)),[1,1,1,1]);
});

test('pc lists let groups touch adjacent compact values; token )N repeats still work',()=>{
  const compact=ok("!b60 ban[pc 12[34]5]'n1");
  assert.equal(compact.duration,4);
  assert.equal(compact.events.length,5);
  assert.deepEqual(compact.events.map(event=>+event.dur.toFixed(6)),[1,1,0.5,0.5,1]);
  const token=ok("!b60 ban[pc 12)2]'n1");
  assert.equal(token.events.length,4);
  const paren=ok("!b60 ban[pc (1 2)3]'n1");
  assert.equal(paren.events.length,3);
  assert.equal(ok("!b60 (s220 s330)2").events.length,4);
});

test('a top-level group can carry its own per-cell durations',()=>{
  const group=ok("!b60 ban[pc [1 2]:[n 4*2 8]]");
  assert.equal(group.duration,2.5);
  assert.deepEqual(group.events.map(event=>+event.dur.toFixed(6)),[2,0.5]);
  const single=ok("!b60 ban[pc [1 2]:n4]");
  assert.equal(single.duration,2);
  assert.deepEqual(single.events.map(event=>+event.dur.toFixed(6)),[1,1]);
  const melody=ok("!b60 ban[pc [t e ++0 t e ~ +e.stacc]:[n 8 8 16 16 8/3 8 8]'n4*4]");
  assert.equal(melody.duration,4);
  assert.deepEqual(melody.events.map(event=>+event.dur.toFixed(6)),[0.5,0.5,0.25,0.25,1.5,0.5]);
  assert.ok(compile("!b60 ban[pc [1 2]:[n 4*2 8]'n4*3]").diagnostics.length);
  assert.ok(compile("!b60 ban[pc [1 [2 3]]:[n 8 8 8]]").diagnostics.length);
});

test('a group minimal unit (:n8) is the grid and nested [ … ] groupings subdivide it',()=>{
  const source="!b60 ban[pc [t.sus e [++0 t] e [~ +e.stacc]]:n8]";
  const score=ok(source);
  assert.equal(score.duration,2.5);
  assert.equal(score.events.length,6);
  assert.deepEqual(score.events.map(event=>+event.dur.toFixed(6)),[0.5,0.5,0.25,0.25,0.5,0.25]);
  const simple=ok("!b60 ban[pc [1 2 [3 4] 5]:n8]");
  assert.equal(simple.duration,2);
  assert.equal(simple.events.length,5);
  assert.deepEqual(simple.events.map(event=>+event.dur.toFixed(6)),[0.5,0.5,0.25,0.25,0.5]);
  const multi=ok("!b60 ban[pc [1 2 3]:n8 [4 5 6]:n8]");
  assert.equal(multi.duration,3);
  assert.deepEqual(multi.events.map(event=>+event.dur.toFixed(6)),[0.5,0.5,0.5,0.5,0.5,0.5]);
  assert.ok(compile("!b60 ban[pc [1 2]:n8'n4*3]").diagnostics.length);
});


test('written note figures override one grid cell and following notes return to the unit',()=>{
  const source="!b60 ban[pc [1 2'n4 3 4'n2 5 6'n1 7]:n8]";
  const score=ok(source);
  assert.equal(score.duration,9);
  assert.deepEqual(durations(source),[0.5,1,0.5,2,0.5,4,0.5]);
  assert.deepEqual(score.events.map(event=>event.t),[0,0.5,1.5,2,4,4.5,8.5]);
  assert.deepEqual(durations("!b120 ban[pc [1.stacc'n4 2 [3 4] 5'n2]:n8]"),[0.5,0.25,0.125,0.125,1]);
  assert.deepEqual(durations("!b60 ban[n4 [c4 d4'n4 e4]:n8]"),[0.5,1,0.5]);
});

test('grid exceptions compose with rests, subdivisions, repeats and following bars',()=>{
  const rest=ok("!b60 ban[pc [1 ~'n4 2]:n8]");
  assert.equal(rest.duration,2);
  assert.deepEqual(rest.events.map(event=>[event.t,event.dur]),[[0,0.5],[1.5,0.5]]);
  assert.deepEqual(durations("!b60 ban[pc [1 [2'n4 3] 4]:n8]"),[0.5,1,0.25,0.5]);
  assert.deepEqual(durations("!b60 ban[n4 [(c4'n4 d4)2 e4]:n8]"),[1,0.5,1,0.5,0.5]);
  assert.deepEqual(durations("!b60 ban[pc [1'n4. 2]:n8 [3 4]:n8]"),[1.5,0.5,0.5,0.5]);
  assert.ok(compile("ban[pc [1 2'n0 3]:n8]").diagnostics.length);
  assert.ok(compile("ban[pc [1 2'b0 3]:n8]").diagnostics.length);
  assert.ok(compile("ban[pc [1 2'n4 3]]").diagnostics.length);
});
