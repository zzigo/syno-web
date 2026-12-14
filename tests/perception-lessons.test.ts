// SPDX-License-Identifier: 0BSD
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {compile} from '../src/core/parser';
import {presets} from '../src/core/presets';
import {helpSections} from '../src/core/help-content';
import {buildCommandIndex,commandSummary,commandGroups} from '../src/core/help-index';
import {visualFields} from '../src/visuals/native';
import {sectionScore} from '../src/core/sections';
const lessons=presets.filter(p=>p.category==='Image'&&p.group==='Dome'&&/^perception\/0/.test(p.file??''));
const score=(n:number)=>compile(lessons[n-1].code);
const close=(a:number,b:number)=>assert.ok(Math.abs(a-b)<1e-8,`${a} != ${b}`);
const angles=(n:number,t:number)=>visualFields(score(n).visual!,t).filter(e=>e.transforms?.length).map(e=>e.transforms![0].value);
const ray=(a:number)=>(a%360+360)%360;

test('all nine progressive perception scores reach Library, served files, Help and commands',()=>{
 assert.equal(lessons.length,9);assert.equal(readdirSync(new URL('../library/perception/',import.meta.url)).filter(f=>/^0.*\.syn$/.test(f)).length,9);
 const durations=[16,16,32,24,22,22,16,12,16];
 for(const [i,p] of lessons.entries()){
  const s=score(i+1);assert.deepEqual(s.diagnostics,[],p.file);assert.equal(s.duration,durations[i]);assert.equal(p.loop,false);
  assert.equal(readFileSync(new URL('../public/library/'+p.file,import.meta.url),'utf8'),p.code);
  const help=helpSections.find(h=>h.title==='Perception '+p.name);assert.ok(help);assert.equal(help.domain,'Visual');assert.ok(help.html.includes('<pre>'));
  assert.ok(s.events.length>0,p.file);assert.ok(!s.visual!.some(e=>e.audio));
 }
 const index=buildCommandIndex(helpSections),group=commandGroups(index,'','asc','Perception','Visual').flatMap(g=>g.entries);
 for(const key of ['R','p','b','K','O','>']){
  const entry=group.find(e=>e.command===key);assert.ok(entry,key);assert.ok(commandSummary(entry).split(/\s+/).length<=15);assert.ok(!commandSummary(entry).includes('Tropism'));
 }
});
test('authored rate laws have exact internal returns and controlled phase perturbation',()=>{
 assert.deepEqual(angles(2,8).map(ray),[270,270,270,270]);
 assert.deepEqual(angles(2,4).map(ray),[90,270,90,270]);
 assert.deepEqual(angles(3,20).map(ray),[90,90,90,90]);
 assert.deepEqual(angles(4,8).map(ray),[270,270,270,300]);
 assert.deepEqual(angles(4,16).map(ray),[270,270,270,270]);
 assert.deepEqual(angles(4,20),angles(4,16));
 const full=score(3),cut=sectionScore(full,1);assert.deepEqual(visualFields(cut.visual!,4),visualFields(full.visual!,20));
});
test('adaptation epochs expose a uniform rest and an unanimated test without image memory',()=>{
 for(const n of [5,6]){
  const s=score(n);assert.deepEqual(s.sections!.map(e=>e.t),[0,12,14]);assert.ok(!s.hydra);
  const rest=visualFields(s.visual!,13);assert.equal(rest.length,2);assert.equal(rest[0].shape,'bar');
  const test=sectionScore(s,2);assert.equal(test.duration,8);assert.deepEqual(visualFields(test.visual!,1),visualFields(s.visual!,15));
 }
 const motion=score(6),initial=visualFields(motion.visual!,0)[0],last=visualFields(motion.visual!,11)[0];assert.notEqual(initial.phase,last.phase);
 close(visualFields(motion.visual!,15)[0].phase!,visualFields(motion.visual!,21)[0].phase!);
});
test('independent audio cues preserve the silent ensemble and exact shared onsets',()=>{
 for(const t of [0,4,8,12])assert.ok(score(9).events.some(e=>e.t===t&&e.dur<0.2),String(t));
 for(const t of [0,4,8,12]){
  const trim=(n:number)=>visualFields(score(n).visual!,t);
  assert.deepEqual(trim(9),trim(2));
 }
});
