import test from 'node:test';
import assert from 'node:assert/strict';
import {hybridConfig,initHybrid,stepHybrid,autonomousStimulus,growthAllowed} from '../src/core/hybrid-systems';

test('Y defaults, deterministic trace and convex mixing',()=>{
  const c=hybridConfig();
  const run=()=>{let s=initHybrid(c);const states=[];
    for(let i=0;i<3000;i++){s=stepHybrid(c,s,autonomousStimulus(i,c.dt));states.push(s);}
    return states;
  };
  const a=run();assert.deepEqual(a,run());
  assert.ok(a.some(s=>s.edge===1));assert.ok(a.some(s=>s.edge===-1));
  for(const s of a){
    assert.ok(s.weights.every(w=>w>=0&&w<=1));
    assert.ok(Math.abs(s.weights.reduce((a,b)=>a+b,0)-1)<1e-10);
  }
});
test('history changes the threshold; zero plasticity fixes it',()=>{
  const a=hybridConfig([5,5,5]),b=hybridConfig([5,5,0]);
  let x=initHybrid(a),y=initHybrid(b);
  for(let i=0;i<2000;i++){x=stepHybrid(a,x,.9);y=stepHybrid(b,y,.9);}
  assert.ok(x.theta>.6);assert.equal(y.theta,.5);
});
test('hysteresis and refractory period prevent immediate reversal',()=>{
  const c=hybridConfig([5,5,0]);let s=initHybrid(c);
  for(let i=0;i<20;i++) s=stepHybrid(c,s,1);
  assert.equal(s.q,1);
  for(let i=0;i<20;i++) s=stepHybrid(c,s,.5);
  assert.equal(s.q,1);
  s=stepHybrid(c,s,0);assert.equal(s.q,0);
  s=stepHybrid(c,s,1);assert.equal(s.q,0);
});
test('multiple regimes transition to adjacent states only',()=>{
  const c=hybridConfig([9,5,0],4);let s=initHybrid(c);
  for(let i=0;i<100;i++){
    const old=s.q;s=stepHybrid(c,s,1);assert.ok(Math.abs(s.q-old)<=1);
  }
  assert.equal(s.q,3);
});
test('growth is admissible only within parent, regime and budget rails',()=>{
  const b={maxNodes:16,maxDepth:3,maxPerTick:2};
  const f={nodes:8,acceptedThisTick:1,activeRegime:1,parents:new Map([['root',0]])};
  const p={parent:'root',depth:1,nodes:2,regime:1};
  assert.equal(growthAllowed(b,f,p),true);
  for(const bad of [{...p,parent:'other'},{...p,depth:3},{...p,nodes:9},{...p,regime:0},{...p,nodes:NaN}])
    assert.equal(growthAllowed(b,f,bad),false);
  assert.equal(growthAllowed(b,{...f,acceptedThisTick:2},p),false);
});
test('invalid inputs are rejected',()=>{
  assert.throws(()=>hybridConfig([10,5,5]));
  const c=hybridConfig();assert.throws(()=>stepHybrid(c,initHybrid(c),NaN));
});
