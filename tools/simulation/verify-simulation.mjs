// SPDX-License-Identifier: 0BSD
import assert from 'node:assert/strict';
import {readFile,readdir,mkdir,writeFile} from 'node:fs/promises';
import {withBrowser} from '../fulldome/browser.mjs';
const before=process.argv.includes('--before'),output=new URL('../../output/simulation-review/',import.meta.url);
const directory=before?new URL('before-sources/',output):new URL('../../library/simulation/',import.meta.url);
await mkdir(output,{recursive:true});
const sources=await Promise.all((await readdir(directory)).filter(f=>f.endsWith('.syn')).sort().map(async file=>({file,source:await readFile(new URL(file,directory),'utf8')})));
await withBrowser(async({evaluate,errors})=>{
 const probes=await evaluate(`(async()=>{
  const {compile}=await import('/src/core/parser.ts'),{AudioEngine}=await import('/src/audio/engine.ts'),{chopPeriod}=await import('/src/audio/effects.ts');
  const score=compile("n1'4v4h4e0"),rendered=await new AudioEngine().render(score,false,.6),data=rendered.buffer.getChannelData(0),sr=rendered.buffer.sampleRate,p=chopPeriod(4);
  const rms=(a,b)=>{let total=0;const from=Math.round(a*sr),to=Math.round(b*sr);for(let i=from;i<to;i++)total+=data[i]*data[i];return Math.sqrt(total/(to-from));};
  const windows=[];for(let i=1;i<7;i++)windows.push({open:rms((i+.15)*p,(i+.35)*p),closed:rms((i+.65)*p,(i+.85)*p)});
  return {period:p,windows};
 })()`);
 for(const window of probes.windows){assert.ok(window.open>1e-4,JSON.stringify(probes));assert.ok(window.closed<window.open*1e-5,JSON.stringify(probes));}
 const results=[];
 for(const {file,source} of sources){
  const metadata=await evaluate(`(async()=>{
   const {compile}=await import('/src/core/parser.ts'),{scoreSections}=await import('/src/core/sections.ts'),{AudioEngine}=await import('/src/audio/engine.ts'),{encodeWav}=await import('/src/audio/render-file.ts'),{planCloud,GRAIN_STRIDE}=await import('/src/audio/cloud.ts');
   const score=compile(${JSON.stringify(source)});if(score.diagnostics.length)throw Error(JSON.stringify(score.diagnostics));
   const rendered=await new AudioEngine().render(score,false,.6),buffer=rendered.buffer,channels=Array.from({length:buffer.numberOfChannels},(_,i)=>buffer.getChannelData(i));
   let peak=0,total=0;for(const channel of channels)for(const value of channel){if(!Number.isFinite(value))throw Error('Non-finite audio');peak=Math.max(peak,Math.abs(value));total+=value*value;}
   const blob=encodeWav(channels,buffer.sampleRate,3);window.__simTransfer=await new Promise(resolve=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result.split(',')[1]);reader.readAsDataURL(blob);});
   const clouds=score.events.filter(e=>e.cloud).map(e=>{const plan=planCloud(e.cloud,e.dur,score.seed,e.id,0,48000);let sum=0,squares=0;const intervals=[];for(let i=1;i<plan.count;i++)intervals.push((plan.grains[i*GRAIN_STRIDE]-plan.grains[(i-1)*GRAIN_STRIDE])/48000);for(const t of intervals){sum+=t;squares+=t*t;}const mean=sum/Math.max(1,intervals.length);return {grains:plan.count,async:e.cloud.async,cv:mean?Math.sqrt(Math.max(0,squares/intervals.length-mean*mean))/mean:0};});
   let burstSilence;
   if(${JSON.stringify(file)}==='00-Noise-bursts.syn'){
    let quiet=0,count=0;const data=channels[0],sr=buffer.sampleRate;
    for(let t=8.05;t<11.9;t+=.02){let power=0;const from=Math.round(t*sr),n=Math.round(.02*sr);for(let i=from;i<from+n;i++)power+=data[i]*data[i];if(Math.sqrt(power/n)<1e-7)quiet++;count++;}
    burstSilence=quiet/count;
   }
   return {duration:score.duration,renderedDuration:buffer.duration,sampleRate:buffer.sampleRate,channels:buffer.numberOfChannels,events:score.events.length,sections:scoreSections(score).map(s=>({name:s.name,t:s.t})),peak,rms:Math.sqrt(total/(buffer.length*buffer.numberOfChannels)),clouds,burstSilence,length:window.__simTransfer.length};
  })()`);
  assert.ok(metadata.peak>1e-5&&metadata.peak<=1,JSON.stringify({file,...metadata}));
  if(!before)for(const cloud of metadata.clouds){assert.equal(typeof cloud.async,'boolean');if(cloud.async&&cloud.grains>=20)assert.ok(cloud.cv>.35,JSON.stringify({file,cloud}));}
  if(file==='00-Noise-bursts.syn')assert.ok(metadata.burstSilence>.25&&metadata.burstSilence<.95,JSON.stringify(metadata));
  const chunks=[];for(let at=0;at<metadata.length;at+=1048576)chunks.push(Buffer.from(await evaluate(`window.__simTransfer.slice(${at},${at+1048576})`),'base64'));
  const name=`${before?'before':'after'}-${file.replace(/\.syn$/,'.wav')}`;await writeFile(new URL(name,output),Buffer.concat(chunks));
  delete metadata.length;results.push({file,audio:name,...metadata});console.log(JSON.stringify(results.at(-1)));
 }
 assert.deepEqual(errors,[]);await writeFile(new URL(`${before?'before':'after'}-verification.json`,output),JSON.stringify({pass:true,probes,results},null,2));
});
