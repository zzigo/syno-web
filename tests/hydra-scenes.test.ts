import {readFileSync} from 'node:fs';
import {rampValueAt} from '../src/core/curves';
import {sectionScore} from '../src/core/sections';
// SPDX-License-Identifier: 0BSD
import test from 'node:test';
import assert from 'node:assert/strict';
import {compile} from '../src/core/parser';
import {hydraSceneAt,hydraSceneClock,HYDRA_SIMULATION_FPS} from '../src/core/hydra-scenes';
import {domeSignal,validateDomeScore,domeOptions} from '../src/capture/dome';
import {musicalCanonical} from '../src/core/visualization';
import {numberRoles} from '../src/core/number-roles';
import {contextCommandAt} from '../src/core/context-command';
const source="h[solid(1,0,0).out()]'2m0 ;<Blue> h[solid(0,0,$u).out()]'3m0>1'1";
test('timed Hydra scenes own the score and section clock without dummy audio or video',()=>{
 const score=compile(source);assert.deepEqual(score.diagnostics,[]);assert.equal(score.duration,5);assert.equal(score.events.length,0);assert.equal(score.sections![0].t,2);
 assert.deepEqual(score.hydra!.map(c=>[c.t,c.dur,c.memory,c.transition]),[[0,2,'reset',undefined],[2,3,'reset',1]]);assert.equal(HYDRA_SIMULATION_FPS,60);
 const tempo=compile("!b120 h[solid().out()]'b2m1 ; h[solid().out()]'1/2");assert.deepEqual(tempo.diagnostics,[]);assert.equal(tempo.duration,1.5);
});
test('global seconds, elapsed scene seconds and normalized phase remain distinct',()=>{
 const score=compile(source),cue=score.hydra![1];
 assert.equal(domeSignal(score,2.75,'t'),2.75);assert.equal(domeSignal(score,2.75,'e'),.75);assert.equal(domeSignal(score,2.75,'u'),.25);
 assert.equal(domeSignal(score,4,'e',score.hydra![0]),4);assert.equal(domeSignal(score,4,'u',score.hydra![0]),1);
 assert.equal(hydraSceneAt(score.hydra,2)!.index,1);assert.equal(hydraSceneAt(score.hydra,5),undefined);
 assert.equal(hydraSceneClock(score.hydra,cue,2.75,5).duration,3);
 assert.doesNotThrow(()=>validateDomeScore(compile('spk5.1 '+source),domeOptions({duration:5})));
});
test('untimed cues keep their latch behaviour; timed scenes expire without reviving older cues',()=>{
 const score=compile("h[solid().out()]'2 ;1 h[osc().out()]'1");assert.deepEqual(score.diagnostics,[]);assert.equal(score.duration,4);assert.equal(hydraSceneAt(score.hydra,2.5),undefined);
 const legacy=compile("s110'4 h[osc().out()]");assert.deepEqual(legacy.diagnostics,[]);assert.equal(hydraSceneAt(legacy.hydra,3)!.index,0);assert.equal(hydraSceneClock(legacy.hydra,legacy.hydra![0],2,4).phase,.5);
});
test('invalid memory policies, outliving fades and overlapping transitions are rejected',()=>{
 for(const text of ["h[osc().out()]'0","h[osc().out()]'2m2","h[osc().out()]'2m1>1'1","h[osc().out()]'2m0>1'3","h[osc().out()]'2m0>1'0","h[osc().out()]'2m0>1'1 h[solid().out()]'1", "(s110'1e0)'2 h[osc().out()]'4"]){assert.ok(compile(text).diagnostics.length,text);}
});
test('scene duration edits affect musical identity; memory edits and shader edits remain visual',()=>{
 const canonical=(s:string)=>musicalCanonical(s);
 assert.equal(canonical("h[osc().out()]'2m0 s110'2"),canonical("h[noise().out()]'2m1 s110'2"));
 assert.equal(canonical("h[osc().out()]'2m0>1'1 s110'2"),canonical("h[noise().out()]'2m1 s110'2"));
 assert.notEqual(canonical("h[osc().out()]'2 s110'2"),canonical("h[osc().out()]'3 s110'2"));
 assert.deepEqual(numberRoles(source),[]);assert.match(contextCommandAt(source,source.indexOf("'2")+1)!.name,/Hydra scene/);
});

test('the director study aligns independent audio, video and live dissolve at 0, 4 and 8 seconds',()=>{
 const score=compile(readFileSync('library/visuals/19-Native-Hydra-scenes.syn','utf8'));assert.deepEqual(score.diagnostics,[]);assert.equal(score.duration,12);
 assert.deepEqual(score.sections!.map(s=>s.t),[0,4,8]);assert.deepEqual(score.hydra!.map(c=>c.t),[0,4,8]);assert.deepEqual(score.visual!.map(e=>e.t),[0,4,8]);
 assert.ok(score.events.length>=7);assert.ok(score.events.every(e=>!e.visualField));assert.deepEqual([...new Set(score.events.map(e=>e.t))],[0,4,8]);
 const cues=score.events.filter(e=>Math.abs(e.dur-.04)<1e-9);assert.deepEqual(cues.map(e=>[e.t,e.freq.start]),[[0,880],[4,660],[8,440]]);
 const outgoing=score.events.find(e=>e.t===8&&e.dur===2)!,incoming=score.events.find(e=>e.t===8&&e.dur===4)!;assert.equal(score.hydra![2].transition,2);assert.equal(rampValueAt(outgoing.volume,2),0);assert.equal(rampValueAt(incoming.volume,2),1.8);
 const audition=sectionScore(score,2);assert.equal(audition.playbackRange!.from,8);assert.equal(audition.duration,4);assert.ok(audition.events.every(e=>e.t===0));
});
