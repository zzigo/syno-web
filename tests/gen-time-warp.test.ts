import test from 'node:test';
import assert from 'node:assert/strict';
import {compile} from '../src/core/parser';

test('a numeric time warp reads a GEN table in four LINEN regions',()=>{
  const r=compile("curve=[0:0 1:1 2:0]\ns220v2[curve;1,1]'4");
  assert.deepEqual(r.diagnostics,[]);
  const points=r.events[0].volume.points!;
  // pointer 0,.25,.5,.75,1 at t=0,1,2,3,4; curve values at those positions: 0,.5,1,.5,0
  assert.deepEqual(points.map(p=>[+p.time.toFixed(3),+p.value.toFixed(3)]),[[0,0],[1,1],[2,2],[3,1],[4,0]]);
});

test('attack and decay are seconds of the event gate, and the middle is twice their half',()=>{
  const r=compile("curve=[0:0 1:1]\ns220v2[curve;2,1]'8");
  assert.deepEqual(r.diagnostics,[]);
  const points=r.events[0].volume.points!;
  // middle = 8-2-1 = 5; pointer knots at 2, 4.5, 7, 8
  assert.deepEqual(points.map(p=>+p.time.toFixed(3)),[0,2,4.5,7,8]);
});

test('a named pointer function supplies arbitrary y = F(W(t))',()=>{
  const r=compile("ptr=[0:0 2:.75 4:1]\ncurve=[0:0 1:1 2:0]\ns220v2[curve;ptr]'4");
  assert.deepEqual(r.diagnostics,[]);
  const points=r.events[0].volume.points!;
  assert.deepEqual(points.map(p=>[+p.time.toFixed(3),+p.value.toFixed(3)]),[[0,0],[1.333,2],[2,1],[4,0]]);
});

test('a GEN value range becomes an affine mapping, so an index recovers base + span',()=>{
  const r=compile("ia=[0:0 1:1]\ns440:s100i.256>1.023[ia;1,1]'4");
  assert.deepEqual(r.diagnostics,[]);
  const index=r.events[0].index;
  assert.equal(index.start,.256);
  assert.equal(index.end,1.023);
  assert.ok(index.points!.some(p=>Math.abs(p.time-4)<1e-9&&Math.abs(p.value-1.023)<1e-9));
});

test('a scalar GEN application is unchanged (magnitude × shape)',()=>{
  const r=compile("amp=[0:0 1:1 2:0]\ns220v4[amp]'2");
  const points=r.events[0].volume.points!;
  assert.deepEqual(points.map(p=>[+p.time.toFixed(2),p.value]),[[0,0],[1,4],[2,0]]);
});

test('time-warp errors are precise',()=>{
  assert.match(compile("curve=[0:0 1:1 2:0]\ns220v2[curve;3,3]'4").diagnostics[0].message,/exceeds the 4.000 s gate/);
  assert.match(compile("curve=[0:0 1:1 2:0]\ns220v2[curve;nope]'4").diagnostics[0].message,/Unknown time-warp pointer/);
  assert.match(compile("ptr=[0:0 1:2]\ncurve=[0:0 1:1]\ns220v2[curve;ptr]'4").diagnostics[0].message,/read position/);
  assert.match(compile("curve=[0:0 1:1]\ns220v2[curve;1]'4").diagnostics[0].message,/time warp is/);
});

test('zero-length regions are legal',()=>{
  const r=compile("curve=[0:0 1:1]\ns220v2[curve;0,0]'2");
  assert.deepEqual(r.diagnostics,[]);
  assert.equal(r.events[0].volume.points!.length,3);
});
