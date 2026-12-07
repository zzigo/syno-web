import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {compile} from '../src/core/parser';
import {scoreSections} from '../src/core/sections';

const load=(name:string)=>{const score=compile(readFileSync(new URL(`../library/simulation/${name}`,import.meta.url),'utf8'));assert.deepEqual(score.diagnostics,[]);return score;};
test('rebound materials share the same shrinking time and energy recipe',()=>{
 const score=load('07-Rebound-materials.syn'),sections=scoreSections(score);
 assert.equal(sections.length,2);assert.equal(score.events.length,16);
 const a=score.events.slice(0,8),b=score.events.slice(8);
 a.forEach((event,i)=>{assert.ok(Math.abs(event.t-(b[i].t-sections[1].t))<1e-8);assert.equal(event.volume.start,b[i].volume.start);});
 for(let i=2;i<a.length;i++)assert.ok(Math.abs((a[i].t-a[i-1].t)/(a[i-1].t-a[i-2].t)-.68)<1e-5);
 for(let i=1;i<a.length;i++)assert.ok(Math.abs(a[i].volume.start/a[i-1].volume.start-.68)<1e-5);
 assert.notDeepEqual(a[0].resonator?.modes,b[0].resonator?.modes);
});
test('panel timing comparison holds body, load and density constant',()=>{
 const score=load('08-Creaking-panel.syn'),[a,b]=score.events;
 assert.equal(a.cloud?.async,false);assert.equal(b.cloud?.async,true);
 assert.deepEqual(a.cloud?.density,b.cloud?.density);assert.deepEqual(a.resonator,b.resonator);assert.deepEqual(a.volume,b.volume);
});
test('rotor pitch and blade-pass rate read the same normalized speed trajectory',()=>{
 const score=load('09-Rotor-distance.syn');assert.equal(score.events.length,4);
 for(let i=0;i<4;i+=2){
  const noise=score.events[i],tone=score.events[i+1],mod=noise.paramMods?.find(m=>m.target==='volume')?.link;
  assert.equal(mod?.kind,'osc');if(mod?.kind!=='osc')throw Error('Missing blade-pass oscillator');
  const rate=mod.rate.points!,pitch=tone.freq.points!;assert.equal(rate.length,pitch.length);
  rate.forEach((p,j)=>{assert.equal(p.time,pitch[j].time);assert.ok(Math.abs(p.value*10-pitch[j].value)<1e-8);});
 }
 assert.ok(score.outputBuses.some(bus=>bus.effects.some(e=>e.kind==='filter')&&bus.effects.some(e=>e.kind==='reverb')));
});
test('footstep surfaces preserve gait and heel-to-toe offsets',()=>{
 const score=load('10-Footsteps-surfaces.syn'),sections=scoreSections(score);assert.equal(score.events.length,24);
 for(let surface=0;surface<2;surface++)for(let step=0;step<6;step++){
  const heel=score.events[surface*12+step*2],toe=score.events[surface*12+step*2+1];
  assert.ok(Math.abs(heel.t-sections[surface].t-step*.55)<1e-8);assert.ok(Math.abs(toe.t-heel.t-.075)<1e-8);
 }
 assert.ok(score.events[0].resonator);assert.equal(score.events[12].resonator,undefined);
});
test('bell contacts preserve the body and gesture while changing contact width and brightness',()=>{
 const score=load('11-Bell-contact.syn'),[soft,soft2,hard,hard2]=score.events;
 assert.deepEqual(soft.resonator,hard.resonator);assert.equal(soft.volume.start,hard.volume.start);assert.equal(soft2.volume.start,hard2.volume.start);
 assert.ok(soft.dur>hard.dur);assert.equal(soft.envelope,'H');assert.equal(hard.envelope,'X');assert.ok(soft.filter!.start<hard.filter!.start);
 assert.ok(Math.abs((soft2.t-soft.t)-(hard2.t-hard.t))<1e-8);
});
