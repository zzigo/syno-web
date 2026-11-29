import test from 'node:test';
import assert from 'node:assert/strict';
import {compile} from '../src/core/parser';

test('a named GEN function scales to magnitude and fits the event gate',()=>{
  const r=compile("amp=[0:0 5:1 70:.35 350:.22 511:0]\ns220v4[amp]'2");
  assert.deepEqual(r.diagnostics,[]);
  const pts=r.events[0].volume.points!;
  assert.equal(pts.length,5);
  assert.deepEqual(pts.map(p=>+p.value.toFixed(3)),[0,4,1.4,0.88,0]);        // F2 values × magnitude 4
  assert.equal(+pts[0].time.toFixed(3),0);
  assert.equal(+pts.at(-1)!.time.toFixed(3),2);                              // normalized 511 → the 2s gate
  assert.ok(pts[1].time>0&&pts[1].time<pts[2].time);                         // monotone, arbitrary coordinates kept
});

test('one function applies to several parameters and events independently',()=>{
  const r=compile("env=[0:0 1:1 4:0]\ns220v5[env]'1\nt330f9[env]'2");
  assert.deepEqual(r.diagnostics,[]);
  assert.equal(+r.events[0].volume.points!.at(-1)!.time.toFixed(2),1);        // fit to 1s
  assert.equal(+r.events[1].filter!.points!.at(-1)!.time.toFixed(2),2);       // same function, fit to 2s
  assert.equal(r.events[1].filter!.points![1].value,9);                       // magnitude 9
});

test('function errors are reported clearly',()=>{
  assert.match(compile("s220v4[nope]'1").diagnostics[0].message,/Unknown function/);
  assert.match(compile("amp=[0:0 1:1 2:0]\namp").diagnostics[0].message,/is a function/);
  assert.match(compile("bad=[5:1 0:0 3:0]\ns220v4[bad]'1").diagnostics[0].message,/non-decreasing/);
  assert.match(compile("one=[0:1]\ns220v4[one]'1").diagnostics[0].message,/at least two/);
});

test('plain collections and plain multipoint controls still work',()=>{
  assert.deepEqual(compile("col=[220 275 330]\ns[c col]'1").diagnostics,[]);     // chord collection unaffected
  assert.deepEqual(compile("s220v0>4>0'1").diagnostics,[]);                   // inline multipoint unaffected
});
