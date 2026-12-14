// SPDX-License-Identifier: 0BSD
import assert from 'node:assert/strict';
import {withBrowser} from '../fulldome/browser.mjs';
await withBrowser(async({evaluate,send,url,errors})=>{
 await send('Page.navigate',{url:new URL('/',url).href});
 await evaluate(`new Promise((resolve,reject)=>{let n=0;const poll=()=>{if(document.querySelector('[aria-label="Language and shortcuts"]'))resolve(true);else if(n++>300)reject(Error('App did not load'));else setTimeout(poll,30)};poll()})`);
 await evaluate(`document.querySelector('[aria-label="Language and shortcuts"]').click()`);
 await evaluate(`new Promise((resolve,reject)=>{let n=0;const poll=()=>{if(document.querySelector('.guide'))resolve(true);else if(n++>100)reject(Error('Help did not open'));else setTimeout(poll,30)};poll()})`);
 await evaluate(`(()=>{const chapter=[...document.querySelectorAll('.help-chapter')].find(e=>e.querySelector('.chapter-title')?.textContent==='timbre & effects');if(!chapter)throw Error('Missing effects chapter');chapter.open=true;})()`);await evaluate('new Promise(r=>setTimeout(r,80))');
 const sections=await evaluate(`[...document.querySelectorAll('.section-summary-title')].map(e=>e.textContent.trim()).filter(t=>/^sources (?:13|14|15|16)/i.test(t))`);assert.equal(sections.length,4,JSON.stringify(sections));
 await evaluate(`document.querySelector('.help-mode button:last-child').click()`);await evaluate('new Promise(r=>setTimeout(r,80))');
 const columns=await evaluate(`[...document.querySelectorAll('.command-columns span')].map(e=>e.textContent)`);assert.deepEqual(columns,['command','explanation','type','where']);
 const descriptions=await evaluate(`['dc','o'].map(command=>({command,text:document.querySelector('[data-command="'+command+'"][data-command-domain="Audio"] .command-description')?.textContent}))`);assert.match(descriptions[0].text,/comb/);assert.match(descriptions[1].text,/exponential/);
 await evaluate(`(()=>{const row=document.querySelector('[data-command="dc"][data-command-domain="Audio"]');row.open=true;const ref=[...row.querySelectorAll('button')].find(e=>e.textContent.startsWith('sources 13'));if(!ref)throw Error('Missing comb reference');ref.click();})()`);await evaluate('new Promise(r=>setTimeout(r,80))');
 const jumped=await evaluate(`!![...document.querySelectorAll('.help-section[open]')].find(e=>e.querySelector('summary')?.textContent.toLowerCase().includes('sources 13')&&e.querySelector('pre')?.textContent.includes('dc.2,1'))`);assert.equal(jumped,true);
 await send('Emulation.setDeviceMetricsOverride',{width:380,height:800,deviceScaleFactor:1,mobile:true});await evaluate('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))');
 const mobile=await evaluate(`(()=>{const e=document.querySelector('.guide');return {width:e.clientWidth,scrollWidth:e.scrollWidth};})()`);assert.ok(mobile.scrollWidth<=mobile.width,JSON.stringify(mobile));assert.deepEqual(errors,[]);
 console.log(JSON.stringify({pass:true,sections,columns,descriptions,jumped,mobile},null,2));
});
