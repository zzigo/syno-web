// SPDX-License-Identifier: 0BSD
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {withBrowser} from '../fulldome/browser.mjs';

await withBrowser(async({evaluate,send,errors,url})=>{
 const audio=await evaluate(`(async()=>{
  const {compile}=await import('/src/core/parser.ts'),{AudioEngine}=await import('/src/audio/engine.ts');const engine=new AudioEngine(),results=[];
  for(const [short,long] of [['f($roll,300)','lp($roll,300)'],['fh($roll,300)','hp($roll,300)'],['e(edge($roll,.4,0),.03)','decay(edge($roll,.4,0),.03)'],['|$roll|','abs($roll)']]){
   const score=expression=>compile("roll=(n1v0e0'2) roll s220'2v0:[="+expression+"],3");
   const a=score(short),b=score(long);if(a.diagnostics.length||b.diagnostics.length)throw Error(JSON.stringify([a.diagnostics,b.diagnostics]));
   const x=(await engine.render(a,false,.6)).buffer.getChannelData(0),y=(await engine.render(b,false,.6)).buffer.getChannelData(0);let difference=0,peak=0;
   for(let i=0;i<x.length;i++){if(!Number.isFinite(x[i])||!Number.isFinite(y[i]))throw Error('Nonfinite aliases');difference=Math.max(difference,Math.abs(x[i]-y[i]));peak=Math.max(peak,Math.abs(x[i]));}
   results.push({short,long,difference,peak});
  }return results;
 })()`);
 for(const pair of audio){assert.equal(pair.difference,0,JSON.stringify(pair));assert.ok(pair.peak>1e-5);}
 await send('Page.navigate',{url:new URL('/',url).href});
 await evaluate(`new Promise((resolve,reject)=>{let n=0;const poll=()=>{if(document.querySelector('[aria-label="Language and shortcuts"]'))resolve(true);else if(n++>300)reject(Error('App failed to load'));else setTimeout(poll,30);};poll();})`);
 await evaluate(`document.querySelector('[aria-label="Language and shortcuts"]').click();new Promise(r=>setTimeout(r,100))`);
 await evaluate(`(()=>{const button=[...document.querySelectorAll('.help-mode button')].find(b=>b.textContent==='commands');if(!button)throw Error('Missing command index');button.click();})()`);
 await evaluate(`new Promise(r=>setTimeout(r,400))`);
 const ascending=await evaluate(`(()=>{const root=document.querySelector('[aria-label="Command index"]');return [...root.querySelectorAll('[data-command]')].map(e=>e.dataset.commandDomain+':'+e.dataset.command);})()`);assert.ok(ascending.length>300);
 await evaluate(`(()=>{document.querySelector('[aria-label="Command index order"]').click();})()`);await evaluate(`new Promise(r=>setTimeout(r,50))`);
 const descending=await evaluate(`[...document.querySelectorAll('[data-command]')].map(e=>e.dataset.commandDomain+':'+e.dataset.command)`);assert.deepEqual(descending,[...ascending].reverse());
 await evaluate(`(()=>{document.querySelector('[aria-label="Command index order"]').click();document.querySelector('[aria-label="Command index context"]').dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowDown',bubbles:true}));[...document.querySelectorAll('[aria-label="Command index context options"] button')].find(b=>b.textContent==='formula').click();const search=document.querySelector('[aria-label="Search language and shortcuts"]');search.value='f()';search.dispatchEvent(new Event('input',{bubbles:true}));})()`);await evaluate(`new Promise(r=>setTimeout(r,80))`);
 const filtered=await evaluate(`(()=>{const entry=document.querySelector('[data-command="f()"][data-command-domain="Formula"]');return {visible:!!entry,text:entry?.textContent,groups:document.querySelectorAll('.index-topic-heading').length};})()`);assert.ok(filtered.visible&&filtered.groups>0);assert.match(filtered.text,/alias of lp/);
 const output=new URL('../../output/simulation-review/',import.meta.url);await mkdir(output,{recursive:true});
 const shot=await send('Page.captureScreenshot',{format:'png'});await writeFile(new URL('command-index-desktop.png',output),Buffer.from(shot.data,'base64'));
 await evaluate(`(()=>{const entry=document.querySelector('[data-command="f()"][data-command-domain="Formula"]');entry.open=true;entry.querySelector('li button').click();})()`);await evaluate(`new Promise(r=>setTimeout(r,100))`);
 const reference=await evaluate(`(()=>{const section=document.querySelector('.help-section.focused');return {mode:[...document.querySelectorAll('.help-mode button')].find(b=>b.getAttribute('aria-pressed')==='true')?.textContent,title:section?.dataset.helpSection,aliases:!!document.querySelector('[aria-label="Formula aliases"]')};})()`);assert.equal(reference.mode,'guide');assert.ok(reference.title?.startsWith('Signals '));assert.ok(reference.aliases);
 await evaluate(`(()=>{[...document.querySelectorAll('.help-mode button')].find(b=>b.textContent==='commands').click();})()`);await send('Emulation.setDeviceMetricsOverride',{width:380,height:800,deviceScaleFactor:1,mobile:true});await evaluate(`new Promise(r=>setTimeout(r,150))`);
 const mobile=await evaluate(`(()=>{const root=document.querySelector('[aria-label="Command index"]'),r=root.getBoundingClientRect();return {left:r.left,right:r.right,width:innerWidth,scrollWidth:root.scrollWidth,clientWidth:root.clientWidth};})()`);assert.ok(mobile.left>=0&&mobile.right<=mobile.width&&mobile.scrollWidth<=mobile.clientWidth+1,JSON.stringify(mobile));
 const mobileShot=await send('Page.captureScreenshot',{format:'png'});await writeFile(new URL('command-index-mobile.png',output),Buffer.from(mobileShot.data,'base64'));
 assert.deepEqual(errors,[]);const report={pass:true,audio,entries:ascending.length,filtered,reference,mobile};await writeFile(new URL('aliases-index-verification.json',output),JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));
});
