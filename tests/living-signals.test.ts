// SPDX-License-Identifier: 0BSD
import test from 'node:test';
import assert from 'node:assert/strict';
import {compile} from '../src/core/parser';
import {parseControl} from '../src/core/control-functions';
import {signalFormula} from '../src/core/signal-functions';
import {createSignalReader} from '../src/audio/signal-kernel.js';

const ok=(source:string)=>{const score=compile(source);assert.deepEqual(score.diagnostics,[],source);return score;};
const formula=(source:string)=>signalFormula(parseControl(source),{definitions:new Map(),tables:new Map()},()=>{});
const reader=(source:string,rate=1000,seed=1)=>createSignalReader(formula(source),rate,['s'],seed);
const run=(source:string,samples:number[],rate=1000)=>{const read=reader(source,rate);return samples.map((x,i)=>read([x],i/rate,i/samples.length));};

test('step, cross, pulse and decay2 form a threshold family',()=>{
  assert.deepEqual(run('step($s)',[-.2,0,.3]),[0,1,1]);
  const crossings=run('cross($s,.5)',[0,.6,.4,.6]);
  assert.equal(crossings[0],0);
  assert.equal(crossings[1],1);
  assert.equal(crossings[2],1);
  assert.equal(crossings[3],1);
  // .003 s at 1000 Hz = 3 samples after the trigger edge.
  const pulse=run('pulse($s,.003)',[0,1,0,0,0,0]);
  assert.deepEqual(pulse,[0,1,1,1,0,0]);
  // decay2 is the difference of two decays: 0 on the trigger sample, then a rise/fall.
  const duck=run('decay2($s,.001,.004)',[0,1,0,0,0,0,0,0]);
  assert.equal(duck[0],0);
  assert.equal(duck[1],0);
  assert.ok(duck[2]>0.2);
  assert.ok(Math.max(...duck)>0.4);
});

test('settle reaches −60 dB on the written time while lag stays e-folding',()=>{
  const rate=1000,samples=Array.from({length:80},()=>1);
  const settle=run('settle($s,.08)',samples,rate);
  const lag=run('lag($s,.08)',samples,rate);
  assert.ok(Math.abs(1-settle[79])<0.002);
  assert.ok(lag[79]<.7);
});

test('fold and tanh stay bounded; n is seeded and order-aware',()=>{
  assert.ok(run('fold($s,-1,1)',[1.5,2.5,-1.5]).every(v=>v>=-1&&v<=1));
  assert.ok(Math.abs(run('tanh($s)',[2])[0]-Math.tanh(2))<1e-12);
  const a=reader('n(50,1)',1000,7),b=reader('n(50,1)',1000,7),c=reader('n(50,1)',1000,9);
  const seq=(read:ReturnType<typeof reader>)=>Array.from({length:40},(_,i)=>read([0],i/1000,0));
  assert.deepEqual(seq(a),seq(b));
  assert.notDeepEqual(seq(a),seq(c));
});

test('$name=[=…] compiles one living instance shared by readers',()=>{
  const score=ok(`$drive=[=.5+.3sin(tau*.35*$t)]
$mode=[=step($drive-.5)]
blend=[=settle(1-$mode,.08)]
n2v0:[=blend],3e0'2
s48v0:[=1-$mode],1.5e0'2`);
  assert.equal(score.livingSignals?.length,2);
  assert.equal(score.livingSignals![0].name,'drive');
  assert.equal(score.livingSignals![1].name,'mode');
  assert.deepEqual(score.livingSignals![1].inputs,[{kind:'living',name:'drive'}]);
  const mods=score.events.flatMap(e=>e.paramMods??[]);
  assert.ok(mods.some(m=>m.link.kind==='formula'&&m.link.inputs.some(i=>i.kind==='living'&&i.name==='mode')));
});

test('living signals reject collisions, self-reads and bare-name recipe expansion',()=>{
  assert.match(compile('$drive=[=sin($t)] drive=[=sin($t)]').diagnostics[0]?.message??'',/already defined|living/);
  assert.match(compile('$a=[=$a]').diagnostics[0]?.message??'',/cannot read itself|Circular|No audio/);
  assert.match(compile('$drive=[=sin($t)] s220v0:[=drive],1\'1').diagnostics[0]?.message??'',/Living signal \$drive is read with \$drive/);
});

test('{body}d.12g.55 marks feed-forward delay; {body}g.55d.12 keeps delay inside the loop',()=>{
  const forward=ok('{s220\'1}d.12g.55');
  assert.equal(forward.feedback[0].feedForward,true);
  assert.equal(forward.feedback[0].delay.start,.12);
  const inside=ok('{s220\'1}g.55d.12');
  assert.equal(inside.feedback[0].feedForward,undefined);
  assert.equal(inside.feedback[0].delay.start,.12);
});

test('feed-forward tanh curve encodes ±range before WaveShaper rails',async()=>{
  const {feedForwardTanhCurve}=await import('../src/audio/feedback');
  const c=feedForwardTanhCurve(4,8193);
  assert.equal(c.length,8193);
  assert.ok(Math.abs(c[4096])<1e-6);
  // Float32 curve vs Math.tanh (f64): allow ~1e-6.
  assert.ok(Math.abs(c[0]-Math.tanh(-4))<1e-6);
  assert.ok(Math.abs(c[8192]-Math.tanh(4))<1e-6);
  assert.ok(Math.abs(c[Math.round(8192*.75)]-Math.tanh(2))<1e-6);
});

