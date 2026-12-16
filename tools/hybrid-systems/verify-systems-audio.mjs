// Compare identical musical source with and without Systems. No gain edits.
import assert from 'node:assert/strict';
import {writeFileSync} from 'node:fs';
import {withBrowser} from '../fulldome/browser.mjs';
await withBrowser(async({evaluate,errors})=>{
 const result=await evaluate(`(async()=>{
 const {compile}=await import('/src/core/parser.ts'),{AudioEngine}=await import('/src/audio/engine.ts');
 const original=await(await fetch('/library/hybrid-systems/08-SubFilterSwitch.syn')).text();
 const source=original.replace(/'48\\b/g,"'6"),score=compile(source),plain=compile(source.replace(/^!vsystems$/m,'!vc'));
 if(score.diagnostics.length||plain.diagnostics.length)throw Error(JSON.stringify([score.diagnostics,plain.diagnostics]));
 const a=await new AudioEngine().render(score,false),b=await new AudioEngine().render(plain,false),repeat=await new AudioEngine().render(plain,false);
 let maxError=0,baselineRepeatError=0,peak=0,invalid=0;
 for(let c=0;c<a.buffer.numberOfChannels;c++){const x=a.buffer.getChannelData(c),y=b.buffer.getChannelData(c),z=repeat.buffer.getChannelData(c);for(let i=0;i<x.length;i++){maxError=Math.max(maxError,Math.abs(x[i]-y[i]));baselineRepeatError=Math.max(baselineRepeatError,Math.abs(z[i]-y[i]));peak=Math.max(peak,Math.abs(x[i]));if(!Number.isFinite(x[i]))invalid++;}}
 return {probes:score.signalPlot?.traces.length,frames:a.buffer.length,rate:a.buffer.sampleRate,maxError,baselineRepeatError,peak,invalid};
 })()`);
 console.log(JSON.stringify(result,null,2));assert.equal(result.probes,4);assert.ok(result.maxError<1e-6);assert.equal(result.invalid,0);assert.deepEqual(errors,[]);
 writeFileSync('papers/hybrid-scores/results/2026-12-16-systems-audio-cost.json',JSON.stringify(result,null,2)+'\n');
});
