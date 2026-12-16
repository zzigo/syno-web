// SPDX-License-Identifier: 0BSD
// Real scheduler and worklets. A DC living signal must stay audible up to its gate.
import assert from 'node:assert/strict';
import {writeFileSync} from 'node:fs';
import {withBrowser} from '../fulldome/browser.mjs';
await withBrowser(async({evaluate,errors})=>{
  const result=await evaluate(`(async()=>{
    const {compile}=await import('/src/core/parser.ts');
    const {AudioEngine}=await import('/src/audio/engine.ts');
    const engine=new AudioEngine();engine.loop=true;
    await engine.start(compile("$steady=[=.5]\\ns0v0:[=$steady],1e0'0.5",3181));
    const ctx=engine.context,at=engine.startedAt;
    const url=URL.createObjectURL(new Blob([
      "class Probe extends AudioWorkletProcessor{process(i,o){let s=0,n=0;for(const x of i[0]??[])for(const v of x){s+=v*v;n++}this.port.postMessage([currentTime,n?Math.sqrt(s/n):0]);return true}}registerProcessor('syno-lifecycle-probe',Probe)"
    ],{type:'text/javascript'}));
    await ctx.audioWorklet.addModule(url);URL.revokeObjectURL(url);
    const probe=new AudioWorkletNode(ctx,'syno-lifecycle-probe'),samples=[];
    probe.port.onmessage=e=>samples.push(e.data);
    engine.graph.connect(probe).connect(ctx.destination);
    await new Promise(resolve=>setTimeout(resolve,2250));
    const playing=engine.running,error=engine.lastError;
    engine.stop();probe.disconnect();await engine.dispose();
    const cycles=[];
    for(let cycle=1;cycle<=3;cycle++){
      const rows=samples.map(([t,rms])=>({phase:t-at-.5*cycle,rms}))
        .filter(r=>r.phase>=.08&&r.phase<.47);
      cycles.push({cycle,count:rows.length,min:Math.min(...rows.map(r=>r.rms)),
        max:Math.max(...rows.map(r=>r.rms)),silent:rows.filter(r=>r.rms<.001).length});
    }
    return {playing,error,cycles};
  })()`);
  console.log(JSON.stringify(result,null,2));
  const output=process.argv[2];if(output)writeFileSync(output,JSON.stringify({date:'2026-12-16',...result},null,2)+'\n');
  assert.ok(result.playing&&!result.error);
  for(const cycle of result.cycles){assert.ok(cycle.count>50);assert.equal(cycle.silent,0);}
  assert.deepEqual(errors,[]);
});
