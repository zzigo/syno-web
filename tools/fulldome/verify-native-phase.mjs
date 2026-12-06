// SPDX-License-Identifier: 0BSD
import assert from 'node:assert/strict';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {withBrowser} from './browser.mjs';
await withBrowser(async({evaluate,send,errors,url,frameBytes})=>{
 const output=new URL('../../output/native-phase/',import.meta.url);await mkdir(output,{recursive:true});
 const gpu=await evaluate(`(async()=>{
  const {compile}=await import('/src/core/parser.ts'),{NativeVisualTexture}=await import('/src/visuals/native-texture.ts');
  const texture=new NativeVisualTexture(128),copy=document.createElement('canvas');copy.width=copy.height=128;const ctx=copy.getContext('2d');
  const image=(source,t=0)=>{texture.render(compile(source).visual,t,3181);ctx.fillStyle='#000';ctx.fillRect(0,0,copy.width,copy.height);ctx.drawImage(texture.canvas,0,0);return new Uint8Array(ctx.getImageData(0,0,128,128).data);};
  const delta=(a,b)=>{let max=0;for(let i=0;i<a.length;i+=4)max=Math.max(max,Math.abs(a[i]-b[i]));return max;};
  const a=image("v[s3p.7:s1p0i2v9'4]"),b=image("v[s3p.7:s1p3.1415926536i2v9'4]");
  const carrierCycle=delta(a,image("v[s3p6.9831853072:s1p0i2v9'4]")),modulatorCycle=delta(a,image("v[s3p.7:s1p6.2831853072i2v9'4]")),modulatorChange=delta(a,b);
  const zeroDepth=delta(image("v[s3p.7:s1p2i0v9'4]"),image("v[s3p.7v9'4]"));
  const path=image("v[s3p0>2>0:s1p0>-4i2v9'4]",1),reference=image("v[s3p1:s1p-1i2v9'4]");
  const pathError=delta(path,reference);texture.dispose();return {carrierCycle,modulatorCycle,modulatorChange,zeroDepth,pathError};
 })()`);assert.ok(gpu.carrierCycle<=1,JSON.stringify(gpu));assert.ok(gpu.modulatorCycle<=1,JSON.stringify(gpu));assert.ok(gpu.modulatorChange>100,JSON.stringify(gpu));assert.equal(gpu.zeroDepth,0);assert.equal(gpu.pathError,0);
 const audio=await evaluate(`(async()=>{
  const {compile}=await import('/src/core/parser.ts'),{sectionScore}=await import('/src/core/sections'),{ensureNativeVisualAudio,nativeVisualAudio}=await import('/src/audio/native-visual.ts'),{visualFields}=await import('/src/visuals/native.ts'),{fieldValue}=await import('/src/visuals/native-kernel.js');
  const score=compile("v[s!120p0>2>0:s30p0>-4i3v9'0.2]"),cut=sectionScore({...score,sections:[{name:'cut',t:.1,from:0,to:0}]},1);
  async function render(event,start,length){const ctx=new OfflineAudioContext(1,length,48000);await ensureNativeVisualAudio(ctx);const voice=nativeVisualAudio(ctx,event,start,3181);voice.source.connect(ctx.destination);voice.source.start(start);voice.source.stop(start+event.dur);return (await ctx.startRendering()).getChannelData(0);}
  const full=await render(score.events[0],.1,19200),selected=await render(cut.events[0],0,4800);let sampleError=0,selectedError=0,outsidePeak=0;
  for(let i=0;i<full.length;i++){if(i<4800||i>=14400)outsidePeak=Math.max(outsidePeak,Math.abs(full[i]));else{const t=(i-4800)/48000,f=visualFields(score.visual,t)[0];sampleError=Math.max(sampleError,Math.abs(full[i]-fieldValue(t,f.frequency,f.modFrequency,f.index,0,0,3181,f.phase,f.modPhase)));}}
  for(let i=0;i<selected.length;i++)selectedError=Math.max(selectedError,Math.abs(full[i+9600]-selected[i]));
  const ctx=new OfflineAudioContext(1,9600,48000);await ensureNativeVisualAudio(ctx);
  const old=compile("v[s!120p0:s30p0i3'0.2]").events[0],next=compile("v[s!120p2:s30p-1i3'0.2]").events[0],voice=nativeVisualAudio(ctx,old,0,3181);voice.source.connect(ctx.destination);voice.update(next,.1,.1);const updated=(await ctx.startRendering()).getChannelData(0);let hotEditError=0;for(let i=0;i<updated.length;i++)hotEditError=Math.max(hotEditError,Math.abs(updated[i]-fieldValue(i/48000,120,30,3,0,0,3181,i<4800?0:2,i<4800?0:-1)));
  return {sampleError,selectedError,outsidePeak,hotEditError};
 })()`);assert.ok(audio.sampleError<5e-5,JSON.stringify(audio));assert.ok(audio.selectedError<5e-5,JSON.stringify(audio));assert.equal(audio.outsidePeak,0);assert.ok(audio.hotEditError<5e-5,JSON.stringify(audio));
 const source=await readFile(new URL('../../library/visuals/21-Native-phase-motion.syn',import.meta.url),'utf8');
 const meta=await evaluate(`synoDome.load(${JSON.stringify(source)},{size:128,fps:30,duration:12})`);assert.equal(meta.frames,360);for(let i=0;i<=30;i++){const png=await frameBytes(i);if(i===0||i===30)await writeFile(new URL(`frame-${i}.png`,output),png);}
 await send('Page.navigate',{url:new URL('/',url).href});await evaluate(`new Promise((resolve,reject)=>{let n=0;const check=()=>{if(document.querySelector('.cm-editor'))resolve(true);else if(n++>200)reject(Error('Editor did not load'));else setTimeout(check,50)};check()})`);
 await evaluate(`(async()=>{const {replaceSource,session}=await import('/src/state.svelte.ts');session.loop=false;replaceSource(${JSON.stringify(source)},'Native · phase motion');})()`);
 await evaluate(`new Promise((resolve,reject)=>{let n=0;const check=()=>{if(document.querySelector('.visual-surface canvas'))resolve(true);else if(n++>200)reject(Error('WORLD did not open'));else setTimeout(check,50)};check()})`);
 const playback=await evaluate(`(async()=>{const {play,stop,engine}=await import('/src/state.svelte.ts');const ok=await play();await new Promise(r=>setTimeout(r,800));const time=engine.audibleCycleTime;stop();return {ok,time};})()`);assert.ok(playback.ok);assert.ok(playback.time>0);
 await evaluate(`document.querySelector('[aria-label="Switch to master"]').click()`);await evaluate('new Promise(r=>setTimeout(r,300))');
 const desktop=await send('Page.captureScreenshot',{format:'png'});await writeFile(new URL('desktop.png',output),Buffer.from(desktop.data,'base64'));
 await send('Emulation.setDeviceMetricsOverride',{width:380,height:740,deviceScaleFactor:1,mobile:true});await evaluate('new Promise(r=>setTimeout(r,100))');
 const mobile=await evaluate('({width:innerWidth,scrollWidth:document.documentElement.scrollWidth,error:document.querySelector(".visual-surface .error")?.textContent})');assert.ok(mobile.scrollWidth<=mobile.width);assert.ok(!mobile.error);
 const shot=await send('Page.captureScreenshot',{format:'png'});await writeFile(new URL('mobile.png',output),Buffer.from(shot.data,'base64'));
 assert.deepEqual(errors,[]);const result={pass:true,gpu,audio,playback,mobile};await writeFile(new URL('verification.json',output),JSON.stringify(result,null,2));console.log(JSON.stringify(result,null,2));
});
