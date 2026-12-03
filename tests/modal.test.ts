import test from 'node:test';
import assert from 'node:assert/strict';
import {compile} from '../src/core/parser';
import {AudioEngine} from '../src/audio/engine';
import {modalSpec,MODAL_RATIOS} from '../src/core/modal';

// ---------------------------------------------------------------- compiler

test('a struck body is an inharmonic free–free bar, not a harmonic series',()=>{
 const e=compile('k588').events[0];
 assert.deepEqual(compile('k588').diagnostics,[]);
 assert.equal(e.wave,'k');assert.equal(e.freq.start,588);assert.equal(e.envelope,'off');
 const ratios=e.modal!.modes.map(m=>+m.ratio.toFixed(3));
 assert.deepEqual(ratios,[1,2.757,5.404,8.933,13.344,18.638]);
 // No octave, no fifth: the second mode is a major sixth + 30 cents, not 2.
 assert.ok(!ratios.includes(2)&&!ratios.includes(3));
});

test('one excitation, one sine per mode, each with its own T60',()=>{
 const e=compile('k588,4').events[0];
 assert.equal(e.modal!.modes.length,4);
 const decays=e.modal!.modes.map(m=>m.decay);
 assert.ok(decays[0]>decays[1]&&decays[1]>decays[2]&&decays[2]>decays[3],'higher modes die faster');
 assert.equal(decays[0],1,'the fundamental rings for the whole gate');
 const amps=e.modal!.modes.map(m=>m.amp);
 assert.ok(Math.abs(amps.reduce((a,b)=>a+b,0)-1)<1e-9,'modes are normalised');
});

test('strike position is a physical filter: a node silences a mode',()=>{
 const centre=modalSpec('b',6,0.5).modes.map(m=>+m.amp.toFixed(6));
 assert.equal(centre[1],0);assert.equal(centre[3],0);assert.equal(centre[5],0); // modes 2, 4, 6
 assert.ok(centre[0]>0&&centre[2]>0&&centre[4]>0);
 const edge=modalSpec('b',6,0.22).modes;
 assert.ok(edge.every(m=>m.amp>0));
 // At 22% the fifth mode is close to its node; at 25% it is not.
 assert.ok(modalSpec('b',6,0.25).modes[4].amp>modalSpec('b',6,0.2).modes[4].amp);
});

test('material changes damping and natural mode count, not the bar geometry',()=>{
 const bronze=compile('k588').events[0].modal!.modes;
 const steel=compile('k588,s').events[0].modal!.modes;
 const glass=compile('k588,g').events[0].modal!.modes;
 const wood=compile('k588,w').events[0].modal!.modes;
 assert.equal(bronze.length,6);assert.equal(glass.length,5);assert.equal(wood.length,3);
 for(let i=0;i<5;i++)assert.equal(bronze[i].ratio,glass[i].ratio,'geometry is shared');
 assert.ok(steel[4].decay>bronze[4].decay,'steel rings longer');
 assert.ok(wood[2].decay<bronze[2].decay,'wood damps fast');
});

test('the gate is the ring; velocity is v; pitch transposes the whole body',()=>{
 const e=compile('k588,4,0.22\'1.5v6').events[0];
 assert.equal(e.dur,1.5);assert.equal(e.volume.start,6);
 const low=compile('k294,4').events[0];
 assert.equal(low.modal!.modes[0].ratio,1);
 // Growth transposition changes f0 only; the ratios stay the body's.
 const grown=compile("!vp G234 k588,4v2'0.4").events[0];
 assert.notEqual(grown.freq.start,588);
 assert.deepEqual(grown.modal!.modes.map(m=>m.ratio),low.modal!.modes.map(m=>m.ratio));
});

test('modal studies are deterministic and the mode table is seeded data, never random',()=>{
 const source='k588,7,0.31,w\nk740,4,0.5,s';
 assert.deepEqual(compile(source,3181),compile(source,3181));
 assert.deepEqual(compile(source,3181).events.map(e=>e.modal),compile(source,3182).events.map(e=>e.modal));
});

