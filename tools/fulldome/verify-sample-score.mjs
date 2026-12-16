// SPDX-License-Identifier: 0BSD
// Verify pitched samples, portable pc material, written beams and reflowing zoom.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {withBrowser} from './browser.mjs';
const file=await readFile(new URL('../../library/orchestral/05-free-reeds/bandoneon/Fuga-y-Misterio.syn',import.meta.url),'utf8');
const fuga='!b144\n'+file.slice(file.indexOf('{ban_'));
await withBrowser(async({evaluate,send,url,errors})=>{
 await send('Page.navigate',{url:new URL('/',url).href});
 const wait=expression=>evaluate(`new Promise((resolve,reject)=>{let n=0;const check=()=>{if(${expression})resolve(true);else if(n++>400)reject(Error('Timed out: '+${JSON.stringify(expression)}));else setTimeout(check,50)};check()})`);
 await wait("document.querySelector('.cm-editor')!==null");
 const set=async source=>{
  await evaluate(`(async()=>{const {replaceSource,session}=await import('/src/state.svelte.ts');session.loop=false;replaceSource(${JSON.stringify(source)},'Score verification');})()`);
  await evaluate('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))');
 };
 await set(fuga);
 await evaluate("document.querySelector('[aria-label=\"Score notation\"]').click()");
 await wait("document.querySelector('.score-host svg .vf-stavenote')!==null");
 const inspect=()=>evaluate(`(()=>{const root=document.querySelector('.score-pod');return {notes:root.querySelectorAll('.vf-stavenote').length,beams:root.querySelectorAll('.vf-beam').length,error:[...root.querySelectorAll('.score-note')].map(e=>e.textContent),text:root.querySelector('svg')?.textContent.slice(0,100)}})()`);
 const bandoneon=await inspect();assert.ok(bandoneon.notes>100);assert.ok(bandoneon.beams>0);
 await set(fuga.replace('ban_','s_'));await wait("document.querySelector('.score-host svg')?.textContent.includes('sine')");
 const sine=await inspect();assert.equal(sine.notes,bandoneon.notes);assert.equal(sine.beams,bandoneon.beams);
 const zoomState=()=>evaluate(`(()=>{const p=document.querySelector('.score-pod'),scroll=p.querySelector('.score-scroll'),host=p.querySelector('.score-host'),svg=host.querySelector('svg'),scale=new DOMMatrix(getComputedStyle(host).transform).a;const staves=[...svg.querySelectorAll('.vf-stave')];return {viewport:scroll.clientWidth,scrollWidth:scroll.scrollWidth,width:Number(svg.getAttribute('width')),scale,sheet:p.querySelector('.score-sheet').getBoundingClientRect().width,rows:new Set(staves.map(s=>Math.round(s.getBBox().y))).size,bars:staves.length}})()`);
 const zoomBefore=await zoomState();
 await evaluate("for(let i=0;i<4;i++)document.querySelector('[aria-label=\"Zoom out\"]').click()");
 await wait("Number(document.querySelector('.score-host svg').getAttribute('width'))>"+zoomBefore.width);
 const zoomAfter=await zoomState();
 assert.ok(zoomAfter.width>zoomBefore.width);assert.ok(zoomAfter.rows<zoomBefore.rows,JSON.stringify({zoomBefore,zoomAfter}));
 assert.ok(Math.abs(zoomAfter.width*zoomAfter.scale-zoomAfter.viewport)<2,JSON.stringify(zoomAfter));
 assert.ok(zoomAfter.scrollWidth<=zoomAfter.viewport+1,JSON.stringify(zoomAfter));
 await evaluate("document.querySelector('.score-scroll').dispatchEvent(new KeyboardEvent('keydown',{key:'0',bubbles:true}))");
 await wait("getComputedStyle(document.querySelector('.score-host')).transform==='matrix(1, 0, 0, 1, 0, 0)'");

 await set('!b120 s_[pc[te][ee]]:n4');await wait("document.querySelectorAll('.score-host svg .vf-stavenote').length<10");
 const pairs=await inspect();assert.equal(pairs.beams,2);
 await set('!b120 s_[pc[79te]]:n2');await evaluate('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))');
 const four=await inspect();assert.equal(four.beams,1);
 await send('Emulation.setDeviceMetricsOverride',{width:380,height:740,deviceScaleFactor:1,mobile:true});
 await evaluate('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))');
 const mobile=await inspect();assert.equal(mobile.beams,1);
 const spacing=await evaluate(`(async()=>{
  const {compile}=await import('/src/core/parser.ts');
  const {notationOf}=await import('/src/core/notation.ts');
  const {drawNotation,SCORE_METRICS}=await import('/src/visuals/score-svg.ts');
  const width=730;
  const score=compile('!b120 s_[pc '+ '024579te'.repeat(4)+']:n8');
  const model=notationOf(score,{markedOnly:true,beatsPerSystem:Math.floor((width-86)/SCORE_METRICS.BAR_WIDTH)*4});
  const host=document.createElement('div');document.body.append(host);
  try{
   const layout=await drawNotation(host,model,{width});
   const gaps=layout.notes.slice(1).flatMap((n,i)=>Math.floor(n.beat/4)===Math.floor(layout.notes[i].beat/4)?[n.x-layout.notes[i].x]:[]);
   return {systems:layout.systems.length,minimumGap:Math.min(...gaps),barWidth:SCORE_METRICS.BAR_WIDTH};
  }finally{host.remove();}
 })()`);
 assert.equal(spacing.systems,2);assert.ok(spacing.minimumGap>=24,JSON.stringify(spacing));
 assert.deepEqual(errors,[]);
 console.log(JSON.stringify({pass:true,bandoneon,sine,pairs,four,mobile,zoomBefore,zoomAfter,spacing}));
});
