import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {compile} from '../src/core/parser';
import {presets} from '../src/core/presets';

const names=['01-Grid-size.syn','02-L-bursts.syn','03-Dots-to-lines.syn','04-Tunnel-z.syn','05-Geometry-particles-lines.syn'];
const relative=names.map(name=>`images/dome/particles/${name}`);
const files=relative.map(file=>`library/${file}`);

test('particle studies are Image → Dome entries with loop off',()=>{
 for(const file of relative){
  const preset=presets.find(entry=>entry.file===file);
  assert.ok(preset,file);assert.equal(preset!.category,'Image');assert.equal(preset!.group,'Dome');assert.equal(preset!.loop,false);
 }
});

test('each particle study compiles, carries q[] and a 3D tunnel',()=>{
 for(const file of files){
  const score=compile(readFileSync(file,'utf8'));
  assert.deepEqual(score.diagnostics,[],file);
  assert.ok(score.quilt,`${file}: q[]`);
  assert.ok(score.world?.props.some(prop=>prop.tunnel),`${file}: tunnel`);
  assert.ok(score.events.length>0,`${file}: sound`);
 }
 const l=compile(readFileSync(files[1],'utf8'));
 assert.ok(l.events.length<=50,`L burst has ${l.events.length} control events`);
});
