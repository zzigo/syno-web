// SPDX-License-Identifier: 0BSD
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {compile} from '../src/core/parser';
import {presets} from '../src/core/presets';
import {helpSections,helpChapters,searchHelp} from '../src/core/help-content';
import {contextCommandAt} from '../src/core/context-command';
import {syntaxSpans} from '../src/editor/syntax';
import {scoreInputChannels} from '../src/audio/param-mod';
import {setViewMessage,musicalCanonical} from '../src/core/visualization';
import {drawSignalPlot} from '../src/visuals/signal-plot';

test('every progressive signal lesson is registered, served and present in visible Help',()=>{
  const files=readdirSync(new URL('../library/signals/',import.meta.url)).filter(f=>f.endsWith('.syn')).sort();assert.equal(files.length,11);
  const chapter=helpChapters.find(c=>c.title==='Signals & arithmetic');assert.ok(chapter);assert.equal(chapter.sections.length,11);
  for(const file of files){
    const code=readFileSync(new URL('../library/signals/'+file,import.meta.url),'utf8');
    const preset=presets.find(p=>p.file==='signals/'+file);assert.ok(preset,file);assert.equal(preset.category,'Timbre');assert.equal(preset.group,'Signals & arithmetic');assert.equal(preset.code,code);
    assert.equal(readFileSync(new URL('../public/library/signals/'+file,import.meta.url),'utf8'),code);
    const score=compile(code);assert.deepEqual(score.diagnostics,[],file);assert.ok(score.signalPlot);assert.ok(score.signalPlot.traces.length<=4);
    const section=chapter.sections.find(s=>s.title==='Signals '+preset.name);assert.ok(section);assert.ok(section.html.includes('!vplot'));
    assert.ok(searchHelp(section.title).includes(section));
  }
});
test('plots are view requests and do not create or change sounding events',()=>{
  const source="wave=[=sin(tau*$t)] s220'4v0:[=wave],3",base=compile(source),plot=compile(source+'\n!vplot');
  assert.deepEqual(plot.diagnostics,[]);assert.deepEqual(plot.events,base.events);assert.deepEqual(plot.outputBuses,base.outputBuses);assert.equal(plot.duration,base.duration);assert.equal(plot.signalPlot!.traces.length,1);
  const named=compile("!vplot[$roll pressure]\npressure=[=follow($roll,.01,.1)] roll=(n1v0'4) roll s220'4v0:[=pressure],3");assert.deepEqual(named.diagnostics,[]);assert.deepEqual(named.signalPlot!.traces.map(t=>t.label),['$roll','pressure']);
  const input=compile("!vplot[$i2]\ns220'4");assert.deepEqual(input.diagnostics,[]);assert.deepEqual(scoreInputChannels(input),[]);assert.deepEqual(scoreInputChannels(input,true),[2]);
  assert.equal(plot.visualization,'plot');
  assert.equal(musicalCanonical(plot.canonical),musicalCanonical(base.canonical));
  assert.equal(setViewMessage(source+'\n!vplot[wave]','plot',compile(source+'\n!vplot[wave]').viewMessages),source+'\n!vplot[wave]');
  const cube=setViewMessage(source+'\n!vplot[wave]','cube',compile(source+'\n!vplot[wave]').viewMessages);
  assert.ok(!cube.includes('!vplot'));assert.equal(compile(cube).visualization,'cube');assert.equal(musicalCanonical(compile(cube).canonical),musicalCanonical(base.canonical));
});
test('plot diagnostics catch empty, unknown, nested and over-budget requests',()=>{
  for(const [source,message] of [
    ["!vplot[] s220",/Name a formula/],['!vplot s220',/needs an audio-source formula/],
    ['!vplot[missing] s220',/Unknown audio formula/],['!vplot[$missing] s220',/No audio source/],
    ['!vplot[$t $t $t $t $t] s220',/at most four/],['(!vplot[$t] s220)',/score level/],
    ['!vplot[$t s220',/Close !vplot/]
  ] as const)assert.match(compile(source).diagnostics[0]?.message??'',message,source);
});
test('vplot is one highlighted view message and cursor Help targets the visible lesson',()=>{
  const source='!vplot[pressure]';
  assert.ok(syntaxSpans(source).some(s=>s.from===0&&s.to===6&&s.cls==='syno-message'));
  const command=contextCommandAt(source,3);assert.equal(command?.section,'Signals 01 · Time and plot');assert.ok(helpSections.some(s=>s.title===command?.section));
  for(const functionName of ['lag','lp','follow','edge','hold','since']){
    const code='formula=[='+functionName+'(1,.2,.1)]',command=contextCommandAt(code,code.indexOf(functionName)+1);
    assert.ok(command?.section.startsWith('Signals '));assert.ok(helpSections.some(s=>s.title===command?.section));
  }
});

test('separate rows report measured extrema while their axes still include zero',()=>{
  const text:string[]=[];
  const ctx={clearRect(){},fillText(value:string){text.push(value);},beginPath(){},moveTo(){},lineTo(){},stroke(){}} as unknown as CanvasRenderingContext2D;
  drawSignalPlot(ctx,800,600,[
    {label:'positive',points:[{t:1,low:.5,high:.75,value:.6}]},
    {label:'negative',points:[{t:1,low:-2,high:-1,value:-1.5}]}
  ],[],4);
  assert.ok(text.includes('positive')&&text.includes('negative'));
  assert.ok(text.includes('min 0.500   max 0.750'));
  assert.ok(text.includes('min -2.00   max -1.00'));
  assert.equal(text.filter(t=>t==='0').length,2);
});
