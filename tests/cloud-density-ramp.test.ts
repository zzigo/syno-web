import test from 'node:test';import assert from 'node:assert/strict';import {compile} from '../src/core/parser';
test('M? density accepts a > ramp',()=>{
  const score=compile("30M?38>10(a200'.4p?)'20v0>6>0d.3>3f1>9r1>9");
  assert.deepEqual(score.diagnostics,[]);
  const cloud=score.events[0]?.cloud;
  assert.ok(cloud);assert.deepEqual(cloud!.density,{start:38,end:10,duration:20});assert.equal(cloud!.async,true);
});
