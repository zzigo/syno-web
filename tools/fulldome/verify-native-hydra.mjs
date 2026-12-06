// SPDX-License-Identifier: 0BSD
import assert from 'node:assert/strict';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {withBrowser} from './browser.mjs';
await withBrowser(async({evaluate,send,frameBytes,errors,url})=>{
 const output=new URL('../../output/native-hydra/',import.meta.url);await mkdir(output,{recursive:true});
 const seed=await readFile(new URL('../../library/visuals/18-Native-Hydra-seed.syn',import.meta.url),'utf8');
 const checks=await evaluate(`(async()=>{
  const {compile}=await import('/src/core/parser.ts'),{NativeVisualTexture}=await import('/src/visuals/native-texture.ts'),{NativeVisualMaster}=await import('/src/visuals/native-master.ts');
  const host=document.createElement('div');document.body.append(host);const plain=compile("v[p.07x.2y-.4v6'4]");
  const wired=compile("v[p.07x.2y-.4v6'4] h[src(v).out()]");const input=new NativeVisualTexture(128);input.render(plain.visual,0,3181);
  const master=new NativeVisualMaster(128,host);await master.prepare(wired);master.renderFrame(wired,0,30);
  const copy=document.createElement('canvas');copy.width=copy.height=128;const ctx=copy.getContext('2d');ctx.drawImage(input.canvas,0,0);const a=ctx.getImageData(0,0,128,128).data;ctx.drawImage(master.canvas,0,0);const b=ctx.getImageData(0,0,128,128).data;
  let identityError=0,identityPeak=0;for(let i=0;i<a.length;i+=4){identityError=Math.max(identityError,Math.abs(a[i]-b[i]));identityPeak=Math.max(identityPeak,b[i]);}
  const score=compile(${JSON.stringify(seed)});await master.prepare(score);for(let i=0;i<=60;i++)master.renderFrame(score,i,30);
  const sequential=master.canvas.toDataURL();ctx.drawImage(master.canvas,0,0);const pixels=ctx.getImageData(0,0,128,128).data;let feedbackPeak=0;for(let i=0;i<pixels.length;i+=4)feedbackPeak=Math.max(feedbackPeak,pixels[i]);
  input.render(score.visual,2,score.seed);ctx.drawImage(input.canvas,0,0);const raw=ctx.getImageData(0,0,128,128).data;let nativePeak=0;for(let i=0;i<raw.length;i+=4)nativePeak=Math.max(nativePeak,raw[i]);
  const first=master.render(score,1,30,3);let result=first;while(!result.ready)result=master.render(score,1,30,3);while(!(result=master.render(score,2,30,8)).ready){}
  const replayEqual=master.canvas.toDataURL()===sequential;master.render(score,2,30,8);const pausedEqual=master.canvas.toDataURL()===sequential;
  master.dispose();input.dispose();host.remove();return {identityError,identityPeak,feedbackPeak,nativePeak,replayEqual,pausedEqual,boundedFirstFrame:first.frame};
 })()`);assert.ok(checks.identityError<=1,JSON.stringify(checks));assert.ok(checks.identityPeak>100);assert.ok(checks.feedbackPeak>10);assert.equal(checks.nativePeak,0);assert.ok(checks.replayEqual);assert.ok(checks.pausedEqual);assert.equal(checks.boundedFirstFrame,2);
 const meta=await evaluate(`synoDome.load(${JSON.stringify(seed)},{size:256,fps:30,duration:4})`);assert.equal(meta.visualPipeline,'native→Hydra');assert.equal(meta.feedbackStepSeconds,1/30);
 for(let i=0;i<=60;i++){const png=await frameBytes(i);if([0,15,60].includes(i))await writeFile(new URL(`frame-${i}.png`,output),png);}
 await evaluate('synoDome.audio()');assert.equal((await evaluate('synoDome.metadata()')).audioFrames,192000);
 await send('Page.navigate',{url:new URL('/',url).href});
 await evaluate(`new Promise((resolve,reject)=>{let n=0;const check=()=>{if(document.querySelector('.cm-editor'))resolve(true);else if(n++>200)reject(Error('Editor did not load'));else setTimeout(check,50)};check()})`);
 const orbit=await readFile(new URL('../../library/visuals/17-Native-Hydra-feedback.syn',import.meta.url),'utf8');
 await evaluate(`(async()=>{const {replaceSource}=await import('/src/state.svelte.ts');replaceSource(${JSON.stringify(orbit)},'Native · Hydra feedback orbit');})()`);
 await evaluate(`new Promise((resolve,reject)=>{let n=0;const check=()=>{if(document.querySelector('.visual-surface .pipeline'))resolve(true);else if(n++>200)reject(Error('WORLD native/Hydra bridge did not open'));else setTimeout(check,50)};check()})`);
 await evaluate(`(()=>{const fps=document.querySelector('[aria-label="Preview frame rate"]');fps.selectedIndex=0;fps.dispatchEvent(new Event('change',{bubbles:true}));const range=document.querySelector('.visual-surface input');range.value='1';range.dispatchEvent(new Event('input',{bubbles:true}));})()`);
 await evaluate(`new Promise((resolve,reject)=>{let n=0;const check=()=>{const error=document.querySelector('.visual-surface .error');if(error)reject(Error(error.textContent));else if(!document.querySelector('.visual-surface .pipeline')?.textContent.includes('Rebuilding')&&n>5)resolve(true);else if(n++>400)reject(Error('Feedback replay did not finish'));else setTimeout(check,50)};check()})`);
 const desktop=await send('Page.captureScreenshot',{format:'png'});await writeFile(new URL('desktop.png',output),Buffer.from(desktop.data,'base64'));
 const independence=await evaluate(`(async()=>{const buttons=[...document.querySelectorAll('.visual-surface button')],settle=()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));buttons.find(b=>b.textContent==='Master').click();await settle();const canvas=document.querySelector('.visual-surface canvas.master'),before=canvas.toDataURL();buttons.find(b=>b.textContent==='Dome').click();await settle();const seat=document.querySelector('[aria-label="Spectator seat"]');seat.selectedIndex=1;seat.dispatchEvent(new Event('change',{bubbles:true}));await settle();buttons.find(b=>b.textContent==='Master').click();await settle();return before===canvas.toDataURL();})()`);assert.ok(independence);
 await send('Emulation.setDeviceMetricsOverride',{width:380,height:740,deviceScaleFactor:1,mobile:true});await evaluate('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))');
 const mobile=await evaluate('({width:innerWidth,scrollWidth:document.documentElement.scrollWidth,error:document.querySelector(".visual-surface .error")?.textContent})');assert.ok(mobile.scrollWidth<=mobile.width);assert.ok(!mobile.error);
 const shot=await send('Page.captureScreenshot',{format:'png'});await writeFile(new URL('mobile.png',output),Buffer.from(shot.data,'base64'));
 assert.deepEqual(errors,[]);const result={pass:true,checks,meta,independence,mobile};await writeFile(new URL('verification.json',output),JSON.stringify(result,null,2));console.log(JSON.stringify(result,null,2));
});
