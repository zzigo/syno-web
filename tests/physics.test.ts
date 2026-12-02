import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {compile,eventData} from '../src/core/parser';
import {presets} from '../src/core/presets';
const key=readFileSync(new URL('../library/physics/01-Bronze-key.syn',import.meta.url),'utf8');
const rattle=readFileSync(new URL('../library/physics/02-Key-rattle.syn',import.meta.url),'utf8');

test('a bronze key is an inharmonic free–free bar, one gate per mode',()=>{
 const s=compile(key);assert.deepEqual(s.diagnostics,[]);
 // Modes 1..5 at 1 : 2.7568 : 5.4039 : 8.9329 : 13.344 times 588 Hz, struck near one end.
 assert.deepEqual(s.events.filter(e=>e.t===0).map(e=>Math.round(e.freq.start)),[588,1621,3178,5253,7846]);
 // Higher modes die earlier: damping is per mode, not one shared duration.
 assert.deepEqual(s.events.filter(e=>e.t===0).map(e=>e.dur),[2.2,1.5,1,.7,.5]);
 // Every mode shares one normalised decay table stretched to its own gate.
 const shapes=s.events.map(e=>e.volume.points!.map(p=>+(p.value/e.volume.start).toFixed(6)));
 assert.deepEqual(shapes[0],[1,.37,.14,.05,.018]);
 assert.deepEqual(shapes[4],shapes[0]);
});

test('striking the middle removes the even modes of the same key',()=>{
 const s=compile(key);
 const centre=s.events.filter(e=>e.t>0);
 assert.deepEqual(centre.map(e=>Math.round(e.freq.start)),[588,3178,7846]);
 // Modes 2 (1620 Hz) and 4 (5251 Hz) have a node at x = 0.5 L.
 assert.ok(!centre.some(e=>Math.round(e.freq.start)===1621||Math.round(e.freq.start)===5253));
});

test('the rattle is a written impact stream, deterministic per seed',()=>{
 const s=compile(rattle,3181);assert.deepEqual(s.diagnostics,[]);
 assert.equal(s.events.length,120);                       // 30 impacts × 4 modes
 assert.ok(Math.abs(s.duration-4.245)<1e-6);
 // Four keys, four inharmonic modes each, all ringing at the same instant per impact.
 const first=s.events.filter(e=>e.t===0).map(e=>Math.round(e.freq.start));
 assert.deepEqual(first,[466,1284,2518,4163]);
 assert.deepEqual(eventData(compile(rattle,3181)),eventData(s));
});

test('both studies are registered as Physical models with Loop off',()=>{
 for(const file of ['physics/01-Bronze-key.syn','physics/02-Key-rattle.syn']){
  const preset=presets.find(p=>p.file===file);
  assert.ok(preset,file);assert.equal(preset.category,'Physical models');assert.equal(preset.loop,false);assert.equal(preset.seed,3181);
 }
});
