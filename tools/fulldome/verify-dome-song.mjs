// SPDX-License-Identifier: 0BSD
import assert from 'node:assert/strict';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {withBrowser} from './browser.mjs';
const output=new URL('../../output/dome-song/',import.meta.url);
const review=process.argv.includes('--review');
const source=await readFile(new URL('../../library/visuals/26-Dome-song-form.syn',import.meta.url),'utf8');
await mkdir(output,{recursive:true});
await withBrowser(async({evaluate,send,errors,url})=>{
 const checks=await evaluate(`(async()=>{
  const {compile}=await import('/src/core/parser.ts');
  const {notationOf}=await import('/src/core/notation.ts');
  const {scoreSections,sectionScore}=await import('/src/core/sections.ts');
  const {validateDomeScore,domeOptions,domeSignal}=await import('/src/capture/dome.ts');
  const {NativeVisualMaster}=await import('/src/visuals/native-master.ts');
  const score=compile(${JSON.stringify(source)});validateDomeScore(score,domeOptions({duration:120,size:128}));
  const notation=notationOf(score,{markedOnly:true}),sections=scoreSections(score);
  const host=document.createElement('div');document.body.append(host);const master=new NativeVisualMaster(128,host);
  await master.prepare(score);const copy=document.createElement('canvas');copy.width=copy.height=128;const ctx=copy.getContext('2d');
  const shots=[];for(const t of [5,25,45,65,110,119.98]){
   let result;do{result=master.render(score,t,30,120);}while(!result.ready);
   ctx.drawImage(master.canvas,0,0);const pixels=ctx.getImageData(0,0,128,128).data;let peak=0,total=0;
   for(let i=0;i<pixels.length;i+=4){peak=Math.max(peak,pixels[i],pixels[i+1],pixels[i+2]);total+=pixels[i]+pixels[i+1]+pixels[i+2];}
   shots.push({time:t,peak,total,png:master.canvas.toDataURL().split(',')[1]});
  }master.dispose();host.remove();
  return {diagnostics:score.diagnostics,duration:score.duration,events:score.events.length,sections:sections.map(s=>({name:s.name,t:s.t})),
   cues:score.hydra.map(c=>({t:c.t,dur:c.dur,transition:c.transition??0})),
   staves:notation.staves.map(s=>({name:s.key,lanes:s.lanes.length})),
   markedNames:[...new Set(score.events.filter(e=>e.scoreMark).map(e=>e.voiceName))],
   noiseUnmarked:score.events.filter(e=>e.wave==='n').every(e=>!e.scoreMark),
   phraseCounts:sections.map((s,i)=>sectionScore(score,i).events.filter(e=>e.voiceName==='melody').length),
   bassRoots:score.events.filter(e=>e.voiceName==='bass'&&e.t<10).map(e=>({t:e.t,midi:69+12*Math.log2(e.freq.start/440)})),
   beatPhases:[0,.3125,.625,20,60].map(t=>domeSignal(score,t,'b')),
   codaFade:score.outputBuses.at(-1).effects.at(-1),shots};
 })()`);
 assert.deepEqual(checks.diagnostics,[]);assert.equal(checks.duration,120);
 assert.deepEqual(checks.sections,[{name:'Intro',t:0},{name:'Bridge',t:20},{name:'Lineup',t:40},{name:'Chorus',t:60},{name:'Coda',t:100}]);
 assert.deepEqual(checks.cues.map(c=>[c.t,c.dur]),[[0,20],[20,20],[40,20],[60,40],[100,20]]);
 assert.deepEqual(checks.staves,[{name:'melody',lanes:1},{name:'chords',lanes:1},{name:'bass',lanes:1}]);
 assert.deepEqual(checks.markedNames,['melody','chords','bass']);assert.ok(checks.noiseUnmarked);
 assert.deepEqual(checks.phraseCounts,[16,16,24,64,12]);
 assert.deepEqual(checks.bassRoots.map(e=>[e.t,Math.round(e.midi)]),[[0,38],[2.5,34],[5,41],[7.5,36]]);
 assert.deepEqual(checks.beatPhases,[0,.5,0,0,0]);assert.equal(checks.codaFade.ramp.duration,20);
 for(let i=0;i<checks.shots.length;i++){
  const shot=checks.shots[i];if(i<5){assert.ok(shot.peak>30);assert.ok(shot.total>10000);}
  else assert.ok(shot.peak<4,JSON.stringify(shot));
  await writeFile(new URL(`scene-${i+1}.png`,output),Buffer.from(shot.png,'base64'));delete shot.png;
 }
 let movie;
 if(review){
  let done=false;const job=evaluate(`(async()=>{
   const {exportDome}=await import('/src/capture/dome-export.ts');window.__songFiles=new Map();
   return exportDome({source:${JSON.stringify(source)},seed:3181,name:'dome-song',size:512,fps:30,master:.6,
    files:{video:true,images:false,surround:false,stereo:true,score:true}},
    {async write(path,blob){window.__songFiles.set(path,blob);},async finish(){}},
    new AbortController().signal,message=>window.__songStatus=message);
  })()`);job.then(()=>done=true,()=>done=true);
  while(!done){await Promise.race([job,new Promise(r=>setTimeout(r,3000))]);if(!done)console.log(await evaluate('window.__songStatus'));}
  movie=await job;
  for(const name of ['dome-song-domemaster.mp4','dome-song-ST.wav','dome-song.syn','export.json']){
   const length=await evaluate(`(async()=>{const blob=window.__songFiles.get(${JSON.stringify(name)});window.__songTransfer=await new Promise(resolve=>{const r=new FileReader();r.onload=()=>resolve(r.result.split(',')[1]);r.readAsDataURL(blob);});return window.__songTransfer.length;})()`),chunks=[];
   for(let at=0;at<length;at+=1048576)chunks.push(Buffer.from(await evaluate(`window.__songTransfer.slice(${at},${at+1048576})`),'base64'));
   await writeFile(new URL(name,output),Buffer.concat(chunks));await evaluate('window.__songTransfer=null');
  }
  const probe=JSON.parse(execFileSync('ffprobe',['-v','error','-show_entries','stream=codec_name,width,height,r_frame_rate,duration,nb_frames,channels,sample_rate','-of','json',new URL('dome-song-domemaster.mp4',output).pathname],{encoding:'utf8'}));
  const video=probe.streams.find(s=>s.width),audio=probe.streams.find(s=>s.channels);
  assert.equal(video.nb_frames,'3600');assert.equal(video.width,512);assert.equal(video.r_frame_rate,'30/1');
  assert.equal(Number(video.duration),120);assert.equal(Number(audio.duration),120);assert.equal(audio.channels,2);
  const pcmProbe=JSON.parse(execFileSync('ffprobe',['-v','error','-show_entries','stream=duration,sample_rate,channels','-of','json',new URL('dome-song-ST.wav',output).pathname],{encoding:'utf8'}));
  assert.equal(Number(pcmProbe.streams[0].duration),120);assert.equal(pcmProbe.streams[0].sample_rate,'48000');movie={...movie,probe};
 }
 await send('Page.navigate',{url:new URL('/',url).href});
 await evaluate(`new Promise((resolve,reject)=>{let n=0;const check=()=>{if(document.querySelector('.cm-editor'))resolve(true);else if(n++>200)reject(Error('Editor did not load'));else setTimeout(check,50)};check()})`);
 await evaluate(`(async()=>{const {replaceSource,session}=await import('/src/state.svelte.ts');session.loop=false;replaceSource(${JSON.stringify(source)},'Dome song');document.querySelector('[aria-label="Score notation"]').click();})()`);
 const engraving=await evaluate(`new Promise((resolve,reject)=>{let n=0;const check=()=>{const host=document.querySelector('.score-host');if(host?.querySelector('svg')&&host.textContent.includes('bass'))resolve({labels:['melody','chords','bass'].filter(name=>host.textContent.includes(name)),notes:host.querySelectorAll('.vf-stavenote').length,error:document.querySelector('.score-note')?.textContent});else if(n++>300)reject(Error('SCORE did not engrave: '+document.querySelector('.score-note')?.textContent));else setTimeout(check,50);};check();})`);
 assert.deepEqual(engraving.labels,['melody','chords','bass']);assert.ok(engraving.notes>100);assert.ok(!engraving.error);
 await evaluate(`(()=>{const seat=document.querySelector('[aria-label="Spectator seat"]');if(seat){seat.value='zenith';seat.dispatchEvent(new Event('change',{bubbles:true}));}})()`);
 await evaluate('new Promise(r=>setTimeout(r,500))');
 const screenshot=await send('Page.captureScreenshot',{format:'png'});await writeFile(new URL('score-and-dome.png',output),Buffer.from(screenshot.data,'base64'));
 assert.deepEqual(errors,[]);const result={pass:true,checks,engraving,movie};
 await writeFile(new URL('verification.json',output),JSON.stringify(result,null,2));console.log(JSON.stringify({...result,movie:movie?{duration:movie.duration,frameCount:movie.frameCount}:undefined},null,2));
});
