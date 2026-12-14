// SPDX-License-Identifier: 0BSD
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {withBrowser} from '../fulldome/browser.mjs';
await withBrowser(async({evaluate,send,url,frameBytes,errors})=>{
 const output=new URL('../../output/perception-functions/',import.meta.url);await mkdir(output,{recursive:true});
 const report=await evaluate(`(async()=>{
  const {presets}=await import('/src/core/presets.ts'),{compile}=await import('/src/core/parser.ts'),{NativeVisualTexture}=await import('/src/visuals/native-texture.ts');
  const lesson=n=>presets.find(p=>p.file.startsWith('perception/'+n+'-')).code,renderer=new NativeVisualTexture(512),copy=document.createElement('canvas');copy.width=copy.height=512;const ctx=copy.getContext('2d');
  const pixels=(source,t)=>{const s=compile(source);if(s.diagnostics.length)throw Error(JSON.stringify(s.diagnostics));renderer.render(s.visual,t,s.seed);ctx.fillStyle='#000';ctx.fillRect(0,0,512,512);ctx.drawImage(renderer.canvas,0,0);return ctx.getImageData(0,0,512,512).data;};
  const difference=(a,b)=>{let max=0;for(let i=0;i<a.length;i+=4)max=Math.max(max,Math.abs(a[i]-b[i]));return max;};
  const peakImage=pixels(lesson('10'),2.5),peakLevel=peakImage.reduce((m,v,i)=>i%4===0?Math.max(m,v):m,0);
  const peakError=difference(peakImage,pixels("v[R45(S6(p.025x.4v7'1)) p.012v2'1]",.5));
  const troughError=difference(pixels(lesson('10'),7.5),pixels("v[R135(S6(p.025x.6v2'1)) p.012v2'1]",.5));
  const clockError=difference(pixels(lesson('12'),8),pixels("v[R480(b.04,.15x.4v5'1) R0(b.04,.15x.65v5'1) p.012v2'1]",.5));
  const peak=pixels(lesson('13'),2.5),trough=pixels(lesson('13'),7.5),range=(data,a,b)=>{let lo=255,hi=0;for(let x=a;x<b;x++){const p=data[(256*512+x)*4];lo=Math.min(lo,p);hi=Math.max(hi,p);}return {lo,hi};};
  const contrast={referencePeak:range(peak,85,185),referenceTrough:range(trough,85,185),targetPeak:range(peak,327,427),targetTrough:range(trough,327,427)};renderer.dispose();
  const {ensureNativeVisualAudio,nativeVisualAudio}=await import('/src/audio/native-visual.ts'),{rampValueAt}=await import('/src/core/curves.ts'),{fieldValue}=await import('/src/visuals/native-kernel.js');
  const s=compile(lesson('15')),e=s.events[0],audio=new OfflineAudioContext(1,48000,48000);await ensureNativeVisualAudio(audio);const voice=nativeVisualAudio(audio,e,0,s.seed);voice.source.connect(audio.destination);voice.source.start(0);voice.source.stop(1);const pcm=(await audio.startRendering()).getChannelData(0);let audioError=0;
  for(let i=0;i<pcm.length;i++){const t=i/48000,expected=fieldValue(t,rampValueAt(e.freq,t),rampValueAt(e.modulation,t),rampValueAt(e.index,t),0,0,s.seed%1048576,rampValueAt(e.visualField.phase,t),0);audioError=Math.max(audioError,Math.abs(pcm[i]-expected));}
  return {peakError,peakLevel,troughError,clockError,contrast,audioError,source:lesson('10')};
 })()`);
 assert.ok(report.peakLevel>180);
 assert.ok(report.peakError<=2&&report.troughError<=2&&report.clockError<=2,JSON.stringify(report));assert.deepEqual(report.contrast.referencePeak,report.contrast.referenceTrough);assert.ok(report.contrast.targetPeak.hi-report.contrast.targetPeak.lo>20);assert.ok(report.contrast.targetTrough.hi-report.contrast.targetTrough.lo<=1);assert.ok(report.audioError<1e-4,JSON.stringify(report));
 await evaluate(`synoDome.load(${JSON.stringify(report.source)},{size:512,fps:60})`);for(let start=0;start<150;start+=30)await evaluate(`(()=>{for(let i=${start};i<${start+30};i++)synoDome.frame(i);return true;})()`);await writeFile(new URL('functions-master.png',output),await frameBytes(150));
 await send('Page.navigate',{url:new URL('/',url).href});await evaluate(`new Promise((resolve,reject)=>{let n=0;const poll=()=>{if(document.querySelector('.cm-content'))resolve(true);else if(n++>300)reject(Error('App did not load'));else setTimeout(poll,30)};poll()})`);
 await evaluate(`(async()=>{const {replaceSource}=await import('/src/state.svelte.ts');replaceSource(${JSON.stringify(report.source)},'Perception · breathing symmetry');})()`);
 await evaluate(`new Promise((resolve,reject)=>{let n=0;const poll=()=>{if(document.querySelector('.visual-surface'))resolve(true);else if(n++>200)reject(Error('WORLD did not open'));else setTimeout(poll,30)};poll()})`);
 const highlighted=await evaluate(`document.querySelectorAll('.syno-visual.syno-math-operator').length`);assert.ok(highlighted>0);
 const desktop=await send('Page.captureScreenshot',{format:'png'});await writeFile(new URL('functions-desktop.png',output),Buffer.from(desktop.data,'base64'));
 await send('Emulation.setDeviceMetricsOverride',{width:380,height:800,deviceScaleFactor:1,mobile:true});await evaluate('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))');
 const mobile=await evaluate(`({width:innerWidth,scrollWidth:document.documentElement.scrollWidth,error:document.querySelector('.visual-surface .error')?.textContent})`);assert.ok(mobile.scrollWidth<=mobile.width);assert.ok(!mobile.error);
 const shot=await send('Page.captureScreenshot',{format:'png'});await writeFile(new URL('functions-mobile.png',output),Buffer.from(shot.data,'base64'));
 assert.deepEqual(errors,[]);delete report.source;await writeFile(new URL('verification.json',output),JSON.stringify({pass:true,...report,highlighted,mobile},null,2));console.log(JSON.stringify({pass:true,...report,highlighted,mobile},null,2));
});
