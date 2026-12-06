// SPDX-License-Identifier: 0BSD
import assert from 'node:assert/strict';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {withBrowser} from './browser.mjs';
await withBrowser(async({evaluate,send,errors,url})=>{
 const output=new URL('../../output/native-audio-send/',import.meta.url);await mkdir(output,{recursive:true});
 const source=await readFile(new URL('../../library/visuals/11-Native-audio-send.syn',import.meta.url),'utf8');
 const signal=await evaluate(`(async()=>{
  const {compile}=await import('/src/core/parser.ts'),{ensureNativeVisualAudio,nativeVisualAudio}=await import('/src/audio/native-visual.ts'),{fieldValue}=await import('/src/visuals/native-kernel.js');
  const context=new OfflineAudioContext(1,12000,48000);await ensureNativeVisualAudio(context);
  const event=compile("v[.1s!120:s30i0>4v9'0.1]").events[0],audio=nativeVisualAudio(context,event,.1,3181);audio.source.connect(context.destination);audio.source.start(.1);audio.source.stop(.2);
  const buffer=await context.startRendering(),data=buffer.getChannelData(0);let maximumError=0,outsidePeak=0,insidePeak=0;
  for(let i=0;i<data.length;i++){if(i<4800||i>=9600)outsidePeak=Math.max(outsidePeak,Math.abs(data[i]));else{maximumError=Math.max(maximumError,Math.abs(data[i]-fieldValue((i-4800)/48000,120,30,4*(i-4800)/4800)));insidePeak=Math.max(insidePeak,Math.abs(data[i]));}}
  return {maximumError,outsidePeak,insidePeak};
 })()`);assert.ok(signal.maximumError<1e-6,JSON.stringify(signal));assert.equal(signal.outsidePeak,0);assert.ok(signal.insidePeak>.9);
 const render=await evaluate(`(async()=>{
  const {compile}=await import('/src/core/parser.ts'),{AudioEngine}=await import('/src/audio/engine.ts');
  const score=compile(${JSON.stringify('spk5.1\n'+source)}),a=await new AudioEngine().render(score,true,.6),b=await new AudioEngine().render(score,true,.6);
  let difference=0,beforeOne=0,afterOne=0;for(let channel=0;channel<6;channel++){const x=a.buffer.getChannelData(channel),y=b.buffer.getChannelData(channel);for(let i=0;i<x.length;i++){difference=Math.max(difference,Math.abs(x[i]-y[i]));if(i<48000)beforeOne=Math.max(beforeOne,Math.abs(x[i]));else afterOne=Math.max(afterOne,Math.abs(x[i]));}}
  return {difference,beforeOne,afterOne,channels:a.buffer.numberOfChannels,duration:a.buffer.duration,events:score.events.map(e=>[e.t,e.freq.start,!!e.visualField])};
 })()`);assert.equal(render.difference,0);assert.equal(render.channels,6);assert.ok(render.beforeOne>0);assert.ok(render.afterOne>0);
 await send('Page.navigate',{url:new URL('/',url).href});
 await evaluate(`new Promise((resolve,reject)=>{let n=0;const check=()=>{if(document.querySelector('.cm-editor'))resolve(true);else if(n++>200)reject(Error('Editor did not load'));else setTimeout(check,50)};check()})`);
 await evaluate(`(async()=>{const {replaceSource,session}=await import('/src/state.svelte.ts');session.loop=false;replaceSource(${JSON.stringify(source)},'Native · coupled and independent');})()`);
 await evaluate(`new Promise((resolve,reject)=>{let n=0;const check=()=>{if(document.querySelector('.visual-surface canvas'))resolve(true);else if(n++>200)reject(Error('WORLD did not open'));else setTimeout(check,50)};check()})`);
 const playback=await evaluate(`(async()=>{const {session,engine,play,stop}=await import('/src/state.svelte.ts');const ok=await play();await new Promise(r=>setTimeout(r,1400));const time=engine.audibleCycleTime;const voices=engine.visualEvents.map(e=>({frequency:e.freq.start,native:!!e.visualField}));stop();return {ok,time,voices,message:session.message}})()`);assert.ok(playback.ok);assert.ok(playback.time>1);assert.equal(playback.voices.length,2);
 await evaluate(`(()=>{const range=document.querySelector('.visual-surface input');range.value='5';range.dispatchEvent(new Event('input',{bubbles:true}));})()`);
 await evaluate('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))');
 const highlight=await evaluate('!!document.querySelector(".syno-audio-send")');assert.ok(highlight);
 const shot=await send('Page.captureScreenshot',{format:'png'});await writeFile(new URL('desktop.png',output),Buffer.from(shot.data,'base64'));
 await send('Emulation.setDeviceMetricsOverride',{width:380,height:740,deviceScaleFactor:1,mobile:true});
 await evaluate('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))');
 const mobile=await evaluate('({width:innerWidth,scrollWidth:document.documentElement.scrollWidth,error:document.querySelector(".visual-surface .error")?.textContent})');assert.ok(mobile.scrollWidth<=mobile.width);assert.ok(!mobile.error);
 assert.deepEqual(errors,[]);const result={pass:true,signal,render,playback,highlight,mobile};await writeFile(new URL('verification.json',output),JSON.stringify(result,null,2));console.log(JSON.stringify(result,null,2));
});
