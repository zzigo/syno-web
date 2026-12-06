// SPDX-License-Identifier: 0BSD
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {compile} from '../src/core/parser';
import {musicalCanonical} from '../src/core/visualization';
import {sectionScore} from '../src/core/sections';
import {visualRanges} from '../src/visuals/visual-ranges';
import {syntaxSpans} from '../src/editor/syntax';
import {fieldValue} from '../src/visuals/native-kernel.js';

const example="1s110:s55i2v3'10\nv[\n0s!12:s3i0>4v0>7>0'10\n1s12:s3i0>4v0>7>0'10\n]";
test('s! sends exactly one native generator while unmarked video synchronizes with independent audio',()=>{
 const score=compile(example);assert.deepEqual(score.diagnostics,[]);assert.equal(score.duration,11);
 assert.deepEqual(score.visual!.map(e=>[e.t,!!e.audio]),[[0,true],[1,false]]);
 assert.deepEqual(score.events.map(e=>[e.t,e.freq.start,e.modulation?.start,!!e.visualField]),[[0,12,3,true],[1,110,55,false]]);
 const audio=score.events[0],field=score.visual![0];assert.equal(audio.freq,field.frequency);assert.equal(audio.index,field.index);assert.equal(audio.volume,field.volume);assert.equal(audio.dur,10);assert.equal(audio.envelope,'off');
 assert.equal(visualRanges(example).length,1);assert.ok(syntaxSpans(example).some(s=>s.cls==='syno-audio-send'));
 assert.equal(compile("v[s12'2]").events.length,0);
 for(const invalid of ["s!12'2","v[s!!12]","v[s12!]","v[s12:s!3]"])assert.ok(compile(invalid).diagnostics.length,invalid);
});

test('marked visual edits are musical edits; independent visual values remain visual edits',()=>{
 const canonical=(body:string)=>musicalCanonical(`v[${body}] s110'10`);
 assert.notEqual(canonical("s!12:s3i2'10"),canonical("s!24:s3i2'10"));
 assert.notEqual(canonical("s!12:s3i2'10"),canonical("s12:s3i2'10"));
 assert.equal(canonical("s12:s3i2'10"),canonical("s24:s6i4'10"));
 assert.notEqual(canonical("s12'10; s!12'2"),canonical("s12'11; s!12'2"));
 const full=compile("v[s!12:s3i0>4v0>7>0'10]");
 const cut=sectionScore({...full,sections:[{name:'cut',t:4,from:0,to:0}]},1);
 assert.equal(cut.events[0].visualField?.age,4);assert.equal(cut.events[0].index.start,1.6);assert.equal(cut.visual![0].age,4);
});

test('native worklet outputs the field equation at the written frequencies and exact scheduled frames',()=>{
 const kernel=readFileSync(new URL('../src/visuals/native-kernel.js',import.meta.url),'utf8').replace(/^export /gm,'');
 const processor=readFileSync(new URL('../src/audio/native-visual.worklet.js',import.meta.url),'utf8');
 let Processor:any;const messages:unknown[]=[];
 const sandbox={AudioWorkletProcessor:class{port={postMessage:(data:unknown)=>messages.push(data),onmessage:undefined};},sampleRate:48000,currentFrame:0,registerProcessor:(_name:string,p:unknown)=>Processor=p};
 vm.runInNewContext(kernel+'\n'+processor,sandbox);
 const source=new Processor({processorOptions:{startFrame:128,stopFrame:384,age:.125,wave:0,modWave:0,seed:3181}});
 const parameters={frequency:new Float32Array([12]),modFrequency:new Float32Array([3]),index:new Float32Array([2])};
 for(let block=0;block<4;block++){
  sandbox.currentFrame=block*128;const data=new Float32Array(128);const active=source.process([],[[data]],parameters);
  for(let i=0;i<128;i++){const frame=sandbox.currentFrame+i;const expected=frame<128||frame>=384?0:fieldValue(.125+(frame-128)/48000,12,3,2);assert.ok(Math.abs(data[i]-expected)<4e-8,`sample ${frame}`);}
  assert.equal(active,block<2);
 }
 assert.ok(messages.length>0);
});

test('the unmodulated signed field has its actual temporal frequency, without an octave mapping',()=>{
 let crossings=0,last=0;for(let i=1;i<=48000;i++){const sample=fieldValue(i/48000,12,3,0);if(last<=0&&sample>0)crossings++;last=sample;}
 assert.equal(crossings,12);
});

 test('seeded native noise is a field evaluated at the same coordinate, not a video-rate random stream',()=>{
 const a=fieldValue(.123,12,3,2,1,1,3181),b=fieldValue(.123,12,3,2,1,1,3181),c=fieldValue(.123,12,3,2,1,1,3182);
 assert.equal(a,b);assert.notEqual(a,c);assert.ok(Math.abs(a)<=1);
 const score=compile("v[n!12:n3i2v5'2]");assert.deepEqual(score.diagnostics,[]);assert.equal(score.events[0].visualField?.wave,'n');assert.equal(score.events[0].visualField?.modulatorWave,'n');
 });
