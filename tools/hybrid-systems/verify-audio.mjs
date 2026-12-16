// SPDX-License-Identifier: 0BSD
// Existing Chrome/Vite verification harness; no second renderer or audio engine.
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {withBrowser} from '../fulldome/browser.mjs';
await withBrowser(async({evaluate,errors})=>{
  const result=await evaluate(`(async()=>{
    const {compile}=await import('/src/core/parser.ts');
    const {AudioEngine}=await import('/src/audio/engine.ts');
    const source="Y738(s110p-1e0'6 | t220p1e0'6)",score=compile(source,3181);
    if(score.diagnostics.length)throw Error(JSON.stringify(score.diagnostics));
    const engine=new AudioEngine();
    const a=await engine.render(score,false,.6),b=await engine.render(compile(source,3181),false,.6);
    let maxError=0,peak=0,nonfinite=0;
    const energy=[];
    for(let channel=0;channel<2;channel++){
      const x=a.buffer.getChannelData(channel),y=b.buffer.getChannelData(channel);
      for(let i=0;i<x.length;i++){maxError=Math.max(maxError,Math.abs(x[i]-y[i]));peak=Math.max(peak,Math.abs(x[i]));if(!Number.isFinite(x[i]))nonfinite++;}
      energy.push(Array.from({length:6},(_,second)=>{let sum=0;for(let i=second*48000;i<(second+1)*48000;i++)sum+=x[i]*x[i];return Math.sqrt(sum/48000);}));
    }
    engine.loop=true;
    // Two short loops test the production scheduler's elapsed-time recompilation.
    const short=compile("Y738(s110e0'0.4|t220e0'0.4)");
    await engine.start(short);
    for(let i=0;i<320&&(engine.currentScore?.hybrids?.[0]?.window.start.tick??0)<40;i++)await new Promise(r=>setTimeout(r,25));
    const current=engine.currentScore;
    const live={running:engine.running,initialTick:current?.hybrids?.[0]?.window.start.tick,error:engine.lastError};
    engine.stop();await engine.dispose();
    const {replaceSource}=await import('/src/state.svelte.ts'),{mount,unmount,tick}=await import('/node_modules/.vite/deps/svelte.js');
    const Events=(await import('/src/components/Events.svelte')).default;
    replaceSource(source,'Hybrid inspection');
    const target=document.createElement('div');target.style.cssText='width:380px;max-width:380px';document.body.append(target);
    const view=mount(Events,{target});await tick();
    const details=target.querySelector('.hybrid-inspection');details.open=true;
    const inspection={visible:details.textContent.includes('memorySeconds')&&details.textContent.includes('theta'),width:target.clientWidth,scrollWidth:target.scrollWidth};
    await unmount(view);target.remove();
    return {source,seed:3181,sampleRate:a.buffer.sampleRate,frames:a.buffer.length,channels:a.buffer.numberOfChannels,maxError,peak,nonfinite,energy,live,inspection};
  })()`);
  console.log(JSON.stringify(result,null,2));
  assert.equal(result.maxError,0);assert.equal(result.nonfinite,0);assert.ok(result.peak>0&&result.peak<1);
  assert.ok(result.energy[0].some((x,i)=>Math.abs(x-result.energy[1][i])>.01));
  assert.ok(result.live.running);assert.ok(result.live.initialTick>=40);assert.equal(result.live.error,'');
  assert.ok(result.inspection.visible);assert.ok(result.inspection.scrollWidth<=result.inspection.width);
  assert.deepEqual(errors,[]);
  const output=new URL('../../papers/hybrid-scores/results/',import.meta.url);await mkdir(output,{recursive:true});
  await writeFile(new URL('2026-12-16-audio.json',output),JSON.stringify({date:'2026-12-16',...result},null,2)+'\n');
  console.log(JSON.stringify(result,null,2));
});
