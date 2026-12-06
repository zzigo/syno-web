// SPDX-License-Identifier: 0BSD
import assert from 'node:assert/strict';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {withBrowser} from './browser.mjs';
await withBrowser(async({evaluate,send,errors,frameBytes,url})=>{
 const output=new URL('../../output/native-geometry/',import.meta.url);await mkdir(output,{recursive:true});
 const source=await readFile(new URL('../../library/visuals/15-Native-flash-lag.syn',import.meta.url),'utf8');
 const gpu=await evaluate(`(async()=>{
  const {compile}=await import('/src/core/parser.ts'),{NativeVisualTexture}=await import('/src/visuals/native-texture.ts');
  const renderer=new NativeVisualTexture(512),copy=document.createElement('canvas');copy.width=copy.height=512;const ctx=copy.getContext('2d');
  const pixels=(code,time=0)=>{const score=compile(code);if(score.diagnostics.length)throw Error(JSON.stringify(score.diagnostics));renderer.render(score.visual,time,score.seed);ctx.drawImage(renderer.canvas,0,0);return ctx.getImageData(0,0,512,512).data;};
  const symmetric=pixels("v[S4(p.05x.5v9'2)]"),mirrored=pixels("v[M90(p.05x-.4y.2v9'2)]"),rotated=pixels("v[R90(b.03,.12x.5v9'2)]"),reference=pixels("v[b.12,.03y.5v9'2]");
  let symmetryError=0,mirrorError=0,rotationError=0,peak=0;
  for(let y=0;y<512;y++)for(let x=0;x<512;x++){
   const i=(y*512+x)*4;peak=Math.max(peak,symmetric[i]);
   symmetryError=Math.max(symmetryError,Math.abs(symmetric[i]-symmetric[(x*512+511-y)*4]));
   mirrorError=Math.max(mirrorError,Math.abs(mirrored[i]-mirrored[(y*512+511-x)*4]));rotationError=Math.max(rotationError,Math.abs(rotated[i]-reference[i]));
  }
  const flash=compile(${JSON.stringify(source)}).visual.filter(e=>e.dur<.02);const pulse=time=>{renderer.render(flash,time,3181);ctx.drawImage(renderer.canvas,0,0);return ctx.getImageData(256,420,1,1).data[0];};
  const flashSamples=[pulse(59/60),pulse(60/60),pulse(61/60)];renderer.dispose();return {symmetryError,mirrorError,rotationError,peak,flashSamples};
 })()`);assert.ok(gpu.peak>200,JSON.stringify(gpu));assert.ok(gpu.symmetryError<=3,JSON.stringify(gpu));assert.ok(gpu.mirrorError<=3,JSON.stringify(gpu));assert.ok(gpu.rotationError<=3,JSON.stringify(gpu));assert.equal(gpu.flashSamples[0],0);assert.ok(gpu.flashSamples[1]>100);assert.equal(gpu.flashSamples[2],0);
 const meta=await evaluate(`synoDome.load(${JSON.stringify(source)},{size:512,fps:60,duration:6})`);assert.equal(meta.frames,360);
 for(let i=0;i<=61;i++){const png=await frameBytes(i);if(i>=59)await writeFile(new URL(`frame-${i}.png`,output),png);}
 await evaluate('synoDome.audio()');assert.equal((await evaluate('synoDome.metadata()')).audioFrames,288000);
 await send('Page.navigate',{url:new URL('/',url).href});
 await evaluate(`new Promise((resolve,reject)=>{let n=0;const check=()=>{if(document.querySelector('.cm-editor'))resolve(true);else if(n++>200)reject(Error('Editor did not load'));else setTimeout(check,50)};check()})`);
 await evaluate(`(async()=>{const {replaceSource}=await import('/src/state.svelte.ts');replaceSource(${JSON.stringify(source)},'Native · flash-lag alignment');})()`);
 await evaluate(`new Promise((resolve,reject)=>{let n=0;const check=()=>{if(document.querySelector('.visual-surface'))resolve(true);else if(n++>200)reject(Error('WORLD did not open'));else setTimeout(check,50)};check()})`);
 await evaluate(`new Promise(r=>setTimeout(r,500))`);
 await evaluate(`(()=>{[...document.querySelectorAll('.visual-surface button')].find(b=>b.textContent==='Master').click();const range=document.querySelector('.visual-surface input');range.value='1';range.dispatchEvent(new Event('input',{bubbles:true}));})()`);
 await evaluate('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))');
 const stepping=await evaluate(`(async()=>{const canvas=document.querySelector('.visual-surface canvas.master'),before=canvas.toDataURL();document.querySelector('[aria-label="Next preview frame"]').click();await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));const after=canvas.toDataURL();return {changed:before!==after,readout:document.querySelector('.visual-surface .timeline span').textContent};})()`);assert.ok(stepping.changed);assert.ok(stepping.readout.includes('1.017'));
 await evaluate(`document.querySelector('[aria-label="Previous preview frame"]').click()`);await evaluate('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))');
 const transport=await evaluate(`(async()=>{const {play,stop,session}=await import('/src/state.svelte.ts');session.loop=false;await play();await new Promise(r=>setTimeout(r,100));const disabled=document.querySelector('[aria-label="Next preview frame"]').disabled;stop();await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));return {disabled,enabledAfterStop:!document.querySelector('[aria-label="Next preview frame"]').disabled};})()`);assert.ok(transport.disabled);assert.ok(transport.enabledAfterStop);
 const desktop=await send('Page.captureScreenshot',{format:'png'});await writeFile(new URL('desktop.png',output),Buffer.from(desktop.data,'base64'));
 await evaluate(`(()=>{[...document.querySelectorAll('.visual-surface button')].find(b=>b.textContent==='Dome').click();})()`);await evaluate('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))');
 const dome=await send('Page.captureScreenshot',{format:'png'});await writeFile(new URL('dome.png',output),Buffer.from(dome.data,'base64'));
 await send('Emulation.setDeviceMetricsOverride',{width:380,height:740,deviceScaleFactor:1,mobile:true});await evaluate('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))');
 const mobile=await evaluate('({width:innerWidth,scrollWidth:document.documentElement.scrollWidth,error:document.querySelector(".visual-surface .error")?.textContent})');assert.ok(mobile.scrollWidth<=mobile.width);assert.ok(!mobile.error);
 const shot=await send('Page.captureScreenshot',{format:'png'});await writeFile(new URL('mobile.png',output),Buffer.from(shot.data,'base64'));
 assert.deepEqual(errors,[]);const result={pass:true,gpu,frames:meta.frames,stepping,transport,mobile};await writeFile(new URL('verification.json',output),JSON.stringify(result,null,2));console.log(JSON.stringify(result,null,2));
});
