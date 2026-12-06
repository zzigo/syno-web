import test from 'node:test';
import assert from 'node:assert/strict';
import {paulStretchChannels,wsolaStretch} from '../src/audio/time-stretch';

test('WSOLA and Paulstretch return the requested length with finite samples',()=>{
 const sr=8000, input=new Float32Array(sr);
 for(let i=0;i<input.length;i++)input[i]=Math.sin(2*Math.PI*220*i/sr);
 const ws=wsolaStretch(input,sr,sr*2);
 assert.equal(ws.length,sr*2);
 assert.ok(ws.every(Number.isFinite));
 const paul=paulStretchChannels([input],sr,sr*2,1234);
 assert.equal(paul[0].length,sr*2);
 assert.ok(paul[0].every(Number.isFinite));
});

test('Paulstretch is deterministic for one seed and differs for another',()=>{
 const sr=4000, input=new Float32Array(sr);
 for(let i=0;i<input.length;i++)input[i]=Math.sin(2*Math.PI*110*i/sr);
 const a=paulStretchChannels([input],sr,sr*2,7)[0];
 const b=paulStretchChannels([input],sr,sr*2,7)[0];
 const c=paulStretchChannels([input],sr,sr*2,8)[0];
 assert.deepEqual(Array.from(a.subarray(0,64)),Array.from(b.subarray(0,64)));
 assert.notDeepEqual(Array.from(a.subarray(0,64)),Array.from(c.subarray(0,64)));
});

test('Paulstretch phase amount, spread and freeze change the texture deterministically',()=>{
 const sr=4000, input=new Float32Array(sr);
 for(let i=0;i<input.length;i++)input[i]=Math.sin(2*Math.PI*110*i/sr);
 const locked=paulStretchChannels([input],sr,sr*2,9,{phase:0,spread:0})[0];
 const random=paulStretchChannels([input],sr,sr*2,9,{phase:9,spread:9})[0];
 const frozenA=paulStretchChannels([input],sr,sr*2,9,{phase:9,freeze:true})[0];
 const frozenB=paulStretchChannels([input],sr,sr*2,9,{phase:9,freeze:true})[0];
 assert.notDeepEqual(Array.from(locked.subarray(0,64)),Array.from(random.subarray(0,64)));
 assert.deepEqual(Array.from(frozenA.subarray(0,64)),Array.from(frozenB.subarray(0,64)));
});
