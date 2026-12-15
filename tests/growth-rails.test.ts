import test from 'node:test';
import assert from 'node:assert/strict';
import {admitGrowth,defaultRails,initialGrowth,type Scaffold,type GrowthIntent} from '../src/core/growth-rails';
const scaffold:Scaffold={root:{id:'root',parent:null,depth:0,operator:'G'},regimes:{0:['G'],1:['S']}};
const intent:GrowthIntent={revision:0,regime:0,kind:'branching',parent:'root',id:'a',operator:'G'};
test('transaction preserves ancestry and does not mutate previous graph',()=>{
  const graph=initialGrowth(scaffold),a=admitGrowth(scaffold,defaultRails(),graph,intent,0,0);
  assert.equal(a.ok,true);assert.equal(graph.nodes.length,1);
  if(a.ok){assert.equal(a.graph.nodes.length,2);assert.equal(a.graph.nodes[1].parent,'root');assert.equal(a.graph.revision,1);}
});
test('host context and rails reject unauthorized proposals atomically',()=>{
  const g=initialGrowth(scaffold),r=defaultRails();
  for(const [p,regime] of [[{...intent,revision:9},0],[{...intent,operator:'S'},0],[intent,1],[{...intent,parent:'unknown'},0],[{...intent,id:'root'},0]] as const){
    const a=admitGrowth(scaffold,r,g,p,regime,0);assert.equal(a.ok,false);assert.equal(a.graph,g);
  }
  const a=admitGrowth(scaffold,{...r,maxNodes:1},g,intent,0,0);assert.equal(a.ok,false);assert.equal(a.graph,g);
});
test('regime transition changes permitted operators without erasing lineage',()=>{
  const a=admitGrowth(scaffold,defaultRails(),initialGrowth(scaffold),intent,0,0);
  assert.ok(a.ok);
  const b=admitGrowth(scaffold,defaultRails(),a.graph,{...intent,revision:1,regime:1,parent:'a',id:'b',operator:'S'},1,1);
  assert.ok(b.ok);assert.equal(b.graph.nodes.length,3);assert.equal(b.graph.nodes[2].parent,'a');
});
test('clonal policy preserves parent operator',()=>{
  const g=initialGrowth(scaffold);
  const a=admitGrowth(scaffold,defaultRails(),g,{...intent,kind:'clonal',regime:1,operator:'S'},1,0);
  assert.equal(a.ok,false);
});
