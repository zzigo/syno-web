// SPDX-License-Identifier: 0BSD
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {withBrowser} from '../fulldome/browser.mjs';
await withBrowser(async({evaluate,errors})=>{
 const result=await evaluate(`(async()=>{
  const {compile}=await import('/src/core/parser.ts'),{AudioEngine}=await import('/src/audio/engine.ts'),{chopPeriod}=await import('/src/audio/effects.ts');
  const engine=new AudioEngine();engine.loop=false;engine.volume=0;
  await engine.start(compile("n1'4v4h4e0"));
  // Read the actual live graph before its muted master, while retaining a silent pull path.
  const ctx=engine.context,probe=ctx.createAnalyser(),silent=ctx.createGain();probe.fftSize=256;silent.gain.value=0;engine.graph.connect(probe);probe.connect(silent).connect(ctx.destination);
  const data=new Float32Array(256),period=chopPeriod(4),open=[],closed=[];
  const level=()=>{probe.getFloatTimeDomainData(data);let sum=0;for(const x of data)sum+=x*x;return Math.sqrt(sum/data.length);};
  const start=performance.now();while(engine.time<2.8&&performance.now()-start<10000){
   const t=engine.time,phase=(t%period)/period,value=level();
   if(t>.4&&phase>.15&&phase<.35)open.push(value);
   if(t>.4&&phase>.65&&phase<.85)closed.push(value);
   await new Promise(r=>setTimeout(r,10));
  }
  const mean=a=>a.reduce((sum,x)=>sum+x,0)/Math.max(1,a.length);
  const gate={state:ctx.state,time:engine.time,openSamples:open.length,closedSamples:closed.length,openRms:mean(open),closedRms:mean(closed)};
  engine.stop();
  await engine.start(compile("M?6(n1'?[0.03:0.1]eX)'4v4e0"));
  engine.graph.connect(probe);
  let peakRms=0;const wait=performance.now();while(engine.time<1.3&&performance.now()-wait<10000){peakRms=Math.max(peakRms,level());await new Promise(r=>setTimeout(r,10));}
  const cloud={time:engine.time,peakRms,droppedVoices:engine.droppedVoices};
  engine.stop();probe.disconnect();silent.disconnect();await engine.dispose();return {gate,cloud};
 })()`);
 assert.equal(result.gate.state,'running');assert.ok(result.gate.openSamples>10&&result.gate.closedSamples>10,JSON.stringify(result));
 assert.ok(result.gate.openRms>1e-4,JSON.stringify(result));assert.ok(result.gate.closedRms<result.gate.openRms*.01,JSON.stringify(result));
 assert.ok(result.cloud.time>1&&result.cloud.peakRms>1e-4,JSON.stringify(result));assert.equal(result.cloud.droppedVoices,0);
 assert.deepEqual(errors,[]);const dir=new URL('../../output/simulation-review/',import.meta.url);await mkdir(dir,{recursive:true});await writeFile(new URL('live-verification.json',dir),JSON.stringify({pass:true,...result},null,2));console.log(JSON.stringify(result,null,2));
});
