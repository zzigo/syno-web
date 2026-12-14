// SPDX-License-Identifier: 0BSD
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {compile} from '../src/core/parser';
import {presets} from '../src/core/presets';
import {helpSections,searchHelp} from '../src/core/help-content';
import {buildCommandIndex,commandSummary} from '../src/core/help-index';
import {contextCommandAt} from '../src/core/context-command';
const lessons=presets.filter(p=>/^modulation\/(?:13|14|15|16)-/.test(p.file??''));
test('all four signal-source lessons are registered, served and searchable in Help',()=>{
 assert.equal(lessons.length,4);
 for(const p of lessons){const s=compile(p.code);assert.deepEqual(s.diagnostics,[],p.file);assert.equal(p.loop,false);assert.equal(readFileSync(new URL('../public/library/'+p.file,import.meta.url),'utf8'),p.code);
  const h=helpSections.find(h=>h.title==='Sources '+p.name);assert.ok(h);assert.ok(searchHelp(h.title).includes(h));assert.equal(h.domain,'Audio');assert.ok(h.html.includes('<pre>'));
 }
 const a=compile(lessons[2].code),b=compile(lessons[3].code);assert.equal(a.duration,16.2);assert.equal(b.duration,14.27);assert.equal(a.outputBuses[0].effects[0].combDecay,4);assert.equal(b.outputBuses[0].effects[0].combDecay,2);assert.equal(a.events.length,2);assert.equal(b.events.length,2);
});
test('dc and o: contextual commands open exact trusted references and commands has short explanations',()=>{
 const code="s220o:s.2i12'5dc.2,4";
 for(const [at,title] of [[code.indexOf('dc'),'Sources 13 · Timed comb'],[code.indexOf('o:'),'Sources 14 · Exponential pitch'],[code.indexOf('o:')+1,'Sources 14 · Exponential pitch']] as const){const c=contextCommandAt(code,at);assert.equal(c?.section,title);assert.ok(helpSections.some(h=>h.title===c?.section));}
 const index=buildCommandIndex(helpSections);
 for(const key of ['dc','o']){const e=index.find(e=>e.domain==='Audio'&&e.command===key);assert.ok(e,key);assert.ok(e.references.some(r=>r.section.startsWith('Sources ')));assert.ok(commandSummary(e).split(/\s+/).length<=15);}
 assert.match(commandSummary(index.find(e=>e.domain==='Audio'&&e.command==='dc')!),/comb/);
});
