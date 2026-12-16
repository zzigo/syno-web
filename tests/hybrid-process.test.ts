import test from 'node:test';
import assert from 'node:assert/strict';
import {HybridProcess,hybridWindow} from '../src/core/hybrid-process';
import {hybridConfig} from '../src/core/hybrid-systems';
import {defaultRails,type Scaffold,type GrowthIntent} from '../src/core/growth-rails';
import {rampValueAt} from '../src/core/curves';

const scaffold:Scaffold={root:{id:'root',parent:null,depth:0,operator:'G'},regimes:{0:['G'],1:['S']}};
const intent:GrowthIntent={revision:0,regime:0,kind:'branching',parent:'root',id:'a',operator:'G'};
test('one host owns context, clock, immutable policy and a replayable growth log',()=>{
  const run=()=>{
    const p=new HybridProcess(hybridConfig([9,5,0]),{scaffold,rails:defaultRails()});
    const root=p.inspectGrowth()!;
    assert.equal(p.propose(intent).accepted,true);
    const parent=p.inspectGrowth()!;
    assert.equal(p.propose(intent).reason,'stale-revision');
    assert.equal(p.inspectGrowth(),parent);
    p.advanceTo(20,()=>1);
    assert.equal(p.inspect().q,1);
    assert.equal(p.propose({...intent,revision:1,id:'b'}).reason,'inactive-regime');
    assert.equal(p.inspectGrowth(),parent);
    assert.equal(p.propose({...intent,revision:1,regime:1,id:'b',parent:'a',operator:'S'}).accepted,true);
    assert.equal(root.nodes.length,1);
    assert.deepEqual(p.inspectGrowth()!.nodes.map(n=>n.parent),[null,'root','a']);
    return {state:p.inspect(),graph:p.inspectGrowth(),history:p.history()};
  };
  assert.deepEqual(run(),run());
});
test('readers and callers cannot mutate state, inherited policy or accepted genealogy',()=>{
  const rails=defaultRails(),source={root:{...scaffold.root},regimes:{0:['G'],1:['S']}};
  const p=new HybridProcess(hybridConfig(),{scaffold:source,rails});
  (rails as {maxNodes:number}).maxNodes=0;source.regimes[0].push('S');
  assert.equal(p.rails!.maxNodes,128);
  assert.deepEqual(p.scaffold!.regimes[0],['G']);
  assert.throws(()=>{(p.inspect().weights as number[])[0]=0;});
  assert.throws(()=>{(p.inspectGrowth()!.nodes[0] as {id:string}).id='intruder';});
  const before=p.inspect();
  assert.equal(p.inspect(),before);assert.equal(p.inspect(),before);
  assert.throws(()=>p.step(NaN));assert.equal(p.inspect(),before);
  assert.throws(()=>p.advanceTo(-1));assert.equal(p.inspect(),before);
  assert.throws(()=>p.advanceTo(1_000_001));assert.equal(p.inspect(),before);
  p.propose(intent);p.step();p.reset();
  assert.equal(p.inspect().tick,0);assert.equal(p.inspectGrowth()!.revision,0);assert.equal(p.history().length,0);
});
test('a rejected intent consumes no per-tick capacity and cannot rewrite a parent',()=>{
  const p=new HybridProcess(hybridConfig(),{scaffold,rails:{...defaultRails(),maxPerTick:1}});
  assert.equal(p.propose({...intent,operator:'S'}).reason,'operator');
  assert.equal(p.propose(intent).accepted,true);
  assert.equal(p.propose({...intent,revision:1,id:'b'}).reason,'tick-budget');
  p.step(0);
  assert.equal(p.propose({...intent,revision:1,id:'b'}).accepted,true);
});
test('identical probes after different histories retain different adaptive thresholds',()=>{
  const high=new HybridProcess(hybridConfig([5,5,9])),low=new HybridProcess(hybridConfig([5,5,9]));
  high.advanceTo(2000,()=>.9);low.advanceTo(2000,()=>.1);
  const a=high.step(.5),b=low.step(.5);
  assert.equal(a.x,b.x);assert.ok(a.theta>b.theta+.5);assert.notEqual(a.q,b.q);
});
test('successive and fractional transport windows agree with one uninterrupted trace',()=>{
  const config=hybridConfig([7,3,8]);
  const whole=hybridWindow(config,0,6.123),left=hybridWindow(config,0,2.345),right=hybridWindow(config,2.345,3.778);
  for(let q=0;q<2;q++){
    assert.ok(Math.abs(left.ramps[q].end-right.ramps[q].start)<1e-12);
    for(const t of [0,.005,.9,2.3,3.778])assert.ok(Math.abs(rampValueAt(right.ramps[q],t)-rampValueAt(whole.ramps[q],t+2.345))<1e-10);
  }
  assert.deepEqual(whole.end,right.end);
  for(const t of [0,.7,1.999,4.111,6.123])assert.ok(Math.abs(whole.ramps.reduce((sum,r)=>sum+rampValueAt(r,t),0)-9)<1e-12);
  assert.throws(()=>hybridWindow(config,0,121));assert.throws(()=>hybridWindow(config,0,Infinity));
});
