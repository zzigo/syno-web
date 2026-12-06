// SPDX-License-Identifier: 0BSD
import assert from 'node:assert/strict';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {withBrowser} from './browser.mjs';
await withBrowser(async({evaluate,send,frameBytes,errors,url})=>{
 const output=new URL('../../output/native-chains/',import.meta.url);await mkdir(output,{recursive:true});
 const checks=await evaluate(`(async()=>{
  const {compile}=await import('/src/core/parser.ts'),{NativeVisualTexture}=await import('/src/visuals/native-texture.ts'),{NativeVisualMaster}=await import('/src/visuals/native-master.ts'),{AudioEngine}=await import('/src/audio/engine.ts');
  const prefix=compile("v[O0>1>0(D.7(K.8(s12p0>2:s3i2v4'4)(R0>90(p.3x.4v9'4)))(s6v3'3))]"),chain=compile("v[(s12p0>2:s3i2v4'4)K.8(R0>90(p.3x.4v9'4))D.7(s6v3'3)O0>1>0]");
  const texture=new NativeVisualTexture(128);let pixelEquivalent=true;for(const time of [0,.5,1.5,2.5,3.5]){texture.render(prefix.visual,time,3181);const before=texture.canvas.toDataURL();texture.render(chain.visual,time,3181);pixelEquivalent&&=before===texture.canvas.toDataURL();}
  const host=document.createElement('div');document.body.append(host);const master=new NativeVisualMaster(128,host),copy=document.createElement('canvas');copy.width=copy.height=128;const ctx=copy.getContext('2d');
  const sample=body=>{const s=compile('v['+body+']');master.render(s,1,60,200);ctx.drawImage(master.canvas,0,0);return [...ctx.getImageData(64,64,1,1).data];};
  const opacityAfter=sample("(b2,2v9'2)K(b2,2v9'4)O0>1"),opacityBefore=sample("(b2,2v9'2)O0>1K(b2,2v9'4)");
  master.dispose();host.remove();texture.dispose();
  const a=compile("spk5.1 v[O.3(K(s!120p0>2:s30p0>-1i2v4'2)(s3'2))]"),b=compile("spk5.1 v[(s!120p0>2:s30p0>-1i2v4'2)K(s3'2)O.3]");
  const first=await new AudioEngine().render(a,true,.6),second=await new AudioEngine().render(b,true,.6);let audioError=0;for(let c=0;c<6;c++){const x=first.buffer.getChannelData(c),y=second.buffer.getChannelData(c);for(let i=0;i<x.length;i++)audioError=Math.max(audioError,Math.abs(x[i]-y[i]));}
  return {pixelEquivalent,opacityAfter,opacityBefore,audioError};
 })()`);assert.ok(checks.pixelEquivalent);assert.ok(Math.abs(checks.opacityAfter[0]-64)<=1,JSON.stringify(checks));assert.ok(Math.abs(checks.opacityBefore[0]-128)<=1,JSON.stringify(checks));assert.equal(checks.audioError,0);
 const source=await readFile(new URL('../../library/visuals/23-Native-receiver-chains.syn',import.meta.url),'utf8');
 const meta=await evaluate(`synoDome.load(${JSON.stringify(source)},{size:128,fps:30,duration:12})`);assert.equal(meta.frames,360);
 for(let i=0;i<360;i++){const png=await frameBytes(i);if([30,180,300].includes(i))await writeFile(new URL(`frame-${i}.png`,output),png);}
 await evaluate('synoDome.audio()');assert.equal((await evaluate('synoDome.metadata()')).audioFrames,576000);
 await send('Page.navigate',{url:new URL('/',url).href});await evaluate(`new Promise((resolve,reject)=>{let n=0;const check=()=>{if(document.querySelector('.cm-editor'))resolve(true);else if(n++>200)reject(Error('Editor did not load'));else setTimeout(check,50)};check()})`);
 await evaluate(`(async()=>{const {replaceSource,session}=await import('/src/state.svelte.ts');session.loop=false;replaceSource(${JSON.stringify(source)},'Native · receiver chains');})()`);
 await evaluate(`new Promise((resolve,reject)=>{let n=0;const check=()=>{if(document.querySelector('.visual-surface canvas'))resolve(true);else if(n++>200)reject(Error('WORLD did not open'));else setTimeout(check,50)};check()})`);
 await evaluate(`document.querySelector('[aria-label="Switch to master"]').click()`);
 const playback=await evaluate(`(async()=>{const {play,engine}=await import('/src/state.svelte.ts');const ok=await play();for(let i=0;i<100&&engine.audibleCycleTime<1;i++)await new Promise(r=>setTimeout(r,50));return {ok,time:engine.audibleCycleTime,playing:engine.running};})()`);assert.ok(playback.ok);assert.ok(playback.time>=1,JSON.stringify(playback));assert.ok(playback.playing);
 const shot=await send('Page.captureScreenshot',{format:'png'});await writeFile(new URL('desktop.png',output),Buffer.from(shot.data,'base64'));
 await evaluate(`(async()=>{const {stop}=await import('/src/state.svelte.ts');stop();})()`);
 await send('Emulation.setDeviceMetricsOverride',{width:380,height:740,deviceScaleFactor:1,mobile:true});await evaluate('new Promise(r=>setTimeout(r,100))');
 const mobile=await evaluate('({width:innerWidth,scrollWidth:document.documentElement.scrollWidth,error:document.querySelector(".visual-surface .error")?.textContent})');assert.ok(mobile.scrollWidth<=mobile.width);assert.ok(!mobile.error);
 assert.deepEqual(errors,[]);const result={pass:true,checks,playback,mobile};await writeFile(new URL('verification.json',output),JSON.stringify(result,null,2));console.log(JSON.stringify(result,null,2));
});
