import assert from 'node:assert/strict';
import {writeFileSync} from 'node:fs';
import {withBrowser} from '../fulldome/browser.mjs';
await withBrowser(async({evaluate,send,errors})=>{
 await send('Emulation.setDeviceMetricsOverride',{width:600,height:820,deviceScaleFactor:1,mobile:false});
 const result=await evaluate(`(async()=>{
  await import('/src/style.css');
  const {compile}=await import('/src/core/parser.ts');
  const {setViewMessage}=await import('/src/core/visualization.ts');
  const {session,engine,replaceSource}=await import('/src/state.svelte.ts');
  const {mount,unmount}=await import('/node_modules/.vite/deps/svelte.js');
  const Growth=(await import('/src/components/Growth.svelte')).default;
  const original=await(await fetch('/library/hybrid-systems/08-SubFilterSwitch.syn')).text();
  const source=setViewMessage(original,'systems',compile(original).viewMessages),score=compile(source);
  if(score.diagnostics.length)throw Error(JSON.stringify(score.diagnostics));
  replaceSource(source);await engine.start(score);session.playing=true;session.applied=score;
  const target=document.createElement('div');target.style.cssText='position:fixed;inset:0';document.body.append(target);
  const view=mount(Growth,{target});
  await new Promise(r=>setTimeout(r,2200));
  const canvas=target.querySelector('canvas'),data=JSON.parse(canvas.dataset.systems);
  const snapshot={...data,formulas:score.livingSignals.length,plots:engine.signalPlots.length,error:engine.lastError,hybrids:score.hybrids?.length??0};
  window.networkCleanup=async()=>{await unmount(view);engine.stop();session.playing=false;target.remove();await engine.dispose();};
  return snapshot;
 })()`);
 console.log(JSON.stringify(result,null,2));assert.equal(result.kind,'network');assert.ok(result.nodes>25&&result.edges>30&&result.observed>0);assert.equal(result.hybrids,0);assert.equal(result.error,'');assert.deepEqual(errors,[]);
 const image=await send('Page.captureScreenshot',{format:'png'});writeFileSync('/tmp/syno-systems/subfilter-network.png',Buffer.from(image.data,'base64'));
 await evaluate('window.networkCleanup()');
 writeFileSync('papers/hybrid-scores/results/2026-12-16-system-network.json',JSON.stringify(result,null,2)+'\n');
});
