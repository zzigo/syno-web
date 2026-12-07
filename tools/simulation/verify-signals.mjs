// SPDX-License-Identifier: 0BSD
import assert from 'node:assert/strict';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {withBrowser} from '../fulldome/browser.mjs';

await withBrowser(async({evaluate,errors})=>{
 const kernel=await evaluate(`(async()=>{
  const {processSignal,ensureSignalWorklet}=await import('/src/audio/signal-functions.ts');
  const {parseControl}=await import('/src/core/control-functions.ts');
  const {createSignalReader}=await import('/src/audio/signal-kernel.js');
  const sr=48000,frames=sr,ctx=new OfflineAudioContext(1,frames,sr);await ensureSignalWorklet(ctx);
  const data=ctx.createBuffer(1,frames,sr).getChannelData(0);
  // Cross high three times, with a dead-band excursion that must not retrigger.
  for(let i=0;i<frames;i++){const t=i/sr;data[i]=t<.1?0:t<.14?1:t<.17?.4:t<.2?.8:t<.3?0:t<.35?1:t<.5?0:t<.6?1:0;}
  const buffer=ctx.createBuffer(1,frames,sr);buffer.copyToChannel(data,0);const input=ctx.createBufferSource();input.buffer=buffer;
  const expression=parseControl('decay(edge($source,.6,.2),.01)');
  processSignal(ctx,[input],[{kind:'voice',name:'source'}],expression,.05,.8,0).connect(ctx.destination);input.start(0);
  const actual=(await ctx.startRendering()).getChannelData(0),read=createSignalReader(expression,sr,['source']);
  let maxError=0,peaks=[];for(let i=0;i<frames;i++){
   const expected=i<.05*sr||i>=.8*sr?0:read([data[i]],i/sr-.05,(i/sr-.05)/.75);
   maxError=Math.max(maxError,Math.abs(actual[i]-expected));if(actual[i]>.999)peaks.push(i);
  }
  const productContext=new OfflineAudioContext(1,9600,sr);await ensureSignalWorklet(productContext);
  const a=productContext.createConstantSource(),b=productContext.createConstantSource();a.offset.value=.25;b.offset.value=.75;
  processSignal(productContext,[a,b],[{kind:'voice',name:'aa'},{kind:'voice',name:'bb'}],parseControl('$aa*$bb'),.02,.1,0).connect(productContext.destination);a.start();b.start();
  const product=(await productContext.startRendering()).getChannelData(0);let productError=0;
  for(let i=0;i<product.length;i++)productError=Math.max(productError,Math.abs(product[i]-(i>=960&&i<4800?.1875:0)));
  return {maxError,peaks,sampleRate:sr,productError};
 })()`);
 assert.ok(kernel.maxError<1e-7,JSON.stringify(kernel));assert.deepEqual(kernel.peaks,[4800,14400,24000]);assert.equal(kernel.productError,0);

 const engine=await evaluate(`(async()=>{
  const {compile}=await import('/src/core/parser.ts'),{AudioEngine}=await import('/src/audio/engine.ts');
  const source="s440v0:[=decay(edge(sin(tau*3*$t),.5,0),.012)],3'2e0";
  const score=compile(source);if(score.diagnostics.length)throw Error(JSON.stringify(score.diagnostics));
  const engine=new AudioEngine(),first=(await engine.render(score,false,.6)).buffer,second=(await engine.render(score,false,.6)).buffer;
  const data=first.getChannelData(0),other=second.getChannelData(0),sr=first.sampleRate;let peak=0,error=0;
  const rms=(a,b)=>{let sum=0;for(let i=Math.round(a*sr);i<Math.round(b*sr);i++)sum+=data[i]*data[i];return Math.sqrt(sum/((b-a)*sr));};
  for(let i=0;i<data.length;i++){if(!Number.isFinite(data[i]))throw Error('Nonfinite engine audio');peak=Math.max(peak,Math.abs(data[i]));error=Math.max(error,Math.abs(data[i]-other[i]));}
  const open=rms(.035,.055),closed=rms(.2,.25);
  engine.loop=false;engine.volume=0;await engine.start(compile("s440v0'2e0"));
  // Introduce the first formula by live update, after starting without one.
  await engine.writeUpdate(score);
  const ctx=engine.context,probe=ctx.createAnalyser(),silent=ctx.createGain();probe.fftSize=256;silent.gain.value=0;engine.graph.connect(probe);probe.connect(silent).connect(ctx.destination);
  const values=new Float32Array(256);let livePeak=0;const until=performance.now()+10000;
  while(engine.time<1.4&&performance.now()<until){probe.getFloatTimeDomainData(values);for(const x of values)livePeak=Math.max(livePeak,Math.abs(x));await new Promise(r=>setTimeout(r,10));}
  const liveTime=engine.time,dropped=engine.droppedVoices;engine.stop();await new Promise(r=>setTimeout(r,100));probe.getFloatTimeDomainData(values);const stopPeak=Math.max(...values.map(Math.abs));
  probe.disconnect();silent.disconnect();await engine.dispose();return {peak,error,open,closed,livePeak,liveTime,dropped,stopPeak};
 })()`);
 assert.ok(engine.peak>.001&&engine.open>.001&&engine.closed<engine.open*.01,JSON.stringify(engine));
 assert.ok(engine.error<1e-6,JSON.stringify(engine));assert.ok(engine.liveTime>1&&engine.livePeak>.001,JSON.stringify(engine));assert.equal(engine.dropped,0);assert.equal(engine.stopPeak,0);
 const studies=[];
 for(const file of ['12-Conditioned-signals.syn','13-Threshold-contacts.syn']){
  const source=await readFile(new URL('../../library/simulation/'+file,import.meta.url),'utf8');
  const result=await evaluate(`(async()=>{
   const {compile}=await import('/src/core/parser.ts'),{AudioEngine}=await import('/src/audio/engine.ts'),{sectionScore}=await import('/src/core/sections.ts'),{encodeWav}=await import('/src/audio/render-file.ts');
   const score=compile(${JSON.stringify(source)});if(score.diagnostics.length)throw Error(JSON.stringify(score.diagnostics));
   const engine=new AudioEngine(),buffer=(await engine.render(score,false,.6)).buffer;
   const channels=[buffer.getChannelData(0),buffer.getChannelData(1)];let peak=0;
   for(const channel of channels)for(const x of channel){if(!Number.isFinite(x))throw Error('Nonfinite study audio');peak=Math.max(peak,Math.abs(x));}
   const sections=[];for(let i=0;i<score.sections.length;i++){
    const section=sectionScore(score,i),audio=(await engine.render(section,false,.6)).buffer.getChannelData(0);let level=0;for(const x of audio)level=Math.max(level,Math.abs(x));sections.push({name:score.sections[i].name,peak:level});
   }
   const blob=encodeWav(channels,buffer.sampleRate,3);window.__signalsWav=await new Promise(resolve=>{const r=new FileReader();r.onload=()=>resolve(r.result.split(',')[1]);r.readAsDataURL(blob);});
   return {duration:score.duration,peak,sections,length:window.__signalsWav.length};
  })()`);
  assert.ok(result.peak>.001,JSON.stringify(result));assert.ok(result.sections.every(s=>s.peak>.001),JSON.stringify(result));
  const chunks=[];for(let i=0;i<result.length;i+=1048576)chunks.push(Buffer.from(await evaluate(`window.__signalsWav.slice(${i},${i+1048576})`),'base64'));
  const output=new URL('../../output/simulation-review/',import.meta.url);await mkdir(output,{recursive:true});await writeFile(new URL(file.replace('.syn','.wav'),output),Buffer.concat(chunks));delete result.length;studies.push({file,...result});
 }
 assert.deepEqual(errors,[]);const result={pass:true,kernel,engine,studies};
 await writeFile(new URL('../../output/simulation-review/signals-verification.json',import.meta.url),JSON.stringify(result,null,2));console.log(JSON.stringify(result,null,2));
});
