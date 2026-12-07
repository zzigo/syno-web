import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {compile} from '../src/core/parser';
import {planCloud,GRAIN_STRIDE} from '../src/audio/cloud';
import {scoreSections} from '../src/core/sections';

const load=(name:string)=>compile(readFileSync(new URL(`../library/simulation/${name}`,import.meta.url),'utf8'),3181);
test('simulation studies are self-contained procedural scores with reproducible grain plans',()=>{
 for(const name of readdirSync(new URL('../library/simulation/',import.meta.url)).filter(f=>f.endsWith('.syn'))){
  const score=load(name);assert.deepEqual(score.diagnostics,[],name);
  assert.ok(Number.isFinite(score.duration)&&score.duration>0,name);
  assert.ok(score.events.every(e=>!e.sample&&!e.inputChannel&&!e.lyrics),name);
  for(const event of score.events.filter(e=>e.cloud)){
   const plan=planCloud(event.cloud!,event.dur,score.seed,event.id,0,48000);
   assert.deepEqual(plan,planCloud(event.cloud!,event.dur,score.seed,event.id,0,48000));
   assert.ok(plan.count>0&&plan.count<5000,name);
   assert.equal(typeof event.cloud!.async,'boolean',name);
   assert.ok(plan.grains.every(Number.isFinite),name);
  }
 }
});

test('the dry noise comparison separates periodic chopping from irregular white grains',()=>{
 const score=load('00-Noise-bursts.syn');
 assert.equal(score.duration,16);assert.deepEqual(scoreSections(score).map(s=>s.t),[0,4,8,12]);
 assert.equal(score.events[0].chop,undefined);assert.equal(score.events[1].chop,4);
 const event=score.events[2];assert.equal(event.cloud!.grain.wave,'n');assert.equal(event.cloud!.grain.freq.start,1);
 assert.equal(event.chop,undefined);assert.equal(event.reverb,0);assert.equal(event.cloud!.grain.envelope,'X');
 const plan=planCloud(event.cloud!,event.dur,score.seed,event.id,0,48000);
 const intervals=Array.from({length:plan.count-1},(_,i)=>plan.grains[(i+1)*GRAIN_STRIDE]-plan.grains[i*GRAIN_STRIDE]);
 assert.ok(new Set(intervals).size>intervals.length*.8);
 assert.equal(score.events[3].resonator?.kind,'modal');
});

test('friction has a true pressure-controlled band-pass and increasing stochastic slip density',()=>{
 const score=load('01-Friction-grasp.syn');
 const friction=score.events.find(e=>e.cloud&&e.filter?.points?.length)!;
 assert.ok(friction);assert.equal(friction.filterType,'bandpass');
 assert.ok(friction.filter!.points!.every(p=>p.value>=700&&p.value<=2500));
 assert.ok(friction.cloud!.density.end>friction.cloud!.density.start);
 assert.ok(score.events.every(e=>e.chop===undefined));
 assert.ok(score.events.filter(e=>!e.cloud).every(e=>e.wave==='n'&&e.resonator?.kind==='modal'));
});

test('rain excites glass with noise impacts and fire components share their heat envelope',()=>{
 const rain=load('02-Rain-on-glass.syn');
 assert.ok(rain.events.every(e=>e.cloud?.grain.wave==='n'));
 assert.ok(rain.events.some(e=>e.resonator?.modes.length===3));
 const fire=load('03-Fire-lapping.syn');
 const shape=fire.events[0].volume.points!,peak=Math.max(...shape.map(p=>p.value));
 for(const event of fire.events){
  const points=event.volume.points!,level=Math.max(...points.map(p=>p.value));
  assert.deepEqual(points.map(p=>p.time),shape.map(p=>p.time));
  points.forEach((p,i)=>assert.ok(Math.abs(p.value/level-shape[i].value/peak)<1e-9));
  assert.equal(event.chop,undefined);
 }
 assert.equal(fire.events.filter(e=>e.cloud).length,2);
});
