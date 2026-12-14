// SPDX-License-Identifier: 0BSD
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {compile} from '../src/core/parser';
import {visualFields} from '../src/visuals/native';
import {sectionScore} from '../src/core/sections';
import {musicalCanonical} from '../src/core/visualization';
import {domeOptions,validateDomeScore} from '../src/capture/dome';
import {contextCommandAt} from '../src/core/context-command';

test('native visual sections share the score clock and keep audio unchanged',()=>{
 const score=compile("v[s12:s3i0>4v0>7>0'10]\ns110v2'2e0 ; v[n2'3]");
 assert.deepEqual(score.diagnostics,[]);assert.equal(score.duration,13);assert.deepEqual(score.visual!.map(e=>e.t),[0,10]);assert.equal(score.events.length,1);assert.equal(score.events[0].freq.start,110);
 assert.equal(visualFields(score.visual!,5)[0].index,2);assert.equal(visualFields(score.visual!,5)[0].volume,7/9);
 assert.equal(visualFields(score.visual!,10)[0].wave,'n');assert.deepEqual(visualFields(score.visual!,13),[]);
});

test('zero depth and section playback preserve field phase and contour age',()=>{
 const score=compile("v[s12:s3i0>4v0>9>0'10]\ns110'3e0 ;<Cut> s220'2e0");
 // The separator follows the longest action, including the visual field.
 assert.equal(score.sections?.[0].t,10);
 const slice=sectionScore({...score,sections:[{name:'cut',t:4,from:0,to:0}]},1);
 assert.deepEqual(visualFields(slice.visual!,1),visualFields(score.visual!,5));
 assert.equal(visualFields(compile("v[s12:s3i0'2]").visual!,1)[0].index,0);
});

test('native parsing rejects unknown operators, invalid bounds and layer overflow',()=>{
 for(const text of ["v[s12i-1]","v[s0]","v[s12v10]","v[s12'0]","v[s12:s3:s2]","v[s12v[=follow(1,.1,.2)]]",'v[s12',"(v[s12])",`v[${Array(17).fill("s1'2").join(' ')}]`])assert.ok(compile(text).diagnostics.length,text);
 assert.equal(compile("v[s12'2 s3'2] ; v[s4'1]").duration,3);
 const offset=compile("v[.5s12'2]");assert.deepEqual(offset.diagnostics,[]);assert.equal(offset.visual![0].t,.5);assert.equal(offset.duration,2.5);
});

test('native visual identity, Help and all Library examples are executable',()=>{
 assert.equal(musicalCanonical("v[s12'2] s110'2"),musicalCanonical("v[s24:s3i2'2] s110'2"));
 assert.match(contextCommandAt('v[s12:s3i2]',6)!.name,/spatial phase/);
 for(const name of ['08-Native-carrier','09-Native-phase','10-Native-audiovisual']){
  const score=compile(readFileSync(`library/visuals/${name}.syn`,'utf8'));assert.deepEqual(score.diagnostics,[],name);assert.ok(score.visual?.length);
  if(name.startsWith('10'))assert.doesNotThrow(()=>validateDomeScore(score,domeOptions({duration:score.duration})));
 }
});