test('cleanclip doubles soft regime-A and saturates driven regime-B',()=>{
  // distAmt .4: A → x+clip(x); B → .84x + clip(2.6x).
  assert.ok(Math.abs(run('cleanclip($s,0)',[.2])[0]-.4)<1e-12);
  assert.ok(Math.abs(run('cleanclip($s,0)',[.5])[0]-1)<1e-12);
  const hard=run('cleanclip($s,1)',[.5])[0];
  assert.ok(hard>0.9&&hard<1.35);
  assert.ok(Math.abs(run('cleanclip($s,1,.4)',[0])[0])<1e-12);
  assert.throws(()=>formula('cleanclip($s,0,1.5)'),/distAmt/);
});

test('delay holds samples; fold(1.6·delay) matches the SC right-edge shape',()=>{
  assert.deepEqual(run('delay($s,0)',[.1,.2,-.3]),[.1,.2,-.3]);
  const rate=1000;
  const seq=Array.from({length:30},(_,i)=>i===0?0:1);
  const delayed=run('delay($s,.005)',seq,rate);
  // .005 s at 1000 Hz = 5 samples; output stays 0 until the write reaches the read.
  assert.deepEqual(delayed.slice(0,5),[0,0,0,0,0]);
  assert.equal(delayed[5],0);
  assert.equal(delayed[6],1);
  // 1.6×.8 = 1.28 folds back below 1; 1.6×1.2 = 1.92 folds further.
  const folded=run('fold(1.6*$s,-1,1)',[0,.5,.8,1.2]);
  assert.deepEqual(folded.map(v=>+v.toFixed(6)),[0,.8,.72,.08].map(v=>+v.toFixed(6)));
  assert.throws(()=>formula('delay($s,1.5)'),/at most 1/);
});

test('bp filters a shared voice; continuous study compiles one muted src into both bands',()=>{
  const rate=1000;
  const tone=Array.from({length:200},(_,i)=>Math.sin(2*Math.PI*100*i/rate));
  const band=run('bp($s,100,4)',tone,rate);
  const off=run('bp($s,400,4)',tone,rate);
  const energy=(xs:number[])=>xs.reduce((s,x)=>s+x*x,0);
  assert.ok(energy(band)>energy(off)*2);
  assert.throws(()=>formula('bp($s,0,4)'),/bp centre/);
  assert.throws(()=>formula('bp($s,700,0)'),/bp Q/);
  const study=ok(`src=(n2v0e0'2)
src
$blend=[=.5]
s0v0:[=bp($src,700,4)*$blend],3e0'2
s0v0:[=bp($src,3200,1.11)*(1-$blend)],3e0'2`);
  assert.equal(study.livingSignals?.length,1);
  assert.ok(study.events.some(e=>e.voiceName==='src'&&e.freq.start===2));
  assert.ok(study.events.filter(e=>e.freq.start===0).length>=2);
  const mods=study.events.flatMap(e=>e.paramMods??[]);
  assert.equal(mods.filter(m=>m.link.kind==='formula'&&m.link.inputs.some(i=>i.kind==='voice'&&i.name==='src')).length,2);
  assert.match(compile('s0:s100i2\'1').diagnostics[0]?.message??'',/unity carrier|Frequency/);
});

test('decay2sc integrates a held gate like SC Decay2; osc keeps phase through a glide',()=>{
  // SC: Decay2.ar(K2A(Trig1 .08 s), .01, .25) at 48 kHz peaks near 1.5e3, so 1-.45*duck is about -650.
  const rate=48000,gate=Array.from({length:rate/2},(_,i)=>i<.08*rate?1:0);
  const env=run('decay2sc($s,.01,.25)',gate,rate),peak=Math.max(...env);
  assert.ok(peak>1300&&peak<1700,String(peak));
  assert.ok(env[env.length-1]<peak*.05);
  // A single impulse rises then decays: the SC impulse response, starting at 0.
  const one=run('decay2sc($s,.001,.004)',[1,0,0,0,0,0],1000);
  assert.equal(one[0],0);assert.ok(one[1]>0);
  // osc(hz) with a jumping frequency never jumps in value by more than one step of the faster rate.
  const glide=run('osc(40+40*$s)',Array.from({length:200},(_,i)=>i<100?0:1),1000);
  const jumps=glide.slice(1).map((v,i)=>Math.abs(v-glide[i]));
  assert.ok(Math.max(...jumps)<2*Math.PI*80/1000+1e-9);
});

test('bus l is an SC Limiter level (0–1), refused inside a feedback return',()=>{
  const s=ok("{s220'1}r3l.95v7.7");
  assert.deepEqual(s.outputBuses[0].effects.map(e=>e.kind),['reverb','limit','volume']);
  assert.equal(s.outputBuses[0].effects[1].value,.95);
  assert.ok(s.outputBuses[0].tail>=.02);
  assert.ok(compile("{s220'1}l2").diagnostics.length>0);
  assert.ok(compile("{s220'1}d.1g.5l.9").diagnostics.length>0);
});
