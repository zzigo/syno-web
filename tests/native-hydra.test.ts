// SPDX-License-Identifier: 0BSD
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {compile} from '../src/core/parser';
import {parseHydra,hydraReads} from '../src/core/hydra';
import {hasNativeHydra,validateNativeHydra} from '../src/visuals/native-hydra';
import {validateDomeScore,domeOptions} from '../src/capture/dome';

test('src(v) is an input reference, including nested textures, and cannot be an output',()=>{
 assert.ok(hydraReads(parseHydra('src(o0).add(src(v)).out(o0)'),'v'));
 assert.ok(!hydraReads(parseHydra('osc(3 .1).out()'),'v'));
 assert.throws(()=>parseHydra('src(v).out(v)'),/one output/);
 assert.throws(()=>parseHydra('src(v).out(s0)'),/one output/);
 assert.ok(compile("h[src(v).out()] s110'1").diagnostics.some(d=>d.message.includes('needs native')));
});

test('mixed native/Hydra export requires explicit wiring and replayable inputs',()=>{
 const wired=compile("spk5.1 v[p.02'2] h[src(v).rotate($t).out()]");assert.deepEqual(wired.diagnostics,[]);assert.ok(hasNativeHydra(wired));assert.doesNotThrow(()=>validateDomeScore(wired,domeOptions({duration:2})));
 const disconnected=compile("spk5.1 v[p.02'2] h[osc().out()]");assert.throws(()=>validateDomeScore(disconnected,domeOptions({duration:2})),/src\(v\)/);
 const measured=compile("v[p.02'2] h[src(v).rotate($v).out()]");assert.throws(()=>validateNativeHydra(measured),/record live signal/);
 const external=compile("v[p.02'2] h[src(v).add(src(s0)).out()]");assert.throws(()=>validateNativeHydra(external),/self-contained/);
 const late=compile("spk5.1 s110'1 ; v[p.02'1] h[src(v).out()]");assert.deepEqual(late.diagnostics,[]);assert.doesNotThrow(()=>validateDomeScore(late,domeOptions({duration:2})));
});

test('native/Hydra Library studies compile as explicit finite masters',()=>{
 for(const name of ['16-Native-Hydra-wire','17-Native-Hydra-feedback','18-Native-Hydra-seed']){
  const score=compile(readFileSync(`library/visuals/${name}.syn`,'utf8'));assert.deepEqual(score.diagnostics,[],name);assert.ok(hasNativeHydra(score));assert.doesNotThrow(()=>validateDomeScore(score,domeOptions({duration:score.duration})));
 }
});
