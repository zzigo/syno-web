// SPDX-License-Identifier: 0BSD
import test from 'node:test';
import assert from 'node:assert/strict';
import {compile} from '../src/core/parser';
import {parseControl} from '../src/core/control-functions';
import {signalFormula} from '../src/core/signal-functions';
import {createSignalReader} from '../src/audio/signal-kernel.js';
import {voiceSources,eventUsesInput} from '../src/audio/param-mod';
import {scoreHasSignalFormulas} from '../src/audio/signal-functions';
import {syntaxSpans} from '../src/editor/syntax';
import {sectionScore} from '../src/core/sections';

const formula=(source:string)=>signalFormula(parseControl(source),{definitions:new Map(),tables:new Map()},name=>assert.ok(['s','t','u'].includes(name)));
const reader=(source:string,rate=1000)=>createSignalReader(formula(source),rate);
const run=(source:string,samples:number[],rate=1000)=>{const read=reader(source,rate);return samples.map((x,i)=>read([x],i/rate,i/samples.length));};
const ok=(source:string)=>{const score=compile(source);assert.deepEqual(score.diagnostics,[],source);return score;};

test('audio formulas reuse colon, named analytic definitions, arithmetic and multiple raw taps',()=>{
  const source="pressure=[=follow($roll,.01,.1)] roll=(n1v0'4) wind=(s200v0'4e0) roll wind s220v0:[=clip(pressure*$wind,0,1)],3'4";
  const score=ok(source);
  const mod=score.events.at(-1)!.paramMods![0].link;
  assert.equal(mod.kind,'formula');if(mod.kind!=='formula')return;
  assert.deepEqual(mod.inputs,[{kind:'voice',name:'roll'},{kind:'voice',name:'wind'}]);assert.equal(mod.depth.start,3);
  assert.deepEqual([...voiceSources(score.events)],['roll','wind']);assert.ok(scoreHasSignalFormulas(score));
  assert.equal(ok("s220v3:s4i2'4").events[0].paramMods![0].link.kind,'osc');
  assert.equal(ok("s220f5:n1:q4i2'4").events[0].paramMods![0].link.kind,'noise');
  const spans=syntaxSpans(source),at=source.indexOf('$roll');
  assert.ok(spans.some(s=>s.from===at&&s.cls==='syno-hydra-signal'));
});
test('formulas drive buses, read input channels and preserve temporal depth paths',()=>{
  const score=ok("roll=(s200v0e0'4) roll {s220'4}v0:[=decay(edge($roll,.5,0),.02)],3>1'4");
  const link=score.outputBuses[0].effects[0].mod!;assert.equal(link.kind,'formula');assert.equal(link.depth.end,1);
  const input=ok("s220v0:[=follow($i2,.01,.1)],3'4").events[0];assert.ok(eventUsesInput(input));
});
test('invalid audio formulas fail before DSP and ordinary controls keep their old rate',()=>{
  for(const [source,message] of [
    ["s220v0:[=$missing],3'2",/No audio source/],
    ["s220v0:[=edge(sin($t),.2,.4)],3'2",/low < high/],
    ["s220v0:[=decay(1,-1)],3'2",/nonnegative/],
    ["s220v0:[=follow(1,-.1,.1)],3'2",/nonnegative/],
    ["s220v0:[=eval(1)],3'2",/Unknown audio function/],
    ["s220v0:[=lag(1)],3'2",/2 audio arguments/],
    ["s220v0:[=?],3'2",/seeded noise source/],
    ["aa=[=bb] bb=[=aa] s220v0:[=aa],3'2",/Circular audio formula/],
    ["s220v0:[=1+"+'1+'.repeat(140)+"1],3'2",/256 nodes/],
    ["s220v[=follow(1,.1,.2)]'2",/Unknown control function/],
  ] as const)assert.match(compile(source).diagnostics[0]?.message??'',message,source);
});
test('edge hysteresis emits exactly one sample, stays disarmed in its dead band, and resets locally',()=>{
  assert.deepEqual(run('edge($s,.6,.2)',[0,.7,.5,.65,.3,.1,.4,.8,.8]),[0,1,0,0,0,0,0,1,0]);
  assert.deepEqual(run('edge($s,.6,.2)',[.7,.7]),[1,0]);
});
test('trigger envelopes and memory use exact sample counts',()=>{
  const trigger=[0,1,0,0,1,0];
  const env=run('decay($s,.01)',trigger);assert.equal(env[1],1);assert.ok(Math.abs(env[2]-Math.exp(-.1))<1e-12);assert.equal(env[4],1);
  assert.deepEqual(run('since($s)',trigger),[0,0,.001,.002,0,.001]);
  assert.deepEqual(run('interval($s)',trigger),[0,0,0,0,.003,.003]);
  assert.deepEqual(run('hold($t,edge($s,.5,0))',trigger),[0,.001,.001,.001,.004,.004]);
});
test('conditioning acts on actual samples, not 100 Hz control points',()=>{
  const rate=48000,count=4800,signal=Array.from({length:count},(_,i)=>Math.sin(2*Math.PI*5000*i/rate));
  const energy=(a:number[])=>a.reduce((sum,x)=>sum+x*x,0)/a.length;
  assert.ok(energy(run('lp($s,50)',signal,rate))<energy(signal)*.001);
  assert.ok(energy(run('hp($s,50)',signal,rate))>energy(signal)*.9);
  const level=run('follow($s,.001,.01)',signal,rate);assert.ok(level.at(-1)!>.4);assert.ok(level.every(x=>x>=0));
  const lag=run('lag(abs($s),.01)',[-1,-1,-1]);assert.ok(lag[1]>lag[0]&&lag[2]<1);
});
test('block boundaries do not change local memory; bad arithmetic cannot poison a state',()=>{
  const samples=Array.from({length:2000},(_,i)=>Math.sin(i*.1)),source='decay(edge(lag($s,.001),.5,-.2),.02)';
  const expected=run(source,samples),read=reader(source),actual:number[]=[];
  for(let start=0;start<samples.length;start+=128)for(let i=start;i<Math.min(start+128,samples.length);i++)actual.push(read([samples[i]],i/1000,i/samples.length));
  assert.deepEqual(actual,expected);
  assert.ok(run('lag(1/($s-$s),.01)',samples).every(Number.isFinite));
});
test('selected sections retain formula data and repeat compilation is deterministic',()=>{
  const source=";<First>\nroll=(s200v0e0'2) roll s220v0:[=decay(edge($roll,.5,0),.03)],3'2\n;<Second>\nroll s330v0:[=decay(edge($roll,.5,0),.03)],3'2";
  const score=ok(source);assert.deepEqual(ok(source),score);
  const selected=sectionScore(score,1);assert.ok(selected.events.some(e=>e.paramMods?.[0].link.kind==='formula'));
});

test('section entry slices > depth automation without preserving earlier trigger state',()=>{
  const score=ok("s220'4v0:[=decay(edge(sin(tau*3*$t),.5,0),.03)],3>1'4");
  score.sections=[{name:'Entry',t:2,from:0,to:0}];
  const section=sectionScore(score,1);
  assert.equal(section.events[0].paramMods![0].link.depth.start,2);
  assert.equal(section.events[0].paramMods![0].link.depth.end,1);
});
