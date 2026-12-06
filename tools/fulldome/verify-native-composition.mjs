// SPDX-License-Identifier: 0BSD
import assert from 'node:assert/strict';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {withBrowser} from './browser.mjs';
await withBrowser(async({evaluate,send,frameBytes,errors,url})=>{
 const output=new URL('../../output/native-composition/',import.meta.url);await mkdir(output,{recursive:true});
 const gpu=await evaluate(`(async()=>{
  const {compile}=await import('/src/core/parser.ts'),{NativeVisualTexture}=await import('/src/visuals/native-texture.ts'),{NativeVisualMaster}=await import('/src/visuals/native-master.ts');
  const texture=new NativeVisualTexture(128),copy=document.createElement('canvas');copy.width=copy.height=128;const ctx=copy.getContext('2d');
  const image=(source,t=0)=>{texture.render(compile(source).visual,t,3181);ctx.clearRect(0,0,128,128);ctx.drawImage(texture.canvas,0,0);return [...ctx.getImageData(64,64,1,1).data];};
  const transparentBlack=image("v[b2,2v9'2 O0(b.4,.4v0'2)]"),opaqueBlack=image("v[b2,2v9'2 O1(b.4,.4v0'2)]"),halfBlack=image("v[b2,2v9'2 O.5(b.4,.4v0'2)]"),lightOnly=image("v[b2,2v9'2 b.4,.4v0'2]");
  const masked=image("v[K(b2,2v9'2)(b2,2v4.5'2)]"),difference=image("v[D(b2,2v9'2)(b2,2v4.5'2)]"),identical=image("v[D(s3v9'2)(s3v9'2)]");
  image("v[K(b2,2v9'2)(p.2v9'2)]");const outsideMask=[...ctx.getImageData(100,64,1,1).data],corner=[...ctx.getImageData(0,0,1,1).data];
  image("v[O0>1(b2,2v9'2)]",.5);const firstProgram=texture.material.uuid;image("v[O0>1(b2,2v9'2)]",1.5);const sameProgram=texture.material.uuid===firstProgram;
  for(let i=0;i<20;i++)image(i%2?"v[K(b2,2v9'2)(p.2v9'2)]":"v[D(s3v9'2)(s4v9'2)]");const programs=texture.renderer.info.programs.length;
  const host=document.createElement('div');document.body.append(host);const master=new NativeVisualMaster(128,host);
  const flat=compile("v[K(b2,2v9'2)(b2,2v4.5'2)]"),wired=compile("v[K(b2,2v9'2)(b2,2v4.5'2)] h[src(v).out()]");
  await master.prepare(flat);master.renderFrame(flat,0,30);ctx.clearRect(0,0,128,128);ctx.drawImage(master.canvas,0,0);const nativeMaster=[...ctx.getImageData(64,64,1,1).data];
  await master.prepare(wired);master.renderFrame(wired,0,30);ctx.clearRect(0,0,128,128);ctx.drawImage(master.canvas,0,0);const hydraMaster=[...ctx.getImageData(64,64,1,1).data];
  master.dispose();host.remove();texture.dispose();return {transparentBlack,opaqueBlack,halfBlack,lightOnly,masked,difference,identical,outsideMask,corner,sameProgram,programs,nativeMaster,hydraMaster};
 })()`);console.log(JSON.stringify(gpu));
 const gray=(pixel,value,alpha=255)=>{assert.ok(Math.abs(pixel[0]-value)<=1,JSON.stringify({pixel,value}));assert.equal(pixel[0],pixel[1]);assert.equal(pixel[1],pixel[2]);assert.ok(Math.abs(pixel[3]-alpha)<=1,JSON.stringify({pixel,alpha}));};
 gray(gpu.transparentBlack,255);gray(gpu.opaqueBlack,0);gray(gpu.halfBlack,128);gray(gpu.lightOnly,255);gray(gpu.masked,255,128);gray(gpu.difference,128);gray(gpu.identical,0);gray(gpu.outsideMask,0,0);gray(gpu.corner,0,0);gray(gpu.nativeMaster,128);gray(gpu.hydraMaster,128);assert.ok(gpu.sameProgram);assert.ok(gpu.programs<=1);
 const source=await readFile(new URL('../../library/visuals/22-Native-masks-layers.syn',import.meta.url),'utf8');
 const meta=await evaluate(`synoDome.load(${JSON.stringify(source)},{size:128,fps:30,duration:12})`);assert.equal(meta.frames,360);
 for(let i=0;i<360;i++){const png=await frameBytes(i);if([0,60,180,300].includes(i))await writeFile(new URL(`frame-${i}.png`,output),png);}
 await evaluate('synoDome.audio()');assert.equal((await evaluate('synoDome.metadata()')).audioFrames,576000);
 await send('Page.navigate',{url:new URL('/',url).href});await evaluate(`new Promise((resolve,reject)=>{let n=0;const check=()=>{if(document.querySelector('.cm-editor'))resolve(true);else if(n++>200)reject(Error('Editor did not load'));else setTimeout(check,50)};check()})`);
 await evaluate(`(async()=>{const {replaceSource,session}=await import('/src/state.svelte.ts');session.loop=false;replaceSource(${JSON.stringify(source)},'Native · masks and layers');})()`);
 await evaluate(`new Promise((resolve,reject)=>{let n=0;const check=()=>{if(document.querySelector('.visual-surface canvas'))resolve(true);else if(n++>200)reject(Error('WORLD did not open'));else setTimeout(check,50)};check()})`);
 const playback=await evaluate(`(async()=>{const {play,stop,engine}=await import('/src/state.svelte.ts');const ok=await play();for(let i=0;i<100&&engine.audibleCycleTime<=0;i++)await new Promise(r=>setTimeout(r,50));const time=engine.audibleCycleTime,context=engine.context?.state,contextTime=engine.context?.currentTime;stop();return {ok,time,context,contextTime};})()`);assert.ok(playback.ok);assert.ok(playback.time>0,JSON.stringify(playback));
 await evaluate(`document.querySelector('[aria-label="Switch to master"]').click()`);await evaluate('new Promise(r=>setTimeout(r,200))');
 const shot=await send('Page.captureScreenshot',{format:'png'});await writeFile(new URL('desktop.png',output),Buffer.from(shot.data,'base64'));
 await send('Emulation.setDeviceMetricsOverride',{width:380,height:740,deviceScaleFactor:1,mobile:true});await evaluate('new Promise(r=>setTimeout(r,100))');
 const mobile=await evaluate('({width:innerWidth,scrollWidth:document.documentElement.scrollWidth,error:document.querySelector(".visual-surface .error")?.textContent})');assert.ok(mobile.scrollWidth<=mobile.width);assert.ok(!mobile.error);
 assert.deepEqual(errors,[]);const result={pass:true,gpu,playback,mobile};await writeFile(new URL('verification.json',output),JSON.stringify(result,null,2));console.log(JSON.stringify(result,null,2));
});
