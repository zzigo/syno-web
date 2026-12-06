// SPDX-License-Identifier: 0BSD
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {compile} from '../src/core/parser';
import {sectionScore} from '../src/core/sections';
import {musicalCanonical} from '../src/core/visualization';
import {contextCommandAt} from '../src/core/context-command';
import {visualFields,visualProcessPaths} from '../src/visuals/native';
import {displacedCoordinate,warpPlan,evaluateWarp} from '../src/visuals/native-warp';
import type {Layer} from '../src/visuals/native-composition';
const score=(body:string)=>{const s=compile(`v[${body}]`);assert.deepEqual(s.diagnostics,[],body);return s;};
const plan=(body:string,time=0)=>warpPlan(visualProcessPaths(score(body).visual!,time));
const near=(a:number[],b:number[])=>a.forEach((v,i)=>assert.ok(Math.abs(v-b[i])<1e-9,`${a} vs ${b}`));
test('W uses centred premultiplied driver level, with transparent and middle-grey neutrality',()=>{
 near(displacedCoordinate([.2,.1],.25,[1,1]),[-.05,.1]);near(displacedCoordinate([.2,.1],.25,[0,1]),[.45,.1]);near(displacedCoordinate([.2,.1],.25,[.5,1]),[.2,.1]);near(displacedCoordinate([.2,.1],.25,[0,0]),[.2,.1]);near(displacedCoordinate([.2,.1],-.25,[1,1]),[.45,.1]);
 const sample=(driver:Layer)=>(i:number,p:[number,number]):Layer=>i===0?[.5+p[0]*.25,1]:driver;
 near(evaluateWarp(plan("(s1'2)W.25(s2'2)"),sample([1,1]),[.2,.1]),[.4875,1]);
 near(evaluateWarp(plan("(s1'2)W.25((s2'2)O.5)"),sample([1,1]),[.2,.1]),[.51875,1]);
 near(evaluateWarp(plan("(s1'2)W0(s2'2)"),sample([1,1]),[.2,.1]),[.55,1]);
});
test('geometry before and after displacement has distinct, correctly ordered coordinate effects',()=>{
 const at=(body:string)=>{let observed:[number,number]=[99,99];evaluateWarp(plan(body),(i,p)=>{if(i===0){observed=p;return [.5,1];}return [1,1];},[.2,.1]);return observed;};
 near(at("R90((s1'2)W.25(s2'2))"),[-.15,-.2]);near(at("(R90(s1'2))W.25(s2'2)"),[.1,.05]);
 near(at("(s1'2)W.1(s2'2)W.2(s3'2)"),[-.1,.1]);
});
test('warp sampling clips at the receiver disc and preserves additive and source-over layer order',()=>{
 const body="s1'2 (s2'2 O.5(s3'2))W-.5(s4'2)",layers:Layer[]=[[.2,1],[.3,1],[0,1],[1,1]];
 near(evaluateWarp(plan(body),(i)=>layers[i],[0,0]),[.25,1]);
 near(evaluateWarp(plan(body),(i)=>layers[i],[.9,0]),[.2,1]);
 near(evaluateWarp(plan("(s1'2)W-.5(s2'2)"),()=>[1,1],[.9,0]),[0,0]);
});
test('W paths share both body clocks, preserve section age and do not alter child audio',()=>{
 const full=score("1(s!12'2)W0>.5>0(2s3'4)O0>1");assert.equal(full.duration,7);assert.equal(full.events.length,1);assert.equal(full.events[0].t,1);assert.equal(full.events[0].dur,2);
 const cut=sectionScore({...full,sections:[{name:'cut',t:3,from:0,to:0}]},1);assert.deepEqual(visualProcessPaths(cut.visual!,1),visualProcessPaths(full.visual!,4));
 const active=visualFields(full.visual!,4)[0].compositions!;assert.equal(active.find(c=>c.kind==='W')!.amount,.5);
 assert.equal(musicalCanonical("v[(s!12'2)W.2(s3'2)]"),musicalCanonical("v[(s!12'2)W-.4(s6'2)]"));
 assert.notEqual(musicalCanonical("v[(s!12'2)W.2(s3'2)]"),musicalCanonical("v[(s!12'2)W.2(s3'3)]"));
 assert.equal(contextCommandAt("v[(s12)W.2(s3)]",8)!.section,'Native visual displacement · W · coordinate fields');
});
test('prefix compatibility, defaults and bounded W chains keep one stable GPU function graph',()=>{
 const a=plan("(s1'2)W0>.5(s2'4)",1),b=plan("W0>.5(s1'2)(s2'4)",1);assert.equal(a.key,b.key);assert.deepEqual(a.amounts,b.amounts);
 assert.equal(plan("(s1)W(s2)").amounts[0],.1);assert.equal(a.key,plan("(s1'2)W0>.5(s2'4)",1.5).key);
 for(const body of ['(s1)W1.01(s2)','(s1)W-1.01(s2)','(s1)W','(s1)W(s2)(s3)','(s1)'+'W.1(s2)'.repeat(9)])assert.ok(compile(`v[${body}]`).diagnostics.length,body);
});
test('the displacement study keeps independent audio and three visual sections aligned',()=>{
 const s=compile(readFileSync('library/visuals/24-Native-displacement.syn','utf8'));assert.deepEqual(s.diagnostics,[]);assert.equal(s.duration,12);assert.deepEqual(s.sections!.map(s=>s.t),[0,4,8]);assert.deepEqual([...new Set(s.events.map(e=>e.t))],[0,4,8]);assert.ok(s.events.every(e=>!e.visualField));assert.ok(s.visual!.some(e=>e.compositions?.some(c=>c.kind==='W')));
});
