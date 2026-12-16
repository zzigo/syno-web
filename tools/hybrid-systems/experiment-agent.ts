// SPDX-License-Identifier: 0BSD
// Musical append replay with matched source, clock and proposals under two rails.
import assert from 'node:assert/strict';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {compile} from '../../src/core/parser';
import {validateAccretion} from '../../src/core/accretion';
import {HybridAgentHost} from '../../src/core/hybrid-agent';
import {defaultRails} from '../../src/core/growth-rails';

const initial="Y550&(s110v1e0'4 | t220v1e0'4)",seed=3181;
const proposals=["a165v0.5e0'1","q330v0.5e0'1","s440v0.5e0'1"];
function run(maxNodes:number){
 const rails={...defaultRails(),maxNodes},host=new HybridAgentHost(rails),history=[];
 let source=initial;
 for(const addition of proposals){
  const score=compile(source,seed),region=score.mutations![0],ticket=host.begin(source,seed,score,region,0);
  const previous=host.inspect().processes[0].graph;
  const checked=validateAccretion(source,region,addition,seed,12,{host,ticket,time:0});
  if(checked.ok){assert.equal(host.commit(ticket,source,checked.source,seed,0,addition,checked.addedIds),undefined);source=checked.source;}
  else host.reject(ticket,0,checked.error,addition);
  const graph=host.inspect().processes[0].graph;
  if(!checked.ok)assert.equal(graph,previous);
  history.push({time:0,addition,accepted:checked.ok,...(!checked.ok?{reason:checked.error}:{}),revision:graph.revision,events:compile(source,seed).events.map(e=>({id:e.id,t:e.t,dur:e.dur,wave:e.wave,freq:e.freq.start})),rejectedGraphUnchanged:checked.ok?null:graph===previous});
 }
 return {rails,history,finalSource:source,state:host.inspect()};
}
const strict=run(1),relaxed=run(3);
assert.deepEqual(strict,run(1));assert.deepEqual(relaxed,run(3));
assert.equal(strict.history.filter(h=>h.accepted).length,0);assert.equal(relaxed.history.filter(h=>h.accepted).length,2);
const paths=['src/core/hybrid-agent.ts','src/core/accretion.ts','src/core/parser.ts','src/core/growth-rails.ts','tools/hybrid-systems/experiment-agent.ts'];
const sourceSHA256=Object.fromEntries(await Promise.all(paths.map(async p=>[p,createHash('sha256').update(await readFile(p)).digest('hex')])));
const output=new URL('../../papers/hybrid-scores/results/',import.meta.url);await mkdir(output,{recursive:true});
const result={date:'2026-12-16',kind:'E04 musical append replay; no live model',source:initial,seed,context:'autonomous Y550; all proposal/adoption ticks 0',proposals,environment:{node:process.version,platform:process.platform,arch:process.arch},sourceSHA256,strict,relaxed};
await writeFile(new URL('2026-12-16-agent-rails.json',output),JSON.stringify(result,null,2)+'\n');
console.log(JSON.stringify({strict:strict.history.map(h=>h.reason??'accepted'),relaxed:relaxed.history.map(h=>h.reason??'accepted')},null,2));
