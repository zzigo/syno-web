// SPDX-License-Identifier: 0BSD
import test from 'node:test';
import assert from 'node:assert/strict';
import {compile} from '../src/core/parser';
import {rampValueAt} from '../src/core/curves';
import {sectionScore} from '../src/core/sections';
import {pulseSample} from '../src/audio/pulse-kernel.js';
import {nativeFilterQ} from '../src/audio/filter-q';
import {presets} from '../src/core/presets';
import {helpSections} from '../src/core/help-content';
import {contextCommandAt} from '../src/core/context-command';
import {syntaxSpans} from '../src/editor/syntax';
import {buildCommandIndex,commandSummary} from '../src/core/help-index';
import {readFileSync} from 'node:fs';
const ok=(code:string)=>{const score=compile(code);assert.deepEqual(score.diagnostics,[],code);return score;};
test('q width accepts scalar, paths, sequences, parameters and existing modulation sources',()=>{
 for(const code of ["q110w.2'4","q110w.1>.9>.1'4","q110w[.2 .5 .8]'6","q110w.5:s.2i.49'4","q110w.5:[=sin(tau*.2*$t)],.49'4","voice=q*w*'* voice110,.2,4","voice=q*'4 voice110w.3"]){const s=ok(code);assert.ok(s.events.every(e=>e.pulseWidth));}
 assert.equal(ok("q110w.5:s.2i.49'4").events[0].paramMods![0].target,'pulseWidth');
 assert.equal(ok('q110').events[0].pulseWidth,undefined);
 for(const code of ['q110w1.1','q110w-.1','q110w[.2 2]','q110w.2>2','s110w.5',"M4(q110w.2'0.1)'2"] )assert.ok(compile(code).diagnostics.length,code);
 // Existing sample/vocoder w meanings remain separate.
 assert.equal(ok('l[hello]:s220w4').events[0].vocoderMix!.start,4);
 assert.equal(ok('l[hello]:q220w4').events[0].pulseWidth,undefined);
});
test('explicit Q applies to low/high/band-pass, buses and named calls; omitted Q stays unchanged',()=>{
 for(const filter of ['f','fh','fb']){
  assert.equal(ok('s220'+filter+'1000,10').events[0].filterQ,10);
  assert.equal(ok('{s220}'+filter+'1000,10').outputBuses[0].effects[0].filterQ,10);
  assert.equal(ok('voice=s* voice220'+filter+'1000,10').events[0].filterQ,10);
  for(const q of ['0','-1','37'])assert.ok(compile('s220'+filter+'1000,'+q).diagnostics.length);
 }
 assert.ok(compile('{s220}g.5f5,10').diagnostics.length);
 assert.equal(nativeFilterQ('lowpass',10),20);assert.equal(nativeFilterQ('highpass',1),0);assert.equal(nativeFilterQ('bandpass',10),10);
 assert.equal(nativeFilterQ('lowpass'),.707);assert.equal(nativeFilterQ('bandpass'),2);
});
test('continuous pitch steps own one oscillator and full-phrase modulation paths',()=>{
 const source="q[48 54 64]w.5:s.2>.4i.1>.4f1000,10:s.14i500:4e0";
 const continuous=ok('!sc '+source),articulated=ok('!sa '+source);assert.equal(continuous.events.length,1);assert.equal(articulated.events.length,3);
 const e=continuous.events[0];assert.equal(e.dur,12);assert.deepEqual([0,4,8].map(t=>rampValueAt(e.freq,t)),[48,54,64]);
 const link=e.paramMods![0].link;assert.equal(link.kind,'osc');if(link.kind==='osc'){assert.equal(link.rate.duration,12);assert.equal(link.depth.duration,12);assert.ok(Math.abs(rampValueAt(link.rate,6)-.3)<1e-10);}
 assert.equal(ok("!sc s[110 220]p:s.2:1").events[0].paramMods![0].link.depth.start,1);
 const width=ok("!sc q[48 54 64]w.1>.9'12e0").events[0].pulseWidth!;assert.equal(width.duration,12);assert.ok(Math.abs(rampValueAt(width,6)-.5)<1e-10);
 const cut=sectionScore({...continuous,sections:[{name:'cut',t:6,from:0,to:0}]},0);assert.equal(cut.events[0].pulseWidth!.start,.5);
});
test('pulse edge correction is finite, suppresses duty DC and preserves harmonic width differences',()=>{
 const n=4800,dt=100/48000;
 for(const width of [0,.01,.2,.5,.99,1]){
  let mean=0,energy=0;for(let i=0;i<n;i++){const x=pulseSample((i*dt)%1,width,dt);assert.ok(Number.isFinite(x));assert.ok(Math.abs(x)<=2);mean+=x;energy+=x*x;}
  assert.ok(Math.abs(mean/n)<1e-6,`${width}: ${mean/n}`);if(width===0||width===1)assert.equal(energy,0);else assert.ok(energy>0);
 }
 const harmonic=(width:number,h:number)=>{let re=0,im=0;for(let i=0;i<480;i++){const x=pulseSample(i/480,width,1/480);re+=x*Math.cos(2*Math.PI*h*i/480);im+=x*Math.sin(2*Math.PI*h*i/480);}return Math.hypot(re,im);};
 assert.ok(harmonic(.5,2)<1e-8);assert.ok(harmonic(.2,2)>50);
});
test('progressive lessons are served and indexed, with contextual width Help and existing highlighting',()=>{
 const lessons=presets.filter(p=>/^modulation\/(?:08|09|10|11|12)-/.test(p.file??''));assert.equal(lessons.length,5);
 for(const p of lessons){ok(p.code);assert.equal(readFileSync(new URL('../public/library/'+p.file,import.meta.url),'utf8'),p.code);assert.ok(helpSections.some(h=>h.title==='PWM '+p.name));}
 const code="q110w.5:s.2i.49'4",pos=code.indexOf('w'),command=contextCommandAt(code,pos);assert.equal(command?.section,'PWM 09 · PWM');
 assert.ok(syntaxSpans(code).some(s=>s.from===pos&&s.cls==='syno-modifier'));
 const width=buildCommandIndex(helpSections).find(e=>e.domain==='Audio'&&e.command==='w');assert.ok(width);assert.match(commandSummary(width),/Pulse width/);
});
