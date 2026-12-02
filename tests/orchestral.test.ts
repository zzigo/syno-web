import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {compile,eventData} from '../src/core/parser';
import {presets} from '../src/core/presets';
const guitar=readFileSync(new URL('../library/orchestral/06-plunged/18-gt.syn',import.meta.url),'utf8');

test('18-gt is a classical guitar built from plucked string bodies',()=>{
 const s=compile(guitar);assert.deepEqual(s.diagnostics,[]);
 assert.ok(s.events.length>=40);
 assert.deepEqual((s.sections??[]).map(section=>section.name),
  ['pluck-position','open-strings','strum','melody','ponticello']);
 const strings=s.events.filter(e=>e.wave==='k');
 assert.ok(strings.length>=30);
 for(const event of strings){
  assert.equal(event.modal!.modes.length,12);
  assert.deepEqual(event.modal!.modes.slice(0,3).map(m=>m.ratio),[1,2,3]);
 }
 // Nylon: the high partials die at n^-1.35 of the written gate.
 assert.ok(Math.abs(strings[0].modal!.modes[1].decay-2**-1.35)<1e-9);
});

test('the guitar study is deterministic and registered in 06 plunged',()=>{
 assert.deepEqual(eventData(compile(guitar,3181)),eventData(compile(guitar,3181)));
 const preset=presets.find(p=>p.file==='orchestral/06-plunged/18-gt.syn');
 assert.ok(preset);
 assert.equal(preset.category,'Orchestral instruments');
 assert.equal(preset.group,'06 plunged');
 assert.equal(preset.loop,false);
 assert.equal(preset.seed,3181);
});

test('the instrument definition is copy-paste reusable',()=>{
 const line=guitar.split('\n').find(line=>line.startsWith('gt='));
 assert.ok(line&&line.includes('k*(82.41),12,*(0.2),n'));
 const s=compile(`${line}\ngt110,0.08'2v4`);
 assert.deepEqual(s.diagnostics,[]);
 assert.equal(s.events.length,1);
 assert.ok(Math.abs(s.events[0].freq.start-110)<1e-9);
 assert.equal(s.events[0].modal!.modes.length,12);
});
