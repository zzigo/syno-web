// SPDX-License-Identifier: 0BSD
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {withBrowser} from '../fulldome/browser.mjs';
await withBrowser(async({evaluate,send,url,errors})=>{
 const report=await evaluate(`(async()=>{
  const {compile}=await import('/src/core/parser.ts'),{AudioEngine}=await import('/src/audio/engine.ts');
  const {createPulse,ensurePulseWorklet}=await import('/src/audio/pulse.ts'),{pulseSample}=await import('/src/audio/pulse-kernel.js'),{nativeFilterQ}=await import('/src/audio/filter-q.ts');
  const ctx=new OfflineAudioContext(1,48000,48000);await ensurePulseWorklet(ctx);const pulse=createPulse(ctx,.01);pulse.frequency.value=100;pulse.width.value=.2;pulse.connect(ctx.destination);pulse.start(.01);pulse.stop(.9);const pcm=(await ctx.startRendering()).getChannelData(0);
  let error=0,pre=0,post=0,mean=0;for(let i=0;i<pcm.length;i++){if(i<480)pre=Math.max(pre,Math.abs(pcm[i]));else if(i>=43200)post=Math.max(post,Math.abs(pcm[i]));else{const phase=((i-480)*100/48000)%1;error=Math.max(error,Math.abs(pcm[i]-pulseSample(phase,.2,100/48000)));mean+=pcm[i];}}
  const responseCtx=new OfflineAudioContext(1,128,48000),response=[];for(const type of ['lowpass','highpass','bandpass']){const f=responseCtx.createBiquadFilter();f.type=type;f.frequency.value=1000;f.Q.value=nativeFilterQ(type,10);const mag=new Float32Array(1),phase=new Float32Array(1);f.getFrequencyResponse(new Float32Array([1000]),mag,phase);response.push({type,magnitude:mag[0]});}
  const render=async source=>{const s=compile(source);if(s.diagnostics.length)throw Error(JSON.stringify(s.diagnostics));return (await new AudioEngine().render(s,false,.6)).buffer;};
  const suffix="w.5:s.7>1.1i.1>.4f1000,3:s.3i300v2e0",a=await render("!sc q[110 110 110]"+suffix+":.4"),b=await render("q110"+suffix+"'1.2");
  let continuityError=0,peak=0;for(let i=0;i<Math.min(a.length,b.length);i++){continuityError=Math.max(continuityError,Math.abs(a.getChannelData(0)[i]-b.getChannelData(0)[i]));peak=Math.max(peak,Math.abs(a.getChannelData(0)[i]));}
  const changing=await render("!sc q[48 54 64]w.5:s.2i.49f1000,10:s.14i500:1e0v1");let changingPeak=0,nonfinite=0;for(const x of changing.getChannelData(0)){if(!Number.isFinite(x))nonfinite++;changingPeak=Math.max(changingPeak,Math.abs(x));}
  const repeat=await render("!sc q[48 54 64]w.5:s.2i.49f1000,10:s.14i500:1e0v1");let repeatError=0;for(let i=0;i<repeat.length;i++)repeatError=Math.max(repeatError,Math.abs(repeat.getChannelData(0)[i]-changing.getChannelData(0)[i]));
  return {error,pre,post,mean:mean/(43200-480),response,continuityError,peak,changingPeak,nonfinite,repeatError};
 })()`);
 assert.ok(report.error<2e-5,JSON.stringify(report));assert.equal(report.pre,0);assert.equal(report.post,0);assert.ok(Math.abs(report.mean)<.002);
 for(const r of report.response)assert.ok(Math.abs(r.magnitude-(r.type==='bandpass'?1:10))<.01,JSON.stringify(report));
 assert.ok(report.continuityError<1e-6,JSON.stringify(report));assert.ok(report.peak>.001);assert.ok(report.changingPeak>.001);assert.equal(report.nonfinite,0);assert.equal(report.repeatError,0);
 const live=await evaluate(`(async()=>{
  const {AudioEngine}=await import('/src/audio/engine.ts'),{compile}=await import('/src/core/parser.ts');const engine=new AudioEngine();engine.loop=false;engine.hotEditSeconds=.01;
  await engine.start(compile("q110w.2f1000,2'2e0"));await new Promise(r=>setTimeout(r,250));
  const first=[...engine.voices][0],before=first.source.width.value;
  const applied=await engine.hotUpdate(compile("q110w.8f1000,10'2e0"));await new Promise(r=>setTimeout(r,100));
  const sameVoice=[...engine.voices][0]===first,width=first.source.width.value,q=first.nodes.find(n=>n instanceof BiquadFilterNode).Q.value;
  engine.stop();await new Promise(r=>setTimeout(r,100));const remaining=engine.voices.size,error=engine.lastError;await engine.dispose();return {before,applied,sameVoice,width,q,remaining,error};
 })()`);console.log('Live verification',JSON.stringify(live));assert.ok(Math.abs(live.before-.2)<1e-5);assert.equal(live.applied,true);assert.equal(live.sameVoice,true);assert.ok(Math.abs(live.width-.8)<1e-5);assert.equal(live.q,20);assert.equal(live.remaining,0);assert.equal(live.error,'');
 const output=new URL('../../output/pwm/',import.meta.url);await mkdir(output,{recursive:true});
 const audio=await evaluate(`(async()=>{const {presets}=await import('/src/core/presets.ts'),{compile}=await import('/src/core/parser.ts'),{AudioEngine}=await import('/src/audio/engine.ts'),{encodeWav}=await import('/src/audio/render-file.ts');const p=presets.find(p=>p.file==='modulation/12-Pulse-filter-study.syn'),buffer=(await new AudioEngine().render(compile(p.code),false,.6)).buffer,bytes=new Uint8Array(await encodeWav([buffer.getChannelData(0),buffer.getChannelData(1)],buffer.sampleRate).arrayBuffer());let binary='';for(let i=0;i<bytes.length;i+=16384)binary+=String.fromCharCode(...bytes.subarray(i,i+16384));return btoa(binary);})()`);
 await writeFile(new URL('pulse-filter-study.wav',output),Buffer.from(audio,'base64'));
 await send('Page.navigate',{url:new URL('/',url).href});
 await evaluate(`new Promise((resolve,reject)=>{let n=0;const check=()=>{if(document.querySelector('[aria-label="Language and shortcuts"]'))resolve(true);else if(n++>300)reject(Error('App did not load'));else setTimeout(check,30)};check()})`);
 await evaluate(`document.querySelector('[aria-label="Language and shortcuts"]').click()`);
 await evaluate(`new Promise((resolve,reject)=>{let n=0;const check=()=>{if(document.querySelector('.guide'))resolve(true);else if(n++>100)reject(Error('Help did not load'));else setTimeout(check,30)};check()})`);
 const lessons=await evaluate(`[...document.querySelectorAll('.help-section > summary')].filter(e=>/pwm [0-9]/i.test(e.textContent)).length`);assert.equal(lessons,5,'Five PWM lessons are visible in Help');
 // The index is the actual rendered compact four-column UI.
 await evaluate(`document.querySelector('.help-mode button:last-child').click()`);await evaluate('new Promise(r=>setTimeout(r,80))');
 const columns=await evaluate(`[...document.querySelectorAll('.command-columns span')].map(e=>e.textContent)`);assert.deepEqual(columns,['command','explanation','type','where']);
 const description=await evaluate(`document.querySelector('[data-command="w"][data-command-domain="Audio"] .command-description').textContent`);assert.match(description,/Pulse width/);
 await send('Emulation.setDeviceMetricsOverride',{width:380,height:800,deviceScaleFactor:1,mobile:true});await evaluate('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))');
 const mobile=await evaluate(`(()=>{const e=document.querySelector('.command-index');return e.scrollWidth<=e.clientWidth;})()`);assert.equal(mobile,true);
 assert.deepEqual(errors,[]);await writeFile(new URL('verification.json',output),JSON.stringify({pass:true,...report,live,columns,description,mobile},null,2));console.log(JSON.stringify({pass:true,...report,live,columns,description,mobile},null,2));
});
