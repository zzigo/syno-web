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

test('SC CombC, AllpassC, Dust, Saw and Formlet recurrences (Holographic port)',()=>{
  const impulse=(src:string,n:number)=>{const r=reader(src);return Array.from({length:n},(_,i)=>r([i===0?1:0],i/1000,0));};
  // comb: delay 10 samples, decay = time to −60 dB, so fb=.001^(.01/.02)=.0316: echoes at 10, 20 …
  const c=impulse('comb($s,.01,.02)',31);
  assert.equal(c[10],1);assert.ok(Math.abs(c[20]-Math.sqrt(.001))<1e-9);assert.ok(Math.abs(c[30]-.001)<1e-9);assert.equal(c[5],0);
  // allpass: −fb now, then (1−fb²) at the delay
  const a=impulse('allpass($s,.01,.02)',11),fb=Math.sqrt(.001);
  assert.ok(Math.abs(a[0]+fb)<1e-9);assert.ok(Math.abs(a[10]-(1-fb*fb))<1e-9);
  const sum=impulse('allpass($s,.01,.02)',400).reduce((e,v)=>e+v*v,0);assert.ok(Math.abs(sum-1)<1e-6,'allpass keeps energy');
  // dust: about density impulses per second, heights 0..1
  const d=reader('dust(50)',48000);let hits=0,max=0;for(let i=0;i<48000*4;i++){const v=d([0],0,0);if(v){hits++;max=Math.max(max,v);}}
  assert.ok(hits>160&&hits<240,String(hits));assert.ok(max<=1&&max>.5);
  const s=reader('saw(250)');assert.deepEqual([0,1,2,3,4].map(()=>Number(s([0],0,0).toFixed(3))),[-.5,0,.5,-1,-.5]);
  // formlet: rings at its centre, silent before input
  const fr=reader('formlet($s,50,.003,.2)');const y=Array.from({length:400},(_,i)=>fr([i===0?1:0],0,0));
  const zc=y.slice(20).filter((v,i,arr)=>i&&Math.sign(v)!==Math.sign(arr[i-1])).length;assert.ok(zc>=36&&zc<=40,String(zc));
  assert.throws(()=>formula('comb($s,2,1)'),/at most 1 second/);
});

test('Y950 is a hysteretic regime location; Y555 adapts; mix, range and recipe parameters', () => {
  const read=(f:string,names=['x'])=>createSignalReader(parseControl(f),48000,names,1);
  const y=read('Y950($x)'),step=read('step($x-.5)');let differ=0,edges=0,last=0;
  for(let i=0;i<48000*10;i++){const v=new Float64Array([.5+.3*Math.sin(2*Math.PI*.35*i/48000)]);const q=y(v,0,0);if(q!==step(v,0,0))differ++;if(q!==last)edges++;last=q;}
  assert.equal(edges,7);assert.ok(differ<.02*480000,'Y950 stays within ±.01 of SC step');
  const y3=read('Y900($x,3)'),seen=new Set<number>();for(let i=0;i<48000;i++)seen.add(y3(new Float64Array([i/48000]),0,0));
  assert.deepEqual([...seen],[0,1,2]);
  const range=read('$x[100:300]');assert.deepEqual([-1,0,1].map(v=>range(new Float64Array([v]),0,0)),[100,200,300]);
  assert.equal(read('mix(2,6,$x)')(new Float64Array([.25]),0,0),3);
  assert.throws(()=>parseControl('Y95($x)'),/three digits/);
  const score=compile(`!b72\nlift=[=$1*$x+$2]\n$x=[=.5]\n$y=[=lift(2,1)]\ns0v0:[=$y],1e0'1`,1);
  assert.deepEqual(score.diagnostics,[]);
  assert.match(compile(`lift=[=$1+$2]\n$y=[=lift(2)]\ns0v0:[=$y],1e0'1`,1).diagnostics[0]?.message??'',/\$2 is a recipe parameter/);
});

test('{…}A+B sends one body to parallel chains; p±w with lr(l,r) is an L/R pair', () => {
  const shape=(s:ReturnType<typeof compile>)=>JSON.stringify({buses:s.outputBuses.map(b=>b.effects.map(e=>[e.kind,e.value])),events:s.events.map(e=>[e.freq,e.pan,e.paramMods?.map(m=>(m.link as {expression?:unknown}).expression)])});
  const sent=compile(`{ s220v4'2 {s330v3'2}d.1g.5 }v5+r9,0.8,0.3,0.7f7000v3`,1),written=compile(`{ s220v4'2 {s330v3'2}d.1g.5 }v5 { s220v4'2 {s330v3'2}d.1g.5 }r9,0.8,0.3,0.7f7000v3`,1);
  assert.deepEqual(sent.diagnostics,[]);assert.equal(shape(sent),shape(written));
  assert.equal(compile(`{ s220v4'2 }v5+v2+r9v3`,1).outputBuses.length,3);
  assert.match(compile(`{ s220v4'2 }v5+`,1).diagnostics[0]?.message??'',/another processor chain/);
  const pre=`$a=[=osc(3)]\n$b=[=osc(5)]\n`;
  assert.equal(shape(compile(pre+`s0p±1v0:[=lr($a,$b*2)],9e0'4`,1)),shape(compile(pre+`s0p-1v0:[=$a],9e0'4\ns0p1v0:[=$b*2],9e0'4`,1)));
  assert.deepEqual(compile(`s0p+-.5v0'4`,1).events.map(e=>e.pan?.start),[-.5,.5]);
  assert.match(compile(pre+`$c=[=lr($a,$b)]\ns0v0:[=$c],9e0'4`,1).diagnostics[0]?.message??'',/p±1 voice/);
});
