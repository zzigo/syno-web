// SPDX-License-Identifier: 0BSD
import assert from 'node:assert/strict';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {withBrowser} from './browser.mjs';
await withBrowser(async({evaluate,send,frameBytes,errors,url})=>{
 const output=new URL('../../output/native-visual/',import.meta.url);await mkdir(output,{recursive:true});
 const source=await readFile(new URL('../../library/visuals/10-Native-audiovisual.syn',import.meta.url),'utf8');
 const result=await evaluate(`(async()=>{
  const {compile}=await import('/src/core/parser.ts');const {NativeVisualTexture}=await import('/src/visuals/native-texture.ts');
  const a=compile("v[s12v6'2]"),b=compile("v[s12:s3i0v6'2]"),c=compile("v[s12:s3i4v6'2]");
  const texture=new NativeVisualTexture(512);const png=score=>{texture.render(score.visual,1,3181);return texture.canvas.toDataURL()};
  const original=png(a),zero=png(b),warped=png(c);texture.dispose();return {zeroEqual:original===zero,warpedDifferent:original!==warped};
 })()`);assert.ok(result.zeroEqual);assert.ok(result.warpedDifferent);
 const meta=await evaluate(`synoDome.load(${JSON.stringify(source)},{size:512,fps:1,duration:30})`);assert.equal(meta.frames,30);
 let first,changed;for(let i=0;i<=14;i++){const png=await frameBytes(i);if(i===0)first=png;if(i===14)changed=png;}assert.notDeepEqual(first,changed);await writeFile(new URL('master.png',output),changed);
 await evaluate('synoDome.audio()');const audio=await evaluate('synoDome.metadata()');assert.equal(audio.audioFrames,1440000);
 await send('Page.navigate',{url:new URL('/',url).href});
 await evaluate(`new Promise((resolve,reject)=>{let n=0;const check=()=>{if(document.querySelector('.cm-editor'))resolve(true);else if(n++>200)reject(Error('Editor not loaded'));else setTimeout(check,50);};check();})`);
 await evaluate(`(async()=>{const {replaceSource,session}=await import('/src/state.svelte.ts');session.loop=false;replaceSource(${JSON.stringify(source)},'Native verification');})()`);
 await evaluate(`new Promise((resolve,reject)=>{let n=0;const check=()=>{if(document.querySelector('.visual-surface canvas'))resolve(true);else if(n++>200)reject(Error('WORLD visual viewer did not open'));else setTimeout(check,50);};check();})`);
 await evaluate(`new Promise(resolve=>setTimeout(resolve,700))`);
 await evaluate(`(()=>{const range=document.querySelector('.visual-surface input');range.value='14';range.dispatchEvent(new Event('input',{bubbles:true}));})()`);
 await evaluate(`new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))`);
 const desktop=await send('Page.captureScreenshot',{format:'png'});await writeFile(new URL('dome-desktop.png',output),Buffer.from(desktop.data,'base64'));
 const masterIndependent=await evaluate(`(async()=>{
  const buttons=[...document.querySelectorAll('.visual-surface button')],click=name=>buttons.find(b=>b.textContent===name).click(),settle=()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
  click('Master');await settle();const flat=document.querySelector('.visual-surface canvas.master'),before=flat.toDataURL();click('Dome');await settle();const select=document.querySelector('.visual-surface select');select.selectedIndex=2;select.dispatchEvent(new Event('change',{bubbles:true}));await settle();click('Master');await settle();const same=before===flat.toDataURL();click('Dome');return same;
 })()`);assert.ok(masterIndependent);
 // Spectator navigation must not write a WORLD audio listener, even while playing.
 const independence=await evaluate(`(async()=>{const {engine,play,stop,session}=await import('/src/state.svelte.ts');let calls=0;const original=engine.setWorldListener;engine.setWorldListener=(...args)=>{calls++;return original.apply(engine,args)};await play();await new Promise(r=>setTimeout(r,350));const canvas=document.querySelector('.visual-surface .picture canvas:last-child');canvas.dispatchEvent(new PointerEvent('pointerdown',{pointerId:1,clientX:200,clientY:200}));canvas.dispatchEvent(new PointerEvent('pointermove',{pointerId:1,clientX:260,clientY:220}));canvas.dispatchEvent(new PointerEvent('pointerup',{pointerId:1}));await new Promise(r=>setTimeout(r,200));const time=engine.audibleCycleTime;stop();engine.setWorldListener=original;return {calls,time,message:session.message};})()`);assert.equal(independence.calls,0);assert.ok(independence.time>0);
 const visualTransport=await evaluate(`(async()=>{const {replaceSource,session,engine,play,stop}=await import('/src/state.svelte.ts');replaceSource("v[s12'0.2]",'Visual-only clock');session.loop=false;await play();await new Promise(r=>setTimeout(r,500));const stopped=!engine.running;session.loop=true;await play();await new Promise(r=>setTimeout(r,500));const looping=engine.running&&engine.audibleCycleTime<=.2;stop();session.loop=false;replaceSource(${JSON.stringify(source)},'Native verification');return {stopped,looping};})()`);assert.ok(visualTransport.stopped);assert.ok(visualTransport.looping);
 await send('Emulation.setDeviceMetricsOverride',{width:380,height:740,deviceScaleFactor:1,mobile:true});
 await evaluate(`new Promise(resolve=>setTimeout(resolve,250))`);
 const mobile=await evaluate(`({width:innerWidth,scrollWidth:document.documentElement.scrollWidth,error:document.querySelector('.visual-surface .error')?.textContent})`);assert.ok(mobile.scrollWidth<=mobile.width);assert.ok(!mobile.error);
 const shot=await send('Page.captureScreenshot',{format:'png'});await writeFile(new URL('dome-mobile.png',output),Buffer.from(shot.data,'base64'));
 assert.deepEqual(errors,[]);console.log(JSON.stringify({pass:true,result,meta,masterIndependent,independence,visualTransport,mobile},null,2));
});
