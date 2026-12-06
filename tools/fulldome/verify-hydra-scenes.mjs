// SPDX-License-Identifier: 0BSD
import assert from 'node:assert/strict';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {withBrowser} from './browser.mjs';
await withBrowser(async({evaluate,send,frameBytes,errors,url})=>{
 const output=new URL('../../output/hydra-scenes/',import.meta.url);await mkdir(output,{recursive:true});
 const checks=await evaluate(`(async()=>{
  const {compile}=await import('/src/core/parser.ts'),{NativeVisualMaster}=await import('/src/visuals/native-master.ts');
  const host=document.createElement('div');document.body.append(host);const master=new NativeVisualMaster(128,host),copy=document.createElement('canvas');copy.width=copy.height=128;const ctx=copy.getContext('2d');
  const at=async(score,t,fps=60)=>{await master.prepare(score);let result;do{result=master.render(score,t,fps,12);}while(!result.ready);ctx.drawImage(master.canvas,0,0);return [...ctx.getImageData(64,64,1,1).data].slice(0,3);};
  const fade=compile("h[solid(1,0,0).brightness($e*.1).out()]'2m0 ; h[solid(0,0,$e).out()]'3m0>1'1");
  const middle=await at(fade,2.5),held=master.canvas.toDataURL();await at(fade,1);await at(fade,2.5);const replayEqual=held===master.canvas.toDataURL();
  const carry=compile("v[p.07v9'0.1 p.001v0'2] h[src(o0).color(.995,.995,.995,1).add(src(v)).out()]'2m0 ; h[src(o0).out()]'2m1");
  const reset=compile("v[p.07v9'0.1 p.001v0'2] h[src(o0).color(.995,.995,.995,1).add(src(v)).out()]'2m0 ; h[src(o0).out()]'2m0");
  const carried=await at(carry,2.5),cleared=await at(reset,2.5);
  await master.prepare(carry);for(let i=0;i<=75;i++)master.renderFrame(carry,i,30);const atThirty=master.canvas.toDataURL();
  await at(reset,0);await master.prepare(carry);for(let i=0;i<=150;i++)master.renderFrame(carry,i,60);const fpsEqual=atThirty===master.canvas.toDataURL();
  const local=compile("v[p.06x.4v9'2] h[src(v).out()]'2m0 ; v[p.06x.4v9'4] h[src(v).rotate(0,1).out()]'4m0");
  const reference=compile("v[p.06x.4v9'6] h[src(v).rotate(.5,0).out()]'6m0");
  await at(local,2.5);const localImage=master.canvas.toDataURL();await at(reference,2.5);const localClockEqual=localImage===master.canvas.toDataURL();
  master.dispose();host.remove();return {middle,replayEqual,carried,cleared,fpsEqual,localClockEqual};
 })()`);
 assert.ok(Math.abs(checks.middle[0]-128)<=2,JSON.stringify(checks));assert.ok(Math.abs(checks.middle[1]-32)<=2,JSON.stringify(checks));assert.ok(Math.abs(checks.middle[2]-96)<=2,JSON.stringify(checks));assert.ok(checks.replayEqual);assert.ok(checks.carried[0]>50,JSON.stringify(checks));assert.deepEqual(checks.cleared,[0,0,0]);assert.ok(checks.fpsEqual);assert.ok(checks.localClockEqual);
 const source=await readFile(new URL('../../library/visuals/20-Native-Hydra-clocks.syn',import.meta.url),'utf8');
 const meta=await evaluate(`synoDome.load(${JSON.stringify(source)},{size:128,fps:30,duration:12})`);assert.equal(meta.visualSimulationFps,60);assert.equal(meta.feedbackStepSeconds,1/60);assert.deepEqual(meta.scenes.map(s=>s.start),[0,4,8]);
 for(let i=0;i<=15;i++){const png=await frameBytes(i);if(i===15)await writeFile(new URL('pure-hydra.png',output),png);}
 await evaluate('synoDome.audio()');assert.equal((await evaluate('synoDome.metadata()')).audioFrames,576000);
 await send('Page.navigate',{url:new URL('/',url).href});
 await evaluate(`new Promise((resolve,reject)=>{let n=0;const check=()=>{if(document.querySelector('.cm-editor'))resolve(true);else if(n++>200)reject(Error('Editor did not load'));else setTimeout(check,50)};check()})`);
 const live="spk5.1 h[solid(1,0,0).out()]'1m0 ;<Blue> h[solid(0,0,$u).out()]'1m0>1'0.25";
 await evaluate(`(async()=>{const {replaceSource,session}=await import('/src/state.svelte.ts');session.loop=false;replaceSource(${JSON.stringify(live)},'Hydra scene clock');})()`);
 await evaluate(`new Promise((resolve,reject)=>{let n=0;const check=()=>{const p=document.querySelector('.visual-surface canvas');if(p&&n>5)resolve(true);else if(n++>300)reject(Error('Pure Hydra director did not open in WORLD'));else setTimeout(check,50)};check()})`);
 const transport=await evaluate(`(async()=>{const {play,engine,session}=await import('/src/state.svelte.ts');const ok=await play();await new Promise(r=>setTimeout(r,400));const time=engine.audibleCycleTime,started=engine.running;await new Promise(r=>setTimeout(r,2300));return {ok,started,time,stopped:!engine.running,message:session.message};})()`);assert.ok(transport.ok);assert.ok(transport.started);assert.ok(transport.time>0,JSON.stringify(transport));assert.ok(transport.stopped);
 const example=await readFile(new URL('../../library/visuals/19-Native-Hydra-scenes.syn',import.meta.url),'utf8');
 const audioSync=await evaluate(`(async()=>{
  const {compile}=await import('/src/core/parser.ts'),{AudioEngine}=await import('/src/audio/engine.ts');
  const score=compile(${JSON.stringify(example)}),markers=score.events.filter(e=>Math.abs(e.dur-.04)<1e-9);
  const rendered=await new AudioEngine().render({...score,events:markers},true,.6),buffer=rendered.buffer;
  const peaks=(start,end)=>{let peak=0;for(let c=0;c<buffer.numberOfChannels;c++){const data=buffer.getChannelData(c);for(let i=start;i<end;i++)peak=Math.max(peak,Math.abs(data[i]));}return peak;};
  const cues=markers.map(e=>{const frame=Math.round(e.t*buffer.sampleRate);let first=-1;for(let i=frame;i<frame+128;i++){if(peaks(i,i+1)>1e-7){first=i;break;}}return {time:e.t,frame,first,precedingPeak:peaks(Math.max(0,frame-128),frame)};});
  return {channels:buffer.numberOfChannels,sampleRate:buffer.sampleRate,cues};
 })()`);assert.equal(audioSync.channels,6);assert.equal(audioSync.sampleRate,48000);assert.deepEqual(audioSync.cues.map(c=>c.frame),[0,192000,384000]);for(const cue of audioSync.cues){assert.equal(cue.precedingPeak,0);assert.ok(cue.first>=cue.frame&&cue.first<=cue.frame+1,JSON.stringify(audioSync));}
 await evaluate(`(async()=>{const {replaceSource}=await import('/src/state.svelte.ts');replaceSource(${JSON.stringify(example)},'Native · Hydra scene director');})()`);
 await evaluate(`new Promise((resolve,reject)=>{let n=0;const check=()=>{const error=document.querySelector('.visual-surface .error');if(error)reject(Error(error.textContent));else if(!document.querySelector('.visual-surface canvas')?.textContent.includes('Rebuilding')&&n>10)resolve(true);else if(n++>400)reject(Error('Scene preview did not finish'));else setTimeout(check,50)};check()})`);
 const desktop=await send('Page.captureScreenshot',{format:'png'});await writeFile(new URL('desktop.png',output),Buffer.from(desktop.data,'base64'));
 await send('Emulation.setDeviceMetricsOverride',{width:380,height:740,deviceScaleFactor:1,mobile:true});await evaluate('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))');
 const mobile=await evaluate('({width:innerWidth,scrollWidth:document.documentElement.scrollWidth,error:document.querySelector(".visual-surface .error")?.textContent})');assert.ok(mobile.scrollWidth<=mobile.width);assert.ok(!mobile.error);
 const shot=await send('Page.captureScreenshot',{format:'png'});await writeFile(new URL('mobile.png',output),Buffer.from(shot.data,'base64'));
 assert.deepEqual(errors,[]);const result={pass:true,checks,simulationFps:meta.visualSimulationFps,scenes:meta.scenes,audioSync,transport,mobile};await writeFile(new URL('verification.json',output),JSON.stringify(result,null,2));console.log(JSON.stringify(result,null,2));
});
