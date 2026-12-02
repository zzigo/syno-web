import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {compile,eventData} from '../src/core/parser';
import {presets} from '../src/core/presets';

const read=(name:string)=>readFileSync(new URL(`../library/physics/${name}`,import.meta.url),'utf8');
const sources:Record<string,string>={
 key:read('01-Bronze-key.syn'),
 rattle:read('02-Key-rattle.syn'),
 materials:read('03-Materials.syn'),
 chorale:read('04-Key-chorale.syn'),
 sonaja:read('05-Sonaja-study.syn'),
};

test('the bronze key study is the modal voice, with the discrete version in its comments',()=>{
 const s=compile(sources.key);assert.deepEqual(s.diagnostics,[]);
 assert.equal(s.events.length,5);
 const edge=s.events[0];assert.equal(edge.wave,'k');assert.equal(edge.freq.start,588);
 assert.equal(edge.modal!.modes.length,6);
 assert.equal(edge.volume.start,3);assert.equal(edge.dur,3.2);
 // The comments must keep the self-contained oscillator version, so the study
 // never depends on the modal voice existing.
 assert.match(sources.key,/THE DISCRETE VERSION/);
 assert.match(sources.key,/s588v0\.76\^0\.001'3\.2e0/);
 assert.equal(compile("s588v0.76^0.001'3.2e0").events[0].volume.exponential,true);
});

test('the centre strike of the same study removes every even mode',()=>{
 const s=compile(sources.key);
 const centre=s.events.find(e=>e.t===3.2)!;
 const amps=centre.modal!.modes.map(m=>m.amp);
 assert.ok(amps[1]<1e-12);assert.ok(amps[3]<1e-12);assert.ok(amps[5]<1e-12);
 assert.ok(amps[0]>0&&amps[2]>0&&amps[4]>0);
});

test('the rattle uses all seven parameters and is a written impact stream',()=>{
 const s=compile(sources.rattle);assert.deepEqual(s.diagnostics,[]);
 assert.match(sources.rattle,/THE SEVEN PARAMETERS/);
 // 1 initial strike + 2+2+2 shakes of 8 + 4 shakes of 8
 assert.equal(s.events.length,1+8*2*3+8*4);
 for(const event of s.events){assert.equal(event.wave,'k');assert.equal(event.modal!.modes.length,5);}
 // 2 material · 3 strike · 4 ring · 5 velocity · 6 f0 · 7 density
 const keys=s.events.filter(e=>e.t===0).map(e=>Math.round(e.freq.start));
 assert.deepEqual(keys,[466]);
 assert.ok(s.events.every(e=>e.dur<=1.6),'ring is written per impact');
 assert.ok(s.events.some(e=>e.volume.start>=3),'velocity is written');
 assert.deepEqual(eventData(compile(sources.rattle,3181)),eventData(compile(sources.rattle,3181)));
});

test('materials share the geometry and differ in damping',()=>{
 const s=compile(sources.materials);assert.deepEqual(s.diagnostics,[]);
 const bars=s.events.slice(0,4);
 assert.ok(bars.every(e=>e.freq.start===588));
 const tails=bars.map(e=>e.modal!.modes.map(m=>m.decay));
 assert.ok(tails[2][4]>tails[1][4]&&tails[1][4]>tails[0][4],'glass > steel > bronze');
 assert.ok(tails[3][2]<tails[0][2],'wood dies first');
});

test('the two pieces have named sections and stay inside the browsing bound',()=>{
 for(const [name,source] of [['chorale',sources.chorale],['sonaja',sources.sonaja]] as const){
  const s=compile(source);assert.deepEqual(s.diagnostics,[],name);
  assert.ok(s.sections&&s.sections.length>=4,`${name} has sections`);
  assert.ok(s.duration<=240,name);
  assert.deepEqual(eventData(compile(source,3181)),eventData(s));
 }
 const chorale=compile(sources.chorale);
 assert.deepEqual(chorale.sections!.map(s=>s.name),['intro','verse','chorus','coda']);
 assert.ok(chorale.events.some(e=>e.wave==='k')&&chorale.events.some(e=>e.wave==='s'));
 const sonaja=compile(sources.sonaja);
 assert.ok(sonaja.events.filter(e=>e.wave==='k').length>200);
});

test('all five are registered as Physical models with Loop off',()=>{
 for(const name of ['01-Bronze-key.syn','02-Key-rattle.syn','03-Materials.syn','04-Key-chorale.syn','05-Sonaja-study.syn']){
  const preset=presets.find(p=>p.file===`physics/${name}`);
  assert.ok(preset,name);
  assert.equal(preset.category,'Physical models');
  assert.equal(preset.loop,false);
  assert.equal(preset.seed,3181);
 }
});
