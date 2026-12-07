// SPDX-License-Identifier: 0BSD
import assert from 'node:assert/strict';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {withBrowser} from './browser.mjs';
const output=new URL('../../output/score-master/',import.meta.url);
const source=await readFile(new URL('../../library/visuals/26-Dome-song-form.syn',import.meta.url),'utf8');
await mkdir(output,{recursive:true});
await withBrowser(async({evaluate,send,errors,url})=>{
 await send('Emulation.setDeviceMetricsOverride',{width:1280,height:800,deviceScaleFactor:1,mobile:false});
 await send('Page.navigate',{url:new URL('/',url).href});
 const wait=expression=>evaluate(`new Promise((resolve,reject)=>{let n=0;const check=()=>{const value=(${expression});if(value)resolve(value);else if(n++>300)reject(Error('Timed out: '+${JSON.stringify(expression)}));else setTimeout(check,50)};check()})`);
 await wait("document.querySelector('.cm-editor')!==null");
 await evaluate(`(async()=>{const {replaceSource,session}=await import('/src/state.svelte.ts');session.loop=false;replaceSource(${JSON.stringify(source)},'Dome song');document.querySelector('[aria-label="Score notation"]').click();})()`);
 await wait("document.querySelector('.score-host svg')!==null");
 const zoom=await evaluate(`(()=>{
  const pod=document.querySelector('.score-pod'),host=pod.querySelector('.score-host'),plus=pod.querySelector('[aria-label="Zoom in"]'),minus=pod.querySelector('[aria-label="Zoom out"]');
  const box=plus.getBoundingClientRect();const visible=box.width>=24&&box.bottom<=innerHeight&&document.elementFromPoint(box.x+box.width/2,box.y+box.height/2)===plus;
  const before=host.style.transform;plus.click();return new Promise(resolve=>requestAnimationFrame(()=>{const after=host.style.transform;minus.click();requestAnimationFrame(()=>resolve({before,after,restored:host.style.transform,visible}));}));
 })()`);assert.ok(zoom.visible);assert.notEqual(zoom.before,zoom.after);assert.equal(zoom.before,zoom.restored);
 const engraving=await evaluate(`(async()=>{
  const {compile}=await import('/src/core/parser.ts'),{notationOf,beatAt}=await import('/src/core/notation.ts'),{drawNotation}=await import('/src/visuals/score-svg.ts');
  const score=compile(${JSON.stringify(source)}),model=notationOf(score,{markedOnly:true});
  const host=document.createElement('div');host.style.position='absolute';host.style.left='-2000px';document.body.append(host);
  const layout=await drawNotation(host,model,{width:960});const event=score.events.find(e=>e.voiceName==='chords'&&e.t===2.5);
  const note=layout.notes.find(n=>n.eventIds.includes(event.id));const result={connectors:host.querySelectorAll('.vf-system-connectors rect').length,systems:layout.systems.length,beat:note.beat,expected:beatAt(score,event.t)};host.remove();return result;
 })()`);assert.ok(engraving.connectors>=engraving.systems*2,JSON.stringify(engraving));assert.equal(engraving.beat,engraving.expected);
 const key=async(code,key,shift=false)=>{
  await evaluate(`document.dispatchEvent(new KeyboardEvent('keydown',{code:${JSON.stringify(code)},key:${JSON.stringify(key)},ctrlKey:true,shiftKey:${shift},bubbles:true,cancelable:true}))`);
  await evaluate('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))');
 };
 const cycle=[];for(let i=0;i<7;i++){await key('KeyZ','Z',true);cycle.push(await evaluate("Number(document.querySelector('.app-shell').dataset.zen??0)"));}
 assert.deepEqual(cycle,[1,2,3,4,5,6,0]);
 await key('Digit6','6');await wait("document.querySelector('.zen-world canvas.master:not(.hide)')?.width===1024");
 const master=await evaluate("({phase:document.querySelector('.app-shell').dataset.zen,toolbar:!!document.querySelector('.zen-world .toolbar'),score:!!document.querySelector('.zen-score')})");
 assert.deepEqual(master,{phase:'5',toolbar:false,score:false});
 await key('Digit7','7');await wait("document.querySelector('.zen-score .score-host svg')!==null");
 const overlay=await evaluate(`(()=>{const root=document.querySelector('.zen-score'),rect=root.getBoundingClientRect();return {blend:getComputedStyle(root).mixBlendMode,x:rect.x,width:rect.width,bottom:rect.bottom,height:rect.height,viewport:[innerWidth,innerHeight],code:[...document.querySelectorAll('.cm-editor')].some(e=>e.checkVisibility())};})()`);
 assert.equal(overlay.blend,'difference');assert.equal(overlay.x,0);assert.equal(overlay.width,1280);assert.equal(overlay.bottom,800);assert.ok(overlay.height>150&&overlay.height<520);assert.equal(overlay.code,false);
 await evaluate(`(async()=>{const {session}=await import('/src/state.svelte.ts');session.selectedSection=3;})()`);
 await wait("document.querySelector('.zen-score .score-scroll').scrollTop>1000");
 const selectedTop=await evaluate("document.querySelector('.zen-score .score-scroll').scrollTop");
 const playback=await evaluate(`(async()=>{const {play,stop,engine,session}=await import('/src/state.svelte.ts');const ok=await play();for(let i=0;i<100&&engine.audibleCycleTime<.35;i++)await new Promise(r=>setTimeout(r,50));await new Promise(r=>setTimeout(r,100));const result={ok,time:engine.audibleCycleTime,from:session.applied?.playbackRange?.from,top:document.querySelector('.zen-score .score-scroll').scrollTop,glows:document.querySelectorAll('.zen-score .score-glow').length};stop();return result;})()`);
 assert.ok(playback.ok);assert.equal(playback.from,60);assert.ok(playback.top>1000);assert.ok(playback.glows>0,JSON.stringify(playback));
 const screenshot=async name=>{const shot=await send('Page.captureScreenshot',{format:'png'});await writeFile(new URL(name,output),Buffer.from(shot.data,'base64'));};
 await screenshot('master-score.png');
 // Check difference blending over both extremes without modifying the score or master renderer.
 await evaluate("document.querySelector('.zen-world').style.visibility='hidden';document.querySelector('.stage').style.background='#fff'");
 await screenshot('score-over-white.png');
 await evaluate("document.querySelector('.stage').style.background='#000'");await screenshot('score-over-black.png');
 await evaluate("document.querySelector('.zen-world').style.visibility='';document.querySelector('.stage').style.background=''");
 await send('Emulation.setDeviceMetricsOverride',{width:380,height:740,deviceScaleFactor:1,mobile:true});
 await wait("document.querySelector('.zen-score .score-host svg')?.getAttribute('width')==='380'");
 const mobile=await evaluate("(()=>{const root=document.querySelector('.zen-score'),box=root.getBoundingClientRect();return {width:innerWidth,scrollWidth:document.documentElement.scrollWidth,overlayWidth:box.width,bottom:box.bottom,height:box.height,error:document.querySelector('.zen-score .score-note')?.textContent};})()");
 assert.ok(mobile.scrollWidth<=mobile.width);assert.equal(mobile.overlayWidth,380);assert.equal(mobile.bottom,740);assert.ok(!mobile.error,JSON.stringify(mobile));
 await screenshot('master-score-mobile.png');
 await evaluate("document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',code:'Escape',bubbles:true,cancelable:true}))");
 await wait("!document.querySelector('.app-shell').dataset.zen");
 assert.equal(await evaluate("document.querySelector('[aria-label=\"Score notation\"]').getAttribute('aria-pressed')"),'true');
 await evaluate("document.dispatchEvent(new KeyboardEvent('keydown',{key:'3',code:'Digit3',altKey:true,bubbles:true,cancelable:true}))");
 await wait("document.querySelector('.score-pod')?.checkVisibility()");
 assert.deepEqual(errors,[]);const result={pass:true,zoom,engraving,cycle,master,overlay,selectedTop,playback,mobile};
 await writeFile(new URL('verification.json',output),JSON.stringify(result,null,2));console.log(JSON.stringify(result,null,2));
});
