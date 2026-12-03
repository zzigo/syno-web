import test from 'node:test';
import assert from 'node:assert/strict';
import { compile, eventData } from '../src/core/parser';

test('z compiles the SuperCollider tweet defaults', () => {
  const score = compile("!b96\nz'6");
  assert.deepEqual(score.diagnostics, []);
  const event = score.events[0];
  assert.equal(event.wave, 'z');
  assert.deepEqual(event.z, { rate1: 4, rate2: 4.005, decay: 1000, pitch: 50, feedback: 1, drive: 1, delaySamples: 64 });
  assert.equal(event.envelope, 'off');
  assert.equal(event.dur, 6);
});

test('z takes fixed impulse rates and validates every parameter', () => {
  const score = compile("!b96\nz4,4.02,800,60,0.9,2,128'4");
  assert.deepEqual(score.diagnostics, []);
  assert.deepEqual(score.events[0].z, { rate1: 4, rate2: 4.02, decay: 800, pitch: 60, feedback: 0.9, drive: 2, delaySamples: 128 });
  assert.match(compile("!b96\nz4>8'1").diagnostics[0].message, /fixed impulse rates/);
  assert.match(compile("!b96\nz4,5000'1").diagnostics[0].message, /0\.01–2000/);
  assert.match(compile("!b96\nz4,4.005,1,2,9'1").diagnostics[0].message, /feedback must be 0–1\.5/);
});

test('z jump and memory interpolate over the gate', () => {
  const score = compile("!b96\nz[4 4.005]j50y3.5>1~i0.1>2'8");
  assert.deepEqual(score.diagnostics, []);
  const event = score.events[0];
  assert.equal(event.pm?.jump, 50);
  assert.deepEqual(event.pm?.leakRamp, { start: 3.5, end: 1, duration: 8 });
  assert.equal(event.index.start, 0.1);
  assert.equal(event.index.end, 2);
  const rising = compile("!b96\nz[4]j-30>30'6").events[0];
  assert.equal(rising.pm?.jumpRamp?.start, -30);
  assert.equal(rising.pm?.jumpRamp?.end, 30);
  const follow = compile("!b96\nz[4]y~1000>50'8").events[0];
  assert.deepEqual(follow.pm?.leakRamp, { start: 1000, end: 50, duration: 8 });
  assert.match(compile("!b96\nz[4]j9000>10'6").diagnostics[0].message, /8000/);
  assert.match(compile("!b96\nz[4]y3.5>200000'6").diagnostics[0].message, /100000/);
});

test('z is not notated: it is a rate, not a pitch', () => {
  const score = compile("!b96\nz4,4.005'2");
  assert.equal(score.events[0].freq.start, 4);
  assert.deepEqual(score.events[0].z, { rate1: 4, rate2: 4.005, decay: 1000, pitch: 50, feedback: 1, drive: 1, delaySamples: 64 });
});

test('distortion is a suffix with eight curves', () => {
  const plain = compile("!b96\ns220'1");
  const driven = compile("!b96\ns220'1x8,3");
  assert.deepEqual(driven.diagnostics, []);
  assert.equal(plain.events[0].distort, undefined);
  assert.equal(driven.events[0].distort?.start, 8);
  assert.equal(driven.events[0].distortCurve, 3);
  assert.match(compile("!b96\ns220'1x12").diagnostics[0].message, /0–9/);
  assert.match(compile("!b96\ns220'1x4,9").diagnostics[0].message, /curve is 0–7/);
});

test('a named call carries distortion to every event it produces', () => {
  const score = compile("!b96\nsoundA=s*(220)\nsoundA100x6\nsoundA150x3,1");
  assert.deepEqual(score.diagnostics, []);
  assert.equal(score.events[0].distort?.start, 6);
  assert.equal(score.events[1].distort?.start, 3);
  assert.equal(score.events[1].distortCurve, 1);
});

test('distortion sweeps, but a per-cell list is a precise error', () => {
  const sweep = compile("!b96\ns220'2x2>8");
  assert.deepEqual(sweep.diagnostics, []);
  assert.equal(sweep.events[0].distort?.start, 2);
  assert.equal(sweep.events[0].distort?.end, 8);
  assert.match(compile("!b96\ns[220 330 440]'1x[2 5 8]").diagnostics[0].message, /not a list/);
});

