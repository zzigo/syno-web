import test from 'node:test';
import assert from 'node:assert/strict';
import {compile} from '../src/core/parser';
import {planCloud,GRAIN_STRIDE} from '../src/audio/cloud';
import {windowValue,windowCurve,adsrPoints} from '../src/core/envelope';
const one=(src:string)=>{const s=compile(src);assert.deepEqual(s.diagnostics,[],src);return s.events[0];};
const error=(src:string)=>compile(src).diagnostics[0]?.message??'';
const rows=(plan:{grains:Float32Array;count:number})=>Array.from({length:plan.count},(_,i)=>Array.from(plan.grains.slice(i*GRAIN_STRIDE,(i+1)*GRAIN_STRIDE)));

test('M parses a cloud: density, async, body, suffix controls',()=>{
 const sync=one("M40(s?[300:3000]'o20eG)'4");assert.equal(sync.dur,4);assert.equal(sync.cloud!.async,false);assert.equal(sync.cloud!.density.start,40);
 assert.deepEqual(sync.cloud!.grain.freqRange,[300,3000]);assert.equal(sync.cloud!.grain.durationPeriods,20);assert.equal(sync.cloud!.grain.envelope,'G');
 const swept=one("M?40>200'8(s?'o20eH)");assert.equal(swept.dur,8,'the density sweep sets the cloud length');assert.equal(swept.cloud!.async,true);assert.equal(swept.cloud!.density.end,200);
 const shaped=one("M?60(s?'o20eG)'3v4f3>8r3p:t0.3");assert.equal(shaped.volume.start,4);assert.equal(shaped.filter!.end,8);assert.equal(shaped.paramMods![0].target,'pan');
 assert.equal(compile("cl=(M30(t?[200:800]'0.05eX)'4) cl").events[0].cloud!.grain.wave,'t');
});
test('cloud errors explain the form',()=>{
 assert.match(error('M40s220'),/M<grains per second>\(<one sound>\)/);
 assert.match(error('M40(s220'),/Close the cloud/);
 assert.match(error("M40(s[220 330])'2"),/one sound/);
 assert.match(error("M5000(s220'0.01)'1"),/0\.1–4000/);
 assert.match(error("M40(k220)'1"),/s t a q or n/);
 assert.match(error("M40(s99999)'1"),/In the cloud/);
});
test('a synchronous cloud is a regular train; the plan is seeded and repeatable',()=>{
 const cloud=one("M100(s880'o4eG)'1").cloud!;
 const plan=planCloud(cloud,1,3181,0,0,48000),r=rows(plan);
 assert.equal(plan.count,100);assert.equal(r[1][0]-r[0][0],480);assert.equal(r[0][1],Math.round(4/880*48000));assert.equal(r[0][2],880);assert.equal(r[0][9],0,'gauss window');
 assert.deepEqual(planCloud(cloud,1,3181,0,0,48000).grains,plan.grains);
 assert.notDeepEqual(planCloud(one("M?100(s?'o4eG)'1").cloud!,1,3181,0,1,48000).grains,planCloud(one("M?100(s?'o4eG)'1").cloud!,1,3181,0,0,48000).grains,'each loop redraws');
});
test('an asynchronous cloud keeps its mean density; masking and glissons work per grain',()=>{
 const plan=planCloud(one("M?200(s?'0.01eH)'10").cloud!,10,7,0,0,48000);assert.ok(plan.count>1800&&plan.count<2200,String(plan.count));
 const gaps=rows(plan).slice(1).map((r,i,a)=>r[0]-rows(plan)[i][0]);assert.ok(new Set(gaps).size>50,'irregular onsets');
 const masked=planCloud(one("M200(s440'0.005~?5)'10").cloud!,10,7,0,0,48000);assert.ok(masked.count>800&&masked.count<1200,String(masked.count));
 const gliss=rows(planCloud(one("M10(s2000^200'0.08eH)'1").cloud!,1,7,0,0,48000))[0];assert.deepEqual([gliss[2],gliss[3],gliss[4]],[2000,200,1]);
 const fm=rows(planCloud(one("M10(s440:s110i4'0.1)'1").cloud!,1,7,0,0,48000))[0];assert.deepEqual([fm[13],fm[14]],[110,4]);
 const ramp=planCloud(one("M5>400'4(s?'o10eG)").cloud!,4,7,0,0,48000);const r=rows(ramp);assert.ok(r[r.length-1][0]-r[r.length-2][0]<r[1][0]-r[0][0],'density rises');
});
test('windows: four shapes, silent at both ends; also on ordinary sounds',()=>{
 for(const w of ['G','H','R'] as const){assert.ok(windowValue(w,.001)<.02&&windowValue(w,.999)<.05||w==='R');}
 assert.ok(windowValue('X',.01)>.9&&windowValue('X',.99)<.01);assert.ok(windowValue('R',.99)>.9&&windowValue('R',.01)<.01);
 assert.equal(windowValue('H',.5),1);assert.ok(Math.abs(windowValue('G',.5)-1)<1e-12);
 const curve=windowCurve('G',64);assert.equal(curve.length,64);assert.ok(curve[0]<.01&&curve[63]<.01);
 assert.equal(one("s220'2eX").envelope,'X');assert.equal(adsrPoints('H',2).length,5);
 assert.match(error("s220eZ"),/eG gauss/);
});
test('tendency masks: random bounds move across the cloud',()=>{
 const e=one("M40(s?[300:3000>100]'o20eG)'4v0>3r2p?>?");
 assert.deepEqual(e.cloud!.grain.rangePaths,{freq:{lo:[300],hi:[3000,100]}});assert.equal(e.volume.end,3);assert.ok(e.panRandom?.sweep);
 const r=rows(planCloud(e.cloud!,4,3181,0,0,48000));const early=r.slice(0,20).map(g=>g[2]),late=r.slice(-3).map(g=>g[2]);
 assert.ok(Math.max(...late)<=330,'at the end the band is about 100–300 Hz');assert.ok(Math.max(...early)>1500,'at the start it reaches toward 3000 Hz');
 const all=one("M?100(s?[200>2000:400>4000]'?[0.01>0.1:0.02>0.2]eGp?[-1>1:-0.8>1])'6").cloud!.grain.rangePaths!;
 assert.deepEqual(Object.keys(all).sort(),['dur','freq','panStart']);
 assert.match(error('s?[300:3000>100]'),/inside a cloud/);
 assert.match(error("M40(s?[300:3000>99999]'o20)'4"),/inside the parameter range/);
});
test('a one-sample grain is an impulse: Impulse.ar(XLine.kr(12, 48, 6))',()=>{
 const e=one("M12^48'6(q20'0.00002e0)");assert.equal(e.dur,6);assert.equal(e.cloud!.density.exponential,true);
 const r=rows(planCloud(e.cloud!,6,3181,0,0,48000));assert.equal(r.length,156);assert.equal(r[0][1],1,'one sample');assert.equal(r[0][10],0,'no edges');
 assert.ok(Math.abs((r[1][0]-r[0][0])/48000-1/12)<1e-3);assert.ok(Math.abs((r.at(-1)![0]-r.at(-2)![0])/48000-1/48)<1e-3);
 assert.match(error("s220'0.00002"),/0\.001/,'outside a cloud a note still lasts at least 1 ms');
});