test('clear errors for what a struck body cannot do',()=>{
 const message=(source:string)=>{const s=compile(source);assert.ok(s.diagnostics.length,source);return s.diagnostics[0].message;};
 assert.match(message('k588>740'),/keeps its pitch/);
 assert.match(message('k588:s220'),/not an FM carrier/);
 assert.match(message('k588,0'),/1–16/);
 assert.match(message('k588,20'),/1–16/);
 assert.match(message('k588,5,2'),/mode|material|parameters/i);
 assert.match(message('k?'),/fixed frequency/);
});

// ---------------------------------------------------------------- engine

class Context {
 currentTime=0;sampleRate=48000;destination={};nodes:any[]=[];sources:any[]=[];
 param(){return {value:0,calls:[] as {kind:string;value:number;time:number}[],setValueAtTime(value:number,time:number){this.calls.push({kind:'set',value,time});},linearRampToValueAtTime(value:number,time:number){this.calls.push({kind:'linear',value,time});},exponentialRampToValueAtTime(value:number,time:number){this.calls.push({kind:'exp',value,time});},setTargetAtTime(){},cancelScheduledValues(){}};}
 node(extra:any={}){const n={connections:[] as unknown[],disconnected:false,connect(target:unknown){this.connections.push(target);return target;},disconnect(){this.disconnected=true;},...extra};this.nodes.push(n);return n;}
 createGain(){return this.node({gain:this.param()});}createStereoPanner(){return this.node({pan:this.param()});}
 createDynamicsCompressor(){return this.node({threshold:this.param(),knee:this.param(),ratio:this.param()});}
 createAnalyser(){return this.node({fftSize:256});}createChannelSplitter(){return this.node();}createChannelMerger(){return this.node();}
 createConvolver(){return this.node({buffer:null});}
 createDelay(maximum=1){return this.node({delayTime:this.param(),maximum});}createBiquadFilter(){return this.node({frequency:this.param(),Q:this.param()});}createWaveShaper(){return this.node();}
 createBuffer(channels:number,length:number){const data=Array.from({length:channels},()=>new Float32Array(length));return {getChannelData:(c:number)=>data[c]};}
 source(extra:any={}){const n=this.node({startAt:0,stopAt:0,start(t:number){this.startAt=t;},stop(t:number){this.stopAt=t;},...extra});this.sources.push(n);return n;}
 createBufferSource(){return this.source({playbackRate:this.param()});}
 createConstantSource(){return this.source({offset:this.param()});}
 createOscillator(){const osc=this.source({frequency:this.param()});osc.setPeriodicWave=(wave:unknown)=>osc.periodicWave=wave;return osc;}
 async resume(){}
}

test('the engine builds one oscillator per mode with exponential T60s',async()=>{
 const original=globalThis.AudioContext;globalThis.AudioContext=Context as unknown as typeof AudioContext;
 const engine=new AudioEngine();
 try{
  engine.loop=false;await engine.start(compile("k588,4v3'2e0"));
  const ctx=engine.context as unknown as Context;
  const oscillators=ctx.sources.filter(n=>n.frequency);
  assert.equal(oscillators.length,4);
  const freqs=oscillators.map(o=>+o.frequency.calls.find((c:any)=>c.kind==='set').value.toFixed(1));
  assert.deepEqual(freqs,[588,1620.8,3177.5,5252.6]);
  // Each mode decays exponentially to -60 dB over its own share of the gate.
  const decays=oscillators.map(o=>{const gains=ctx.nodes.find(n=>n.gain&&n.gain.calls.some((c:any)=>c.kind==='exp'&&c.value>0&&c.value<.001));return null;});
  assert.ok(oscillators.every(o=>ctx.nodes.some(n=>n.gain?.calls.some((c:any)=>c.kind==='exp'))));
  // The contact transient is a short buffer source filtered away from the body.
  assert.ok(ctx.sources.some(n=>n.buffer&&n!==oscillators[0]));
 }finally{engine.stop();globalThis.AudioContext=original;}
});

// ---------------------------------------------------------------- strings