import {readFileSync} from 'node:fs';
import {pulsePmFromTweet} from '../src/core/pulse-pm';
/** Run a worklet source in a minimal AudioWorkletGlobalScope and return its stereo output. */
function renderWorklet(source:string,parameters:Record<string,number>,options:Record<string,unknown>={},frames=96000){
  let Processor:any;const scope:any={sampleRate:48000,currentFrame:0};
  class AudioWorkletProcessor{port={onmessage:null as unknown,postMessage(){}};}
  new Function('AudioWorkletProcessor','registerProcessor','sampleRate','scope',source.replace(/\bcurrentFrame\b/g,'scope.currentFrame'))(AudioWorkletProcessor,(_:string,P:unknown)=>{Processor=P;},48000,scope);
  const node=new Processor({processorOptions:options}),L=new Float32Array(frames),R=new Float32Array(frames);
  const params:Record<string,Float32Array>={};for(const d of Processor.parameterDescriptors)params[d.name]=new Float32Array([parameters[d.name]??d.defaultValue]);
  for(let i=0;i<frames;i+=128){const l=new Float32Array(128),r=new Float32Array(128);node.process([],[[l,r]],params);L.set(l.subarray(0,Math.min(128,frames-i)),i);R.set(r.subarray(0,Math.min(128,frames-i)),i);scope.currentFrame+=128;}
  return {L,R};
}
test('the open z voice reproduces the tweet prototype bit for bit',()=>{
  const prototype=readFileSync('experiments/sc-tweet/sc-tweet.worklet.js','utf8'),open=readFileSync('src/audio/sc-tweet.worklet.js','utf8');
  for(const z of [{rate1:4,rate2:4.005,decay:1000,pitch:50,feedback:1,drive:1,delaySamples:64},{rate1:8,rate2:8.02,decay:300,pitch:120,feedback:.5,drive:3,delaySamples:128}]){
    const a=renderWorklet(prototype,{rate1:z.rate1,rate2:z.rate2,decayScale:z.decay,pitchScale:z.pitch,feedback:z.feedback,drive:z.drive,delaySamples:z.delaySamples});
    const pm=pulsePmFromTweet(z),b=renderWorklet(open,{base:pm.base,jump:pm.jump,leak:pm.leak,beta:1,feedback:pm.feedback,drive:pm.drive,delaySamples:pm.delaySamples},{rates:pm.rates,follow:pm.follow,source:pm.source});
    assert.ok(a.L.some(v=>v!==0));assert.deepEqual(b.L,a.L);assert.deepEqual(b.R,a.R);
  }
});
test('open z: base pitch, rates, jump, memory, phase source and index parse; the tweet is one preset',()=>{
  const score=compile("!b96\nz220[4 6 9]j-30y.4~mi0>3'4 z[4 4.005]j50y~1000~i1'4 z330[]~ni2'2 z110[2]'2");
  assert.deepEqual(score.diagnostics,[]);const [a,b,c,d]=score.events;
  assert.deepEqual(a.pm,{base:220,rates:[4,6,9],jump:-30,leak:.4,follow:false,source:'memory',feedback:1,drive:1,delaySamples:64});
  assert.deepEqual([a.index.start,a.index.end],[0,3]);
  assert.deepEqual(b.pm,{...pulsePmFromTweet({rate1:4,rate2:4.005,decay:1000,pitch:50,feedback:1,drive:1,delaySamples:64})});
  assert.deepEqual([c.pm!.source,c.pm!.rates,c.pm!.jump,c.index.start],['noise',[],0,2]);
  assert.deepEqual([d.pm!.source,d.pm!.jump,d.pm!.follow,d.pm!.leak],['none',50,true,1000]);
  assert.equal(compile("!b96\nz'6").events[0].pm,undefined);
  for(const body of ["s220j3'1","s220~'1","z220[4 0]'1","z220[1 2 3 4 5 6 7 8 9]'1","z220[4]j9000'1","z220[4]y0'1","z30000[4]'1"])assert.ok(compile('!b96\n'+body).diagnostics.length,body);
  assert.equal(compile("!b96\ns[220 ~ 330]'1").diagnostics.length,0,'~ keeps its rest meaning outside z');
});
test('x takes curve, tone, tight, bias and mix; amp curves fill sensible defaults',()=>{
  const score=compile("!b120\ns110'1x8,5 s110'1x7,6,3,6,8,7 s110'1x4,1 s110'1x4,2,6");
  assert.deepEqual(score.diagnostics,[]);const [a,b,c,d]=score.events;
  assert.deepEqual([a.distortCurve,a.distortAmp],[5,{tone:5,tight:4,bias:2,mix:9}]);
  assert.deepEqual([b.distortCurve,b.distortAmp],[6,{tone:3,tight:6,bias:8,mix:7}]);
  assert.deepEqual([c.distortCurve,c.distortAmp],[1,undefined]);
  assert.deepEqual(d.distortAmp,{tone:6,tight:0,bias:0,mix:9});
  for(const body of ["s110'1x4,8","s110'1x4,5,10","s110'1x4,5,1,2,3,4,5"])assert.ok(compile('!b120\n'+body).diagnostics.length,body);
});
import {contextCommandAt} from '../src/core/context-command';
import {helpSections} from '../src/core/help-content';
test('cursor help names z, j, y, ~ inside z, and sound x, and points at real Help sections',()=>{
  const line="z220[4 6]j-30y.4~mi2'4 s110'2x8,5";
  const at=(token:string)=>contextCommandAt(line,line.indexOf(token)+1)!;
  const titles=new Set(helpSections.map((s:{title:string})=>s.title));
  for(const [token,section] of [['z220','Pulse modulation · z · pulses and carrier'],['j-30','Pulse modulation · j · the jump'],['y.4','Pulse modulation · y · the memory'],['~m','Pulse modulation · ~ and i · phase modulation'],['x8','Distortion · x']] as const){
    const command=at(token);assert.equal(command.section,section,token);assert.ok(titles.has(command.section),command.section);
  }
  assert.equal(contextCommandAt("s[220 ~ 330]'1",6)?.name,'Rest cell');
});
test('@variables holding times work in time positions, also with suffixes attached',()=>{
  const withAlias=compile("!sc\n!b104\n@runit= n16\na[m 33 40f9>1 45 40p-1<1]'@runitv4e0\ns[bd sdp-1>1 hh.f9>3 bd]'@runitv5\n@gate= 0.4\ns220'@gate");
  const written=compile("!sc\n!b104\na[m 33 40f9>1 45 40p-1<1]'n16v4e0\ns[bd sdp-1>1 hh.f9>3 bd]'n16v5\ns220'0.4");
  assert.deepEqual(withAlias.diagnostics,[]);assert.deepEqual(eventData(withAlias),eventData(written));
  assert.match(compile("!b104\n@bad= hello\ns220'@bad").diagnostics[0].message,/not a number or a time/);
});
