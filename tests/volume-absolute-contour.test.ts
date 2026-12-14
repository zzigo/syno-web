import test from 'node:test';import assert from 'node:assert/strict';import {compile} from '../src/core/parser';
test('volume accepts absolute @ keypoints',()=>{
 const score=compile("s100'10v1@0>6@5>9@10");
 assert.deepEqual(score.diagnostics,[]);
 assert.deepEqual(score.events[0].volume,{start:1,end:9,duration:10,points:[{time:0,value:1},{time:5,value:6},{time:10,value:9}]});
});
test('exponential volume uses the gate',()=>{
 const score=compile("s100'10v1^9");
 assert.deepEqual(score.diagnostics,[]);
 assert.equal(score.events[0].volume.duration,10);assert.equal(score.events[0].volume.exponential,true);
});