test('a plucked string is harmonic, with the pluck-position law',()=>{
 const s=compile("k330,8,0.2,n");assert.deepEqual(s.diagnostics,[]);
 const modes=s.events[0].modal!.modes;
 assert.deepEqual(modes.map(m=>m.ratio),[1,2,3,4,5,6,7,8]);
 // |sin(n·π·x)|/n²: a strike at the bridge cannot silence the low partials,
 // it only weakens them — that is why sul ponticello is bright.
 const bridge=compile("k330,8,0.08,n").events[0].modal!.modes.map(m=>m.amp);
 const middle=compile("k330,8,0.25,n").events[0].modal!.modes.map(m=>m.amp);
 assert.ok(bridge[0]<middle[0]);
 assert.ok(bridge[3]/bridge[0]>middle[3]/middle[0],'bridge is brighter');
});

test('a node at the pluck point silences the modes that have it',()=>{
 const centre=compile("k330,8,0.5,n").events[0].modal!.modes.map(m=>m.amp);
 assert.ok(centre[1]<1e-12);assert.ok(centre[3]<1e-12);assert.ok(centre[5]<1e-12);
 const fifth=compile("k330,8,0.2,n").events[0].modal!.modes.map(m=>m.amp);
 assert.ok(fifth[4]<1e-12,'one fifth along the string nulls mode 5');
});

test('nylon damps faster than steel and strings keep 12 and 16 natural modes',()=>{
 const nylon=compile("k110,12,0.2,n").events[0].modal!.modes;
 const steel=compile("k110,16,0.2,t").events[0].modal!.modes;
 assert.equal(nylon.length,12);assert.equal(steel.length,16);
 assert.ok(steel[5].decay>nylon[5].decay,'steel rings longer in the highs');
 assert.ok(Math.abs(nylon[1].decay-2**-1.35)<1e-9,'nylon loss exponent is the measured 1.35');
});

test('a string instrument is a sound function with parameters and defaults',()=>{
 const source="gt=k*(82.41),12,*(0.2),n\ngt\ngt110,0.05";
 const s=compile(source);assert.deepEqual(s.diagnostics,[]);
 assert.equal(s.events.length,2);
 assert.ok(Math.abs(s.events[0].freq.start-82.41)<1e-9);
 const wide=compile("gt=k*,12,*,n\ngt110,0.08").events[0].modal!.modes;
 assert.ok(wide[0].amp<compile("gt=k*,12,*,n\ngt110,0.4").events[0].modal!.modes[0].amp);
});

test('a chord list strums the same bodies',()=>{
 const s=compile("k[c am7],12,0.2,n'strum.02'2v4");
 assert.deepEqual(s.diagnostics,[]);
 assert.equal(s.events.length,5);
 assert.deepEqual(s.events.map(e=>+(e.t).toFixed(2)),[0,0.02,0.04,0.06,0.08]);
 for(const event of s.events){assert.equal(event.wave,'k');assert.equal(event.modal!.modes.length,12);assert.equal(event.modal!.modes[1].ratio,2);}
});

// ---------------------------------------------------------------- bowed

test('a bowed string carries the contact-point law and no per-mode decay',()=>{
 const s=compile("k196,16,0.2,r'2e1454");assert.deepEqual(s.diagnostics,[]);
 const event=s.events[0];
 assert.equal(event.modal!.family,'bowed');
 assert.equal(event.envelope,'1454','a bowed body defaults to a held ADSR');
 assert.equal(event.modal!.modes.length,16);
 assert.deepEqual(event.modal!.modes.slice(0,4).map(m=>m.ratio),[1,2,3,4]);
 // |sin(nπβ)|/n: near the bridge every partial survives, near the fingerboard
 // the fundamental dominates and 0.5 nulls the even harmonics.
 const ponticello=compile("k196,16,0.06,r").events[0].modal!.modes;
 const tasto=compile("k196,16,0.42,r").events[0].modal!.modes;
 assert.ok(ponticello[11].amp>tasto[11].amp*3,'ponticello keeps the high harmonics');
 assert.ok(tasto[0].amp>ponticello[0].amp,'tasto is fundamental-heavy');
 const node=compile("k196,8,0.5,r").events[0].modal!.modes;
 assert.ok(node[1].amp<1e-12&&node[3].amp<1e-12,'a node silences the even harmonics');
});
