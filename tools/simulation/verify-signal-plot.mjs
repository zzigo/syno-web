// SPDX-License-Identifier: 0BSD
import assert from 'node:assert/strict';
import {readFile,readdir,mkdir,writeFile} from 'node:fs/promises';
import {withBrowser} from '../fulldome/browser.mjs';
const directory=new URL('../../library/signals/',import.meta.url);
const lessons=await Promise.all((await readdir(directory)).filter(f=>f.endsWith('.syn')).sort().map(async file=>({file,source:await readFile(new URL(file,directory),'utf8')})));
await withBrowser(async({evaluate,send,errors,url})=>{
  const result=await evaluate(`(async()=>{
    const {compile}=await import('/src/core/parser.ts'),{AudioEngine}=await import('/src/audio/engine.ts');
    const engine=new AudioEngine();engine.volume=0;engine.loop=false;
    const source="wave=[=sin(tau*2*$t)] pulse=[=edge(wave,.5,0)] release=[=decay(pulse,.03)] s220'2v0:[=release],3";
    const base=compile(source),score=compile(source+'\\n!vplot[wave pulse release]');if(score.diagnostics.length)throw Error(JSON.stringify(score.diagnostics));
    const a=(await engine.render(base,false,.6)).buffer.getChannelData(0),b=(await engine.render(score,false,.6)).buffer.getChannelData(0);let pcmError=0;
    for(let i=0;i<a.length;i++)pcmError=Math.max(pcmError,Math.abs(a[i]-b[i]));
    await engine.start(score);const deadline=performance.now()+10000;while(engine.signalPlots.some(t=>(t.points.at(-1)?.t??0)<1.15)||!engine.signalPlots.length){if(performance.now()>deadline)throw Error('Plot did not receive audio frames');await new Promise(r=>setTimeout(r,20));}
    const traces=engine.signalPlots.map(t=>({label:t.label,points:t.points.length,peak:Math.max(...t.points.map(p=>p.high)),low:Math.min(...t.points.map(p=>p.low)),last:t.points.at(-1)?.t}));
    engine.stop();const stopped=JSON.stringify(engine.signalPlots);await new Promise(r=>setTimeout(r,120));const retained=stopped===JSON.stringify(engine.signalPlots);
    // A waveform used only by the plot must get a tap, while its v0 output stays muted.
    const rawSource="roll=(n1'2v0e0) roll";await engine.start(compile(rawSource));await new Promise(r=>setTimeout(r,200));engine.refreshSourceRanges(compile(rawSource+"\\n!vplot[$roll]"));await new Promise(r=>setTimeout(r,500));
    const rawPeak=Math.max(...engine.signalPlots[0].points.map(p=>p.high)),level=engine.level;engine.stop();
    engine.loop=true;await engine.start(compile("wave=[=sin(tau*3*$t)] !vplot[wave] s220'0.4v0:[=wave],2"));await new Promise(r=>setTimeout(r,1400));
    const loop={cycle:engine.cycle,points:engine.signalPlots[0].points.length,last:engine.signalPlots[0].points.at(-1)?.t,runs:engine.plotRuns.size};engine.stop();await engine.dispose();
    return {pcmError,traces,retained,rawPeak,level,loop};
  })()`);
  assert.equal(result.pcmError,0);assert.ok(result.retained);assert.ok(result.traces.every(t=>t.points>200&&t.last>1),JSON.stringify(result));
  assert.equal(result.traces.find(t=>t.label==='pulse').peak,1);assert.ok(result.rawPeak>.1);assert.equal(result.level,0);assert.ok(result.loop.cycle>=2&&result.loop.runs<=4&&result.loop.last<=.4);
  const renders=[];
  for(const lesson of lessons){
    const render=await evaluate(`(async()=>{const {compile}=await import('/src/core/parser.ts'),{AudioEngine}=await import('/src/audio/engine.ts');const score=compile(${JSON.stringify(lesson.source)});if(score.diagnostics.length)throw Error(JSON.stringify(score.diagnostics));const data=(await new AudioEngine().render(score,false,.6)).buffer.getChannelData(0);let peak=0;for(const x of data){if(!Number.isFinite(x))throw Error('Nonfinite lesson audio');peak=Math.max(peak,Math.abs(x));}return {duration:score.duration,peak};})()`);
    assert.ok(render.peak>1e-5,JSON.stringify({file:lesson.file,...render}));renders.push({file:lesson.file,...render});
  }
  await send('Page.navigate',{url:new URL('/',url).href});
  await evaluate(`new Promise((resolve,reject)=>{let n=0;const tick=()=>{if(document.querySelector('[aria-label="Studies"]'))resolve(true);else if(n++>300)reject(Error('App did not load'));else setTimeout(tick,50);};tick();})`);
  await evaluate(`(async()=>{const state=await import('/src/state.svelte.ts');window.__plotState=state;state.replaceSource(${JSON.stringify(lessons[7].source)});state.engine.volume=0;state.session.loop=false;await state.play();})()`);
  await evaluate(`new Promise(r=>setTimeout(r,900))`);
  const canvasSelector='.growth-pod.background[data-visualization="plot"] canvas.fold-canvas';
  const desktop=await evaluate(`(()=>{const canvas=document.querySelector('${canvasSelector}');return {visible:!!canvas,canvas:canvas?{width:canvas.width,height:canvas.height}:null,label:canvas?.getAttribute('aria-label'),floating:!!document.querySelector('.signal-plot')};})()`);
  assert.ok(desktop.visible&&desktop.canvas.width>0&&desktop.canvas.height>0);assert.match(desktop.label,/wave, pulse, release/);assert.equal(desktop.floating,false);
  const output=new URL('../../output/simulation-review/',import.meta.url);await mkdir(output,{recursive:true});
  await evaluate(`document.querySelector('[aria-label="Freeze signal plot"]').click();new Promise(r=>setTimeout(r,50))`);
  const before=await evaluate(`document.querySelector('${canvasSelector}').toDataURL()`);await evaluate(`new Promise(r=>setTimeout(r,200))`);assert.equal(await evaluate(`document.querySelector('${canvasSelector}').toDataURL()`),before);
  await evaluate(`document.querySelector('[aria-label="Freeze signal plot"]').click();window.dispatchEvent(new KeyboardEvent('keydown',{key:'2',code:'Digit2',ctrlKey:true,bubbles:true}));new Promise(r=>setTimeout(r,200))`);
  const screenshot=await send('Page.captureScreenshot',{format:'png'});await writeFile(new URL('signal-plot-desktop.png',output),Buffer.from(screenshot.data,'base64'));
  await send('Emulation.setDeviceMetricsOverride',{width:380,height:800,deviceScaleFactor:1,mobile:true});await evaluate(`new Promise(r=>setTimeout(r,120))`);
  const mobile=await evaluate(`(()=>{const r=document.querySelector('${canvasSelector}').getBoundingClientRect();return {left:r.left,right:r.right,width:innerWidth};})()`);assert.ok(mobile.left>=0&&mobile.right<=mobile.width);
  const mobileShot=await send('Page.captureScreenshot',{format:'png'});await writeFile(new URL('signal-plot-mobile.png',output),Buffer.from(mobileShot.data,'base64'));
  await evaluate(`window.__plotState.chooseVisualization('cube');new Promise(r=>setTimeout(r,80))`);assert.equal(await evaluate(`!!document.querySelector('${canvasSelector}')`),false);
  const changed=await evaluate(`window.__plotState.session.source`);assert.ok(!changed.includes('!vplot['));
  await evaluate(`window.__plotState.stop()`);
  assert.deepEqual(errors,[]);const report={pass:true,...result,renders,desktop,mobile};await writeFile(new URL('signal-plot-verification.json',output),JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));
});
