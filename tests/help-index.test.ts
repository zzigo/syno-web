// SPDX-License-Identifier: 0BSD
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildCommandIndex,commandGroups,commandSummary} from '../src/core/help-index';
import {helpSections} from '../src/core/help-content';
import {LANGUAGE_CATALOG} from '../src/core/language-catalog.generated';
import {SIGNAL_FUNCTION_NAMES,SIGNAL_FUNCTION_ALIASES} from '../src/core/signal-functions';
import {HYDRA_FUNCTIONS} from '../src/core/hydra-functions';
import {languageCatalog} from '../scripts/language-catalog.mjs';
const index=buildCommandIndex(helpSections);

test('automatic index covers parser messages, formula functions, Hydra and current command families',()=>{
 assert.equal(new Set(index.map(e=>e.id)).size,index.length);
 for(const command of LANGUAGE_CATALOG.messages)assert.ok(index.some(e=>e.command===command&&e.domain==='Messages'),command);
 for(const name of SIGNAL_FUNCTION_NAMES)assert.ok(index.some(e=>e.command===name+'()'&&e.domain==='Formula'),name);
 for(const name of Object.keys(HYDRA_FUNCTIONS))assert.ok(index.some(e=>e.command===name+'()'&&e.domain==='Hydra'),name);
 for(const name of LANGUAGE_CATALOG.worldKeywords)assert.ok(index.some(e=>e.domain==='WORLD'&&[name,name+'[]',name+'()'].includes(e.command)),name);
 for(const command of ['M','W','G','A','L','f','e','!vplot','x[]','v[]','|…|'])assert.ok(index.some(e=>e.command===command),command);
 for(const entry of index)for(const ref of entry.references)assert.ok(helpSections.some(section=>section.title===ref.section),entry.command);
 assert.ok(!index.some(e=>e.command==='!o'),'negative documentation examples are not promoted to messages');
});
test('aliases stay separate from their overloaded score operators',()=>{
 for(const [short,long] of Object.entries(SIGNAL_FUNCTION_ALIASES)){
  assert.equal(index.find(e=>e.domain==='Formula'&&e.command===short+'()')?.aliasOf,long+'()');
  assert.equal(index.find(e=>e.domain==='Audio'&&e.command===short)?.aliasOf,undefined);
 }
 assert.equal(index.find(e=>e.domain==='Formula'&&e.command==='|…|')?.aliasOf,'abs()');
 assert.equal(index.find(e=>e.domain==='Audio'&&e.command==='|…|')?.aliasOf,undefined);
});
test('ascending/descending, topic grouping and combined filters use one immutable index',()=>{
 const initial=index.map(e=>e.id),asc=commandGroups(index,'','asc')[0].entries,desc=commandGroups(index,'','desc')[0].entries;
 assert.deepEqual(asc.map(e=>e.id),desc.map(e=>e.id).reverse());assert.deepEqual(index.map(e=>e.id),initial);
 const topic='Signals & arithmetic',filtered=commandGroups(index,'f()','asc',topic,'Formula')[0].entries;
 assert.ok(filtered.length);assert.ok(filtered.every(e=>e.domain==='Formula'&&e.references.some(r=>r.topic===topic)));
 for(const group of commandGroups(index,'','topic'))assert.ok(group.entries.every(e=>e.references.some(r=>r.topic===group.label)));
 assert.equal(commandGroups(index,'impossible-missing-command')[0].entries.length,0);
 const extra=buildCommandIndex([...helpSections,{chapter:90,chapterTitle:'Fresh theme',title:'Fresh reference',html:'<pre>curve=[=lp($roll,200)]</pre>'}]);
 assert.ok(commandGroups(extra,'','topic').some(group=>group.label==='Fresh theme'&&group.entries.some(e=>e.command==='lp()')));
});
test('parser catalogue regenerates from AST facts, including newly introduced messages and themes',()=>{
 const parser=readFileSync(new URL('../src/core/parser.ts',import.meta.url),'utf8'),world=readFileSync(new URL('../src/packages/world/model.ts',import.meta.url),'utf8');
 assert.deepEqual(languageCatalog(parser,world),LANGUAGE_CATALOG);
 const fresh=languageCatalog("if(command==='fresh'){} if(['first','second'].includes(command!)){}", "if(kind==='freshShape'){}");
 assert.deepEqual(fresh.messages,['!first','!fresh','!second']);assert.deepEqual(fresh.worldKeywords,['freshShape']);
});

test('command explanations stay brief and aliases describe the canonical operation',()=>{
 for(const entry of index){const summary=commandSummary(entry);assert.ok(summary.trim().length,entry.id);assert.ok(summary.trim().split(/\s+/).length<=15,summary);}
 for(const [short,long] of Object.entries(SIGNAL_FUNCTION_ALIASES)){
  const a=index.find(e=>e.command===short+'()'&&e.domain==='Formula')!,b=index.find(e=>e.command===long+'()'&&e.domain==='Formula')!;
  assert.equal(commandSummary(a),commandSummary(b));
 }
 assert.match(commandSummary(index.find(e=>e.command==='f()'&&e.domain==='Formula')!),/above the cutoff/);
});
