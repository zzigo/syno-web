import test from 'node:test';
import assert from 'node:assert/strict';
import {compile,eventData} from '../src/core/parser';
import {validateAccretion} from '../src/core/accretion';
import {HybridAgentHost,hybridRegionActive,hybridBrief} from '../src/core/hybrid-agent';
import {defaultRails} from '../src/core/growth-rails';
import {presets} from '../src/core/presets';

const source="Y550&(s110v1e0'4 | t220v1e0'4)";
const addition="a165v0.5e0'1";
function setup(policy=defaultRails()){
  const score=compile(source),region=score.mutations![0],host=new HybridAgentHost(policy);
  const ticket=host.begin(source,3181,score,region,0);
  return {score,region,host,ticket,admission:{host,ticket,time:0}};
}
test('Y& emits branch-specific append scopes with authored scaffold labels',()=>{
  const score=compile('Y738&(G234(s110)|S432(n2))');
  assert.deepEqual(score.diagnostics,[]);
  assert.deepEqual(score.mutations!.map(r=>[r.hybrid!.regime,r.hybrid!.operator,r.mode]),[[0,'G','accumulate'],[1,'S','accumulate']]);
  assert.ok(score.hybrids![0].agent);
  assert.ok(compile('aa=Y&(s110|t220) (aa)2').diagnostics.length);
  assert.ok(compile('Y(Y&(s110|t220)|a330)').diagnostics.length);
});
test('existing append validation preserves IDs and musical data across early-branch insertions',()=>{
  const {score,region,host,ticket,admission}=setup();
  const checked=validateAccretion(source,region,addition,3181,12,admission);assert.ok(checked.ok);
  const after=compile(checked.source),music=eventData(after);
  for(const [i,event]of score.events.entries())assert.deepEqual(music[after.events.findIndex(e=>e.id===event.id)],eventData(score)[i]);
  assert.deepEqual(checked.addedIds,[1000001]);
  assert.equal(host.inspect().processes[0].graph.revision,0,'validation does not commit');
  assert.equal(host.commit(ticket,source,checked.source,3181,0,addition,checked.addedIds),undefined);
  const log=host.inspect();assert.equal(log.processes[0].graph.revision,1);assert.equal(log.records[0].parent,'root');assert.deepEqual(log.records[0].events,[1000001]);
});
test('a host ticket is mandatory and cannot be forged or moved to another branch',()=>{
  const {region,admission,ticket}=setup();
  assert.equal(validateAccretion(source,region,addition,3181).ok,false);
  const forged={...admission,ticket:{...ticket}};
  assert.equal(validateAccretion(source,region,addition,3181,12,forged).ok,false);
  assert.equal(validateAccretion(source,{...region,hybrid:{...region.hybrid!,regime:1}},addition,3181,12,admission).ok,false);
});
test('inactive regimes are excluded from selection and reject delayed responses',()=>{
  const {score,region,host,ticket}=setup();
  assert.equal(hybridRegionActive(score,region,0),true);
  assert.equal(hybridRegionActive(score,score.mutations![1],0),false);
  assert.equal(hybridRegionActive(score,region,.5),false);
  assert.equal(hybridRegionActive(score,score.mutations![1],.5),true);
  assert.equal(hybridRegionActive(score,region,4),false);
  assert.equal(host.check(ticket,source,3181,.5),'inactive-regime');
  assert.equal(host.inspect().processes[0].graph.revision,0);
});
test('leaving and re-entering a regime does not resurrect an old request',()=>{
  const {host,ticket}=setup();
  // At 2.5 s the autonomous stimulus is back in regime 0, but its epoch changed.
  assert.equal(hybridRegionActive(compile(source),compile(source).mutations![0],2.5),true);
  assert.equal(host.check(ticket,source,3181,2.5),'inactive-regime');
});
test('accepted lineage persists through a regime change and is immutable',()=>{
  const {region,host,ticket,admission}=setup();
  const first=validateAccretion(source,region,addition,3181,12,admission);assert.ok(first.ok);
  host.commit(ticket,source,first.source,3181,0,addition,first.addedIds);
  const beforeGraph=host.inspect().processes[0].graph;
  const score=compile(first.source),secondRegion=score.mutations![1];
  const next=host.begin(first.source,3181,score,secondRegion,.5);
  assert.equal(next.parent,'n1');assert.equal(next.revision,1);
  const secondCode="q330v0.5e0'1",second=validateAccretion(first.source,secondRegion,secondCode,3181,12,{host,ticket:next,time:.5});assert.ok(second.ok);
  assert.equal(host.commit(next,first.source,second.source,3181,.5,secondCode,second.addedIds),undefined);
  const graph=host.inspect().processes[0].graph;
  assert.deepEqual(graph.nodes.map(n=>n.parent),[null,'root','n1']);assert.equal(beforeGraph.nodes.length,2);
  assert.throws(()=>{(graph.nodes[1] as {parent:string}).parent='unknown';});
  assert.deepEqual(host.inspect().records.map(r=>r.regime),[0,1]);
});
test('node, depth and per-tick rails remain host-owned and fail atomically',()=>{
  const bounded=setup({...defaultRails(),maxNodes:1});
  assert.equal(bounded.host.check(bounded.ticket,source,3181,0),'node-budget');
  assert.equal(bounded.host.inspect().processes[0].graph.nodes.length,1);
  const depth=setup({...defaultRails(),maxDepth:1,maxPerTick:1});
  const first=validateAccretion(source,depth.region,addition,3181,12,depth.admission);assert.ok(first.ok);
  depth.host.commit(depth.ticket,source,first.source,3181,0,addition);
  const next=depth.host.begin(first.source,3181,compile(first.source),compile(first.source).mutations![0],0);
  assert.equal(next.parent,'root');assert.equal(depth.host.check(next,first.source,3181,0),'tick-budget');
  assert.equal(depth.host.inspect().processes[0].graph.revision,1);
});
test('source, seed and revision changes invalidate outstanding proposals',()=>{
  const {host,ticket,region,admission}=setup();
  assert.equal(host.check(ticket,source+' ',3181,0),'stale-source');
  assert.equal(host.check(ticket,source,999,0),'stale-source');
  const checked=validateAccretion(source,region,addition,3181,12,admission);assert.ok(checked.ok);
  const other=host.begin(source,3181,compile(source),region,0);
  host.commit(ticket,source,checked.source,3181,0,addition);
  assert.equal(host.check(other,checked.source,3181,0),'stale-source');
  const oldRun=ticket.run;host.reset();host.reject(ticket,0,'cancelled-after-restart');
  assert.notEqual(host.inspect().run,oldRun);assert.equal(host.inspect().records[0].run,oldRun);
});
test('growth rewrites, escaping scopes, duplicate descendants and extra agents are rejected',()=>{
  for(const bad of ["G234(s330v0.5'1)","Y(s330|a440)","s330v0.5'1 &", "s110v0.5e0'4", "s330v0.5'1 | a440'1", "ss=(s330'1) ss"]){
    const {region,admission}=setup();
    assert.equal(validateAccretion(source,region,bad,3181,12,admission).ok,false,bad);
  }
});
test('future-window validation checks protected music at the actual cycle and origin',()=>{
  const {region,host,ticket}=setup();
  const checked=validateAccretion(source,region,addition,3181,12,{host,ticket,time:.01,cycle:2,elapsed:.01});
  assert.ok(checked.ok);
  assert.match(hybridBrief(ticket),/Return only/);assert.match(hybridBrief(ticket),/parent root/);
});
test('Hybrid examples are a systems peer category; Y/emergent/SubFilterSwitch Loop on, continuous/NRT Loop off',()=>{
  const studies=presets.filter(p=>p.file?.startsWith('hybrid-systems/'));
  assert.equal(studies.length,10);
  const loopOff=new Set(['hybrid-systems/05-Continuous-threshold.syn','hybrid-systems/06-NRT-listening-stages.syn']);
  for(const p of studies){
    assert.equal(p.category,'Hybrid systems');
    assert.equal(p.group,undefined);
    assert.equal(p.loop,!loopOff.has(p.file!));
    assert.deepEqual(compile(p.code).diagnostics,[]);
  }
  const unitary=studies.find(p=>p.file==='hybrid-systems/08-SubFilterSwitch.syn')!;
  assert.match(unitary.code,/d\.12g\.55/);
  assert.match(unitary.code,/cleanclip\(\$switched/);
  assert.match(unitary.code,/r9,0\.85,0\.30,0\.7f7000/);assert.match(unitary.code,/l\.152/);
});
test('accepted additions preserve the original G/S node identities, parents and positions',()=>{
  const source="Y550&(G234(s110v1e0'0.1)|S432(t220v1e0'0.1))",before=compile(source);
  const region=before.mutations![1],host=new HybridAgentHost(),ticket=host.begin(source,3181,before,region,.5);
  const checked=validateAccretion(source,region,"a330v0.5e0'0.5",3181,12,{host,ticket,time:.5});assert.ok(checked.ok);
  const after=compile(checked.source);
  for(const e of before.events){const same=after.events.find(n=>n.id===e.id)!;assert.deepEqual(same.node,e.node);assert.equal(same.growthInstance,e.growthInstance);}
  assert.ok(before.events.some(e=>e.node?.parent!==null&&e.node?.parent!==undefined));
});
