import test from 'node:test';
import assert from 'node:assert/strict';
import {wavesets,wavesetCuts,mutate,lineage} from '../src/core/wavesets';
const sr=48000,sine=(f:number,s:number)=>Float32Array.from({length:Math.round(sr*s)},(_,i)=>Math.sin(2*Math.PI*f*i/sr+.1));
const crossings=(x:Float32Array)=>wavesetCuts(x).length-2;
const pitch=(x:Float32Array)=>crossings(x)/(x.length/sr);
test('analysis: the wavesets of a sine are its periods, and they restore the source',()=>{
 const x=sine(220,1),w=wavesets(x);assert.ok(Math.abs(w.length-220)<=2);
 const joined=new Float32Array(w.reduce((n,s)=>n+s.length,0));let at=0;for(const s of w){joined.set(s,at);at+=s.length;}
 assert.equal(joined.length,x.length);assert.deepEqual(joined,x);
 assert.deepEqual(mutate(x,{},1),x,'no mutation, no change');
});
test('doc minimum: W(s220\'1)3 lasts 3 s and still sounds at 220 Hz',()=>{
 const y=mutate(sine(220,1),{repeat:3},1);assert.ok(Math.abs(y.length/sr-3)<.01);assert.ok(Math.abs(pitch(y)-220)<3,`${pitch(y)} Hz`);
});
test('shrink, omission, reversal, polarity, substitution, harmonics, averaging',()=>{
 const x=sine(220,1);
 assert.ok(Math.abs(mutate(x,{shrink:2},1).length/sr-.5)<.01);
 const omitted=mutate(x,{omit:.5},7);const silent=wavesets(x).filter((_,i)=>{const seg=omitted.subarray(i*218,i*218+200);return seg.every(v=>v===0);}).length;assert.ok(omitted.length===x.length);
 let zeros=0;for(const v of omitted)if(v===0)zeros++;assert.ok(zeros>x.length*.3&&zeros<x.length*.7,`${zeros/x.length} silent`);
 const inv=mutate(x,{invert:true},1);assert.ok(inv.every((v,i)=>v===-x[i]));
 const rev=mutate(x,{reverse:true},1);assert.equal(rev.length,x.length);assert.notDeepEqual(rev,x);
 const sq=mutate(x,{substitute:'q'},1);assert.ok(Math.abs(pitch(sq)-220)<3);assert.ok(sq.filter(v=>Math.abs(Math.abs(v)-1)<.02).length>x.length*.8,'square of the same peak');
 const h=mutate(x,{harmonics:[1,2,3]},1);assert.equal(h.length,x.length);
 const lengths=Array.from({length:64},(_,i)=>50+((i*7919)%350));const parts:number[]=[];for(const n of lengths)for(let i=0;i<n;i++)parts.push(Math.sin(2*Math.PI*(i+.5)/n));
 const uneven=Float32Array.from(parts),spread=(y:Float32Array)=>{const w=wavesets(y).map(s=>s.length);let dev=0,count=0;for(let g=0;g+16<=w.length;g+=16){const grp=w.slice(g,g+16),m=grp.reduce((a,b)=>a+b,0)/16;for(const v of grp){dev+=Math.abs(v-m);count++;}}return dev/count;};
 assert.ok(spread(mutate(uneven,{average:1,gene:16},1))<spread(uneven)*.1,`averaging pulls lengths toward the gene mean: ${spread(uneven).toFixed(1)} → ${spread(mutate(uneven,{average:1,gene:16},1)).toFixed(1)}`);
});
test('lineage: generations compound, seeds reproduce, mutation varies',()=>{
 const x=sine(220,.5);
 assert.ok(Math.abs(lineage(x,{repeat:2},1,3).length/sr-4)<.02,'2× per generation, three generations');
 assert.deepEqual(lineage(x,{shuffle:true,mutation:.5,gene:4},9,2),lineage(x,{shuffle:true,mutation:.5,gene:4},9,2));
 assert.notDeepEqual(lineage(x,{mutation:.5,gene:4},9,1),lineage(x,{mutation:.5,gene:4},10,1));
 assert.equal(lineage(x,{repeat:9},1,9,48000).length,48000,'output is capped');
});
test('W notation: head digits, flags, source, mutation tail, voice controls',async()=>{
 const {compile}=await import('../src/core/parser');
 const e=compile("W345<!?(s220'1)3/2~?3:q[1 2 3]%50v5").events[0];assert.deepEqual(compile("W345<!?(s220'1)3/2~?3:q[1 2 3]%50v5").diagnostics,[]);
 assert.equal(e.waveset!.generations,3);assert.deepEqual(e.waveset!.ops,{reverse:true,invert:true,shuffle:true,mutation:.4,gene:8,repeat:3,shrink:2,omit:.3,substitute:'q',harmonics:[1,2,3],average:.5});
 assert.equal(e.volume.start,5);assert.equal(e.dur,1.5,'duration estimate: 1 s × 3 / 2');
 assert.equal(compile("W(s220'1)'4").events[0].waveset!.gateExplicit,true);
 const named=compile("roll=(n2v3'2) W(roll)2").events.find(x=>x.waveset)!;assert.match(named.waveset!.source,/roll=\(n2v3'2\)\nroll$/);
 assert.match(compile("@v = /samples\nW(s[@v glass:0]'0.1)8").events[0].waveset!.source,/^@v = \/samples\n/,'aliases travel with the source');
 for(const [src,re] of [["W(i1'4)",/next step/],["W()",/Write the source/],["W(s220'1)0",/1–64/],["W(s99999'1)",/In the waveset source/],["W(s220'1)%120",/0–100/]] as const)assert.match(compile(src).diagnostics[0]?.message??'',re,src);
});
test('W! flips polarity like ! inverts a field; the older - still reads the same', async () => {
  const {compile}=await import('../src/core/parser');
  const a=compile("W!(s220'1)").events[0] as any, b=compile("W-(s220'1)").events[0] as any, c=compile("W<!3(s220'1)").events[0] as any;
  assert.equal(a.waveset.ops.invert,true);assert.equal(b.waveset.ops.invert,true);
  assert.equal(c.waveset.ops.invert,true);assert.equal(c.waveset.ops.reverse,true);
});
