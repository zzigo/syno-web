// SPDX-License-Identifier: 0BSD
// A last-sample impulse must survive the limiter's 20 ms latency.
import assert from 'node:assert/strict';
import {writeFileSync} from 'node:fs';
import {withBrowser} from '../fulldome/browser.mjs';
await withBrowser(async({evaluate,errors})=>{
  const result=await evaluate(`(async()=>{
    const {compile}=await import('/src/core/parser.ts');
    const {ensureFreeverb}=await import('/src/audio/freeverb.ts');
    const {createOutputBus}=await import('/src/audio/output-bus.ts');
    const score=compile("{s0v1e0'0.1}l.95");
    if(score.diagnostics.length)throw Error(JSON.stringify(score.diagnostics));
    const bus=score.outputBuses[0],rate=48000;
    const ctx=new OfflineAudioContext(2,9600,rate);
    await ensureFreeverb(ctx);
    const graph=createOutputBus(ctx,bus,0,ctx.destination,()=>{throw Error('Unexpected convolver')});
    const src=ctx.createBufferSource();src.buffer=ctx.createBuffer(1,4800,rate);
    src.buffer.getChannelData(0)[4799]=.5;
    src.connect(graph.input);src.start();
    const output=await ctx.startRendering();graph.dispose();
    const samples=output.getChannelData(0),found=[];
    for(let i=0;i<samples.length;i++)if(samples[i]!==0)found.push([i,samples[i]]);
    return {tail:bus.tail,rate,impulse:4799,found};
  })()`);
  console.log(JSON.stringify(result,null,2));
  assert.equal(result.tail,.02);
  assert.equal(result.found.length,1);
  assert.equal(result.found[0][0],result.impulse+.02*result.rate);
  assert.equal(result.found[0][1],.5);
  assert.deepEqual(errors,[]);
  const output=process.argv[2];if(output)writeFileSync(output,JSON.stringify({date:'2026-12-16',...result},null,2)+'\n');
});
