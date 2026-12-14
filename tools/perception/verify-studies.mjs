// SPDX-License-Identifier: 0BSD
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {withBrowser} from '../fulldome/browser.mjs';
await withBrowser(async({evaluate,send,url,errors,frameBytes})=>{
 const output=new URL('../../output/perception/',import.meta.url);await mkdir(output,{recursive:true});
 const gpu=await evaluate(`(async()=>{
  const {presets}=await import('/src/core/presets.ts'),{compile}=await import('/src/core/parser.ts'),{NativeVisualTexture}=await import('/src/visuals/native-texture.ts');
  const lessons=presets.filter(p=>p.file?.startsWith('perception/')),renderer=new NativeVisualTexture(512),canvas=document.createElement('canvas');canvas.width=canvas.height=512;const ctx=canvas.getContext('2d');
  const pixels=(n,t)=>{const s=compile(lessons[n-1].code);renderer.render(s.visual,t,s.seed);ctx.fillStyle='#000';ctx.fillRect(0,0,512,512);ctx.drawImage(renderer.canvas,0,0);return ctx.getImageData(0,0,512,512).data;};
  const point=(p,x,y)=>p[(Math.floor((1-y)*256)*512+Math.floor((x+1)*256))*4];
  const context=pixels(7,2),reveal=pixels(7,12),targets=[point(context,-.45,0),point(context,.45,0),point(reveal,-.275,0),point(reveal,.275,0)];
  const rest=pixels(5,13),test=pixels(5,15);let epochDifference=0,uniformMin=255,uniformMax=0;
  for(let y=190;y<230;y++)for(let x=190;x<230;x++){const i=(y*512+x)*4;epochDifference=Math.max(epochDifference,Math.abs(rest[i]-test[i]));uniformMin=Math.min(uniformMin,test[i]);uniformMax=Math.max(uniformMax,test[i]);}
  const before=pixels(8,0),peak=pixels(8,6),after=pixels(8,11.999);const range=(p,x0,x1)=>{let lo=255,hi=0;for(let x=x0;x<x1;x++){const v=p[(256*512+x)*4];lo=Math.min(lo,v);hi=Math.max(hi,v);}return {lo,hi};};
  const sweep={referenceBefore:range(before,85,185),referencePeak:range(peak,85,185),targetBefore:range(before,327,427),targetPeak:range(peak,327,427),targetAfter:range(after,327,427)};
  const orbit=pixels(2,0),returned=pixels(2,8);let returnDifference=0;for(let i=0;i<orbit.length;i+=4)returnDifference=Math.max(returnDifference,Math.abs(orbit[i]-returned[i]));
  renderer.dispose();return {targets,epochDifference,uniformMin,uniformMax,sweep,returnDifference};
 })()`);
 assert.ok(gpu.targets.every(v=>Math.abs(v-128)<=1),JSON.stringify(gpu));assert.equal(gpu.epochDifference,0);assert.equal(gpu.uniformMin,gpu.uniformMax);assert.ok(Math.abs(gpu.uniformMin-85)<=1);
 assert.deepEqual(gpu.sweep.referenceBefore,gpu.sweep.referencePeak);assert.equal(gpu.sweep.targetBefore.lo,gpu.sweep.targetBefore.hi);assert.ok(gpu.sweep.targetPeak.hi-gpu.sweep.targetPeak.lo>35);assert.ok(gpu.sweep.targetAfter.hi-gpu.sweep.targetAfter.lo<=1);assert.ok(gpu.returnDifference<=2);
 const source=await evaluate(`(async()=>{const {presets}=await import('/src/core/presets.ts');return presets.find(p=>p.file==='perception/07-Identical-targets.syn').code;})()`);
 const meta=await evaluate(`synoDome.load(${JSON.stringify(source)},{size:512,fps:60,duration:16})`);assert.equal(meta.frames,960);
 // Export through the actual final-master pipeline, not only the isolated field texture.
 await writeFile(new URL('context-master.png',output),await frameBytes(0));
 for(let start=1;start<720;start+=60)await evaluate(`(()=>{for(let i=${start};i<${Math.min(720, start+60)};i++)synoDome.frame(i);return true;})()`);
 await writeFile(new URL('reveal-master.png',output),await frameBytes(720));
 await send('Page.navigate',{url:new URL('/',url).href});
 await evaluate(`new Promise((resolve,reject)=>{let n=0;const poll=()=>{if(document.querySelector('[aria-label="Language and shortcuts"]'))resolve(true);else if(n++>300)reject(Error('App failed to load'));else setTimeout(poll,30)};poll()})`);
 await evaluate(`document.querySelector('[aria-label="Language and shortcuts"]').click()`);
 await evaluate(`new Promise((resolve,reject)=>{let n=0;const poll=()=>{if(document.querySelector('.guide'))resolve(true);else if(n++>100)reject(Error('Help failed'));else setTimeout(poll,30)};poll()})`);
 const chapter=await evaluate(`(()=>{const chapter=[...document.querySelectorAll('.help-chapter')].find(e=>e.querySelector('.chapter-title')?.textContent==='perception');if(!chapter)throw Error('Missing perception chapter');chapter.open=true;return {lessons:chapter.querySelectorAll('.help-section').length,examples:chapter.querySelectorAll('pre').length};})()`);assert.equal(chapter.lessons,16);assert.equal(chapter.examples,16);
 await evaluate(`document.querySelector('.help-mode button:last-child').click()`);await evaluate('new Promise(r=>setTimeout(r,80))');
 const columns=await evaluate(`[...document.querySelectorAll('.command-columns span')].map(e=>e.textContent)`);assert.deepEqual(columns,['command','explanation','type','where']);
 const rotation=await evaluate(`document.querySelector('[data-command="R"][data-command-domain="Visual"] .command-description').textContent`);assert.match(rotation,/Rotates/);
 await send('Emulation.setDeviceMetricsOverride',{width:380,height:800,deviceScaleFactor:1,mobile:true});await evaluate('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))');
 const mobile=await evaluate(`(()=>{const e=document.querySelector('.command-index');return {width:e.clientWidth,scrollWidth:e.scrollWidth};})()`);assert.ok(mobile.scrollWidth<=mobile.width);
 const shot=await send('Page.captureScreenshot',{format:'png'});await writeFile(new URL('commands-mobile.png',output),Buffer.from(shot.data,'base64'));
 assert.deepEqual(errors,[]);const report={pass:true,gpu,chapter,columns,rotation,mobile};await writeFile(new URL('verification.json',output),JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));
});
