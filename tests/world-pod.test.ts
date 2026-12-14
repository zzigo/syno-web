import {test} from 'node:test';
import assert from 'node:assert/strict';
import {compile} from '../src/core/parser';
import {needsWorldPod} from '../src/core/world-pod';

test('a valid patch opens WORLD for x[] scene material, native visual fields and timed Hydra',()=>{
  assert.equal(needsWorldPod(compile("s220'1")),false);
  assert.equal(needsWorldPod(compile('x[]')),true);
  assert.equal(needsWorldPod(compile('x[room0[6,3,6] cube[room0[1.5,1.5,2],.6]]')),true);
  assert.equal(needsWorldPod(compile('x[room0 dome[room0[0,1,0]]]')),true);
  assert.equal(needsWorldPod(compile("v[s12v2'10]")),true);
  assert.equal(needsWorldPod(compile("h[osc(12).out()]'4")),true);
  assert.equal(needsWorldPod(undefined),false);
});
