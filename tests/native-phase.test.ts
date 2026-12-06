// SPDX-License-Identifier: 0BSD
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {compile} from '../src/core/parser';
import {sectionScore} from '../src/core/sections';
import {musicalCanonical} from '../src/core/visualization';
import {contextCommandAt} from '../src/core/context-command';
import {syntaxSpans} from '../src/editor/syntax';
import {visualFields} from '../src/visuals/native';
import {fieldValue} from '../src/visuals/native-kernel.js';
const near=(a:number,b:number,tolerance=1e-7)=>assert.ok(Math.abs(a-b)<tolerance,`${a} vs ${b}`);
test('phase paths bind to the carrier before colon and to the modulator after colon',()=>{
 const score=compile("v[s12p0>2>0:s3p0>-4i3v4'4 p.02v5'4]");assert.deepEqual(score.diagnostics,[]);const [field,point]=score.visual!;
 assert.equal(field.phase!.points!.length,3);assert.equal(field.modulator!.phase!.end,-4);assert.equal(point.shape,'point');
 const at=visualFields(score.visual!,2)[0];assert.equal(at.phase,2);assert.equal(at.modPhase,-2);assert.equal(at.index,3);
 assert.equal(visualFields(compile("v[s12:s3p2]").visual!,1)[0].phase,0);
 for(const source of ['v[s12p0p1]','v[s12:s3p0p1]','v[s12p36001]','v[s12p-36001]','v[p.02p1]','v[s12p]'])assert.ok(compile(source).diagnostics.length,source);
});
test('phase position is additive in radians, periodic for sine, and independent of PM depth',()=>{
 const x=.123;for(const carrier of [-3,.2,4])for(const mod of [-2,1,3]){
  near(fieldValue(x,12,3,2,0,0,0,carrier,mod),Math.sin(2*Math.PI*12*x+carrier+2*Math.sin(2*Math.PI*3*x+mod)));
  near(fieldValue(x,12,3,2,0,0,0,carrier+2*Math.PI,mod),fieldValue(x,12,3,2,0,0,0,carrier,mod));
  near(fieldValue(x,12,3,0,0,0,0,carrier,mod),fieldValue(x,12,0,0,0,0,0,carrier,0));
 }
 near(fieldValue(x,12,0,0,0,0,0,Math.PI),-fieldValue(x,12,0,0));
});
test('selected sections retain phase path age and marked phase edits remain musical',()=>{
 const score=compile("spk5.1 v[s!12p0>2>0:s3p0>-4i3v4'4]");assert.deepEqual(score.diagnostics,[]);
 const cut=sectionScore({...score,sections:[{name:'cut',t:2,from:0,to:0}]},1);assert.deepEqual(visualFields(cut.visual!,.5),visualFields(score.visual!,2.5));
 assert.equal(cut.events[0].visualField!.age,2);assert.equal(cut.events[0].visualField!.phase,score.events[0].visualField!.phase);
 assert.notEqual(musicalCanonical("v[s!12p0'4]"),musicalCanonical("v[s!12p1'4]"));assert.notEqual(musicalCanonical("v[s!12:s3p0i3'4]"),musicalCanonical("v[s!12:s3p1i3'4]"));
 assert.equal(musicalCanonical("v[s12p0'4]"),musicalCanonical("v[s12p1'4]"));
 const source="v[s12p0>2:s3p0>-2i3'4]",position=source.indexOf('p');assert.equal(syntaxSpans(source).find(s=>s.from===position)!.cls,'syno-modifier');assert.match(contextCommandAt(source,position)!.name,/spatial phase/);assert.match(contextCommandAt('v[p.02]',3)!.name,/geometry/);
});
test('the native worklet applies audio-rate phase paths at exact scheduled sample frames',()=>{
 let Processor:any;const sandbox={AudioWorkletProcessor:class{port={postMessage(){},onmessage:undefined};},sampleRate:48000,currentFrame:0,registerProcessor:(_name:string,p:unknown)=>Processor=p};
 const kernel=readFileSync(new URL('../src/visuals/native-kernel.js',import.meta.url),'utf8').replace(/^export /gm,''),processor=readFileSync(new URL('../src/audio/native-visual.worklet.js',import.meta.url),'utf8');vm.runInNewContext(kernel+'\n'+processor,sandbox);
 const source=new Processor({processorOptions:{startFrame:16,stopFrame:112,age:.25,wave:0,modWave:0,seed:3181}}),phase=Float32Array.from({length:128},(_,i)=>i/64),modPhase=Float32Array.from({length:128},(_,i)=>-i/32),output=new Float32Array(128);
 source.process([],[[output]],{frequency:new Float32Array([12]),modFrequency:new Float32Array([3]),index:new Float32Array([2]),phase,modPhase});
 for(let i=0;i<128;i++)near(output[i],i<16||i>=112?0:fieldValue(.25+(i-16)/48000,12,3,2,0,0,3181,phase[i],modPhase[i]),4e-8);
});
test('the Library study aligns independent audio and visual phase scenes at 0, 4 and 8',()=>{
 const score=compile(readFileSync('library/visuals/21-Native-phase-motion.syn','utf8'));assert.deepEqual(score.diagnostics,[]);assert.equal(score.duration,12);assert.deepEqual(score.visual!.map(e=>e.t),[0,4,8]);assert.deepEqual(score.sections!.map(s=>s.t),[0,4,8]);assert.ok(score.events.every(e=>!e.visualField));assert.deepEqual([...new Set(score.events.map(e=>e.t))],[0,4,8]);
});
