// SPDX-License-Identifier: 0BSD
import assert from 'node:assert/strict';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {withBrowser} from './browser.mjs';
const output=new URL('../../output/z-tunnel/',import.meta.url),review=process.argv.includes('--review');await mkdir(output,{recursive:true});
const cycleSource="!b60 h[solid([0,1].fast(1).smooth(1).offset(.5),0,0).out()]'4m0";
const easedSource="!b60 h[solid([0,1].fast(1).smooth(1).ease('easeInOutQuad').offset(.5),0,0).out()]'4m0";
await withBrowser(async({evaluate,send,errors,url})=>{
 const source=await readFile(new URL('../../library/visuals/25-Hydra-Z-tunnel.syn',import.meta.url),'utf8');
 const checks=await evaluate(`(async()=>{
  const {compile}=await import('/src/core/parser.ts'),{NativeVisualMaster}=await import('/src/visuals/native-master.ts');
  const host=document.createElement('div');document.body.append(host);const master=new NativeVisualMaster(128,host),copy=document.createElement('canvas');copy.width=copy.height=128;const ctx=copy.getContext('2d');
  const at=async(s,t)=>{await master.prepare(s);let result;do{result=master.render(s,t,30,100);}while(!result.ready);ctx.drawImage(master.canvas,0,0);return [...ctx.getImageData(64,64,1,1).data];};
  const paths=compile("h[solid(0>1>0,0,0).out()]'4m0 ; h[solid(0>1>0,0,0).out()]'4m0");
  const once=[];for(const t of [0,1,2,3,5])once.push((await at(paths,t))[0]);
  const cycle=compile(${JSON.stringify(cycleSource)}),cyclic=[];for(const t of [0,.5,1,1.5,2])cyclic.push((await at(cycle,t))[0]);
  const eased=compile(${JSON.stringify(easedSource)});const ease=(await at(eased,.25))[0];
  const score=compile(${JSON.stringify(source)}),shots=[];
  for(const t of [4,12,20,28,36,44]){await at(score,t);const pixels=ctx.getImageData(0,0,128,128).data;let peak=0,total=0;for(let i=0;i<pixels.length;i+=4){peak=Math.max(peak,pixels[i],pixels[i+1],pixels[i+2]);total+=pixels[i]+pixels[i+1]+pixels[i+2];}shots.push({time:t,peak,total,png:master.canvas.toDataURL().split(',')[1]});}
  const held=master.canvas.toDataURL();await at(score,1);await at(score,44);const replayEqual=held===master.canvas.toDataURL();master.dispose();host.remove();return {once,cyclic,ease,shots,replayEqual};
 })()`);
 const near=(a,b)=>assert.ok(Math.abs(a-b)<=1,`${a} vs ${b}`);checks.once.forEach((x,i)=>near(x,[0,128,255,128,128][i]));checks.cyclic.forEach((x,i)=>near(x,[0,128,255,128,0][i]));near(checks.ease,32);assert.ok(checks.replayEqual);
 assert.equal(new Set(checks.shots.map(s=>s.png)).size,6);for(let i=0;i<6;i++){assert.ok(checks.shots[i].peak>40);assert.ok(checks.shots[i].total>10000);await writeFile(new URL(`scene-${i+1}.png`,output),Buffer.from(checks.shots[i].png,'base64'));delete checks.shots[i].png;}
 await send('Page.navigate',{url:new URL('/',url).href});await evaluate(`new Promise((resolve,reject)=>{let n=0;const check=()=>{if(document.querySelector('.cm-editor'))resolve(true);else if(n++>200)reject(Error('Editor did not load'));else setTimeout(check,50)};check()})`);
 await evaluate(`(async()=>{const {replaceSource,session}=await import('/src/state.svelte.ts');session.loop=false;replaceSource(${JSON.stringify(source)},'Z-tunnel · six temporal studies');})()`);
 await evaluate(`new Promise((resolve,reject)=>{let n=0;const check=()=>{if(document.querySelector('[aria-label="Spectator seat"]'))resolve(true);else if(n++>200)reject(Error('WORLD did not open'));else setTimeout(check,50)};check()})`);
 await evaluate(`(()=>{const seat=document.querySelector('[aria-label="Spectator seat"]');seat.value='zenith';seat.dispatchEvent(new Event('change',{bubbles:true}));})()`);
 const zenith=await evaluate(`new Promise((resolve,reject)=>{let n=0;const check=()=>requestAnimationFrame(()=>{const canvas=document.querySelector('[aria-label^="Virtual dome"]'),copy=document.createElement('canvas');copy.width=copy.height=1;const ctx=copy.getContext('2d');ctx.drawImage(canvas,canvas.width/2,canvas.height/2,1,1,0,0,1,1);const pixel=[...ctx.getImageData(0,0,1,1).data];if(pixel[2]>170&&pixel[1]>100)resolve({pixel,view:document.querySelector('[aria-label="Spectator seat"]').value});else if(n++>200)reject(Error('Zenith view did not align: '+pixel));else setTimeout(check,50);});check();})`);
 assert.equal(zenith.view,'zenith');near(zenith.pixel[0],64);assert.ok(Math.abs(zenith.pixel[1]-140)<=2);assert.ok(Math.abs(zenith.pixel[2]-217)<=2);
 const playback=await evaluate(`(async()=>{const {play,stop,engine,session}=await import('/src/state.svelte.ts');let listeners=0;const original=engine.setWorldListener;engine.setWorldListener=(...args)=>{listeners++;return original.apply(engine,args);};const ok=await play();for(let i=0;i<100&&engine.audibleCycleTime<.4;i++)await new Promise(r=>setTimeout(r,50));const time=engine.audibleCycleTime;stop();engine.setWorldListener=original;return {ok,time,listeners};})()`);assert.ok(playback.ok);assert.ok(playback.time>=.4);assert.equal(playback.listeners,0);
 await evaluate(`(async()=>{const {session}=await import('/src/state.svelte.ts');session.selectedSection=1;document.querySelector('[aria-label="Switch to master"]').click();})()`);
 const selectedPreview=await evaluate(`new Promise((resolve,reject)=>{let n=0,last='',stable=0;const check=()=>{const canvas=document.querySelector('.visual-surface canvas.master'),ctx=canvas.getContext('2d');const centre=[...ctx.getImageData(canvas.width>>1,canvas.height>>1,1,1).data],rim=[...ctx.getImageData(Math.round(canvas.width*650/1024),canvas.height>>1,1,1).data],key=centre+':'+rim;stable=key===last?stable+1:0;last=key;if(n>10&&stable>=5&&centre[2]<30&&rim[2]>100)resolve({centre,rim});else if(n++>300)reject(Error('Stopped section preview did not reach section 2: '+key));else setTimeout(check,50);};check();})`);
 await evaluate(`(async()=>{const {session}=await import('/src/state.svelte.ts');session.selectedSection=-1;document.querySelector('[aria-label="Switch to dome"]').click();})()`);
 const screenshot=await send('Page.captureScreenshot',{format:'png'});await writeFile(new URL('zenith-desktop.png',output),Buffer.from(screenshot.data,'base64'));
 await send('Emulation.setDeviceMetricsOverride',{width:380,height:740,deviceScaleFactor:1,mobile:true});await evaluate('new Promise(r=>setTimeout(r,100))');const mobile=await evaluate('({width:innerWidth,scrollWidth:document.documentElement.scrollWidth})');assert.ok(mobile.scrollWidth<=mobile.width);
 const shot=await send('Page.captureScreenshot',{format:'png'});await writeFile(new URL('zenith-mobile.png',output),Buffer.from(shot.data,'base64'));await send('Emulation.clearDeviceMetricsOverride');
 let movie;
 if(review){
  await evaluate(`document.querySelector('.visual-surface').style.display='none'`);let done=false;
  const job=evaluate(`(async()=>{const {exportDome}=await import('/src/capture/dome-export.ts');window.__zFiles=new Map();return exportDome({source:${JSON.stringify(source)},seed:3181,name:'z-tunnel',size:512,fps:30,master:.6,files:{video:true,images:false,surround:false,stereo:true,score:true}},{async write(path,blob){window.__zFiles.set(path,blob);},async finish(){}},new AbortController().signal,message=>window.__zStatus=message);})()`);job.then(()=>done=true,()=>done=true);
  while(!done){await Promise.race([job,new Promise(r=>setTimeout(r,3000))]);if(!done)console.log(await evaluate('window.__zStatus'));}movie=await job;
  for(const name of ['z-tunnel-domemaster.mp4','z-tunnel-ST.wav','z-tunnel.syn','export.json']){
   const length=await evaluate(`(async()=>{const blob=window.__zFiles.get(${JSON.stringify(name)});window.__zTransfer=await new Promise(resolve=>{const r=new FileReader();r.onload=()=>resolve(r.result.split(',')[1]);r.readAsDataURL(blob);});return window.__zTransfer.length;})()`),chunks=[];
   for(let at=0;at<length;at+=1048576)chunks.push(Buffer.from(await evaluate(`window.__zTransfer.slice(${at},${at+1048576})`),'base64'));await writeFile(new URL(name,output),Buffer.concat(chunks));await evaluate('window.__zTransfer=null');
  }
  const probe=JSON.parse(execFileSync('ffprobe',['-v','error','-show_entries','stream=codec_name,width,height,r_frame_rate,duration,nb_frames,channels,sample_rate','-of','json',new URL('z-tunnel-domemaster.mp4',output).pathname],{encoding:'utf8'}));
  const video=probe.streams.find(s=>s.width),audio=probe.streams.find(s=>s.channels);assert.equal(video.width,512);assert.equal(video.height,512);assert.equal(video.nb_frames,'1440');assert.equal(video.r_frame_rate,'30/1');assert.equal(Number(video.duration),48);assert.equal(audio.channels,2);assert.equal(Number(audio.duration),48);
  const samples=name=>{const b=execFileSync('ffmpeg',['-v','error','-i',new URL(name,output).pathname,'-map','0:a','-f','f32le','-ac','1','pipe:1'],{maxBuffer:32*1024*1024});return new Float32Array(b.buffer.slice(b.byteOffset,b.byteOffset+b.length));};
  const pcm=samples('z-tunnel-ST.wav'),decoded=samples('z-tunnel-domemaster.mp4');assert.equal(pcm.length,2304000);assert.equal(decoded.length,pcm.length);const lags=[];
  for(const t of [0,8,16,24,32,40]){const start=t*48000;let best=0,error=Infinity;for(let lag=-128;lag<=128;lag++){let sum=0;for(let i=start+128;i<start+1920;i++)sum+=(pcm[i]-decoded[i+lag])**2;if(sum<error){best=lag;error=sum;}}lags.push(best);assert.ok(Math.abs(best)<=2,JSON.stringify(lags));}
  movie={...movie,probe,cueLagSamples:lags};console.log(JSON.stringify({movie},null,2));
 }
 assert.deepEqual(errors,[]);const result={pass:true,checks,zenith,selectedPreview,playback,mobile,movie};await writeFile(new URL('verification.json',output),JSON.stringify(result,null,2));console.log(JSON.stringify({...result,movie:movie?{duration:movie.duration,cueLagSamples:movie.cueLagSamples}:undefined},null,2));
});
